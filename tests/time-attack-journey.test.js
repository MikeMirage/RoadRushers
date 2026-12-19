import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveTimeAttackJourney, journeyTransition } from '../src/time-attack-journey.js';
import {
  TIME_ATTACK_EVENTS, TIME_ATTACK_KEY, TimeAttackProgress, createTimeAttackSettings,
  timeAttackContext, medalForTimeAttack,
} from '../src/time-attack.js';

const events = TIME_ATTACK_EVENTS;
const derive = records => deriveTimeAttackJourney({ events, records });
const recordAt = (event, level = 0) => ({ bestTime: level ? event.medals[['bronze', 'silver', 'gold'][level - 1]] : event.medals.bronze + 20 });
const allAt = level => Object.fromEntries(events.map(event => [event.id, recordAt(event, level)]));
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const memory = () => {
  const values = new Map(); let writes = 0;
  return { values, get writes() { return writes; }, getItem: key => values.get(key) ?? null,
    setItem(key, value) { writes++; values.set(key, value); } };
};
const contextFor = event => {
  const settings = createTimeAttackSettings(event.id);
  return timeAttackContext(event.id, settings, { config: settings.track, length: 500, closed: true });
};
const readProgress = progress => Object.fromEntries(events.map(event => [event.id, progress.get(event.id, contextFor(event))]));

test('a new player sees one finish objective, the two chapters and no medal requirement', () => {
  const journey = derive({});
  assert.equal(journey.phase, 'learn'); assert.deepEqual(journey.rank, { id: 'debutant', name: 'Debutante' });
  assert.deepEqual(journey.objective, { eventId: events[0].id, kind: 'finish', targetMedal: 0, targetTime: null, remainingSeconds: null });
  assert.equal(journey.recommendedEventId, events[0].id);
  assert.equal(journey.completedCount, 0); assert.equal(journey.medalPoints, 0);
  assert.equal(journey.maxMedalPoints, 18); assert.equal(journey.goldCount, 0);
  assert.deepEqual(journey.chapters.map(({ id, name, eventIds, completedCount, total }) => ({ id, name, eventIds, completedCount, total })), [
    { id: 'school', name: 'Escuela', eventIds: events.slice(0, 3).map(event => event.id), completedCount: 0, total: 3 },
    { id: 'coast', name: 'Costa', eventIds: events.slice(3).map(event => event.id), completedCount: 0, total: 3 },
  ]);
  assert.equal(journey.nextMilestone.id, 'school'); assert.equal(journey.nextMilestone.progress, 0);
  assert.ok(journey.milestones.every(item => !item.earned));
  assert.equal(journey.courses.filter(course => course.recommended).length, 1);
});

test('six slow valid laps complete Escuela and Costa before asking for any bronze', () => {
  const records = {}; let before = derive(records);
  for (let index = 0; index < events.length; index++) {
    records[events[index].id] = recordAt(events[index]);
    const after = derive(records), transition = journeyTransition(before, after);
    assert.equal(after.completedCount, index + 1); assert.equal(after.medalPoints, 0);
    assert.equal(transition.objectiveCompleted, true); assert.equal(transition.completedDelta, 1);
    assert.equal(transition.medalDelta, 0);
    if (index < 5) assert.equal(after.recommendedEventId, events[index + 1].id);
    if (index < 2) assert.equal(after.phase, 'learn');
    if (index === 2) {
      assert.equal(after.phase, 'tour'); assert.equal(after.rank.name, 'Escuela');
      assert.deepEqual(transition.newMilestones.map(item => item.id), ['school']);
    }
    if (index === 5) {
      assert.equal(after.phase, 'medals'); assert.equal(after.rank.name, 'Explorador');
      assert.deepEqual(transition.newMilestones.map(item => item.id), ['explorer']);
      assert.equal(after.objective.kind, 'medal'); assert.equal(after.objective.targetMedal, 1);
      assert.equal(after.objective.eventId, events[0].id);
      assert.equal(after.objective.targetTime, events[0].medals.bronze);
      assert.equal(after.objective.remainingSeconds, 20);
    }
    before = after;
  }
});

