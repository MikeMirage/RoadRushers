#!/usr/bin/env node
import { readFile, writeFile, mkdir, mkdtemp, rm, stat, copyFile, realpath } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { runInThisContext } from 'node:vm';
import { platform, release, arch } from 'node:os';
import assert from 'node:assert/strict';

const SELF = fileURLToPath(import.meta.url), ROOT = resolve(dirname(SELF), '..');
const EVENTS = ['ta-oval-v1', 'ta-esses-v1', 'ta-hairpin-v1', 'ta-puerto-v1', 'ta-aserradero-v1', 'ta-faro-v1'];
const MAX_FILE = 32 * 1024 * 1024, MAX_LOG = 2 * 1024 * 1024;
// The existing attempt/ghost contract uses 1e-7 s. Ghost poses are quantized to
// 1e-4 units; allow one quantum + 1e-12 representation noise, report exactness too.
const TOLERANCES = Object.freeze({ timeSeconds: 1e-7, checkpointSeconds: 1e-7,
  ghostTimeSeconds: 1e-7, ghostPoseAbsolute: 1e-4 + 1e-12, timeMs: 0, ticks: 0 });
const GHOST_FIELDS = ['time', 'x', 'y', 'z', 'heading', 'pitch', 'roll', 'steer', 'speed', 'distance'];
const exact = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const errorInfo = error => {
  const causes = [];
  for (let next = error.cause; next && causes.length < 8; next = next.cause) causes.push(String(next.message || next));
  return { code: error.code || 'harness', message: error.message || String(error), ...(causes.length ? { causes } : {}) };
};
async function json(path) {
  const info = await stat(path);
  if (!info.isFile() || info.size > MAX_FILE) throw new Error('Missing, non-file or oversized probe JSON.');
  const bytes = await readFile(path);
  if (bytes.length > MAX_FILE) throw new Error('Probe JSON grew beyond its limit.');
  return JSON.parse(bytes.toString('utf8'));
}
const put = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + '\n');

/** Every subprocess has a wall deadline, bounded logs and a process-group kill.
 * No shell interpolation; Swift/compiler caches are local to this run. */
function processJob(command, args, { cwd = ROOT, env = process.env, timeoutMs = 60000, signal } = {}) {
  return new Promise((resolveJob, rejectJob) => {
    const started = Date.now();
    const child = spawn(command, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const parts = { stdout: [], stderr: [] }, sizes = { stdout: 0, stderr: 0 };
    let failure = null, settled = false;
    const stop = (code, message) => {
      if (!failure) failure = Object.assign(new Error(message), { code });
      try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch { /* Already closed. */ } }
    };
    const abort = () => stop('cancelled', 'Engine check cancelled.');
    const timer = setTimeout(() => stop('timeout', `Process exceeded ${timeoutMs} ms.`), timeoutMs);
    signal?.addEventListener('abort', abort, { once: true });
    if (signal?.aborted) abort();
    for (const stream of ['stdout', 'stderr']) child[stream].on('data', chunk => {
      sizes[stream] += chunk.length;
      if (sizes[stream] > MAX_LOG) stop('output-limit', 'Process log exceeds 2 MiB.');
      else parts[stream].push(chunk);
    });
    const finish = (code, childSignal, spawnError) => {
      if (settled) return; settled = true;
      clearTimeout(timer); signal?.removeEventListener('abort', abort);
      const result = { command, args, exitCode: code, signal: childSignal, durationMs: Date.now() - started,
        stdout: Buffer.concat(parts.stdout).toString(), stderr: Buffer.concat(parts.stderr).toString() };
      if (spawnError || failure || code !== 0) {
        const error = spawnError || failure || Object.assign(new Error(`Process exited ${code}.`), { code: 'process-exit' });
        error.processResult = result; rejectJob(error);
      } else resolveJob(result);
    };
    child.on('error', error => finish(null, null, error));
    child.on('close', (code, childSignal) => finish(code, childSignal));
  });
}

