import { Circuit } from '../../src/circuit.js';
import { DriveModel, LapTracker } from '../../src/physics.js';
import { RaceGuide, RivalDriver } from '../../src/race-driver.js';
import { FIXED_STEP, FixedStepClock } from '../../src/timing.js';
import { createTimeAttackSettings, timeAttackContext } from '../../src/time-attack.js';
import { TimeAttackSplits } from '../../src/time-attack-splits.js';
import { TimeAttackAttempt } from '../../src/time-attack-attempt.js';
import { TIME_ATTACK_REPLAY_MAX_TICKS } from '../../src/time-attack-replay.js';

/** Synthetic diagnostic only. This is not a human result or a submission source.
 * assisted=false deliberately exercises capture; production autopilot passes true. */
export function runTimeAttackCapture(eventId, { frameRate = 60, pauseFrames = 0, assisted = false } = {}) {
  if (![30, 60, 120, 144].includes(frameRate) || !Number.isSafeInteger(pauseFrames) || pauseFrames < 0 || pauseFrames > 600) {
    throw new Error('Unsupported fixture schedule.');
  }
  const settings = createTimeAttackSettings(eventId), circuit = new Circuit(settings.track);
  const context = timeAttackContext(eventId, settings, circuit), car = { id: 'synthetic-fixture', drive: new DriveModel(circuit, settings.vehicle) };
  const driver = new RivalDriver(() => .5, 0, 'expert', new RaceGuide(circuit));
  const tracker = new LapTracker(), splits = new TimeAttackSplits({ contextKey: context.key });
  const attempt = new TimeAttackAttempt({ eventId, context, assisted }), clock = new FixedStepClock();
  let time = null, tick = 0, paused = 0, frame = 0;
  while (tick < TIME_ATTACK_REPLAY_MAX_TICKS && time === null) {
    frame++;
    if (tick >= 120 && paused < pauseFrames) { paused++; continue; }
    const steps = clock.advance(1 / frameRate);
    for (let i = 0; i < steps && tick < TIME_ATTACK_REPLAY_MAX_TICKS; i++) {
      const raw = driver.decide(FIXED_STEP, car, [car], circuit, 'ghost', settings.surface, settings.weather, settings.pace);
      const input = attempt.input(raw);
      car.drive.step(FIXED_STEP, input.steer, settings.surface, settings.weather, settings.pace, input.brake, input.throttle);
      time = tracker.step(FIXED_STEP, car.drive.road.progress);
      attempt.observe({ elapsed: tracker.elapsed, respawned: car.drive.respawned, recoveries: car.drive.recoveries });
      splits.step(tracker.elapsed, car.drive.road.progress, { completedTime: time, respawned: car.drive.respawned });
      tick++;
      if (time !== null) {
        attempt.finish({ time, valid: splits.valid && splits.finished, lapCount: tracker.lapTimes.length, splits: splits.snapshot() });
        break;
      }
    }
  }
  if (time === null) throw new Error('Synthetic pilot did not finish.');
  return { source: 'synthetic-fixture-not-for-ranking', eventId, frameRate, frame, pausedFrames: paused,
    time, splits: splits.snapshot(), status: attempt.status(), serialized: attempt.serialize() };
}
