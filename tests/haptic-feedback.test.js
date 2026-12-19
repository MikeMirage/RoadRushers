import test from 'node:test';
import assert from 'node:assert/strict';
import {createHapticFeedback} from '../src/haptic-feedback.js';
import {readDrivingInput} from '../src/input.js';

function rig() {
  let time = 0;
  const calls = [];
  const feedback = createHapticFeedback({now: () => time, bridge: {
    impact(style) { calls.push(['impact', style]); },
    success() { calls.push(['success']); },
  }});
  return {feedback, calls, at(value) { time = value; },
    update(sample = {}) { return feedback.update({active: true, brake: 0, edgeHitId: 0, edgeImpact: 0, ...sample}); }};
}

test('real touch zones, trackpad and keyboard boolean brakes each pulse once per press', () => {
  for (const [keys, pointers] of [
    [new Set(), new Map([[1, -1], [2, 1]])],
    [new Set(), new Map([[1, {steer:.4, brake:true}]])],
    [new Set(['KeyS']), new Map()],
  ]) {
    const r = rig(), pressed = readDrivingInput(keys, pointers);
    assert.equal(pressed.brake, true);
    r.update(pressed); r.at(1000); r.update(pressed);
    assert.deepEqual(r.calls, [['impact', 'LIGHT']]);
    r.update(readDrivingInput(new Set(), new Map())); r.update(pressed);
    assert.equal(r.calls.length, 2);
  }
});

test('reset can consume a held boolean brake without repeating it on resume', () => {
  const r = rig();
  r.feedback.reset({brake:true}); r.update({brake:true});
  assert.equal(r.calls.length, 0);
  r.update({brake:false}); r.update({brake:true});
  assert.deepEqual(r.calls, [['impact', 'LIGHT']]);
});

test('brake pulses once per press, with hysteresis despite a long held brake', () => {
  const r = rig();
  assert.equal(r.update({brake: .20}), false);
  assert.equal(r.update({brake: .21}), true);
  for (let i = 1; i <= 500; i++) { r.at(i * 10); r.update({brake: i % 2 ? 1 : .15}); }
  assert.deepEqual(r.calls, [['impact', 'LIGHT']]);
  r.update({brake: .10});
  assert.equal(r.update({brake: .21}), true);
  assert.equal(r.calls.length, 2);
});

test('only new physical hit IDs emit, with contact threshold and strength boundaries', () => {
  const r = rig();
  assert.equal(r.update({edgeHitId: 1, edgeImpact: .179}), false);
  assert.equal(r.update({edgeHitId: 1, edgeImpact: 1}), false);
  assert.equal(r.update({edgeHitId: 2, edgeImpact: .18}), true);
  r.at(120);
  assert.equal(r.update({edgeHitId: 3, edgeImpact: .499}), true);
  r.at(240);
  assert.equal(r.update({edgeHitId: 4, edgeImpact: .5}), true);
  r.at(10000);
  for (const edgeHitId of [4, 3, 0, 4]) r.update({edgeHitId, edgeImpact: 1});
  assert.deepEqual(r.calls, [['impact', 'LIGHT'], ['impact', 'LIGHT'], ['impact', 'MEDIUM']]);
});

test('simultaneous contact and brake produce one contact-strength pulse', () => {
  const r = rig();
  r.update({brake: 1, edgeHitId: 1, edgeImpact: .9});
  r.at(500);
  r.update({brake: 1, edgeHitId: 1, edgeImpact: 1});
  assert.deepEqual(r.calls, [['impact', 'MEDIUM']]);
});

test('global 120 ms cooldown consumes rejected pulses and never replays them later', () => {
  const r = rig();
  r.update({brake: 1});
  r.at(119.999);
  assert.equal(r.update({edgeHitId: 1, edgeImpact: 1}), false);
  r.at(120);
  assert.equal(r.update({edgeHitId: 1, edgeImpact: 1}), false);
  assert.equal(r.update({edgeHitId: 2, edgeImpact: .5}), true);
  assert.equal(r.calls.length, 2);
});

