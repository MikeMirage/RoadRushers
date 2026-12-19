import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, readFile, writeFile, access, rm, rename } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
  TIME_ATTACK_RULESET_PINNED_FILES, TIME_ATTACK_RULESET_MANIFEST_PATH,
  assertTimeAttackRuleset,
} from '../scripts/time-attack-ruleset-contract.mjs';

const sourceRoot = fileURLToPath(new URL('../', import.meta.url));
const windowArgs = ['--opens-at', '2026-11-30T00:00:00Z', '--closes-at', '2026-12-08T00:00:00Z'];

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'roadrushers-ruleset-startup-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = new Set([...Object.keys(TIME_ATTACK_RULESET_PINNED_FILES),
    TIME_ATTACK_RULESET_MANIFEST_PATH, 'scripts/time-attack-ruleset-contract.mjs',
    'scripts/serve-time-attack.mjs', 'package.json']);
  for (const relative of files) {
    const target = join(root, relative);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(join(sourceRoot, relative), target);
  }
  await assertTimeAttackRuleset(root);
  return root;
}

const unreviewedChanges = [
  { name: 'drift algorithm', relative: 'src/physics.js', before: '(Math.abs(this.steer) * speed - 4) / 8', after: '(Math.abs(this.steer) * speed - 4) / 4' },
  { name: 'finish checkpoint requirement', relative: 'src/physics.js', before: 'this.nextGate === 8', after: 'this.nextGate >= 4' },
  { name: 'official vehicle catalog', relative: 'src/time-attack-catalog.js', before: "vehicleId: 'coda'", after: "vehicleId: 'apex'" },
  { name: 'circuit interpolation', relative: 'src/circuit.js', before: 'arcLengthDivisions = 2048', after: 'arcLengthDivisions = 1024' },
];
for (const { name, relative, before, after } of unreviewedChanges) {
  test(`service rejects changed ${name} before opening its database`, { timeout: 15000 }, async t => {
    const root = await fixture(t);
    const source = await readFile(join(root, relative), 'utf8');
    assert.ok(source.includes(before), 'mutation must target the real reviewed implementation');
    // Change behavior while leaving every version identifier untouched.
    await writeFile(join(root, relative), source.replace(before, after));
    const database = join(root, 'must-not-exist.sqlite');
    const journal = join(root, 'must-not-exist.deletions.sqlite');
    const result = spawnSync(process.execPath, [join(root, 'scripts/serve-time-attack.mjs'),
      ...windowArgs, '--db', database, '--journal', journal, '--initialize', '--port', '0'], { encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /simulation sources differ from the reviewed ruleset/);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr.includes(root), false);
    await assert.rejects(access(database), { code: 'ENOENT' });
    await assert.rejects(access(journal), { code: 'ENOENT' });
  });
}

test('service starts with reviewed sources and a protected pair, then refuses a missing journal on restart', { timeout: 20000 }, async t => {
  const directory = await mkdtemp(join(tmpdir(), 'roadrushers-ruleset-reviewed-'));
  const reviewed = await assertTimeAttackRuleset(sourceRoot);
  const child = spawn(process.execPath, [join(sourceRoot, 'scripts/serve-time-attack.mjs'),
    ...windowArgs, '--db', join(directory, 'competition.sqlite'), '--journal', join(directory, 'deletions.sqlite'), '--initialize', '--port', '0'],
  { cwd: sourceRoot, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = once(child, 'close');
      child.kill('SIGTERM');
      const watchdog = setTimeout(() => child.kill('SIGKILL'), 3000);
      try { await closed; } finally { clearTimeout(watchdog); }
    }
    await rm(directory, { recursive: true, force: true });
  });
  const started = await new Promise((resolve, reject) => {
    let stdout = '';
    const timeout = setTimeout(() => finish(new Error(`No startup receipt: ${stderr}`)), 10000);
    const onError = error => finish(error);
    const onClose = () => finish(new Error(`Service closed before startup: ${stderr}`));
    const onData = chunk => {
      stdout += chunk;
      if (!stdout.includes('\n')) return;
      try { finish(null, JSON.parse(stdout.split('\n')[0])); } catch (error) { finish(error); }
    };
    function finish(error, receipt) {
      clearTimeout(timeout);
      child.off('error', onError); child.off('close', onClose); child.stdout.off('data', onData);
      if (error) reject(error); else resolve(receipt);
    }
    child.once('error', onError); child.once('close', onClose); child.stdout.on('data', onData);
  });
  assert.equal(started.status, 'listening');
  assert.equal(started.mode, 'local-development');
  assert.equal(started.storageSchema, 3);
  assert.equal(started.deletionProtection, 'journal-v1');
  assert.deepEqual(started.ruleset, { contractId: reviewed.contractId,
    contractSha256: reviewed.contractSha256, sourceSha256: reviewed.sourceSha256,
    physicsVersion: reviewed.physicsVersion, rulesVersion: reviewed.rulesVersion });
  const response = await fetch(`${started.url}/v1/events`, { signal: AbortSignal.timeout(3000) });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).events.length, 6);
  const closed = once(child, 'close'); child.kill('SIGTERM');
  const [code] = await closed;
  assert.equal(code, 0, stderr);
  const database = join(directory, 'competition.sqlite'), journal = join(directory, 'deletions.sqlite');
  const original = await readFile(database);
  await rename(journal, `${journal}.preserved`);
  const refused = spawnSync(process.execPath, [join(sourceRoot, 'scripts/serve-time-attack.mjs'),
    ...windowArgs, '--db', database, '--journal', journal, '--port', '0'], { encoding: 'utf8', timeout: 10000 });
  assert.equal(refused.status, 1); assert.equal(refused.stdout, '');
  await assert.rejects(access(journal), { code: 'ENOENT' });
  assert.deepEqual(await readFile(database), original, 'restart must not change main when its deletion journal is missing');
});
