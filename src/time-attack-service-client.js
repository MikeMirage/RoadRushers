import { parseTimeAttackReplay } from './time-attack-replay.js';
import { validGhost } from './ghost.js';
import { validSplitReference } from './time-attack-splits.js';

export const TIME_ATTACK_SERVICE_MAX_RESPONSE_BYTES = 64 * 1024;
export const TIME_ATTACK_SERVICE_MAX_GHOST_BYTES = 2 * 1024 * 1024;
const ID = /^[A-Za-z0-9_-]{1,80}$/;
const TOKEN = /^[A-Za-z0-9_-]{32,256}$/;
const KEY = /^[A-Za-z0-9_-]{16,80}$/;
const messages = Object.freeze({
  configuration: 'La dirección o configuración del servicio no es válida.',
  request: 'La solicitud de diagnóstico no es válida.',
  token: 'Hace falta una identidad válida para esta solicitud.',
  replay: 'La captura no es válida para esta prueba.',
  protocol: 'El servicio devolvió una respuesta no válida.',
  'response-limit': 'La respuesta supera el tamaño permitido.',
  network: 'No se pudo contactar con el servicio. Puedes reintentar manualmente.',
  timeout: 'Se agotó el tiempo de espera. Puedes reintentar con la misma clave.',
  cancelled: 'Solicitud cancelada. El resultado remoto puede seguir pendiente.',
  identity: 'La identidad no está disponible o ha caducado.',
  event: 'La prueba no está disponible.',
  'ghost-unavailable': 'El fantasma de esta marca ya no está disponible.',
  'event-closed': 'La prueba ya no admite resultados.',
  rules: 'La captura no coincide con las reglas de esta prueba.',
  result: 'El servicio no aceptó el resultado de la captura.',
  'idempotency-conflict': 'La clave de envío ya corresponde a otra captura.',
  'submission-pending': 'El envío sigue en proceso. Reintenta manualmente con la misma clave.',
  'rate-limit': 'Se ha alcanzado el límite de solicitudes. Reintenta más tarde.',
  'queue-full': 'El verificador está ocupado. Reintenta más tarde.',
  'service-unavailable': 'El verificador no está disponible. Reintenta más tarde.',
  'request-timeout': 'El servicio agotó su plazo. Reintenta con la misma clave.',
  route: 'La ruta del servicio no está disponible.',
  origin: 'El servicio no permite conectar desde esta página.',
  host: 'El servicio no permite este destino de conexión.',
  schema: 'La captura tiene una estructura no admitida.',
  json: 'La captura no contiene un JSON válido.',
  version: 'La versión de esta captura ya no es compatible.',
  input: 'La captura contiene controles no válidos.',
  'tick-order': 'La captura contiene pasos incompletos o desordenados.',
  recovery: 'La captura contiene una recuperación no permitida.',
  checkpoints: 'La captura no recorre los controles obligatorios.',
  simulation: 'El verificador no pudo reproducir la captura.',
  'trailing-ticks': 'La captura continúa después de su primera llegada.',
  incomplete: 'La captura no completa la prueba.',
  limit: 'La captura supera un límite de simulación.',
  'body-too-large': 'La captura supera el tamaño permitido por el servicio.',
  'content-type': 'El servicio requiere una captura JSON sin compresión.',
  http: 'El servicio rechazó la solicitud de diagnóstico.',
});
const serverCodes = new Set(['ghost-unavailable', 'response-limit', 'identity', 'event', 'route', 'origin', 'host', 'schema', 'json', 'rules', 'version', 'input',
  'tick-order', 'recovery', 'checkpoints', 'simulation', 'trailing-ticks', 'incomplete', 'limit', 'result', 'event-closed',
  'idempotency-conflict', 'submission-pending', 'rate-limit', 'queue-full', 'body-too-large', 'content-type', 'request-timeout', 'service-unavailable']);

export class TimeAttackServiceError extends Error {
  constructor(code, { status = 0, retryable = false } = {}) {
    super(messages[code] || messages.http);
    this.name = 'TimeAttackServiceError'; this.code = Object.hasOwn(messages, code) ? code : 'http';
    this.status = status; this.retryable = retryable;
  }
}
const fail = code => { throw new TimeAttackServiceError(code); };
const integer = value => Number.isSafeInteger(value) && value >= 0;
const text = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value);
const id = value => typeof value === 'string' && ID.test(value);
const shape = (value, keys) => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

export function normalizeTimeAttackServiceURL(baseURL) {
  let url;
  try { url = new URL(baseURL); } catch { fail('configuration'); }
  const loopback = url.hostname === 'localhost' || url.hostname === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(url.hostname);
  if (url.username || url.password || url.search || url.hash || !['/', '/v1', '/v1/'].includes(url.pathname) ||
      !(url.protocol === 'https:' || url.protocol === 'http:' && loopback)) fail('configuration');
  return `${url.origin}/v1/`;
}