test('free selection counts existing progress but cannot skip the first unfinished school objective', () => {
  const records = Object.fromEntries(events.slice(3).map(event => [event.id, recordAt(event, 3)]));
  const journey = derive(records);
  assert.equal(journey.completedCount, 3); assert.equal(journey.medalPoints, 9); assert.equal(journey.goldCount, 3);
  assert.equal(journey.phase, 'learn'); assert.equal(journey.rank.id, 'debutant');
  assert.equal(journey.recommendedEventId, events[0].id);
  assert.equal(journey.chapters[1].completedCount, 3);
  assert.ok(journey.milestones.every(item => !item.earned));
  assert.deepEqual(journey.milestones.map(item => item.progress), [0, 3, 3, 3, 3]);
});

test('medal objectives fill all bronze gaps before silver, then all silver gaps before gold', () => {
  const records = allAt(3);
  records[events[1].id] = recordAt(events[1], 0);
  records[events[2].id] = recordAt(events[2], 1);
  records[events[4].id] = recordAt(events[4], 0);
  let journey = derive(records);
  assert.equal(journey.rank.id, 'explorer');
  assert.equal(journey.objective.eventId, events[1].id); assert.equal(journey.objective.targetMedal, 1);
  records[events[1].id] = recordAt(events[1], 2);
  journey = derive(records);
  assert.equal(journey.objective.eventId, events[4].id); assert.equal(journey.objective.targetMedal, 1);
  records[events[4].id] = recordAt(events[4], 3);
  journey = derive(records);
  assert.equal(journey.rank.id, 'bronze'); assert.equal(journey.objective.eventId, events[2].id);
  assert.equal(journey.objective.targetMedal, 2); assert.equal(journey.objective.targetTime, events[2].medals.silver);
  records[events[2].id] = recordAt(events[2], 3);
  journey = derive(records);
  assert.equal(journey.rank.id, 'silver'); assert.equal(journey.objective.eventId, events[1].id);
  assert.equal(journey.objective.targetMedal, 3); assert.equal(journey.objective.targetTime, events[1].medals.gold);
});

test('medal counts and remaining time agree with official displayed hundredths, not forged record medals', () => {
  for (const event of events) for (const name of ['bronze', 'silver', 'gold']) {
    for (const offset of [0, .009, .011]) {
      const time = event.medals[name] + offset;
      const course = derive({ [event.id]: { bestTime: time, medal: 999, completions: -100 } }).courses.find(item => item.eventId === event.id);
      assert.equal(course.medal, medalForTimeAttack(time, event));
      assert.equal(course.completed, true);
    }
  }
  const records = allAt(3); records[events[0].id] = { bestTime: events[0].medals.bronze + .011 };
  const journey = derive(records);
  assert.equal(journey.objective.targetMedal, 1); assert.equal(journey.objective.remainingSeconds, .01);
  assert.equal(journey.medalPoints, 15); assert.equal(journey.goldCount, 5);
});

test('invalid, unfinished or slower attempts cannot advance a snapshot that has not changed', () => {
  const before = derive({ [events[0].id]: recordAt(events[0]) });
  for (const after of [before, structuredClone(before)]) {
    assert.deepEqual(journeyTransition(before, after), {
      newMilestones: [], objectiveCompleted: false, nextObjective: null, completedDelta: 0, medalDelta: 0,
    });
  }
});

test('an off-route improvement records its progress without claiming the recommended objective', () => {
  const before = derive({}), after = derive({ [events[4].id]: recordAt(events[4], 3) });
  const transition = journeyTransition(before, after);
  assert.equal(transition.objectiveCompleted, false); assert.equal(transition.nextObjective, null);
  assert.equal(transition.completedDelta, 1); assert.equal(transition.medalDelta, 3);
  assert.deepEqual(transition.newMilestones, []); assert.equal(after.recommendedEventId, events[0].id);
});

