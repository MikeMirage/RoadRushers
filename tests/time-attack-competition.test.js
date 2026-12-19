import test from 'node:test';
import assert from 'node:assert/strict';
import {TimeAttackCompetitionController} from '../src/time-attack-competition.js';
import {TimeAttackCompetitionStorage, TIME_ATTACK_COMPETITION_KEY} from '../src/time-attack-competition-storage.js';
import {TimeAttackReplayRecorder, parseTimeAttackReplay} from '../src/time-attack-replay.js';
import {TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext} from '../src/time-attack.js';
import {TIME_ATTACK_GATES} from '../src/time-attack-splits.js';
import {TimeAttackCompetitionClient} from '../src/time-attack-service-client.js';

const service = 'http://127.0.0.1:5187/v2/', token = 't'.repeat(43);
const identity = {playerId: 'p_test', displayName: 'Piloto TEST', token, expiresAt: 50000};
const contexts = new Map(TIME_ATTACK_EVENTS.slice(0, 2).map(event => {
  const settings = createTimeAttackSettings(event.id);
  return [event.id, timeAttackContext(event.id, settings, {length: 500, config: settings.track})];
}));
const challenges = [...contexts].map(([courseEventId, context], index) => ({challengeId: `daily_${index}`, courseEventId, name: `Reto ${index}`,
  contextKey: context.key, rulesDigest: 'a'.repeat(64), rulesSignature: context.timeAttack.signature, opensAt: 0, closesAt: 10000, open: true}));
const copy = value => JSON.parse(JSON.stringify(value));
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return {promise, resolve, reject}; };
const memory = () => { const map = new Map(); return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value)}; };
function capture(courseEventId = challenges[0].courseEventId, steer = 0) {
  const context = contexts.get(courseEventId), recorder = new TimeAttackReplayRecorder({eventId: courseEventId, contextKey: context.key, rulesSignature: context.timeAttack.signature});
  recorder.record({steer}); return recorder.serialize();
}
function receipt(submission) {
  return {receipt: {submissionId: 's_test', challengeId: submission.challengeId, courseEventId: parseTimeAttackReplay(submission.serialized).eventId,
    playerId: identity.playerId, time: 1, timeMs: 1000, improved: true, receivedAt: 1000}};
}
function make({storage = memory(), overrides = {}, resolveContext = eventId => contexts.get(eventId), onChange} = {}) {
  let now = 1000, nextKey = 0;
  const calls = [], snapshots = [];
  const methods = {
    listChallenges: async () => ({serverTime: now, challenges: challenges.map(({rulesSignature, ...row}) => row)}),
    challenge: async ({challengeId}) => ({serverTime: now, challenge: copy(challenges.find(row => row.challengeId === challengeId))}),
    createIdentity: async () => copy(identity), getIdentity: async () => { const {token, ...value} = identity; return value; },
    renewIdentity: async () => ({playerId: identity.playerId, displayName: identity.displayName, expiresAt: 80000}),
    deleteIdentity: async () => ({deleted: true}),
    leaderboard: async ({challengeId}) => ({challengeId, entries: [], self: null}), submitReplay: async request => receipt(request), ...overrides,
  };
  const client = {baseURL: service};
  for (const [name, fn] of Object.entries(methods)) client[name] = request => { calls.push({name, request}); return fn(request); };
  const controller = new TimeAttackCompetitionController({client, storage, resolveContext, now: () => now,
    createKey: () => `submission_key_${String(++nextKey).padStart(8, '0')}`,
    onChange: snapshot => { snapshots.push(snapshot); onChange?.(snapshot); }});
  return {controller, calls, snapshots, storage, at: value => { now = value; }};
}
async function ready(r, pilot = true) { await r.controller.connect(); await r.controller.selectChallenge('daily_0'); if (pilot) await r.controller.createPilot(); }
async function submit(r, serialized = capture(), ticket = r.controller.freezeRun()) {
  assert.equal(r.controller.finish(serialized, ticket), true);
  return r.controller.submitLatest({candidateId: ticket.id});
}

