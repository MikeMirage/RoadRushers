import test from 'node:test';
import assert from 'node:assert/strict';
import { TimeAttackServiceClient, TimeAttackServiceError, createTimeAttackSubmissionKey,
  TIME_ATTACK_SERVICE_MAX_RESPONSE_BYTES } from '../src/time-attack-service-client.js';
import { TimeAttackReplayRecorder } from '../src/time-attack-replay.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';

const token = 'a'.repeat(43), key = 'capture_0123456789abcdef';
const eventId = TIME_ATTACK_EVENTS[0].id;
const identity = { playerId: 'p_test', displayName: 'Piloto TEST', token, expiresAt: 2000000 };
const event = { eventId, name: 'Prueba local', contextKey: 'ta:local', opensAt: 0, closesAt: 2000000, open: true };
const board = { eventId, entries: [], self: null };
const receipt = { submissionId: 's_test', eventId, playerId: identity.playerId, time: 12.3456, timeMs: 12346, improved: true, receivedAt: 1000 };
const response = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json', ...headers } });
const make = (fetch, options = {}) => new TimeAttackServiceClient({ baseURL: 'http://127.0.0.1:5187', fetch, ...options });
const errorIs = code => error => error instanceof TimeAttackServiceError && error.code === code;

function capture(steer = 0) {
  const settings = createTimeAttackSettings(eventId);
  const context = timeAttackContext(eventId, settings, { length: 500, config: settings.track });
  const recorder = new TimeAttackReplayRecorder({ eventId, contextKey: context.key, rulesSignature: context.timeAttack.signature });
  recorder.record({ steer }); return recorder.serialize();
}

test('constructor has no network side effect and only accepts safe origins/API roots', () => {
  let calls = 0;
  const fetch = () => { calls++; };
  for (const baseURL of ['http://localhost:5187', 'http://127.0.0.1:5187/v1', 'http://127.0.0.2/v1/', 'http://[::1]:5187', 'https://example.test']) {
    const client = new TimeAttackServiceClient({ baseURL, fetch });
    assert.ok(client.baseURL.endsWith('/v1/'));
    assert.deepEqual(Object.keys(client), []);
  }
  assert.equal(calls, 0);
  for (const baseURL of ['http://example.test', 'http://127.0.0.1.evil.test', 'http://192.168.1.1', 'file:///tmp/service',
    'http://localhost@evil.test', 'http://user:SECRET@localhost', 'http://localhost/?token=SECRET', 'http://localhost/#SECRET', 'http://localhost/other', '/relative', null]) {
    assert.throws(() => new TimeAttackServiceClient({ baseURL, fetch }), error => errorIs('configuration')(error) && !error.message.includes('SECRET'));
  }
  for (const timeoutMs of [0, -1, Infinity, '10', 120001]) assert.throws(() => make(fetch, { timeoutMs }), errorIs('configuration'));
});

test('identity/events wire objects are validated and transport omits cookies and redirects', async () => {
  const calls = [];
  const client = make(async (url, init) => { calls.push({ url, init }); return url.endsWith('/identities') ? response(identity, 201) : response({ events: [event] }); });
  assert.deepEqual(await client.createIdentity(), identity);
  assert.deepEqual(await client.listEvents(), { events: [event] });
  assert.equal(calls[0].url, 'http://127.0.0.1:5187/v1/identities');
  assert.equal(calls[0].init.method, 'POST');
  for (const { init } of calls) {
    assert.equal(init.redirect, 'error'); assert.equal(init.credentials, 'omit'); assert.equal(init.cache, 'no-store');
    assert.equal(init.referrerPolicy, 'no-referrer'); assert.equal(init.headers.Authorization, undefined);
  }
});