test('the last school finish celebrates only the newly earned milestone and continues on Costa', () => {
  const records = Object.fromEntries(events.slice(0, 2).map(event => [event.id, recordAt(event, 3)]));
  const before = derive(records); records[events[2].id] = recordAt(events[2], 3);
  const after = derive(records), transition = journeyTransition(before, after);
  assert.deepEqual(transition.newMilestones.map(item => item.id), ['school']);
  assert.equal(transition.newMilestones[0].progress, 3); assert.equal(transition.newMilestones[0].total, 3);
  assert.equal(transition.nextObjective.kind, 'finish'); assert.equal(transition.nextObjective.eventId, events[3].id);
  assert.deepEqual(journeyTransition(after, derive(records)).newMilestones, []);
});

test('a final gold can earn several real ranks at once and offers only an optional personal best afterward', () => {
  const records = allAt(3); delete records[events[5].id];
  const before = derive(records); records[events[5].id] = recordAt(events[5], 3);
  const after = derive(records), transition = journeyTransition(before, after);
  assert.deepEqual(transition.newMilestones.map(item => item.id), ['explorer', 'bronze', 'silver', 'gold']);
  assert.equal(after.rank.id, 'gold'); assert.equal(after.phase, 'complete'); assert.equal(after.nextMilestone, null);
  assert.equal(after.completedCount, 6); assert.equal(after.medalPoints, 18); assert.equal(after.goldCount, 6);
  assert.deepEqual(transition.nextObjective, {
    eventId: events[0].id, kind: 'personal-best', targetMedal: 0, targetTime: records[events[0].id].bestTime, remainingSeconds: null,
  });
  assert.equal(after.courses.length, 6); assert.equal(after.milestones.length, 5);
});

test('after all gold, only a strictly improved best completes the optional objective and awards nothing new', () => {
  const records = allAt(3), before = derive(records);
  assert.equal(journeyTransition(before, derive(records)).objectiveCompleted, false);
  records[events[0].id].bestTime -= .001;
  const after = derive(records), transition = journeyTransition(before, after);
  assert.equal(transition.objectiveCompleted, true); assert.equal(transition.nextObjective.targetTime, records[events[0].id].bestTime);
  assert.deepEqual(transition.newMilestones, []); assert.equal(transition.completedDelta, 0); assert.equal(transition.medalDelta, 0);
});

test('record hygiene rejects invalid times and inherited or unknown entries without trusting counters', () => {
  const badRecords = [null, undefined, [], {}, '23', 23, Object.create({ bestTime: 23 }), { medal: 3, completions: 999 },
    ...[null, undefined, NaN, Infinity, -Infinity, 0, -1, 3600.01, '23', true, []].map(bestTime => ({ bestTime, medal: 3, completions: 999 }))];
  for (const record of badRecords) {
    const journey = derive({ [events[0].id]: record, unknown: { bestTime: 23, medal: 3 } });
    assert.equal(journey.completedCount, 0); assert.equal(journey.medalPoints, 0); assert.equal(journey.goldCount, 0);
  }
  assert.equal(derive(Object.create({ [events[0].id]: recordAt(events[0], 3) })).completedCount, 0);
  assert.equal(derive([{ bestTime: 23 }]).completedCount, 0);
  const journey = derive({ [events[0].id]: { bestTime: events[0].medals.gold, medal: 0, completions: 0 } });
  assert.equal(journey.completedCount, 1); assert.equal(journey.medalPoints, 3);
  assert.equal(derive({ [events[0].id]: { bestTime: 3600 } }).completedCount, 1);
});

test('derivation and transitions detach output from immutable caller data', () => {
  const inputEvents = freeze(structuredClone(events)), inputRecords = freeze(allAt(0));
  const before = deriveTimeAttackJourney({ events: inputEvents, records: inputRecords });
  const after = freeze(deriveTimeAttackJourney({ events: inputEvents, records: freeze(allAt(3)) }));
  const transition = journeyTransition(before, after);
  transition.newMilestones[0].name = 'changed'; transition.nextObjective.targetTime = 1;
  before.courses[0].bestTime = 1; before.chapters[0].eventIds[0] = 'changed'; before.objective.targetTime = 1;
  assert.equal(after.milestones.find(item => item.id === 'bronze').name, 'Bronce');
  assert.equal(after.objective.targetTime, events[0].medals.gold);
  assert.equal(inputRecords[events[0].id].bestTime, events[0].medals.bronze + 20);
  assert.equal(inputEvents[0].id, events[0].id);
  assert.equal(deriveTimeAttackJourney({ events: inputEvents, records: inputRecords }).objective.targetTime, events[0].medals.bronze);
});

