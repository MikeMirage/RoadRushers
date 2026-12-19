import fs from 'node:fs/promises';
import { constants as FS } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { DatabaseSync, backup } from 'node:sqlite';
import { TimeAttackDeletionJournal, applyPendingDeletions, COMPETITION_METADATA_SQL } from './time-attack-deletion-journal.mjs';

const FORMAT = 'prl.competition-backup.v2', LEGACY_FORMAT = 'prl.competition-backup.v1';
const DATABASE = 'competition.sqlite', MANIFEST = 'manifest.json', RECEIPT = 'restore-receipt.json';
const MANIFEST_MAX_BYTES = 16 * 1024;
const TABLES = ['identities', 'events', 'submissions', 'personal_bests', 'verified_ghosts'];
const MESSAGES = Object.freeze({
  'source-invalid': 'The source must be an existing regular local file or backup directory.',
  'destination-exists': 'The destination already exists. Choose a new directory.',
  'destination-invalid': 'The destination requires an existing accessible parent directory.',
  'manifest-invalid': 'The backup manifest is missing or unsupported.',
  'schema-invalid': 'The database does not match the reviewed competition schema.',
  'snapshot-invalid': 'The database snapshot is not a valid standalone competition database.',
  'snapshot-mismatch': 'The snapshot does not match its manifest.',
  'journal-missing': 'An existing deletion journal is required.',
  'journal-invalid': 'The deletion journal is invalid or not safely located.',
  'journal-mismatch': 'The deletion journal belongs to another competition store.',
  'journal-behind': 'The deletion journal is older than the required snapshot boundary.',
  'journal-unavailable': 'The deletion journal is unavailable.',
  'recovery-failed': 'The isolated recovery operation could not complete.',
});
export class CompetitionRecoveryError extends Error {
  constructor(code) {
    const safe = Object.hasOwn(MESSAGES, code) ? code : 'recovery-failed';
    super(MESSAGES[safe]); this.name = 'CompetitionRecoveryError'; this.code = safe;
  }
}
const fail = code => { throw new CompetitionRecoveryError(code); };
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const shape = (value, keys) => record(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = value => Number.isSafeInteger(value) && value >= 0;
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const journalId = value => typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
function recoveryError(error) {
  return error instanceof CompetitionRecoveryError ? error : new CompetitionRecoveryError(
    error?.name === 'CompetitionDeletionJournalError' && Object.hasOwn(MESSAGES, error.code) ? error.code : 'recovery-failed');
}
const safePath = (value, code) => {
  if (typeof value !== 'string' || !value.length || value.length > 4096 || value.includes('\0')) fail(code);
  return path.resolve(value);
};

// A review boundary, not schema discovery or migration. Match the actual schema
// produced by TimeAttackServiceStore v1 -> v2, including its CHECK/FK constraints.
// This module deliberately does not import the store, game or physics modules.
const REVIEWED_SQL = {
  identities: `CREATE TABLE identities (
    player_id TEXT PRIMARY KEY, display_name TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL CHECK (created_at >= 0), expires_at INTEGER NOT NULL CHECK (expires_at > created_at)
  ) STRICT`,
  events: `CREATE TABLE events (
    event_id TEXT PRIMARY KEY, name TEXT NOT NULL, context_key TEXT NOT NULL, rules_signature TEXT NOT NULL,
    opens_at INTEGER NOT NULL CHECK (opens_at >= 0), closes_at INTEGER NOT NULL CHECK (closes_at > opens_at), course_event_id TEXT
  ) STRICT`,
  submissions: `CREATE TABLE submissions (
    submission_id TEXT PRIMARY KEY, event_id TEXT NOT NULL REFERENCES events(event_id), player_id TEXT NOT NULL REFERENCES identities(player_id),
    idempotency_key TEXT NOT NULL, replay_hash TEXT NOT NULL, time REAL NOT NULL CHECK (time > 0), time_ms INTEGER NOT NULL CHECK (time_ms >= 0),
    improved INTEGER NOT NULL CHECK (improved IN (0, 1)), received_at INTEGER NOT NULL CHECK (received_at >= 0), UNIQUE (player_id, idempotency_key)
  ) STRICT`,
  personal_bests: `CREATE TABLE personal_bests (
    event_id TEXT NOT NULL REFERENCES events(event_id), player_id TEXT NOT NULL REFERENCES identities(player_id),
    submission_id TEXT NOT NULL UNIQUE REFERENCES submissions(submission_id), PRIMARY KEY (event_id, player_id)
  ) STRICT`,
  verified_ghosts: `CREATE TABLE verified_ghosts (
    submission_id TEXT PRIMARY KEY REFERENCES submissions(submission_id), payload TEXT NOT NULL CHECK (length(CAST(payload AS BLOB)) <= 2097152)
  ) STRICT`,
  submissions_event_time: 'CREATE INDEX submissions_event_time ON submissions(event_id, time_ms, received_at, player_id)',
};
const AUTO_INDEXES = { identities: 2, events: 1, submissions: 2, personal_bests: 2, verified_ghosts: 1 };

// Token boundaries are retained: whitespace/case differences are harmless, but
// quoted identifiers, comments, functions or extra constraints are not approved.
function normalizeSQL(sql) {
  if (typeof sql !== 'string' || sql.length > 16384) fail('schema-invalid');
  const tokens = [], token = /\s+|[A-Za-z_][A-Za-z_0-9]*|[0-9]+|>=|<=|[(),><=]/gy;
  let position = 0;
  while (position < sql.length) {
    token.lastIndex = position;
    const match = token.exec(sql);
    if (!match) fail('schema-invalid');
    if (!/^\s+$/.test(match[0])) tokens.push(match[0].toLowerCase());
    position = token.lastIndex;
  }
  return tokens.join(' ');
}
function schemaFor(version) {
  const sql = version === 3 ? { ...REVIEWED_SQL, competition_metadata: COMPETITION_METADATA_SQL } : REVIEWED_SQL;
  return [
  ...Object.entries(sql).map(([name, sql]) => ({ type: name === 'submissions_event_time' ? 'index' : 'table', name,
    table: name === 'submissions_event_time' ? 'submissions' : name, sql: normalizeSQL(sql) })),
  ...Object.entries(AUTO_INDEXES).flatMap(([table, count]) => Array.from({ length: count }, (_, index) => ({
    type: 'index', name: `sqlite_autoindex_${table}_${index + 1}`, table, sql: null,
  }))),
].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

function openDatabase(filename, readOnly) {
  const database = new DatabaseSync(filename, {
    readOnly, allowExtension: false, defensive: true, enableForeignKeyConstraints: true,
    enableDoubleQuotedStringLiterals: false, timeout: 5000,
  });
  try { database.exec('PRAGMA trusted_schema=OFF;'); return database; }
  catch (error) { database.close(); throw error; }
}

function validateDatabase(database, legacyIsolated = false) {
  const version = legacyIsolated ? 2 : 3;
  if (database.prepare('PRAGMA user_version').get().user_version !== version) fail('schema-invalid');
  const expectedSchema = schemaFor(version), expectedSchemaJSON = JSON.stringify(expectedSchema);
  // Reject triggers, views, virtual tables and unreviewed SQL before querying data
  // or executing integrity checks. No SQL from the file/manifest is executed.
  const rows = database.prepare(`SELECT type, name, tbl_name, sql FROM sqlite_schema ORDER BY name LIMIT ${expectedSchema.length + 1}`).all();
  const actual = rows.map(row => ({ type: row.type, name: row.name, table: row.tbl_name,
    sql: row.sql === null ? null : normalizeSQL(row.sql) }));
  if (JSON.stringify(actual) !== expectedSchemaJSON) fail('schema-invalid');
  const integrity = database.prepare('PRAGMA integrity_check').all();
  if (integrity.length !== 1 || Object.values(integrity[0])[0] !== 'ok' || database.prepare('PRAGMA foreign_key_check').get()) fail('snapshot-invalid');
  const counts = {};
  for (const table of TABLES) {
    const count = database.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count;
    if (!integer(count)) fail('snapshot-invalid');
    counts[table] = count;
  }
  let journal = null;
  if (!legacyIsolated) {
    const rows = database.prepare('SELECT singleton, journal_id, applied_sequence FROM competition_metadata LIMIT 2').all();
    if (rows.length !== 1 || rows[0].singleton !== 1 || !journalId(rows[0].journal_id) || !integer(rows[0].applied_sequence)) fail('schema-invalid');
    journal = { journalId: rows[0].journal_id, appliedSequence: rows[0].applied_sequence };
  }
  return { schemaVersion: version, schemaSQLSha256: sha256(expectedSchemaJSON), counts, journal };
}

async function canonicalEntry(value, kind) {
  const absolute = safePath(value, 'source-invalid');
  try {
    // Parent aliases such as macOS /tmp are supported. The final entry itself
    // must not be a symlink, even if it points to a valid database/directory.
    const parent = await fs.realpath(path.dirname(absolute)), filename = path.join(parent, path.basename(absolute));
    const info = await fs.lstat(filename);
    if (info.isSymbolicLink() || !(kind === 'directory' ? info.isDirectory() : info.isFile())) fail('source-invalid');
    return { filename, info };
  } catch (error) { throw error instanceof CompetitionRecoveryError ? error : new CompetitionRecoveryError('source-invalid'); }
}

async function claimDirectory(value) {
  const absolute = safePath(value, 'destination-invalid');
  let directory;
  try { directory = path.join(await fs.realpath(path.dirname(absolute)), path.basename(absolute)); }
  catch { fail('destination-invalid'); }
  try { await fs.mkdir(directory, { mode: 0o700 }); }
  catch (error) { fail(error?.code === 'EEXIST' ? 'destination-exists' : 'destination-invalid'); }
  // Record ownership immediately, before anything else that may fail. Cleanup
  // never removes a pre-existing directory or a replacement with a different inode.
  const info = await fs.lstat(directory);
  return { directory, dev: info.dev, ino: info.ino };
}
async function removeOwned(owned) {
  if (!owned) return;
  const info = await fs.lstat(owned.directory).catch(() => null);
  if (info?.isDirectory() && !info.isSymbolicLink() && info.dev === owned.dev && info.ino === owned.ino) {
    await fs.rm(owned.directory, { recursive: true, force: true });
  }
}
async function syncFile(filename) {
  const handle = await fs.open(filename, FS.O_RDONLY | FS.O_NOFOLLOW);
  try { await handle.sync(); } finally { await handle.close(); }
}
async function fileDigest(filename) {
  const handle = await fs.open(filename, FS.O_RDONLY | FS.O_NOFOLLOW);
  try {
    if (!(await handle.stat()).isFile()) fail('source-invalid');
    const hash = createHash('sha256'), buffer = Buffer.alloc(64 * 1024);
    let bytes = 0;
    while (true) {
      const read = await handle.read(buffer, 0, buffer.length, null);
      if (!read.bytesRead) break;
      hash.update(buffer.subarray(0, read.bytesRead)); bytes += read.bytesRead;
      if (!integer(bytes)) fail('snapshot-invalid');
    }
    return { bytes, sha256: hash.digest('hex') };
  } finally { await handle.close(); }
}
async function copyRegular(source, target) {
  const input = await fs.open(source, FS.O_RDONLY | FS.O_NOFOLLOW);
  let output;
  try {
    if (!(await input.stat()).isFile()) fail('source-invalid');
    output = await fs.open(target, 'wx', 0o600); await output.chmod(0o600);
    const buffer = Buffer.alloc(64 * 1024);
    while (true) {
      const read = await input.read(buffer, 0, buffer.length, null);
      if (!read.bytesRead) break;
      let offset = 0;
      while (offset < read.bytesRead) {
        const written = await output.write(buffer, offset, read.bytesRead - offset, null);
        if (!written.bytesWritten) fail('recovery-failed');
        offset += written.bytesWritten;
      }
    }
    await output.sync();
  } finally { await input.close(); if (output) await output.close(); }
}
async function standalone(filename) {
  for (const suffix of ['-wal', '-shm', '-journal']) {
    try { await fs.lstat(filename + suffix); fail('snapshot-invalid'); }
    catch (error) { if (error?.code !== 'ENOENT') throw error; }
  }
  const handle = await fs.open(filename, FS.O_RDONLY | FS.O_NOFOLLOW);
  try {
    const header = Buffer.alloc(100), read = await handle.read(header, 0, header.length, 0);
    if (read.bytesRead !== 100 || header.subarray(0, 16).toString('binary') !== 'SQLite format 3\0' || header[18] !== 1 || header[19] !== 1) fail('snapshot-invalid');
  } finally { await handle.close(); }
}
async function inspectSnapshot(filename, legacyIsolated = false) {
  await standalone(filename);
  let database;
  try { database = openDatabase(filename, true); return validateDatabase(database, legacyIsolated); }
  catch (error) { throw error instanceof CompetitionRecoveryError ? error : new CompetitionRecoveryError('snapshot-invalid'); }
  finally { database?.close(); }
}
async function writeManifest(directory, manifest, name = MANIFEST) {
  const handle = await fs.open(path.join(directory, name), 'wx', 0o600);
  try { await handle.chmod(0o600); await handle.writeFile(JSON.stringify(manifest, null, 2) + '\n'); await handle.sync(); }
  finally { await handle.close(); }
  // Publish the manifest last. Interrupted partial directories are never valid backups.
  const parent = await fs.open(directory, 'r');
  try { await parent.sync(); } finally { await parent.close(); }
  const containingDirectory = await fs.open(path.dirname(directory), 'r');
  try { await containingDirectory.sync(); } finally { await containingDirectory.close(); }
}
function validManifest(value, legacyIsolated) {
  return shape(value, legacyIsolated ? ['format', 'createdAt', 'database', 'counts'] : ['format', 'createdAt', 'database', 'counts', 'journal']) && value.format === (legacyIsolated ? LEGACY_FORMAT : FORMAT) &&
    typeof value.createdAt === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.createdAt) &&
    Number.isFinite(Date.parse(value.createdAt)) && new Date(value.createdAt).toISOString() === value.createdAt &&
    shape(value.database, ['file', 'bytes', 'sha256', 'schemaVersion', 'schemaSQLSha256']) && value.database.file === DATABASE &&
    integer(value.database.bytes) && value.database.bytes >= 100 && digest(value.database.sha256) && value.database.schemaVersion === (legacyIsolated ? 2 : 3) && digest(value.database.schemaSQLSha256) &&
    shape(value.counts, TABLES) && TABLES.every(table => integer(value.counts[table])) &&
    (legacyIsolated || shape(value.journal, ['journalId', 'appliedSequence', 'observedHeadSequence']) && journalId(value.journal.journalId) &&
      integer(value.journal.appliedSequence) && integer(value.journal.observedHeadSequence) && value.journal.observedHeadSequence >= value.journal.appliedSequence);
}
async function readManifest(directory, legacyIsolated) {
  let handle;
  try {
    handle = await fs.open(path.join(directory, MANIFEST), FS.O_RDONLY | FS.O_NOFOLLOW);
    const info = await handle.stat();
    if (!info.isFile() || info.size > MANIFEST_MAX_BYTES) fail('manifest-invalid');
    // One extra byte detects a concurrent growth without an unbounded read.
    const buffer = Buffer.alloc(MANIFEST_MAX_BYTES + 1);
    let bytes = 0;
    while (bytes < buffer.length) {
      const read = await handle.read(buffer, bytes, buffer.length - bytes, bytes);
      if (!read.bytesRead) break;
      bytes += read.bytesRead;
    }
    if (bytes > MANIFEST_MAX_BYTES) fail('manifest-invalid');
    const manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytes)));
    if (!validManifest(manifest, legacyIsolated)) fail('manifest-invalid');
    return { manifest, sha256: sha256(buffer.subarray(0, bytes)) };
  } catch (error) { throw error instanceof CompetitionRecoveryError ? error : new CompetitionRecoveryError('manifest-invalid'); }
  finally { if (handle) await handle.close(); }
}

