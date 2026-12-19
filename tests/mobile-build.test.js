import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildMobileWeb, promoteMobileOutput, verifyMobileOutput } from '../scripts/build-mobile-web.mjs';
import { verifyNativeWeb } from '../scripts/verify-mobile-native.mjs';
import { runtimeAudio } from '../scripts/package-mobile-web.mjs';
import { TIME_ATTACK_RULESET_PINNED_FILES, TIME_ATTACK_RULESET_MANIFEST_PATH, assertTimeAttackRuleset } from '../scripts/time-attack-ruleset-contract.mjs';

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const audioSource = await fs.readFile(path.join(repo, 'src/audio.js'), 'utf8');
const musicSource = await fs.readFile(path.join(repo, 'src/music-library.js'), 'utf8');
const playback = runtimeAudio(audioSource, musicSource);

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-mobile-build-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, 'mobile'));
  await fs.writeFile(path.join(root, 'mobile/capacitor.config.json'), JSON.stringify({ webDir: '../dist-mobile' }));
  for (const name of new Set([...Object.keys(TIME_ATTACK_RULESET_PINNED_FILES), TIME_ATTACK_RULESET_MANIFEST_PATH])) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.copyFile(path.join(repo, name), path.join(root, name));
  }
  const output = path.join(root, 'dist-mobile');
  async function prepare(text = 'new build') {
    const prepared = await fs.mkdtemp(path.join(root, 'prepared-'));
    await fs.writeFile(path.join(prepared, 'index.html'), text);
    return { root, prepared, report: { files: [{ path: 'index.html', bytes: Buffer.byteLength(text), sha256: createHash('sha256').update(text).digest('hex') }], after: { files: 1, bytes: Buffer.byteLength(text) } } };
  }
  return { root, output, prepare };
}

// Minimal valid packaging input; the real ruleset checker and packaging code
// run unchanged. No Vite/native build or simulation is needed for this guard.
async function fixtureBuild(root, full) {
  async function write(base, name, value) {
    await fs.mkdir(path.dirname(path.join(base, name)), { recursive: true });
    await fs.writeFile(path.join(base, name), value);
  }
  await write(root, 'src/main.js', 'export const game = true;');
  await write(root, 'src/audio.js', audioSource);
  await write(root, 'src/music-library.js', musicSource);
  await write(full, 'index.html', '<script type="module" src="/assets/game.js"></script>');
  await write(full, 'assets/game.js', 'export const game = true;');
  for (const name of [...playback.effects, ...playback.tracks]) await write(full, name, 'playback bytes');
  await write(full, 'audio/suno/catalogue.json', JSON.stringify(playback.tracks.map((name, index) =>
    ({ id: `track-${index}`, original: `original-${index}.m4a`, file: `/${name}` }))));
}

test('promotion preserves an unknown previous build, then replaces only its own verified output', async t => {
  const f = await fixture(t);
  await fs.mkdir(f.output); await fs.writeFile(path.join(f.output, 'manual.txt'), 'preserve me');
  const first = await promoteMobileOutput(await f.prepare());
  assert.equal(await fs.readFile(path.join(first.preservedBackup, 'manual.txt'), 'utf8'), 'preserve me');
  await verifyMobileOutput(f.output);
  const second = await promoteMobileOutput(await f.prepare('next build'));
  assert.equal(second.preservedBackup, null);
  assert.equal(await fs.readFile(path.join(f.output, 'index.html'), 'utf8'), 'next build');
  assert.equal(await fs.readFile(path.join(first.preservedBackup, 'manual.txt'), 'utf8'), 'preserve me');
});

test('changed files invalidate receipt and are preserved rather than silently deleted', async t => {
  const f = await fixture(t); await promoteMobileOutput(await f.prepare());
  await fs.writeFile(path.join(f.output, 'index.html'), 'manual modification');
  await assert.rejects(verifyMobileOutput(f.output), /cambió/);
  const next = await promoteMobileOutput(await f.prepare());
  assert.equal(await fs.readFile(path.join(next.preservedBackup, 'index.html'), 'utf8'), 'manual modification');
});

test('a failed promotion restores the previous output', async t => {
  const f = await fixture(t); await promoteMobileOutput(await f.prepare('original'));
  const next = await f.prepare('replacement');
  await assert.rejects(promoteMobileOutput({ ...next, rename: async (from, to) => {
    if (from === next.prepared) throw new Error('simulated rename failure');
    return fs.rename(from, to);
  } }), /simulated/);
  assert.equal(await fs.readFile(path.join(f.output, 'index.html'), 'utf8'), 'original');
  await verifyMobileOutput(f.output);
});

test('failed Vite build leaves current output intact and removes its lock and temporary folder', async t => {
  const f = await fixture(t); await promoteMobileOutput(await f.prepare('original'));
  await assert.rejects(buildMobileWeb({ root: f.root, build: async () => { throw new Error('Vite failed'); } }), /Vite failed/);
  await verifyMobileOutput(f.output);
  assert.deepEqual((await fs.readdir(f.root)).filter(name => name.startsWith('.mobile-build')), []);
});

