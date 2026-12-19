#!/usr/bin/env node
import { mkdtemp, readFile, stat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const usage = `Local development competition service (Node 24 LTS).
Usage: node scripts/serve-time-attack.mjs --schedule DATED.json [options]
   or: node scripts/serve-time-attack.mjs --opens-at ISO_UTC --closes-at ISO_UTC [options]

Required stable event window, reused unchanged when restarting the same database:
  --opens-at 2026-11-30T00:00:00Z
  --closes-at 2026-12-08T00:00:00Z

Options:
  --schedule PATH     Dated prl.time-attack-schedule.v1 JSON; excludes opens/closes flags.
  --port NUMBER       Loopback port; default 5187. Use 0 for an ephemeral test port.
  --db PATH           SQLite file. Default: a new temporary directory outside the repository.
  --journal PATH      Separate deletion journal; required with --db. Never recreated on restart.
  --initialize        Create a new persistent database/journal pair; both paths must be unused.
  --allow-origin URL  Exact browser origin; repeat if needed. Defaults to
                      http://127.0.0.1:5184 and http://localhost:5184.
                      capacitor://localhost is accepted only when explicitly listed.
  --help              Print this help without starting a service.

Listening is always restricted to 127.0.0.1. No remote --host option is supported.
Startup requires the reviewed simulation source contract; it never updates its hashes.
Persistent schema 3 requires its original deletion journal. Legacy databases cannot be served.
This service is not a public leaderboard deployment. Never log bearer tokens or replay bodies.`;

function parseArgs(args) {
  const options = { port: 5187, origins: [] };
  const fields = new Map([['--schedule', 'schedule'], ['--port', 'port'], ['--db', 'db'], ['--journal', 'journal'], ['--opens-at', 'opensAt'], ['--closes-at', 'closesAt'], ['--allow-origin', 'origin']]);
  const seen = new Set();
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--help') { options.help = true; continue; }
    if (arg === '--initialize') {
      if (seen.has('initialize')) throw new Error('configuration');
      seen.add('initialize'); options.initialize = true; continue;
    }
    const field = fields.get(arg), value = args[++index];
    if (!field || typeof value !== 'string' || value.startsWith('--') || field !== 'origin' && seen.has(field)) throw new Error('configuration');
    seen.add(field);
    if (field === 'origin') options.origins.push(value); else options[field] = value;
  }
  if (options.help) return options;
  if (!/^\d{1,5}$/.test(String(options.port)) || Number(options.port) > 65535) throw new Error('configuration');
  options.port = Number(options.port);
  if (options.schedule !== undefined) {
    if (!options.schedule || options.schedule.length > 4096 || options.opensAt !== undefined || options.closesAt !== undefined) throw new Error('configuration');
  } else {
    options.opensAt = utcTimestamp(options.opensAt); options.closesAt = utcTimestamp(options.closesAt);
    if (options.closesAt <= options.opensAt) throw new Error('configuration');
  }
  if (options.db !== undefined && (!options.db || options.db.length > 4096)) throw new Error('configuration');
  if ((options.db === undefined) !== (options.journal === undefined) ||
      options.journal !== undefined && (!options.journal || options.journal.length > 4096) ||
      options.initialize && options.db === undefined) throw new Error('configuration');
  if (!options.origins.length) options.origins = ['http://127.0.0.1:5184', 'http://localhost:5184'];
  return options;
}

function utcTimestamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) throw new Error('configuration');
  const timestamp = Date.parse(value);
  if (!Number.isSafeInteger(timestamp) || timestamp < 0 || new Date(timestamp).toISOString() !== (value.includes('.') ? value : value.replace('Z', '.000Z'))) throw new Error('configuration');
  return timestamp;
}

export function parseTimeAttackSchedule(value, knownCourseIds) {
  const shape = (object, keys) => object && typeof object === 'object' && !Array.isArray(object) && Object.keys(object).length === keys.length && keys.every(key => Object.hasOwn(object, key));
  if (!shape(value, ['schema', 'challenges']) || value.schema !== 'prl.time-attack-schedule.v1' || !Array.isArray(value.challenges) ||
      value.challenges.length < 1 || value.challenges.length > 64 || !Array.isArray(knownCourseIds)) throw new Error('configuration');
  const seen = new Set();
  const challenges = value.challenges.map(row => {
    if (!shape(row, ['challengeId', 'courseEventId', 'name', 'opensAt', 'closesAt']) || !/^[A-Za-z0-9_-]{1,80}$/.test(row.challengeId) ||
        typeof row.challengeId !== 'string' || seen.has(row.challengeId) || !knownCourseIds.includes(row.courseEventId) || row.challengeId === row.courseEventId ||
        typeof row.name !== 'string' || row.name.length < 1 || row.name.length > 160 || /[\u0000-\u001f\u007f]/.test(row.name)) throw new Error('configuration');
    seen.add(row.challengeId);
    const opensAt = utcTimestamp(row.opensAt), closesAt = utcTimestamp(row.closesAt);
    if (closesAt <= opensAt) throw new Error('configuration');
    return { ...row, opensAt, closesAt };
  }).sort((a, b) => a.opensAt - b.opensAt);
  for (let index = 1; index < challenges.length; index++) if (challenges[index].opensAt < challenges[index - 1].closesAt) throw new Error('configuration');
  return challenges;
}

