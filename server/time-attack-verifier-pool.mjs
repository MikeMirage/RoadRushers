import { Worker } from 'node:worker_threads';
import { TIME_ATTACK_REPLAY_MAX_BYTES } from '../src/time-attack-replay.js';
import { TIME_ATTACK_RULESET_MANIFEST_SHA256 } from '../scripts/time-attack-ruleset-contract.mjs';

const messages = Object.freeze({
  closed: 'The verifier pool is closed.',
  'queue-full': 'The verifier queue is full. Try again later.',
  cancelled: 'Verification was cancelled.',
  timeout: 'Verification exceeded its execution deadline.',
  schema: 'The replay has an unsupported structure.',
  limit: 'The replay exceeds a supported size or simulation limit.',
  json: 'The replay is not valid JSON.',
  version: 'The replay uses an unsupported version.',
  event: 'The replay event is not available.',
  rules: 'The replay does not match the official rules.',
  input: 'The replay contains invalid inputs.',
  'tick-order': 'The replay input sequence is incomplete or unordered.',
  recovery: 'The replay uses an ineligible recovery.',
  checkpoints: 'The replay does not follow the required checkpoints.',
  simulation: 'The replay could not be reproduced consistently.',
  'trailing-ticks': 'The replay continues after its first finish.',
  incomplete: 'The replay does not complete the event.',
  'worker-error': 'Verification could not be completed.',
  'worker-protocol': 'Verification could not be completed.',
});
const retryable = new Set(['queue-full', 'timeout', 'worker-error', 'worker-protocol']);
const safeCode = code => typeof code === 'string' && Object.hasOwn(messages, code) ? code : 'worker-error';

