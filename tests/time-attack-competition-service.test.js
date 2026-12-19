import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { TimeAttackServiceStore } from '../server/time-attack-service-store.mjs';
import { createTimeAttackHttpServer } from '../server/time-attack-http.mjs';
import { TimeAttackVerifierPool } from '../server/time-attack-verifier-pool.mjs';
import { TimeAttackCompetitionClient, TimeAttackServiceClient } from '../src/time-attack-service-client.js';
import { createTimeAttackSettings, timeAttackContext, TIME_ATTACK_EVENTS } from '../src/time-attack.js';
import { Circuit } from '../src/circuit.js';
import { runTimeAttackCapture } from './fixtures/time-attack-capture.js';

const START = 1_800_000_000_000, TTL = 30 * 24 * 60 * 60 * 1000;
const courseEventId = TIME_ATTACK_EVENTS[0].id, settings = createTimeAttackSettings(courseEventId);
const context = timeAttackContext(courseEventId, settings, new Circuit(settings.track));
const sha = value => createHash('sha256').update(value).digest('hex');
const configured = (id = 'daily_2026_12_01', extra = {}) => ({ eventId: id, courseEventId, name: 'Reto del día',
  contextKey: context.key, rulesSignature: context.timeAttack.signature, opensAt: START, closesAt: START + 10000, ...extra });
const legacy = configured(courseEventId);
const result = (time = 25) => ({ status: 'verified-offline', authority: 'resimulated-inputs', eventId: courseEventId,
  contextKey: context.key, rulesSignature: context.timeAttack.signature, time,
  ghost: { version: 1, duration: time, frames: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [time, 1, 0, 0, 0, 0, 0, 0, 1, 1]] },
  splits: { version: 1, contextKey: context.key, gates: Array.from({ length: 8 }, (_, i) => (i + 1) / 8),
    times: Array.from({ length: 8 }, (_, i) => time * (i + 1) / 8), duration: time } });
const request = (player, key = 'request_00000001', time = 25, challengeId = configured().eventId) => ({
  playerId: player.playerId, challengeId, idempotencyKey: key, replayHash: sha(key), result: result(time),
});
const code = expected => error => error.code === expected;
async function fixture(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-competition-v2-'));
  const database = path.join(directory, 'competition.sqlite'), stores = [];
  const clock = { now: START };
  t.after(async () => { for (const store of stores) store.close(); await fs.rm(directory, { recursive: true, force: true }); });
  return { directory, database, clock, open(events = [configured()], { legacyIsolated = false } = {}) {
    const store = new TimeAttackServiceStore({ path: database, events, now: () => clock.now,
      ...(legacyIsolated ? { legacyIsolated: true } : { journalPath: `${database}.deletions.sqlite`, create: !existsSync(database) }) });
    stores.push(store); return store;
  } };
}

