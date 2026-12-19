import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { TimeAttackVerifierPool, TimeAttackVerificationError } from '../server/time-attack-verifier-pool.mjs';
import { TIME_ATTACK_REPLAY_MAX_BYTES } from '../src/time-attack-replay.js';
import { TIME_ATTACK_EVENTS } from '../src/time-attack.js';
import { runTimeAttackCapture } from './fixtures/time-attack-capture.js';

const workerURL = new URL('./fixtures/time-attack-pool-worker.mjs', import.meta.url);
const payload = (input = {}) => JSON.stringify(input);
const code = expected => failure => failure instanceof TimeAttackVerificationError && failure.code === expected;
function fixture(t, options = {}) {
  const pool = new TimeAttackVerifierPool({ concurrency: 1, maxQueue: 2, timeoutMs: 2000, workerURL, ...options });
  t.after(() => pool.close()); return pool;
}

test('configuration is bounded and untrusted remote worker locations are not accepted', () => {
  for (const options of [{ concurrency: 0 }, { concurrency: 5 }, { concurrency: 1.5 }, { maxQueue: -1 },
    { maxQueue: 33 }, { timeoutMs: 9 }, { timeoutMs: 30001 }, { workerURL: new URL('https://example.com/worker.js') }]) {
    assert.throws(() => new TimeAttackVerifierPool(options));
  }
});

test('payload type and UTF-8 size are rejected before queueing or creating workers', async t => {
  const pool = fixture(t);
  await assert.rejects(pool.verify({}), code('schema'));
  await assert.rejects(pool.verify('x'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES + 1)), code('limit'));
  await assert.rejects(pool.verify('🛞'.repeat(TIME_ATTACK_REPLAY_MAX_BYTES / 4 + 1)), code('limit'));
  await assert.rejects(pool.verify('{}', { signal: { aborted: false } }), code('schema'));
  assert.deepEqual(pool.stats(), { active: 0, queued: 0, workers: 0, retiring: 0, closed: false });
});

test('queue capacity is enforced, bounded work drains in FIFO order and an idle worker is reused', async t => {
  const pool = fixture(t, { maxQueue: 1 });
  const first = pool.verify(payload({ marker: 'first', busyMs: 80 }));
  const second = pool.verify(payload({ marker: 'second' }));
  assert.equal(pool.stats().active, 1); assert.equal(pool.stats().queued, 1);
  await assert.rejects(pool.verify(payload({ marker: 'excess' })), code('queue-full'));
  const a = await first, b = await second;
  assert.equal(a.marker, 'first'); assert.equal(b.marker, 'second'); assert.equal(a.threadId, b.threadId);
  assert.equal(pool.stats().active, 0); assert.equal(pool.stats().queued, 0); assert.equal(pool.stats().workers, 1);
});

test('zero waiting capacity permits one active job but refuses any waiting job', async t => {
  const pool = fixture(t, { maxQueue: 0 }), active = pool.verify(payload({ busyMs: 60 }));
  await assert.rejects(pool.verify(payload()), code('queue-full')); await active;
  assert.ok((await pool.verify(payload())).threadId > 0);
});

test('configured concurrency dispatches separate workers without exceeding its cap', async t => {
  const pool = fixture(t, { concurrency: 2, maxQueue: 1 });
  const first = pool.verify(payload({ busyMs: 80 })), second = pool.verify(payload({ busyMs: 80 }));
  const third = pool.verify(payload());
  assert.equal(pool.stats().active, 2); assert.equal(pool.stats().workers, 2); assert.equal(pool.stats().queued, 1);
  await assert.rejects(pool.verify(payload()), code('queue-full'));
  const results = await Promise.all([first, second, third]);
  assert.notEqual(results[0].threadId, results[1].threadId); assert.ok(pool.stats().workers <= 2);
});

test('CPU-bound verification leaves the parent event loop responsive', async t => {
  const pool = fixture(t); await pool.verify(payload()); // Exclude startup from this observation.
  const work = pool.verify(payload({ busyMs: 180 }));
  const first = await Promise.race([work.then(() => 'worker'), delay(15).then(() => 'parent-timer')]);
  assert.equal(first, 'parent-timer'); assert.equal(pool.stats().active, 1);
  assert.ok((await work).threadId > 0);
});

