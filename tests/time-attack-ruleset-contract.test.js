import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import {
  checkTimeAttackRuleset, assertTimeAttackRuleset, RulesetContractError,
  TIME_ATTACK_RULESET_PINNED_FILES, TIME_ATTACK_RULESET_MANIFEST_PATH,
  TIME_ATTACK_RULESET_MANIFEST_SHA256,
} from '../scripts/time-attack-ruleset-contract.mjs';

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const pinned = Object.keys(TIME_ATTACK_RULESET_PINNED_FILES);

async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'rr-ruleset-contract-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await Promise.all([...pinned, TIME_ATTACK_RULESET_MANIFEST_PATH].map(async file => {
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.copyFile(path.join(repo, file), path.join(root, file));
  }));
  return root;
}

async function changed(root, file, update) {
  const target = path.join(root, file);
  const original = await fs.readFile(target, 'utf8');
  const replacement = update(original);
  assert.notEqual(replacement, original, 'test mutation must change actual source');
  await fs.writeFile(target, replacement);
  return () => fs.writeFile(target, original);
}

test('reviewed live source closure and installed Three match without executing simulation', async () => {
  const report = await assertTimeAttackRuleset(repo);
  assert.equal(report.matched, true);
  assert.equal(report.reason, 'matched');
  assert.equal(report.checkedFiles, 27);
  assert.equal(report.physicsVersion, 'drive-120hz-v3-legacy-speed');
  assert.equal(report.rulesVersion, 'standing-stock-q1024-2');
  assert.equal(report.contractSha256, TIME_ATTACK_RULESET_MANIFEST_SHA256);
  assert.match(report.sourceSha256, /^[a-f0-9]{64}$/);
  assert.equal(report.dependency.version, '0.186.1');
  for (const file of ['src/time-attack-attempt.js', 'src/time-attack-replay.js', 'src/time-attack-splits.js', 'src/timing.js', 'server/time-attack-verifier.mjs', 'node_modules/three/build/three.module.js', 'node_modules/three/build/three.core.js']) assert.ok(TIME_ATTACK_RULESET_PINNED_FILES[file]);
  assert.equal(TIME_ATTACK_RULESET_PINNED_FILES['src/main.js'], undefined);
});

test('independent roots have the same identities and fingerprints', async t => {
  const root = await fixture(t);
  assert.deepEqual(await checkTimeAttackRuleset(root), await checkTimeAttackRuleset(repo));
  assert.equal(JSON.stringify(await checkTimeAttackRuleset(root)).includes(root), false);
});

test('physics, checkpoint and catalogue edits are rejected with unchanged version IDs', async t => {
  const root = await fixture(t);
  const mutations = [
    ['src/physics.js', source => source.replace('(Math.abs(this.steer) * speed - 4) / 8', '(Math.abs(this.steer) * speed - 4) / 9')],
    ['src/time-attack-splits.js', source => source.replace('this.nextGate++', 'this.nextGate+=2')],
    ['src/time-attack-catalog.js', source => source.replace("vehicleId: 'coda'", "vehicleId: 'nexo'")],
  ];
  for (const [file, mutate] of mutations) {
    const restore = await changed(root, file, mutate);
    const report = await checkTimeAttackRuleset(root);
    assert.equal(report.reason, 'source-mismatch');
    assert.equal(report.physicsVersion, 'drive-120hz-v3-legacy-speed');
    assert.equal(report.rulesVersion, 'standing-stock-q1024-2');
    assert.deepEqual(report.mismatches.map(item => [item.path, item.status]), [[file, 'changed']]);
    await restore();
  }
});

test('new imports and execution side effects in simulation are rejected without import', async t => {
  const root = await fixture(t);
  const marker = 'rrRulesetMustNeverExecute';
  await fs.writeFile(path.join(root, 'src/new-simulation.js'), `globalThis.${marker} = true; throw Error('must not execute');`);
  await fs.appendFile(path.join(root, 'src/physics.js'), `\nimport './new-simulation.js';\nglobalThis.${marker} = true;\n`);
  const report = await checkTimeAttackRuleset(root);
  assert.equal(report.reason, 'source-mismatch');
  assert.equal(globalThis[marker], undefined);
});

test('a different physics or rules identifier needs an explicitly reviewed entry', async t => {
  const root = await fixture(t);
  for (const [file, oldVersion] of [['src/results.js', 'drive-120hz-v3-legacy-speed'], ['src/time-attack.js', 'standing-stock-q1024-2']]) {
    const restore = await changed(root, file, source => source.replace(oldVersion, oldVersion + '-new'));
    const report = await checkTimeAttackRuleset(root);
    assert.equal(report.reason, 'version-unreviewed');
    assert.equal(report.contractSha256, null);
    await restore();
  }
});

test('same-version installed dependency changes and root dependency configuration are rejected', async t => {
  const root = await fixture(t);
  for (const file of ['node_modules/three/build/three.module.js', 'node_modules/three/build/three.core.js', 'node_modules/three/package.json', 'package.json', 'package-lock.json', 'vite.config.js']) {
    const restore = await changed(root, file, source => source + '\n ');
    const report = await checkTimeAttackRuleset(root);
    assert.equal(report.reason, 'source-mismatch');
    assert.deepEqual(report.mismatches.map(item => item.path), [file]);
    await restore();
  }
});

