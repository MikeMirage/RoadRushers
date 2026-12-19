import {parseTimeAttackReplay} from './time-attack-replay.js';
import {createTimeAttackSubmissionKey} from './time-attack-service-client.js';
import {TimeAttackCompetitionStorage, competitionServiceURL, validCompetitionIdentity} from './time-attack-competition-storage.js';
import {validGhost} from './ghost.js';
import {validSplitReference} from './time-attack-splits.js';

const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));
const freeze = value => {
  if (Object.isFrozen(value)) return value;
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
const messages = {
  network: 'No se pudo contactar con el servicio. Puedes reintentar manualmente.',
  timeout: 'La respuesta no llegó a tiempo. Conservamos el envío para reintentarlo.',
  cancelled: 'Solicitud cancelada. El envío puede haberse recibido; conserva su clave.',
  identity: 'El piloto no está disponible o ha caducado. No se ha creado otro piloto.',
  'identity-exists': 'Ya existe un piloto. Su renovación o borrado requieren una acción explícita.',
  rules: 'Las reglas de este reto no coinciden con esta versión del juego.',
  challenge: 'Selecciona un reto disponible y compatible.',
  'event-closed': 'El reto ya no admite nuevas llegadas.',
  pending: 'Hay un envío pendiente. Confírmalo o descártalo antes de enviar otra captura.',
  capture: 'No hay una captura válida de este intento para enviar.',
  confirmation: 'Esta acción necesita confirmación explícita.',
  protocol: 'El servicio devolvió una respuesta no válida.',
  'response-limit': 'La respuesta del servicio supera el límite permitido. Conservamos el envío pendiente.',
  'ghost-unavailable': 'Este fantasma ya no está disponible. Puedes elegir otro.',
  'idempotency-conflict': 'El servicio no pudo confirmar este envío con su clave original.',
  'submission-pending': 'El servicio sigue comprobando el envío. Reintenta con la misma clave.',
  'rate-limit': 'Se ha alcanzado el límite de solicitudes. Reintenta más tarde.',
  'queue-full': 'El verificador está ocupado. Reintenta más tarde.',
  'service-unavailable': 'El verificador no está disponible. Reintenta más tarde.',
  'request-timeout': 'El servicio agotó su plazo. Puedes reintentar el mismo envío.',
  result: 'El servicio no aceptó esta captura. Tu progreso local sigue disponible.',
};
const uncertainCodes = new Set(['network', 'timeout', 'cancelled', 'protocol', 'response-limit', 'submission-pending', 'request-timeout', 'service-unavailable', 'queue-full', 'rate-limit']);
const failure = code => Object.assign(new Error(messages[code] || messages.protocol), {code});
const safeError = error => {
  const code = Object.hasOwn(messages, error?.code) ? error.code : error?.code ? 'result' : 'network';
  return {code, message: messages[code], retryable: uncertainCodes.has(code)};
};
const entryView = row => row ? ({rank: row.rank, playerId: row.playerId, displayName: row.displayName,
  timeMs: row.timeMs, receivedAt: row.receivedAt, submissionId: row.submissionId, ghostAvailable: row.ghostAvailable}) : null;
const receiptView = row => ({submissionId: row.submissionId, challengeId: row.challengeId, courseEventId: row.courseEventId,
  playerId: row.playerId, time: row.time, timeMs: row.timeMs, improved: row.improved, receivedAt: row.receivedAt});

/** Owns online state only. No DOM, navigation, local PB, rewards, timers or auto retry.
 * All public async actions settle to boolean; only explicit actions create/renew a
 * pilot. freezeRun/finish bind the live attempt, never a previously saved vault replay.
 * Credentials and pending replay bytes are private and absent from snapshot/onChange.
 */
export class TimeAttackCompetitionController {
  #client; #store; #resolve; #change; #now; #key; #service;
  #identity; #deleting; #pending; #pendingStatus; #pendingPersisted;
  #phase = 'idle'; #connected = false; #challenges = []; #selected = null; #board = null; #ghost = null;
  #candidate = null; #receipt = null; #error = null; #identityInvalid = false;
  #latest = null; #runCounter = 0; #pendingAttemptId = null;
  #serverTime = null; #serverSeenAt = null; #generation = 0; #abort = null; #disposed = false; #tickets = new WeakMap();

  constructor({client, storage = null, resolveContext, onChange = () => {}, now = Date.now,
    createKey = createTimeAttackSubmissionKey} = {}) {
    this.#service = competitionServiceURL(client?.baseURL);
    if (typeof resolveContext !== 'function' || typeof now !== 'function' || typeof createKey !== 'function') throw failure('protocol');
    this.#client = client; this.#resolve = resolveContext; this.#change = onChange; this.#now = now; this.#key = createKey;
    this.#store = new TimeAttackCompetitionStorage({storage, service: this.#service});
    const saved = this.#store.load();
    this.#identity = saved.identity; this.#pending = saved.pending; this.#deleting = saved.deleting;
    this.#pendingStatus = this.#pending ? 'uncertain' : null;
    this.#pendingPersisted = Boolean(this.#pending && this.#store.saveAvailable);
  }

  #time() {
    let time;
    try { time = this.#now(); } catch { return Infinity; }
    if (!Number.isFinite(time) || time < 0) return Infinity;
    return this.#serverTime === null ? time : this.#serverTime + Math.max(0, time - this.#serverSeenAt);
  }
  #syncTime(serverTime) {
    const now = this.#now();
    if (!Number.isSafeInteger(serverTime) || serverTime < 0 || !Number.isFinite(now) || now < 0) throw failure('protocol');
    this.#serverTime = serverTime; this.#serverSeenAt = now;
  }
  #pilotReady() { return Boolean(this.#identity && !this.#identityInvalid && !this.#deleting && this.#time() < this.#identity.expiresAt); }
  #context(eventId) { try { return this.#resolve(eventId); } catch { return null; } }
  #compatible(challenge) {
    const context = this.#context(challenge?.courseEventId);
    return Boolean(context && context.timeAttack?.eventId === challenge.courseEventId && context.key === challenge.contextKey &&
      typeof challenge.rulesSignature === 'string' && context.timeAttack.signature === challenge.rulesSignature);
  }
  #open(challenge) { const time = this.#time(); return Boolean(challenge?.open && time >= challenge.opensAt && time < challenge.closesAt); }
  #challengeView(row) {
    const context = row && this.#context(row.courseEventId);
    return row ? {challengeId: row.challengeId, courseEventId: row.courseEventId, name: row.name, contextKey: row.contextKey,
      opensAt: row.opensAt, closesAt: row.closesAt, open: this.#open(row),
      compatible: typeof row.rulesSignature === 'string' ? this.#compatible(row) : context?.key === row.contextKey ? null : false} : null;
  }
  #emit() { try { this.#change(this.snapshot()); } catch { /* Rendering never owns competition state. */ } }
  #reject(code) { this.#error = safeError(failure(code)); this.#emit(); return false; }

  snapshot() {
    const busy = !['idle', 'ready'].includes(this.#phase), pilot = this.#identity;
    return clone({service: this.#service, phase: this.#phase, busy, connected: this.#connected,
      storage: {available: this.#store.saveAvailable, readStatus: this.#store.readStatus},
      identity: pilot ? {playerId: pilot.playerId, displayName: pilot.displayName, expiresAt: pilot.expiresAt,
        expired: this.#identityInvalid || this.#time() >= pilot.expiresAt, deletionPending: this.#deleting} : null,
      challenges: this.#challenges.map(row => this.#challengeView(row)),
      selectedChallengeId: this.#selected?.challengeId || null, selectedChallenge: this.#challengeView(this.#selected),
      leaderboard: this.#board, selectedGhost: this.#ghost?.view || null, ghostReady: Boolean(this.#ghost),
      pending: this.#pending ? {challengeId: this.#pending.challengeId, courseEventId: this.#pending.courseEventId,
        playerId: this.#pending.playerId, persisted: this.#pendingPersisted, status: this.#pendingStatus, candidateId: this.#pendingAttemptId} : null,
      candidate: this.#candidate ? {id: this.#candidate.ticket.id, challengeId: this.#candidate.ticket.challengeId, courseEventId: this.#candidate.ticket.courseEventId,
        blocked: Boolean(this.#pending)} : null,
      latest: this.#latest, receipt: this.#receipt, error: this.#error,
      canRun: !this.#disposed && !['connecting', 'loading-challenge', 'loading-ghost', 'deleting-profile'].includes(this.#phase) &&
        !this.#deleting && this.#compatible(this.#selected) && this.#open(this.#selected),
      canSubmit: !this.#disposed && !busy && !this.#pending && Boolean(this.#candidate) && this.#pilotReady(),
    });
  }

  cancel() {
    this.#generation++; this.#abort?.abort(); this.#abort = null;
    if (this.#pendingStatus === 'submitting') this.#pendingStatus = 'uncertain';
    this.#phase = this.#connected ? 'ready' : 'idle'; this.#emit();
  }
  dispose() { this.cancel(); this.#disposed = true; this.#change = () => {}; this.#tickets = new WeakMap(); }

  async #perform(phase, operation) {
    if (this.#disposed) return false;
    this.cancel();
    const generation = this.#generation, abort = new AbortController();
    this.#abort = abort; this.#phase = phase; this.#error = null;
    if (phase === 'submitting') this.#pendingStatus = 'submitting';
    this.#emit();
    const current = () => !this.#disposed && generation === this.#generation && !abort.signal.aborted;
    try { return await operation(abort.signal, current); }
    catch (error) {
      if (current()) {
        this.#error = safeError(error);
        if (this.#error.code === 'identity') this.#identityInvalid = true;
        if (phase === 'submitting' && this.#pending) this.#pendingStatus = this.#error.retryable ? 'uncertain' : 'terminal';
      }
      return false;
    } finally {
      if (current()) { this.#abort = null; this.#phase = this.#connected ? 'ready' : 'idle'; this.#emit(); }
    }
  }

  connect() {
    return this.#perform('connecting', async (signal, current) => {
      const result = await this.#client.listChallenges({signal});
      if (!current()) return false;
      if (!Array.isArray(result.challenges) || result.challenges.length > 128) throw failure('protocol');
      this.#syncTime(result.serverTime); this.#challenges = clone(result.challenges); this.#connected = true;
      if (this.#identity && !this.#deleting) {
        const identity = await this.#client.getIdentity({token: this.#identity.token, signal});
        if (!current()) return false;
        const saved = {...identity, token: this.#identity.token};
        if (!validCompetitionIdentity(saved) || saved.playerId !== this.#identity.playerId) throw failure('protocol');
        this.#identity = saved; this.#identityInvalid = false; this.#store.setIdentity(saved);
      }
      return true;
    });
  }

  createPilot() {
    if (this.#phase === 'creating-pilot') return Promise.resolve(false);
    if (this.#identity || this.#deleting) return Promise.resolve(this.#reject('identity-exists'));
    return this.#perform('creating-pilot', async (signal, current) => {
      const identity = await this.#client.createIdentity({signal});
      if (!current()) return false;
      if (!validCompetitionIdentity(identity)) throw failure('protocol');
      this.#identity = clone(identity); this.#identityInvalid = false; this.#store.setIdentity(identity);
      return true;
    });
  }

  renewIdentity() {
    if (!this.#pilotReady()) return Promise.resolve(this.#reject('identity'));
    return this.#perform('renewing-identity', async (signal, current) => {
      const result = await this.#client.renewIdentity({token: this.#identity.token, signal});
      if (!current()) return false;
      const identity = {...result, token: this.#identity.token};
      if (!validCompetitionIdentity(identity) || identity.playerId !== this.#identity.playerId) throw failure('protocol');
      this.#identity = identity; this.#store.setIdentity(identity); return true;
    });
  }

  selectChallenge(challengeId) {
    if (!id(challengeId)) return Promise.resolve(this.#reject('challenge'));
    this.#selected = null; this.#board = null; this.#ghost = null;
    return this.#perform('loading-challenge', async (signal, current) => {
      const result = await this.#client.challenge({challengeId, signal});
      if (!current()) return false;
      if (result.challenge?.challengeId !== challengeId) throw failure('protocol');
      this.#syncTime(result.serverTime); this.#selected = clone(result.challenge);
      this.#challenges = this.#challenges.map(row => row.challengeId === challengeId ? clone(result.challenge) : row);
      if (!this.#compatible(this.#selected)) throw failure('rules');
      const board = await this.#client.leaderboard({challengeId, token: this.#pilotReady() ? this.#identity.token : undefined, signal});
      if (!current()) return false;
      this.#setBoard(board, challengeId); return true;
    });
  }
  #setBoard(board, challengeId) {
    if (board?.challengeId !== challengeId || !Array.isArray(board.entries) || board.entries.length > 50) throw failure('protocol');
    this.#board = {challengeId, entries: board.entries.map(entryView), self: entryView(board.self)};
  }
  refreshLeaderboard() {
    const challengeId = this.#selected?.challengeId;
    if (!challengeId) return Promise.resolve(this.#reject('challenge'));
    return this.#perform('loading-leaderboard', async (signal, current) => {
      const board = await this.#client.leaderboard({challengeId, token: this.#pilotReady() ? this.#identity.token : undefined, signal});
      if (!current()) return false;
      this.#setBoard(board, challengeId); return true;
    });
  }

  selectGhost(submissionId) {
    this.#ghost = null;
    if (submissionId === null) { this.cancel(); return Promise.resolve(true); }
    const selected = this.#selected, row = [...(this.#board?.entries || []), this.#board?.self].find(entry => entry?.submissionId === submissionId);
    if (!row?.ghostAvailable || !this.#compatible(selected)) return Promise.resolve(this.#reject('ghost-unavailable'));
    return this.#perform('loading-ghost', async (signal, current) => {
      const result = await this.#client.ghost({challengeId: selected.challengeId, submissionId, signal});
      if (!current()) return false;
      if (result.challengeId !== selected.challengeId || result.courseEventId !== selected.courseEventId || result.submissionId !== submissionId ||
          result.playerId !== row.playerId || result.contextKey !== selected.contextKey || result.rulesDigest !== selected.rulesDigest ||
          result.timeMs !== row.timeMs || !validGhost(result.ghost) || result.ghost.duration > 180 || result.ghost.frames.length > 3602 ||
          Math.round(result.ghost.duration * 1000) !== result.timeMs || !validSplitReference(result.splits, selected.contextKey) ||
          Math.abs(result.splits.duration - result.ghost.duration) > 1e-7) throw failure('rules');
      this.#ghost = {view: {submissionId, playerId: row.playerId, displayName: row.displayName, timeMs: row.timeMs},
        reference: freeze({ghost: clone(result.ghost), splits: clone(result.splits), displayName: row.displayName, time: result.ghost.duration})};
      return true;
    });
  }

  freezeRun() {
    if (!this.snapshot().canRun) { this.#reject('challenge'); return null; }
    const selected = this.#selected;
    const ticket = freeze({id: `attempt_${++this.#runCounter}`, challengeId: selected.challengeId, courseEventId: selected.courseEventId,
      contextKey: selected.contextKey, rulesSignature: selected.rulesSignature, reference: this.#ghost?.reference || null});
    this.#tickets.set(ticket, {playerId: this.#identity?.playerId || null, used: false});
    this.#latest = {id: ticket.id, challengeId: ticket.challengeId, courseEventId: ticket.courseEventId, status: 'running', receipt: null};
    this.#emit();
    return ticket;
  }

  finish(serialized, ticket) {
    const owned = ticket && this.#tickets.get(ticket);
    if (this.#disposed || !owned || owned.used || this.#latest?.id !== ticket.id || this.#deleting || owned.playerId && owned.playerId !== this.#identity?.playerId) {
      return this.#reject('capture');
    }
    if (serialized === null) {
      owned.used = true;
      if (this.#candidate?.ticket.id === ticket.id) this.#candidate = null;
      if (this.#latest?.id === ticket.id) this.#latest.status = 'ineligible';
      this.#error = null; this.#emit(); return false;
    }
    let replay;
    try { replay = parseTimeAttackReplay(serialized); } catch { return this.#reject('capture'); }
    const context = this.#context(ticket.courseEventId);
    if (replay.eventId !== ticket.courseEventId || replay.contextKey !== ticket.contextKey || replay.rulesSignature !== ticket.rulesSignature ||
        context?.key !== ticket.contextKey || context.timeAttack?.signature !== ticket.rulesSignature) return this.#reject('rules');
    owned.used = true;
    this.#candidate = {ticket, serialized, playerId: owned.playerId}; this.#receipt = null; this.#error = null;
    if (this.#latest?.id === ticket.id) this.#latest.status = this.#pending ? 'blocked' : 'candidate';
    this.#emit();
    return true;
  }

  submitLatest({candidateId} = {}) {
    if (this.#pending) return Promise.resolve(this.#reject('pending'));
    if (!this.#candidate) return Promise.resolve(this.#reject('capture'));
    if (candidateId !== undefined && candidateId !== this.#candidate.ticket.id) return Promise.resolve(this.#reject('capture'));
    if (!this.#pilotReady() || this.#candidate.playerId && this.#candidate.playerId !== this.#identity.playerId) return Promise.resolve(this.#reject('identity'));
    const candidate = this.#candidate;
    let pending;
    try { pending = {service: this.#service, playerId: this.#identity.playerId, challengeId: candidate.ticket.challengeId,
      courseEventId: candidate.ticket.courseEventId, serialized: candidate.serialized, key: this.#key()}; }
    catch { return Promise.resolve(this.#reject('protocol')); }
    this.#pendingPersisted = this.#store.setPending(pending);
    const accepted = this.#store.load().pending;
    if (!accepted || accepted.key !== pending.key || accepted.serialized !== pending.serialized) return Promise.resolve(this.#reject('protocol'));
    this.#pending = freeze(accepted); this.#pendingStatus = 'ready'; this.#candidate = null;
    this.#pendingAttemptId = candidate.ticket.id;
    if (this.#latest?.id === candidate.ticket.id) this.#latest.status = 'pending';
    return this.retryPending();
  }

  retryPending() {
    if (!this.#pending) return Promise.resolve(this.#reject('pending'));
    if (!this.#pilotReady() || this.#pending.service !== this.#service || this.#pending.playerId !== this.#identity.playerId) return Promise.resolve(this.#reject('identity'));
    const pending = this.#pending, token = this.#identity.token;
    return this.#perform('submitting', async (signal, current) => {
      const result = await this.#client.submitReplay({challengeId: pending.challengeId, serialized: pending.serialized,
        idempotencyKey: pending.key, token, signal});
      if (!current()) return false;
      const receipt = result?.receipt;
      if (receipt?.challengeId !== pending.challengeId || receipt.courseEventId !== pending.courseEventId || receipt.playerId !== pending.playerId ||
          !id(receipt.submissionId) || !Number.isFinite(receipt.time) || receipt.time <= 0 || receipt.time > 180 ||
          receipt.timeMs !== Math.round(receipt.time * 1000)) throw failure('protocol');
      this.#receipt = receiptView(receipt); this.#store.clearPending(pending.key);
      if (this.#latest?.id === this.#pendingAttemptId) { this.#latest.status = 'confirmed'; this.#latest.receipt = clone(this.#receipt); }
      this.#pending = null; this.#pendingStatus = null; this.#pendingPersisted = false; return true;
    });
  }

  discardPending({confirmed = false} = {}) {
    if (confirmed !== true) return this.#reject('confirmation');
    this.cancel();
    if (this.#pending) this.#store.clearPending(this.#pending.key);
    if (this.#latest?.id === this.#pendingAttemptId) this.#latest.status = 'discarded';
    else if (this.#latest?.id === this.#candidate?.ticket.id) this.#latest.status = 'candidate';
    this.#pendingAttemptId = null;
    this.#pending = null; this.#pendingStatus = null; this.#pendingPersisted = false; this.#error = null; this.#emit(); return true;
  }

  deleteProfile({confirmed = false} = {}) {
    if (confirmed !== true) return Promise.resolve(this.#reject('confirmation'));
    if (!this.#identity) return Promise.resolve(false);
    this.#deleting = true; this.#store.markDeleting();
    const token = this.#identity.token;
    return this.#perform('deleting-profile', async (signal, current) => {
      const result = await this.#client.deleteIdentity({token, signal});
      if (!current()) return false;
      if (result?.deleted !== true) throw failure('protocol');
      this.#store.clearConfirmedProfile(); this.#identity = null; this.#identityInvalid = false; this.#deleting = false;
      this.#pending = null; this.#pendingStatus = null; this.#pendingPersisted = false; this.#candidate = null; this.#receipt = null;
      this.#latest = null; this.#pendingAttemptId = null;
      this.#board = null; this.#ghost = null; this.#tickets = new WeakMap(); return true;
    });
  }
}