test('an already-aborted request allocates nothing and queued cancellation frees queue capacity', async t => {
  const pool = fixture(t, { maxQueue: 1 }), stopped = new AbortController(); stopped.abort();
  await assert.rejects(pool.verify(payload(), { signal: stopped.signal }), code('cancelled'));
  assert.equal(pool.stats().workers, 0);
  const active = pool.verify(payload({ busyMs: 90 })), controller = new AbortController();
  const queued = pool.verify(payload(), { signal: controller.signal });
  const cancelled = assert.rejects(queued, code('cancelled')); controller.abort(); await cancelled;
  assert.equal(pool.stats().queued, 0);
  const replacement = pool.verify(payload({ marker: 'replacement' }));
  await active; assert.equal((await replacement).marker, 'replacement');
});

test('active cancellation stops its worker and replacement waits for termination', async t => {
  const pool = fixture(t), initial = await pool.verify(payload()), controller = new AbortController();
  const active = pool.verify(payload({ mode: 'never' }), { signal: controller.signal });
  const cancelled = assert.rejects(active, code('cancelled'));
  const next = pool.verify(payload({ marker: 'after-abort' }));
  controller.abort();
  assert.equal(pool.stats().workers, 1); assert.equal(pool.stats().retiring, 1); assert.equal(pool.stats().queued, 1);
  await cancelled; const result = await next;
  assert.notEqual(result.threadId, initial.threadId); assert.equal(result.marker, 'after-abort');
  assert.equal(pool.stats().workers, 1); assert.equal(pool.stats().retiring, 0);
});

test('execution deadline terminates a stuck worker and the next queued job succeeds', async t => {
  const pool = fixture(t, { timeoutMs: 2000 });
  const initial = await pool.verify(payload());
  const stuck = pool.verify(payload({ mode: 'never' })), rejected = assert.rejects(stuck, code('timeout'));
  const next = pool.verify(payload({ marker: 'after-timeout' }));
  await rejected; const result = await next;
  assert.notEqual(result.threadId, initial.threadId); assert.equal(result.marker, 'after-timeout');
});

test('aborting an already-completed request cannot cancel a later job reusing its worker', async t => {
  const pool = fixture(t), controller = new AbortController();
  const first = await pool.verify(payload(), { signal: controller.signal });
  const second = pool.verify(payload({ busyMs: 50 })); controller.abort();
  assert.equal((await second).threadId, first.threadId); assert.equal(pool.stats().retiring, 0);
});

test('worker failures and malformed replies are sanitized and cannot strand the next job', async t => {
  for (const [mode, expected] of [['crash', 'worker-error'], ['exit', 'worker-error'], ['bad-protocol', 'worker-protocol'], ['fake-error', 'worker-error']]) {
    const pool = fixture(t), failed = pool.verify(payload({ mode }));
    const rejected = assert.rejects(failed, failure => {
      assert.equal(failure.code, expected); assert.equal(failure.message.includes('secret'), false);
      assert.equal(failure.stack.includes('secret'), false); assert.equal(failure.cause, undefined); return true;
    });
    const next = pool.verify(payload({ marker: 'healthy' })); await rejected;
    assert.equal((await next).marker, 'healthy'); await pool.close();
  }
});

test('close rejects active and queued jobs, stops all workers, is idempotent and forbids new work', async t => {
  const pool = fixture(t), active = pool.verify(payload({ mode: 'never' })), queued = pool.verify(payload());
  const rejected = Promise.all([assert.rejects(active, code('closed')), assert.rejects(queued, code('closed'))]);
  const closing = pool.close(); assert.equal(pool.close(), closing); await closing; await rejected;
  assert.deepEqual(pool.stats(), { active: 0, queued: 0, workers: 0, retiring: 0, closed: true });
  await assert.rejects(pool.verify(payload()), code('closed'));
});

test('real workers retain strict schema validation and reproduce all six official captures', async t => {
  const pool = new TimeAttackVerifierPool({ concurrency: 2, maxQueue: 8, timeoutMs: 5000 }); t.after(() => pool.close());
  await assert.rejects(pool.verify('{invalid'), code('json'));
  await assert.rejects(pool.verify('secret-payload'), failure => {
    assert.equal(failure.code, 'json'); assert.equal(failure.message.includes('secret'), false); return true;
  });
  const attempts = TIME_ATTACK_EVENTS.map(event => runTimeAttackCapture(event.id));
  const results = await Promise.all(attempts.map(attempt => pool.verify(attempt.serialized)));
  for (let i = 0; i < results.length; i++) {
    assert.equal(results[i].status, 'verified-offline'); assert.equal(results[i].time, attempts[i].time);
    assert.deepEqual(results[i].splits, attempts[i].splits); assert.ok(results[i].ghost.frames.length > 2);
  }
  await assert.rejects(pool.verify(JSON.stringify({ ...JSON.parse(attempts[0].serialized), time: 1 })), code('schema'));
});
