import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { TimeAttackServiceStore, TimeAttackStoreError } from '../server/time-attack-service-store.mjs';
import { TimeAttackDeletionJournal } from '../server/time-attack-deletion-journal.mjs';

const START = 1_800_000_000_000;
const TTL = 30 * 24 * 60 * 60 * 1000;
const EVENT = Object.freeze({ eventId: 'deletion_consistency_daily', courseEventId: 'ta-oval-v1',
  name: 'Disposable deletion fixture', contextKey: 'deletion-fixture-context', rulesSignature: 'deletion-fixture-rules',
  opensAt: START - 1, closesAt: START + TTL + 100_000 });
const sha = value => createHash('sha256').update(value).digest('hex');
const fileHash = file => sha(readFileSync(file));
const domain = expected => error => {
  assert.ok(error instanceof TimeAttackStoreError);
  assert.equal(error.code, expected);
  assert.equal(error.message, new TimeAttackStoreError(expected).message);
  assert.equal(error.cause, undefined);
  return true;
};

// These are valid storage-boundary results, not a synthetic driving benchmark or
// a second test of the replay verifier. Every file belongs to this test's mkdtemp.
function submission(player, key = 'deletion_fixture_attempt_1', time = 25) {
  return { challengeId: EVENT.eventId, playerId: player.playerId, idempotencyKey: key, replayHash: sha(key),
    result: { status: 'verified-offline', authority: 'resimulated-inputs', eventId: EVENT.courseEventId,
      contextKey: EVENT.contextKey, rulesSignature: EVENT.rulesSignature, time,
      ghost: { version: 1, duration: time, frames: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [time, 1, 0, 0, 0, 0, 0, 0, 0, 1]] },
      splits: { version: 1, contextKey: EVENT.contextKey, gates: Array.from({ length: 8 }, (_, i) => (i + 1) / 8),
        times: Array.from({ length: 8 }, (_, i) => time * (i + 1) / 8), duration: time } } };
}

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'rr-deletion-consistency-'));
  const path = join(directory, 'competition.sqlite'), journalPath = join(directory, 'deletions.sqlite');
  const stores = [], clock = { now: START };
  t.after(() => { try { for (const store of stores) store.close(); } finally { rmSync(directory, { recursive: true, force: true }); } });
  return { directory, path, journalPath, clock, open(extra = {}) {
    const store = new TimeAttackServiceStore({ path, journalPath, create: !existsSync(path),
      events: [EVENT], now: () => clock.now, ...extra });
    stores.push(store); return store;
  }, closeAll() { for (const store of stores) store.close(); } };
}

function sql(file, visit) {
  const db = new DatabaseSync(file, { enableForeignKeyConstraints: true, allowExtension: false, timeout: 250 });
  try { return visit(db); } finally { db.close(); }
}
function journal(f, visit) {
  const value = new TimeAttackDeletionJournal({ path: f.journalPath });
  try { return visit(value); } finally { value.close(); }
}
const watermark = f => sql(f.path, db => db.prepare('SELECT * FROM competition_metadata WHERE singleton=1').get());
const mainState = f => sql(f.path, db => Object.fromEntries([
  'identities', 'submissions', 'personal_bests', 'verified_ghosts', 'competition_metadata',
].map(table => [table, db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()])));
const ledgerState = f => sql(f.journalPath, db => ({
  metadata: db.prepare('SELECT * FROM journal_metadata WHERE singleton=1').get(),
  revocations: db.prepare('SELECT * FROM revocations ORDER BY sequence').all(),
}));
function seed(store, count = 2) {
  const players = Array.from({ length: count }, () => store.createIdentity());
  const requests = players.map((player, i) => submission(player, `deletion_seed_attempt_${i}`, 25 + i));
  const receipts = requests.map(request => store.commitChallengeVerified(request));
  return { players, requests, receipts };
}
function onlySurvivor(store, f, seeded, survivorIndex = 1) {
  const survivor = seeded.players[survivorIndex], receipt = seeded.receipts[survivorIndex];
  const board = store.challengeLeaderboard(EVENT.eventId);
  assert.deepEqual(board.entries.map(row => row.playerId), [survivor.playerId]);
  assert.equal(board.entries[0].submissionId, receipt.submissionId);
  assert.equal(store.ghost(EVENT.eventId, receipt.submissionId).playerId, survivor.playerId);
  assert.deepEqual(store.lookupChallengeSubmission(seeded.requests[survivorIndex]), receipt);
  sql(f.path, db => {
    for (const table of ['identities', 'submissions', 'personal_bests', 'verified_ghosts']) {
      assert.equal(db.prepare(`SELECT count(*) AS n FROM ${table}`).get().n, 1);
    }
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
  });
}

