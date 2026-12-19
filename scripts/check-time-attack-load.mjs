#!/usr/bin/env node
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { fork } from 'node:child_process';
import { setMaxListeners } from 'node:events';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { assertTimeAttackRuleset } from './time-attack-ruleset-contract.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const childFile = fileURLToPath(new URL('../tests/fixtures/time-attack-load-server.mjs', import.meta.url));
const SCENARIOS = ['burst', 'quota', 'bodies'], DEADLINE_MS = 45000;
const ERROR_CODES = new Set(['queue-full', 'rate-limit', 'body-too-large', 'request-timeout', 'service-unavailable']);
class CheckFailure extends Error { constructor(code) { super(code); this.code = code; } }
const requireCheck = (condition, code) => { if (!condition) throw new CheckFailure(code); };
const round = value => Math.round(value * 1000) / 1000;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
function summaries(samples) {
  const summarize = values => {
    const sorted = values.map(value => value.ms).sort((a, b) => a - b);
    return { count: sorted.length, p50Ms: round(sorted[Math.max(0, Math.ceil(sorted.length * .5) - 1)] || 0),
      p95Ms: round(sorted[Math.max(0, Math.ceil(sorted.length * .95) - 1)] || 0), maxMs: round(sorted.at(-1) || 0),
      statusCodes: Object.fromEntries([...new Set(values.map(value => value.status))].sort((a, b) => a - b).map(status => [status, values.filter(value => value.status === status).length])),
      errorCodes: Object.fromEntries([...new Set(values.map(value => value.errorCode).filter(Boolean))].sort().map(code => [code, values.filter(value => value.errorCode === code).length])) };
  };
  return { all: summarize(samples), groups: Object.fromEntries([...new Set(samples.map(value => value.group))].map(group => [group, summarize(samples.filter(value => value.group === group))])) };
}
function client({ port, agent, signal, samples }) {
  let requestCount = 0, requestBytes = 0;
  const request = (route, { method = 'GET', token, key, body = '', group = 'setup', slow = false, ghost = false } = {}) => {
    requireCheck(++requestCount <= 140, 'client-request-bound');
    const bytes = slow ? 1 : Buffer.byteLength(body); requestBytes += bytes;
    requireCheck(bytes <= 512 * 1024 + 1 && requestBytes <= 8 * 1024 * 1024, 'client-body-bound');
    const started = performance.now();
    return new Promise((resolve, reject) => {
      let settled = false, timer;
      const finish = (error, value) => {
        if (settled) return; settled = true; clearTimeout(timer);
        const code = value?.value?.error?.code;
        samples.push({ group, status: value?.status || 0, ms: performance.now() - started,
          errorCode: ERROR_CODES.has(code) ? code : error ? 'transport-or-client-failure' : value?.status >= 400 ? 'other' : null });
        if (error) reject(error); else resolve(value);
      };
      const req = http.request({ host: '127.0.0.1', port, path: route, method, agent, signal,
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(key ? { 'Idempotency-Key': key } : {}),
          ...(method === 'POST' ? { 'Content-Type': 'application/json', 'Content-Length': slow ? 100 : bytes } : {}) } }, res => {
        const chunks = []; let received = 0;
        res.on('data', chunk => {
          received += chunk.length;
          if (received > (ghost ? 2 * 1024 * 1024 : 64 * 1024)) { finish(new CheckFailure('response-bound')); res.destroy(); return; }
          chunks.push(chunk);
        });
        res.once('error', () => finish(new CheckFailure('http-response')));
        res.once('end', () => {
          try {
            const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
            finish(null, { status: res.statusCode, value, retryAfter: res.headers['retry-after'] });
          } catch { finish(new CheckFailure('http-json')); }
          if (slow) req.destroy();
        });
      });
      req.once('error', () => finish(new CheckFailure(signal.aborted ? 'scenario-deadline' : 'http-transport')));
      timer = setTimeout(() => { finish(new CheckFailure('client-deadline')); req.destroy(); }, 8000);
      if (slow) { req.flushHeaders(); req.write('{'); } else req.end(body);
    });
  };
  return { request, totals: () => ({ requests: requestCount, sentBodyBytes: requestBytes }) };
}
function checkMetrics(value) {
  requireCheck(value && value.sampled.samples > 0 && value.sampled.peakRssBytes > 0, 'metrics-missing');
  const p = value.sampled.maxPool, h = value.sampled.maxHttp;
  requireCheck(p.active <= 2 && p.queued <= 8 && p.workers <= 2 && p.retiring <= 2 &&
    h.activeRequests <= 64 && h.inFlight <= 32 && h.quotaEntries <= 1024, 'observed-bound-violation');
}
async function scenarioCheck(name, run, contract) {
  const began = performance.now(), abort = new AbortController(), samples = [];
  setMaxListeners(160, abort.signal); // Bounded shared cancellation for at most140 requests.
  const stopRequested = () => abort.abort();
  const nonce = randomBytes(16).toString('hex'), pending = new Map();
  let parentDirectory = null, owned = null, parentRemoved = false;
  const agent = new http.Agent({ keepAlive: false, maxSockets: name === 'burst' ? 32 : 4, maxTotalSockets: name === 'burst' ? 32 : 4 });
  let child, exited = false, exitCode, forced = false, stopped, sequence = 0, failure = null, response, observed = null;
  // Reserve4s of the45s scenario budget for termination and owned-dir cleanup.
  const watchdog = setTimeout(() => abort.abort(), Math.max(1, DEADLINE_MS - 4000 - (performance.now() - began)));
  let resolveExit; const exit = new Promise(resolve => { resolveExit = resolve; });
  const waitMessage = key => new Promise((resolve, reject) => {
    const onAbort = () => { pending.delete(key); reject(new CheckFailure('scenario-deadline')); };
    if (abort.signal.aborted) return onAbort();
    abort.signal.addEventListener('abort', onAbort, { once: true });
    pending.set(key, { resolve: value => { abort.signal.removeEventListener('abort', onAbort); resolve(value); },
      reject: error => { abort.signal.removeEventListener('abort', onAbort); reject(error); } });
  });
  const command = async type => {
    const id = ++sequence; requireCheck(id <= 8 && child.connected, 'ipc-command');
    const awaited = waitMessage(`${type === 'stop' ? 'stopped' : 'inspection'}:${id}`);
    child.send({ version: 1, type, nonce, id }); return awaited;
  };
  try {
    process.once('SIGINT', stopRequested); process.once('SIGTERM', stopRequested);
    parentDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-ta-load-'));
    owned = await fs.lstat(parentDirectory); await fs.chmod(parentDirectory, 0o700);
    const readyPromise = waitMessage('ready');
    const env = { ...process.env }; delete env.NODE_OPTIONS;
    child = fork(childFile, [], { cwd: root, execArgv: [], env, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    child.stdout.resume(); child.stderr.resume(); // Never forward accidental secrets, paths or stack traces.
    child.once('error', () => { for (const waiter of pending.values()) waiter.reject(new CheckFailure('child-start')); pending.clear(); });
    child.once('exit', code => {
      exited = true; exitCode = code; resolveExit();
      for (const waiter of pending.values()) waiter.reject(new CheckFailure('child-exited')); pending.clear();
    });
    child.once('close', code => { if (!exited) { exited = true; exitCode = code; resolveExit(); } });
    child.on('message', message => {
      if (!message || message.version !== 1 || message.nonce !== nonce || message.scenario !== name) { abort.abort(); return; }
      const key = message.type === 'ready' ? 'ready' : `${message.type}:${message.id}`;
      const waiter = pending.get(key);
      if (waiter) { pending.delete(key); waiter.resolve(message); }
      else if (message.type === 'stopped' && message.failure) {
        for (const waiting of pending.values()) waiting.reject(new CheckFailure('child-failure')); pending.clear(); abort.abort();
      }
    });
    child.send({ version: 1, type: 'start', scenario: name, nonce, parentDirectory });
    const ready = await readyPromise;
    requireCheck(Number.isInteger(ready.port) && ready.port > 1024 && ready.port <= 65535 && ![5187, 5191].includes(ready.port) &&
      ready.challengeId === 'load_synthetic_challenge_v1' && ready.courseEventId === run.eventId &&
      ready.rulesetContractSha256 === contract.contractSha256, 'handshake');
    const transport = client({ port: ready.port, agent, signal: abort.signal, samples }), request = transport.request;
    const submissions = `/v2/challenges/${ready.challengeId}/submissions`, boardPath = `/v2/challenges/${ready.challengeId}/leaderboard`;
    if (name === 'burst') {
      const identities = [];
      for (let i = 0; i < 4; i++) {
        const created = await request('/v2/identities', { method: 'POST' });
        requireCheck(created.status === 201 && typeof created.value.token === 'string', 'identity-setup'); identities.push(created.value);
      }
      const requests = Array.from({ length: 64 }, (_, i) => ({ player: i % 4, key: `load_synthetic_request_${String(i).padStart(3, '0')}` }));
      const burst = requests.map(item => request(submissions, { method: 'POST', token: identities[item.player].token, key: item.key, body: run.serialized, group: 'burst' }));
      const probes = Array.from({ length: 4 }, () => request('/v1/health', { group: 'health-scheduled-with-burst' }));
      const [results, health] = await Promise.all([Promise.all(burst), Promise.all(probes)]);
      requireCheck(health.every(item => item.status === 200), 'burst-health');
      requireCheck(results.every(item => item.status === 201 || item.status === 429 && item.value.error?.code === 'queue-full' && Number(item.retryAfter) > 0), 'burst-status');
      const accepted = results.flatMap((result, index) => result.status === 201 ? [{ receipt: result.value.receipt, ...requests[index] }] : []);
      requireCheck(accepted.length > 0 && new Set(accepted.map(item => item.receipt?.submissionId)).size === accepted.length, 'receipt-uniqueness');
      requireCheck(accepted.every(item => typeof item.receipt?.submissionId === 'string' &&
        item.receipt.playerId === identities[item.player].playerId && item.receipt.challengeId === ready.challengeId &&
        item.receipt.courseEventId === run.eventId && item.receipt.timeMs === Math.round(run.time * 1000) && item.receipt.time === run.time), 'receipt-binding');
      requireCheck(results.some(item => item.status === 429), 'burst-not-saturated');
      observed = (await command('inspect')).metrics; checkMetrics(observed);
      requireCheck(observed.pool.active === 0 && observed.pool.queued === 0 && observed.http.inFlight === 0 && observed.databaseRows.submissions === accepted.length, 'burst-drain');
      const board = await request(boardPath, { group: 'ranking' });
      const players = new Set(accepted.map(item => identities[item.player].playerId));
      requireCheck(observed.databaseRows.identities === 4 && observed.databaseRows.personal_bests === players.size &&
        observed.databaseRows.verified_ghosts === players.size, 'pb-ghost-counts');
      requireCheck(board.status === 200 && board.value.challengeId === ready.challengeId && board.value.entries.length === players.size &&
        board.value.entries.every(row => players.has(row.playerId) && row.ghostAvailable && row.rank === 1 && row.timeMs === Math.round(run.time * 1000) &&
          accepted.some(item => item.receipt.submissionId === row.submissionId && item.receipt.playerId === row.playerId && item.receipt.improved)), 'ranking');
      for (const row of board.value.entries) {
        const ghost = await request(`/v2/challenges/${ready.challengeId}/ghosts/${row.submissionId}`, { group: 'ghost', ghost: true });
        requireCheck(ghost.status === 200 && ghost.value.submissionId === row.submissionId && ghost.value.playerId === row.playerId &&
          ghost.value.challengeId === ready.challengeId && ghost.value.courseEventId === run.eventId && ghost.value.timeMs === row.timeMs &&
          ghost.value.ghost?.duration === run.time && ghost.value.ghost.frames.length > 2 &&
          JSON.stringify(ghost.value.splits) === JSON.stringify(run.splits), 'ghost');
      }
      for (const player of new Set(accepted.map(item => item.player))) {
        const item = accepted.find(candidate => candidate.player === player);
        const retry = await request(submissions, { method: 'POST', token: identities[player].token, key: item.key, body: run.serialized, group: 'idempotent-retry' });
        requireCheck(retry.status === 200 && JSON.stringify(retry.value.receipt) === JSON.stringify(item.receipt), 'idempotent-retry');
      }
      const retried = (await command('inspect')).metrics;
      requireCheck(retried.verificationCalls === observed.verificationCalls && retried.databaseRows.submissions === accepted.length, 'retry-reverified-or-duplicated');
      // Reading an old receipt bypasses the pool. Re-submit one refused attempt
      // to prove that real verification can admit new work after the burst drains.
      const refused = requests[results.findIndex(item => item.status === 429)];
      const resend = { method: 'POST', token: identities[refused.player].token, key: refused.key, body: run.serialized };
      const recovered = await request(submissions, { ...resend, group: 'admission-after-drain' });
      const recoveredReceipt = recovered.value.receipt;
      requireCheck(recovered.status === 201 && typeof recoveredReceipt?.submissionId === 'string' &&
        !accepted.some(item => item.receipt.submissionId === recoveredReceipt.submissionId) &&
        recoveredReceipt.playerId === identities[refused.player].playerId && recoveredReceipt.challengeId === ready.challengeId &&
        recoveredReceipt.courseEventId === run.eventId && recoveredReceipt.timeMs === Math.round(run.time * 1000) && recoveredReceipt.time === run.time,
      'admission-after-drain');
      const repeated = await request(submissions, { ...resend, group: 'recovered-receipt-retry' });
      requireCheck(repeated.status === 200 && JSON.stringify(repeated.value.receipt) === JSON.stringify(recoveredReceipt), 'recovered-receipt-retry');
      const recoveredState = (await command('inspect')).metrics;
      const recoveredPlayers = new Set([...players, recoveredReceipt.playerId]);
      requireCheck(recoveredState.verificationCalls === observed.verificationCalls + 1 &&
        recoveredState.databaseRows.submissions === accepted.length + 1 && recoveredState.databaseRows.personal_bests === recoveredPlayers.size &&
        recoveredState.databaseRows.verified_ghosts === recoveredPlayers.size && recoveredState.pool.active === 0 && recoveredState.pool.queued === 0 &&
        recoveredState.http.inFlight === 0, 'recovered-work-state');
      response = { launchedSubmissions: 64, maxTransportSockets: 32, acceptedReceipts: accepted.length,
        queueRejected: results.filter(item => item.status === 429).length, rankedPilots: players.size, idempotentRetries: players.size,
        recoveredRejectedSubmissions: 1, recoveredReceiptRetries: 1, finalUniqueReceipts: accepted.length + 1,
        finalRankedPilots: recoveredPlayers.size };
    } else if (name === 'quota') {
      for (let i = 0; i < 120; i++) requireCheck((await request('/v1/health', { group: 'within-ip-quota' })).status === 200, 'quota-early');
      const limited = await request('/v1/health', { group: 'over-ip-quota' });
      requireCheck(limited.status === 429 && limited.value.error?.code === 'rate-limit' && Number(limited.retryAfter) > 0, 'quota-missing');
      response = { allowedHealthRequests: 120, deniedHealthRequests: 1, retryAfterSeconds: Number(limited.retryAfter), realClock: true };
    } else {
      const created = await request('/v2/identities', { method: 'POST' }); requireCheck(created.status === 201, 'identity-setup');
      const token = created.value.token;
      const oversized = await request(submissions, { method: 'POST', token, key: 'load_oversized_request_01', body: ' '.repeat(512 * 1024 + 1), group: 'oversized' });
      requireCheck(oversized.status === 413 && oversized.value.error?.code === 'body-too-large', 'oversized-body');
      const slow = await request(submissions, { method: 'POST', token, key: 'load_slowbody_request_01', slow: true, group: 'slow-body' });
      requireCheck(slow.status === 408 && slow.value.error?.code === 'request-timeout', 'slow-body');
      requireCheck((await request('/v1/health', { group: 'health-after-bodies' })).status === 200, 'body-health');
      response = { oversizedBytes: 512 * 1024 + 1, slowBodySentBytes: 1, serverRequestDeadlineMs: 5000, maxTransportSockets: 4 };
    }
    stopped = await command('stop'); checkMetrics(stopped.beforeClose);
    requireCheck(!stopped.failure && stopped.afterClose.resourcesClosed && stopped.afterClose.directoryRemoved &&
      stopped.afterClose.pool.closed && stopped.afterClose.pool.workers === 0 && stopped.afterClose.pool.active === 0 && stopped.afterClose.pool.queued === 0 &&
      stopped.afterClose.http.closing && stopped.afterClose.http.activeRequests === 0 && stopped.afterClose.http.inFlight === 0, 'close-not-drained');
    if (name !== 'burst') requireCheck(stopped.beforeClose.verificationCalls === 0 && stopped.beforeClose.databaseRows.submissions === 0, 'unexpected-work');
    await Promise.race([exit, new Promise((_, reject) => setTimeout(() => reject(new CheckFailure('child-exit-deadline')), 2000).unref())]);
    requireCheck(exitCode === 0, 'child-exit');
    response = { ...response, transport: transport.totals() };
  } catch (error) { failure = error instanceof CheckFailure ? error.code : 'harness-failure'; }
  finally {
    process.removeListener('SIGINT', stopRequested); process.removeListener('SIGTERM', stopRequested);
    clearTimeout(watchdog); abort.abort(); agent.destroy();
    if (child && !exited) {
      child.kill('SIGTERM'); await Promise.race([exit, delay(1500)]);
      if (!exited) { forced = true; child.kill('SIGKILL'); await Promise.race([exit, delay(1500)]); }
    }
    if (parentDirectory) try {
      const current = await fs.lstat(parentDirectory);
      requireCheck((!child || exited) && current.isDirectory() && !current.isSymbolicLink() &&
        (!owned || current.dev === owned.dev && current.ino === owned.ino), 'cleanup-ownership');
      await fs.rm(parentDirectory, { recursive: true });
      parentRemoved = await fs.lstat(parentDirectory).then(() => false, error => error.code === 'ENOENT');
      requireCheck(parentRemoved, 'parent-cleanup');
    } catch { failure ||= 'parent-cleanup'; }
  }
  if (performance.now() - began > DEADLINE_MS) failure ||= 'scenario-total-deadline';
  return { scenario: name, passed: !failure, failure, elapsedMs: round(performance.now() - began),
    checks: response ?? null, latency: summaries(samples), service: stopped?.beforeClose ?? observed,
    closed: stopped?.afterClose ?? null, cleanup: { childExited: exited, forced, parentRemoved } };
}

export async function runTimeAttackLoad(args = process.argv.slice(2)) {
  if (args.length === 1 && args[0] === '--help') {
    process.stdout.write('Usage: node scripts/check-time-attack-load.mjs [--scenario all|burst|quota|bodies]\nFixed bounded synthetic load, fresh private SQLite, loopback only. No external URL/host/DB options.\n'); return;
  }
  let names = SCENARIOS;
  if (args.length) {
    if (args.length !== 2 || args[0] !== '--scenario' || !['all', ...SCENARIOS].includes(args[1])) {
      process.stderr.write('{"error":"arguments"}\n'); process.exitCode = 2; return;
    }
    if (args[1] !== 'all') names = [args[1]];
  }
  try {
    const contract = await assertTimeAttackRuleset(root);
    const { runTimeAttackCapture } = await import('../tests/fixtures/time-attack-capture.js');
    const { TIME_ATTACK_EVENTS } = await import('../src/time-attack.js');
    requireCheck((await assertTimeAttackRuleset(root)).contractSha256 === contract.contractSha256, 'ruleset-changed');
    const run = runTimeAttackCapture(TIME_ATTACK_EVENTS[0].id);
    requireCheck(run.source === 'synthetic-fixture-not-for-ranking' && typeof run.serialized === 'string' && run.serialized.length <= 64 * 1024, 'synthetic-fixture');
    const results = [];
    for (const name of names) { const result = await scenarioCheck(name, run, contract); results.push(result); if (!result.passed) break; }
    const passed = results.length === names.length && results.every(result => result.passed);
    process.stdout.write(JSON.stringify({ format: 'prl.time-attack-load.v1', passed,
      environment: { node: process.version, platform: process.platform, arch: process.arch, cpuModel: os.cpus()[0]?.model ?? 'unknown', logicalCpus: os.cpus().length },
      limits: { scenarioDeadlineMs: DEADLINE_MS, maxRequestsPerScenario: 140, maxRequestBodyBytes: 512 * 1024 + 1, maxSentBodyBytesPerScenario: 8 * 1024 * 1024 },
      defaults: { poolConcurrency: 2, poolQueue: 8, workerTimeoutMs: 2000, requestTimeoutMs: 5000, requestsPerIp: 120, identitiesPerIp: 5, submissionsPerPlayer: 20, maxActiveRequests: 64 },
      rulesetContractSha256: contract.contractSha256,
      syntheticFixture: { courseEventId: run.eventId, timeMs: Math.round(run.time * 1000),
        serializedBytes: Buffer.byteLength(run.serialized), ticks: JSON.parse(run.serialized).totalTicks,
        coverage: 'First oval course only; not the180s worst case.' },
      scope: 'Synthetic loopback diagnostic. Sampled RSS includes child workers; CPU excludes parent. Client latency includes agent queue and fresh loopback connections. Health probes are scheduled with the burst; CPU overlap or a health latency SLO is not certified. Verification calls count pool invocations, including refused admission. Maxima are sampled at10ms plus inspections. No hosting SLA, human driving or absolute memory peak claim.', results }, null, 2) + '\n');
    if (!passed) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(JSON.stringify({ error: error instanceof CheckFailure ? error.code : 'load-check-failed' }) + '\n'); process.exitCode = 1;
  }
}
if (process.argv[1] && await fs.realpath(process.argv[1]).catch(() => null) === fileURLToPath(import.meta.url)) await runTimeAttackLoad();
