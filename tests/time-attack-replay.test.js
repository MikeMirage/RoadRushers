import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TimeAttackReplayRecorder, canonicalReplayInput, validateTimeAttackReplay, parseTimeAttackReplay, replayInputs,
  TIME_ATTACK_REPLAY_MAX_TICKS, TIME_ATTACK_REPLAY_MAX_RUNS, TIME_ATTACK_REPLAY_MAX_BYTES,
} from '../src/time-attack-replay.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';

const event = TIME_ATTACK_EVENTS[0];
const recorder = () => {
  const settings = createTimeAttackSettings(event.id), context = timeAttackContext(event.id, settings, { length: 500, config: settings.track });
  return new TimeAttackReplayRecorder({ eventId: event.id, contextKey: context.key, rulesSignature: context.timeAttack.signature });
};
const smallReplay = () => {
  const log = recorder(); log.record({ steer: .1 }); log.record({ steer: .1 }); log.record({ steer: -.3, brake: true });
  return log.snapshot();
};
const code = expected => error => error?.name === 'ReplayValidationError' && error.code === expected;

test('the recorder returns exactly the quantized inputs that will later be simulated', () => {
  const log = recorder(), first = log.record({ steer: .123456, brake: .6789, throttle: .5 });
  assert.deepEqual(first, canonicalReplayInput({ steer: .123456, brake: .6789, throttle: .5 }));
  assert.equal(first.steer * 1024, Math.round(.123456 * 1024));
  log.record({ steer: .123456, brake: .6789, throttle: .5 });
  log.record({ steer: -1, brake: false });
  const parsed = parseTimeAttackReplay(log.serialize());
  assert.deepEqual([...replayInputs(parsed)], [first, first, { steer: -1, brake: 0, throttle: 1 }]);
  assert.equal(parsed.totalTicks, 3); assert.equal(parsed.runs.length, 2);
});

test('long constant input is compact and snapshots cannot mutate the active recorder', () => {
  const log = recorder(); for (let tick = 0; tick < 1200; tick++) log.record({});
  const snapshot = log.snapshot(); assert.deepEqual(snapshot.runs, [[0, 1200, 0, 0, 1024]]);
  snapshot.runs[0][1] = 1; assert.equal(log.snapshot().totalTicks, 1200); assert.equal(log.snapshot().runs[0][1], 1200);
});

test('non-finite, non-numeric and out-of-range live inputs are refused before simulation', () => {
  for (const input of [null, [], { steer: NaN }, { steer: Infinity }, { steer: 1.01 }, { steer: -1.01 },
    { steer: null }, { brake: -.01 }, { brake: 2 }, { brake: '1' }, { throttle: NaN }, { throttle: null }, { throttle: 2 }]) {
    const log = recorder(); assert.throws(() => log.record(input), code('input')); assert.equal(log.totalTicks, 0);
  }
});

test('recording render frames twice or skipping simulation ticks cannot create a valid sequence', () => {
  const log = recorder(); log.record({});
  for (const tick of [0, -1, 2, .5, NaN]) assert.throws(() => log.record({}, tick), code('tick-order'));
  assert.equal(log.totalTicks, 1);
});

test('empty recordings and recordings exceeding duration or run budgets are rejected', () => {
  assert.throws(() => recorder().snapshot(), code('empty'));
  const long = recorder(); for (let i = 0; i < TIME_ATTACK_REPLAY_MAX_TICKS; i++) long.record({});
  assert.equal(long.snapshot().totalTicks, TIME_ATTACK_REPLAY_MAX_TICKS);
  assert.throws(() => long.record({}), code('limit'));
  const alternating = recorder(); for (let i = 0; i < TIME_ATTACK_REPLAY_MAX_RUNS; i++) alternating.record({ steer: i % 2 });
  assert.throws(() => alternating.record({ steer: TIME_ATTACK_REPLAY_MAX_RUNS % 2 }), code('limit'));
});

test('schema excludes client time, positions, starting velocity, dt and reward claims', () => {
  for (const field of ['time', 'finishTime', 'positions', 'startSpeed', 'dt', 'medal', 'credits', 'nonce']) {
    assert.throws(() => parseTimeAttackReplay(JSON.stringify({ ...smallReplay(), [field]: 1 })), code('schema'));
  }
  const missing = smallReplay(); delete missing.runs;
  assert.throws(() => validateTimeAttackReplay(missing), code('schema'));
});

test('every replay version, rate and start policy is pinned', () => {
  for (const patch of [{ version: 2 }, { physics: 'other' }, { rules: 'other' }, { input: 'float-v1' }, { tickRate: 60 }, { start: 'rolling' }]) {
    assert.throws(() => validateTimeAttackReplay({ ...smallReplay(), ...patch }), code('version'));
  }
  assert.throws(() => validateTimeAttackReplay({ ...smallReplay(), eventId: 'unpublished-event' }), code('event'));
});

test('gaps, duplicate ticks, backwards runs, zero counts and understated totals are rejected', () => {
  const invalidRuns = [[[1, 3, 0, 0, 1024]], [[0, 2, 0, 0, 1024], [1, 1, 0, 0, 1024]],
    [[0, 1, 0, 0, 1024], [2, 1, 0, 0, 1024]], [[0, 0, 0, 0, 1024]], [[0, 4, 0, 0, 1024]], [[0, 2, 0, 0, 1024]]];
  for (const runs of invalidRuns) assert.throws(() => validateTimeAttackReplay({ ...smallReplay(), runs }), code('tick-order'));
});

test('malformed and non-finite packed inputs cannot reach the physics loop', () => {
  for (const run of [[0, 3, NaN, 0, 1024], [0, 3, Infinity, 0, 1024], [0, 3, 1025, 0, 1024],
    [0, 3, 0, -1, 1024], [0, 3, 0, 0, 1025], [0, 3, .1, 0, 1024], [0, 3, '0', 0, 1024], [0, 3, 0, 0]]) {
    assert.throws(() => validateTimeAttackReplay({ ...smallReplay(), runs: [run] }), code('input'));
  }
});

test('UTF-8 byte limits are enforced before JSON parsing and simulation', () => {
  assert.throws(() => parseTimeAttackReplay('x'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES + 1)), code('limit'));
  assert.throws(() => parseTimeAttackReplay('🛞'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES / 4 + 1)), code('limit'));
  assert.throws(() => parseTimeAttackReplay('{broken'), code('json'));
  assert.throws(() => parseTimeAttackReplay(smallReplay()), code('schema'));
  assert.throws(() => validateTimeAttackReplay({ ...smallReplay(), totalTicks: TIME_ATTACK_REPLAY_MAX_TICKS + 1 }), code('limit'));
  assert.throws(() => validateTimeAttackReplay({ ...smallReplay(), runs: Array(TIME_ATTACK_REPLAY_MAX_RUNS + 1).fill([0, 1, 0, 0, 1024]) }), code('limit'));
});
