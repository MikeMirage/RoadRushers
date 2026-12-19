import test from 'node:test';
import assert from 'node:assert/strict';
import {TimeAttackCompetitionStorage, TIME_ATTACK_COMPETITION_KEY, TIME_ATTACK_COMPETITION_MAX_BYTES} from '../src/time-attack-competition-storage.js';
import {TimeAttackReplayRecorder} from '../src/time-attack-replay.js';
import {TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext} from '../src/time-attack.js';

const service = 'http://127.0.0.1:5187/v2/';
const identity = {playerId: 'p_test', displayName: 'Piloto TEST', token: 't'.repeat(43), expiresAt: 50000};
function memory() { const map = new Map(); return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value)}; }
function pending(extra = {}) {
  const courseEventId = TIME_ATTACK_EVENTS[0].id, settings = createTimeAttackSettings(courseEventId);
  const context = timeAttackContext(courseEventId, settings, {length: 500, config: settings.track});
  const recorder = new TimeAttackReplayRecorder({eventId: courseEventId, contextKey: context.key, rulesSignature: context.timeAttack.signature});
  recorder.record({});
  return {service, playerId: identity.playerId, challengeId: 'daily_01', courseEventId, serialized: recorder.serialize(), key: 'submission_key_0001', ...extra};
}

test('identity and exact pending bytes survive reload, while all read objects are detached', () => {
  const storage = memory(), store = new TimeAttackCompetitionStorage({storage, service}), capture = pending();
  assert.equal(store.setIdentity(identity), true); assert.equal(store.setPending(capture), true);
  const restored = new TimeAttackCompetitionStorage({storage, service});
  assert.deepEqual(restored.load(), {identity, pending: capture, deleting: false});
  const copy = restored.load(); copy.identity.token = 'bad'; copy.pending.serialized = 'bad';
  assert.deepEqual(restored.load(), {identity, pending: capture, deleting: false});
});

test('an uncertain pending cannot be replaced or assigned to another pilot', () => {
  const store = new TimeAttackCompetitionStorage({storage: memory(), service}), capture = pending();
  store.setIdentity(identity); store.setPending(capture);
  assert.equal(store.setPending({...capture, key: 'submission_key_0002'}), false);
  assert.equal(store.setIdentity({...identity, playerId: 'p_other'}), false);
  assert.equal(store.clearPending('wrong_key'), false);
  assert.deepEqual(store.load().pending, capture);
  assert.equal(store.clearPending(capture.key), true); assert.equal(store.load().pending, null);
});

test('endpoint changes neither expose credentials nor overwrite another endpoint storage', () => {
  const storage = memory(), store = new TimeAttackCompetitionStorage({storage, service}); store.setIdentity(identity); store.setPending(pending());
  const before = storage.getItem(TIME_ATTACK_COMPETITION_KEY), other = new TimeAttackCompetitionStorage({storage, service: 'http://127.0.0.1:5199'});
  assert.deepEqual(other.load(), {identity: null, pending: null, deleting: false}); assert.equal(other.readStatus, 'endpoint-mismatch');
  assert.equal(other.setIdentity({...identity, playerId: 'p_other'}), false);
  assert.equal(other.load().identity.playerId, 'p_other', 'explicit creation still has session fallback');
  assert.equal(storage.getItem(TIME_ATTACK_COMPETITION_KEY), before);
});

test('quota failures retain session identity/pending and explicitly cannot promise reload recovery', () => {
  const store = new TimeAttackCompetitionStorage({storage: {getItem() { return null; }, setItem() { throw Error('quota'); }}, service});
  assert.equal(store.setIdentity(identity), false); assert.equal(store.setPending(pending()), false);
  assert.equal(store.saveAvailable, false); assert.equal(store.readStatus, 'session-only'); assert.ok(store.load().pending);
});

test('malformed, unsupported and oversized storage is read without rewriting its contents', () => {
  for (const raw of ['{broken', 'x'.repeat(TIME_ATTACK_COMPETITION_MAX_BYTES + 1), JSON.stringify({version: 2}),
    JSON.stringify({version: 1, service, identity, pending: pending({playerId: 'p_other'}), deleting: false})]) {
    const storage = memory(); storage.setItem(TIME_ATTACK_COMPETITION_KEY, raw);
    const store = new TimeAttackCompetitionStorage({storage, service});
    assert.equal(store.load().identity, null); assert.equal(store.saveAvailable, false);
    store.setIdentity(identity); assert.equal(storage.getItem(TIME_ATTACK_COMPETITION_KEY), raw);
  }
});

test('pending rejects bad service, identity, replay, key and course before modifying storage', () => {
  const storage = memory(), store = new TimeAttackCompetitionStorage({storage, service}); store.setIdentity(identity);
  for (const patch of [{service: 'https://other.test/v2/'}, {playerId: 'p_other'}, {key: 'short'}, {serialized: 'x'.repeat(600000)},
    {serialized: '{}'}, {courseEventId: TIME_ATTACK_EVENTS[1].id}, {challengeId: '../secret'}, {extra: true}]) {
    assert.equal(store.setPending(pending(patch)), false); assert.equal(store.load().pending, null);
  }
});

test('deletion intent persists until acknowledged cleanup, including token expiry', () => {
  const storage = memory(), store = new TimeAttackCompetitionStorage({storage, service}); store.setIdentity({...identity, expiresAt: 0}); store.setPending(pending());
  assert.equal(store.markDeleting(), true);
  const restored = new TimeAttackCompetitionStorage({storage, service});
  assert.equal(restored.load().deleting, true); assert.ok(restored.load().identity); assert.ok(restored.load().pending);
  assert.equal(restored.setIdentity(identity), false); assert.equal(restored.setPending(pending()), false);
  restored.clearConfirmedProfile(); assert.deepEqual(new TimeAttackCompetitionStorage({storage, service}).load(), {identity: null, pending: null, deleting: false});
});