test('durable intent survives main rollback; an already-open store fails closed and then reconciles before reads or commit', t => {
  const f = fixture(t), first = f.open(), seeded = seed(first), second = f.open();
  const [deleted, rival] = seeded.players, before = mainState(f);
  sql(f.path, db => db.exec("CREATE TRIGGER fail_delete BEFORE DELETE ON identities BEGIN SELECT RAISE(ABORT,'private deletion failure'); END"));
  assert.throws(() => first.deleteIdentity(deleted.token), domain('configuration'));
  assert.deepEqual(mainState(f), before, 'failed main transaction must preserve both rows and watermark');
  assert.equal(journal(f, log => log.has(deleted.playerId)), true);
  assert.equal(journal(f, log => log.head().headSequence), 1);
  // While applying the intent still fails, no API may expose the old profile.
  for (const operation of [() => second.assertServingReady(), () => second.authenticate(deleted.token),
    () => second.commitChallengeVerified(submission(deleted, 'late_worker_attempt_1')),
    () => second.ghost(EVENT.eventId, seeded.receipts[0].submissionId), () => second.challengeLeaderboard(EVENT.eventId)]) {
    assert.throws(operation, domain('configuration'));
  }
  assert.deepEqual(mainState(f), before);
  sql(f.path, db => db.exec('DROP TRIGGER fail_delete'));
  assert.throws(() => second.ghost(EVENT.eventId, seeded.receipts[0].submissionId), domain('ghost-unavailable'));
  assert.equal(second.authenticate(deleted.token), null);
  assert.throws(() => second.commitChallengeVerified(submission(deleted, 'late_worker_attempt_2')), domain('identity'));
  assert.throws(() => second.lookupChallengeSubmission(seeded.requests[0]), domain('identity'));
  assert.equal(second.authenticate(rival.token).playerId, rival.playerId);
  assert.equal(watermark(f).applied_sequence, 1);
  onlySurvivor(second, f, seeded);
});

test('startup reconciles a committed intent before any public operation and preserves another pilot exactly', t => {
  const f = fixture(t), store = f.open(), seeded = seed(store);
  const beforeGhost = store.ghost(EVENT.eventId, seeded.receipts[1].submissionId);
  f.closeAll();
  // Durable boundary equivalent to a process ending after journal commit but
  // before main commit. This does not claim to simulate hardware power loss.
  journal(f, log => log.append(seeded.players[0].playerId));
  assert.equal(watermark(f).applied_sequence, 0);
  const restarted = f.open();
  assert.equal(watermark(f).applied_sequence, 1, 'constructor must reconcile before returning');
  assert.equal(sql(f.path, db => db.prepare('SELECT count(*) AS n FROM identities').get().n), 1);
  restarted.assertServingReady();
  assert.equal(restarted.authenticate(seeded.players[0].token), null);
  assert.deepEqual(restarted.ghost(EVENT.eventId, seeded.receipts[1].submissionId), beforeGhost);
  onlySurvivor(restarted, f, seeded);
});