test('new package scopes or a nearer Three installation cannot silently change resolution', async t => {
  const root = await fixture(t);
  for (const file of ['src/package.json', 'server/package.json', 'node_modules/three/build/package.json', 'src/node_modules/three']) {
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.writeFile(path.join(root, file), '{"type":"commonjs"}');
    const report = await checkTimeAttackRuleset(root);
    assert.equal(report.reason, 'resolution-changed');
    assert.deepEqual(report.mismatches, [{ path: file, status: 'unexpected-resolution-path' }]);
    await fs.unlink(path.join(root, file));
  }
});

test('editing the manifest to bless a changed algorithm never authorizes it', async t => {
  const root = await fixture(t);
  await fs.appendFile(path.join(root, 'src/physics.js'), '\n// changed algorithm\n');
  const manifestPath = path.join(root, TIME_ATTACK_RULESET_MANIFEST_PATH);
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  manifest.files['src/physics.js'] = digest(await fs.readFile(path.join(root, 'src/physics.js')));
  manifest.files['../../untrusted-private-path'] = '0'.repeat(64);
  await fs.writeFile(manifestPath, JSON.stringify(manifest));
  const report = await checkTimeAttackRuleset(root);
  assert.equal(report.reason, 'manifest-unreviewed');
  assert.equal(report.checkedFiles, 0);
  assert.equal(JSON.stringify(report).includes('untrusted-private-path'), false);
  await fs.writeFile(manifestPath, '{invalid JSON');
  assert.equal((await checkTimeAttackRuleset(root)).reason, 'manifest-unreviewed');
});

test('missing files fail closed, including the manifest and version source', async t => {
  const root = await fixture(t);
  for (const [file, reason] of [['src/physics.js', 'source-mismatch'], [TIME_ATTACK_RULESET_MANIFEST_PATH, 'manifest-unreadable'], ['src/results.js', 'version-source-unreadable']]) {
    const original = await fs.readFile(path.join(root, file));
    await fs.unlink(path.join(root, file));
    const report = await checkTimeAttackRuleset(root);
    assert.equal(report.reason, reason);
    assert.equal(report.mismatches[0].path, file);
    assert.equal(report.mismatches[0].status, 'missing');
    await fs.writeFile(path.join(root, file), original);
  }
});

test('a symlink to identical source, manifest or installed dependency bytes is rejected', async t => {
  const root = await fixture(t);
  for (const [file, reason] of [['src/physics.js', 'source-mismatch'], [TIME_ATTACK_RULESET_MANIFEST_PATH, 'manifest-unreadable'], ['node_modules/three/build/three.module.js', 'source-mismatch']]) {
    await fs.unlink(path.join(root, file));
    await fs.symlink(path.join(repo, file), path.join(root, file));
    const report = await checkTimeAttackRuleset(root);
    assert.equal(report.reason, reason);
    assert.equal(report.mismatches[0].status, 'symlink');
    await fs.unlink(path.join(root, file));
    await fs.copyFile(path.join(repo, file), path.join(root, file));
  }
});

test('symlinked package ancestors cannot bypass dependency verification', async t => {
  const root = await fixture(t);
  await fs.rm(path.join(root, 'node_modules/three'), { recursive: true });
  await fs.symlink(path.join(repo, 'node_modules/three'), path.join(root, 'node_modules/three'), 'dir');
  const report = await checkTimeAttackRuleset(root);
  assert.equal(report.reason, 'source-mismatch');
  assert.equal(report.mismatches.length, 3);
  assert.ok(report.mismatches.every(item => item.status === 'symlink'));
});

test('unrelated UI can change without claiming it is certified by the ruleset contract', async t => {
  const root = await fixture(t);
  const before = await checkTimeAttackRuleset(root);
  await fs.writeFile(path.join(root, 'src/main.js'), 'throw Error("unreviewed integration");');
  await fs.writeFile(path.join(root, 'src/ui.css'), 'body{color:red}');
  assert.deepEqual(await checkTimeAttackRuleset(root), before);
});

test('checks and assertions are read-only and fixed errors contain no local paths or source data', async t => {
  const root = await fixture(t);
  const files = [...pinned, TIME_ATTACK_RULESET_MANIFEST_PATH];
  const snapshot = () => Promise.all(files.map(async file => ({ file, bytes: digest(await fs.readFile(path.join(root, file))), mtime: (await fs.stat(path.join(root, file))).mtimeMs })));
  const before = await snapshot();
  await checkTimeAttackRuleset(root);
  await assertTimeAttackRuleset(root);
  assert.deepEqual(await snapshot(), before);
  await fs.appendFile(path.join(root, 'src/physics.js'), '\n// PRIVATE_SOURCE_TEXT\n');
  await assert.rejects(assertTimeAttackRuleset(root), error => {
    assert.ok(error instanceof RulesetContractError);
    assert.equal(error.code, 'ruleset-unreviewed');
    assert.equal(error.reason, 'source-mismatch');
    assert.equal(error.message, 'El reglamento competitivo no coincide con una versión revisada.');
    assert.equal(JSON.stringify(error).includes(root), false);
    assert.equal(JSON.stringify(error).includes('PRIVATE_SOURCE_TEXT'), false);
    return true;
  });
});

test('invalid roots are sanitized mismatch reports, not filesystem exceptions', async t => {
  const root = await fixture(t);
  for (const invalid of [path.join(root, 'missing'), path.join(root, 'package.json'), null]) {
    const report = await checkTimeAttackRuleset(invalid);
    assert.equal(report.reason, 'root-unreadable');
    assert.equal(report.matched, false);
    assert.equal(report.checkedFiles, 0);
    assert.equal(JSON.stringify(report).includes(root), false);
  }
});
