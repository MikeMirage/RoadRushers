import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

export const COMPETITION_METADATA_SQL = `CREATE TABLE competition_metadata (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  journal_id TEXT NOT NULL,
  applied_sequence INTEGER NOT NULL CHECK (applied_sequence >= 0)
) STRICT`;
const JOURNAL_METADATA_SQL = `CREATE TABLE journal_metadata (
  singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
  journal_id TEXT NOT NULL,
  head_sequence INTEGER NOT NULL CHECK (head_sequence >= 0)
) STRICT`;
const REVOCATIONS_SQL = `CREATE TABLE revocations (
  sequence INTEGER PRIMARY KEY CHECK (sequence > 0),
  player_id TEXT NOT NULL UNIQUE
) STRICT`;
const messages = Object.freeze({
  'journal-missing': 'The existing deletion journal is required.',
  'journal-invalid': 'The deletion journal does not match its reviewed structure.',
  'journal-mismatch': 'The deletion journal does not match this database.',
  'journal-behind': 'The deletion journal is behind a required watermark.',
  'journal-unavailable': 'The durable deletion operation could not complete.',
});
export class CompetitionDeletionJournalError extends Error {
  constructor(code) {
    const safe = Object.hasOwn(messages, code) ? code : 'journal-unavailable';
    super(messages[safe]); this.name = 'CompetitionDeletionJournalError'; this.code = safe;
  }
}
const fail = code => { throw new CompetitionDeletionJournalError(code); };
const safeError = error => error instanceof CompetitionDeletionJournalError ? error : new CompetitionDeletionJournalError('journal-unavailable');
const integer = value => Number.isSafeInteger(value) && value >= 0;
const identifier = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
const journalId = value => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
const normalizeSQL = sql => {
  if (typeof sql !== 'string' || sql.length > 4096) fail('journal-invalid');
  const tokens = sql.match(/[A-Za-z_][A-Za-z_0-9]*|[0-9]+|>=|<=|[(),><=]|\S/g);
  return (tokens || []).map(token => token.toLowerCase()).join(' ');
};
const expectedSchema = [
  { type: 'table', name: 'journal_metadata', tbl_name: 'journal_metadata', sql: normalizeSQL(JOURNAL_METADATA_SQL) },
  { type: 'table', name: 'revocations', tbl_name: 'revocations', sql: normalizeSQL(REVOCATIONS_SQL) },
  { type: 'index', name: 'sqlite_autoindex_revocations_1', tbl_name: 'revocations', sql: null },
];
function canonicalFile(value, create) {
  if (typeof value !== 'string' || !value.length || value.length > 4096 || value.includes('\0')) fail('journal-invalid');
  const absolute = path.resolve(value);
  let filename;
  try { filename = path.join(fs.realpathSync(path.dirname(absolute)), path.basename(absolute)); }
  catch { fail('journal-missing'); }
  if (create) {
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      try { fs.lstatSync(filename + suffix); fail('journal-invalid'); }
      catch (error) { if (error.code !== 'ENOENT') throw safeError(error); }
    }
    const fd = fs.openSync(filename, 'wx', 0o600);
    try { fs.fchmodSync(fd, 0o600); } finally { fs.closeSync(fd); }
  }
  let info;
  try { info = fs.lstatSync(filename); } catch { fail('journal-missing'); }
  if (!info.isFile() || info.isSymbolicLink()) fail('journal-invalid');
  return { filename, dev: info.dev, ino: info.ino };
}
function removeCreated(file) {
  if (!file) return;
  const info = fs.lstatSync(file.filename, { throwIfNoEntry: false });
  if (!info?.isFile() || info.isSymbolicLink() || info.dev !== file.dev || info.ino !== file.ino) return;
  for (const suffix of ['', '-wal', '-shm', '-journal']) fs.rmSync(file.filename + suffix, { force: true });
}

/** Append-only deletion intents for one database lineage, not an authentication
 * proof or a freshness oracle. Stable local paths are operator-controlled.
 * Main writers must hold their main BEGIN IMMEDIATE before append(), so every
 * multi-database operation has one lock order: main -> journal.
 * No ATTACH atomicity is assumed; a durable intent is replayed after main rollback. */
