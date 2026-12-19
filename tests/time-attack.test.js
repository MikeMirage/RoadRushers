import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TIME_ATTACK_EVENTS, TIME_ATTACK_KEY, TIME_ATTACK_MAX_RECORDS, TIME_ATTACK_MAX_STORAGE_CHARS,
  createTimeAttackSettings, timeAttackContext, TimeAttackProgress, medalForTimeAttack, nextTimeAttackMedal,
} from '../src/time-attack.js';
import { TIME_ATTACK_GATES } from '../src/time-attack-splits.js';
import { resultContext } from '../src/results.js';

const event = TIME_ATTACK_EVENTS.find(item => item.id === 'ta-puerto-v1');
const memory = () => {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
};
const setup = (id = event.id, options) => {
  const settings = createTimeAttackSettings(id, options), circuit = { config: settings.track, length: 500, closed: true };
  return { settings, circuit, context: timeAttackContext(id, settings, circuit) };
};
const complete = (progress, context, time, extra = {}) => progress.record(event.id, context, { time, complete: true, lapCount: 1, recoveries: 0, ...extra });
const reference = (context, duration) => ({ version: 1, contextKey: context.key, gates: [...TIME_ATTACK_GATES],
  times: Array.from({ length: 8 }, (_, index) => duration * (index + 1) / 8), duration });

test('six candidate events begin with training and are freely available with one factory loaner and provisional targets', () => {
  assert.equal(TIME_ATTACK_EVENTS.length, 6);
  assert.equal(new Set(TIME_ATTACK_EVENTS.map(item => item.trackId)).size, 6);
  assert.equal(TIME_ATTACK_EVENTS[0].id, 'ta-oval-v1');
  for (const item of TIME_ATTACK_EVENTS) {
    const settings = createTimeAttackSettings(item.id);
    assert.equal(settings.vehicle.id, 'coda'); assert.equal(settings.vehicle.economyLevel, undefined);
    assert.equal(settings.mode, 'practice'); assert.equal(settings.weather, 'clear'); assert.equal(settings.pace, 'normal');
    assert.equal(settings.surface, 'track'); assert.equal(settings.raceRules.laps, 1);
    assert.equal(item.medalsStatus, 'provisional');
    assert.ok(item.medals.gold < item.medals.silver && item.medals.silver < item.medals.bronze);
  }
  assert.throws(() => createTimeAttackSettings('unknown'));
});

test('modifying one session or garage profile cannot contaminate future factory settings', () => {
  const first = createTimeAttackSettings(event.id), baseline = createTimeAttackSettings(event.id);
  first.vehicle.speed = 99; first.vehicle.handling.engineForce = 1e9; first.track.points[0][0] = 12345;
  assert.deepEqual(createTimeAttackSettings(event.id), baseline);
  assert.notEqual(first.vehicle, baseline.vehicle); assert.notEqual(first.vehicle.handling, baseline.vehicle.handling);
});

test('the official context excludes rolling training records and different events', () => {
  const { settings, circuit, context } = setup();
  assert.notEqual(context.key, resultContext(settings, circuit).key);
  assert.equal(context.timeAttack.start, 'standing'); assert.equal(context.timeAttack.laps, 1);
  for (const item of TIME_ATTACK_EVENTS.filter(item=>item.id!==event.id)) assert.notEqual(setup(item.id).context.key, context.key);
  const visual = setup(event.id, { camera: 'chase' });
  visual.settings.vehicle.color = '#ff00ff'; visual.settings.track.sky = '#ffffff';
  assert.equal(timeAttackContext(event.id, visual.settings, visual.circuit).key, context.key);
});

test('upgrades, surfaces, weather, pace, mode and geometry edits cannot register an official context', () => {
  const edits = [s => s.vehicle.speed *= 1.1, s => s.vehicle.handling.engineForce *= 1.1,
    s => s.vehicle.economyLevel = 2, s => s.surface = 'ice', s => s.weather = 'rain', s => s.pace = 'fast',
    s => s.mode = 'race', s => s.track.width += 2, s => s.track.points[0][0] += 1,
    s => s.track.zones[0].surface = 'dirt'];
  for (const edit of edits) {
    const { settings, circuit } = setup(); edit(settings);
    assert.throws(() => timeAttackContext(event.id, settings, circuit));
  }
  const { settings, circuit } = setup();
  assert.throws(() => timeAttackContext(event.id, settings, { ...circuit, config: { ...settings.track, width: 99 } }));
  assert.throws(() => timeAttackContext(event.id, settings, { ...circuit, closed: false }));
  assert.throws(() => timeAttackContext(event.id, settings, { ...circuit, length: NaN }));
});

