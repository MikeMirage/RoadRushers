import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Circuit } from '../src/circuit.js';
import { TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';
import { TimeAttackServiceStore } from '../server/time-attack-service-store.mjs';
import { TimeAttackVerifierPool } from '../server/time-attack-verifier-pool.mjs';
import { createTimeAttackHttpServer } from '../server/time-attack-http.mjs';
import { TimeAttackServiceClient } from '../src/time-attack-service-client.js';
import { runTimeAttackCapture } from './fixtures/time-attack-capture.js';

// Synthetic drivers are deliberately confined to this disposable database.
// This proves transport/persistence, not human authorship or mobile compatibility.
test('real client → HTTP → worker → SQLite survives retry and restart without trusting client times', { timeout: 30000 }, async t => {
  const directory = await mkdtemp(join(tmpdir(), 'roadrushers-service-integration-'));
  const instant = Date.now();
  const events = TIME_ATTACK_EVENTS.map(event => {
    const settings = createTimeAttackSettings(event.id);
    const context = timeAttackContext(event.id, settings, new Circuit(settings.track));
    return { eventId: event.id, name: event.name, contextKey: context.key,
      rulesSignature: context.timeAttack.signature, opensAt: instant - 1000, closesAt: instant + 600000 };
  });
  let server = null, client = null, baseURL = null, initialized = false;
  const stop = async () => {
    if (!server) return;
    const closing = server; server = null;
    await new Promise((resolve, reject) => closing.close(error => error ? reject(error) : resolve()));
  };
  t.after(async () => { await stop(); await rm(directory, { recursive: true, force: true }); });
  const start = async () => {
    const store = new TimeAttackServiceStore({ path: join(directory, 'integration.sqlite'),
      journalPath: join(directory, 'deletions.sqlite'), create: !initialized, events });
    initialized = true;
    const pool = new TimeAttackVerifierPool({ concurrency: 2, maxQueue: 4, timeoutMs: 5000 });
    server = createTimeAttackHttpServer({ store, pool });
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    baseURL = `http://127.0.0.1:${server.address().port}`;
    client = new TimeAttackServiceClient({ baseURL, timeoutMs: 10000 });
  };
  await start();
  const catalog = await client.listEvents();
  assert.equal(catalog.events.length, 6);
  assert.ok(catalog.events.every(event => event.open));
  const identity = await client.createIdentity();
  const before = await client.leaderboard({ eventId: events[0].eventId, token: identity.token });
  assert.deepEqual(before.entries, []); assert.equal(before.self, null);

  const runs = TIME_ATTACK_EVENTS.map(event => runTimeAttackCapture(event.id));
  const receipts = [];
  for (const [index, run] of runs.entries()) {
    const submitted = await client.submitReplay({ eventId: run.eventId, serialized: run.serialized,
      token: identity.token, idempotencyKey: `integration_attempt_${index}` });
    const receipt = submitted.receipt;
    assert.equal(receipt.playerId, identity.playerId); assert.equal(receipt.eventId, run.eventId);
    assert.equal(receipt.time, run.time); assert.equal(receipt.timeMs, Math.round(run.time * 1000));
    assert.equal(receipt.improved, true); receipts.push(receipt);
    const board = await client.leaderboard({ eventId: run.eventId, token: identity.token });
    assert.equal(board.entries.length, 1); assert.equal(board.entries[0].rank, 1);
    assert.equal(board.entries[0].timeMs, receipt.timeMs); assert.equal(board.self.playerId, identity.playerId);
    assert.equal(JSON.stringify(board).includes(identity.token), false);
    assert.equal(JSON.stringify(board).includes('rulesSignature'), false);
  }

  const run = runs[0], idempotencyKey = 'integration_attempt_0';
  const reordered = JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(run.serialized)).reverse()), null, 2);
  const duplicate = await client.submitReplay({ eventId: run.eventId, serialized: reordered, token: identity.token, idempotencyKey });
  assert.deepEqual(duplicate.receipt, receipts[0]);

  const dishonest = { ...JSON.parse(run.serialized), time: 0.001, position: 1 };
  const rejected = await fetch(`${baseURL}/v1/events/${run.eventId}/submissions`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${identity.token}`,
      'Idempotency-Key': 'integration_forged_time' }, body: JSON.stringify(dishonest),
  });
  assert.equal(rejected.status, 422);
  const failure = await rejected.json();
  assert.equal(typeof failure.error.code, 'string');
  assert.equal(JSON.stringify(failure).includes('stack'), false);
  assert.equal((await client.leaderboard({ eventId: run.eventId })).entries.length, 1);

  // A fresh process-facing service connection must recover identity, PB and receipt.
  await stop(); await start();
  const persisted = await client.leaderboard({ eventId: run.eventId, token: identity.token });
  assert.equal(persisted.entries.length, 1); assert.equal(persisted.self.timeMs, receipts[0].timeMs);
  assert.equal(persisted.self.displayName, identity.displayName);
  assert.deepEqual((await client.submitReplay({ eventId: run.eventId, serialized: run.serialized,
    token: identity.token, idempotencyKey })).receipt, receipts[0]);
});
