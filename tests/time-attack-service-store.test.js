import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { TimeAttackServiceStore, TimeAttackStoreError } from '../server/time-attack-service-store.mjs';

const START = 1_800_000_000_000;
const TTL = 30 * 24 * 60 * 60 * 1000;
const event = (id = 'ta-oval-v1', extra = {}) => ({
  eventId: id, name: 'Óvalo', contextKey: `context:${id}`, rulesSignature: `rules:${id}`,
  opensAt: START, closesAt: START + 60_000, ...extra,
});
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const key = value => `request_${String(value).padStart(16, '0')}`;
const verified = (time = 25.12345, configured = event()) => ({
  status: 'verified-offline', authority: 'resimulated-inputs',
  eventId: configured.eventId, contextKey: configured.contextKey, rulesSignature: configured.rulesSignature,
  time, ghost: { privatePayload: 'do-not-store-ghost' }, splits: { privatePayload: 'do-not-store-replay' },
});
const submission = (player, index, time = 25.12345, configured = event()) => ({
  playerId: player.playerId, idempotencyKey: key(index), replayHash: hash(index), result: verified(time, configured),
});
const domain = code => error => {
  assert.ok(error instanceof TimeAttackStoreError);
  assert.equal(error.code, code);
  assert.equal(error.message, new TimeAttackStoreError(code).message);
  assert.equal(error.cause, undefined);
  return true;
};

function fixture(t, events = [event()]) {
  const directory = mkdtempSync(join(tmpdir(), 'rr-service-store-'));
  const path = join(directory, 'competition.sqlite');
  const journalPath = join(directory, 'deletions.sqlite');
  let now = START;
  const stores = [];
  const open = (configured = events) => {
    const store = new TimeAttackServiceStore({ path, journalPath, create: !existsSync(path), events: configured, now: () => now });
    stores.push(store);
    return store;
  };
  t.after(() => { for (const store of stores) store.close(); rmSync(directory, { recursive: true, force: true }); });
  return { directory, path, journalPath, open, setNow: value => { now = value; }, getNow: () => now };
}

async function concurrentCommits(path, journalPath, events, submissions) {
  const gate = new SharedArrayBuffer(4), control = new Int32Array(gate), workers = [];
  const results = [];
  try {
    await Promise.all(submissions.map(payload => new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), {
        workerData: { path, journalPath, events, payload, gate, now: START }, execArgv: [],
      });
      workers.push(worker);
      results.push(new Promise((done, fail) => {
        worker.on('message', message => {
          if (message.ready) resolve();
          else done(message);
        });
        worker.on('error', error => { reject(error); fail(error); });
        worker.on('exit', code => { if (code !== 0) { const error = new Error('Concurrent test worker failed.'); reject(error); fail(error); } });
      }));
    })));
    Atomics.store(control, 0, 1);
    Atomics.notify(control, 0, workers.length);
    return await Promise.all(results);
  } finally { await Promise.all(workers.map(worker => worker.terminate())); }
}

