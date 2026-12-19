// Disposable real service for check-time-attack-load.mjs. Never a public CLI.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { assertTimeAttackRuleset } from '../../scripts/time-attack-ruleset-contract.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const scenarios = new Set(['burst', 'quota', 'bodies']);
const tables = ['identities', 'events', 'submissions', 'personal_bests', 'verified_ghosts'];
let started = false, stopping = false, nonce, scenario, directory, store, pool, server, inspector;
let sampleTimer, deadlineTimer, cpuStart, startedAt, verificationCalls = 0;
const sampled = { intervalMs: 10, samples: 0, peakRssBytes: 0,
  maxPool: { active: 0, queued: 0, workers: 0, retiring: 0 },
  maxHttp: { activeRequests: 0, inFlight: 0, quotaEntries: 0 } };
const ensure = (condition, code) => { if (!condition) throw new Error(code); };
const send = message => new Promise(resolve => {
  if (!process.connected) return resolve();
  process.send({ version: 1, nonce, scenario, ...message }, () => resolve());
});
function sample() {
  sampled.samples++; sampled.peakRssBytes = Math.max(sampled.peakRssBytes, process.memoryUsage.rss());
  for (const [key, value] of Object.entries(pool.stats())) if (key in sampled.maxPool) sampled.maxPool[key] = Math.max(sampled.maxPool[key], value);
  for (const [key, value] of Object.entries(server.timeAttackStats())) if (key in sampled.maxHttp) sampled.maxHttp[key] = Math.max(sampled.maxHttp[key], value);
}
function metrics() {
  sample();
  return { elapsedMs: performance.now() - startedAt, cpuMicroseconds: process.cpuUsage(cpuStart),
    sampled: structuredClone(sampled), verificationCalls, pool: pool.stats(), http: server.timeAttackStats(),
    databaseRows: Object.fromEntries(tables.map(table => [table, inspector.prepare(`SELECT count(*) AS count FROM ${table}`).get().count])) };
}
async function shutdown({ id = 0, failure = null } = {}) {
  if (stopping) return; stopping = true;
  clearInterval(sampleTimer); clearTimeout(deadlineTimer);
  let beforeClose = null, removed = false, closed = false;
  try {
    if (server && inspector) beforeClose = metrics();
    inspector?.close(); inspector = null;
    if (server) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    else { await pool?.close(); store?.close(); }
    closed = true;
  } catch { failure ||= 'shutdown'; }
  finally {
    if (directory) {
      try { await fs.rm(directory, { recursive: true, force: true }); removed = true; }
      catch { failure ||= 'cleanup'; }
    }
  }
  await send({ type: 'stopped', id, failure, beforeClose,
    afterClose: { pool: pool?.stats() ?? null, http: server?.timeAttackStats() ?? null, resourcesClosed: closed, directoryRemoved: removed } });
  process.exitCode = failure ? 1 : 0;
  if (process.connected) process.disconnect();
}
async function start(message) {
  ensure(!started && scenarios.has(message.scenario) && /^[a-f0-9]{32}$/.test(message.nonce), 'protocol');
  started = true; nonce = message.nonce; scenario = message.scenario;
  // The parent owns this fresh private container and can clean it after a forced
  // exit. The child owns a separate mkdtemp directory inside, never an external DB.
  ensure(typeof message.parentDirectory === 'string', 'container');
  const container = path.resolve(message.parentDirectory), info = await fs.lstat(container);
  ensure(!info.isSymbolicLink() && info.isDirectory() && (info.mode & 0o777) === 0o700 &&
    (!process.getuid || info.uid === process.getuid()) && /^rr-ta-load-[A-Za-z0-9]+$/.test(path.basename(container)) &&
    await fs.realpath(path.dirname(container)) === await fs.realpath(os.tmpdir()), 'container');
  deadlineTimer = setTimeout(() => void shutdown({ failure: 'scenario-deadline' }), 43000);
  const contract = await assertTimeAttackRuleset(root);
  const [{ DatabaseSync }, { Circuit }, { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext },
    { TimeAttackServiceStore }, { TimeAttackVerifierPool }, { createTimeAttackHttpServer }] = await Promise.all([
    import('node:sqlite'), import('../../src/circuit.js'), import('../../src/time-attack.js'),
    import('../../server/time-attack-service-store.mjs'), import('../../server/time-attack-verifier-pool.mjs'),
    import('../../server/time-attack-http.mjs'),
  ]);
  ensure((await assertTimeAttackRuleset(root)).contractSha256 === contract.contractSha256, 'ruleset');
  const courseEventId = TIME_ATTACK_EVENTS[0].id, settings = createTimeAttackSettings(courseEventId);
  const context = timeAttackContext(courseEventId, settings, new Circuit(settings.track)), now = Date.now();
  const challengeId = 'load_synthetic_challenge_v1';
  directory = await fs.mkdtemp(path.join(container, 'service-')); await fs.chmod(directory, 0o700);
  const database = path.join(directory, 'competition.sqlite');
  store = new TimeAttackServiceStore({ path: database, journalPath: `${database}.deletions.sqlite`, create: true, events: [{ eventId: challengeId, courseEventId,
    name: 'Disposable synthetic load check', contextKey: context.key, rulesSignature: context.timeAttack.signature,
    opensAt: now - 1000, closesAt: now + 120000 }] });
  pool = new TimeAttackVerifierPool(); // Real defaults: 2 workers, queue8, execution deadline2s.
  server = createTimeAttackHttpServer({ store, pool: {
    verify: (...args) => { verificationCalls++; return pool.verify(...args); }, close: () => pool.close(),
  } }); // Real HTTP defaults:5s, IP120/min, identities5/min, submissions20/min, active64.
  inspector = new DatabaseSync(database, { readOnly: true, allowExtension: false });
  inspector.exec('PRAGMA trusted_schema=OFF;');
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const address = server.address(); ensure(address.address === '127.0.0.1', 'listen');
  startedAt = performance.now(); cpuStart = process.cpuUsage(); sample();
  sampleTimer = setInterval(sample, sampled.intervalMs);
  await send({ type: 'ready', port: address.port, challengeId, courseEventId, rulesetContractSha256: contract.contractSha256 });
}

if (typeof process.send !== 'function' || !process.connected) {
  process.stderr.write('The load fixture requires its bounded local IPC harness.\n'); process.exitCode = 2;
} else {
  process.on('message', message => {
    void (async () => {
      ensure(message && message.version === 1 && typeof message.type === 'string', 'protocol');
      if (message.type === 'start') { await start(message); return; }
      ensure(started && !stopping && message.nonce === nonce && Number.isInteger(message.id) && message.id > 0 && message.id <= 8, 'protocol');
      if (message.type === 'inspect') { await send({ type: 'inspection', id: message.id, metrics: metrics() }); return; }
      ensure(message.type === 'stop', 'protocol'); await shutdown({ id: message.id });
    })().catch(() => void shutdown({ failure: 'fixture-failure' }));
  });
  process.once('disconnect', () => { if (!stopping) void shutdown({ failure: 'parent-disconnected' }); });
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => void shutdown({ failure: 'terminated' }));
  // No IPC start means no temporary files or listening socket; still exit bounded.
  const startup = setTimeout(() => { if (!started) void shutdown({ failure: 'startup-deadline' }); }, 5000);
  startup.unref();
}