// Populate the actual old schema, rather than creating v2 and labelling it v1.
function createV1(database) {
  const db = new DatabaseSync(database), token = Buffer.alloc(32, 7).toString('base64url');
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE identities(player_id TEXT PRIMARY KEY, display_name TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL) STRICT;
    CREATE TABLE events(event_id TEXT PRIMARY KEY, name TEXT NOT NULL, context_key TEXT NOT NULL, rules_signature TEXT NOT NULL, opens_at INTEGER NOT NULL, closes_at INTEGER NOT NULL) STRICT;
    CREATE TABLE submissions(submission_id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(event_id), player_id TEXT NOT NULL REFERENCES identities(player_id), idempotency_key TEXT NOT NULL, replay_hash TEXT NOT NULL, time REAL NOT NULL, time_ms INTEGER NOT NULL, improved INTEGER NOT NULL, received_at INTEGER NOT NULL, UNIQUE(player_id,idempotency_key)) STRICT;
    CREATE TABLE personal_bests(event_id TEXT NOT NULL REFERENCES events(event_id),player_id TEXT NOT NULL REFERENCES identities(player_id),submission_id TEXT NOT NULL UNIQUE REFERENCES submissions(submission_id),PRIMARY KEY(event_id,player_id)) STRICT;
    CREATE INDEX submissions_event_time ON submissions(event_id,time_ms,received_at,player_id);
    PRAGMA user_version=1;`);
  db.prepare('INSERT INTO identities VALUES (?,?,?,?,?)').run('legacy_player', 'Piloto legado', sha(token), START, START + TTL);
  db.prepare('INSERT INTO events VALUES (?,?,?,?,?,?)').run(legacy.eventId, legacy.name, legacy.contextKey, legacy.rulesSignature, START, legacy.closesAt);
  db.prepare('INSERT INTO submissions VALUES (?,?,?,?,?,?,?,?,?)').run('legacy_submission', legacy.eventId, 'legacy_player', 'legacy_request_0001', sha('legacy'), 25.12345, 25123, 1, START + 1);
  db.prepare('INSERT INTO personal_bests VALUES (?,?,?)').run(legacy.eventId, 'legacy_player', 'legacy_submission');
  const original = Object.fromEntries(['identities', 'events', 'submissions', 'personal_bests'].map(table => [table, db.prepare(`SELECT * FROM ${table}`).all()]));
  db.close(); return { token, original };
}

test('explicit isolated legacy migration retains identities and PB but cannot serve HTTP', async t => {
  const f = await fixture(t), old = createV1(f.database), store = f.open([legacy, configured()], { legacyIsolated: true });
  assert.throws(() => store.assertServingReady(), code('configuration'));
  assert.throws(() => createTimeAttackHttpServer({ store, pool: { verify() {}, close() {} } }), code('configuration'));
  assert.equal(store.authenticate(old.token).playerId, 'legacy_player');
  const db = new DatabaseSync(f.database);
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, 2);
  for (const table of ['identities', 'submissions', 'personal_bests']) assert.deepEqual(db.prepare(`SELECT * FROM ${table}`).all(), old.original[table]);
  const row = db.prepare('SELECT * FROM events WHERE event_id=?').get(legacy.eventId), { course_event_id, ...remaining } = row;
  assert.equal(course_event_id, legacy.eventId); assert.deepEqual(remaining, { ...old.original.events[0] }); db.close();
  assert.equal(store.challengeLeaderboard(legacy.eventId).entries[0].ghostAvailable, false);
  assert.throws(() => store.ghost(legacy.eventId, 'legacy_submission'), code('ghost-unavailable'));
  f.clock.now = legacy.closesAt;
  const lookup = { playerId: 'legacy_player', challengeId: legacy.eventId, idempotencyKey: 'legacy_request_0001', replayHash: sha('legacy') };
  const receipt = store.lookupChallengeSubmission(lookup);
  assert.equal(receipt.submissionId, 'legacy_submission'); assert.equal(receipt.courseEventId, courseEventId);
  store.close(); const restarted = f.open([], { legacyIsolated: true });
  assert.deepEqual(restarted.lookupChallengeSubmission(lookup), receipt);
  assert.ok(restarted.getChallenge(legacy.eventId)); assert.deepEqual(restarted.listEvents(), []);
});

test('explicit isolated legacy migration rolls configuration conflicts back to the untouched v1 schema', async t => {
  const f = await fixture(t), old = createV1(f.database);
  assert.throws(() => f.open([configured(), { ...legacy, closesAt: START + 20000 }], { legacyIsolated: true }), code('configuration'));
  const db = new DatabaseSync(f.database);
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, 1);
  for (const table of ['identities', 'events', 'submissions', 'personal_bests']) assert.deepEqual(db.prepare(`SELECT * FROM ${table}`).all(), old.original[table]);
  assert.equal(db.prepare("SELECT name FROM sqlite_schema WHERE name='verified_ghosts'").get(), undefined); db.close();
});

test('identical replay/key cannot cross challenges and PB/ghost replace atomically while older receipts remain', async t => {
  const f = await fixture(t), second = configured('daily_2026_12_02', { opensAt: START + 10000, closesAt: START + 20000 }), store = f.open([configured(), second]), player = store.createIdentity();
  const attempt = request(player), receipt = store.commitChallengeVerified(attempt);
  assert.equal(receipt.courseEventId, courseEventId); assert.equal(receipt.challengeId, configured().eventId);
  assert.throws(() => store.lookupChallengeSubmission({ ...attempt, challengeId: second.eventId }), code('idempotency-conflict'));
  assert.throws(() => store.commitChallengeVerified({ ...attempt, challengeId: second.eventId }), code('idempotency-conflict'));
  const ghost = store.ghost(receipt.challengeId, receipt.submissionId);
  assert.equal(ghost.rulesDigest, sha(context.timeAttack.signature)); assert.deepEqual(ghost.splits, result().splits);
  assert.equal(store.commitChallengeVerified(request(player, 'request_00000002', 30)).improved, false);
  assert.deepEqual(store.ghost(receipt.challengeId, receipt.submissionId), ghost);
  const best = store.commitChallengeVerified(request(player, 'request_00000003', 24));
  assert.throws(() => store.ghost(receipt.challengeId, receipt.submissionId), code('ghost-unavailable'));
  assert.equal(store.ghost(best.challengeId, best.submissionId).timeMs, 24000);
  f.clock.now = configured().closesAt;
  assert.deepEqual(store.lookupChallengeSubmission(attempt), receipt);
  assert.throws(() => store.commitChallengeVerified(request(player, 'request_00000004')), code('event-closed'));
  assert.equal(store.challengeLeaderboard(best.challengeId).entries[0].submissionId, best.submissionId);
});

test('invalid/oversized ghosts and a failed ghost write cannot partially commit receipt or PB', async t => {
  const f = await fixture(t), store = f.open(), player = store.createIdentity(), attempt = request(player);
  for (const change of [value => { value.ghost.duration++; }, value => { value.splits.times.pop(); },
    value => { value.ghost.frames = Array.from({ length: 3603 }, (_, i) => [25 * i / 3602, 0, 0, 0, 0, 0, 0, 0, 0, 0]); },
    value => { value.ghost.extra = 'x'.repeat(2 * 1024 * 1024); }]) {
    const altered = result(); change(altered);
    assert.throws(() => store.commitChallengeVerified({ ...attempt, result: altered }), code('result'));
    assert.equal(store.lookupChallengeSubmission(attempt), null);
  }
  const db = new DatabaseSync(f.database);
  db.exec("CREATE TRIGGER fail_ghost BEFORE INSERT ON verified_ghosts BEGIN SELECT RAISE(ABORT,'private failure'); END;");
  assert.throws(() => store.commitChallengeVerified(attempt), code('configuration'));
  assert.equal(store.lookupChallengeSubmission(attempt), null); assert.deepEqual(store.challengeLeaderboard(attempt.challengeId).entries, []);
  db.exec('DROP TRIGGER fail_ghost'); db.close();
  assert.equal(store.commitChallengeVerified(attempt).improved, true);
});

test('renewal is explicit; expired tokens only delete their own pilot, and stale workers cannot recreate it', async t => {
  const f = await fixture(t), store = f.open(), player = store.createIdentity(), other = store.createIdentity();
  store.commitChallengeVerified(request(player)); store.commitChallengeVerified(request(other, 'other_request_001'));
  f.clock.now += 1000;
  assert.equal(store.authenticate(player.token).expiresAt, player.expiresAt);
  const renewed = store.renewIdentity(player.token);
  assert.equal(renewed.playerId, player.playerId); assert.equal(renewed.expiresAt, f.clock.now + TTL);
  f.clock.now = renewed.expiresAt;
  assert.equal(store.authenticate(player.token), null); assert.throws(() => store.renewIdentity(player.token), code('identity'));
  assert.deepEqual(store.deleteIdentity(player.token), { deleted: true });
  assert.deepEqual(store.deleteIdentity(player.token), { deleted: true });
  assert.deepEqual(store.deleteIdentity(Buffer.alloc(32, 9).toString('base64url')), { deleted: true });
  assert.throws(() => store.commitChallengeVerified(request(player, 'stale_worker_0001')), code('identity'));
  const rows = store.challengeLeaderboard(configured().eventId).entries;
  assert.equal(rows.length, 1); assert.equal(rows[0].playerId, other.playerId);
  const db = new DatabaseSync(f.database);
  for (const table of ['submissions', 'personal_bests']) assert.equal(db.prepare(`SELECT count(*) AS n FROM ${table} WHERE player_id=?`).get(player.playerId).n, 0);
  assert.equal(db.prepare('SELECT count(*) AS n FROM verified_ghosts').get().n, 1); db.close();
});

async function httpFixture(t, { real = false, origins = [] } = {}) {
  const f = await fixture(t), events = [legacy, configured(), configured('daily_second', { opensAt: START + 10000, closesAt: START + 20000 })], store = f.open(events);
  let release, started;
  const startedPromise = new Promise(resolve => { started = resolve; });
  const pool = real ? new TimeAttackVerifierPool({ timeoutMs: 10000 }) : { calls: 0,
    verify() { this.calls++; started(); return new Promise(resolve => { release = resolve; }); }, close: async () => {} };
  const server = createTimeAttackHttpServer({ store, pool, now: () => f.clock.now, allowedOrigins: origins, identitiesPerIp: 20 });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const baseURL = `http://127.0.0.1:${server.address().port}`, client = new TimeAttackCompetitionClient({ baseURL });
  return { ...f, store, pool, server, baseURL, client, startedPromise, release: value => release(value) };
}