function envelopeIssues(value) {
  const issues = [];
  if (value?.version !== 1 || value?.source !== 'synthetic-engine-diagnostic-not-for-ranking' ||
      value.utf8AdapterSelfTest !== true || !exact(value.eventIds, EVENTS) ||
      !exact(value.attempts?.map(attempt => attempt.eventId), EVENTS)) issues.push('coverage-or-envelope');
  return issues;
}

function shapeIssues(value) {
  const issues = [];
  if (!value || value.status !== 'verified-offline' || value.authority !== 'resimulated-inputs' ||
      !EVENTS.includes(value.eventId) || typeof value.contextKey !== 'string' || typeof value.rulesSignature !== 'string') issues.push('authority');
  if (!Number.isSafeInteger(value?.ticks) || value.ticks < 1 || value.ticks > 21600 ||
      !Number.isFinite(value?.time) || value.time <= 0 || value.time > 180 || value.timeMs !== Math.round(value.time * 1000)) issues.push('finish');
  const splits = value?.splits;
  if (!splits || splits.version !== 1 || splits.contextKey !== value.contextKey ||
      !exact(splits.gates, Array.from({ length: 8 }, (_, i) => (i + 1) / 8)) || splits.times?.length !== 8 ||
      splits.duration !== value.time || splits.times?.at(-1) !== value.time ||
      !splits.times?.every((time, i) => Number.isFinite(time) && time > (i ? splits.times[i - 1] : 0))) issues.push('eight-checkpoints');
  const ghost = value?.ghost, frames = ghost?.frames;
  if (!ghost || ghost.version !== 1 || ghost.duration !== value.time || !Array.isArray(frames) || frames.length < 2 || frames.length > 6001 ||
      frames[0]?.[0] !== 0 || frames.at(-1)?.[0] !== value.time ||
      !frames.every((frame, i) => Array.isArray(frame) && frame.length === 10 && frame.every(Number.isFinite) && (i === 0 || frame[0] > frames[i - 1][0]))) issues.push('ghost-shape');
  return issues;
}

function compareResults(expected, actual) {
  const issues = [...shapeIssues(expected).map(issue => `source-${issue}`), ...shapeIssues(actual).map(issue => `target-${issue}`)];
  if (issues.length) return { passed: false, issues };
  for (const field of ['eventId', 'contextKey', 'rulesSignature', 'ticks', 'timeMs', 'medal']) if (expected[field] !== actual[field]) issues.push(field);
  const timeDelta = actual.time - expected.time;
  if (Math.abs(timeDelta) > TOLERANCES.timeSeconds) issues.push('time-tolerance');
  const checkpointDeltas = actual.splits.times.map((time, i) => time - expected.splits.times[i]);
  if (checkpointDeltas.some(delta => Math.abs(delta) > TOLERANCES.checkpointSeconds)) issues.push('checkpoint-tolerance');
  const a = expected.ghost.frames, b = actual.ghost.frames;
  const maxima = Object.fromEntries(GHOST_FIELDS.map(field => [field, 0]));
  const unequal = Object.fromEntries(GHOST_FIELDS.map(field => [field, 0]));
  if (a.length !== b.length) issues.push('ghost-frame-count');
  else for (let row = 0; row < a.length; row++) for (let column = 0; column < GHOST_FIELDS.length; column++) {
    const field = GHOST_FIELDS[column], delta = Math.abs(b[row][column] - a[row][column]);
    maxima[field] = Math.max(maxima[field], delta);
    if (a[row][column] !== b[row][column]) unequal[field]++;
  }
  for (const field of GHOST_FIELDS) if (maxima[field] > (field === 'time' ? TOLERANCES.ghostTimeSeconds : TOLERANCES.ghostPoseAbsolute)) issues.push(`ghost-${field}-tolerance`);
  return { passed: issues.length === 0, issues, sourceTime: expected.time, targetTime: actual.time,
    sourceTimeMs: expected.timeMs, targetTimeMs: actual.timeMs, sourceTicks: expected.ticks, targetTicks: actual.ticks,
    timeDeltaSeconds: timeDelta, timeFloatExact: expected.time === actual.time,
    checkpointDeltasSeconds: checkpointDeltas, checkpointsFloatExact: exact(expected.splits, actual.splits),
    sourceGhostFrames: a.length, targetGhostFrames: b.length, ghostFloatExact: exact(expected.ghost, actual.ghost),
    ghostMaxAbsoluteDelta: maxima, ghostUnequalValues: unequal };
}

