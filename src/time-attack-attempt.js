import {
  TimeAttackReplayRecorder, canonicalReplayInput, ReplayValidationError,
  TIME_ATTACK_REPLAY_MAX_TICKS, TIME_ATTACK_REPLAY_MAX_RUNS,
} from './time-attack-replay.js';
import { FIXED_STEP } from './timing.js';
import { validSplitReference } from './time-attack-splits.js';

const stoppedInput = () => ({ steer: 0, brake: 1, throttle: 0 });
const closeError = () => new ReplayValidationError('attempt-closed', 'Reset the attempt before simulating another tick.');

/** Client capture lifecycle, not authority for an online result.
 * input() BEFORE physics, observe() AFTER LapTracker, finish() at the first finish.
 * A capture limit never stops local driving or changes its quantization. */
export class TimeAttackAttempt {
  #header; #assisted; #recorder; #state; #reason; #ticks; #pending; #elapsed; #serialized;

  constructor({ eventId, context, assisted = false } = {}) {
    this.#header = { eventId, contextKey: context?.key, rulesSignature: context?.timeAttack?.signature };
    this.#assisted = assisted === true;
    this.reset();
  }

  reset() {
    // Validate the header even for assisted runs, whose data must never be retained.
    const recorder = new TimeAttackReplayRecorder(this.#header);
    this.#state = 'recording'; this.#reason = this.#assisted ? 'assisted' : null;
    this.#recorder = this.#assisted ? null : recorder;
    this.#ticks = 0; this.#pending = false; this.#elapsed = 0; this.#serialized = null;
    return this.status();
  }

  #invalidate(reason) {
    if (!this.#reason) this.#reason = reason;
    this.#recorder = null; this.#serialized = null;
  }

  input(rawInput) {
    if (this.#state !== 'recording') throw closeError();
    if (this.#pending) this.#invalidate('tick-sequence');
    this.#pending = true; this.#ticks++;
    let canonical;
    try { canonical = canonicalReplayInput(rawInput); }
    catch (error) {
      if (!(error instanceof ReplayValidationError)) throw error;
      this.#invalidate('input'); return stoppedInput();
    }
    if (!this.#recorder) return canonical;
    if (this.#recorder.totalTicks >= TIME_ATTACK_REPLAY_MAX_TICKS) {
      this.#invalidate('duration-limit'); return canonical;
    }
    try { return this.#recorder.record(canonical); }
    catch (error) {
      if (!(error instanceof ReplayValidationError)) throw error;
      this.#invalidate(error.code === 'limit' && this.#recorder.runs.length >= TIME_ATTACK_REPLAY_MAX_RUNS ? 'run-limit' : error.code);
      return canonical;
    }
  }

  observe({ elapsed, respawned = false, recoveries = 0 } = {}) {
    if (this.#state !== 'recording') throw closeError();
    if (!this.#pending) this.#invalidate('tick-sequence');
    this.#pending = false;
    if (!Number.isFinite(elapsed) || Math.abs(elapsed - this.#ticks * FIXED_STEP) > 1e-6) this.#invalidate('clock');
    this.#elapsed = elapsed;
    if (respawned || !Number.isSafeInteger(recoveries) || recoveries !== 0) this.#invalidate('recovery');
    return this.status();
  }

  finish({ time, valid = false, lapCount = 0, splits = null } = {}) {
    if (this.#state !== 'recording') return this.status();
    this.#state = 'finished';
    if (this.#pending) this.#invalidate('tick-sequence');
    // The interpolated first crossing must be inside the most recently simulated tick.
    if (valid !== true || lapCount !== 1 || !Number.isFinite(time) || time <= 0 ||
        !Number.isFinite(this.#elapsed) || time > this.#elapsed + 1e-7 ||
        time < this.#elapsed - FIXED_STEP - 1e-7 ||
        !validSplitReference(splits, this.#header.contextKey) || Math.abs(splits.duration - time) > 1e-7) {
      this.#invalidate('invalid-finish');
    }
    if (this.#recorder && !this.#reason) {
      try { this.#serialized = this.#recorder.serialize(); }
      catch (error) {
        if (!(error instanceof ReplayValidationError)) throw error;
        this.#invalidate(error.code === 'limit' ? 'payload-limit' : error.code);
      }
    }
    this.#recorder = null;
    return this.status();
  }

  cancel() {
    this.#invalidate('cancelled'); this.#state = 'cancelled'; this.#pending = false;
    return this.status();
  }

  serialize() { return this.#serialized; }

  status() {
    return { state: this.#state, reason: this.#reason, ticks: this.#ticks,
      available: this.#serialized !== null, assisted: this.#assisted };
  }
}
