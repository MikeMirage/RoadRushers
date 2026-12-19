import { PHYSICS_VERSION } from './results.js';
import { TIME_ATTACK_RULES_VERSION, timeAttackEvent } from './time-attack.js';

export const TIME_ATTACK_REPLAY_VERSION = 1;
export const TIME_ATTACK_REPLAY_INPUT_VERSION = 'q1024-rle-v1';
export const TIME_ATTACK_REPLAY_HZ = 120;
export const TIME_ATTACK_REPLAY_MAX_TICKS = TIME_ATTACK_REPLAY_HZ * 180;
export const TIME_ATTACK_REPLAY_MAX_RUNS = 12000;
export const TIME_ATTACK_REPLAY_MAX_BYTES = 512 * 1024;
const SCALE = 1024;
const KEYS = ['version', 'physics', 'rules', 'input', 'tickRate', 'eventId', 'contextKey', 'rulesSignature', 'start', 'totalTicks', 'runs'];
const encoder = new TextEncoder();

export class ReplayValidationError extends Error {
  constructor(code, message) { super(message); this.name = 'ReplayValidationError'; this.code = code; }
}
const reject = (code, message) => { throw new ReplayValidationError(code, message); };
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

function packedInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) reject('input', 'Input must be an object.');
  const values = [input.steer === undefined ? 0 : input.steer,
    typeof input.brake === 'boolean' ? Number(input.brake) : input.brake === undefined ? 0 : input.brake,
    input.throttle === undefined ? 1 : input.throttle];
  if (!values.every((value, index) => typeof value === 'number' && Number.isFinite(value) && value >= (index === 0 ? -1 : 0) && value <= 1)) {
    reject('input', 'Steering, brake and throttle must be finite, bounded numbers.');
  }
  return values.map(value => Math.round(value * SCALE) || 0);
}

export function canonicalReplayInput(input) {
  const [steer, brake, throttle] = packedInput(input);
  return { steer: steer / SCALE, brake: brake / SCALE, throttle: throttle / SCALE };
}

function header(eventId, contextKey, rulesSignature) {
  if (!timeAttackEvent(eventId)) reject('event', 'Unknown time-attack event.');
  if (typeof contextKey !== 'string' || contextKey.length < 1 || contextKey.length > 180 ||
      typeof rulesSignature !== 'string' || rulesSignature.length < 1 || rulesSignature.length > 16000) {
    reject('rules', 'A bounded rules context and full signature are required.');
  }
  return { version: TIME_ATTACK_REPLAY_VERSION, physics: PHYSICS_VERSION, rules: TIME_ATTACK_RULES_VERSION,
    input: TIME_ATTACK_REPLAY_INPUT_VERSION, tickRate: TIME_ATTACK_REPLAY_HZ,
    eventId, contextKey, rulesSignature, start: 'standing' };
}

/** Call once BEFORE each simulation tick, and simulate the returned canonical input.
 * RLE rows are [firstTick, count, steerQ, brakeQ, throttleQ]. Never record render frames. */
export class TimeAttackReplayRecorder {
  constructor({ eventId, contextKey, rulesSignature } = {}) {
    this.header = header(eventId, contextKey, rulesSignature); this.totalTicks = 0; this.runs = [];
  }

  record(input, tick = this.totalTicks) {
    if (!Number.isSafeInteger(tick) || tick !== this.totalTicks) reject('tick-order', 'Inputs must be recorded in consecutive tick order.');
    if (this.totalTicks >= TIME_ATTACK_REPLAY_MAX_TICKS) reject('limit', 'Replay exceeds the maximum simulated duration.');
    const packed = packedInput(input), previous = this.runs.at(-1);
    if (previous && packed.every((value, index) => value === previous[index + 2])) previous[1]++;
    else {
      if (this.runs.length >= TIME_ATTACK_REPLAY_MAX_RUNS) reject('limit', 'Replay has too many input runs.');
      this.runs.push([tick, 1, ...packed]);
    }
    this.totalTicks++;
    return { steer: packed[0] / SCALE, brake: packed[1] / SCALE, throttle: packed[2] / SCALE };
  }

  snapshot() {
    if (!this.totalTicks) reject('empty', 'An empty replay is not an attempt.');
    return validateTimeAttackReplay({ ...this.header, totalTicks: this.totalTicks, runs: this.runs });
  }

  serialize() { return JSON.stringify(this.snapshot()); }
}

/** Structural validation for already-parsed local objects. Network/file boundaries use parseTimeAttackReplay. */
export function validateTimeAttackReplay(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record) ||
      Object.keys(record).length !== KEYS.length || !KEYS.every(key => own(record, key))) {
    reject('schema', 'Unexpected replay fields. Client times, positions and rewards are not accepted.');
  }
  if (record.version !== TIME_ATTACK_REPLAY_VERSION || record.physics !== PHYSICS_VERSION ||
      record.rules !== TIME_ATTACK_RULES_VERSION || record.input !== TIME_ATTACK_REPLAY_INPUT_VERSION ||
      record.tickRate !== TIME_ATTACK_REPLAY_HZ || record.start !== 'standing') reject('version', 'Unsupported replay or rules version.');
  const expectedHeader = header(record.eventId, record.contextKey, record.rulesSignature);
  if (!Number.isSafeInteger(record.totalTicks) || record.totalTicks < 1 || record.totalTicks > TIME_ATTACK_REPLAY_MAX_TICKS ||
      !Array.isArray(record.runs) || record.runs.length < 1 || record.runs.length > TIME_ATTACK_REPLAY_MAX_RUNS) {
    reject('limit', 'Replay duration or input-run count is out of bounds.');
  }
  let nextTick = 0;
  const runs = record.runs.map(run => {
    if (!Array.isArray(run) || run.length !== 5 || !run.every(Number.isSafeInteger)) reject('input', 'Every input run must contain five finite integers.');
    const [tick, count, steer, brake, throttle] = run;
    if (tick !== nextTick || count < 1 || count > record.totalTicks - nextTick) reject('tick-order', 'Input runs must cover every tick exactly once and in order.');
    if (steer < -SCALE || steer > SCALE || brake < 0 || brake > SCALE || throttle < 0 || throttle > SCALE) reject('input', 'Quantized input is out of bounds.');
    nextTick += count;
    return [...run];
  });
  if (nextTick !== record.totalTicks) reject('tick-order', 'Replay has missing input ticks.');
  const result = { ...expectedHeader, totalTicks: record.totalTicks, runs };
  if (encoder.encode(JSON.stringify(result)).byteLength > TIME_ATTACK_REPLAY_MAX_BYTES) reject('limit', 'Replay payload is too large.');
  return result;
}

/** Limit UTF-8 bytes before parsing untrusted JSON; reject arbitrary nested payloads by schema. */
export function parseTimeAttackReplay(serialized) {
  if (typeof serialized !== 'string') reject('schema', 'The verifier accepts a serialized JSON replay.');
  if (serialized.length > TIME_ATTACK_REPLAY_MAX_BYTES || encoder.encode(serialized).byteLength > TIME_ATTACK_REPLAY_MAX_BYTES) {
    reject('limit', 'Replay payload is too large.');
  }
  let parsed;
  try { parsed = JSON.parse(serialized); } catch { reject('json', 'Replay is not valid JSON.'); }
  return validateTimeAttackReplay(parsed);
}

export function* replayInputs(replay) {
  for (const [, count, steer, brake, throttle] of replay.runs) {
    for (let index = 0; index < count; index++) yield { steer: steer / SCALE, brake: brake / SCALE, throttle: throttle / SCALE };
  }
}