test('two pending intents and their applied watermark commit as one complete prefix', t => {
  const f = fixture(t), store = f.open(), seeded = seed(store, 3);
  const [first, second] = seeded.players, before = mainState(f);
  journal(f, log => { log.append(first.playerId); log.append(second.playerId); });
  sql(f.path, db => db.prepare(`CREATE TRIGGER fail_second_delete BEFORE DELETE ON identities
    WHEN OLD.player_id='${second.playerId}' BEGIN SELECT RAISE(ABORT,'private second deletion failure'); END`).run());
  assert.throws(() => store.assertServingReady(), domain('configuration'));
  assert.deepEqual(mainState(f), before, 'failure on second pilot must roll back the first purge and watermark');
  sql(f.path, db => db.exec('DROP TRIGGER fail_second_delete'));
  store.assertServingReady();
  assert.equal(watermark(f).applied_sequence, 2);
  assert.equal(store.authenticate(first.token), null); assert.equal(store.authenticate(second.token), null);
  onlySurvivor(store, f, seeded, 2);
});

test('a locked journal prevents DELETE acknowledgement or main mutation; retry works after the writer releases it', t => {
  const f = fixture(t), store = f.open(), seeded = seed(store), before = mainState(f);
  const lock = new DatabaseSync(f.journalPath, { allowExtension: false, timeout: 250 });
  try {
    lock.exec('BEGIN IMMEDIATE');
    assert.throws(() => store.deleteIdentity(seeded.players[0].token), domain('configuration'));
    assert.deepEqual(mainState(f), before);
    assert.equal(lock.prepare('SELECT head_sequence FROM journal_metadata WHERE singleton=1').get().head_sequence, 0);
    assert.equal(lock.prepare('SELECT count(*) AS n FROM revocations').get().n, 0);
    lock.exec('ROLLBACK');
  } finally { if (lock.isTransaction) lock.exec('ROLLBACK'); lock.close(); }
  assert.deepEqual(store.deleteIdentity(seeded.players[0].token), { deleted: true });
  assert.equal(journal(f, log => log.head().headSequence), 1);
  onlySurvivor(store, f, seeded);
});

test('expired and repeated DELETE stays idempotent and the journal contains only IDs and sequence metadata', t => {
  const f = fixture(t), store = f.open(), seeded = seed(store), player = seeded.players[0];
  f.clock.now = START + 1000;
  store.renewIdentity(seeded.players[1].token);
  f.clock.now = player.expiresAt;
  assert.equal(store.authenticate(player.token), null);
  assert.throws(() => store.renewIdentity(player.token), domain('identity'));
  assert.deepEqual(store.deleteIdentity(player.token), { deleted: true });
  assert.deepEqual(store.deleteIdentity(player.token), { deleted: true });
  assert.deepEqual(store.deleteIdentity(Buffer.alloc(32, 17).toString('base64url')), { deleted: true });
  const state = ledgerState(f);
  assert.equal(state.metadata.head_sequence, 1);
  assert.deepEqual(state.revocations.map(row => ({ ...row })), [{ sequence: 1, player_id: player.playerId }]);
  sql(f.journalPath, db => {
    assert.deepEqual(db.prepare('PRAGMA table_info(revocations)').all().map(row => row.name), ['sequence', 'player_id']);
    assert.deepEqual(db.prepare('PRAGMA table_info(journal_metadata)').all().map(row => row.name), ['singleton', 'journal_id', 'head_sequence']);
  });
  const serialized = JSON.stringify(state);
  for (const identity of seeded.players) {
    assert.equal(serialized.includes(identity.token), false); assert.equal(serialized.includes(identity.displayName), false);
  }
  assert.throws(() => store.commitChallengeVerified(submission(player, 'expired_deleted_worker')), domain('identity'));
  onlySurvivor(store, f, seeded);
});

