import {parseTimeAttackReplay, TIME_ATTACK_REPLAY_MAX_BYTES} from './time-attack-replay.js';

export const TIME_ATTACK_COMPETITION_KEY = 'roadrushers.competition.v1';
export const TIME_ATTACK_COMPETITION_MAX_BYTES = TIME_ATTACK_REPLAY_MAX_BYTES * 2 + 32768;
const encoder = new TextEncoder();
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
const shape = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const clone = value => JSON.parse(JSON.stringify(value));
const empty = () => ({identity: null, pending: null, deleting: false});

export function validCompetitionIdentity(value) {
  return Boolean(shape(value, ['playerId', 'displayName', 'token', 'expiresAt']) && id(value.playerId) &&
    typeof value.displayName === 'string' && value.displayName.length > 0 && value.displayName.length <= 80 &&
    !/[\u0000-\u001f\u007f]/.test(value.displayName) && typeof value.token === 'string' && /^[A-Za-z0-9_-]{32,256}$/.test(value.token) &&
    Number.isSafeInteger(value.expiresAt) && value.expiresAt >= 0);
}

export function competitionServiceURL(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Invalid competition service configuration.'); }
  const loopback = url.hostname === 'localhost' || url.hostname === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(url.hostname);
  if (url.username || url.password || url.search || url.hash || !['/', '/v2', '/v2/'].includes(url.pathname) ||
      !(url.protocol === 'https:' || url.protocol === 'http:' && loopback)) throw new Error('Invalid competition service configuration.');
  return `${url.origin}/v2/`;
}

export function validCompetitionPending(value, service, playerId) {
  if (!shape(value, ['service', 'playerId', 'challengeId', 'courseEventId', 'serialized', 'key']) || value.service !== service ||
      value.playerId !== playerId || !id(value.playerId) || !id(value.challengeId) || !id(value.courseEventId) ||
      typeof value.key !== 'string' || !/^[A-Za-z0-9_-]{16,80}$/.test(value.key)) return false;
  try { return parseTimeAttackReplay(value.serialized).eventId === value.courseEventId; } catch { return false; }
}

/** Secrets stay behind the controller. One endpoint-bound identity and immutable
 * pending capture; no write on construction. A failed write preserves session state
 * and reports saveAvailable=false, never promises recovery after process exit. */
export class TimeAttackCompetitionStorage {
  #storage; #service; #state = empty(); #readOnly = false;
  constructor({storage = null, service} = {}) {
    this.#service = competitionServiceURL(service); this.#storage = storage;
    this.saveAvailable = Boolean(storage); this.readStatus = storage ? 'empty' : 'unavailable';
    try {
      const raw = storage?.getItem(TIME_ATTACK_COMPETITION_KEY);
      if (raw == null) return;
      if (typeof raw !== 'string' || raw.length > TIME_ATTACK_COMPETITION_MAX_BYTES || encoder.encode(raw).byteLength > TIME_ATTACK_COMPETITION_MAX_BYTES) throw Error();
      const value = JSON.parse(raw);
      if (!shape(value, ['version', 'service', 'identity', 'pending', 'deleting']) || value.version !== 1) throw Error();
      if (value.service !== this.#service) {
        this.readStatus = 'endpoint-mismatch'; this.#readOnly = true; this.saveAvailable = false; return;
      }
      if (typeof value.deleting !== 'boolean' || value.identity !== null && !validCompetitionIdentity(value.identity) ||
          value.pending !== null && !validCompetitionPending(value.pending, this.#service, value.identity?.playerId) ||
          value.deleting && value.identity === null) throw Error();
      this.#state = {identity: value.identity, pending: value.pending, deleting: value.deleting};
      this.readStatus = 'loaded';
    } catch { this.readStatus = 'invalid-or-unavailable'; this.#readOnly = true; this.saveAvailable = false; }
  }

  load() { return clone(this.#state); }

  #write() {
    try {
      if (!this.#storage || this.#readOnly) throw Error();
      const raw = JSON.stringify({version: 1, service: this.#service, ...this.#state});
      if (raw.length > TIME_ATTACK_COMPETITION_MAX_BYTES || encoder.encode(raw).byteLength > TIME_ATTACK_COMPETITION_MAX_BYTES) throw Error();
      this.#storage.setItem(TIME_ATTACK_COMPETITION_KEY, raw);
      this.saveAvailable = true; this.readStatus = 'saved'; return true;
    } catch { this.saveAvailable = false; this.readStatus = 'session-only'; return false; }
  }

  setIdentity(identity) {
    if (!validCompetitionIdentity(identity) || this.#state.deleting ||
        this.#state.identity && identity.playerId !== this.#state.identity.playerId ||
        this.#state.pending && identity.playerId !== this.#state.pending.playerId) return false;
    this.#state.identity = clone(identity); return this.#write();
  }

  setPending(pending) {
    if (this.#state.deleting || !validCompetitionPending(pending, this.#service, this.#state.identity?.playerId) ||
        this.#state.pending && JSON.stringify(pending) !== JSON.stringify(this.#state.pending)) return false;
    this.#state.pending = clone(pending); return this.#write();
  }

  clearPending(key) {
    if (!this.#state.pending || key !== this.#state.pending.key) return false;
    this.#state.pending = null; return this.#write();
  }

  markDeleting() {
    if (!this.#state.identity) return false;
    this.#state.deleting = true; return this.#write();
  }

  /** Only call after an acknowledged remote DELETE, including an idempotent retry. */
  clearConfirmedProfile() { this.#state = empty(); return this.#write(); }
}