test('a manual retry preserves key/body and token only goes in Authorization, without an automatic retry', async () => {
  const calls = [], serialized = capture();
  const client = make(async (url, init) => {
    calls.push({ url, init });
    if (calls.length === 1) throw new Error(`internal fetch failure ${token}`);
    return response({ receipt }, 200);
  });
  const submission = { eventId, serialized: JSON.stringify(JSON.parse(serialized), null, 2), token, idempotencyKey: key };
  await assert.rejects(client.submitReplay(submission), error => errorIs('network')(error) && !error.message.includes(token));
  assert.equal(calls.length, 1);
  assert.deepEqual(await client.submitReplay(submission), { receipt });
  assert.equal(calls.length, 2);
  for (const { url, init } of calls) {
    assert.equal(init.headers.Authorization, `Bearer ${token}`); assert.equal(init.headers['Idempotency-Key'], key);
    assert.equal(init.body, serialized); assert.ok(!url.includes(token)); assert.ok(!init.body.includes(token));
  }
  let seed = 0;
  const crypto = { getRandomValues(array) { array.fill(++seed); return array; } };
  const first = createTimeAttackSubmissionKey(crypto), second = createTimeAttackSubmissionKey(crypto);
  assert.notEqual(first, second); assert.match(first, /^[A-Za-z0-9_-]{16,80}$/);
});

test('invalid tokens, keys, routes, payloads and limits cannot cause requests', async () => {
  let calls = 0; const client = make(() => { calls++; return response(board); });
  const valid = { eventId, serialized: capture(), idempotencyKey: key, token };
  for (const bad of ['', 'x\r\nInjected: 1', 'a'.repeat(257), null]) {
    await assert.rejects(client.submitReplay({ ...valid, token: bad }), errorIs('token'));
    await assert.rejects(client.leaderboard({ eventId, token: bad }), errorIs('token'));
  }
  for (const idempotencyKey of ['short', 'a'.repeat(81), '0123456789abcde\n']) await assert.rejects(client.submitReplay({ ...valid, idempotencyKey }), errorIs('request'));
  await assert.rejects(client.submitReplay({ ...valid, eventId: TIME_ATTACK_EVENTS[1].id }), errorIs('replay'));
  await assert.rejects(client.submitReplay({ ...valid, serialized: '{SECRET' }), errorIs('replay'));
  await assert.rejects(client.leaderboard({ eventId: '../private' }), errorIs('request'));
  for (const limit of [0, 51, 1.5, '20']) await assert.rejects(client.leaderboard({ eventId, limit }), errorIs('request'));
  await assert.rejects(client.listEvents({ signal: {} }), errorIs('request'));
  assert.equal(calls, 0);
});

test('leaderboard retains honest empty state and optional identity is never put in a URL', async () => {
  const calls = [];
  const client = make(async (url, init) => { calls.push({ url, init }); return response(board); });
  assert.deepEqual(await client.leaderboard({ eventId }), board);
  assert.deepEqual(await client.leaderboard({ eventId, token, limit: 50 }), board);
  assert.equal(calls[0].init.headers.Authorization, undefined);
  assert.equal(calls[1].init.headers.Authorization, `Bearer ${token}`);
  assert.equal(new URL(calls[1].url).search, '?limit=50');
});

test('pre-aborted and in-flight cancellation settle without waiting for a cooperative fetch', async () => {
  let calls = 0, transportSignal;
  const client = make((url, init) => { calls++; transportSignal = init.signal; return new Promise(() => {}); });
  await assert.rejects(client.listEvents({ signal: AbortSignal.abort('SECRET') }), errorIs('cancelled'));
  assert.equal(calls, 0);
  const control = new AbortController(); const pending = client.listEvents({ signal: control.signal });
  control.abort('SECRET'); await assert.rejects(pending, error => errorIs('cancelled')(error) && !error.message.includes('SECRET'));
  assert.equal(calls, 1); assert.equal(transportSignal.aborted, true);
});

test('deadline covers a hung fetch and never performs an automatic retry', async () => {
  let calls = 0, transportSignal;
  const client = make((url, init) => { calls++; transportSignal = init.signal; return new Promise(() => {}); }, { timeoutMs: 10 });
  await assert.rejects(client.listEvents(), error => errorIs('timeout')(error) && error.retryable);
  assert.equal(calls, 1); assert.equal(transportSignal.aborted, true);
});