/** Call once when a new capture/identity is selected. Reuse the returned key on manual retry. */
export function createTimeAttackSubmissionKey(crypto = globalThis.crypto) {
  if (!crypto || typeof crypto.getRandomValues !== 'function') fail('configuration');
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return `capture_${Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('')}`;
}

function identity(value) {
  return shape(value, ['playerId', 'displayName', 'token', 'expiresAt']) && id(value.playerId) && text(value.displayName, 80) &&
    typeof value.token === 'string' && TOKEN.test(value.token) && integer(value.expiresAt);
}
function event(value) {
  return shape(value, ['eventId', 'name', 'contextKey', 'opensAt', 'closesAt', 'open']) && id(value.eventId) && text(value.name, 160) &&
    text(value.contextKey, 180) && integer(value.opensAt) && integer(value.closesAt) && value.closesAt > value.opensAt && typeof value.open === 'boolean';
}
function entry(value) {
  return shape(value, ['rank', 'playerId', 'displayName', 'timeMs', 'receivedAt']) && Number.isSafeInteger(value.rank) && value.rank >= 1 &&
    id(value.playerId) && text(value.displayName, 80) && integer(value.timeMs) && value.timeMs >= 1 && integer(value.receivedAt);
}
function receipt(value, eventId) {
  return shape(value, ['submissionId', 'eventId', 'playerId', 'time', 'timeMs', 'improved', 'receivedAt']) &&
    id(value.submissionId) && value.eventId === eventId && id(value.playerId) && Number.isFinite(value.time) && value.time > 0 && value.time <= 180 &&
    integer(value.timeMs) && value.timeMs >= 1 && value.timeMs === Math.round(value.time * 1000) && typeof value.improved === 'boolean' && integer(value.receivedAt);
}

/** No request, token retention, local result mutation or automatic retries. */
export class TimeAttackServiceClient {
  #baseURL; #fetch; #timeoutMs;
  constructor({ baseURL, fetch = globalThis.fetch, timeoutMs = 10000 } = {}) {
    this.#baseURL = normalizeTimeAttackServiceURL(baseURL);
    if (typeof fetch !== 'function' || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) fail('configuration');
    this.#fetch = fetch; this.#timeoutMs = timeoutMs;
  }
  get baseURL() { return this.#baseURL; }

  async _request(route, { method = 'GET', body, token, signal, idempotencyKey, valid, statuses = [200], maxResponseBytes = TIME_ATTACK_SERVICE_MAX_RESPONSE_BYTES } = {}) {
    if (token !== undefined && (typeof token !== 'string' || !TOKEN.test(token))) fail('token');
    if (signal && (typeof signal.aborted !== 'boolean' || typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) fail('request');
    if (signal?.aborted) fail('cancelled');
    const controller = new AbortController(); let reader, timer, rejectCancelled;
    const cancelled = new Promise((_, reject) => { rejectCancelled = reject; });
    const abort = code => {
      rejectCancelled(new TimeAttackServiceError(code, { retryable: code === 'timeout' }));
      controller.abort();
      if (reader) reader.cancel().catch(() => {});
    };
    const onAbort = () => abort('cancelled');
    signal?.addEventListener('abort', onAbort, { once: true });
    timer = setTimeout(() => abort('timeout'), this.#timeoutMs);
    const operation = async () => {
      const headers = { Accept: 'application/json' };
      if (token !== undefined) headers.Authorization = `Bearer ${token}`;
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      if (idempotencyKey !== undefined) headers['Idempotency-Key'] = idempotencyKey;
      const fetch = this.#fetch;
      const response = await fetch(new URL(route, this.#baseURL).href, {
        method, headers, body, signal: controller.signal, credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer', mode: 'cors',
      });
      if (controller.signal.aborted) fail('cancelled');
      if (typeof response.body?.getReader !== 'function') fail('protocol');
      reader = response.body.getReader();
      if (!Number.isInteger(response.status) || response.status < 100 || response.status > 599 || response.redirected ||
          !/^application\/json(?:\s*;|$)/i.test(response.headers?.get('content-type') || '')) fail('protocol');
      const length = response.headers.get('content-length');
      if (length && /^\d+$/.test(length) && Number(length) > maxResponseBytes) fail('response-limit');
      const chunks = []; let bytes = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (controller.signal.aborted) fail('cancelled');
          if (done) break;
          if (!(value instanceof Uint8Array)) fail('protocol');
          bytes += value.byteLength;
          if (bytes > maxResponseBytes) { reader.cancel().catch(() => {}); fail('response-limit'); }
          chunks.push(value);
        }
      } finally { reader.releaseLock(); reader = null; }
      const data = new Uint8Array(bytes); let offset = 0;
      for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
      let json;
      try { json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)); } catch { fail('protocol'); }
      if (response.status < 200 || response.status >= 300) {
        if (!shape(json, ['error']) || !shape(json.error, ['code', 'message', 'retryable']) || !text(json.error.code, 80) ||
            !text(json.error.message, 1024) || typeof json.error.retryable !== 'boolean') fail('protocol');
        const code = serverCodes.has(json.error.code) ? json.error.code : 'http';
        throw new TimeAttackServiceError(code, { status: response.status,
          retryable: json.error.retryable && [408, 409, 429, 503].includes(response.status) });
      }
      if (!statuses.includes(response.status) || !valid(json)) fail('protocol');
      return json;
    };
    try { return await Promise.race([operation(), cancelled]); }
    catch (error) {
      controller.abort();
      if (reader) reader.cancel().catch(() => {});
      if (error instanceof TimeAttackServiceError) throw error;
      throw new TimeAttackServiceError('network', { retryable: true });
    }
    finally { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
  }