function checksPass(attempt) {
  return attempt?.ok === true && exact(Object.keys(attempt.negativeChecks || {}).sort(), ['claimedClientTime', 'oneTickExtra', 'oneTickShort']) &&
    Object.entries({ oneTickShort: 'incomplete', oneTickExtra: 'trailing-ticks', claimedClientTime: 'schema' })
      .every(([key, code]) => attempt.negativeChecks[key]?.passed === true && attempt.negativeChecks[key]?.rejected === true && attempt.negativeChecks[key]?.code === code);
}

function compareEnvelopes(source, target, direction, { capture = false } = {}) {
  const envelopeErrors = [...envelopeIssues(source), ...envelopeIssues(target)];
  return EVENTS.map((eventId, i) => {
    const a = source?.attempts?.[i], b = target?.attempts?.[i];
    const comparison = a?.ok && b?.ok ? compareResults(a.verified, b.verified) : { passed: false, issues: ['generation-or-verification-rejected'] };
    const issues = [...envelopeErrors, ...comparison.issues];
    if (!checksPass(a) || !checksPass(b)) issues.push('first-finish-negative-controls');
    if (capture && (!a?.capture || a.capture.source !== 'synthetic-fixture-not-for-ranking' || a.capture.ticks !== a.verified?.ticks ||
        a.capture.timeMs !== a.verified?.timeMs || Math.abs(a.capture.time - a.verified?.time) > TOLERANCES.timeSeconds ||
        !exact(a.capture.splits, a.verified?.splits))) issues.push('capture-vs-own-verifier');
    return { eventId, direction, ...comparison, passed: issues.length === 0, issues,
      ...(a?.error ? { sourceError: a.error } : {}), ...(b?.error ? { targetError: b.error } : {}) };
  });
}

async function bundle(root, temporary) {
  const require = createRequire(join(root, 'package.json'));
  const { rolldown } = await import(pathToFileURL(require.resolve('rolldown')).href);
  const build = await rolldown({ input: join(root, 'tests/fixtures/replay-engine-probe.js'), platform: 'browser',
    onwarn(warning) { throw new Error(`Bundle warning must be reviewed: ${warning.message}`); } });
  try {
    const { output } = await build.write({ file: join(temporary, 'probe.bundle.js'), format: 'iife', name: 'ReplayEngineProbe', minify: false });
    if (output.length !== 1 || output[0].type !== 'chunk' || output[0].imports.length || output[0].dynamicImports.length) throw new Error('Probe must be one closed JavaScript bundle.');
    const modules = [];
    for (const path of Object.keys(output[0].modules).sort()) {
      if (path.startsWith('\0')) continue;
      const bytes = await readFile(path);
      modules.push({ path: relative(root, path), bytes: bytes.length, sha256: hash(bytes) });
    }
    await put(join(temporary, 'source-manifest.json'), { bundleSha256: hash(await readFile(join(temporary, 'probe.bundle.js'))), modules,
      rolldown: require('rolldown/package.json').version, vite: require('vite/package.json').version,
      node: process.version, lockSha256: hash(await readFile(join(root, 'package-lock.json'))) });
  } finally { await build.close(); }
}

async function nodeProbe(mode, source, requestPath, outputPath) {
  globalThis.__replayEngineHost = { engine: 'V8', version: process.versions.v8, node: process.version,
    embedding: mode === '--internal-node' ? 'Node bundled IIFE' : 'Node source ESM', os: `${platform()} ${release()}`, architecture: arch(), textEncoder: 'Node native' };
  let run;
  if (mode === '--internal-node') {
    runInThisContext(await readFile(source, 'utf8'), { filename: source });
    run = globalThis.ReplayEngineProbe?.run;
  } else ({ run } = await import(pathToFileURL(source).href));
  if (typeof run !== 'function') throw new Error('Missing run export in probe.');
  const output = run(JSON.stringify(await json(requestPath)));
  if (Buffer.byteLength(output) > MAX_FILE) throw new Error('Probe output exceeds 32 MiB.');
  await writeFile(outputPath, output);
}