test('constructing, connecting and listing never create or renew a pilot; snapshots exclude secrets', async () => {
  const r = make(); assert.equal(r.calls.length, 0); assert.deepEqual(Object.keys(r.controller), []);
  await r.controller.connect(); assert.equal(r.controller.snapshot().challenges[0].compatible, null);
  assert.deepEqual(r.calls.map(row => row.name), ['listChallenges']);
  await r.controller.selectChallenge('daily_0'); assert.equal(r.controller.snapshot().canRun, true);
  await r.controller.createPilot();
  const shown = JSON.stringify([r.controller.snapshot(), ...r.snapshots]);
  assert.ok(!shown.includes(token)); assert.ok(!shown.includes('serialized')); assert.ok(!shown.includes('rulesSignature'));
  assert.equal(r.calls.filter(row => row.name === 'createIdentity').length, 1);
});

test('full rules signature and course must match before a ticket is issued', async () => {
  for (const patch of [{rulesSignature: `${challenges[0].rulesSignature} `}, {courseEventId: challenges[1].courseEventId}, {contextKey: 'wrong'}]) {
    const r = make({overrides: {challenge: async () => ({serverTime: 1000, challenge: {...challenges[0], ...patch}})}});
    assert.equal(await r.controller.selectChallenge('daily_0'), false);
    assert.equal(r.controller.snapshot().error.code, 'rules'); assert.equal(r.controller.freezeRun(), null);
    assert.equal(r.calls.filter(row => row.name === 'leaderboard').length, 0);
  }
});

test('a live ticket submits its exact capture after persistence, without touching any vault', async () => {
  const storage = memory(); let observed;
  const r = make({storage, overrides: {submitReplay: async request => {
    observed = JSON.parse(storage.getItem(TIME_ATTACK_COMPETITION_KEY)).pending;
    assert.equal(observed.serialized, request.serialized); assert.equal(observed.key, request.idempotencyKey);
    return receipt(request);
  }}});
  await ready(r); const ticket = r.controller.freezeRun();
  assert.ok(Object.isFrozen(ticket)); assert.equal(r.controller.finish(capture(), ticket), true);
  assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 0, 'finishing must never send automatically even with a pilot');
  assert.equal(r.controller.snapshot().latest.status, 'candidate');
  assert.equal(await r.controller.submitLatest({candidateId: ticket.id}), true);
  assert.equal(r.controller.snapshot().latest.id, ticket.id); assert.equal(r.controller.snapshot().latest.status, 'confirmed');
  assert.equal(r.controller.snapshot().pending, null);
  assert.equal(await r.controller.finish(capture(), ticket), false); assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 1);
  assert.equal(observed.service, service); assert.equal(observed.playerId, identity.playerId);
});

test('anonymous capture waits for explicit pilot creation and explicit submission', async () => {
  const r = make(); await ready(r, false); const ticket = r.controller.freezeRun();
  assert.equal(r.controller.finish(capture(), ticket), true); assert.ok(r.controller.snapshot().candidate);
  await r.controller.createPilot(); assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 0);
  assert.equal(await r.controller.submitLatest({candidateId: ticket.id}), true);
});

test('a capture changing during explicit pilot creation cannot be submitted under an older candidate ID', async () => {
  const created = deferred(), r = make({overrides: {createIdentity: () => created.promise}});
  await ready(r, false); const old = r.controller.freezeRun(); await r.controller.finish(capture(), old);
  const creating = r.controller.createPilot(), latest = r.controller.freezeRun();
  await r.controller.finish(capture(challenges[0].courseEventId, .5), latest); created.resolve(identity); await creating;
  assert.equal(await r.controller.submitLatest({candidateId: old.id}), false);
  assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 0);
  assert.equal(await r.controller.submitLatest({candidateId: latest.id}), true);
});

