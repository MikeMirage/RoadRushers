import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Circuit } from '../src/circuit.js';
import { DriveModel, LapTracker } from '../src/physics.js';
import { RaceGuide, RivalDriver } from '../src/race-driver.js';
import { FIXED_STEP } from '../src/timing.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';
import { TimeAttackSplits } from '../src/time-attack-splits.js';
import { TimeAttackReplayRecorder, TIME_ATTACK_REPLAY_MAX_TICKS, TIME_ATTACK_REPLAY_MAX_BYTES } from '../src/time-attack-replay.js';
import { verifyTimeAttackReplay } from '../server/time-attack-verifier.mjs';

const fixtures = new Map();
const code = expected => error => error?.name === 'ReplayValidationError' && error.code === expected;
function fixture(eventId = TIME_ATTACK_EVENTS[0].id) {
  if (fixtures.has(eventId)) return fixtures.get(eventId);
  const settings = createTimeAttackSettings(eventId), circuit = new Circuit(settings.track);
  const context = timeAttackContext(eventId, settings, circuit), car = { id: 'fixture', drive: new DriveModel(circuit, settings.vehicle) };
  const driver = new RivalDriver(() => .5, 0, 'expert', new RaceGuide(circuit)), tracker = new LapTracker();
  const splits = new TimeAttackSplits({ contextKey: context.key });
  const recorder = new TimeAttackReplayRecorder({ eventId, contextKey: context.key, rulesSignature: context.timeAttack.signature });
  let expectedTime = null;
  for (let tick = 0; tick < TIME_ATTACK_REPLAY_MAX_TICKS; tick++) {
    const raw = driver.decide(FIXED_STEP, car, [car], circuit, 'ghost', settings.surface, settings.weather, settings.pace);
    const input = recorder.record(raw);
    car.drive.step(FIXED_STEP, input.steer, settings.surface, settings.weather, settings.pace, input.brake, input.throttle);
    expectedTime = tracker.step(FIXED_STEP, car.drive.road.progress);
    splits.step(tracker.elapsed, car.drive.road.progress, { completedTime: expectedTime, respawned: car.drive.respawned });
    if (expectedTime !== null) break;
  }
  assert.ok(expectedTime !== null, 'The deterministic fixture pilot must finish the official circuit.');
  const value = { record: recorder.snapshot(), serialized: recorder.serialize(), expectedTime, splits: splits.snapshot() };
  fixtures.set(eventId, value); return value;
}

test('all three official tracks reproduce the exact canonical-input lap and eight checkpoint times', () => {
  for (const event of TIME_ATTACK_EVENTS) {
    const attempt = fixture(event.id), result = verifyTimeAttackReplay(attempt.serialized);
    assert.equal(result.status, 'verified-offline'); assert.equal(result.authority, 'resimulated-inputs');
    assert.equal(result.time, attempt.expectedTime); assert.equal(result.ticks, attempt.record.totalTicks);
    assert.deepEqual(result.splits, attempt.splits); assert.equal(result.ghost.duration, result.time);
    assert.ok(result.ghost.frames.length > 2); assert.equal(result.ghost.frames[0][0], 0);
    assert.equal(result.ghost.frames.at(-1)[0], result.time);
    assert.ok(Buffer.byteLength(attempt.serialized) < TIME_ATTACK_REPLAY_MAX_BYTES);
  }
});

test('repeated verification is deterministic and does not mutate the input recording', () => {
  const attempt = fixture(), before = JSON.stringify(attempt.record);
  const a = verifyTimeAttackReplay(attempt.serialized), b = verifyTimeAttackReplay(attempt.serialized);
  assert.deepEqual(a, b); assert.equal(JSON.stringify(attempt.record), before);
});

test('compression boundaries do not affect simulated ticks or the server-derived time', () => {
  const attempt = fixture(), expanded = structuredClone(attempt.record), index = expanded.runs.findIndex(run => run[1] > 1);
  const [tick, count, ...input] = expanded.runs[index];
  expanded.runs.splice(index, 1, [tick, 1, ...input], [tick + 1, count - 1, ...input]);
  assert.deepEqual(verifyTimeAttackReplay(JSON.stringify(expanded)), verifyTimeAttackReplay(attempt.serialized));
});