async function selfTest() {
  const valid = { status: 'verified-offline', authority: 'resimulated-inputs', eventId: EVENTS[0], contextKey: 'context', rulesSignature: 'rules',
    ticks: 120, time: 1, timeMs: 1000, medal: 1,
    splits: { version: 1, contextKey: 'context', gates: Array.from({ length: 8 }, (_, i) => (i + 1) / 8), times: Array.from({ length: 8 }, (_, i) => (i + 1) / 8), duration: 1 },
    ghost: { version: 1, duration: 1, frames: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0, 0, 0, 0, 1]] } };
  assert.equal(compareResults(valid, valid).passed, true);
  for (const change of [v => v.ticks++, v => v.timeMs++, v => v.splits.times.pop(), v => v.ghost.frames[1][1] += 0.001,
    v => v.ghost.frames.pop(), v => v.contextKey = 'other']) {
    const damaged = structuredClone(valid); change(damaged); assert.equal(compareResults(valid, damaged).passed, false);
  }
  const within = structuredClone(valid); within.ghost.frames[1][1] += 1e-4;
  assert.equal(compareResults(valid, within).passed, true); assert.equal(compareResults(valid, within).ghostFloatExact, false);
  assert.ok(envelopeIssues({ version: 1, eventIds: EVENTS.slice(1), attempts: [] }).length);
  assert.equal(checksPass({ ok: true, negativeChecks: {} }), false);
  assert.ok(compareEnvelopes(null, null, 'missing').every(row => !row.passed));
  await assert.rejects(processJob(process.execPath, ['-e', 'setTimeout(() => {}, 10000)'], { timeoutMs: 20 }), error => error.code === 'timeout');
  await assert.rejects(processJob(process.execPath, ['-e', 'process.exit(7)']), error => error.code === 'process-exit' && error.processResult.exitCode === 7);
  await assert.rejects(processJob(process.execPath, ['-e', 'process.stdout.write("x".repeat(3 * 1024 * 1024))']), error => error.code === 'output-limit');
  const controller = new AbortController(); controller.abort();
  await assert.rejects(processJob(process.execPath, ['-e', 'setTimeout(() => {}, 10000)'], { signal: controller.signal }), error => error.code === 'cancelled');
  console.log('Harness self-test passed: comparisons, mandatory coverage, finish controls, timeout, output limit, nonzero child and cancellation.');
}