test('timeout survives reload and challenge change with identical endpoint/player/key/body', async () => {
  const storage = memory(), r = make({storage, overrides: {submitReplay: async () => { throw {code: 'timeout'}; }}});
  await ready(r); await submit(r);
  const first = r.calls.find(row => row.name === 'submitReplay').request;
  assert.equal(r.controller.snapshot().pending.status, 'uncertain');
  const restored = make({storage}); await restored.controller.connect(); await restored.controller.selectChallenge('daily_1');
  assert.equal(restored.controller.snapshot().pending.candidateId, null);
  assert.equal(await restored.controller.retryPending(), true);
  const next = restored.calls.find(row => row.name === 'submitReplay').request;
  for (const key of ['challengeId', 'serialized', 'idempotencyKey', 'token']) assert.equal(next[key], first[key]);
  assert.equal(restored.controller.snapshot().selectedChallengeId, 'daily_1');
});

test('driving again preserves uncertain pending and keeps a distinct blocked new capture', async () => {
  const r = make({overrides: {submitReplay: async () => { throw {code: 'timeout'}; }}}); await ready(r);
  await submit(r);
  const saved = JSON.parse(r.storage.getItem(TIME_ATTACK_COMPETITION_KEY)).pending;
  const latest = r.controller.freezeRun(); await r.controller.finish(capture(challenges[0].courseEventId, .6), latest);
  assert.deepEqual(JSON.parse(r.storage.getItem(TIME_ATTACK_COMPETITION_KEY)).pending, saved);
  assert.equal(r.controller.snapshot().candidate.blocked, true); assert.equal(r.controller.snapshot().latest.status, 'blocked');
  assert.equal(await r.controller.submitLatest(), false); assert.equal(r.controller.discardPending(), false);
  assert.equal(r.controller.discardPending({confirmed: true}), true);
  assert.equal(r.controller.snapshot().candidate.id, latest.id); assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 1);
  await r.controller.submitLatest({candidateId: latest.id});
  assert.notEqual(JSON.parse(r.storage.getItem(TIME_ATTACK_COMPETITION_KEY)).pending.key, saved.key);
});

test('late responses after selection/cancel cannot change the visible challenge or confirm cancelled submission', async () => {
  const detail = deferred(), submitted = deferred();
  const r = make({overrides: {challenge: ({challengeId}) => challengeId === 'daily_0' ? detail.promise :
    Promise.resolve({serverTime: 1000, challenge: copy(challenges[1])}), submitReplay: () => submitted.promise}});
  await r.controller.connect(); const first = r.controller.selectChallenge('daily_0');
  await r.controller.selectChallenge('daily_1'); detail.resolve({serverTime: 1000, challenge: copy(challenges[0])}); await first;
  assert.equal(r.controller.snapshot().selectedChallengeId, 'daily_1');
  await r.controller.createPilot(); const finish = submit(r, capture(challenges[1].courseEventId));
  const request = r.calls.find(row => row.name === 'submitReplay').request;
  r.controller.cancel(); assert.equal(request.signal.aborted, true); submitted.resolve(receipt(request)); await finish;
  assert.equal(r.controller.snapshot().receipt, null); assert.equal(r.controller.snapshot().pending.status, 'uncertain');
});

test('a pending old receipt never appears as the result of a newer running attempt', async () => {
  const result = deferred(), r = make({overrides: {submitReplay: () => result.promise}}); await ready(r);
  const old = r.controller.freezeRun(), sending = submit(r, capture(), old);
  const latest = r.controller.freezeRun(); assert.ok(latest);
  const request = r.calls.find(row => row.name === 'submitReplay').request;
  result.resolve(receipt(request)); await sending;
  assert.equal(r.controller.snapshot().latest.id, latest.id); assert.equal(r.controller.snapshot().latest.status, 'running');
  assert.equal(r.controller.snapshot().latest.receipt, null); assert.ok(r.controller.snapshot().receipt);
});

