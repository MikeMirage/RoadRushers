import test from 'node:test';
import assert from 'node:assert/strict';
import { bronzeGuide } from '../src/bronze-guide.js';
import { Circuit } from '../src/circuit.js';
import { sampleGhost, validGhost } from '../src/ghost.js';
import { validSplitReference } from '../src/time-attack-splits.js';
import { createTimeAttackSettings, TIME_ATTACK_EVENTS, timeAttackContext } from '../src/time-attack.js';

function route(event) {
  const settings = createTimeAttackSettings(event.id);
  const circuit = new Circuit(settings.track);
  return { circuit, key: timeAttackContext(event.id, settings, circuit).key };
}

for (const event of TIME_ATTACK_EVENTS) {
  test(`${event.name}: the bronze guide stays on the road and reaches each gate at its advertised split`, () => {
    const { circuit, key } = route(event);
    const { ghost, splits } = bronzeGuide(event, circuit, key);
    assert.ok(validGhost(ghost));
    assert.ok(validSplitReference(splits, key));
    assert.equal(ghost.duration, event.medals.bronze);
    assert.equal(splits.duration, ghost.duration);
    const start = sampleGhost(ghost, 0), grid = circuit.at(0);
    assert.equal(start.speed, 0);
    assert.ok(Math.hypot(start.x - grid.x, start.z - grid.z) < .01);
    assert.ok(sampleGhost(ghost, .1).speed > 0);
    let previous = start;
    for (let i = 1; i <= ghost.duration * 10; i++) {
      const pose = sampleGhost(ghost, i / 10), road = circuit.nearest(pose.x, pose.z);
      assert.ok(Math.abs(road.offset) + 1 < circuit.widthAt(road.progress) / 2, 'body clears the curb');
      assert.ok(Math.hypot(pose.x - previous.x, pose.z - previous.z) < 2.5, 'no jump in playback');
      previous = pose;
    }
    for (const [i, time] of splits.times.entries()) {
      const pose = sampleGhost(ghost, time);
      const delta = Math.abs(circuit.nearest(pose.x, pose.z).progress - splits.gates[i]);
      assert.ok(Math.min(delta, 1 - delta) * circuit.length < .1, 'gate within 10 cm');
    }
  });
}

test('wrong track, event revision or rules cannot reuse a guide', () => {
  const [event, other] = TIME_ATTACK_EVENTS;
  const { circuit, key } = route(event);
  assert.equal(bronzeGuide(other, circuit, key), null);
  assert.equal(bronzeGuide(event, route(other).circuit, key), null);
  assert.equal(bronzeGuide({ ...event, revision: event.revision + 1 }, circuit, key), null);
  assert.equal(bronzeGuide(event, circuit, key + '-changed'), null);
  assert.equal(bronzeGuide(null, null, null), null);
});
