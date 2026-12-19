import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inspectFile, inventoryDirectory, exitCode, parseArgs, javaMajor } from '../scripts/release-preflight.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-preflight-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
const localFlags = () => '';

test('Java version parsing cannot mistake installed Java 11 or a missing runtime for JDK 21', () => {
  assert.equal(javaMajor('openjdk version "11.0.14.1" 2022-02-08'), 11);
  assert.equal(javaMajor('openjdk version "21.0.9" 2025-10-21 LTS'), 21);
  assert.equal(javaMajor('javac 21.0.9'), 21);
  assert.equal(javaMajor('java version "1.8.0_402"'), 8);
  assert.equal(javaMajor('Unable to locate a Java Runtime.'), null);
});

test('missing, empty and cloud-only source files cannot pass availability', t => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, 'empty.js'), '');
  fs.writeFileSync(path.join(root, 'main.js'), 'export const version = 1;');
  assert.equal(inspectFile(root, 'absent.js').status, 'missing');
  assert.equal(inspectFile(root, 'empty.js').status, 'empty');
  assert.equal(inspectFile(root, 'main.js', { flags: () => 'compressed,dataless', probe: true }).status, 'dataless');
  assert.equal(inspectFile(root, 'main.js', { flags: localFlags, probe: true }).status, 'ok');
  assert.equal(inspectFile(root, 'main.js', { flags: () => 'unknown' }).status, 'availability-unknown');
});

test('preflight refuses escaping paths and symlinks without reading their targets', t => {
  const root = fixture(t), outside = fixture(t);
  fs.writeFileSync(path.join(outside, 'secret.txt'), 'not for inventory');
  fs.symlinkSync(outside, path.join(root, 'linked'), 'dir');
  fs.symlinkSync(path.join(outside, 'secret.txt'), path.join(root, 'file-link'));
  assert.equal(inspectFile(root, '../secret.txt').status, 'outside-root');
  assert.equal(inspectFile(root, 'linked/secret.txt').status, 'symlink');
  assert.equal(inspectFile(root, 'file-link').status, 'symlink');
});

test('public inventory counts logical sizes but records cloud-only assets separately', t => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, 'public/audio'), { recursive: true });
  fs.mkdirSync(path.join(root, 'public/.private'), { recursive: true });
  fs.writeFileSync(path.join(root, 'public/audio/a.mp3'), '12345');
  fs.writeFileSync(path.join(root, 'public/audio/b.mp3'), '123456789');
  fs.writeFileSync(path.join(root, 'public/.private/key'), 'excluded');
  fs.symlinkSync('/tmp', path.join(root, 'public/link'), 'dir');
  const result = inventoryDirectory(root, 'public', { flags: name => name.endsWith('b.mp3') ? 'dataless' : '' });
  assert.equal(result.count, 2);
  assert.equal(result.logicalBytes, 14);
  assert.equal(result.files.filter(file => file.status === 'dataless').length, 1);
  assert.deepEqual(result.issues, [{ path: 'public/link', status: 'symlink' }]);
});

test('web failures block every native scope and Android-only failures do not block iOS prerequisites', () => {
  const report = { checks: [{ scope: 'web', status: 'pass' }, { scope: 'android', status: 'fail' }, { scope: 'ios', status: 'pass' }] };
  assert.equal(exitCode(report, 'web'), 0);
  assert.equal(exitCode(report, 'ios'), 0);
  assert.equal(exitCode(report, 'android'), 1);
  assert.equal(exitCode(report, 'all'), 1);
  report.checks[0].status = 'fail';
  assert.equal(exitCode(report, 'ios'), 1);
  assert.equal(exitCode(report, 'web'), 1);
  assert.equal(exitCode(report, 'invalid'), 2);
});

test('strict CLI accepts staging paths and rejects missing or unknown arguments', () => {
  const options = parseArgs(['--root', '/tmp/rr staging', '--native-root', '/tmp/wrapper', '--scope', 'ios', '--json']);
  assert.equal(options.root, '/tmp/rr staging');
  assert.equal(options.nativeRoot, '/tmp/wrapper');
  assert.equal(options.scope, 'ios');
  assert.equal(options.json, true);
  assert.throws(() => parseArgs(['--root', '--json']), /Falta valor/);
  assert.throws(() => parseArgs(['--force']), /desconocida/);
  assert.throws(() => parseArgs(['--scope', 'store']), /scope debe/);
});