test('a missing journal is not silently recreated and cannot reopen its bound main database', t => {
  const f = fixture(t), store = f.open(); seed(store); f.closeAll();
  const before = fileHash(f.path), absent = `${f.journalPath}.preserved`;
  renameSync(f.journalPath, absent);
  assert.throws(() => f.open(), domain('configuration'));
  assert.equal(existsSync(f.journalPath), false); assert.equal(fileHash(f.path), before);
});

test('a foreign journal with an otherwise valid schema cannot bind to an existing main database', t => {
  const f = fixture(t), other = fixture(t); seed(f.open()); other.open(); f.closeAll(); other.closeAll();
  const before = fileHash(f.path), original = watermark(f), foreignBefore = fileHash(other.journalPath);
  assert.notEqual(original.journal_id, ledgerState(other).metadata.journal_id);
  assert.throws(() => f.open({ journalPath: other.journalPath }), domain('configuration'));
  assert.equal(fileHash(f.path), before); assert.equal(fileHash(other.journalPath), foreignBefore);
  assert.deepEqual(watermark(f), original);
});

test('a missing entry inside the known journal prefix fails closed without changing main', t => {
  const f = fixture(t), store = f.open(), seeded = seed(store);
  for (const player of seeded.players) store.deleteIdentity(player.token);
  f.closeAll();
  assert.equal(watermark(f).applied_sequence, 2);
  sql(f.journalPath, db => db.exec('DELETE FROM revocations WHERE sequence=1'));
  const before = fileHash(f.path);
  assert.throws(() => f.open(), domain('configuration'));
  assert.equal(fileHash(f.path), before);
});

test('a structurally consistent old journal behind the main watermark is rejected, not adopted', t => {
  const f = fixture(t), store = f.open(), seeded = seed(store);
  store.deleteIdentity(seeded.players[0].token); f.closeAll();
  assert.equal(watermark(f).applied_sequence, 1);
  sql(f.journalPath, db => db.exec('BEGIN IMMEDIATE; DELETE FROM revocations; UPDATE journal_metadata SET head_sequence=0; COMMIT;'));
  const before = fileHash(f.path);
  assert.throws(() => f.open(), domain('configuration'));
  assert.equal(fileHash(f.path), before);
  assert.equal(ledgerState(f).metadata.head_sequence, 0);
  // The main watermark is the independent knowledge in this case. Rewinding
  // both files to a mutually consistent older state is outside this guarantee.
});

test('unsupported journal schema cannot reopen a protected store or mutate its main file', t => {
  const f = fixture(t), store = f.open(); seed(store); f.closeAll();
  sql(f.journalPath, db => db.exec('PRAGMA user_version=999'));
  const before = fileHash(f.path);
  assert.throws(() => f.open(), domain('configuration'));
  assert.equal(fileHash(f.path), before);
});

test('memory stores use protected paired state and reject a deleted pilot at commit', t => {
  const store = new TimeAttackServiceStore({ path: ':memory:', events: [EVENT], now: () => START });
  t.after(() => store.close());
  store.assertServingReady();
  const seeded = seed(store);
  assert.deepEqual(store.deleteIdentity(seeded.players[0].token), { deleted: true });
  assert.equal(store.authenticate(seeded.players[0].token), null);
  assert.throws(() => store.commitChallengeVerified(submission(seeded.players[0], 'memory_stale_worker')), domain('identity'));
  assert.equal(store.challengeLeaderboard(EVENT.eventId).entries[0].playerId, seeded.players[1].playerId);
});

test('explicit isolated legacy mode remains schema2 and cannot assert readiness to serve HTTP', t => {
  const f = fixture(t), store = f.open({ legacyIsolated: true, journalPath: undefined, create: false });
  const player = store.createIdentity();
  assert.equal(sql(f.path, db => db.prepare('PRAGMA user_version').get().user_version), 2);
  assert.equal(store.authenticate(player.token).playerId, player.playerId);
  assert.throws(() => store.assertServingReady(), domain('configuration'));
  assert.equal(existsSync(f.journalPath), false);
});