test('a mutated vehicle or incompatible physics signature is rejected when recording', () => {
  const { context } = setup(), progress = new TimeAttackProgress(memory());
  context.vehicle.speed *= 1.1;
  assert.throws(() => complete(progress, context, 40));
  const other = setup().context; other.category.physics = 'other-physics';
  assert.throws(() => complete(progress, other, 40));
});

test('medal boundaries match displayed hundredths and retain a clear next target', () => {
  for (const [name, medal] of [['gold', 3], ['silver', 2], ['bronze', 1]]) {
    assert.equal(medalForTimeAttack(event.medals[name], event), medal);
    assert.equal(medalForTimeAttack(event.medals[name] + .009, event), medal);
    assert.equal(medalForTimeAttack(event.medals[name] + .011, event), medal - 1);
  }
  for (const invalid of [null, 0, -1, NaN, Infinity, '31', 3601]) assert.equal(medalForTimeAttack(invalid, event), 0);
  assert.deepEqual(nextTimeAttackMedal(null, event), { medal: 1, name: 'Bronce', target: 62, remaining: null });
  assert.deepEqual(nextTimeAttackMedal(40, event), { medal: 3, name: 'Oro', target: 31, remaining: 9 });
  assert.equal(nextTimeAttackMedal(30, event), null);
});

test('retries preserve the best result and medal through reload without touching the existing economy', () => {
  const storage = memory(), progress = new TimeAttackProgress(storage), { context } = setup();
  storage.setItem('roadrushers.league.v2', '{"credits":777}');
  let receipt = complete(progress, context, 60);
  assert.equal(receipt.medal, 1); assert.equal(receipt.newRecord, true); assert.equal(receipt.saved, true);
  receipt = complete(progress, context, 40);
  assert.equal(receipt.bestMedal, 2); assert.equal(receipt.improvedMedal, true); assert.equal(receipt.previousBest, 60);
  receipt = complete(progress, context, 70);
  assert.equal(receipt.medal, 0); assert.equal(receipt.bestMedal, 2); assert.equal(receipt.newRecord, false);
  assert.equal(receipt.bestTime, 40); assert.equal(receipt.improvedMedal, false);
  const restored = new TimeAttackProgress(storage).get(event.id, context);
  assert.equal(restored.bestTime, 40); assert.equal(restored.medal, 2); assert.equal(restored.completions, 3);
  assert.equal(storage.getItem('roadrushers.league.v2'), '{"credits":777}');
  assert.deepEqual([...storage.values.keys()].sort(), ['roadrushers.league.v2', TIME_ATTACK_KEY].sort());
});

test('partial, multiple, recovered, implausible and invalid laps cannot overwrite progress', () => {
  const progress = new TimeAttackProgress(memory()), { context } = setup(); complete(progress, context, 40);
  for (const patch of [{ complete: false }, { lapCount: 0 }, { lapCount: 2 }, { recoveries: 1 }, { recoveries: -1 },
    { time: 1 }, { time: 0 }, { time: 3601 }, { time: NaN }, { time: Infinity }, { time: '30' }]) {
    assert.throws(() => complete(progress, context, 30, patch));
  }
  assert.equal(progress.get(event.id, context).bestTime, 40); assert.equal(progress.get(event.id, context).completions, 1);
});

test('checkpoint reference follows the whole winning attempt and never combines personal best sectors', () => {
  const storage = memory(), progress = new TimeAttackProgress(storage), { context } = setup();
  const initial = reference(context, 40); complete(progress, context, 40, { splits: initial });
  initial.times[0] = 0; // Do not keep caller-owned mutable arrays.
  assert.equal(progress.get(event.id, context).splits.times[0], 5);
  const slower = reference(context, 50); slower.times[0] = 1;
  complete(progress, context, 50, { splits: slower });
  assert.deepEqual(progress.get(event.id, context).splits, reference(context, 40));
  complete(progress, context, 30, { splits: reference(context, 30) });
  assert.deepEqual(new TimeAttackProgress(storage).get(event.id, context).splits, reference(context, 30));
  const exposed = progress.get(event.id, context).splits; exposed.times[0] = 0;
  assert.equal(progress.get(event.id, context).splits.times[0], 3.75);
});

