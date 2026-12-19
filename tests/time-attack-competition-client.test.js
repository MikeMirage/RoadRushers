import test from 'node:test';
import assert from 'node:assert/strict';
import { TimeAttackCompetitionClient, normalizeTimeAttackCompetitionURL, TIME_ATTACK_SERVICE_MAX_GHOST_BYTES } from '../src/time-attack-service-client.js';

const token = 'a'.repeat(43), challengeId = 'daily_one', courseEventId = 'ta-oval-v1', submissionId = 'submission_one';
const challenge = { challengeId, courseEventId, name: 'Reto', contextKey: 'context', rulesDigest: 'a'.repeat(64), opensAt: 1, closesAt: 1000, open: true };
const pilot = { playerId: 'player_one', displayName: 'Piloto ABCDEF01', expiresAt: 5000 };
const response = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json', ...headers } });
const errorCode = expected => error => error.code === expected;
function ghost(frames = 2) {
  return { challengeId, courseEventId, submissionId, playerId: pilot.playerId, contextKey: challenge.contextKey, rulesDigest: challenge.rulesDigest, timeMs: 50000,
    ghost: { version: 1, duration: 50, frames: Array.from({ length: frames }, (_, i) => [50 * i / (frames - 1), ...Array(9).fill(12345.6789)]) },
    splits: { version: 1, contextKey: challenge.contextKey, duration: 50, gates: Array.from({ length: 8 }, (_, i) => (i + 1) / 8), times: Array.from({ length: 8 }, (_, i) => 50 * (i + 1) / 8) } };
}

test('v2 normalization is strict and constructing a client never connects or creates a pilot', () => {
  let calls = 0;
  const client = new TimeAttackCompetitionClient({ baseURL: 'http://127.0.0.1:5187/v2', fetch: () => { calls++; } });
  assert.equal(client.baseURL, 'http://127.0.0.1:5187/v2/'); assert.equal(calls, 0);
  assert.equal(normalizeTimeAttackCompetitionURL('https://example.test'), 'https://example.test/v2/');
  for (const value of ['http://example.test', 'https://u:p@example.test', 'https://example.test/v1', 'https://example.test/v2?token=secret', 'https://example.test/#x']) assert.throws(() => normalizeTimeAttackCompetitionURL(value), errorCode('configuration'));
});

test('v2 identity actions are explicit and bearer stays in headers, including idempotent DELETE', async () => {
  const calls = [];
  const client = new TimeAttackCompetitionClient({ baseURL: 'https://example.test', fetch: async (url, options) => {
    calls.push({ url, options }); return response(options.method === 'DELETE' ? { deleted: true } : pilot);
  } });
  assert.throws(() => client.getIdentity(), errorCode('token')); assert.equal(calls.length, 0);
  await client.getIdentity({ token }); await client.renewIdentity({ token }); await client.deleteIdentity({ token });
  assert.deepEqual(calls.map(row => [row.url, row.options.method]), [
    ['https://example.test/v2/identity', 'GET'], ['https://example.test/v2/identity/renew', 'POST'], ['https://example.test/v2/identity', 'DELETE'],
  ]);
  for (const { url, options } of calls) {
    assert.equal(url.includes(token), false); assert.equal(options.headers.Authorization, `Bearer ${token}`);
    assert.equal(options.credentials, 'omit'); assert.equal(options.redirect, 'error');
  }
});

test('challenge detail and leaderboard schemas cannot cross a selection or inject extra response fields', async () => {
  let payload = { serverTime: 50, challenge: { ...challenge, rulesSignature: '{"rules":1}' } };
  const client = new TimeAttackCompetitionClient({ baseURL: 'https://example.test', fetch: async () => response(payload) });
  assert.equal((await client.challenge({ challengeId })).challenge.rulesSignature, '{"rules":1}');
  payload.challenge.challengeId = 'other';
  await assert.rejects(client.challenge({ challengeId }), errorCode('protocol'));
  payload = { challengeId, entries: [], self: null }; assert.deepEqual((await client.leaderboard({ challengeId })).entries, []);
  payload.secret = 'must not leak'; await assert.rejects(client.leaderboard({ challengeId }), errorCode('protocol'));
  payload = { serverTime: 1, challenges: [challenge, challenge] }; await assert.rejects(client.listChallenges(), errorCode('protocol'));
});

test('only ghost responses may exceed 64 KiB; ghost body is streamed and bounded at 2 MiB', async () => {
  const large = ghost(1002); assert.ok(new TextEncoder().encode(JSON.stringify(large)).length > 64 * 1024);
  const client = new TimeAttackCompetitionClient({ baseURL: 'https://example.test', fetch: async () => response(large) });
  assert.equal((await client.ghost({ challengeId, submissionId })).ghost.frames.length, 1002);
  await assert.rejects(client.listChallenges(), errorCode('response-limit'));
  const declared = new TimeAttackCompetitionClient({ baseURL: 'https://example.test', fetch: async () => response(ghost(), 200, { 'content-length': String(TIME_ATTACK_SERVICE_MAX_GHOST_BYTES + 1) }) });
  await assert.rejects(declared.ghost({ challengeId, submissionId }), errorCode('response-limit'));
  let cancelled = false;
  const stream = new ReadableStream({ pull(controller) { controller.enqueue(new Uint8Array(65536)); }, cancel() { cancelled = true; } });
  const streaming = new TimeAttackCompetitionClient({ baseURL: 'https://example.test', fetch: async () => new Response(stream, { headers: { 'content-type': 'application/json' } }) });
  await assert.rejects(streaming.ghost({ challengeId, submissionId }), errorCode('response-limit')); assert.equal(cancelled, true);
});

test('ghost download validates identity, rules context, ordered samples and exactly eight matching splits', async () => {
  for (const change of [value => { value.challengeId = 'other'; }, value => { value.submissionId = 'other'; },
    value => { value.rulesDigest = 'short'; }, value => { value.ghost.frames[1][0] = 0; },
    value => { value.splits.times.pop(); }, value => { value.splits.contextKey = 'other'; }, value => { value.timeMs++; },
    value => { value.ghost = ghost(3603).ghost; }]) {
    const invalid = ghost(); change(invalid);
    const client = new TimeAttackCompetitionClient({ baseURL: 'https://example.test', fetch: async () => response(invalid) });
    await assert.rejects(client.ghost({ challengeId, submissionId }), errorCode('protocol'));
  }
});

test('ghost-unavailable remains a fixed non-retryable domain error without exposing server text', async () => {
  const client = new TimeAttackCompetitionClient({ baseURL: 'https://example.test', fetch: async () => response({ error: { code: 'ghost-unavailable', message: 'PRIVATE_SQL', retryable: false } }, 404) });
  await assert.rejects(client.ghost({ challengeId, submissionId }), error => {
    assert.equal(error.code, 'ghost-unavailable'); assert.equal(error.retryable, false); assert.equal(error.message.includes('PRIVATE_SQL'), false); return true;
  });
});