test('inactive frames consume held brake and contacts across pause and resume', () => {
  const r = rig();
  r.update({active: false, brake: 1, edgeHitId: 3, edgeImpact: 1});
  r.at(10000);
  assert.equal(r.update({brake: 1, edgeHitId: 3, edgeImpact: 1}), false);
  r.update({brake: 0, edgeHitId: 3});
  assert.equal(r.update({brake: 1, edgeHitId: 4, edgeImpact: .7}), true);
  assert.deepEqual(r.calls, [['impact', 'MEDIUM']]);
});

test('disabled updates consume events, and only a strict boolean enables feedback', () => {
  const r = rig();
  for (const value of [false, 'true', 'false', 1, null, undefined]) {
    r.feedback.setEnabled(value);
    r.update({brake: 0});
    r.update({brake: 1});
  }
  r.update({brake: 1, edgeHitId: 7, edgeImpact: 1});
  r.feedback.setEnabled(true);
  assert.equal(r.update({brake: 1, edgeHitId: 7, edgeImpact: 1}), false);
  r.update({brake: 0, edgeHitId: 7});
  assert.equal(r.update({brake: 1, edgeHitId: 8, edgeImpact: .4}), true);
  assert.deepEqual(r.calls, [['impact', 'LIGHT']]);
});

test('reset seeds current input and contacts without replaying them', () => {
  const r = rig();
  r.feedback.reset({brake: 1, edgeHitId: 8});
  assert.equal(r.feedback.finish(), false, 'reset is inactive until an update');
  r.feedback.reset({brake: 1, edgeHitId: 8});
  assert.equal(r.update({brake: 1, edgeHitId: 8, edgeImpact: 1}), false);
  r.update({brake: 0, edgeHitId: 8});
  assert.equal(r.update({brake: 1, edgeHitId: 9, edgeImpact: 1}), true);
});

test('rapid restarts preserve the global impact cooldown while resetting ID cursors', () => {
  const r = rig();
  r.update({edgeHitId: 1, edgeImpact: 1});
  for (let time = 1; time < 120; time++) {
    r.at(time); r.feedback.reset();
    assert.equal(r.update({edgeHitId: 1, edgeImpact: 1}), false);
  }
  r.at(120); r.feedback.reset();
  assert.equal(r.update({edgeHitId: 1, edgeImpact: 1}), true);
  assert.equal(r.calls.length, 2);
});

test('valid active finish succeeds once, can supersede impact, and closes further feedback', () => {
  const r = rig();
  r.update({brake: 1});
  assert.equal(r.feedback.finish(), true);
  assert.equal(r.feedback.finish(), false);
  r.at(1000);
  assert.equal(r.update({edgeHitId: 1, edgeImpact: 1}), false);
  assert.deepEqual(r.calls, [['impact', 'LIGHT'], ['success']]);
});

test('invalid, inactive, hidden and disabled finishes close without delayed success', () => {
  for (const condition of ['invalid', 'inactive', 'disabled', 'nonboolean']) {
    const r = rig();
    r.update({active: condition !== 'inactive'});
    if (condition === 'disabled') r.feedback.setEnabled(false);
    assert.equal(r.feedback.finish(condition === 'invalid' ? false : condition === 'nonboolean' ? 1 : true), false);
    r.feedback.setEnabled(true); r.update(); r.at(1000);
    assert.equal(r.feedback.finish(), false);
    assert.deepEqual(r.calls, []);
  }
});

test('success cooldown survives repeated resets and also delays subsequent impacts', () => {
  const r = rig();
  r.update(); assert.equal(r.feedback.finish(), true);
  r.feedback.reset(); r.at(119);
  assert.equal(r.update({brake: 1}), false);
  assert.equal(r.feedback.finish(), false);
  r.feedback.reset(); r.at(120);
  assert.equal(r.update({brake: 1}), true);
  assert.equal(r.feedback.finish(), false, 'an intervening impact cannot bypass the success guard');
  r.feedback.reset(); r.at(599.999); r.update();
  assert.equal(r.feedback.finish(), false);
  r.feedback.reset(); r.at(600); r.update();
  assert.equal(r.feedback.finish(), true);
  assert.deepEqual(r.calls, [['success'], ['impact', 'LIGHT'], ['success']]);
});