test('downloaded ghost is rule-bound, copied and frozen separately from local PB', async () => {
  const challenge = challenges[0], row = {rank: 1, playerId: 'p_rival', displayName: 'Rival', timeMs: 1000, receivedAt: 1, submissionId: 's_rival', ghostAvailable: true};
  const ghost = {version: 1, duration: 1, frames: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0, 0, 0, 1, 1]]};
  const payload = {challengeId: challenge.challengeId, courseEventId: challenge.courseEventId, submissionId: row.submissionId,
    playerId: row.playerId, contextKey: challenge.contextKey, rulesDigest: challenge.rulesDigest, timeMs: 1000, ghost,
    splits: {version: 1, contextKey: challenge.contextKey, duration: 1, gates: [...TIME_ATTACK_GATES], times: [...TIME_ATTACK_GATES]}};
  const r = make({overrides: {leaderboard: async ({challengeId}) => ({challengeId, entries: [row], self: null}), ghost: async () => payload}});
  await ready(r, false); assert.equal(await r.controller.selectGhost(row.submissionId), true);
  const ticket = r.controller.freezeRun(); payload.ghost.frames[1][1] = 99;
  assert.equal(ticket.reference.ghost.frames[1][1], 1); assert.ok(Object.isFrozen(ticket.reference.ghost.frames[0]));
  let current = ticket;
  for (let retry = 0; retry < 20; retry++) { current = r.controller.freezeRun(); assert.equal(current.reference, ticket.reference, 'retries must share the immutable reference'); }
  assert.ok(!JSON.stringify(r.controller.snapshot()).includes('frames'));
  await r.controller.selectChallenge('daily_1'); assert.equal(r.controller.snapshot().ghostReady, false);
  assert.equal(r.controller.finish(capture(), current), true, 'current ticket remains valid after changing the viewed challenge');
  assert.equal(r.controller.snapshot().candidate.challengeId, 'daily_0');
});

test('expired identity never submits or renews automatically and can still be deleted', async () => {
  const r = make(); await ready(r); const ticket = r.controller.freezeRun(); r.at(50000);
  await r.controller.finish(capture(), ticket); assert.equal(await r.controller.renewIdentity(), false);
  assert.equal(await r.controller.submitLatest(), false); assert.equal(await r.controller.createPilot(), false);
  assert.equal(r.calls.filter(row => row.name === 'submitReplay' || row.name === 'renewIdentity').length, 0);
  assert.equal(await r.controller.deleteProfile({confirmed: true}), true); assert.equal(r.controller.snapshot().identity, null);
});

test('remote deletion must acknowledge before local cleanup, and an uncertain deletion is repeatable after reload', async () => {
  const storage = memory(), r = make({storage, overrides: {deleteIdentity: async () => { throw {code: 'timeout'}; }}});
  await ready(r); assert.equal(await r.controller.deleteProfile(), false);
  assert.equal(await r.controller.deleteProfile({confirmed: true}), false);
  assert.ok(r.controller.snapshot().identity); assert.equal(r.controller.snapshot().identity.deletionPending, true);
  const restored = make({storage}); assert.equal(restored.controller.snapshot().identity.deletionPending, true);
  assert.equal(await restored.controller.createPilot(), false); assert.equal(await restored.controller.deleteProfile({confirmed: true}), true);
  assert.equal(new TimeAttackCompetitionStorage({storage, service}).load().identity, null);
});

test('quota failure exposes session-only pending before POST without dropping the captured attempt', async () => {
  const r = make({storage: {getItem: () => null, setItem() { throw Error('quota'); }}, overrides: {submitReplay: async () => { throw {code: 'timeout'}; }}});
  await ready(r); await submit(r);
  assert.equal(r.controller.snapshot().pending.persisted, false); assert.equal(r.controller.snapshot().storage.available, false);
  assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 1);
});

test('forged tickets, mismatching and oversized captures cannot initiate submissions; callback failures are contained', async () => {
  const r = make({onChange() { throw Error('UI failed'); }}); await ready(r); const ticket = r.controller.freezeRun();
  assert.equal(await r.controller.finish(capture(), {...ticket}), false);
  assert.equal(await r.controller.finish('x'.repeat(600000), ticket), false);
  assert.equal(await r.controller.finish(capture(challenges[1].courseEventId), ticket), false);
  assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 0);
  assert.equal(await r.controller.finish(capture(), ticket), true);
  assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 0);
  r.controller.dispose(); assert.equal(await r.controller.connect(), false);
});

