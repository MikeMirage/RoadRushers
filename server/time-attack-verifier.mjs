import { Circuit } from '../src/circuit.js';
import { DriveModel, LapTracker } from '../src/physics.js';
import { FIXED_STEP } from '../src/timing.js';
import { GhostRecorder, validGhost } from '../src/ghost.js';
import { TimeAttackSplits } from '../src/time-attack-splits.js';
import { createTimeAttackSettings, timeAttackContext, medalForTimeAttack } from '../src/time-attack.js';
import { parseTimeAttackReplay, replayInputs, ReplayValidationError, TIME_ATTACK_REPLAY_HZ } from '../src/time-attack-replay.js';

const fail = (code, message) => { throw new ReplayValidationError(code, message); };
const finitePose = drive => ['x', 'y', 'z', 'heading', 'vx', 'vy', 'vz', 'speed', 'steer', 'brake', 'distance']
  .every(key => Number.isFinite(drive[key])) && Number.isFinite(drive.road?.progress);

/** Offline authoritative simulation prototype. No network endpoint, identity, storage or rewards.
 * All physical state and the result are computed here, never read from client claims. */
export function verifyTimeAttackReplay(serialized) {
  if (FIXED_STEP !== 1 / TIME_ATTACK_REPLAY_HZ) fail('version', 'Verifier physics tick does not match the replay protocol.');
  const replay = parseTimeAttackReplay(serialized);
  const settings = createTimeAttackSettings(replay.eventId), circuit = new Circuit(settings.track);
  const context = timeAttackContext(replay.eventId, settings, circuit);
  if (replay.contextKey !== context.key || replay.rulesSignature !== context.timeAttack.signature) {
    fail('rules', 'Replay does not match this verifier\'s official geometry, factory vehicle and rules.');
  }
  const drive = new DriveModel(circuit, settings.vehicle), tracker = new LapTracker();
  const splits = new TimeAttackSplits({ contextKey: context.key }), ghosts = new GhostRecorder(drive);
  let tick = 0;
  for (const input of replayInputs(replay)) {
    drive.step(FIXED_STEP, input.steer, settings.surface, settings.weather, settings.pace, input.brake, input.throttle);
    tick++;
    if (!finitePose(drive)) fail('simulation', 'Simulation produced non-finite state.');
    if (drive.respawned || drive.recoveries > 0) fail('recovery', 'Official attempts cannot use a recovery.');
    const time = tracker.step(FIXED_STEP, drive.road.progress);
    splits.step(tracker.elapsed, drive.road.progress, { completedTime: time, respawned: drive.respawned });
    if (!splits.valid) fail('checkpoints', `Invalid checkpoint sequence: ${splits.invalidReason}.`);
    const ghost = ghosts.step(tracker.elapsed, drive, time === null ? null : tracker.lapStartedAt);
    if (time !== null) {
      if (tick !== replay.totalTicks) fail('trailing-ticks', 'Replay includes inputs after the first complete lap.');
      const reference = splits.snapshot();
      if (tracker.lapTimes.length !== 1 || !reference || !validGhost(ghost) || Math.abs(ghost.duration - time) > 1e-7) {
        fail('simulation', 'Finishing time, checkpoints and simulated ghost do not agree.');
      }
      return {
        status: 'verified-offline', authority: 'resimulated-inputs', eventId: replay.eventId,
        contextKey: context.key, rulesSignature: context.timeAttack.signature,
        ticks: tick, time, medal: medalForTimeAttack(time, replay.eventId),
        splits: reference, ghost,
      };
    }
  }
  fail('incomplete', 'Replay does not complete one official lap.');
}
