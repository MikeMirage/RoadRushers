import { parseTimeAttackReplay } from './time-attack-replay.js';

export const TIME_ATTACK_CAPTURE_KEY = 'roadrushers.time-attack-capture.v1';

/** One bounded diagnostic capture. It is neither a personal record nor a server result.
 * Storage failure retains the latest valid capture in this instance for the session. */
export class TimeAttackCaptureStore {
  #storage; #loaded = false; #latest = null;

  constructor(storage) {
    this.#storage = storage || null;
    this.saveAvailable = Boolean(storage); this.readStatus = storage ? 'unread' : 'unavailable';
  }

  save(serialized) {
    let canonical;
    try { canonical = JSON.stringify(parseTimeAttackReplay(serialized)); }
    catch { return false; }
    this.#latest = canonical; this.#loaded = true;
    try {
      if (!this.#storage) throw new Error('No storage');
      this.#storage.setItem(TIME_ATTACK_CAPTURE_KEY, canonical);
      this.saveAvailable = true; this.readStatus = 'saved'; return true;
    } catch {
      this.saveAvailable = false; this.readStatus = 'session-only'; return false;
    }
  }

  load() {
    if (this.#loaded) return this.#latest;
    this.#loaded = true;
    try {
      if (!this.#storage) { this.readStatus = 'unavailable'; return null; }
      const raw = this.#storage.getItem(TIME_ATTACK_CAPTURE_KEY);
      if (raw == null) { this.readStatus = 'empty'; return null; }
      this.#latest = JSON.stringify(parseTimeAttackReplay(raw)); this.readStatus = 'loaded';
    } catch {
      this.readStatus = 'invalid-or-unavailable'; this.saveAvailable = false; this.#latest = null;
    }
    return this.#latest;
  }

  clear() {
    this.#latest = null; this.#loaded = true;
    try {
      if (!this.#storage) throw new Error('No storage');
      this.#storage.removeItem(TIME_ATTACK_CAPTURE_KEY); this.readStatus = 'empty';
      this.saveAvailable = true; return true;
    } catch {
      this.saveAvailable = false; this.readStatus = 'session-only'; return false;
    }
  }
}