function legacyOption(value) {
  if (typeof value !== 'boolean') fail('recovery-failed');
  return value;
}
const inside = (file, directory) => file === directory || file.startsWith(directory + path.sep);
async function separateSQLiteFamilies(main, journal) {
  const family = file => ['', '-wal', '-shm', '-journal'].map(suffix => file + suffix);
  const sources = family(main), journals = family(journal);
  if (sources.some(file => journals.includes(file))) fail('journal-invalid');
  // Read-only SQLite can still use/create WAL/SHM coordination files. Reject
  // aliases before opening either database, not after SQLite touches a sidecar.
  const inodes = new Set();
  for (const [files, source] of [[sources, true], [journals, false]]) {
    for (const file of files) {
      let info;
      try { info = await fs.lstat(file); }
      catch (error) { if (error?.code === 'ENOENT') continue; fail('journal-invalid'); }
      if (info.isSymbolicLink() || !info.isFile()) fail('journal-invalid');
      const inode = `${info.dev}:${info.ino}`;
      if (source) inodes.add(inode);
      else if (inodes.has(inode)) fail('journal-invalid');
    }
  }
}
async function existingJournal(journalPath, { legacyIsolated, destinationDirectory, backupDirectory, sourcePath }) {
  if (legacyIsolated) {
    if (journalPath !== undefined) fail('journal-invalid');
    return null;
  }
  if (journalPath === undefined) fail('journal-missing');
  const absolute = safePath(journalPath, 'journal-invalid');
  try { await fs.lstat(absolute); }
  catch (error) { fail(error?.code === 'ENOENT' ? 'journal-missing' : 'journal-invalid'); }
  let checked;
  try { checked = await canonicalEntry(absolute, 'file'); }
  catch { fail('journal-invalid'); }
  // The journal must survive cleanup and remains independent of immutable archives.
  const destination = safePath(destinationDirectory, 'destination-invalid');
  let parent;
  try { parent = await fs.realpath(path.dirname(destination)); }
  catch { fail('destination-invalid'); }
  const canonicalDestination = path.join(parent, path.basename(destination));
  if (inside(checked.filename, canonicalDestination) || backupDirectory && inside(checked.filename, backupDirectory) ||
      sourcePath && checked.filename === sourcePath) fail('journal-invalid');
  if (sourcePath || backupDirectory) await separateSQLiteFamilies(sourcePath || path.join(backupDirectory, DATABASE), checked.filename);
  return new TimeAttackDeletionJournal({ path: checked.filename, create: false, readOnly: true });
}
function journalBoundary(journal, metadata, minimumHeadSequence = metadata.appliedSequence) {
  const head = journal.readSince(0, () => {}, { minimumHeadSequence });
  if (head.journalId !== metadata.journalId) fail('journal-mismatch');
  if (!integer(head.headSequence) || head.headSequence < minimumHeadSequence) fail('journal-behind');
  return { ...metadata, observedHeadSequence: head.headSequence };
}
function sameSnapshot(inspected, manifest) {
  if (inspected.schemaSQLSha256 !== manifest.database.schemaSQLSha256 ||
      TABLES.some(table => inspected.counts[table] !== manifest.counts[table]) ||
      inspected.journal && (inspected.journal.journalId !== manifest.journal.journalId ||
        inspected.journal.appliedSequence !== manifest.journal.appliedSequence)) fail('snapshot-mismatch');
}
function makeDatabase(measured, inspected) {
  return { file: DATABASE, ...measured, schemaVersion: inspected.schemaVersion, schemaSQLSha256: inspected.schemaSQLSha256 };
}