export async function runTimeAttackService(args = process.argv.slice(2)) {
let options;
try { options = parseArgs(args); }
catch {
  process.stderr.write('Invalid local service configuration. Use --help; specify a UTC schedule/window and pair --db with --journal.\n');
  process.exitCode = 2;
}
if (options?.help) process.stdout.write(`${usage}\n`);
else if (options) {
  let server = null, pool = null, store = null;
  try {
    if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('runtime');
    const { assertTimeAttackRuleset } = await import('./time-attack-ruleset-contract.mjs');
    // Fail before loading the simulation, creating a database or opening a socket.
    const ruleset = await assertTimeAttackRuleset(fileURLToPath(new URL('../', import.meta.url)));
    const [{ Circuit }, { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext },
      { TimeAttackServiceStore }, { TimeAttackVerifierPool }, { createTimeAttackHttpServer }] = await Promise.all([
      import('../src/circuit.js'), import('../src/time-attack.js'), import('../server/time-attack-service-store.mjs'),
      import('../server/time-attack-verifier-pool.mjs'), import('../server/time-attack-http.mjs'),
    ]);
    let schedule = null;
    if (options.schedule) {
      const info = await stat(options.schedule);
      if (!info.isFile() || info.size > 64 * 1024) throw new Error('configuration');
      const bytes = await readFile(options.schedule);
      if (bytes.length > 64 * 1024) throw new Error('configuration');
      schedule = parseTimeAttackSchedule(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)), TIME_ATTACK_EVENTS.map(event => event.id));
    }
    const path = options.db ? resolve(options.db) : join(await mkdtemp(join(tmpdir(), 'roadrushers-competition-')), 'competition.sqlite');
    const journalPath = options.journal ? resolve(options.journal) : `${path}.deletions.sqlite`;
    const events = (schedule || TIME_ATTACK_EVENTS.map(event => ({ challengeId: event.id, courseEventId: event.id, name: event.name,
      opensAt: options.opensAt, closesAt: options.closesAt }))).map(event => {
      const settings = createTimeAttackSettings(event.courseEventId), context = timeAttackContext(event.courseEventId, settings, new Circuit(settings.track));
      return { eventId: event.challengeId, courseEventId: event.courseEventId, name: event.name, contextKey: context.key, rulesSignature: context.timeAttack.signature,
        opensAt: event.opensAt, closesAt: event.closesAt };
    });
    store = new TimeAttackServiceStore({ path, journalPath, events, create: !options.db || options.initialize === true });
    store.assertServingReady(); pool = new TimeAttackVerifierPool();
    server = createTimeAttackHttpServer({ store, pool, allowedOrigins: options.origins });
    await new Promise((done, reject) => {
      server.once('error', reject); server.listen(options.port, '127.0.0.1', () => { server.removeListener('error', reject); done(); });
    });
    process.stdout.write(`${JSON.stringify({ status: 'listening', mode: 'local-development',
      url: `http://127.0.0.1:${server.address().port}`, storageSchema: 3, deletionProtection: 'journal-v1', calendar: schedule ? 'dated-file' : 'legacy-window',
      ...(schedule ? { challengeCount: schedule.length } : { opensAt: new Date(options.opensAt).toISOString(), closesAt: new Date(options.closesAt).toISOString() }), temporaryDatabase: !options.db,
      ruleset: { contractId: ruleset.contractId, contractSha256: ruleset.contractSha256,
        sourceSha256: ruleset.sourceSha256, physicsVersion: ruleset.physicsVersion, rulesVersion: ruleset.rulesVersion } })}\n`);
    let shuttingDown = false;
    const shutdown = () => {
      if (shuttingDown) return; shuttingDown = true;
      server.close(error => { if (error) process.exitCode = 1; });
    };
    process.once('SIGINT', shutdown); process.once('SIGTERM', shutdown);
    server.on('error', () => { process.stderr.write('Local service listener failed.\n'); process.exitCode = 1; shutdown(); });
  } catch (error) {
    process.stderr.write(error?.code === 'ruleset-unreviewed'
      ? 'Unable to start: simulation sources differ from the reviewed ruleset. Review the changes and version before starting a competition.\n'
      : 'Unable to start the local service. Check Node 24 LTS, window, schema 3 database/journal pair and port configuration.\n');
    process.exitCode = 1;
    if (server) await new Promise(done => server.close(() => done()));
    else { try { await pool?.close(); } catch {} try { store?.close(); } catch {} }
  }
}

}
if (process.argv[1] && await realpath(process.argv[1]).catch(() => null) === fileURLToPath(import.meta.url)) await runTimeAttackService();