async function main(args) {
  if (args[0] === '--internal-bundle') return bundle(args[1], args[2]);
  if (['--internal-node', '--internal-direct'].includes(args[0])) return nodeProbe(...args);
  if (args.length === 1 && args[0] === '--self-test') return selfTest();
  if (args.length === 1 && args[0] === '--help') {
    console.log('Usage: node scripts/check-replay-engines.mjs [--out NEW_DIRECTORY] [--timeout-ms 60000] [--bundle-node NODE_EXECUTABLE]\nmacOS + Xcode Swift + installed Rolldown required. No download or mobile build.\n--bundle-node optionally separates the bundler runtime; verification always uses the invoking Node.\nExit 0: all six events pass both directions and source control; 1: mismatch/infrastructure; 2: usage.\n--self-test checks harness guards without compiling Swift.'); return;
  }
  let out = null, timeoutMs = 60000, bundleNode = process.execPath;
  for (let i = 0; i < args.length; i += 2) {
    if (!args[i + 1] || !['--out', '--timeout-ms', '--bundle-node'].includes(args[i])) throw Object.assign(new Error('Use --help for supported arguments.'), { usage: true });
    if (args[i] === '--out') out = resolve(args[i + 1]);
    else if (args[i] === '--bundle-node') bundleNode = resolve(args[i + 1]);
    else timeoutMs = Number(args[i + 1]);
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 10 || timeoutMs > 120000) throw Object.assign(new Error('timeout-ms must be an integer from 10 to 120000.'), { usage: true });
  if (platform() !== 'darwin') throw new Error('Native JavaScriptCore probe requires macOS.');
  const temporary = await mkdtemp('/tmp/rr-replay-engines-');
  out ||= join(ROOT, 'artifacts/production-week/engine-check', `run-${new Date().toISOString().replace(/[:.]/g, '-')}`);
  await mkdir(dirname(out), { recursive: true });
  try { await mkdir(out); } catch (error) { await rm(temporary, { recursive: true, force: true }); throw error; }
  const controller = new AbortController(), cancel = () => controller.abort();
  process.once('SIGINT', cancel); process.once('SIGTERM', cancel);
  const started = Date.now(), deadline = started + 300000;
  const report = { version: 1, createdAt: new Date().toISOString(), status: 'running', source: 'synthetic-engine-diagnostic-not-for-ranking',
    expectedEvents: EVENTS, tolerances: TOLERANCES, timeoutMs, totalDeadlineMs: 300000,
    scope: 'macOS JavaScriptCore JSContext vs Node V8; not WKWebView, iPhone, Android, human input or online acceptance', jobs: [] };
  const environment = { ...process.env, CLANG_MODULE_CACHE_PATH: join(temporary, 'clang-cache'),
    SWIFT_MODULECACHE_PATH: join(temporary, 'swift-cache'), XDG_CACHE_HOME: join(temporary, 'cache'), TMPDIR: temporary };
  async function job(label, command, argv, limit = timeoutMs) {
    try {
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw Object.assign(new Error('Total engine-check deadline exceeded.'), { code: 'timeout' });
      const result = await processJob(command, argv, { env: environment, timeoutMs: Math.min(limit, remaining), signal: controller.signal });
      await writeFile(join(out, `${label}.log`), `${result.stdout}${result.stderr}`);
      report.jobs.push({ label, ...result, stdout: undefined, stderr: undefined });
      return result;
    } catch (error) {
      await writeFile(join(out, `${label}.log`), `${error.processResult?.stdout || ''}${error.processResult?.stderr || ''}\n${error.message}\n`);
      report.jobs.push({ label, ...(error.processResult || {}), stdout: undefined, stderr: undefined, error: errorInfo(error) }); throw error;
    }
  }
  try {
    await job('bundle', bundleNode, [SELF, '--internal-bundle', ROOT, temporary]);
    const bundlePath = join(temporary, 'probe.bundle.js'), binary = join(temporary, 'ReplayEngineProbe');
    const swift = join(ROOT, 'scripts/native/ReplayEngineProbe.swift');
    await copyFile(bundlePath, join(out, 'probe.bundle.js'));
    await copyFile(join(temporary, 'source-manifest.json'), join(out, 'source-manifest.json'));
    report.harness = { scriptSha256: hash(await readFile(SELF)), swiftSha256: hash(await readFile(swift)),
      sourceManifest: 'source-manifest.json', bundle: 'probe.bundle.js' };
    await job('swift-version', '/usr/bin/xcrun', ['swiftc', '--version']);
    await job('compile-swift', '/usr/bin/xcrun', ['swiftc', swift, '-framework', 'JavaScriptCore',
      '-module-cache-path', join(temporary, 'swift-cache'), '-o', binary], Math.min(120000, timeoutMs * 2));
    const generatePath = join(temporary, 'generate.json'); await put(generatePath, { mode: 'generate' });
    await job('v8-generate', process.execPath, [SELF, '--internal-node', bundlePath, generatePath, join(out, 'v8-generated.json')]);
    await job('jsc-generate', binary, [bundlePath, generatePath, join(out, 'jsc-generated.json')]);
    const v8 = await json(join(out, 'v8-generated.json')), jsc = await json(join(out, 'jsc-generated.json'));
    report.engines = { v8: v8.host, javascriptCore: jsc.host };
    for (const [name, generated] of [['v8', v8], ['jsc', jsc]]) {
      if (envelopeIssues(generated).length) throw new Error(`${name} omitted required event coverage.`);
      await put(join(temporary, `${name}-inputs.json`), { mode: 'verify', attempts: generated.attempts.map(({ eventId, serialized }) => ({ eventId, serialized })) });
    }
    await job('v8-to-jsc', binary, [bundlePath, join(temporary, 'v8-inputs.json'), join(out, 'v8-to-jsc.json')]);
    await job('jsc-to-v8', process.execPath, [SELF, '--internal-node', bundlePath, join(temporary, 'jsc-inputs.json'), join(out, 'jsc-to-v8.json')]);
    for (const name of ['v8', 'jsc']) await job(`${name}-to-v8-source`, process.execPath, [SELF, '--internal-direct',
      join(ROOT, 'tests/fixtures/replay-engine-probe.js'), join(temporary, `${name}-inputs.json`), join(out, `${name}-to-v8-source.json`)]);
    const v8ToJsc = await json(join(out, 'v8-to-jsc.json')), jscToV8 = await json(join(out, 'jsc-to-v8.json'));
    const v8Source = await json(join(out, 'v8-to-v8-source.json')), jscSource = await json(join(out, 'jsc-to-v8-source.json'));
    report.comparisons = [
      ...compareEnvelopes(v8, v8ToJsc, 'V8 → JavaScriptCore', { capture: true }),
      ...compareEnvelopes(jsc, jscToV8, 'JavaScriptCore → V8', { capture: true }),
    ];
    report.sourceControls = [
      ...compareEnvelopes(v8, v8Source, 'V8 bundle → V8 source', { capture: true }),
      ...compareEnvelopes(jsc, jscSource, 'JavaScriptCore bundle → V8 source', { capture: true }),
    ];
    report.independentPilotInputs = EVENTS.map((eventId, i) => ({ eventId,
      serializedEqual: typeof v8.attempts[i].serialized === 'string' && v8.attempts[i].serialized === jsc.attempts[i].serialized,
      v8Sha256: v8.attempts[i].serialized ? hash(v8.attempts[i].serialized) : null,
      jscSha256: jsc.attempts[i].serialized ? hash(jsc.attempts[i].serialized) : null }));
    report.status = [...report.comparisons, ...report.sourceControls].every(row => row.passed) ? 'passed' : 'failed';
    const verifications = [v8, jsc, v8ToJsc, jscToV8, v8Source, jscSource].flatMap(value => value.attempts);
    const negativeChecks = verifications.flatMap(value => Object.values(value.negativeChecks || {}));
    report.coverage = { attemptsRequiredPerEngine: 6, generatedPassed: { v8: v8.attempts.filter(attempt => attempt.ok).length,
      javascriptCore: jsc.attempts.filter(attempt => attempt.ok).length }, crossEngineComparisons: report.comparisons.length,
      sourceControlComparisons: report.sourceControls.length, checkpointsPerAttempt: 8,
      successfulVerifications: verifications.filter(value => value.ok).length,
      negativeControlsPerVerification: 3, negativeChecks: negativeChecks.length, passedNegativeChecks: negativeChecks.filter(value => value.passed).length,
      allFloatExact: report.comparisons.every(row => row.timeFloatExact && row.checkpointsFloatExact && row.ghostFloatExact) };
  } catch (error) { report.status = 'infrastructure-error'; report.error = errorInfo(error); }
  finally {
    report.durationMs = Date.now() - started;
    await put(join(out, 'report.json'), report);
    await rm(temporary, { recursive: true, force: true });
    process.removeListener('SIGINT', cancel); process.removeListener('SIGTERM', cancel);
  }
  console.log(JSON.stringify({ status: report.status, report: join(out, 'report.json'),
    coverage: report.coverage || null, error: report.error || null }, null, 2));
  if (report.status !== 'passed') process.exitCode = 1;
}

export { EVENTS, TOLERANCES, compareEnvelopes, envelopeIssues, processJob };
const invokedPath = process.argv[1] ? await realpath(process.argv[1]).catch(() => null) : null;
if (invokedPath === SELF) main(process.argv.slice(2)).catch(error => { console.error(JSON.stringify(errorInfo(error))); process.exitCode = error.usage ? 2 : 1; });