test('deadline includes a stalled response body and cancels its stream', async () => {
  let cancelled = false;
  const body = new ReadableStream({ cancel() { cancelled = true; } });
  const client = make(async () => new Response(body, { headers: { 'Content-Type': 'application/json' } }), { timeoutMs: 10 });
  await assert.rejects(client.listEvents(), errorIs('timeout'));
  assert.equal(cancelled, true);
});

test('response size is counted as bytes both from Content-Length and streamed chunks', async () => {
  const announced = make(async () => response({ events: [] }, 200, { 'Content-Length': String(TIME_ATTACK_SERVICE_MAX_RESPONSE_BYTES + 1) }));
  await assert.rejects(announced.listEvents(), errorIs('response-limit'));
  let cancelled = false;
  const body = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('🛞'.repeat(20000))); }, cancel() { cancelled = true; } });
  const streamed = make(async () => new Response(body, { headers: { 'Content-Type': 'application/json' } }));
  await assert.rejects(streamed.listEvents(), errorIs('response-limit'));
  assert.equal(cancelled, true);
});

test('strict response schemas reject extra fields, invalid receipts, mismatched events and malformed JSON', async () => {
  for (const value of [{ events: [event], secret: 'SQL internals' }, { events: [{ ...event, opensAt: '0' }] }, { events: [event, event] }]) {
    await assert.rejects(make(async () => response(value)).listEvents(), errorIs('protocol'));
  }
  await assert.rejects(make(async () => response({ ...identity, sql: 'private path' }, 201)).createIdentity(), errorIs('protocol'));
  await assert.rejects(make(async () => response({ ...board, eventId: 'other' })).leaderboard({ eventId }), errorIs('protocol'));
  await assert.rejects(make(async () => response({ receipt: { ...receipt, timeMs: 10 } }, 201))
    .submitReplay({ eventId, token, idempotencyKey: key, serialized: capture() }), errorIs('protocol'));
  await assert.rejects(make(async () => new Response('{private', { headers: { 'Content-Type': 'application/json' } })).listEvents(), errorIs('protocol'));
  await assert.rejects(make(async () => new Response('<script>private</script>')).listEvents(), errorIs('protocol'));
});

test('service and fetch errors never disclose remote messages, URLs, tokens or unknown codes', async () => {
  const secret = 'SQL /private/db bearer SECRET <script>alert(1)</script>';
  const denied = make(async () => response({ error: { code: 'identity', message: secret, retryable: true } }, 401));
  await assert.rejects(denied.leaderboard({ eventId, token }), error => errorIs('identity')(error) && error.status === 401 && !error.retryable && !error.message.includes('SECRET'));
  const unknown = make(async () => response({ error: { code: 'private-SQL-code', message: secret, retryable: true } }, 503));
  await assert.rejects(unknown.listEvents(), error => errorIs('http')(error) && error.retryable && !error.message.includes('private'));
  const conflict = make(async () => response({ error: { code: 'idempotency-conflict', message: secret, retryable: false } }, 409));
  await assert.rejects(conflict.submitReplay({ eventId, token, serialized: capture(), idempotencyKey: key }), errorIs('idempotency-conflict'));
});

test('an unexpectedly followed redirect is rejected even if its payload looks valid', async () => {
  const redirected = response({ events: [] }); Object.defineProperty(redirected, 'redirected', { value: true });
  await assert.rejects(make(async () => redirected).listEvents(), errorIs('protocol'));
});

test('actual HTTP retry codes keep their stable codes with sanitized messages and no implicit retry', async () => {
  for (const [code, status] of [['submission-pending', 409], ['rate-limit', 429], ['queue-full', 429], ['request-timeout', 408], ['service-unavailable', 503]]) {
    let calls = 0;
    const client = make(async () => { calls++; return response({ error: { code, message: 'PRIVATE SERVER DETAIL', retryable: true } }, status); });
    await assert.rejects(client.listEvents(), error => errorIs(code)(error) && error.retryable && error.status === status && !error.message.includes('PRIVATE'));
    assert.equal(calls, 1);
  }
});