/** Protected snapshots bind schema 3 to an EXISTING independent deletion journal.
 * Explicit legacy isolation accepts only schema 2; it never reconciles deletions.
 * Parent directories are operator-controlled, not a same-UID race sandbox. */
export async function backupCompetition({ sourcePath, journalPath, destinationDirectory, legacyIsolated = false } = {}) {
  let owned, source, journal;
  try {
    legacyOption(legacyIsolated);
    const checked = await canonicalEntry(sourcePath, 'file');
    journal = await existingJournal(journalPath, { legacyIsolated, destinationDirectory, sourcePath: checked.filename });
    owned = await claimDirectory(destinationDirectory); await fs.chmod(owned.directory, 0o700);
    const target = path.join(owned.directory, DATABASE), createdAt = new Date().toISOString();
    source = openDatabase(checked.filename, true);
    source.exec('BEGIN;');
    source.prepare('SELECT count(*) FROM sqlite_schema').get();
    const original = validateDatabase(source, legacyIsolated);
    const boundary = journal ? journalBoundary(journal, original.journal) : null;
    const empty = await fs.open(target, 'wx', 0o600); await empty.chmod(0o600); await empty.close();
    await backup(source, target, { rate: 100 });
    source.exec('ROLLBACK;'); source.close(); source = null;
    let snapshot;
    try {
      snapshot = openDatabase(target, false);
      const copied = validateDatabase(snapshot, legacyIsolated);
      if (JSON.stringify(copied) !== JSON.stringify(original)) fail('snapshot-mismatch');
      snapshot.exec('PRAGMA synchronous=FULL;');
      if (snapshot.prepare('PRAGMA journal_mode=DELETE').get().journal_mode !== 'delete') fail('snapshot-invalid');
    } finally { snapshot?.close(); }
    await fs.chmod(target, 0o600); await standalone(target); await syncFile(target);
    const inspected = await inspectSnapshot(target, legacyIsolated), measured = await fileDigest(target);
    const manifest = { format: legacyIsolated ? LEGACY_FORMAT : FORMAT, createdAt,
      database: makeDatabase(measured, inspected), counts: inspected.counts,
      ...(boundary ? { journal: boundary } : {}) };
    await writeManifest(owned.directory, manifest);
    return { operation: 'backup', manifest };
  } catch (error) {
    if (source) { try { source.close(); } catch {} source = null; }
    try { await removeOwned(owned); } catch { fail('recovery-failed'); }
    throw recoveryError(error);
  } finally { try { journal?.close(); } catch {} }
}

