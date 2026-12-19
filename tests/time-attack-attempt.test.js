import test from 'node:test';
import assert from 'node:assert/strict';
import { TimeAttackAttempt } from '../src/time-attack-attempt.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext, TIME_ATTACK_RULES_VERSION } from '../src/time-attack.js';
import { TIME_ATTACK_GATES } from '../src/time-attack-splits.js';
import { FIXED_STEP } from '../src/timing.js';
import { canonicalReplayInput, parseTimeAttackReplay, TIME_ATTACK_REPLAY_MAX_TICKS, TIME_ATTACK_REPLAY_MAX_RUNS } from '../src/time-attack-replay.js';
import { verifyTimeAttackReplay } from '../server/time-attack-verifier.mjs';
import { runTimeAttackCapture } from './fixtures/time-attack-capture.js';

const eventId = TIME_ATTACK_EVENTS[0].id, settings = createTimeAttackSettings(eventId);
const context = timeAttackContext(eventId, settings, { length: 500, config: settings.track });
const make = (options = {}) => new TimeAttackAttempt({ eventId, context, ...options });
const splits = (time = FIXED_STEP) => ({ version: 1, contextKey: context.key, gates: [...TIME_ATTACK_GATES],
  times: TIME_ATTACK_GATES.map(gate => time * gate), duration: time });
function tick(attempt, raw = {}, observation = {}) {
  const input = attempt.input(raw);
  attempt.observe({ elapsed: attempt.status().ticks * FIXED_STEP, ...observation });
  return input;
}
const finish = (attempt, extra = {}) => {
  const time = attempt.status().ticks * FIXED_STEP;
  return attempt.finish({ time, valid: true, lapCount: 1, splits: splits(time), ...extra });
};

test('quantized inputs have a new rules context, and an unfinished capture cannot be exported', () => {
  assert.equal(TIME_ATTACK_RULES_VERSION, 'standing-stock-q1024-2');
  assert.equal(context.category.timeAttack.input, 'q1024-rle-v1');
  assert.ok(context.key.startsWith('ta-standing-stock-q1024-2-'));
  const attempt = make(), raw = { steer: .123456, brake: .6789, throttle: .9 };
  assert.equal(attempt.serialize(), null);
  assert.deepEqual(tick(attempt, raw), canonicalReplayInput(raw));
  assert.equal(attempt.serialize(), null);
  assert.equal(finish(attempt).available, true);
  assert.equal(parseTimeAttackReplay(attempt.serialize()).totalTicks, 1);
});

test('the first finish closes capture, repeated finishes cannot replace it and reset discards it', () => {
  const attempt = make(); tick(attempt); finish(attempt);
  const serialized = attempt.serialize();
  assert.throws(() => attempt.input({}), error => error.code === 'attempt-closed');
  assert.throws(() => attempt.observe({ elapsed: FIXED_STEP }), error => error.code === 'attempt-closed');
  finish(attempt, { valid: false }); assert.equal(attempt.serialize(), serialized);
  attempt.reset(); assert.equal(attempt.serialize(), null); assert.equal(attempt.status().ticks, 0);
  tick(attempt, { steer: .5 }); finish(attempt);
  assert.notEqual(attempt.serialize(), serialized);
});

test('pause means no ticks; elapsed wall time does not enter the replay', () => {
  const attempt = make(); tick(attempt); const before = attempt.status();
  for (let frame = 0; frame < 600; frame++) assert.deepEqual(attempt.status(), before);
  tick(attempt); assert.equal(finish(attempt).available, true);
  assert.equal(parseTimeAttackReplay(attempt.serialize()).totalTicks, 2);
});

test('autopilot remains non-exportable across completion and retry while still driving canonically', () => {
  const attempt = make({ assisted: true });
  for (let retry = 0; retry < 2; retry++) {
    assert.deepEqual(tick(attempt, { steer: .1 }), canonicalReplayInput({ steer: .1 }));
    assert.equal(finish(attempt).reason, 'assisted'); assert.equal(attempt.serialize(), null); attempt.reset();
  }
});

test('recoveries invalidate only capture; resetting starts a fresh eligible attempt', () => {
  for (const observation of [{ respawned: true }, { recoveries: 1 }, { recoveries: NaN }]) {
    const attempt = make(); tick(attempt, {}, observation); tick(attempt, { steer: -.3 });
    assert.equal(finish(attempt).reason, 'recovery'); assert.equal(attempt.serialize(), null);
    attempt.reset(); tick(attempt); assert.equal(finish(attempt).available, true);
  }
});

