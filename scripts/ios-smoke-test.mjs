#!/usr/bin/env node
/** Standalone public XCUITest runner. --prepare never installs or launches the game. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { spawn, execFile } from 'node:child_process';
import { promisify, parseArgs } from 'node:util';

const exec = promisify(execFile);
const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const bundleID = 'dev.roadrushers.prototype';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceFiles = ['RoadRushersSmokeUITests.swift', 'SmokeHarness.xcodeproj/project.pbxproj',
  'SmokeHarness.xcodeproj/xcshareddata/xcschemes/RoadRushersSmoke.xcscheme'];

async function command(executable, args, logfile, timeoutMs) {
  const log = await fs.open(logfile, 'wx'); let timeout = false, stop, kill;
  try {
    const code = await new Promise((resolve, reject) => {
      const child = spawn(executable, args, { detached: true, stdio: ['ignore', log.fd, log.fd] });
      const signal = value => { try { process.kill(-child.pid, value); } catch (error) { if (error.code !== 'ESRCH') throw error; } };
      child.once('error', reject); child.once('exit', (code, signal) => resolve(code ?? (signal ? 1 : 0)));
      stop = setTimeout(() => { timeout = true; signal('SIGTERM'); kill = setTimeout(() => signal('SIGKILL'), 5000); }, timeoutMs);
    });
    return { executable, args, exit: code, timeout, logfile };
  } finally { clearTimeout(stop); clearTimeout(kill); await log.close(); }
}

async function prepare() {
  const directory = await fs.mkdtemp('/tmp/rr-ios-smoke-');
  for (const name of sourceFiles) {
    await fs.mkdir(path.dirname(path.join(directory, name)), { recursive: true });
    await fs.copyFile(path.join(repo, 'tests/native', name), path.join(directory, name));
  }
  const derived = path.join(directory, 'DerivedData');
  const result = await command('xcodebuild', ['build-for-testing', '-project', path.join(directory, 'SmokeHarness.xcodeproj'),
    '-scheme', 'RoadRushersSmoke', '-configuration', 'Debug', '-sdk', 'iphonesimulator',
    '-destination', 'generic/platform=iOS Simulator', '-derivedDataPath', derived, 'CODE_SIGNING_ALLOWED=NO'],
  path.join(directory, 'build-for-testing.log'), 180000);
  const files = await Promise.all(sourceFiles.map(async name => ({ path: name, sha256: sha256(await fs.readFile(path.join(directory, name))) })));
  let xctestrun = null;
  if (result.exit === 0) {
    const products = path.join(derived, 'Build/Products');
    const candidates = (await fs.readdir(products)).filter(name => name.endsWith('.xctestrun'));
    if (candidates.length === 1) xctestrun = path.join(products, candidates[0]);
  }
  const manifest = { schema: 'roadrushers.ios-smoke.v1', createdAt: new Date().toISOString(), directory, bundleID,
    status: result.exit === 0 && xctestrun ? 'runner-built-not-executed' : 'runner-build-failed', result, files, xctestrun,
    isolatedProject: true, gameAppProductIncluded: false, testExecuted: false };
  await fs.writeFile(path.join(directory, 'harness.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(JSON.stringify({ directory, status: manifest.status, logfile: result.logfile, xctestrun }, null, 2));
  if (manifest.status !== 'runner-built-not-executed') process.exitCode = 1;
}

async function appIdentity(simulator) {
  const located = await exec('xcrun', ['simctl', 'get_app_container', simulator, bundleID, 'app'], { timeout: 15000, maxBuffer: 65536 });
  const directory = located.stdout.trim();
  const entries = [];
  async function visit(folder) {
    for (const item of await fs.readdir(folder, { withFileTypes: true })) {
      const full = path.join(folder, item.name), relative = path.relative(directory, full);
      if (item.isDirectory()) await visit(full);
      else if (item.isFile()) { const bytes = await fs.readFile(full); entries.push({ path: relative, bytes: bytes.length, sha256: sha256(bytes) }); }
      else if (item.isSymbolicLink()) entries.push({ path: relative, symbolicLink: await fs.readlink(full) });
    }
  }
  await visit(directory); entries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { bundleID, directory, indexSha256: sha256(await fs.readFile(path.join(directory, 'public/index.html'))),
    treeSha256: sha256(JSON.stringify(entries)), treeHashFormat: 'SHA256 of compact JSON file-entry array ordered by relative path', entries };
}

async function run({ harness, simulator, expectedIndex }) {
  if (!harness || !/^[A-Fa-f0-9-]{36}$/.test(simulator || '') || !/^[a-f0-9]{64}$/.test(expectedIndex || '')) {
    throw new Error('--run requires --harness DIR --simulator UUID --expected-index-sha256 HASH.');
  }
  const manifest = JSON.parse(await fs.readFile(path.join(harness, 'harness.json'), 'utf8'));
  if (manifest.schema !== 'roadrushers.ios-smoke.v1' || manifest.status !== 'runner-built-not-executed' || manifest.bundleID !== bundleID) throw new Error('Invalid or unbuilt harness.');
  for (const file of manifest.files) {
    if (!sourceFiles.includes(file.path) || sha256(await fs.readFile(path.join(harness, file.path))) !== file.sha256) throw new Error('Harness sources changed; prepare a new harness.');
  }
  const before = await appIdentity(simulator);
  if (before.indexSha256 !== expectedIndex) throw new Error('Installed web snapshot differs from the explicitly selected index SHA; no UI test started.');
  const output = await fs.mkdtemp(path.join(harness, 'run-'));
  await fs.writeFile(path.join(output, 'app-before.json'), JSON.stringify(before, null, 2) + '\n');
  const resultBundle = path.join(output, 'Smoke.xcresult');
  const result = await command('xcodebuild', ['test-without-building', '-xctestrun', manifest.xctestrun,
    '-destination', `platform=iOS Simulator,id=${simulator}`, '-destination-timeout', '20',
    '-parallel-testing-enabled', 'NO', '-maximum-concurrent-test-simulator-destinations', '1',
    '-test-timeouts-enabled', 'YES', '-default-test-execution-time-allowance', '120',
    '-maximum-test-execution-time-allowance', '120', '-resultBundlePath', resultBundle,
    '-only-testing:RoadRushersSmokeUITests/RoadRushersSmokeUITests/testTimeAttackStartPauseRestartExit'],
  path.join(output, 'test.log'), 240000);
  let after = null, comparisonError = null;
  try { after = await appIdentity(simulator); await fs.writeFile(path.join(output, 'app-after.json'), JSON.stringify(after, null, 2) + '\n'); }
  catch { comparisonError = 'Could not identify the installed app after the test.'; }
  const exportResult = await command('xcrun', ['xcresulttool', 'export', 'attachments', '--path', resultBundle,
    '--output-path', path.join(output, 'attachments')], path.join(output, 'export.log'), 30000);
  const summaryResult = await command('xcrun', ['xcresulttool', 'get', 'test-results', 'summary', '--path', resultBundle],
    path.join(output, 'test-summary.json'), 30000);
  let testCounts = null;
  if (summaryResult.exit === 0) {
    try {
      const summary = JSON.parse(await fs.readFile(summaryResult.logfile, 'utf8'));
      testCounts = { total: summary.totalTestCount, passed: summary.passedTests, failed: summary.failedTests,
        skipped: summary.skippedTests, expectedFailures: summary.expectedFailures };
    } catch { /* A missing/unreadable summary cannot count as a passing smoke test. */ }
  }
  const oneTestPassed = testCounts?.total === 1 && testCounts.passed === 1 && testCounts.failed === 0 &&
    testCounts.skipped === 0 && testCounts.expectedFailures === 0;
  const unchanged = Boolean(after && before.treeSha256 === after.treeSha256);
  const report = { schema: 'roadrushers.ios-smoke-result.v1', generatedAt: new Date().toISOString(), simulator, bundleID, output,
    resultBundle, result, exportResult, summaryResult, testCounts, indexSha256: before.indexSha256, appUnchanged: unchanged, comparisonError,
    status: result.exit === 0 && exportResult.exit === 0 && oneTestPassed && unchanged ? 'test-command-passed-review-attachments' : 'failed-or-incomplete',
    scope: 'Automated native UI navigation only. No human driving, complete lap, FPS, input latency or physical-device performance claim.' };
  await fs.writeFile(path.join(output, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  if (report.status !== 'test-command-passed-review-attachments') process.exitCode = 1;
}

try {
  const { values } = parseArgs({ options: { prepare: { type: 'boolean' }, run: { type: 'boolean' }, harness: { type: 'string' },
    simulator: { type: 'string' }, 'expected-index-sha256': { type: 'string' } } });
  if (Boolean(values.prepare) === Boolean(values.run)) throw new Error('Choose exactly one action: --prepare or --run.');
  if (values.prepare) await prepare();
  else await run({ harness: values.harness, simulator: values.simulator, expectedIndex: values['expected-index-sha256'] });
} catch (error) { console.error(error.message); process.exitCode = 1; }
