import http from 'node:http';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { parseTimeAttackReplay, TIME_ATTACK_REPLAY_MAX_BYTES } from '../src/time-attack-replay.js';

const PUBLIC_ERRORS = Object.freeze({
  identity: [401, 'A valid bearer identity is required.', false],
  event: [404, 'The event is not available.', false],
  'ghost-unavailable': [404, 'The current verified ghost is unavailable.', false],
  'response-limit': [503, 'The service response exceeds its supported size.', false],
  route: [404, 'The route is not available.', false],
  origin: [403, 'The request origin is not allowed.', false],
  host: [403, 'The request host is not allowed.', false],
  schema: [422, 'The request has an unsupported structure.', false],
  json: [422, 'The replay is not valid JSON.', false],
  rules: [422, 'The replay does not match the event rules.', false],
  version: [422, 'The replay version is not supported.', false],
  input: [422, 'The replay contains invalid inputs.', false],
  'tick-order': [422, 'The replay inputs are incomplete or unordered.', false],
  recovery: [422, 'The replay uses an ineligible recovery.', false],
  checkpoints: [422, 'The replay does not follow the required checkpoints.', false],
  simulation: [422, 'The replay could not be reproduced consistently.', false],
  'trailing-ticks': [422, 'The replay continues after its first finish.', false],
  incomplete: [422, 'The replay does not complete the event.', false],
  limit: [422, 'The replay exceeds a simulation limit.', false],
  result: [422, 'The result is not eligible for this event.', false],
  'event-closed': [422, 'The event is not open for new submissions.', false],
  'idempotency-conflict': [409, 'That idempotency key belongs to a different replay.', false],
  'submission-pending': [409, 'That submission is still being verified. Retry the same key later.', true],
  'rate-limit': [429, 'The request quota is exhausted. Try again later.', true],
  'queue-full': [429, 'Verification capacity is full. Try again later.', true],
  'body-too-large': [413, 'The request body is too large.', false],
  'content-type': [415, 'Only uncompressed application/json is supported.', false],
  'request-timeout': [408, 'The total request deadline was exceeded.', true],
  'service-unavailable': [503, 'The local verification service is unavailable.', true],
});
class HttpFailure extends Error {
  constructor(code) { super(code); this.code = code; }
}
const fail = code => { throw new HttpFailure(code); };
const bounded = (value, min, max, name) => {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${name} must be between ${min} and ${max}.`);
  return value;
};
const jsonType = value => typeof value === 'string' && /^application\/json(?:\s*;\s*charset=utf-8)?\s*$/i.test(value);
const own = (object, key) => typeof key === 'string' && Object.hasOwn(object, key);

function header(req, name) {
  let count = 0;
  for (let i = 0; i < req.rawHeaders.length; i += 2) if (req.rawHeaders[i].toLowerCase() === name) count++;
  if (count > 1) fail(name === 'authorization' ? 'identity' : 'schema');
  return req.headers[name];
}

function abortable(promise, signal) {
  if (signal.aborted) return Promise.reject(new HttpFailure(signal.reason || 'service-unavailable'));
  return new Promise((resolve, reject) => {
    const abort = () => reject(new HttpFailure(signal.reason || 'service-unavailable'));
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(promise).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

function readBody(req, maxBytes, signal) {
  const length = header(req, 'content-length');
  if (length !== undefined && (!/^\d+$/.test(length) || Number(length) > maxBytes)) fail('body-too-large');
  if (signal.aborted) fail(signal.reason || 'service-unavailable');
  return new Promise((resolve, reject) => {
    let size = 0, chunks = [], finished = false;
    const clean = () => {
      req.removeListener('data', data); req.removeListener('end', end); req.removeListener('error', broken);
      req.removeListener('aborted', broken); signal.removeEventListener('abort', abort);
    };
    const finish = (error, result) => {
      if (finished) return; finished = true; clean(); chunks = [];
      if (error) { req.pause(); reject(error); } else resolve(result);
    };
    const data = chunk => {
      size += chunk.length;
      if (size > maxBytes) { finish(new HttpFailure('body-too-large')); return; }
      chunks.push(chunk);
    };
    const end = () => {
      try { finish(null, new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size))); }
      catch { finish(new HttpFailure('json')); }
    };
    const broken = () => finish(new HttpFailure('service-unavailable'));
    const abort = () => finish(new HttpFailure(signal.reason || 'service-unavailable'));
    req.on('data', data); req.once('end', end); req.once('error', broken); req.once('aborted', broken);
    signal.addEventListener('abort', abort, { once: true });
    req.resume();
  });
}

/** Local development transport. Authentication/quota checks precede parsing and CPU work.
 * server.close(callback) cancels requests, closes workers, then closes its owned store.
 * The CLI restricts listening to loopback; the default Host allowlist also rejects rebinding. */
export function createTimeAttackHttpServer({ store, pool, allowedOrigins = [],
  allowedHosts = ['localhost', '127.0.0.1', '[::1]'], now = Date.now,
  requestTimeoutMs = 5000, maxBodyBytes = TIME_ATTACK_REPLAY_MAX_BYTES,
  quotaWindowMs = 60000, requestsPerIp = 120, identitiesPerIp = 5, submissionsPerPlayer = 20,
  maxQuotaEntries = 1024, maxInFlight = 32, maxActiveRequests = 64 } = {}) {
  for (const method of ['assertServingReady', 'listEvents', 'getEvent', 'createIdentity', 'authenticate', 'lookupSubmission', 'commitVerified', 'leaderboard', 'close']) {
    if (typeof store?.[method] !== 'function') throw new TypeError('A complete service store is required.');
  }
  if (typeof pool?.verify !== 'function' || typeof pool?.close !== 'function' || typeof now !== 'function') throw new TypeError('A verifier pool and clock are required.');
  // Never expose an isolated legacy store or a pair with unresolved revocations.
  // This runs before constructing the HTTP listener; store operations keep the
  // same guard active for journal changes after startup.
  store.assertServingReady();
  bounded(requestTimeoutMs, 50, 30000, 'requestTimeoutMs'); bounded(maxBodyBytes, 1, TIME_ATTACK_REPLAY_MAX_BYTES, 'maxBodyBytes');
  bounded(quotaWindowMs, 100, 3600000, 'quotaWindowMs'); bounded(requestsPerIp, 1, 10000, 'requestsPerIp');
  bounded(identitiesPerIp, 1, 100, 'identitiesPerIp'); bounded(submissionsPerPlayer, 1, 1000, 'submissionsPerPlayer');
  bounded(maxQuotaEntries, 1, 10000, 'maxQuotaEntries'); bounded(maxInFlight, 1, 128, 'maxInFlight');
  bounded(maxActiveRequests, 1, 256, 'maxActiveRequests');
  if (!Array.isArray(allowedOrigins) || allowedOrigins.length > 32) throw new TypeError('An explicit bounded origin list is required.');
  const origins = new Set(allowedOrigins.map(origin => {
    if (typeof origin !== 'string' || origin.length > 512) throw new TypeError('Invalid origin.');
    if (origin === 'capacitor://localhost') return origin;
    let parsed; try { parsed = new URL(origin); } catch { throw new TypeError('Invalid origin.'); }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin || parsed.username || parsed.password || origin.includes('*')) throw new TypeError('Origins must be exact HTTP(S) origins.');
    return origin;
  }));
  if (!Array.isArray(allowedHosts) || !allowedHosts.length || allowedHosts.length > 32 ||
      allowedHosts.some(host => typeof host !== 'string' || host.length > 253 || !/^(?:[a-z0-9.-]+|\[::1\])$/i.test(host) || host.includes('*'))) throw new TypeError('An explicit bounded host list is required.');
  const hosts = new Set(allowedHosts.map(host => host.toLowerCase()));
  const quotas = new Map(), inFlight = new Map(), active = new Set();
  let closing = false, closePromise = null;

  function consume(key, limit) {
    const time = now();
    if (!Number.isSafeInteger(time) || time < 0) fail('service-unavailable');
    let entry = quotas.get(key);
    if (entry && time >= entry.until) { quotas.delete(key); entry = null; }
    if (!entry) {
      if (quotas.size >= maxQuotaEntries) for (const [candidate, saved] of quotas) if (time >= saved.until) quotas.delete(candidate);
      if (quotas.size >= maxQuotaEntries) fail('rate-limit');
      entry = { count: 0, until: time + quotaWindowMs }; quotas.set(key, entry);
    }
    if (entry.count >= limit) fail('rate-limit');
    entry.count++;
  }

  function bearer(req, optional = false) {
    const authorization = header(req, 'authorization');
    if (authorization === undefined && optional) return null;
    const match = typeof authorization === 'string' && /^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(authorization);
    if (!match) fail('identity');
    return match[1];
  }

  function authenticate(req, optional = false) {
    const token = bearer(req, optional);
    if (token === null) return null;
    const identity = store.authenticate(token); if (!identity) fail('identity');
    return identity;
  }

  function send(res, status, body, extra = {}, maxBytes = 64 * 1024) {
    if (res.destroyed || res.writableEnded) return;
    const encoded = status === 204 ? undefined : JSON.stringify(body);
    if (encoded !== undefined && Buffer.byteLength(encoded) > maxBytes) fail('response-limit');
    // Closing each local development response bounds unread bodies and idle peers.
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', Connection: 'close', ...extra });
    res.end(encoded);
  }

  function sendError(res, failure) {
    let code = failure?.code;
    if (['worker-error', 'worker-protocol', 'timeout', 'closed', 'cancelled', 'configuration'].includes(code) || !own(PUBLIC_ERRORS, code)) code = 'service-unavailable';
    const [status, message, retryable] = PUBLIC_ERRORS[code];
    send(res, status, { error: { code, message, retryable } }, status === 429 ? { 'Retry-After': String(code === 'rate-limit' ? Math.ceil(quotaWindowMs / 1000) : 1) } : {});
  }

  async function route(req, res, context) {
    const { signal, ensure } = context;
    if (typeof req.url !== 'string' || req.url.length > 1024 || !req.url.startsWith('/') || req.url.startsWith('//')) fail('route');
    const url = new URL(req.url, 'http://localhost');
    const submission = /^\/v1\/events\/([A-Za-z0-9_-]{1,80})\/submissions$/.exec(url.pathname);
    const challenge = /^\/v2\/challenges\/([A-Za-z0-9_-]{1,80})(?:\/(leaderboard|submissions|ghosts)(?:\/([A-Za-z0-9_-]{1,80}))?)?$/.exec(url.pathname);
    const v2simple = ['/v2/identities', '/v2/identity', '/v2/identity/renew', '/v2/challenges'].includes(url.pathname);
    const leaderboard = /^\/v1\/events\/([A-Za-z0-9_-]{1,80})\/leaderboard$/.exec(url.pathname);
    if (req.method === 'OPTIONS') {
      if (!['/v1/health', '/v1/events', '/v1/identities'].includes(url.pathname) && !submission && !leaderboard && !challenge && !v2simple) fail('route');
      const method = header(req, 'access-control-request-method');
      if (method && !['GET', 'POST', 'DELETE'].includes(method)) fail('origin');
      const requested = header(req, 'access-control-request-headers');
      if (requested && requested.split(',').some(name => !['authorization', 'content-type', 'idempotency-key'].includes(name.trim().toLowerCase()))) fail('origin');
      send(res, 204, null, { 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Idempotency-Key' }); return;
    }
    if (req.method === 'GET' && url.pathname === '/v1/health') { send(res, 200, { status: 'ok', mode: 'local-development' }); return; }
    if (req.method === 'GET' && url.pathname === '/v1/events') { const events = store.listEvents(); ensure(); send(res, 200, { events }); return; }
    if (req.method === 'POST' && ['/v1/identities', '/v2/identities'].includes(url.pathname)) {
      consume(`identity:${context.ip}`, identitiesPerIp);
      if (![undefined, 'identity'].includes(header(req, 'content-encoding'))) fail('content-type');
      const body = await readBody(req, Math.min(1024, maxBodyBytes), signal); ensure();
      if (body.trim()) {
        if (!jsonType(header(req, 'content-type'))) fail('content-type');
        let parsed; try { parsed = JSON.parse(body); } catch { fail('schema'); }
        if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object' || Object.keys(parsed).length) fail('schema');
      }
      const identity = store.createIdentity(); ensure(); send(res, 201, identity); return;
    }
    if (v2simple || challenge) {
      if (typeof store.listChallenges !== 'function') fail('route');
      if (url.search && !(challenge?.[2] === 'leaderboard' && req.method === 'GET')) fail('schema');
      if (url.pathname === '/v2/identity' && req.method === 'GET') { send(res, 200, authenticate(req)); return; }
      if ((url.pathname === '/v2/identity/renew' && req.method === 'POST') || (url.pathname === '/v2/identity' && req.method === 'DELETE')) {
        const token = bearer(req);
        const body = await readBody(req, Math.min(1024, maxBodyBytes), signal); ensure();
        if (![undefined, 'identity'].includes(header(req, 'content-encoding'))) fail('content-type');
        if (body.trim()) {
          if (!jsonType(header(req, 'content-type'))) fail('content-type');
          let parsed; try { parsed = JSON.parse(body); } catch { fail('schema'); }
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length) fail('schema');
        }
        const result = req.method === 'DELETE' ? store.deleteIdentity(token) : store.renewIdentity(token);
        ensure(); send(res, 200, result); return;
      }
      if (url.pathname === '/v2/challenges' && req.method === 'GET') { send(res, 200, store.listChallenges()); return; }
      if (!challenge) fail('route');
      const challengeId = challenge[1], operation = challenge[2], submissionId = challenge[3];
      const event = store.getChallenge(challengeId); if (!event) fail('event');
      if (req.method === 'GET' && !operation) { send(res, 200, { serverTime: now(), challenge: event }); return; }
      if (req.method === 'GET' && operation === 'leaderboard' && !submissionId) {
        const identity = authenticate(req, true), values = url.searchParams.getAll('limit');
        if ([...url.searchParams.keys()].some(key => key !== 'limit') || values.length > 1 || values.length && !/^(?:[1-9]|[1-4][0-9]|50)$/.test(values[0])) fail('schema');
        send(res, 200, store.challengeLeaderboard(challengeId, { limit: values.length ? Number(values[0]) : 20, playerId: identity?.playerId || null })); return;
      }
      if (req.method === 'GET' && operation === 'ghosts' && submissionId) {
        send(res, 200, store.ghost(challengeId, submissionId), {}, 2 * 1024 * 1024); return;
      }
      if (req.method !== 'POST' || operation !== 'submissions' || submissionId) fail('route');
      const identity = authenticate(req);
      consume(`player:${identity.playerId}`, submissionsPerPlayer);
      const idempotencyKey = header(req, 'idempotency-key');
      if (typeof idempotencyKey !== 'string' || !/^[A-Za-z0-9_-]{16,80}$/.test(idempotencyKey)) fail('schema');
      if (!jsonType(header(req, 'content-type')) || ![undefined, 'identity'].includes(header(req, 'content-encoding'))) fail('content-type');
      const body = await readBody(req, maxBodyBytes, signal); ensure();
      const replay = parseTimeAttackReplay(body);
      if (replay.eventId !== event.courseEventId || replay.contextKey !== event.contextKey || replay.rulesSignature !== event.rulesSignature) fail('rules');
      const canonical = JSON.stringify(replay), replayHash = createHash('sha256').update(canonical).digest('hex');
      const receipt = store.lookupChallengeSubmission({ challengeId, playerId: identity.playerId, idempotencyKey, replayHash }); ensure();
      if (receipt) { send(res, 200, { receipt }); return; }
      if (!store.getChallenge(challengeId)?.open) fail('event-closed');
      authenticate(req);
      const key = `${identity.playerId}:${idempotencyKey}`, binding = `${challengeId}:${replayHash}`, pending = inFlight.get(key);
      if (pending) fail(pending === binding ? 'submission-pending' : 'idempotency-conflict');
      if (inFlight.size >= maxInFlight) fail('queue-full');
      inFlight.set(key, binding);
      try {
        const result = await abortable(pool.verify(canonical, { signal }), signal); ensure();
        if (result?.eventId !== event.courseEventId || result.contextKey !== replay.contextKey || result.rulesSignature !== replay.rulesSignature ||
            result.status !== 'verified-offline' || result.authority !== 'resimulated-inputs') fail('result');
        const committed = store.commitChallengeVerified({ challengeId, playerId: identity.playerId, idempotencyKey, replayHash, result });
        ensure(); send(res, 201, { receipt: committed });
      } finally { inFlight.delete(key); }
      return;
    }
    if (req.method === 'GET' && leaderboard) {
      const identity = authenticate(req, true), eventId = leaderboard[1];
      if (!store.getEvent(eventId)) fail('event');
      const values = url.searchParams.getAll('limit');
      if (values.length > 1 || values.length && !/^(?:[1-9]|[1-4][0-9]|50)$/.test(values[0])) fail('schema');
      const board = store.leaderboard(eventId, { limit: values.length ? Number(values[0]) : 20, playerId: identity?.playerId || null });
      ensure(); send(res, 200, board); return;
    }
    if (req.method !== 'POST' || !submission) fail('route');
    const identity = authenticate(req), eventId = submission[1], event = store.getEvent(eventId);
    if (!event) fail('event');
    consume(`player:${identity.playerId}`, submissionsPerPlayer);
    const idempotencyKey = header(req, 'idempotency-key');
    if (typeof idempotencyKey !== 'string' || !/^[A-Za-z0-9_-]{16,80}$/.test(idempotencyKey)) fail('schema');
    if (!jsonType(header(req, 'content-type')) || ![undefined, 'identity'].includes(header(req, 'content-encoding'))) fail('content-type');
    const body = await readBody(req, maxBodyBytes, signal); ensure();
    const replay = parseTimeAttackReplay(body);
    if (replay.eventId !== eventId || replay.contextKey !== event.contextKey) fail('rules');
    const canonical = JSON.stringify(replay), replayHash = createHash('sha256').update(canonical).digest('hex');
    const receipt = store.lookupSubmission({ challengeId: eventId, playerId: identity.playerId, idempotencyKey, replayHash }); ensure();
    if (receipt) { send(res, 200, { receipt }); return; }
    if (!store.getEvent(eventId)?.open) fail('event-closed');
    authenticate(req); // A slow body must not outlive its identity before consuming CPU.
    const key = `${identity.playerId}:${idempotencyKey}`, binding = `${eventId}:${replayHash}`, pending = inFlight.get(key);
    if (pending) fail(pending === binding ? 'submission-pending' : 'idempotency-conflict');
    if (inFlight.size >= maxInFlight) fail('queue-full');
    inFlight.set(key, binding);
    try {
      ensure();
      const result = await abortable(pool.verify(canonical, { signal }), signal); ensure();
      if (result?.eventId !== eventId || result.contextKey !== replay.contextKey || result.rulesSignature !== replay.rulesSignature ||
          result.status !== 'verified-offline' || result.authority !== 'resimulated-inputs') fail('result');
      const committed = store.commitVerified({ playerId: identity.playerId, idempotencyKey, replayHash, result });
      ensure(); send(res, 201, { receipt: committed });
    } finally { inFlight.delete(key); }
  }

  const server = http.createServer({ maxHeaderSize: 8192, headersTimeout: requestTimeoutMs,
    // Body/queue/worker share the explicit controller deadline below. Keep the
    // native read timeout as a later backstop, without racing that JSON response.
    requestTimeout: requestTimeoutMs + 1000, connectionsCheckingInterval: Math.min(1000, requestTimeoutMs), keepAliveTimeout: 1000 }, async (req, res) => {
    let context = null;
    try {
      const rawHost = header(req, 'host');
      if (typeof rawHost !== 'string' || rawHost.length > 260) fail('host');
      const hostMatch = /^(\[::1\]|[a-z0-9.-]+)(?::([0-9]{1,5}))?$/i.exec(rawHost);
      if (!hostMatch || !hosts.has(hostMatch[1].toLowerCase()) || hostMatch[2] && (Number(hostMatch[2]) < 1 || Number(hostMatch[2]) > 65535)) fail('host');
      const origin = header(req, 'origin');
      if (origin !== undefined) {
        if (typeof origin !== 'string' || !origins.has(origin)) fail('origin');
        res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin');
      }
      if (closing) fail('service-unavailable');
      if (active.size >= maxActiveRequests) fail('queue-full');
      const ip = req.socket.remoteAddress || 'unknown'; consume(`ip:${ip}`, requestsPerIp);
      const controller = new AbortController(), deadline = performance.now() + requestTimeoutMs;
      context = { controller, signal: controller.signal, ip, timer: null, disconnected: null,
        ensure() {
          if (performance.now() >= deadline && !controller.signal.aborted) controller.abort('request-timeout');
          if (controller.signal.aborted) fail(controller.signal.reason || 'service-unavailable');
        } };
      context.timer = setTimeout(() => controller.abort('request-timeout'), requestTimeoutMs);
      context.disconnected = () => { if (!res.writableEnded) controller.abort('service-unavailable'); };
      req.once('aborted', context.disconnected); res.once('close', context.disconnected);
      active.add(context); await route(req, res, context);
    } catch (failure) { sendError(res, failure); }
    finally {
      if (context) {
        clearTimeout(context.timer); req.removeListener('aborted', context.disconnected);
        res.removeListener('close', context.disconnected); active.delete(context);
      }
    }
  });
  server.maxConnections = maxActiveRequests;
  server.maxRequestsPerSocket = 100;
  server.on('checkContinue', (_req, res) => sendError(res, new HttpFailure('schema')));
  server.on('checkExpectation', (_req, res) => sendError(res, new HttpFailure('schema')));
  server.on('upgrade', (_req, socket) => socket.destroy());
  server.on('clientError', (failure, socket) => {
    if (!socket.writable) return;
    const timedOut = failure?.code === 'ERR_HTTP_REQUEST_TIMEOUT', code = timedOut ? 'request-timeout' : 'schema';
    const [, message, retryable] = PUBLIC_ERRORS[code], body = JSON.stringify({ error: { code, message, retryable } });
    socket.end(`HTTP/1.1 ${timedOut ? '408 Request Timeout' : '400 Bad Request'}\r\nConnection: close\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
  });
  server.timeAttackStats = () => ({ activeRequests: active.size, inFlight: inFlight.size, quotaEntries: quotas.size, closing });
  const nativeClose = server.close.bind(server);
  server.close = callback => {
    if (!closePromise) {
      closing = true;
      for (const context of active) context.controller.abort('service-unavailable');
      const stopped = new Promise(resolve => {
        nativeClose(() => resolve()); server.closeIdleConnections();
        setImmediate(() => server.closeAllConnections());
      });
      closePromise = Promise.allSettled([stopped, Promise.resolve().then(() => pool.close())]).then(results => {
        try { store.close(); } catch { throw new Error('Local service shutdown failed.'); }
        if (results.some(result => result.status === 'rejected')) throw new Error('Local service shutdown failed.');
      });
      // Callback-free shutdown still observes failures instead of an unhandled rejection.
      closePromise.catch(() => undefined);
    }
    if (typeof callback === 'function') closePromise.then(() => callback(), () => callback(new Error('Local service shutdown failed.')));
    return server;
  };
  return server;
}