test('invalid local finish, wrong splits, wrong lap count or stale crossing cannot export', () => {
  for (const extra of [{ valid: false }, { lapCount: 0 }, { lapCount: 2 }, { time: NaN }, { time: 4 }, { time: .001 },
    { splits: null }, { splits: { ...splits(2 * FIXED_STEP), contextKey: 'other' } }]) {
    const attempt = make(); tick(attempt); tick(attempt); finish(attempt, extra);
    assert.equal(attempt.status().reason, 'invalid-finish'); assert.equal(attempt.serialize(), null);
  }
});

test('missing or duplicated tick observations cannot become an uploadable capture', () => {
  const missing = make(); missing.input({}); missing.input({});
  missing.observe({ elapsed: 2 * FIXED_STEP }); finish(missing);
  assert.equal(missing.status().reason, 'tick-sequence'); assert.equal(missing.serialize(), null);
  const extra = make(); extra.observe({ elapsed: 0 }); tick(extra); finish(extra);
  assert.equal(extra.status().reason, 'tick-sequence'); assert.equal(extra.serialize(), null);
  const pending = make(); pending.input({}); finish(pending);
  assert.equal(pending.status().reason, 'tick-sequence');
});

test('changed simulation clocks invalidate replay without throwing into local driving', () => {
  for (const elapsed of [0, -1, NaN, Infinity, FIXED_STEP * 2]) {
    const attempt = make(); assert.doesNotThrow(() => tick(attempt, {}, { elapsed }));
    assert.equal(attempt.status().reason, 'clock');
    assert.deepEqual(tick(attempt, { steer: .4 }), canonicalReplayInput({ steer: .4 }));
    finish(attempt); assert.equal(attempt.serialize(), null);
  }
});

test('invalid input cannot reach physics as NaN and permanently invalidates that capture', () => {
  for (const raw of [null, { steer: NaN }, { brake: Infinity }, { throttle: -1 }]) {
    const attempt = make(); assert.deepEqual(tick(attempt, raw), { steer: 0, brake: 1, throttle: 0 });
    assert.equal(attempt.status().reason, 'input'); tick(attempt); finish(attempt);
    assert.equal(attempt.serialize(), null);
  }
});

test('attempts over 180 seconds remain locally drivable with identical quantization and bounded retained data', () => {
  const attempt = make(), raw = { steer: .123456 };
  for (let i = 0; i < TIME_ATTACK_REPLAY_MAX_TICKS; i++) tick(attempt, raw);
  assert.equal(attempt.status().reason, null);
  assert.deepEqual(tick(attempt, raw), canonicalReplayInput(raw));
  assert.equal(attempt.status().reason, 'duration-limit');
  assert.deepEqual(tick(attempt, raw), canonicalReplayInput(raw)); finish(attempt);
  assert.equal(attempt.serialize(), null);
});

test('run count limits preserve local control and prevent a partial capture from being exported', () => {
  const attempt = make();
  for (let i = 0; i < TIME_ATTACK_REPLAY_MAX_RUNS; i++) tick(attempt, { steer: i % 2 });
  assert.equal(attempt.status().reason, null);
  assert.deepEqual(tick(attempt, { steer: 0 }), canonicalReplayInput({ steer: 0 }));
  assert.equal(attempt.status().reason, 'run-limit'); finish(attempt); assert.equal(attempt.serialize(), null);
});

test('leaving a session discards a completed replay and forbids more capture until reset', () => {
  const attempt = make(); tick(attempt); finish(attempt); attempt.cancel();
  assert.equal(attempt.status().state, 'cancelled'); assert.equal(attempt.serialize(), null);
  assert.throws(() => attempt.input({}), error => error.code === 'attempt-closed');
  attempt.reset(); tick(attempt); assert.equal(finish(attempt).available, true);
});

test('all six complete client captures reproduce exactly in the verifier across render rates and pauses', () => {
  for (const event of TIME_ATTACK_EVENTS) {
    const baseline = runTimeAttackCapture(event.id, { frameRate: 60 });
    const verified = verifyTimeAttackReplay(baseline.serialized);
    assert.equal(verified.time, baseline.time); assert.deepEqual(verified.splits, baseline.splits);
    for (const frameRate of [30, 144]) {
      const replay = runTimeAttackCapture(event.id, { frameRate, pauseFrames: 90 });
      assert.equal(replay.pausedFrames, 90); assert.equal(replay.serialized, baseline.serialized);
      assert.equal(replay.time, baseline.time);
    }
    const assisted = runTimeAttackCapture(event.id, { assisted: true });
    assert.equal(assisted.serialized, null); assert.equal(assisted.status.reason, 'assisted');
  }
});