test('real v2 client/HTTP/worker/database completes challenge, receipt retry, leaderboard and derived rival ghost', { timeout: 30000 }, async t => {
  const h = await httpFixture(t, { real: true }), { client } = h;
  const { challenges, serverTime } = await client.listChallenges();
  assert.equal(serverTime, START); assert.equal(challenges.length, 3);
  const detail = await client.challenge({ challengeId: configured().eventId });
  assert.equal(detail.challenge.courseEventId, courseEventId); assert.equal(detail.challenge.rulesSignature, context.timeAttack.signature);
  const player = await client.createIdentity(), token = player.token;
  assert.equal((await client.getIdentity({ token })).playerId, player.playerId);
  const run = runTimeAttackCapture(courseEventId), input = { challengeId: configured().eventId, serialized: run.serialized, idempotencyKey: 'real_v2_request_01', token };
  const first = await client.submitReplay(input);
  assert.equal(first.receipt.time, run.time);
  const board = await client.leaderboard({ challengeId: input.challengeId, token });
  assert.equal(board.self.rank, 1); assert.equal(board.entries[0].ghostAvailable, true);
  const ghost = await client.ghost({ challengeId: input.challengeId, submissionId: first.receipt.submissionId });
  assert.equal(ghost.timeMs, first.receipt.timeMs); assert.equal(ghost.ghost.duration, run.time); assert.equal(ghost.splits.times.length, 8);
  await assert.rejects(client.submitReplay({ ...input, challengeId: 'daily_second' }), code('idempotency-conflict'));
  h.clock.now = configured().closesAt;
  assert.deepEqual(await client.submitReplay(input), first);
  await assert.rejects(client.submitReplay({ ...input, idempotencyKey: 'new_after_close_01' }), code('event-closed'));
  assert.equal((await new TimeAttackServiceClient({ baseURL: h.baseURL }).listEvents()).events.length, 1);
  assert.equal((await client.renewIdentity({ token })).playerId, player.playerId);
  assert.deepEqual(await client.deleteIdentity({ token }), { deleted: true });
  assert.deepEqual(await client.deleteIdentity({ token }), { deleted: true });
  assert.deepEqual((await client.leaderboard({ challengeId: input.challengeId })).entries, []);
  await assert.rejects(client.ghost({ challengeId: input.challengeId, submissionId: first.receipt.submissionId }), code('ghost-unavailable'));
});

