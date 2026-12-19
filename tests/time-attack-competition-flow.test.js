import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Circuit } from '../src/circuit.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';
import { TimeAttackCompetitionClient } from '../src/time-attack-service-client.js';
import { TimeAttackCompetitionController } from '../src/time-attack-competition.js';
import { TIME_ATTACK_COMPETITION_KEY } from '../src/time-attack-competition-storage.js';
import { PREFERENCES_KEY } from '../src/preferences.js';
import { TimeAttackServiceStore } from '../server/time-attack-service-store.mjs';
import { TimeAttackVerifierPool } from '../server/time-attack-verifier-pool.mjs';
import { createTimeAttackHttpServer } from '../server/time-attack-http.mjs';
import { runTimeAttackCapture } from './fixtures/time-attack-capture.js';

const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
};
const memoryStorage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
};
const savedState = storage => JSON.parse(storage.getItem(TIME_ATTACK_COMPETITION_KEY));

// The driving inputs below are explicitly synthetic and only enter this disposable
// test database. This exercises the product controller and real server pipeline;
// it is not a main.js/UI, human-driving, device or public-service certification.
test('real competition flow survives a lost committed response, reload/closure and profile deletion without replacing another attempt or rival', { timeout: 30000 }, async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-competition-flow-'));
  const database = path.join(directory, 'only-this-test.sqlite');
  const start = 1_800_000_000_000, close = start + 60000, clock = { now: start };
  const contexts = new Map(), courses = TIME_ATTACK_EVENTS.slice(0, 2);
  const events = courses.map((course, index) => {
    const settings = createTimeAttackSettings(course.id), context = timeAttackContext(course.id, settings, new Circuit(settings.track));
    contexts.set(course.id, context);
    return { eventId: `flow_daily_${index + 1}`, courseEventId: course.id, name: `Synthetic flow challenge ${index + 1}`,
      contextKey: context.key, rulesSignature: context.timeAttack.signature,
      opensAt: start + index * 60000, closesAt: start + (index + 1) * 60000 };
  });
  const store = new TimeAttackServiceStore({ path: database, journalPath: `${database}.deletions.sqlite`, create: true, events, now: () => clock.now });
  const realPool = new TimeAttackVerifierPool({ concurrency: 1, maxQueue: 2, timeoutMs: 10000 });
  let verificationCalls = 0;
  // Meter calls while forwarding every byte to the unchanged real worker pool.
  const pool = { verify: (...args) => { verificationCalls++; return realPool.verify(...args); }, close: () => realPool.close() };
  const server = createTimeAttackHttpServer({ store, pool, now: () => clock.now, requestTimeoutMs: 15000 });
  let inspector = null;
  const controllers = [], releaseLoss = deferred(), committedResponse = deferred();
  t.after(async () => {
    for (const controller of controllers) controller.dispose();
    releaseLoss.resolve();
    inspector?.close();
    await new Promise(resolve => server.close(resolve));
    await fs.rm(directory, { recursive: true, force: true });
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const baseURL = `http://127.0.0.1:${server.address().port}`;
  inspector = new DatabaseSync(database, { readOnly: true });
  const count = (table, playerId = null) => playerId === null
    ? inspector.prepare(`SELECT count(*) AS n FROM ${table}`).get().n
    : inspector.prepare(`SELECT count(*) AS n FROM ${table} WHERE player_id = ?`).get(playerId).n;
  const resolveContext = eventId => contexts.get(eventId) ?? null;
  const createController = (client, storage, onChange = () => {}) => {
    const controller = new TimeAttackCompetitionController({ client, storage, resolveContext, now: () => clock.now, onChange });
    controllers.push(controller); return controller;
  };
  const run = runTimeAttackCapture(courses[0].id), nextRun = runTimeAttackCapture(courses[1].id);
  assert.equal(run.source, 'synthetic-fixture-not-for-ranking');
  assert.equal(nextRun.source, 'synthetic-fixture-not-for-ranking');

  // Establish a real rival through its own controller/client, not injected rows.
  const rivalStorage = memoryStorage(), rivalClient = new TimeAttackCompetitionClient({ baseURL, timeoutMs: 20000 });
  const rival = createController(rivalClient, rivalStorage);
  assert.equal(await rival.connect(), true);
  assert.equal(await rival.selectChallenge(events[0].eventId), true);
  assert.equal(await rival.createPilot(), true);
  const rivalTicket = rival.freezeRun();
  assert.ok(rivalTicket);
  assert.equal(rival.finish(run.serialized, rivalTicket), true);
  assert.equal(count('submissions'), 0, 'finishing a valid rival capture must not submit it');
  assert.equal(await rival.submitLatest({ candidateId: rivalTicket.id }), true);
  const rivalReceipt = rival.snapshot().latest.receipt, rivalPlayerId = rivalReceipt.playerId;
  assert.equal(verificationCalls, 1);
  const originalRivalState = rivalStorage.getItem(TIME_ATTACK_COMPETITION_KEY);
  const rivalGhost = await rivalClient.ghost({ challengeId: events[0].eventId, submissionId: rivalReceipt.submissionId });
  assert.equal(rivalGhost.ghost.duration, run.time);
  assert.ok(rivalGhost.ghost.frames.length > 2);
  assert.equal(rivalGhost.ghost.frames[0][0], 0);
  assert.equal(rivalGhost.ghost.frames.at(-1)[0], run.time);
  assert.deepEqual(rivalGhost.splits, run.splits);
  assert.equal(rivalGhost.splits.times.length, 8);

  const storage = memoryStorage();
  const preferences = JSON.stringify({ version: 3, options: { touchMode: 'trackpad', haptics: false, reducedMotion: true } });
  storage.setItem(PREFERENCES_KEY, preferences);
  const calls = [], emitted = [];
  let loseFirstSubmission = true;
  const fetchWithLostResponse = async (url, options) => {
    const call = { path: new URL(url).pathname, method: options.method, body: options.body,
      key: options.headers['Idempotency-Key'], authorization: options.headers.Authorization };
    calls.push(call);
    const response = await fetch(url, options);
    if (call.method === 'POST' && call.path.endsWith('/submissions') && loseFirstSubmission) {
      loseFirstSubmission = false;
      // Consume the actual successful HTTP response and verify its row exists
      // before dropping delivery to the client. The server genuinely committed.
      assert.equal(response.status, 201);
      const payload = await response.json();
      assert.equal(inspector.prepare('SELECT count(*) AS n FROM submissions WHERE submission_id = ?').get(payload.receipt.submissionId).n, 1);
      committedResponse.resolve(payload.receipt);
      await releaseLoss.promise;
      throw new TypeError('Deliberately lost response after the real commit');
    }
    return response;
  };
  const client = new TimeAttackCompetitionClient({ baseURL, fetch: fetchWithLostResponse, timeoutMs: 20000 });
  const player = createController(client, storage, snapshot => emitted.push(snapshot));
  assert.equal(calls.length, 0, 'construction is offline');
  assert.equal(await player.connect(), true);
  assert.equal(await player.selectChallenge(events[0].eventId), true);
  assert.equal(await player.createPilot(), true);
  const playerId = player.snapshot().identity.playerId;
  const playerToken = savedState(storage).identity.token;
  assert.notEqual(playerId, rivalPlayerId);
  assert.equal(await player.selectGhost(rivalReceipt.submissionId), true);
  const requestsBeforeFinish = calls.length;
  const ticket = player.freezeRun();
  assert.ok(Object.isFrozen(ticket));
  assert.deepEqual(ticket.reference.ghost, rivalGhost.ghost);
  assert.deepEqual(ticket.reference.splits, rivalGhost.splits);
  assert.equal(player.finish(run.serialized, ticket), true);
  assert.equal(calls.length, requestsBeforeFinish, 'freeze/finish have no transport side effects');
  const submissionCalls = () => calls.filter(call => call.method === 'POST' && call.path.endsWith('/submissions'));
  assert.equal(submissionCalls().length, 0, 'freeze and finish must never POST a capture');
  assert.equal(count('submissions', playerId), 0);

  const sending = player.submitLatest({ candidateId: ticket.id });
  const committedReceipt = await committedResponse.promise;
  const pendingBefore = savedState(storage).pending;
  assert.equal(committedReceipt.playerId, playerId);
  assert.equal(committedReceipt.time, run.time);
  assert.equal(pendingBefore.key, submissionCalls()[0].key);
  assert.equal(pendingBefore.serialized, run.serialized);
  assert.equal(count('submissions'), 2);
  assert.equal(verificationCalls, 2);

  // Drive again while the first response is unresolved. A new candidate is not
  // allowed to replace the already-persisted request or reuse its idempotency key.
  const newerTicket = player.freezeRun();
  assert.ok(newerTicket); assert.notEqual(newerTicket.id, ticket.id);
  assert.equal(player.finish(run.serialized, newerTicket), true);
  assert.deepEqual(savedState(storage).pending, pendingBefore);
  assert.equal(player.snapshot().latest.id, newerTicket.id);
  assert.equal(player.snapshot().latest.receipt, null);
  assert.equal(player.snapshot().candidate.blocked, true);
  releaseLoss.resolve();
  assert.equal(await sending, false);
  assert.equal(player.snapshot().error.code, 'network');
  assert.equal(player.snapshot().pending.status, 'uncertain');
  assert.equal(player.snapshot().latest.receipt, null);
  assert.equal(await player.submitLatest({ candidateId: newerTicket.id }), false);
  assert.equal(submissionCalls().length, 1, 'a blocked new capture cannot send');
  assert.deepEqual(savedState(storage).pending, pendingBefore);
  player.dispose();

  // A fresh controller restores the same credential and pending bytes. Its local
  // attempt counter restarts; that must not bind the old receipt to the new lap.
  clock.now = close;
  const requestsBeforeReload = calls.length;
  const restored = createController(client, storage, snapshot => emitted.push(snapshot));
  assert.equal(calls.length, requestsBeforeReload);
  assert.equal(restored.snapshot().pending.candidateId, null);
  assert.equal(await restored.connect(), true);
  assert.equal(restored.snapshot().identity.playerId, playerId);
  assert.equal(count('identities'), 2, 'reload never creates another pilot');
  assert.equal(store.getChallenge(events[0].eventId).open, false);
  assert.equal(await restored.selectChallenge(events[1].eventId), true);
  const nextTicket = restored.freezeRun();
  assert.ok(nextTicket); assert.equal(nextTicket.id, ticket.id, 'exercise reused local attempt IDs after reload');
  assert.equal(restored.finish(nextRun.serialized, nextTicket), true);
  assert.equal(restored.snapshot().candidate.blocked, true);
  assert.equal(submissionCalls().length, 1);
  assert.deepEqual(savedState(storage).pending, pendingBefore);
  assert.equal(await restored.retryPending(), true);
  const retries = submissionCalls();
  assert.equal(retries.length, 2);
  for (const field of ['path', 'body', 'key', 'authorization']) assert.equal(retries[1][field], retries[0][field]);
  assert.equal(verificationCalls, 2, 'idempotent recovery after close does not rerun physics');
  assert.equal(count('submissions'), 2, 'recovered receipt must not insert a second submission');
  assert.deepEqual(restored.snapshot().receipt, committedReceipt);
  assert.equal(restored.snapshot().selectedChallengeId, events[1].eventId);
  assert.equal(restored.snapshot().latest.id, nextTicket.id);
  assert.equal(restored.snapshot().latest.challengeId, events[1].eventId);
  assert.equal(restored.snapshot().latest.receipt, null, 'old receipt is never the result of the new lap');
  assert.notEqual(restored.snapshot().latest.status, 'confirmed');
  assert.equal(restored.snapshot().pending, null); assert.equal(savedState(storage).pending, null);
  assert.equal(store.challengeLeaderboard(events[1].eventId).entries.length, 0);
  assert.equal(store.challengeLeaderboard(events[0].eventId).entries.length, 2);
  assert.equal(count('verified_ghosts'), 2);

  // Only an explicit confirmed action deletes this pilot. The rival, its real
  // ghost and unrelated saved preferences remain present and usable afterwards.
  const deletesBefore = calls.filter(call => call.method === 'DELETE').length;
  assert.equal(await restored.deleteProfile(), false);
  assert.equal(calls.filter(call => call.method === 'DELETE').length, deletesBefore);
  assert.equal(await restored.deleteProfile({ confirmed: true }), true);
  assert.equal(restored.snapshot().identity, null); assert.equal(restored.snapshot().pending, null);
  assert.deepEqual(savedState(storage), { version: 1, service: client.baseURL, identity: null, pending: null, deleting: false });
  assert.equal(storage.getItem(PREFERENCES_KEY), preferences);
  assert.equal(rivalStorage.getItem(TIME_ATTACK_COMPETITION_KEY), originalRivalState);
  for (const table of ['identities', 'submissions', 'personal_bests']) {
    assert.equal(count(table, playerId), 0); assert.equal(count(table, rivalPlayerId), 1); assert.equal(count(table), 1);
  }
  assert.equal(count('verified_ghosts'), 1);
  assert.equal(await rival.refreshLeaderboard(), true);
  assert.equal(rival.snapshot().leaderboard.entries.length, 1);
  assert.equal(rival.snapshot().leaderboard.self.playerId, rivalPlayerId);
  assert.deepEqual(await rivalClient.ghost({ challengeId: events[0].eventId, submissionId: rivalReceipt.submissionId }), rivalGhost);
  const secret = savedState(rivalStorage).identity.token;
  assert.equal(JSON.stringify(emitted).includes(secret), false);
  assert.equal(JSON.stringify(emitted).includes(playerToken), false);
  assert.equal(JSON.stringify(emitted).includes(pendingBefore.serialized), false);
});
