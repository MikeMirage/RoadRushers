import test from 'node:test';
import assert from 'node:assert/strict';
import { TimeAttackCaptureStore, TIME_ATTACK_CAPTURE_KEY } from '../src/time-attack-capture-store.js';
import { TimeAttackReplayRecorder, TIME_ATTACK_REPLAY_MAX_BYTES } from '../src/time-attack-replay.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';

const memory = () => {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
};
function replay(steer = 0) {
  const eventId = TIME_ATTACK_EVENTS[0].id, settings = createTimeAttackSettings(eventId);
  const context = timeAttackContext(eventId, settings, { length: 500, config: settings.track });
  const recorder = new TimeAttackReplayRecorder({ eventId, contextKey: context.key, rulesSignature: context.timeAttack.signature });
  recorder.record({ steer }); return recorder.serialize();
}

test('only the latest valid capture survives reload and other namespaces are untouched', () => {
  const storage = memory(), store = new TimeAttackCaptureStore(storage);
  storage.values.set('roadrushers.time-attack.v1', 'personal-best'); storage.values.set('economy', 'wallet');
  assert.equal(store.load(), null); assert.equal(store.save(replay(0)), true);
  assert.equal(store.save(replay(.5)), true); assert.equal(store.load(), replay(.5));
  assert.equal(new TimeAttackCaptureStore(storage).load(), replay(.5));
  assert.deepEqual([...storage.values.keys()], ['roadrushers.time-attack.v1', 'economy', TIME_ATTACK_CAPTURE_KEY]);
  assert.equal(storage.values.get('roadrushers.time-attack.v1'), 'personal-best');
  assert.equal(storage.values.get('economy'), 'wallet');
});

test('invalid or oversized input cannot replace a valid capture or be written to storage', () => {
  const storage = memory(), store = new TimeAttackCaptureStore(storage), good = replay(); store.save(good);
  for (const bad of [null, {}, '{broken', 'x'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES + 1),
    '🛞'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES / 4 + 1), JSON.stringify({ ...JSON.parse(good), time: 1 }),
    JSON.stringify({ ...JSON.parse(good), version: 2 }), JSON.stringify({ ...JSON.parse(good), rules: 'standing-stock-1' })]) {
    assert.equal(store.save(bad), false); assert.equal(store.load(), good);
    assert.equal(storage.values.get(TIME_ATTACK_CAPTURE_KEY), good);
  }
});

test('corrupt, oversized and unsupported saved captures are ignored without deleting their bytes', () => {
  for (const bad of ['{broken', 'x'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES + 1),
    JSON.stringify({ ...JSON.parse(replay()), version: 99 }), JSON.stringify({ ...JSON.parse(replay()), physics: 'old' })]) {
    const storage = memory(); storage.values.set(TIME_ATTACK_CAPTURE_KEY, bad);
    assert.equal(new TimeAttackCaptureStore(storage).load(), null);
    assert.equal(storage.values.get(TIME_ATTACK_CAPTURE_KEY), bad);
  }
});

test('denied or full storage never throws and keeps the latest capture available for this session', () => {
  for (const storage of [null, { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); } }]) {
    const store = new TimeAttackCaptureStore(storage); assert.equal(store.load(), null);
    assert.equal(store.save(replay()), false); assert.equal(store.saveAvailable, false);
    assert.equal(store.load(), replay()); assert.equal(store.save(replay(.5)), false);
    assert.equal(store.load(), replay(.5)); assert.equal(new TimeAttackCaptureStore(storage).load(), null);
  }
});

test('clearing only removes the capture key; denied clear does not revive stale data in the session', () => {
  const storage = memory(), store = new TimeAttackCaptureStore(storage);
  storage.values.set('economy', 'wallet'); store.save(replay());
  assert.equal(store.clear(), true); assert.equal(store.load(), null);
  assert.equal(new TimeAttackCaptureStore(storage).load(), null); assert.equal(storage.values.get('economy'), 'wallet');
  store.save(replay()); storage.removeItem = () => { throw new Error('denied'); };
  assert.equal(store.clear(), false); assert.equal(store.load(), null);
});

test('whitespace in a valid input is normalized and no synthetic human or verified flag is added', () => {
  const storage = memory(), store = new TimeAttackCaptureStore(storage), good = replay();
  assert.equal(store.save(JSON.stringify(JSON.parse(good), null, 2)), true);
  assert.equal(store.load(), good);
  assert.deepEqual(Object.keys(JSON.parse(store.load())), Object.keys(JSON.parse(good)));
});