test('a faster attempt without matching reference clears the old reference instead of mislabelling it', () => {
  const progress = new TimeAttackProgress(memory()), { context } = setup();
  complete(progress, context, 40, { splits: reference(context, 40) });
  complete(progress, context, 35, { splits: reference(context, 36) });
  assert.equal(progress.get(event.id, context).splits, null);
  complete(progress, context, 30, { splits: { ...reference(context, 30), contextKey: 'another-class' } });
  assert.equal(progress.get(event.id, context).splits, null);
});

test('unavailable and full storage preserve progress for the current session', () => {
  const { context } = setup();
  for (const storage of [null, { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } },
    { getItem() { return null; }, setItem() { throw Error('quota'); } }]) {
    const progress = new TimeAttackProgress(storage), receipt = complete(progress, context, 40);
    assert.equal(receipt.saved, false); assert.equal(progress.get(event.id, context).bestTime, 40);
  }
});

test('corrupt saves do not prevent driving, and a successful later write restores persistence', () => {
  const storage = memory(), { context } = setup(); storage.setItem(TIME_ATTACK_KEY, '{broken');
  const progress = new TimeAttackProgress(storage);
  assert.equal(progress.get(event.id, context).bestTime, null);
  assert.equal(complete(progress, context, 40).saved, true);
  assert.equal(new TimeAttackProgress(storage).get(event.id, context).bestTime, 40);
});

test('newer schemas and oversized saves are left intact while current-session play stays available', () => {
  const { context } = setup();
  for (const raw of ['{"version":2,"entries":{"future":true}}', 'x'.repeat(TIME_ATTACK_MAX_STORAGE_CHARS + 1)]) {
    const storage = memory(); storage.setItem(TIME_ATTACK_KEY, raw); const progress = new TimeAttackProgress(storage);
    assert.equal(complete(progress, context, 40).saved, false);
    assert.equal(progress.get(event.id, context).bestTime, 40); assert.equal(storage.getItem(TIME_ATTACK_KEY), raw);
  }
});

test('invalid saved times, forged medals and a different rules signature cannot grant progress', () => {
  const storage = memory(), { context } = setup(), progress = new TimeAttackProgress(storage); complete(progress, context, 40);
  const clean = JSON.parse(storage.getItem(TIME_ATTACK_KEY));
  for (const patch of [{ bestTime: 1 }, { bestTime: -1 }, { signature: 'another-ruleset' }, { eventId: 'unknown' }]) {
    const data = structuredClone(clean); Object.assign(data.entries[context.key], patch, { medal: 3 });
    storage.setItem(TIME_ATTACK_KEY, JSON.stringify(data));
    const restored = new TimeAttackProgress(storage).get(event.id, context);
    assert.equal(restored.bestTime, null); assert.equal(restored.medal, 0);
  }
});

test('old versions stay isolated and stored records have a bounded most-recent history', () => {
  const storage = memory(), { context } = setup(); complete(new TimeAttackProgress(storage), context, 40);
  const record = JSON.parse(storage.getItem(TIME_ATTACK_KEY)).entries[context.key], entries = {};
  for (let i = 0; i < 80; i++) entries[`ta-old-${i}`] = { ...record, signature: `old-${i}`, lastCompletedAt: i };
  storage.setItem(TIME_ATTACK_KEY, JSON.stringify({ version: 1, entries }));
  const progress = new TimeAttackProgress(storage); assert.equal(progress.entries.size, TIME_ATTACK_MAX_RECORDS);
  assert.equal(progress.entries.has('ta-old-0'), false); assert.equal(progress.entries.has('ta-old-79'), true);
  assert.equal(progress.get(event.id, context).bestTime, null); complete(progress, context, 35);
  assert.equal(progress.entries.has('ta-old-16'), false); assert.equal(progress.entries.has('ta-old-79'), true);
  assert.equal(progress.entries.size, TIME_ATTACK_MAX_RECORDS);
  assert.ok(storage.getItem(TIME_ATTACK_KEY).length <= TIME_ATTACK_MAX_STORAGE_CHARS);
});
