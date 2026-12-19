#!/usr/bin/env node
import { readFile, writeFile, mkdir, mkdtemp, copyFile, readdir, lstat, realpath } from 'node:fs/promises';
import { join, resolve, dirname, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { EVENTS, TOLERANCES, compareEnvelopes, envelopeIssues, processJob } from './check-replay-engines.mjs';

const SELF = fileURLToPath(import.meta.url), ROOT = resolve(dirname(SELF), '..');
const BUNDLE_ID = 'dev.roadrushers.replayprobe', GAME_ID = 'dev.roadrushers.prototype';
const DEVICE = '6E76B1F1-05D7-40DF-A154-7234B8BB530B';
const NATIVE = join(ROOT, 'scripts/native/replay-wkwebview');
const DEFAULT_ENGINE_RUN = join(ROOT, 'artifacts/production-week/engine-check/2026-11-30-v8-jsc');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const put = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + '\n');
const nonceValid = value => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value);
async function readJSON(path, maximum = 32 * 1024 * 1024) {
  const info = await lstat(path);
  if (!info.isFile() || info.isSymbolicLink() || info.size > maximum) throw new Error('Invalid or oversized diagnostic JSON file.');
  const bytes = await readFile(path);
  if (bytes.length > maximum) throw new Error('Diagnostic JSON grew beyond its limit.');
  return JSON.parse(bytes.toString('utf8'));
}
async function inventory(directory) {
  const files = [];
  async function walk(path) {
    for (const entry of (await readdir(path, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const full = join(path, entry.name), info = await lstat(full);
      if (info.isSymbolicLink()) throw new Error(`Symlink not allowed in diagnostic inventory: ${relative(directory, full)}`);
      if (info.isDirectory()) await walk(full);
      else if (info.isFile()) { const bytes = await readFile(full); files.push({ path: relative(directory, full), bytes: bytes.length, sha256: sha(bytes) }); }
      else throw new Error('Unexpected non-file in application inventory.');
    }
  }
  await walk(directory);
  return { files, fileCount: files.length, logicalBytes: files.reduce((total, file) => total + file.bytes, 0), treeSha256: sha(JSON.stringify(files)) };
}
function assertPrepared(value) {
  if (value?.version !== 1 || value.bundleId !== BUNDLE_ID || value.gameBundleId !== GAME_ID || value.device !== DEVICE ||
      !nonceValid(value.nonce) || typeof value.app !== 'string' || !/^\/(?:private\/)?tmp\/rr-wk-probe-[^/]+\/ReplayWKProbe\.app$/.test(value.app) ||
      !Array.isArray(value.appInventory?.files) || !value.appInventory.files.length || typeof value.bundleSha256 !== 'string') {
    throw new Error('Prepared manifest does not describe the isolated, owned diagnostic app.');
  }
}
function assertWebHost(value, prepared) {
  if (envelopeIssues(value).length || value.host?.embedding !== 'WKWebView iOS Simulator diagnostic' ||
      value.host?.textEncoder !== 'native WebKit' || value.host?.origin !== 'file:' ||
      value.host?.nonce !== prepared.nonce || value.host?.bundleSha256 !== prepared.bundleSha256 ||
      typeof value.host?.userAgent !== 'string' || !value.host.userAgent.includes('AppleWebKit/')) {
    throw new Error('WKWebView host, nonce, native TextEncoder or six-event coverage mismatch.');
  }
}
function assertNativeStatus(value, prepared, pid) {
  if (value?.version !== 1 || value.nonce !== prepared.nonce || value.bundleId !== BUNDLE_ID ||
      value.processId !== pid || value.isSimulator !== true || !/^26\.3(?:\.\d+)?$/.test(value.systemVersion)) throw new Error('Wrong native app, process, nonce or simulator OS.');
}

async function selfTest() {
  const prepared = { version: 1, bundleId: BUNDLE_ID, gameBundleId: GAME_ID, device: DEVICE, nonce: randomUUID(),
    app: '/tmp/rr-wk-probe-abc/ReplayWKProbe.app', appInventory: { files: [{ path: 'Info.plist' }] }, bundleSha256: 'sample' };
  assertPrepared(prepared);
  for (const patch of [{ bundleId: GAME_ID }, { device: 'other' }, { app: '/tmp/user.app' }, { nonce: '../escape' }, { appInventory: { files: [] } }]) assert.throws(() => assertPrepared({ ...prepared, ...patch }));
  const envelope = { version: 1, source: 'synthetic-engine-diagnostic-not-for-ranking', eventIds: EVENTS,
    attempts: EVENTS.map(eventId => ({ eventId })), utf8AdapterSelfTest: true,
    host: { embedding: 'WKWebView iOS Simulator diagnostic', textEncoder: 'native WebKit', origin: 'file:',
      nonce: prepared.nonce, bundleSha256: prepared.bundleSha256, userAgent: 'AppleWebKit/test' } };
  assertWebHost(envelope, prepared);
  for (const patch of [{ nonce: randomUUID() }, { textEncoder: 'Foundation bridge' }, { origin: 'https:' }, { bundleSha256: 'other' }]) assert.throws(() => assertWebHost({ ...envelope, host: { ...envelope.host, ...patch } }, prepared));
  assert.throws(() => assertWebHost({ ...envelope, attempts: envelope.attempts.slice(1) }, prepared));
  assertNativeStatus({ version: 1, nonce: prepared.nonce, bundleId: BUNDLE_ID, processId: 123, isSimulator: true, systemVersion: '26.3' }, prepared, 123);
  assertNativeStatus({ version: 1, nonce: prepared.nonce, bundleId: BUNDLE_ID, processId: 123, isSimulator: true, systemVersion: '26.3.1' }, prepared, 123);
  assert.throws(() => assertNativeStatus({ version: 1, nonce: prepared.nonce, bundleId: BUNDLE_ID, processId: 123, isSimulator: true, systemVersion: '26.2' }, prepared, 123));
  assert.throws(() => assertNativeStatus({ version: 1, nonce: prepared.nonce, bundleId: BUNDLE_ID, processId: 999, isSimulator: true, systemVersion: '26.3' }, prepared, 123));
  console.log('WK harness self-test passed: owned app/device/path, nonce, native TextEncoder, local origin, complete coverage and live-process identity guards.');
}

async function main(args) {
  if (args.length === 1 && args[0] === '--self-test') return selfTest();
  if (!args.length || args[0] === '--help') {
    console.log('Prepare (no simulator mutations): node scripts/check-replay-wkwebview.mjs --prepare-only [--engine-run DIRECTORY] [--out NEW_DIRECTORY]\nExecute the prepared diagnostic: node scripts/check-replay-wkwebview.mjs --run-prepared PREPARED_JSON [--out NEW_DIRECTORY]\n--self-test checks coordinator guards. Exit 0 success, 1 mismatch/infrastructure, 2 usage.\nThe diagnostic app remains installed. Never installs, launches, terminates or changes the game.'); return;
  }
  let prepare = false, preparedFile = null, engineRun = DEFAULT_ENGINE_RUN, output = null;
  for (let index = 0; index < args.length; index++) {
    const argument = args[index];
    if (argument === '--prepare-only') { prepare = true; continue; }
    if (!['--run-prepared', '--engine-run', '--out'].includes(argument) || !args[index + 1]) throw Object.assign(new Error('Unsupported arguments; use --help.'), { usage: true });
    const value = resolve(args[++index]);
    if (argument === '--run-prepared') preparedFile = value;
    else if (argument === '--engine-run') engineRun = value;
    else output = value;
  }
  if (prepare === Boolean(preparedFile)) throw Object.assign(new Error('Choose exactly one of --prepare-only and --run-prepared.'), { usage: true });
  if (process.platform !== 'darwin' || process.arch !== 'arm64') throw new Error('This reviewed harness targets the existing arm64 macOS/iOS simulator.');
  output ||= join(ROOT, 'artifacts/production-week/wkwebview-check', `${prepare ? 'prepared' : 'run'}-${new Date().toISOString().replace(/[:.]/g, '-')}`);
  await mkdir(dirname(output), { recursive: true }); await mkdir(output);
  const controller = new AbortController(), abort = () => controller.abort();
  process.once('SIGINT', abort); process.once('SIGTERM', abort);
  const started = Date.now(), deadline = started + 180000;
  const report = { version: 1, createdAt: new Date().toISOString(), status: 'running', operation: prepare ? 'prepare-only' : 'run-prepared',
    bundleId: BUNDLE_ID, gameBundleId: GAME_ID, device: DEVICE, node: process.version, v8: process.versions.v8,
    source: 'synthetic-wkwebview-diagnostic-not-for-ranking', tolerances: TOLERANCES, jobs: [],
    limits: { overallMs: 180000, buildMs: 120000, simctlMs: 20000, nativeWatchdogMs: 90000, pollMs: 90000, pollIntervalMs: 500 } };
  let gamePath = null, before = null, prepared = null, buildFolder = null;
  const environment = { ...process.env };
  async function job(label, command, argv, timeoutMs = 20000) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error('Coordinator total deadline exceeded.');
    try {
      const result = await processJob(command, argv, { cwd: ROOT, env: environment, signal: controller.signal, timeoutMs: Math.min(timeoutMs, remaining) });
      await writeFile(join(output, `${label}.log`), result.stdout + result.stderr);
      report.jobs.push({ label, ...result, stdout: undefined, stderr: undefined }); return result;
    } catch (error) {
      await writeFile(join(output, `${label}.log`), (error.processResult?.stdout || '') + (error.processResult?.stderr || '') + '\n' + error.message);
      report.jobs.push({ label, ...(error.processResult || {}), stdout: undefined, stderr: undefined, error: { code: error.code || 'harness', message: error.message } }); throw error;
    }
  }
  const simctl = (label, argv) => job(label, '/usr/bin/xcrun', ['simctl', ...argv]);
  try {
    if (prepare) {
      const engineReport = await readJSON(join(engineRun, 'report.json'));
      const sourceManifest = await readJSON(join(engineRun, 'source-manifest.json'));
      const baseline = await readJSON(join(engineRun, 'v8-generated.json'));
      if (engineReport.status !== 'passed' || envelopeIssues(baseline).length || baseline.attempts.some(attempt => !attempt.ok)) throw new Error('A complete passing V8 engine baseline is required.');
      for (const entry of sourceManifest.modules) {
        const path = resolve(ROOT, entry.path);
        if (!path.startsWith(ROOT + '/') || sha(await readFile(path)) !== entry.sha256) throw new Error(`Source changed since engine baseline: ${entry.path}`);
      }
      const bundle = await readFile(join(engineRun, 'probe.bundle.js'));
      if (sha(bundle) !== sourceManifest.bundleSha256) throw new Error('Bundle hash differs from reviewed engine baseline.');
      buildFolder = await mkdtemp('/tmp/rr-wk-probe-');
      Object.assign(environment, { TMPDIR: buildFolder, CLANG_MODULE_CACHE_PATH: join(buildFolder, 'clang-cache'), SWIFT_MODULECACHE_PATH: join(buildFolder, 'swift-cache') });
      const app = join(buildFolder, 'ReplayWKProbe.app'), nonce = randomUUID();
      await mkdir(app);
      for (const name of ['Info.plist', 'index.html', 'runner.js']) await copyFile(join(NATIVE, name), join(app, name));
      await writeFile(join(app, 'probe.bundle.js'), bundle);
      await put(join(app, 'run-config.json'), { nonce, bundleSha256: sourceManifest.bundleSha256 });
      const requests = { nonce, bundleSha256: sourceManifest.bundleSha256, generate: { mode: 'generate' },
        verify: { mode: 'verify', attempts: baseline.attempts.map(({ eventId, serialized }) => ({ eventId, serialized })) } };
      await writeFile(join(app, 'requests.js'), 'globalThis.REPLAY_PROBE_REQUESTS = ' + JSON.stringify(requests).replace(/</g, '\\u003c') + ';\n');
      const sdk = (await job('sdk-path', '/usr/bin/xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-path'])).stdout.trim();
      await job('sdk-version', '/usr/bin/xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-version']);
      await job('swift-build', '/usr/bin/xcrun', ['--sdk', 'iphonesimulator', 'swiftc', join(NATIVE, 'ReplayWKProbe.swift'),
        '-sdk', sdk, '-target', 'arm64-apple-ios15.0-simulator', '-swift-version', '5', '-parse-as-library', '-framework', 'UIKit', '-framework', 'WebKit',
        '-module-cache-path', join(buildFolder, 'swift-cache'), '-o', join(app, 'ReplayWKProbe')], 120000);
      await job('plist-check', '/usr/bin/plutil', ['-lint', join(app, 'Info.plist')]);
      const actualId = (await job('bundle-id-check', '/usr/bin/plutil', ['-extract', 'CFBundleIdentifier', 'raw', '-o', '-', join(app, 'Info.plist')])).stdout.trim();
      if (actualId !== BUNDLE_ID) throw new Error('Prepared Info.plist must identify only the owned diagnostic app.');
      const appInventory = await inventory(app);
      await copyFile(join(engineRun, 'v8-generated.json'), join(output, 'v8-generated.json'));
      await copyFile(join(engineRun, 'source-manifest.json'), join(output, 'source-manifest.json'));
      const sources = [];
      for (const name of ['ReplayWKProbe.swift', 'Info.plist', 'index.html', 'runner.js']) sources.push({ path: relative(ROOT, join(NATIVE, name)), sha256: sha(await readFile(join(NATIVE, name))) });
      prepared = { version: 1, createdAt: new Date().toISOString(), bundleId: BUNDLE_ID, gameBundleId: GAME_ID, device: DEVICE, nonce,
        app, appInventory, bundleSha256: sourceManifest.bundleSha256, sourceEngineRun: engineRun, sources,
        coordinatorSha256: sha(await readFile(SELF)), comparatorsSha256: sha(await readFile(join(ROOT, 'scripts/check-replay-engines.mjs'))),
        v8BaselineSha256: sha(await readFile(join(output, 'v8-generated.json'))), documentSubdirectory: 'replay-probe-' + nonce };
      assertPrepared(prepared); await put(join(output, 'prepared.json'), prepared);
      report.status = 'prepared-not-installed'; report.preparedFile = join(output, 'prepared.json'); report.app = app;
    } else {
      prepared = await readJSON(preparedFile); assertPrepared(prepared);
      if (sha(await readFile(SELF)) !== prepared.coordinatorSha256 || sha(await readFile(join(ROOT, 'scripts/check-replay-engines.mjs'))) !== prepared.comparatorsSha256) throw new Error('Coordinator changed after preparation; prepare again.');
      if (!same(await inventory(prepared.app), prepared.appInventory)) throw new Error('Prepared diagnostic app changed before installation.');
      const actualId = (await job('bundle-id-check', '/usr/bin/plutil', ['-extract', 'CFBundleIdentifier', 'raw', '-o', '-', join(prepared.app, 'Info.plist')])).stdout.trim();
      if (actualId !== BUNDLE_ID) throw new Error('Refusing to install any bundle other than the owned diagnostic app.');
      const baselinePath = join(dirname(preparedFile), 'v8-generated.json');
      if (sha(await readFile(baselinePath)) !== prepared.v8BaselineSha256) throw new Error('V8 baseline changed after preparation.');
      const baseline = await readJSON(baselinePath);
      await copyFile(preparedFile, join(output, 'prepared.json')); await copyFile(baselinePath, join(output, 'v8-generated.json'));
      const devices = JSON.parse((await simctl('device', ['list', 'devices', 'booted', '-j'])).stdout);
      const selected = devices.devices?.['com.apple.CoreSimulator.SimRuntime.iOS-26-3']?.find(device => device.udid === DEVICE && device.state === 'Booted');
      if (!selected) throw new Error('The reviewed iPhone 17 Pro iOS 26.3 simulator is not booted.');
      report.simulator = selected;
      gamePath = (await simctl('game-container-before', ['get_app_container', DEVICE, GAME_ID, 'app'])).stdout.trim();
      before = await inventory(gamePath); await put(join(output, 'game-before.json'), { app: gamePath, ...before });
      await simctl('install-diagnostic', ['install', DEVICE, prepared.app]); report.diagnosticInstalled = true;
      const dataContainer = (await simctl('diagnostic-data', ['get_app_container', DEVICE, BUNDLE_ID, 'data'])).stdout.trim();
      const installedPath = (await simctl('diagnostic-app', ['get_app_container', DEVICE, BUNDLE_ID, 'app'])).stdout.trim();
      const installed = await inventory(installedPath);
      if (!same(installed, prepared.appInventory)) throw new Error('Installed diagnostic differs from prepared app.');
      report.diagnosticApp = installedPath; report.diagnosticTreeSha256 = installed.treeSha256;
      const launch = await simctl('launch-diagnostic', ['launch', '--terminate-running-process', DEVICE, BUNDLE_ID, '--run-nonce', prepared.nonce]);
      const match = launch.stdout.match(/dev\.roadrushers\.replayprobe:\s+(\d+)/);
      if (!match) throw new Error('simctl did not confirm the diagnostic PID.');
      const pid = Number(match[1]); report.diagnosticPid = pid;
      const documents = join(dataContainer, 'Documents', 'replay-probe-' + prepared.nonce);
      report.documentOutput = documents; report.livenessChecks = 0;
      const pollDeadline = Math.min(deadline, Date.now() + 90000);
      let nativeStatus = null;
      while (Date.now() < pollDeadline) {
        if (controller.signal.aborted) throw new Error('Coordinator cancelled.');
        // Check the confirmed launch PID and executable before every file poll.
        const alive = await processJob('/bin/ps', ['-p', String(pid), '-o', 'pid=', '-o', 'comm='], { timeoutMs: 2000, signal: controller.signal });
        const parts = alive.stdout.trim().match(/^(\d+)\s+(.+)$/);
        if (!parts || Number(parts[1]) !== pid || parts[2] !== join(installedPath, 'ReplayWKProbe')) throw new Error('Diagnostic process is no longer live under the confirmed executable.');
        report.livenessChecks++;
        try {
          nativeStatus = await readJSON(join(documents, 'status.json'), 64 * 1024); report.nativeStatusObserved = nativeStatus;
          assertNativeStatus(nativeStatus, prepared, pid);
          if (nativeStatus.status === 'error') throw new Error(`Diagnostic reported failure: ${nativeStatus.detail}`);
          if (nativeStatus.status === 'completed') break;
        } catch (error) { if (error.code !== 'ENOENT') throw error; }
        await delay(500, null, { signal: controller.signal });
      }
      if (nativeStatus?.status !== 'completed' || !same(nativeStatus.received, ['generated', 'verified'])) throw new Error('WKWebView outputs did not complete within the bounded poll.');
      report.nativeStatus = nativeStatus;
      const generated = await readJSON(join(documents, 'wk-generated.json'));
      const verified = await readJSON(join(documents, 'v8-to-wk.json'));
      assertWebHost(generated, prepared); assertWebHost(verified, prepared);
      await put(join(output, 'wk-generated.json'), generated); await put(join(output, 'v8-to-wk.json'), verified);
      const request = join(output, 'wk-inputs.json');
      await put(request, { mode: 'verify', attempts: generated.attempts.map(({ eventId, serialized }) => ({ eventId, serialized })) });
      await job('wk-to-v8-source', process.execPath, [join(ROOT, 'scripts/check-replay-engines.mjs'), '--internal-direct',
        join(ROOT, 'tests/fixtures/replay-engine-probe.js'), request, join(output, 'wk-to-v8-source.json')], 60000);
      const resimulated = await readJSON(join(output, 'wk-to-v8-source.json'));
      report.comparisons = [...compareEnvelopes(baseline, verified, 'V8 → WKWebView', { capture: true }),
        ...compareEnvelopes(generated, resimulated, 'WKWebView → V8 source', { capture: true })];
      const attempts = [generated, verified, resimulated].flatMap(value => value.attempts);
      const checks = attempts.flatMap(attempt => Object.values(attempt.negativeChecks || {}));
      report.coverage = { generated: generated.attempts.filter(attempt => attempt.ok).length, crossEngineComparisons: report.comparisons.length,
        verified: attempts.filter(attempt => attempt.ok).length, checkpointsPerAttempt: 8,
        negativeChecks: checks.length, passedNegativeChecks: checks.filter(check => check.passed).length,
        allFloatExact: report.comparisons.every(row => row.timeFloatExact && row.checkpointsFloatExact && row.ghostFloatExact) };
      report.independentPilotInputs = EVENTS.map((eventId, index) => ({ eventId,
        serializedEqual: generated.attempts[index].serialized === baseline.attempts[index].serialized,
        wkSha256: generated.attempts[index].serialized ? sha(generated.attempts[index].serialized) : null,
        v8Sha256: baseline.attempts[index].serialized ? sha(baseline.attempts[index].serialized) : null }));
      report.webHost = generated.host;
      report.status = report.comparisons.every(row => row.passed) ? 'passed' : 'failed';
    }
  } catch (error) { report.status = 'infrastructure-error'; report.error = { code: error.code || 'harness', message: error.message }; }
  finally {
    if (before && gamePath) {
      try {
        const afterPath = (await simctl('game-container-after', ['get_app_container', DEVICE, GAME_ID, 'app'])).stdout.trim();
        const after = await inventory(afterPath); await put(join(output, 'game-after.json'), { app: afterPath, ...after });
        report.gameUnchanged = gamePath === afterPath && same(before, after);
        report.gameBeforeSha256 = before.treeSha256; report.gameAfterSha256 = after.treeSha256;
        if (!report.gameUnchanged) { report.status = 'failed'; report.gameIntegrityError = 'Game bundle changed during diagnostic run.'; }
      } catch (error) { report.gameUnchanged = null; report.status = 'infrastructure-error'; report.gameIntegrityError = error.message; }
    }
    report.durationMs = Date.now() - started;
    report.diagnosticRemainsInstalled = report.diagnosticInstalled === true;
    await put(join(output, 'report.json'), report);
    process.removeListener('SIGINT', abort); process.removeListener('SIGTERM', abort);
  }
  console.log(JSON.stringify({ status: report.status, report: join(output, 'report.json'), preparedFile: report.preparedFile,
    app: report.app, gameUnchanged: report.gameUnchanged, diagnosticRemainsInstalled: report.diagnosticRemainsInstalled,
    coverage: report.coverage, error: report.error }, null, 2));
  if (!['passed', 'prepared-not-installed'].includes(report.status)) process.exitCode = 1;
}

main(process.argv.slice(2)).catch(error => { console.error(JSON.stringify({ code: error.code || 'harness', message: error.message })); process.exitCode = error.usage ? 2 : 1; });