test('an unreviewed ruleset rejects before calling the builder and preserves the previous output', async t => {
  const f = await fixture(t); await promoteMobileOutput(await f.prepare('original'));
  const originalReceipt = await fs.readFile(path.join(f.output, '.mobile-build-receipt.json'));
  await fs.appendFile(path.join(f.root, 'src/physics.js'), '\n// unreviewed physics change\n');
  let called = false;
  await assert.rejects(buildMobileWeb({ root: f.root, build: async () => { called = true; } }),
    error => error.code === 'ruleset-unreviewed');
  assert.equal(called, false);
  assert.equal(await fs.readFile(path.join(f.output, 'index.html'), 'utf8'), 'original');
  assert.deepEqual(await fs.readFile(path.join(f.output, '.mobile-build-receipt.json')), originalReceipt);
  await verifyMobileOutput(f.output);
  assert.deepEqual((await fs.readdir(f.root)).filter(name => name.startsWith('.mobile-build')), []);
});

test('ruleset drift during the build rejects before promotion and preserves output and receipt', async t => {
  const f = await fixture(t); await promoteMobileOutput(await f.prepare('original'));
  const originalReceipt = await fs.readFile(path.join(f.output, '.mobile-build-receipt.json'));
  let built = false;
  await assert.rejects(buildMobileWeb({ root: f.root, build: async (root, full) => {
    await fixtureBuild(root, full); built = true;
    await fs.appendFile(path.join(root, 'src/physics.js'), '\n// change while Vite was working\n');
  } }), error => error.code === 'ruleset-unreviewed');
  assert.equal(built, true);
  assert.equal(await fs.readFile(path.join(f.output, 'index.html'), 'utf8'), 'original');
  assert.deepEqual(await fs.readFile(path.join(f.output, '.mobile-build-receipt.json')), originalReceipt);
  await verifyMobileOutput(f.output);
  assert.deepEqual((await fs.readdir(f.root)).filter(name => name.startsWith('.mobile-build')), []);
});

test('a successful build records the two matching ruleset checks with portable hash evidence', async t => {
  const f = await fixture(t);
  const expected = await assertTimeAttackRuleset(f.root);
  const result = await buildMobileWeb({ root: f.root, build: fixtureBuild });
  const verified = await verifyMobileOutput(f.output), contract = verified.rulesetContract;
  assert.deepEqual(contract, result.rulesetContract);
  assert.equal(contract.matched, true);
  assert.equal(contract.contractSha256, expected.contractSha256);
  assert.equal(contract.sourceSha256, expected.sourceSha256);
  assert.equal(contract.physicsVersion, expected.physicsVersion);
  assert.equal(contract.rulesVersion, expected.rulesVersion);
  assert.deepEqual(contract.dependency, expected.dependency);
  assert.deepEqual(contract.mismatches, []);
  assert.deepEqual(contract.checks, ['before-build', 'before-promotion']);
  assert.equal(JSON.stringify(contract).includes(f.root), false);
  assert.deepEqual((await fs.readdir(f.root)).filter(name => name.startsWith('.mobile-build')), []);
});

test('a concurrent build lock and symlink destination are rejected', async t => {
  const f = await fixture(t); await fs.writeFile(path.join(f.root, '.mobile-build.lock'), 'active');
  let called = false;
  await assert.rejects(buildMobileWeb({ root: f.root, build: async () => { called = true; } }), /lock/);
  assert.equal(called, false);
  await fs.symlink(path.join(f.root, 'mobile'), f.output);
  await assert.rejects(promoteMobileOutput(await f.prepare()), /carpeta normal/);
});

test('native copy verification rejects stale extras and changed bytes after a successful sync', async t => {
  const f = await fixture(t); await promoteMobileOutput(await f.prepare());
  const native = path.join(f.root, 'mobile/ios/App/App/public');
  await fs.mkdir(path.dirname(native), { recursive: true });
  await fs.cp(f.output, native, { recursive: true });
  await fs.writeFile(path.join(native, 'cordova.js'), '');
  const report = await verifyNativeWeb({ root: f.root, platform: 'ios' });
  assert.equal(report[0].status, 'sha256-equal');
  await fs.writeFile(path.join(native, 'removed-audio.mp3'), 'stale data');
  await assert.rejects(verifyNativeWeb({ root: f.root, platform: 'ios' }), /extra no autorizados/);
  await fs.unlink(path.join(native, 'removed-audio.mp3'));
  await fs.writeFile(path.join(native, 'index.html'), 'wrong app');
  await assert.rejects(verifyNativeWeb({ root: f.root, platform: 'ios' }), /recurso ausente o diferente/);
});