export class TimeAttackVerificationError extends Error {
  constructor(code) {
    const safe = safeCode(code);
    super(messages[safe]); this.name = 'TimeAttackVerificationError'; this.code = safe; this.retryable = retryable.has(safe);
  }
}
const error = code => new TimeAttackVerificationError(code);
const boundedInteger = (value, min, max, name) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${name} must be an integer between ${min} and ${max}.`);
  return value;
};

/** Local CPU isolation, not an HTTP service or security sandbox.
 * workerURL is a trusted local testing seam; never accept it from request data. */
export class TimeAttackVerifierPool {
  #concurrency; #maxQueue; #timeoutMs; #workerURL; #workers = new Set(); #queue = [];
  #nextId = 1; #closed = false; #closing = null;

  constructor({ concurrency = 2, maxQueue = 8, timeoutMs = 2000,
    workerURL = new URL('./time-attack-verifier-worker.mjs', import.meta.url) } = {}) {
    this.#concurrency = boundedInteger(concurrency, 1, 4, 'concurrency');
    this.#maxQueue = boundedInteger(maxQueue, 0, 32, 'maxQueue');
    this.#timeoutMs = boundedInteger(timeoutMs, 10, 30000, 'timeoutMs');
    if (!(workerURL instanceof URL) || workerURL.protocol !== 'file:') throw new TypeError('workerURL must be a trusted local file URL.');
    this.#workerURL = new URL(workerURL.href);
  }

  verify(serialized, { signal } = {}) {
    if (this.#closed) return Promise.reject(error('closed'));
    // Refuse oversized text before any queue entry, JSON parse or worker allocation.
    if (typeof serialized !== 'string') return Promise.reject(error('schema'));
    if (serialized.length > TIME_ATTACK_REPLAY_MAX_BYTES || Buffer.byteLength(serialized, 'utf8') > TIME_ATTACK_REPLAY_MAX_BYTES) {
      return Promise.reject(error('limit'));
    }
    if (signal !== undefined && !(signal instanceof AbortSignal)) return Promise.reject(error('schema'));
    if (signal?.aborted) return Promise.reject(error('cancelled'));
    const idle = [...this.#workers].some(slot => !slot.retiring && !slot.job);
    if (!idle && this.#workers.size >= this.#concurrency && this.#queue.length >= this.#maxQueue) {
      return Promise.reject(error('queue-full'));
    }
    return new Promise((resolve, reject) => {
      const job = { id: this.#nextId++, serialized, resolve, reject, signal, done: false, slot: null, timer: null, abort: null };
      job.abort = () => this.#cancel(job, 'cancelled');
      signal?.addEventListener('abort', job.abort, { once: true });
      this.#queue.push(job); this.#pump();
    });
  }

  stats() {
    return { active: [...this.#workers].filter(slot => slot.job && !slot.retiring).length,
      queued: this.#queue.length, workers: this.#workers.size,
      retiring: [...this.#workers].filter(slot => slot.retiring).length, closed: this.#closed };
  }

  close() {
    if (this.#closing) return this.#closing;
    this.#closed = true;
    for (const job of this.#queue.splice(0)) this.#settle(job, error('closed'));
    const stops = [...this.#workers].map(slot => {
      if (slot.job) this.#settle(slot.job, error('closed'));
      return this.#retire(slot);
    });
    this.#closing = Promise.allSettled(stops).then(() => undefined);
    return this.#closing;
  }

  #settle(job, failure = null, result) {
    if (job.done) return;
    job.done = true; clearTimeout(job.timer); job.signal?.removeEventListener('abort', job.abort);
    job.serialized = null; job.slot = null;
    if (failure) job.reject(failure); else job.resolve(result);
  }

  #cancel(job, code) {
    if (job.done) return;
    const slot = job.slot;
    if (!slot) {
      const index = this.#queue.indexOf(job); if (index >= 0) this.#queue.splice(index, 1);
    }
    this.#settle(job, error(code));
    if (slot) this.#retire(slot);
    else this.#pump();
  }

  #retire(slot) {
    if (slot.retiring) return slot.termination;
    slot.retiring = true; slot.job = null;
    // Keep this slot counted until termination completes: replacement must not
    // briefly exceed the CPU concurrency cap while an old worker is still alive.
    slot.termination = slot.worker.terminate().catch(() => undefined).finally(() => {
      this.#workers.delete(slot); this.#pump();
    });
    return slot.termination;
  }

  #failed(slot, code = 'worker-error') {
    if (slot.retiring) return;
    if (slot.job) this.#settle(slot.job, error(code));
    this.#retire(slot);
  }

  #newWorker() {
    const worker = new Worker(this.#workerURL, {
      execArgv: [], stdout: true, stderr: true,
      // Captured by this parent module, not reread when a worker is replaced.
      workerData: { rulesetContractSha256: TIME_ATTACK_RULESET_MANIFEST_SHA256 },
      resourceLimits: { maxOldGenerationSizeMb: 64, maxYoungGenerationSizeMb: 16, stackSizeMb: 4 },
    });
    // Production verifier is silent. Consume, but do not forward, accidental
    // worker output: callers only receive the fixed public error vocabulary.
    worker.stdout.resume(); worker.stderr.resume();
    const slot = { worker, job: null, retiring: false, termination: null };
    this.#workers.add(slot);
    worker.on('message', message => {
      if (slot.retiring) return;
      const job = slot.job;
      if (!job || !message || message.id !== job.id || typeof message.ok !== 'boolean' ||
          message.ok && (!message.result || typeof message.result !== 'object' || Array.isArray(message.result))) {
        this.#failed(slot, 'worker-protocol'); return;
      }
      slot.job = null; worker.unref();
      this.#settle(job, message.ok ? null : error(message.error?.code), message.result);
      this.#pump();
    });
    worker.on('error', () => this.#failed(slot));
    worker.on('exit', () => {
      if (slot.retiring) return;
      this.#workers.delete(slot);
      if (slot.job) this.#settle(slot.job, error('worker-error'));
      slot.job = null; this.#pump();
    });
    return slot;
  }

  #pump() {
    if (this.#closed) return;
    while (this.#queue.length) {
      let slot = [...this.#workers].find(candidate => !candidate.retiring && !candidate.job);
      if (!slot) {
        if (this.#workers.size >= this.#concurrency) return;
        try { slot = this.#newWorker(); }
        catch { this.#settle(this.#queue.shift(), error('worker-error')); continue; }
      }
      const job = this.#queue.shift(); slot.job = job; job.slot = slot; slot.worker.ref();
      job.timer = setTimeout(() => this.#cancel(job, 'timeout'), this.#timeoutMs);
      try { slot.worker.postMessage({ id: job.id, serialized: job.serialized }); }
      catch { this.#failed(slot); }
    }
  }
}