test('client finish times, positions and speed hacks are rejected instead of becoming authority', () => {
  for (const patch of [{ time: 1 }, { finishTime: 1 }, { positions: [[0, 100, 100]] }, { vehicle: { speed: 999 } }, { dt: 1 }]) {
    assert.throws(() => verifyTimeAttackReplay(JSON.stringify({ ...fixture().record, ...patch })), code('schema'));
  }
});

test('a different track, altered full signature or context key cannot select client physics', () => {
  for (const patch of [{ eventId: TIME_ATTACK_EVENTS[1].id }, { rulesSignature: 'edited-engine-force' }, { contextKey: 'forged-context' }]) {
    assert.throws(() => verifyTimeAttackReplay(JSON.stringify({ ...fixture().record, ...patch })), code('rules'));
  }
});

test('truncated attempts and input added after the first finish are rejected', () => {
  const truncated = structuredClone(fixture().record), last = truncated.runs.at(-1);
  truncated.totalTicks--; last[1]--; if (!last[1]) truncated.runs.pop();
  assert.throws(() => verifyTimeAttackReplay(JSON.stringify(truncated)), code('incomplete'));
  const trailing = structuredClone(fixture().record); trailing.totalTicks++; trailing.runs.at(-1)[1]++;
  assert.throws(() => verifyTimeAttackReplay(JSON.stringify(trailing)), code('trailing-ticks'));
});

test('a bounded but non-finishing input sequence cannot produce a result', () => {
  const stopped = { ...fixture().record, totalTicks: 120, runs: [[0, 120, 0, 1024, 0]] };
  assert.throws(() => verifyTimeAttackReplay(JSON.stringify(stopped)), code('incomplete'));
});

test('the local CLI returns derived results and a nonzero exit code for rejected files', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'roadrushers-replay-test-'));
  try {
    const input = join(folder, 'attempt.json'), cli = new URL('../scripts/verify-time-attack-replay.mjs', import.meta.url);
    await writeFile(input, fixture().serialized);
    const valid = spawnSync(process.execPath, [fileURLToPath(cli), input], { encoding: 'utf8' });
    assert.equal(valid.status, 0, valid.stderr); assert.equal(JSON.parse(valid.stdout).time, fixture().expectedTime);
    assert.equal(JSON.parse(valid.stdout).ghost, undefined); assert.ok(JSON.parse(valid.stdout).ghostFrames > 2);
    await writeFile(input, 'x'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES + 1));
    const rejected = spawnSync(process.execPath, [fileURLToPath(cli), input], { encoding: 'utf8' });
    assert.equal(rejected.status, 1); assert.equal(JSON.parse(rejected.stderr).status, 'rejected');
  } finally { await rm(folder, { recursive: true, force: true }); }
});

test('beta leaderboard RPC derives times, car and board solely from verified inputs', async()=>{
  const {verifiedParameters}=await import('../server/cloud-beta/verified.mjs');
  const boards=new Set();
  for(const event of TIME_ATTACK_EVENTS){
    const attempt=fixture(event.id);
    const p=verifiedParameters('test-pilot',attempt.serialized);
    assert.equal(p.micros,Math.round(attempt.expectedTime*1e6));
    assert.equal(p.model,createTimeAttackSettings(event.id).vehicle.id);
    assert.equal(p.trajectory,null);
    assert.ok(Buffer.byteLength(p.context_id)<=2048,p.context_id.length.toString());
    boards.add(p.context_id);
  }
  assert.equal(boards.size,TIME_ATTACK_EVENTS.length);
  assert.throws(()=>verifiedParameters('test-pilot','{"time":0.1}'));
  assert.equal(verifiedParameters('test-pilot',fixture().serialized,true).trajectory.duration,fixture().expectedTime);
});
