import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createTimeAttackHttpServer } from '../server/time-attack-http.mjs';
import { TimeAttackReplayRecorder } from '../src/time-attack-replay.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';

const eventId = TIME_ATTACK_EVENTS[0].id, settings = createTimeAttackSettings(eventId);
const context = timeAttackContext(eventId, settings, { length: 500, config: settings.track });
const token = 'a'.repeat(43), anotherToken = 'b'.repeat(43);
const submissionPath = `/v1/events/${eventId}/submissions`, boardPath = `/v1/events/${eventId}/leaderboard`;
function replay(steer = 0) {
  const recorder = new TimeAttackReplayRecorder({ eventId, contextKey: context.key, rulesSignature: context.timeAttack.signature });
  recorder.record({ steer }); return recorder.serialize();
}
const authHeaders = (key = 'attempt_00000001', identity = token) => ({ Authorization: `Bearer ${identity}`,
  'Idempotency-Key': key, 'Content-Type': 'application/json' });
const domain = code => Object.assign(new Error('secret-internal-detail'), { code });

// Transport-only fakes. They intentionally do not establish replay validity or
// database atomicity; the root integration test uses the real worker and store.
async function harness(t, options = {}) {
  const clock = { value: 100000 }, receipts = new Map(), shutdownOrder = [];
  const event = { eventId, name: 'Local test event', contextKey: context.key, opensAt: 0, closesAt: 1000000 };
  const result = { status: 'verified-offline', authority: 'resimulated-inputs', eventId, contextKey: context.key,
    rulesSignature: context.timeAttack.signature, time: 25, ticks: 3000 };
  const store = {
    identities: 0, commits: 0, closed: 0, denied: false,
    assertServingReady() {}, // Transport fake only; real journal checks have separate integration coverage.
    listEvents() { return [this.getEvent(eventId)]; },
    getEvent(id) { return id === eventId ? { ...event, open: clock.value >= event.opensAt && clock.value < event.closesAt } : null; },
    createIdentity() { this.identities++; return { playerId: 'p1', displayName: 'Pilot 1', token, expiresAt: clock.value + 100000 }; },
    authenticate(value) {
      return !this.denied && [token, anotherToken].includes(value)
        ? { playerId: value === token ? 'p1' : 'p2', displayName: 'Pilot', expiresAt: 2000000 } : null;
    },
    lookupSubmission({ playerId, idempotencyKey, replayHash }) {
      const saved = receipts.get(`${playerId}:${idempotencyKey}`);
      if (saved && saved.hash !== replayHash) throw domain('idempotency-conflict');
      return saved?.receipt || null;
    },
    commitVerified({ playerId, idempotencyKey, replayHash, result: verified }) {
      this.commits++;
      const receipt = { submissionId: `s${this.commits}`, eventId, playerId, time: verified.time,
        timeMs: Math.round(verified.time * 1000), improved: true, receivedAt: clock.value };
      receipts.set(`${playerId}:${idempotencyKey}`, { hash: replayHash, receipt }); return receipt;
    },
    leaderboard(id, { limit, playerId }) { return { eventId: id, entries: [], self: playerId ? { playerId, rank: 1, timeMs: 25000 } : null, testLimit: limit }; },
    close() { this.closed++; shutdownOrder.push('store'); },
  };
  const pool = {
    calls: [], closed: 0, impl: null,
    verify(serialized, input) { this.calls.push({ serialized, signal: input.signal }); return this.impl ? this.impl(serialized, input) : Promise.resolve(result); },
    async close() { this.closed++; shutdownOrder.push('pool'); },
  };
  const server = createTimeAttackHttpServer({ store, pool, now: () => clock.value,
    allowedOrigins: ['http://127.0.0.1:5184'], ...options });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  return { server, store, pool, clock, event, result, receipts, shutdownOrder };
}