  createIdentity({ signal } = {}) {
    return this._request('identities', { method: 'POST', body: '{}', signal, valid: identity, statuses: [201] });
  }
  listEvents({ signal } = {}) {
    return this._request('events', { signal, valid: value => shape(value, ['events']) && Array.isArray(value.events) &&
      value.events.length <= 128 && value.events.every(event) && new Set(value.events.map(row => row.eventId)).size === value.events.length });
  }
  async leaderboard({ eventId, limit = 20, token, signal } = {}) {
    if (!id(eventId) || !Number.isInteger(limit) || limit < 1 || limit > 50) fail('request');
    return this._request(`events/${encodeURIComponent(eventId)}/leaderboard?limit=${limit}`, { token, signal,
      valid: value => shape(value, ['eventId', 'entries', 'self']) && value.eventId === eventId && Array.isArray(value.entries) &&
        value.entries.length <= limit && value.entries.every(entry) && new Set(value.entries.map(row => row.playerId)).size === value.entries.length && (value.self === null || entry(value.self)) });
  }
  async submitReplay({ eventId, serialized, idempotencyKey, token, signal } = {}) {
    if (!id(eventId) || typeof idempotencyKey !== 'string' || !KEY.test(idempotencyKey)) fail('request');
    if (typeof token !== 'string' || !TOKEN.test(token)) fail('token');
    let record;
    try { record = parseTimeAttackReplay(serialized); } catch { fail('replay'); }
    if (record.eventId !== eventId) fail('replay');
    return this._request(`events/${encodeURIComponent(eventId)}/submissions`, { method: 'POST', body: JSON.stringify(record), token, signal,
      // Pass the exact key through the same bounded transport; retries are caller-owned.
      idempotencyKey, valid: value => shape(value, ['receipt']) && receipt(value.receipt, eventId), statuses: [200, 201] });
  }
}


const publicIdentity = value => shape(value, ['playerId', 'displayName', 'expiresAt']) && id(value.playerId) && text(value.displayName, 80) && integer(value.expiresAt);
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const challengeKeys = ['challengeId', 'courseEventId', 'name', 'contextKey', 'rulesDigest', 'opensAt', 'closesAt', 'open'];
const challengeDTO = (value, detail = false) => shape(value, detail ? [...challengeKeys, 'rulesSignature'] : challengeKeys) &&
  id(value.challengeId) && id(value.courseEventId) && text(value.name, 160) && text(value.contextKey, 180) && digest(value.rulesDigest) &&
  integer(value.opensAt) && integer(value.closesAt) && value.closesAt > value.opensAt && typeof value.open === 'boolean' &&
  (!detail || text(value.rulesSignature, 16000));
const competitiveEntry = value => shape(value, ['rank', 'playerId', 'displayName', 'timeMs', 'receivedAt', 'submissionId', 'ghostAvailable']) &&
  id(value.submissionId) && typeof value.ghostAvailable === 'boolean' && entry(Object.fromEntries(['rank', 'playerId', 'displayName', 'timeMs', 'receivedAt'].map(key => [key, value[key]])));
const requiredToken = token => { if (typeof token !== 'string' || !TOKEN.test(token)) fail('token'); return token; };
const challengePath = challengeId => { if (!id(challengeId)) fail('request'); return `../v2/challenges/${encodeURIComponent(challengeId)}`; };

export function normalizeTimeAttackCompetitionURL(baseURL) {
  let url; try { url = new URL(baseURL); } catch { fail('configuration'); }
  if (!['/', '/v2', '/v2/'].includes(url.pathname)) fail('configuration');
  url.pathname = '/';
  const normalized = new URL(normalizeTimeAttackServiceURL(url.href));
  normalized.pathname = '/v2/';
  return normalized.href;
}