test('DELETE during a running verifier prevents a late commit and does not recreate identity or PB', { timeout: 10000 }, async t => {
  const h = await httpFixture(t), player = await h.client.createIdentity(), run = runTimeAttackCapture(courseEventId);
  const pending = h.client.submitReplay({ challengeId: configured().eventId, serialized: run.serialized, idempotencyKey: 'delete_inflight_01', token: player.token });
  const rejected = assert.rejects(pending, code('identity'));
  await h.startedPromise;
  assert.deepEqual(await h.client.deleteIdentity({ token: player.token }), { deleted: true });
  h.release(result()); await rejected;
  assert.equal(h.store.authenticate(player.token), null); assert.deepEqual(h.store.challengeLeaderboard(configured().eventId).entries, []);
});

test('native Capacitor origin is opt-in and enforced for preflight plus GET/POST/DELETE; null stays forbidden', async t => {
  const h = await httpFixture(t, { origins: ['capacitor://localhost', 'https://localhost'] });
  for (const origin of ['capacitor://localhost', 'https://localhost']) {
    const preflight = await fetch(h.baseURL + '/v2/identity', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'DELETE', 'Access-Control-Request-Headers': 'authorization' } });
    assert.equal(preflight.status, 204); assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
    assert.equal(preflight.headers.get('access-control-allow-credentials'), null);
    const client = new TimeAttackCompetitionClient({ baseURL: h.baseURL, fetch: (url, init) => fetch(url, { ...init, headers: { ...init.headers, Origin: origin } }) });
    const pilot = await client.createIdentity(); assert.equal((await client.getIdentity({ token: pilot.token })).playerId, pilot.playerId);
    assert.equal((await client.deleteIdentity({ token: pilot.token })).deleted, true);
  }
  for (const origin of ['null', 'capacitor://attacker', 'https://attacker.example']) for (const method of ['GET', 'POST', 'DELETE', 'OPTIONS']) {
    const response = await fetch(h.baseURL + '/v2/identity', { method, headers: { Origin: origin } });
    assert.equal(response.status, 403); assert.equal((await response.json()).error.code, 'origin');
  }
  const without = await httpFixture(t);
  assert.equal((await fetch(without.baseURL + '/v2/challenges', { headers: { Origin: 'capacitor://localhost' } })).status, 403);
});
