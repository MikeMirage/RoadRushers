import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, copyFile, readFile, writeFile, appendFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import {
  TIME_ATTACK_RULESET_PINNED_FILES, TIME_ATTACK_RULESET_MANIFEST_PATH,
  TIME_ATTACK_RULESET_MANIFEST_SHA256, assertTimeAttackRuleset,
} from '../scripts/time-attack-ruleset-contract.mjs';

const sourceRoot = fileURLToPath(new URL('../', import.meta.url));
const hash = value => createHash('sha256').update(value).digest('hex');
const code = expected => error => error.code === expected;

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'roadrushers-ruleset-worker-'));
  const files = new Set([...Object.keys(TIME_ATTACK_RULESET_PINNED_FILES),
    TIME_ATTACK_RULESET_MANIFEST_PATH, 'scripts/time-attack-ruleset-contract.mjs',
    'server/time-attack-verifier-pool.mjs', 'server/time-attack-verifier-worker.mjs',
    'server/time-attack-verifier.mjs', 'package.json']);
  for (const relative of files) {
    const target = join(root, relative);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(join(sourceRoot, relative), target);
  }
  await assertTimeAttackRuleset(root);
  // Import now, before mutations: this is the long-lived parent's identity.
  const { TimeAttackVerifierPool } = await import(pathToFileURL(join(root, 'server/time-attack-verifier-pool.mjs')));
  const pool = new TimeAttackVerifierPool({ concurrency: 1, maxQueue: 1, timeoutMs: 5000 });
  t.after(async () => { await pool.close(); await rm(root, { recursive: true, force: true }); });
  return { root, pool };
}

function sanitizedWorkerError(root) {
  return error => {
    assert.equal(error.code, 'worker-error');
    assert.equal(error.message, 'Verification could not be completed.');
    assert.equal(error.retryable, true);
    assert.equal(error.message.includes(root), false);
    assert.equal(error.cause, undefined);
    return true;
  };
}

async function retireCurrentWorker(pool) {
  const controller = new AbortController();
  const work = pool.verify('{invalid', { signal: controller.signal });
  const cancelled = assert.rejects(work, code('cancelled'));
  // Cancellation occurs synchronously before the parent handles a worker reply.
  controller.abort();
  await cancelled;
}

test('source drift after parent startup is rejected before the first lazy worker accepts a job', { timeout: 15000 }, async t => {
  const { root, pool } = await fixture(t);
  await appendFile(join(root, 'src/physics.js'), '\n// unreviewed edit after parent startup\n');
  await assert.rejects(pool.verify('{invalid'), sanitizedWorkerError(root));
});

test('a replacement worker rechecks disk sources after an already-loaded worker is cancelled', { timeout: 15000 }, async t => {
  const { root, pool } = await fixture(t);
  // A reviewed worker reaches replay validation rather than failing its gate.
  await assert.rejects(pool.verify('{invalid'), code('json'));
  await appendFile(join(root, 'src/physics.js'), '\n// unreviewed edit while an old worker is loaded\n');
  await retireCurrentWorker(pool);
  await assert.rejects(pool.verify('{invalid'), sanitizedWorkerError(root));
});

test('a replacement cannot adopt a newly accepted on-disk contract instead of the parent identity', { timeout: 15000 }, async t => {
  const { root, pool } = await fixture(t);
  await assert.rejects(pool.verify('{invalid'), code('json'));

  // Fixture-only simulation of a developer updating source, manifest and its
  // trust anchor while an existing service still uses the previous category.
  const physicsPath = join(root, 'src/physics.js');
  await appendFile(physicsPath, '\n// new source identity after parent startup\n');
  const manifestPath = join(root, TIME_ATTACK_RULESET_MANIFEST_PATH);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  manifest.files['src/physics.js'] = hash(await readFile(physicsPath));
  const manifestBytes = JSON.stringify(manifest, null, 2) + '\n';
  const nextDigest = hash(manifestBytes);
  assert.notEqual(nextDigest, TIME_ATTACK_RULESET_MANIFEST_SHA256);
  await writeFile(manifestPath, manifestBytes);
  const checkerPath = join(root, 'scripts/time-attack-ruleset-contract.mjs');
  const checker = await readFile(checkerPath, 'utf8');
  assert.equal(checker.split(TIME_ATTACK_RULESET_MANIFEST_SHA256).length, 2);
  await writeFile(checkerPath, checker.replace(TIME_ATTACK_RULESET_MANIFEST_SHA256, nextDigest));

  // A fresh process/module would accept these fixture bytes. The running
  // parent must still pass its old digest to any replacement worker.
  const nextChecker = await import(`${pathToFileURL(checkerPath).href}?after-change`);
  const reviewed = await nextChecker.assertTimeAttackRuleset(root);
  assert.equal(reviewed.contractSha256, nextDigest);
  await retireCurrentWorker(pool);
  await assert.rejects(pool.verify('{invalid'), sanitizedWorkerError(root));
});