/** Product transport only: no automatic connection, pilot creation, retention or retries. */
export class TimeAttackCompetitionClient extends TimeAttackServiceClient {
  constructor({ baseURL, ...options } = {}) {
    const normalized = new URL(normalizeTimeAttackCompetitionURL(baseURL));
    normalized.pathname = '/';
    super({ ...options, baseURL: normalized.href });
  }
  get baseURL() {
    const normalized = new URL(super.baseURL);
    normalized.pathname = '/v2/';
    return normalized.href;
  }

  createIdentity({ signal } = {}) {
    return this._request('../v2/identities', { method: 'POST', body: '{}', signal, valid: identity, statuses: [201] });
  }
  getIdentity({ token, signal } = {}) {
    return this._request('../v2/identity', { token: requiredToken(token), signal, valid: publicIdentity });
  }
  renewIdentity({ token, signal } = {}) {
    return this._request('../v2/identity/renew', { method: 'POST', body: '{}', token: requiredToken(token), signal, valid: publicIdentity });
  }
  deleteIdentity({ token, signal } = {}) {
    return this._request('../v2/identity', { method: 'DELETE', token: requiredToken(token), signal,
      valid: value => shape(value, ['deleted']) && value.deleted === true });
  }
  listChallenges({ signal } = {}) {
    return this._request('../v2/challenges', { signal, valid: value => shape(value, ['serverTime', 'challenges']) && integer(value.serverTime) &&
      Array.isArray(value.challenges) && value.challenges.length <= 64 && value.challenges.every(row => challengeDTO(row)) &&
      new Set(value.challenges.map(row => row.challengeId)).size === value.challenges.length });
  }
  challenge({ challengeId, signal } = {}) {
    return this._request(challengePath(challengeId), { signal, valid: value => shape(value, ['serverTime', 'challenge']) && integer(value.serverTime) &&
      challengeDTO(value.challenge, true) && value.challenge.challengeId === challengeId });
  }
  leaderboard({ challengeId, limit = 20, token, signal } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) fail('request');
    return this._request(`${challengePath(challengeId)}/leaderboard?limit=${limit}`, { token, signal, valid: value =>
      shape(value, ['challengeId', 'entries', 'self']) && value.challengeId === challengeId && Array.isArray(value.entries) &&
      value.entries.length <= limit && value.entries.every(competitiveEntry) && new Set(value.entries.map(row => row.playerId)).size === value.entries.length &&
      (value.self === null || competitiveEntry(value.self)) });
  }
  submitReplay({ challengeId, serialized, idempotencyKey, token, signal } = {}) {
    const route = challengePath(challengeId);
    if (typeof idempotencyKey !== 'string' || !KEY.test(idempotencyKey)) fail('request');
    requiredToken(token);
    let replay; try { replay = parseTimeAttackReplay(serialized); } catch { fail('replay'); }
    return this._request(`${route}/submissions`, { method: 'POST', body: JSON.stringify(replay), idempotencyKey, token, signal, statuses: [200, 201],
      valid: value => {
        if (!shape(value, ['receipt'])) return false;
        const row = value.receipt;
        if (!shape(row, ['submissionId', 'challengeId', 'courseEventId', 'playerId', 'time', 'timeMs', 'improved', 'receivedAt']) ||
            row.challengeId !== challengeId || row.courseEventId !== replay.eventId) return false;
        return receipt({ submissionId: row.submissionId, eventId: row.courseEventId, playerId: row.playerId,
          time: row.time, timeMs: row.timeMs, improved: row.improved, receivedAt: row.receivedAt }, replay.eventId);
      } });
  }
  ghost({ challengeId, submissionId, signal } = {}) {
    if (!id(submissionId)) fail('request');
    return this._request(`${challengePath(challengeId)}/ghosts/${encodeURIComponent(submissionId)}`, { signal, maxResponseBytes: TIME_ATTACK_SERVICE_MAX_GHOST_BYTES,
      valid: value => shape(value, ['challengeId', 'courseEventId', 'submissionId', 'playerId', 'contextKey', 'rulesDigest', 'timeMs', 'ghost', 'splits']) &&
        value.challengeId === challengeId && value.submissionId === submissionId && id(value.courseEventId) && id(value.playerId) &&
        text(value.contextKey, 180) && digest(value.rulesDigest) && integer(value.timeMs) && value.timeMs >= 1 && value.timeMs <= 180000 &&
        shape(value.ghost, ['version', 'duration', 'frames']) && validGhost(value.ghost) && value.ghost.duration <= 180 && value.ghost.frames.length <= 3602 &&
        shape(value.splits, ['version', 'contextKey', 'gates', 'times', 'duration']) && validSplitReference(value.splits, value.contextKey) &&
        Math.abs(value.splits.duration - value.ghost.duration) <= 1e-7 && Math.round(value.ghost.duration * 1000) === value.timeMs });
  }
}