function openRequest(server, path, { method = 'GET', headers = {}, body, hold = false } = {}) {
  let request;
  const promise = new Promise((resolve, reject) => {
    request = http.request({ hostname: '127.0.0.1', port: server.address().port, path, method, headers }, response => {
      const parts = []; response.on('data', chunk => parts.push(chunk)); response.on('error', reject);
      response.on('end', () => {
        const text = Buffer.concat(parts).toString();
        try { resolve({ status: response.statusCode, headers: response.headers, body: text ? JSON.parse(text) : null }); }
        catch (error) { reject(error); }
      });
    });
    request.on('error', reject); request.setTimeout(6000, () => request.destroy(new Error('test request timeout')));
    if (hold) request.flushHeaders(); else request.end(body);
  });
  return { request, promise };
}
const call = (server, path, options) => openRequest(server, path, options).promise;
const submit = (h, { body = replay(), key = 'attempt_00000001', identity = token, headers = {} } = {}) =>
  call(h.server, submissionPath, { method: 'POST', headers: { ...authHeaders(key, identity), ...headers }, body });

test('health, events, explicit identity creation and optional leaderboard identity follow the transport contract', async t => {
  const h = await harness(t);
  assert.deepEqual((await call(h.server, '/v1/health')).body, { status: 'ok', mode: 'local-development' });
  assert.equal((await call(h.server, '/v1/events')).body.events[0].eventId, eventId);
  const identity = await call(h.server, '/v1/identities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(identity.status, 201); assert.equal(identity.body.token, token); assert.equal(h.store.identities, 1);
  assert.equal((await call(h.server, boardPath)).body.self, null);
  const board = await call(h.server, `${boardPath}?limit=50`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(board.body.self.playerId, 'p1'); assert.equal(board.body.testLimit, 50);
  assert.equal((await call(h.server, `${boardPath}?limit=51`)).status, 422);
  assert.equal((await call(h.server, `${boardPath}?limit=1&limit=2`)).status, 422);
  assert.equal((await call(h.server, boardPath, { headers: { Authorization: 'Bearer invalid' } })).status, 401);
  assert.equal(h.pool.calls.length, 0);
});

test('origins and Host are explicit allowlists including simple POST, with no wildcard or credentials CORS', async t => {
  const h = await harness(t);
  for (const origin of ['https://attacker.example', 'null']) {
    const response = await call(h.server, '/v1/identities', { method: 'POST', headers: { Origin: origin }, body: '' });
    assert.equal(response.status, 403); assert.equal(response.body.error.code, 'origin');
    assert.equal(response.headers['access-control-allow-origin'], undefined);
  }
  assert.equal(h.store.identities, 0);
  assert.equal((await call(h.server, '/v1/health', { headers: { Host: 'attacker.example' } })).body.error.code, 'host');
  const preflight = await call(h.server, submissionPath, { method: 'OPTIONS', headers: { Origin: 'http://127.0.0.1:5184',
    'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization, content-type, idempotency-key' } });
  assert.equal(preflight.status, 204); assert.equal(preflight.headers['access-control-allow-origin'], 'http://127.0.0.1:5184');
  assert.equal(preflight.headers['access-control-allow-credentials'], undefined); assert.equal(preflight.headers.vary, 'Origin');
  assert.equal((await call(h.server, submissionPath, { method: 'OPTIONS', headers: { Origin: 'http://127.0.0.1:5184',
    'Access-Control-Request-Headers': 'x-secret-header' } })).status, 403);
  assert.throws(() => createTimeAttackHttpServer({ store: h.store, pool: h.pool, allowedOrigins: ['*'] }));
});

test('identity, event, idempotency key and content type are checked before parsing or CPU work', async t => {
  const h = await harness(t);
  assert.equal((await submit(h, { identity: 'x'.repeat(43), body: 'secret invalid JSON' })).status, 401);
  assert.equal((await call(h.server, '/v1/events/unknown/submissions', { method: 'POST', headers: authHeaders(), body: replay() })).status, 404);
  assert.equal((await submit(h, { key: 'short' })).status, 422);
  assert.equal((await submit(h, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await submit(h, { headers: { 'Content-Encoding': 'gzip' } })).status, 415);
  assert.equal(h.pool.calls.length, 0); assert.equal(h.store.commits, 0);
});

test('known and streamed body byte limits stop reading before verification', async t => {
  const h = await harness(t, { maxBodyBytes: 8192 });
  const response = await submit(h, { body: 'x'.repeat(8193), headers: { 'Content-Length': '8193' } });
  assert.equal(response.status, 413);
  const streamed = openRequest(h.server, submissionPath, { method: 'POST', headers: authHeaders(), hold: true });
  streamed.request.write('🛞'.repeat(2000)); streamed.request.end('🛞'.repeat(100));
  assert.equal((await streamed.promise).status, 413); assert.equal(h.pool.calls.length, 0);
});

test('schema and path/rules disagreement are rejected without reaching the verifier', async t => {
  const h = await harness(t);
  assert.equal((await submit(h, { body: '{broken' })).body.error.code, 'json');
  assert.equal((await submit(h, { body: JSON.stringify({ ...JSON.parse(replay()), time: 1 }) })).body.error.code, 'schema');
  assert.equal((await submit(h, { body: JSON.stringify({ ...JSON.parse(replay()), eventId: TIME_ATTACK_EVENTS[1].id }) })).body.error.code, 'rules');
  assert.equal((await submit(h, { body: JSON.stringify({ ...JSON.parse(replay()), contextKey: 'other-context' }) })).body.error.code, 'rules');
  assert.equal(h.pool.calls.length, 0);
});

test('canonical hash makes whitespace/key ordering retries idempotent; different replay conflicts', async t => {
  const h = await harness(t), first = await submit(h);
  assert.equal(first.status, 201); assert.equal(h.pool.calls.length, 1);
  const reversed = Object.fromEntries(Object.entries(JSON.parse(replay())).reverse());
  const retried = await submit(h, { body: JSON.stringify(reversed, null, 2) });
  assert.equal(retried.status, 200); assert.deepEqual(retried.body.receipt, first.body.receipt);
  assert.equal(h.pool.calls.length, 1); assert.equal(h.store.commits, 1);
  assert.equal((await submit(h, { body: replay(.5) })).body.error.code, 'idempotency-conflict');
  assert.equal(h.pool.calls.length, 1);
  h.event.closesAt = h.clock.value;
  assert.equal((await submit(h)).status, 200);
  assert.equal((await submit(h, { key: 'new_after_closing' })).body.error.code, 'event-closed');
});

test('concurrent duplicates are explicitly retryable and mismatches cannot share verification', async t => {
  const h = await harness(t); let begin, release;
  const started = new Promise(resolve => { begin = resolve; });
  h.pool.impl = () => new Promise(resolve => { release = () => resolve(h.result); begin(); });
  const first = submit(h); await started;
  const duplicate = await submit(h); assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'submission-pending'); assert.equal(duplicate.body.error.retryable, true);
  assert.equal((await submit(h, { body: replay(.5) })).body.error.code, 'idempotency-conflict');
  assert.equal(h.pool.calls.length, 1); release(); assert.equal((await first).status, 201);
});

test('request, identity and player quotas use remote IP and bounded tables rather than forwarded headers', async t => {
  const ip = await harness(t, { requestsPerIp: 2 });
  assert.equal((await call(ip.server, '/v1/health', { headers: { 'X-Forwarded-For': '1.1.1.1' } })).status, 200);
  assert.equal((await call(ip.server, '/v1/health', { headers: { 'X-Forwarded-For': '2.2.2.2' } })).status, 200);
  assert.equal((await call(ip.server, '/v1/health', { headers: { 'X-Forwarded-For': '3.3.3.3' } })).status, 429);
  const identities = await harness(t, { identitiesPerIp: 1, quotaWindowMs: 100 });
  assert.equal((await call(identities.server, '/v1/identities', { method: 'POST' })).status, 201);
  assert.equal((await call(identities.server, '/v1/identities', { method: 'POST' })).status, 429);
  identities.clock.value += 101;
  assert.equal((await call(identities.server, '/v1/identities', { method: 'POST' })).status, 201);
  const player = await harness(t, { submissionsPerPlayer: 1 });
  assert.equal((await submit(player)).status, 201); assert.equal((await submit(player)).status, 429);
  assert.equal((await submit(player, { identity: anotherToken })).status, 201);
  const bounded = await harness(t, { maxQuotaEntries: 2 });
  assert.equal((await submit(bounded)).status, 201);
  assert.equal((await submit(bounded, { identity: anotherToken })).status, 429);
  assert.equal(bounded.server.timeAttackStats().quotaEntries, 2);
});

test('the in-flight map is bounded independently of verifier queue capacity', async t => {
  const h = await harness(t, { maxInFlight: 1 }); let begin, release;
  const started = new Promise(resolve => { begin = resolve; });
  h.pool.impl = () => new Promise(resolve => { release = () => resolve(h.result); begin(); });
  const first = submit(h); await started;
  const excess = await submit(h, { key: 'attempt_00000002' });
  assert.equal(excess.status, 429); assert.equal(excess.body.error.code, 'queue-full');
  assert.equal(h.server.timeAttackStats().inFlight, 1); release(); await first;
  assert.equal(h.server.timeAttackStats().inFlight, 0);
});

test('total deadline includes slow body reading and aborts verification even if a fake ignores cancellation', async t => {
  const reading = await harness(t, { requestTimeoutMs: 80 });
  const slow = openRequest(reading.server, submissionPath, { method: 'POST', headers: authHeaders(), hold: true });
  slow.request.write('{');
  const expired = await slow.promise; assert.equal(expired.status, 408); assert.equal(expired.body.error.code, 'request-timeout');
  assert.equal(reading.pool.calls.length, 0);
  const waiting = await harness(t, { requestTimeoutMs: 80 });
  waiting.pool.impl = () => new Promise(() => {});
  const response = await submit(waiting); assert.equal(response.status, 408);
  assert.equal(waiting.pool.calls[0].signal.aborted, true); assert.equal(waiting.store.commits, 0);
  assert.equal(waiting.server.timeAttackStats().inFlight, 0);
});

test('incomplete headers trigger a sanitized native 408 before a request reaches the handler', async t => {
  const h = await harness(t, { requestTimeoutMs: 80 });
  const response = await new Promise((resolve, reject) => {
    const parts = [], socket = net.createConnection({ host: '127.0.0.1', port: h.server.address().port });
    socket.setTimeout(3000, () => socket.destroy(new Error('Header timeout was not enforced.')));
    socket.once('connect', () => socket.write('GET /v1/health HTTP/1.1\r\nHost: 127.0.0.1\r\nX-Incomplete: '));
    socket.on('data', chunk => parts.push(chunk)); socket.once('error', reject);
    socket.once('end', () => resolve(Buffer.concat(parts).toString()));
  });
  assert.match(response, /^HTTP\/1\.1 408 /);
  assert.equal(JSON.parse(response.split('\r\n\r\n')[1]).error.code, 'request-timeout');
  assert.equal(h.server.timeAttackStats().activeRequests, 0); assert.equal(h.pool.calls.length, 0);
});

test('an event closing or identity expiring during body read is rechecked before CPU', async t => {
  for (const mode of ['event', 'identity']) {
    const h = await harness(t);
    const stream = openRequest(h.server, submissionPath, { method: 'POST', headers: authHeaders(), hold: true });
    stream.request.write(' ');
    await new Promise(resolve => setTimeout(resolve, 15));
    if (mode === 'event') h.event.closesAt = h.clock.value; else h.store.denied = true;
    stream.request.end(replay());
    assert.equal((await stream.promise).status, mode === 'event' ? 422 : 401);
    assert.equal(h.pool.calls.length, 0);
  }
});

test('disconnect cancels an active verifier operation and never commits its eventual result', async t => {
  const h = await harness(t); let started, cancelled;
  const began = new Promise(resolve => { started = resolve; }), aborted = new Promise(resolve => { cancelled = resolve; });
  h.pool.impl = (_body, { signal }) => new Promise(resolve => {
    signal.addEventListener('abort', () => { cancelled(); resolve(h.result); }, { once: true }); started();
  });
  const connection = openRequest(h.server, submissionPath, { method: 'POST', headers: authHeaders(), body: replay() });
  const disconnected = connection.promise.catch(() => null);
  await began; connection.request.destroy(); await aborted; await disconnected;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.store.commits, 0); assert.equal(h.server.timeAttackStats().inFlight, 0);
});

test('pool and store failures use fixed public messages with the expected HTTP status', async t => {
  const h = await harness(t);
  for (const [failure, status] of [['queue-full', 429], ['worker-error', 503], ['timeout', 503], ['checkpoints', 422]]) {
    h.pool.impl = () => Promise.reject(domain(failure));
    const response = await submit(h); assert.equal(response.status, status);
    assert.equal(JSON.stringify(response.body).includes('secret'), false);
    assert.deepEqual(Object.keys(response.body.error).sort(), ['code', 'message', 'retryable']);
  }
  h.pool.impl = null; h.store.commitVerified = () => { throw domain('SQLITE_SECRET_PATH'); };
  const response = await submit(h); assert.equal(response.status, 503); assert.equal(JSON.stringify(response.body).includes('SECRET'), false);
});

test('a pool result for another valid event or signature cannot be persisted for this submission', async t => {
  const h = await harness(t), otherId = TIME_ATTACK_EVENTS[1].id, otherSettings = createTimeAttackSettings(otherId);
  const other = timeAttackContext(otherId, otherSettings, { length: 500, config: otherSettings.track });
  const getEvent = h.store.getEvent.bind(h.store);
  h.store.getEvent = id => id === otherId ? { eventId: otherId, contextKey: other.key, open: true } : getEvent(id);
  for (const patch of [{ eventId: otherId, contextKey: other.key, rulesSignature: other.timeAttack.signature },
    { contextKey: 'different-context' }, { rulesSignature: 'different-signature' }, { authority: 'client-claim' }]) {
    h.pool.impl = () => Promise.resolve({ ...h.result, ...patch });
    const response = await submit(h); assert.equal(response.status, 422); assert.equal(response.body.error.code, 'result');
  }
  assert.equal(h.store.commits, 0); assert.equal(h.receipts.size, 0);
});

test('server close aborts active work, closes pool before store and supports repeated callbacks', async t => {
  const h = await harness(t); let started;
  const began = new Promise(resolve => { started = resolve; });
  h.pool.impl = () => new Promise(() => { started(); });
  const response = submit(h).catch(() => null); await began;
  await new Promise((resolve, reject) => h.server.close(error => error ? reject(error) : resolve()));
  await response;
  assert.equal(h.pool.calls[0].signal.aborted, true); assert.equal(h.store.commits, 0);
  assert.deepEqual(h.shutdownOrder, ['pool', 'store']);
  await new Promise(resolve => h.server.close(resolve));
  assert.equal(h.store.closed, 1); assert.equal(h.pool.closed, 1);
});

test('CLI help is offline, forbids a remote host and requires stable explicit UTC windows', () => {
  const script = fileURLToPath(new URL('../scripts/serve-time-attack.mjs', import.meta.url));
  const help = spawnSync(process.execPath, [script, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0); assert.match(help.stdout, /127\.0\.0\.1/); assert.match(help.stdout, /5187/);
  for (const args of [[], ['--host', '0.0.0.0'], ['--opens-at', 'today', '--closes-at', 'tomorrow'],
    ['--opens-at', '2026-11-30T00:00:00Z', '--closes-at', '2026-11-29T00:00:00Z']]) {
    const invalid = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    assert.equal(invalid.status, 2); assert.equal(invalid.stdout, ''); assert.equal(invalid.stderr.includes('Bearer'), false);
  }
});