export class TimeAttackDeletionJournal {
  #db; #file = null; #closed = false; #readOnly; #id; #lastHead = -1;
  constructor({ path: filename, create = false, readOnly = false } = {}) {
    let created = null;
    try {
      if (typeof create !== 'boolean' || typeof readOnly !== 'boolean' || create && readOnly) fail('journal-invalid');
      const memory = filename === ':memory:';
      if (memory && (!create || readOnly)) fail('journal-invalid');
      this.#readOnly = readOnly;
      if (!memory) { this.#file = canonicalFile(filename, create); if (create) created = this.#file; }
      this.#db = new DatabaseSync(memory ? filename : this.#file.filename, {
        readOnly, allowExtension: false, defensive: true, enableForeignKeyConstraints: true,
        enableDoubleQuotedStringLiterals: false, timeout: 250,
      });
      this.#db.exec('PRAGMA trusted_schema=OFF;');
      if (!readOnly) {
        if (create) this.#db.exec('PRAGMA journal_mode=WAL;');
        this.#db.exec('PRAGMA synchronous=FULL;');
        if (this.#db.prepare('PRAGMA synchronous').get().synchronous !== 2) fail('journal-invalid');
      }
      if (create) {
        this.#db.exec('BEGIN IMMEDIATE;');
        try {
          this.#db.exec(`${JOURNAL_METADATA_SQL}; ${REVOCATIONS_SQL}; PRAGMA user_version=1;`);
          this.#db.prepare('INSERT INTO journal_metadata VALUES (1, ?, 0)').run(randomUUID());
          this.#db.exec('COMMIT;');
        } catch (error) { if (this.#db.isTransaction) this.#db.exec('ROLLBACK;'); throw error; }
      }
      this.#db.exec('BEGIN;');
      try { this.#validateSchema(); this.#headInTransaction(true); this.#db.exec('COMMIT;'); }
      catch (error) { if (this.#db.isTransaction) this.#db.exec('ROLLBACK;'); throw error; }
      if (create && this.#file) {
        const fd = fs.openSync(path.dirname(this.#file.filename), 'r');
        try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
      }
    } catch (error) {
      try { this.#db?.close(); } catch {} this.#closed = true;
      try { removeCreated(created); } catch {}
      throw safeError(error);
    }
  }
  #check() {
    if (this.#closed) fail('journal-unavailable');
    if (this.#file) {
      let info; try { info = fs.lstatSync(this.#file.filename); } catch { fail('journal-missing'); }
      if (!info.isFile() || info.isSymbolicLink() || info.dev !== this.#file.dev || info.ino !== this.#file.ino) fail('journal-mismatch');
    }
  }
  #validateSchema() {
    if (this.#db.prepare('PRAGMA user_version').get().user_version !== 1) fail('journal-invalid');
    if (this.#db.prepare('PRAGMA journal_mode').get().journal_mode !== (this.#file ? 'wal' : 'memory')) fail('journal-invalid');
    const rows = this.#db.prepare('SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY name LIMIT 4').all()
      .map(row => ({ ...row, sql: row.sql === null ? null : normalizeSQL(row.sql) }));
    if (JSON.stringify(rows) !== JSON.stringify(expectedSchema)) fail('journal-invalid');
    const integrity = this.#db.prepare('PRAGMA integrity_check').all();
    if (integrity.length !== 1 || Object.values(integrity[0])[0] !== 'ok' || this.#db.prepare('PRAGMA foreign_key_check').get()) fail('journal-invalid');
  }
  #headInTransaction(force = false) {
    const rows = this.#db.prepare('SELECT singleton,journal_id,head_sequence FROM journal_metadata LIMIT 2').all(), row = rows[0];
    if (rows.length !== 1 || row.singleton !== 1 || !journalId(row.journal_id) || !integer(row.head_sequence)) fail('journal-invalid');
    if (this.#id && this.#id !== row.journal_id) fail('journal-mismatch');
    if (row.head_sequence < this.#lastHead) fail('journal-behind');
    if (force || row.head_sequence !== this.#lastHead) {
      const count = this.#db.prepare('SELECT COUNT(*) AS count,MIN(sequence) AS first,MAX(sequence) AS last FROM revocations').get();
      if (count.count !== row.head_sequence || row.head_sequence === 0 && (count.first !== null || count.last !== null) ||
        row.head_sequence > 0 && (count.first !== 1 || count.last !== row.head_sequence)) fail('journal-invalid');
    }
    this.#id = row.journal_id; this.#lastHead = row.head_sequence;
    return { journalId: row.journal_id, headSequence: row.head_sequence };
  }
  head() {
    try {
      this.#check(); this.#db.exec('BEGIN;');
      try { const value = this.#headInTransaction(); this.#db.exec('COMMIT;'); return value; }
      catch (error) { if (this.#db.isTransaction) this.#db.exec('ROLLBACK;'); throw error; }
    } catch (error) { throw safeError(error); }
  }
  has(playerId) {
    try { this.#check(); if (!identifier(playerId)) fail('journal-invalid'); return Boolean(this.#db.prepare('SELECT 1 FROM revocations WHERE player_id=?').get(playerId)); }
    catch (error) { throw safeError(error); }
  }
  append(playerId) {
    try {
      this.#check(); if (this.#readOnly || !identifier(playerId)) fail('journal-invalid');
      this.#db.exec('BEGIN IMMEDIATE;');
      try {
        const head = this.#headInTransaction(), previous = this.#db.prepare('SELECT sequence FROM revocations WHERE player_id=?').get(playerId);
        if (previous) { this.#db.exec('COMMIT;'); return { ...head, sequence: previous.sequence }; }
        const sequence = head.headSequence + 1; if (!integer(sequence)) fail('journal-invalid');
        this.#db.prepare('INSERT INTO revocations(sequence,player_id) VALUES (?,?)').run(sequence, playerId);
        this.#db.prepare('UPDATE journal_metadata SET head_sequence=? WHERE singleton=1').run(sequence);
        this.#db.exec('COMMIT;'); this.#lastHead = sequence;
        return { journalId: head.journalId, headSequence: sequence, sequence };
      } catch (error) { if (this.#db.isTransaction) this.#db.exec('ROLLBACK;'); throw error; }
    } catch (error) { throw safeError(error); }
  }
  readSince(sequence, visit, { minimumHeadSequence = 0 } = {}) {
    try {
      this.#check();
      if (!integer(sequence) || !integer(minimumHeadSequence) || typeof visit !== 'function') fail('journal-invalid');
      this.#db.exec('BEGIN;');
      try {
        const head = this.#headInTransaction();
        if (head.headSequence < Math.max(sequence, minimumHeadSequence)) fail('journal-behind');
        let next = sequence + 1, visitedCount = 0;
        for (const row of this.#db.prepare('SELECT sequence,player_id FROM revocations WHERE sequence>? ORDER BY sequence').iterate(sequence)) {
          if (row.sequence !== next || !identifier(row.player_id)) fail('journal-invalid');
          const returned = visit({ sequence: row.sequence, playerId: row.player_id });
          if (returned && typeof returned.then === 'function') {
            // The contract is synchronous; also observe an accidentally rejected
            // promise so rejection of this misuse cannot crash the caller later.
            Promise.resolve(returned).catch(() => undefined); fail('journal-invalid');
          }
          next++; visitedCount++;
        }
        if (next - 1 !== head.headSequence) fail('journal-invalid');
        this.#db.exec('COMMIT;'); return { ...head, visitedCount };
      } catch (error) { if (this.#db.isTransaction) this.#db.exec('ROLLBACK;'); throw error; }
    } catch (error) { throw safeError(error); }
  }
  close() {
    if (this.#closed) return; this.#closed = true;
    try { this.#db.close(); } catch { fail('journal-unavailable'); }
  }
}

/** Trusted synchronous helper. Caller owns a main BEGIN IMMEDIATE and must commit
 * or roll it back. The watermark moves only after every pending intent is applied.
 * A read-only journal is sufficient for restoring an isolated snapshot. */
export function applyPendingDeletions(database, journal, { minimumHeadSequence = 0 } = {}) {
  try {
    if (!database?.isTransaction || !(journal instanceof TimeAttackDeletionJournal) || !integer(minimumHeadSequence)) fail('journal-invalid');
    const rows = database.prepare('SELECT singleton,journal_id,applied_sequence FROM competition_metadata LIMIT 2').all(), metadata = rows[0];
    if (rows.length !== 1 || metadata.singleton !== 1 || !journalId(metadata.journal_id) || !integer(metadata.applied_sequence)) fail('journal-invalid');
    if (journal.head().journalId !== metadata.journal_id) fail('journal-mismatch');
    const ghosts = database.prepare('DELETE FROM verified_ghosts WHERE submission_id IN (SELECT submission_id FROM submissions WHERE player_id=?)');
    const bests = database.prepare('DELETE FROM personal_bests WHERE player_id=?'), submissions = database.prepare('DELETE FROM submissions WHERE player_id=?');
    const identities = database.prepare('DELETE FROM identities WHERE player_id=?');
    let deletedIdentities = 0;
    const head = journal.readSince(metadata.applied_sequence, ({ playerId }) => {
      ghosts.run(playerId); bests.run(playerId); submissions.run(playerId); deletedIdentities += identities.run(playerId).changes;
    }, { minimumHeadSequence });
    if (head.journalId !== metadata.journal_id) fail('journal-mismatch');
    database.prepare('UPDATE competition_metadata SET applied_sequence=? WHERE singleton=1').run(head.headSequence);
    return { journalId: head.journalId, fromSequence: metadata.applied_sequence, appliedSequence: head.headSequence,
      headSequence: head.headSequence, revokedPlayers: head.visitedCount, deletedIdentities };
  } catch (error) { throw safeError(error); }
}