test('pausing preserves a live ticket; explicit null finish consumes only that attempt as ineligible', async () => {
  const r = make(); await ready(r); const ticket = r.controller.freezeRun();
  r.controller.cancel(); assert.equal(r.controller.finish(capture(), ticket), true);
  const next = r.controller.freezeRun(); r.controller.cancel();
  assert.equal(r.controller.finish(null, next), false); assert.equal(r.controller.snapshot().latest.status, 'ineligible');
  assert.equal(r.controller.finish(capture(), next), false); assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 0);
});

test('controller integrates with the real bounded v2 HTTP client, persisting before its explicit POST', async () => {
  const storage = memory(), calls = [], snapshots = [];
  const response = (value, status = 200) => new Response(JSON.stringify(value), {status, headers: {'Content-Type': 'application/json'}});
  const client = new TimeAttackCompetitionClient({baseURL: service, fetch: async (url, init) => {
    calls.push({url, init});
    const path = new URL(url).pathname;
    if (path === '/v2/challenges') return response({serverTime: 1000, challenges: challenges.map(({rulesSignature, ...row}) => row)});
    if (path === '/v2/challenges/daily_0') return response({serverTime: 1000, challenge: challenges[0]});
    if (path.endsWith('/leaderboard')) return response({challengeId: 'daily_0', entries: [], self: null});
    if (path === '/v2/identities') return response(identity, 201);
    if (path.endsWith('/submissions')) {
      const persisted = JSON.parse(storage.getItem(TIME_ATTACK_COMPETITION_KEY)).pending;
      assert.equal(init.headers.Authorization, `Bearer ${token}`); assert.equal(init.headers['Idempotency-Key'], persisted.key);
      assert.equal(init.body, persisted.serialized); assert.equal(persisted.challengeId, 'daily_0');
      return response(receipt({challengeId: 'daily_0', serialized: init.body}), 201);
    }
    assert.fail('Unexpected request');
  }});
  const controller = new TimeAttackCompetitionController({client, storage, resolveContext: eventId => contexts.get(eventId), now: () => 1000,
    createKey: () => 'submission_key_transport', onChange: snapshot => snapshots.push(snapshot)});
  await controller.connect(); await controller.selectChallenge('daily_0'); await controller.createPilot();
  const count = calls.length, ticket = controller.freezeRun();
  assert.equal(controller.finish(capture(), ticket), true); assert.equal(calls.length, count);
  assert.equal(await controller.submitLatest({candidateId: ticket.id}), true);
  assert.equal(controller.snapshot().latest.receipt.challengeId, 'daily_0');
  assert.ok(!JSON.stringify(snapshots).includes(token)); assert.ok(!JSON.stringify(snapshots).includes('serialized'));
});

test('finishing a replaced run cannot overwrite the current candidate', async () => {
  const r = make(); await ready(r); const old = r.controller.freezeRun(), latest = r.controller.freezeRun();
  assert.equal(r.controller.finish(capture(challenges[0].courseEventId, .4), latest), true);
  assert.equal(r.controller.finish(capture(), old), false);
  assert.equal(r.controller.snapshot().candidate.id, latest.id); assert.equal(r.calls.filter(row => row.name === 'submitReplay').length, 0);
});

test('a malformed acknowledgement leaves an uncertain pending because remote commit is unknown', async () => {
  const r = make({overrides: {submitReplay: async () => ({receipt: {playerId: 'someone_else'}})}}); await ready(r);
  assert.equal(await submit(r), false); assert.equal(r.controller.snapshot().pending.status, 'uncertain');
  assert.equal(r.controller.snapshot().error.code, 'protocol'); assert.equal(r.controller.snapshot().receipt, null);
});