test('invalid samples cannot manufacture brake releases, contact IDs or valid activity', () => {
  const r = rig();
  r.update({brake: 1}); r.at(200);
  for (const brake of [NaN, Infinity, -1, 1.1, '0', null, undefined]) r.update({brake});
  assert.equal(r.update({brake: 1}), false);
  for (const edgeHitId of [-1, .5, Infinity, NaN, '1', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(r.update({edgeHitId, edgeImpact: 1}), false);
  }
  for (const [index, edgeImpact] of [NaN, Infinity, -1, 1.1, '1', null].entries()) {
    assert.equal(r.update({edgeHitId: index + 1, edgeImpact}), false);
  }
  r.feedback.update(null); r.feedback.update();
  assert.equal(r.update({active: 'true', brake: 1, edgeHitId: 7, edgeImpact: 1}), false);
  assert.equal(r.update({brake: 1, edgeHitId: 7, edgeImpact: 1}), false);
  assert.equal(r.calls.length, 1);
});

test('invalid clocks consume events without producing deferred pulses', () => {
  const r = rig();
  let id = 0;
  for (const time of [NaN, Infinity, -1, '100', null, undefined]) {
    r.at(time); assert.equal(r.update({edgeHitId: ++id, edgeImpact: 1}), false);
  }
  r.at(1000);
  assert.equal(r.update({edgeHitId: id, edgeImpact: 1}), false);
  assert.equal(r.update({edgeHitId: ++id, edgeImpact: 1}), true);
  assert.equal(r.calls.length, 1);
});

test('a regressing clock discards that event and recovers after the remaining cooldown', () => {
  const r = rig();
  r.at(1000); r.update({edgeHitId: 1, edgeImpact: 1});
  r.at(1060); r.update({edgeHitId: 2, edgeImpact: 1});
  r.at(0); assert.equal(r.update({edgeHitId: 3, edgeImpact: 1}), false);
  r.at(59); assert.equal(r.update({edgeHitId: 4, edgeImpact: 1}), false);
  r.at(60); assert.equal(r.update({edgeHitId: 5, edgeImpact: 1}), true);
  assert.equal(r.calls.length, 2);
});

test('clock correction preserves success cooldown across reset without permanent muting', () => {
  const r = rig();
  r.at(1000); r.update(); r.feedback.finish();
  r.feedback.reset(); r.at(0); r.update();
  assert.equal(r.feedback.finish(), false);
  r.feedback.reset(); r.at(599); r.update();
  assert.equal(r.feedback.finish(), false);
  r.feedback.reset(); r.at(600); r.update();
  assert.equal(r.feedback.finish(), true);
  assert.equal(r.calls.length, 2);
});

test('missing bridges and throwing clock or bridge implementations never interrupt callers', () => {
  for (const bridge of [null, {}, {impact() { throw Error('native unavailable'); }, success() { throw Error('native unavailable'); }},
    {get impact() { throw Error('bridge getter'); }, get success() { throw Error('bridge getter'); }}]) {
    const feedback = createHapticFeedback({bridge, now: () => 0});
    assert.doesNotThrow(() => { feedback.update({active: true, brake: 1}); feedback.finish(); });
  }
  const feedback = createHapticFeedback({bridge: {impact() { assert.fail('invalid clock must suppress'); }}, now() { throw Error('clock'); }});
  assert.equal(feedback.update({active: true, brake: 1}), false);
  assert.equal(feedback.finish(), false);
});

test('rejected promises and throwing thenables are contained without awaiting simulation', async () => {
  for (const result of [() => Promise.reject(Error('native rejected')), () => ({get then() { throw Error('bad thenable'); }})]) {
    const feedback = createHapticFeedback({now: () => 0, bridge: {impact: result, success: result}});
    assert.equal(feedback.update({active: true, brake: 1}), true);
    assert.equal(feedback.finish(), true);
    await new Promise(resolve => setImmediate(resolve));
  }
});

test('an unresolved native promise does not block later ticks or queue held feedback', () => {
  const pending = new Promise(() => {});
  let calls = 0, time = 0;
  const feedback = createHapticFeedback({now: () => time, bridge: {impact() { calls++; return pending; }}});
  assert.equal(feedback.update({active: true, brake: 1}), true);
  time = 500;
  assert.equal(feedback.update({active: true, brake: 1}), false);
  feedback.update({active: true, brake: 0});
  assert.equal(feedback.update({active: true, brake: 1}), true);
  assert.equal(calls, 2);
});