test('real official saved records are recognized after reload without another key or an economy write', () => {
  const storage = memory(), ghostKey = `roadrushers.ghost.v1.${contextFor(events[0]).key}`;
  for (const [key, value] of [['prl.league.v2', '{"credits":777}'], ['roadrushers.career.v1', '{"results":{}}'],
    [ghostKey, '{"preserve":true}']]) storage.setItem(key, value);
  const progress = new TimeAttackProgress(storage);
  for (const event of events.slice(0, 3)) progress.record(event.id, contextFor(event), {
    time: event.medals.bronze + 20, complete: true, lapCount: 1, recoveries: 0,
  });
  const saved = [...storage.values], writes = storage.writes;
  const beforeReload = derive(readProgress(progress));
  const afterReload = derive(readProgress(new TimeAttackProgress(storage)));
  assert.deepEqual(afterReload, beforeReload); assert.equal(afterReload.rank.id, 'school');
  assert.equal(afterReload.recommendedEventId, events[3].id); assert.equal(afterReload.medalPoints, 0);
  assert.equal(storage.writes, writes); assert.deepEqual([...storage.values], saved);
  assert.deepEqual([...storage.values.keys()].sort(), ['prl.league.v2', 'roadrushers.career.v1', ghostKey, TIME_ATTACK_KEY].sort());
  assert.deepEqual(journeyTransition(null, afterReload), {
    newMilestones: [], objectiveCompleted: false, nextObjective: null, completedDelta: 0, medalDelta: 0,
  });
});

test('records of a different rules signature remain excluded by the official progress boundary', () => {
  const storage = memory(), progress = new TimeAttackProgress(storage), event = events[0], context = contextFor(event);
  progress.record(event.id, context, { time: event.medals.gold, complete: true, lapCount: 1, recoveries: 0 });
  const saved = JSON.parse(storage.getItem(TIME_ATTACK_KEY));
  saved.entries[context.key].signature = 'older-rules'; storage.setItem(TIME_ATTACK_KEY, JSON.stringify(saved));
  const raw = storage.getItem(TIME_ATTACK_KEY), writes = storage.writes;
  const journey = derive(readProgress(new TimeAttackProgress(storage)));
  assert.equal(journey.completedCount, 0); assert.equal(journey.medalPoints, 0);
  assert.equal(storage.getItem(TIME_ATTACK_KEY), raw); assert.equal(storage.writes, writes);
});

test('an empty catalogue awards no rank or milestones and invalid catalogue definitions fail explicitly', () => {
  const empty = deriveTimeAttackJourney({ events: [], records: allAt(3) });
  assert.equal(empty.phase, 'learn'); assert.equal(empty.rank.id, 'debutant'); assert.equal(empty.objective, null);
  assert.equal(empty.recommendedEventId, null); assert.equal(empty.nextMilestone, null); assert.equal(empty.maxMedalPoints, 0);
  assert.ok(empty.milestones.every(item => !item.earned));
  for (const invalid of [null, {}, [events[0], events[0]], [{ id: 'broken', medals: { gold: 5, silver: 4, bronze: 3 } }]]) {
    assert.throws(() => deriveTimeAttackJourney({ events: invalid }), TypeError);
  }
});

test('loss of records cannot be reported as an accomplishment', () => {
  const transition = journeyTransition(derive(allAt(3)), derive({}));
  assert.equal(transition.objectiveCompleted, false); assert.equal(transition.nextObjective, null);
  assert.deepEqual(transition.newMilestones, []); assert.equal(transition.completedDelta, -6); assert.equal(transition.medalDelta, -18);
});