if (!isMainThread) {
  const store = new TimeAttackServiceStore({ path: workerData.path, journalPath: workerData.journalPath, events: workerData.events, now: () => workerData.now });
  parentPort.postMessage({ ready: true });
  Atomics.wait(new Int32Array(workerData.gate), 0, 0, 5000);
  try { parentPort.postMessage({ receipt: store.commitVerified(workerData.payload) }); }
  catch (error) { parentPort.postMessage({ error: error.code }); }
  finally { store.close(); }
} else {
  test('file-backed identity survives restart; only the token digest and generated name are stored', t => {
    const f = fixture(t), store = f.open(), identity = store.createIdentity();
    assert.match(identity.token, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(Buffer.from(identity.token, 'base64url').length, 32);
    assert.match(identity.displayName, /^Piloto [A-F0-9]{8}$/);
    assert.equal(identity.expiresAt, START + TTL);
    assert.notEqual(store.createIdentity().token, identity.token);
    const authenticated = { playerId: identity.playerId, displayName: identity.displayName, expiresAt: identity.expiresAt };
    assert.deepEqual(store.authenticate(identity.token), authenticated);
    store.close(); store.close();
    const db = new DatabaseSync(f.path);
    try {
      assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
      assert.equal(db.prepare('PRAGMA user_version').get().user_version, 3);
      const row = db.prepare('SELECT * FROM identities WHERE player_id = ?').get(identity.playerId);
      assert.equal(row.token_hash, hash(identity.token));
      assert.equal(Object.keys(row).some(name => name === 'token'), false);
    } finally { db.close(); }
    assert.equal(readFileSync(f.path).includes(Buffer.from(identity.token)), false);
    assert.deepEqual(f.open().authenticate(identity.token), authenticated);
  });

  test('identity expires at the exact TTL boundary, including submission lookup and commit', t => {
    const f = fixture(t, [event(undefined, { closesAt: START + TTL + 1000 })]);
    const store = f.open(), player = store.createIdentity(), request = submission(player, 1);
    const original = store.commitVerified(request);
    f.setNow(player.expiresAt - 1);
    assert.ok(store.authenticate(player.token));
    assert.deepEqual(store.lookupSubmission(request), original);
    f.setNow(player.expiresAt);
    assert.equal(store.authenticate(player.token), null);
    assert.throws(() => store.lookupSubmission(request), domain('identity'));
    assert.throws(() => store.commitVerified(request), domain('identity'));
    assert.throws(() => store.commitVerified(submission(player, 2)), domain('identity'));
    // Historical verified results do not disappear when the bearer identity expires.
    assert.equal(store.leaderboard(event().eventId).entries.length, 1);
  });

  test('event windows and identity are rechecked at commit; identical receipts survive event close and restart', t => {
    const configured = event(), f = fixture(t, [configured]), store = f.open(), player = store.createIdentity();
    f.setNow(START - 1);
    assert.equal(store.getEvent(configured.eventId).open, false);
    assert.throws(() => store.commitVerified(submission(player, 1)), domain('event-closed'));
    f.setNow(START);
    assert.equal(store.listEvents()[0].open, true);
    assert.equal('rulesSignature' in store.listEvents()[0], false);
    const request = submission(player, 1), first = store.commitVerified(request);
    f.setNow(configured.closesAt);
    assert.equal(store.getEvent(configured.eventId).open, false);
    assert.throws(() => store.commitVerified(submission(player, 2)), domain('event-closed'));
    assert.deepEqual(store.commitVerified(request), first);
    store.close();
    const restarted = f.open();
    assert.deepEqual(restarted.lookupSubmission(request), first);
    assert.deepEqual(restarted.commitVerified(request), first);
    assert.equal(restarted.leaderboard(configured.eventId).entries[0].timeMs, first.timeMs);
  });

  test('idempotency is scoped to player, immutable across restarts and conflicting across events', t => {
    const secondEvent = event('ta-esses-v1'), f = fixture(t, [event(), secondEvent]), store = f.open();
    const firstPlayer = store.createIdentity(), secondPlayer = store.createIdentity();
    const request = submission(firstPlayer, 1), first = store.commitVerified(request);
    assert.equal(first.time, 25.12345);
    assert.equal(first.timeMs, 25123);
    assert.deepEqual(store.commitVerified({ ...request, result: verified(1) }), first);
    assert.throws(() => store.lookupSubmission({ ...request, replayHash: hash('different') }), domain('idempotency-conflict'));
    assert.throws(() => store.commitVerified({ ...request, replayHash: hash('different'), result: verified(2, secondEvent) }), domain('idempotency-conflict'));
    assert.notEqual(store.commitVerified(submission(secondPlayer, 1)).submissionId, first.submissionId);
    assert.equal(store.lookupSubmission({ ...request, idempotencyKey: key(2) }), null);
    store.close();
    assert.deepEqual(f.open().lookupSubmission(request), first);
  });

  test('PB uses rounded milliseconds; slower and same-millisecond attempts retain the first receipt', t => {
    const f = fixture(t), store = f.open(), player = store.createIdentity();
    const first = store.commitVerified(submission(player, 1, 20.0004));
    assert.equal(first.improved, true);
    f.setNow(START + 1);
    assert.equal(store.commitVerified(submission(player, 2, 20.0001)).improved, false);
    assert.equal(store.commitVerified(submission(player, 3, 21)).improved, false);
    assert.equal(store.leaderboard(event().eventId).entries[0].receivedAt, START);
    const best = store.commitVerified(submission(player, 4, 19.9994));
    assert.equal(best.timeMs, 19999);
    assert.equal(best.improved, true);
    assert.equal(store.leaderboard(event().eventId).entries[0].receivedAt, START + 1);
    assert.deepEqual(store.lookupSubmission(submission(player, 1)), first);
  });

  test('leaderboard competition ranks share ties, preserve arrival/id ordering and return self outside the limit', t => {
    const f = fixture(t), store = f.open(), players = Array.from({ length: 6 }, () => store.createIdentity());
    const [a, b] = players.slice(0, 2).sort((left, right) => left.playerId.localeCompare(right.playerId));
    // Commit in the opposite order: equal reception time must fall back to playerId.
    store.commitVerified(submission(b, 1, 10.0004));
    store.commitVerified(submission(a, 1, 10.0001));
    f.setNow(START + 1);
    store.commitVerified(submission(players[2], 1, 10));
    for (let index = 3; index < players.length; index++) store.commitVerified(submission(players[index], 1, 10 + index));
    const all = store.leaderboard(event().eventId, { limit: 50 });
    assert.deepEqual(all.entries.map(row => row.rank), [1, 1, 1, 4, 5, 6]);
    assert.deepEqual(all.entries.slice(0, 3).map(row => row.playerId), [a.playerId, b.playerId, players[2].playerId]);
    const page = store.leaderboard(event().eventId, { limit: 2, playerId: players[5].playerId });
    assert.equal(page.entries.length, 2);
    assert.deepEqual(page.self, all.entries[5]);
    assert.equal(store.leaderboard(event().eventId, { playerId: 'unknown-player' }).self, null);
    assert.equal(store.leaderboard(event().eventId).self, null);
  });

  test('rejected rules/results never consume a key or alter rankings; payload and client timestamps are not stored', t => {
    const f = fixture(t), store = f.open(), player = store.createIdentity(), request = submission(player, 1);
    for (const patch of [{ contextKey: 'forged' }, { rulesSignature: 'forged' }]) {
      assert.throws(() => store.commitVerified({ ...request, result: { ...request.result, ...patch } }), domain('rules'));
      assert.equal(store.lookupSubmission(request), null);
    }
    for (const time of [0, 0.0001, -1, NaN, Infinity, -Infinity, '20', null, 180.0001, Number.MAX_VALUE]) {
      assert.throws(() => store.commitVerified({ ...request, result: { ...request.result, time } }), domain('result'));
    }
    for (const patch of [{ status: 'claimed' }, { status: undefined }, { authority: 'client' }, { authority: undefined }]) {
      assert.throws(() => store.commitVerified({ ...request, result: { ...request.result, ...patch } }), domain('result'));
    }
    assert.throws(() => store.commitVerified({ ...request, result: verified(1, event('unknown')) }), domain('event'));
    assert.deepEqual(store.leaderboard(event().eventId).entries, []);
    const accepted = store.commitVerified({ ...request, result: { ...request.result, timeMs: 1, receivedAt: 1, improved: false, playerId: 'forged' } });
    assert.equal(accepted.timeMs, 25123);
    assert.equal(accepted.receivedAt, START);
    assert.equal(accepted.improved, true);
    assert.equal(accepted.playerId, player.playerId);
    const db = new DatabaseSync(f.path);
    try {
      const row = db.prepare('SELECT * FROM submissions').get();
      assert.equal(Object.keys(row).some(name => /ghost|payload|splits|token/.test(name)), false);
      assert.equal(db.prepare('SELECT count(*) AS count FROM submissions').get().count, 1);
    } finally { db.close(); }
    store.close();
    assert.equal(readFileSync(f.path).includes(Buffer.from('do-not-store-ghost')), false);
    assert.equal(readFileSync(f.path).includes(Buffer.from('do-not-store-replay')), false);
  });

  test('malformed identities, keys, hashes, event ids and leaderboard limits fail without SQL diagnostics', t => {
    const f = fixture(t), store = f.open(), player = store.createIdentity(), request = submission(player, 1);
    for (const token of [undefined, null, 2, {}, [], '', 'x'.repeat(10000), "' OR 1=1--", `${player.token}=`, 'a'.repeat(43)]) {
      assert.equal(store.authenticate(token), null);
    }
    for (const idempotencyKey of ['', 'short', 'x'.repeat(81), 'x'.repeat(15) + "'", null, 7]) {
      assert.throws(() => store.commitVerified({ ...request, idempotencyKey }), domain('result'));
      assert.throws(() => store.lookupSubmission({ ...request, idempotencyKey }), domain('result'));
    }
    for (const replayHash of ['', 'g'.repeat(64), 'A'.repeat(64), 'a'.repeat(65), null]) {
      assert.throws(() => store.commitVerified({ ...request, replayHash }), domain('result'));
    }
    for (const playerId of ['', 'x'.repeat(81), "' OR 1=1--", null, 'unknown-player']) {
      assert.throws(() => store.commitVerified({ ...request, playerId }), domain('identity'));
    }
    for (const invalid of [null, undefined, [], 5]) assert.throws(() => store.commitVerified(invalid), domain('result'));
    for (const limit of [0, 51, -1, 1.5, NaN, '20', null]) assert.throws(() => store.leaderboard(event().eventId, { limit }), domain('result'));
    assert.throws(() => store.leaderboard(event().eventId, null), domain('result'));
    assert.throws(() => store.leaderboard('unknown'), domain('event'));
    assert.equal(store.getEvent('unknown'), null);
    assert.equal(store.getEvent({}), null);
    assert.equal(store.leaderboard(event().eventId).entries.length, 0);
  });

  test('trusted configuration is copied, immutable per event id and transactional across restart', t => {
    const configured = event(), f = fixture(t, [configured]), store = f.open();
    configured.name = 'mutated outside store'; configured.contextKey = 'edited';
    assert.equal(store.getEvent(event().eventId).name, 'Óvalo');
    const exposed = store.getEvent(event().eventId); exposed.name = 'edited response';
    assert.equal(store.getEvent(event().eventId).name, 'Óvalo');
    for (const patch of [{ name: 'new name' }, { contextKey: 'new context' }, { rulesSignature: 'new rules' }, { opensAt: START - 1 }, { closesAt: START + 61_000 }]) {
      assert.throws(() => f.open([event('ta-new-v1'), event(undefined, patch)]), domain('configuration'));
    }
    const db = new DatabaseSync(f.path);
    try { assert.equal(db.prepare('SELECT count(*) AS count FROM events').get().count, 1); } finally { db.close(); }
    assert.equal(f.open([event()]).listEvents().length, 1);
    store.close();
    const subset = f.open([]);
    assert.deepEqual(subset.listEvents(), []);
    assert.equal(subset.getEvent(event().eventId), null);
    assert.throws(() => subset.leaderboard(event().eventId), domain('event'));
  });

  test('unsupported schema, foreign database, invalid config and bad clock fail as configuration errors', t => {
    const f = fixture(t);
    for (const events of [null, {}, [event(), event()], [event(undefined, { closesAt: START })], [event(undefined, { contextKey: '' })], [event(undefined, { rulesSignature: 'x'.repeat(16001) })], [event(undefined, { eventId: "'invalid" })], [event(undefined, { opensAt: 0.5 })]]) {
      assert.throws(() => new TimeAttackServiceStore({ path: f.path, journalPath: f.journalPath, create: true, events }), domain('configuration'));
    }
    assert.throws(() => new TimeAttackServiceStore({ path: join(f.directory, 'missing', 'private.sqlite'), journalPath: join(f.directory, 'missing', 'deletions.sqlite'), create: true, events: [event()] }), domain('configuration'));
    assert.throws(() => new TimeAttackServiceStore(null), domain('configuration'));
    assert.throws(() => new TimeAttackServiceStore({ path: f.path, journalPath: f.journalPath, create: true, events: [], now: () => NaN }), domain('configuration'));
    f.open().close();
    const db = new DatabaseSync(f.path);
    db.exec('PRAGMA user_version = 999'); db.close();
    assert.throws(() => f.open(), domain('configuration'));
    const changed = new DatabaseSync(f.path); changed.exec('PRAGMA user_version = 0; CREATE TABLE unrelated (id TEXT)'); changed.close();
    assert.throws(() => f.open(), domain('configuration'));
  });

  test('storage failure rolls back receipt and PB together and permits an identical retry after recovery', t => {
    const f = fixture(t), store = f.open(), player = store.createIdentity(), request = submission(player, 1);
    const db = new DatabaseSync(f.path);
    try {
      db.exec("CREATE TRIGGER fail_best BEFORE INSERT ON personal_bests BEGIN SELECT RAISE(ABORT, 'private SQL error'); END");
      assert.throws(() => store.commitVerified(request), domain('configuration'));
      assert.equal(store.lookupSubmission(request), null);
      assert.equal(store.leaderboard(event().eventId).entries.length, 0);
      assert.equal(db.prepare('SELECT count(*) AS count FROM submissions').get().count, 0);
      db.exec('DROP TRIGGER fail_best');
      assert.equal(store.commitVerified(request).improved, true);
    } finally { db.close(); }
  });

  test('separate SQLite connections serialize concurrent PB updates, identical retries and key conflicts', { timeout: 15000 }, async t => {
    const f = fixture(t), store = f.open(), player = store.createIdentity();
    const requests = [31, 29, 32, 27].map((time, index) => submission(player, index + 1, time));
    const results = await concurrentCommits(f.path, f.journalPath, [event()], requests);
    assert.ok(results.every(result => result.receipt));
    assert.equal(store.leaderboard(event().eventId).entries[0].timeMs, 27000);
    const same = submission(player, 10, 20);
    const duplicates = await concurrentCommits(f.path, f.journalPath, [event()], [same, same, same, same]);
    for (const result of duplicates) assert.deepEqual(result.receipt, duplicates[0].receipt);
    assert.equal(store.leaderboard(event().eventId).entries[0].timeMs, 20000);
    const conflicting = [submission(player, 20, 18), { ...submission(player, 20, 19), replayHash: hash('other') }];
    const conflicts = await concurrentCommits(f.path, f.journalPath, [event()], conflicting);
    assert.equal(conflicts.filter(result => result.error === 'idempotency-conflict').length, 1);
    const accepted = conflicts.find(result => result.receipt).receipt;
    assert.equal(store.leaderboard(event().eventId).entries[0].timeMs, accepted.timeMs);
    const db = new DatabaseSync(f.path);
    try {
      assert.equal(db.prepare('SELECT count(*) AS count FROM submissions').get().count, 6);
      assert.equal(db.prepare('SELECT count(*) AS count FROM personal_bests').get().count, 1);
    } finally { db.close(); }
  });

  test('closed store rejects operations with a sanitized domain error and close remains idempotent', t => {
    const store = fixture(t).open();
    store.close(); store.close();
    for (const operation of [() => store.createIdentity(), () => store.authenticate('bad'), () => store.listEvents(), () => store.getEvent('x'), () => store.leaderboard('x'), () => store.lookupSubmission(null), () => store.commitVerified(null)]) {
      assert.throws(operation, domain('configuration'));
    }
  });
}
