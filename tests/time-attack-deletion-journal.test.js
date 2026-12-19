import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { TimeAttackDeletionJournal, CompetitionDeletionJournalError } from '../server/time-attack-deletion-journal.mjs';

const pilot = index => `p_${String(index).padStart(8, '0')}-0000-4000-8000-000000000000`;
const failure = code => error => error instanceof CompetitionDeletionJournalError && error.code === code && !error.cause;
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function fixture(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rr-deletion-journal-')), filename = path.join(directory, 'deletions.sqlite');
  const journals = [];
  t.after(() => { for (const journal of journals) journal.close(); fs.rmSync(directory, { recursive: true, force: true }); });
  const open = options => { const journal = new TimeAttackDeletionJournal({ path: filename, ...options }); journals.push(journal); return journal; };
  return { directory, filename, open };
}

test('journal persists one stable lineage and contiguous idempotent intents without tokens or names', t => {
  const f = fixture(t), journal = f.open({ create: true }), initial = journal.head();
  assert.match(initial.journalId, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.equal(initial.headSequence, 0);
  assert.deepEqual(journal.append(pilot(1)), { ...initial, headSequence: 1, sequence: 1 });
  for (let i = 0; i < 5; i++) assert.equal(journal.append(pilot(1)).sequence, 1);
  assert.deepEqual(journal.append(pilot(2)), { ...initial, headSequence: 2, sequence: 2 });
  const rows = []; assert.deepEqual(journal.readSince(0, row => rows.push(row)), { ...initial, headSequence: 2, visitedCount: 2 });
  assert.deepEqual(rows, [{ sequence: 1, playerId: pilot(1) }, { sequence: 2, playerId: pilot(2) }]);
  journal.close();
  const reopened = f.open(); assert.deepEqual(reopened.head(), { ...initial, headSequence: 2 });
  assert.equal(reopened.has(pilot(1)), true); assert.equal(reopened.has(pilot(3)), false);
  const db = new DatabaseSync(f.filename, { readOnly: true });
  try {
    assert.deepEqual(db.prepare('PRAGMA table_info(revocations)').all().map(row => row.name), ['sequence', 'player_id']);
    assert.deepEqual(db.prepare('PRAGMA table_info(journal_metadata)').all().map(row => row.name), ['singleton', 'journal_id', 'head_sequence']);
    assert.equal(db.prepare('PRAGMA user_version').get().user_version, 1);
    assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  } finally { db.close(); }
  assert.equal(fs.statSync(f.filename).mode & 0o777, 0o600);
});

test('a pinned journal read excludes a concurrent committed append, then sees it on the next snapshot', t => {
  const f = fixture(t), reader = f.open({ create: true }), writer = f.open();
  reader.append(pilot(1)); reader.append(pilot(2));
  const visited = [];
  const snapshot = reader.readSince(0, row => {
    visited.push(row.sequence);
    if (row.sequence === 1) assert.equal(writer.append(pilot(3)).sequence, 3);
  });
  assert.deepEqual(visited, [1, 2]); assert.equal(snapshot.headSequence, 2);
  const next = []; const later = reader.readSince(2, row => next.push(row));
  assert.deepEqual(next, [{ sequence: 3, playerId: pilot(3) }]); assert.equal(later.headSequence, 3);
});

test('read-only journal validates and reads without changing source bytes or allowing append', t => {
  const f = fixture(t), writer = f.open({ create: true }); writer.append(pilot(1));
  const before = [hash(f.filename), hash(f.filename + '-wal')], reader = f.open({ readOnly: true });
  assert.equal(reader.head().headSequence, 1); assert.equal(reader.has(pilot(1)), true);
  assert.equal(reader.readSince(0, () => {}, { minimumHeadSequence: 1 }).visitedCount, 1);
  assert.throws(() => reader.append(pilot(2)), failure('journal-invalid'));
  assert.deepEqual([hash(f.filename), hash(f.filename + '-wal')], before);
  assert.equal(writer.head().headSequence, 1);
});

test('failed synchronous visitor is sanitized and releases its read transaction', t => {
  const f = fixture(t), journal = f.open({ create: true }); journal.append(pilot(1));
  assert.throws(() => journal.readSince(0, () => { throw new Error('private/path/token-must-not-escape'); }), error => {
    assert.equal(failure('journal-unavailable')(error), true); assert.equal(error.message.includes('private'), false); return true;
  });
  assert.equal(journal.append(pilot(2)).sequence, 2);
  assert.equal(journal.readSince(0, () => {}).visitedCount, 2);
  assert.throws(() => journal.readSince(0, () => Promise.resolve()), failure('journal-invalid'));
  assert.throws(() => journal.readSince(0, () => Promise.reject(new Error('unsupported async visitor'))), failure('journal-invalid'));
  assert.equal(journal.head().headSequence, 2);
});

test('missing files never initialize implicitly and creation never overwrites an existing journal or sidecar', t => {
  const f = fixture(t);
  assert.throws(() => f.open(), failure('journal-missing')); assert.equal(fs.existsSync(f.filename), false);
  const journal = f.open({ create: true }); journal.append(pilot(1)); journal.close();
  const before = hash(f.filename);
  assert.throws(() => f.open({ create: true }), failure('journal-invalid')); assert.equal(hash(f.filename), before);
  const other = path.join(f.directory, 'orphan.sqlite'); fs.writeFileSync(other + '-wal', 'preserve');
  assert.throws(() => new TimeAttackDeletionJournal({ path: other, create: true }), failure('journal-invalid'));
  assert.equal(fs.existsSync(other), false); assert.equal(fs.readFileSync(other + '-wal', 'utf8'), 'preserve');
});

test('final symlinks and replacement of an already open journal are rejected', t => {
  const f = fixture(t), journal = f.open({ create: true }); journal.append(pilot(1));
  const link = path.join(f.directory, 'linked.sqlite'); fs.symlinkSync(f.filename, link);
  assert.throws(() => new TimeAttackDeletionJournal({ path: link }), failure('journal-invalid'));
  const moved = path.join(f.directory, 'moved.sqlite'); fs.renameSync(f.filename, moved);
  fs.writeFileSync(f.filename, 'replacement');
  assert.throws(() => journal.head(), failure('journal-mismatch'));
  assert.throws(() => journal.append(pilot(2)), failure('journal-mismatch'));
  assert.equal(fs.readFileSync(f.filename, 'utf8'), 'replacement');
});

test('head watermarks reject stale prefixes and an open handle rejects a backwards head', t => {
  const f = fixture(t), journal = f.open({ create: true }); journal.append(pilot(1)); journal.append(pilot(2));
  assert.throws(() => journal.readSince(0, () => {}, { minimumHeadSequence: 3 }), failure('journal-behind'));
  assert.throws(() => journal.readSince(3, () => {}), failure('journal-behind'));
  const db = new DatabaseSync(f.filename);
  try { db.exec('BEGIN IMMEDIATE; DELETE FROM revocations WHERE sequence=2; UPDATE journal_metadata SET head_sequence=1; COMMIT;'); }
  finally { db.close(); }
  assert.throws(() => journal.head(), failure('journal-behind'));
  journal.close();
  // A coherent older file alone is not a freshness oracle. External watermarks matter.
  const stale = f.open({ readOnly: true }); assert.equal(stale.head().headSequence, 1);
  assert.throws(() => stale.readSince(0, () => {}, { minimumHeadSequence: 2 }), failure('journal-behind'));
});

test('canonical schema, continuity and SQLite integrity are checked when opening a journal', t => {
  const f = fixture(t), journal = f.open({ create: true });
  for (let i = 1; i <= 3; i++) journal.append(pilot(i)); journal.close();
  const cases = [
    ['gap', 'DELETE FROM revocations WHERE sequence=2'],
    ['tail', 'DELETE FROM revocations WHERE sequence=3'],
    ['version', 'PRAGMA user_version=2'],
    ['journal-mode', 'PRAGMA journal_mode=DELETE'],
    ['extra-table', 'CREATE TABLE unexpected(value TEXT)'],
    ['trigger', 'CREATE TRIGGER unexpected AFTER INSERT ON revocations BEGIN SELECT 1; END'],
    ['bad-binding', "UPDATE journal_metadata SET journal_id='not-a-journal-id'"],
  ];
  for (const [name, sql] of cases) {
    const filename = path.join(f.directory, `${name}.sqlite`); fs.copyFileSync(f.filename, filename);
    const db = new DatabaseSync(filename); try { db.exec(sql); } finally { db.close(); }
    assert.throws(() => new TimeAttackDeletionJournal({ path: filename, readOnly: true }), failure('journal-invalid'));
  }
});

test('RAM journals are explicitly ephemeral and closed handles reject further operations', () => {
  const journal = new TimeAttackDeletionJournal({ path: ':memory:', create: true });
  assert.equal(journal.append(pilot(1)).sequence, 1); journal.close(); journal.close();
  for (const operation of [() => journal.head(), () => journal.append(pilot(2)), () => journal.has(pilot(1)), () => journal.readSince(0, () => {})]) {
    assert.throws(operation, failure('journal-unavailable'));
  }
  assert.throws(() => new TimeAttackDeletionJournal({ path: ':memory:' }), failure('journal-invalid'));
});

test('protected store rejects intersecting SQLite file families before creation or writable opening', async t => {
  const { TimeAttackServiceStore } = await import('../server/time-attack-service-store.mjs');
  const f = fixture(t), configuration = error => error.code === 'configuration';
  for (const suffix of ['-wal', '-shm', '-journal']) for (const reverse of [false, true]) {
    const base = path.join(f.directory, `new-${suffix}-${reverse}`), sidecar = base + suffix;
    const before = fs.readdirSync(f.directory).sort();
    assert.throws(() => new TimeAttackServiceStore({ path: reverse ? sidecar : base,
      journalPath: reverse ? base : sidecar, create: true, events: [] }), configuration);
    assert.deepEqual(fs.readdirSync(f.directory).sort(), before, 'rejected pair must not create main, journal or sidecars');
  }
  const main = path.join(f.directory, 'main.sqlite'), journalPath = path.join(f.directory, 'journal.sqlite');
  const store = new TimeAttackServiceStore({ path: main, journalPath, create: true, events: [] });
  t.after(() => store.close());
  store.createIdentity();
  const originals = () => Object.fromEntries(fs.readdirSync(f.directory).sort().map(name => [name, hash(path.join(f.directory, name))]));
  const before = originals();
  for (const base of [main, journalPath]) for (const suffix of ['-wal', '-shm']) {
    assert.equal(fs.existsSync(base + suffix), true, 'live WAL fixture must expose the reserved file');
    assert.throws(() => new TimeAttackServiceStore({ path: base, journalPath: base + suffix, events: [] }), configuration);
    assert.throws(() => new TimeAttackServiceStore({ path: base + suffix, journalPath: base, events: [] }), configuration);
  }
  assert.deepEqual(originals(), before, 'rejected opens must preserve every live fixture byte');
  store.close();
});