/** Validate the archived original before changing a NEW copy. The receipt binds
 * both versions; the old manifest is never relabelled as describing mutated data.
 * Later journal entries still need replay at protected store startup. */
export async function restoreCompetition({ backupDirectory, journalPath, destinationDirectory, legacyIsolated = false } = {}) {
  let owned, journal, snapshot;
  try {
    legacyOption(legacyIsolated);
    const checked = await canonicalEntry(backupDirectory, 'directory');
    journal = await existingJournal(journalPath, { legacyIsolated, destinationDirectory, backupDirectory: checked.filename });
    owned = await claimDirectory(destinationDirectory); await fs.chmod(owned.directory, 0o700);
    const original = await readManifest(checked.filename, legacyIsolated), manifest = original.manifest;
    const entries = (await fs.readdir(checked.filename)).sort();
    if (JSON.stringify(entries) !== JSON.stringify([DATABASE, MANIFEST].sort())) fail('manifest-invalid');
    const input = await canonicalEntry(path.join(checked.filename, DATABASE), 'file');
    if (input.info.size !== manifest.database.bytes) fail('snapshot-mismatch');
    const target = path.join(owned.directory, DATABASE);
    await copyRegular(input.filename, target);
    const measured = await fileDigest(target);
    if (measured.bytes !== manifest.database.bytes || measured.sha256 !== manifest.database.sha256) fail('snapshot-mismatch');
    const inspected = await inspectSnapshot(target, legacyIsolated);
    sameSnapshot(inspected, manifest);
    let reconciled = null;
    if (journal) {
      const minimum = Math.max(manifest.journal.appliedSequence, manifest.journal.observedHeadSequence);
      journalBoundary(journal, inspected.journal, minimum);
      snapshot = openDatabase(target, false);
      snapshot.exec('PRAGMA synchronous=FULL; BEGIN IMMEDIATE;');
      try {
        const applied = applyPendingDeletions(snapshot, journal, { minimumHeadSequence: minimum });
        const final = validateDatabase(snapshot);
        if (final.journal.journalId !== manifest.journal.journalId || final.journal.appliedSequence !== applied.appliedSequence ||
            applied.appliedSequence < minimum || applied.appliedSequence !== applied.headSequence) fail('journal-invalid');
        snapshot.exec('COMMIT;');
        reconciled = { journalId: applied.journalId, appliedSequenceBefore: inspected.journal.appliedSequence,
          appliedSequenceAfter: applied.appliedSequence, observedHeadSequence: applied.headSequence };
      } catch (error) { if (snapshot.isTransaction) snapshot.exec('ROLLBACK;'); throw error; }
      if (snapshot.prepare('PRAGMA journal_mode=DELETE').get().journal_mode !== 'delete') fail('snapshot-invalid');
      snapshot.close(); snapshot = null;
    }
    await standalone(target); await syncFile(target);
    const final = await inspectSnapshot(target, legacyIsolated), finalDigest = await fileDigest(target);
    const receipt = { format: 'prl.competition-restore.v1', createdAt: new Date().toISOString(),
      source: { manifestSha256: original.sha256, databaseSha256: measured.sha256 },
      database: makeDatabase(finalDigest, final), counts: final.counts, journal: reconciled };
    await writeManifest(owned.directory, receipt, RECEIPT);
    return { operation: 'restore', receipt };
  } catch (error) {
    try { snapshot?.close(); } catch {} snapshot = null;
    try { await removeOwned(owned); } catch { fail('recovery-failed'); }
    throw recoveryError(error);
  } finally { try { journal?.close(); } catch {} }
}
