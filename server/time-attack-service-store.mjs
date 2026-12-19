import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { validGhost } from '../src/ghost.js';
import { validSplitReference } from '../src/time-attack-splits.js';
import { TimeAttackDeletionJournal, applyPendingDeletions, COMPETITION_METADATA_SQL } from './time-attack-deletion-journal.mjs';

export const TIME_ATTACK_GHOST_MAX_BYTES = 2 * 1024 * 1024;
export const TIME_ATTACK_GHOST_MAX_FRAMES = 3602;

const SCHEMA_VERSION = 3;
const IDENTITY_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const ID = /^[A-Za-z0-9_-]{1,80}$/;
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{16,80}$/;
const REPLAY_HASH = /^[a-f0-9]{64}$/;
const MESSAGES = Object.freeze({
  identity: 'A current player identity is required.',
  event: 'The event is unavailable.',
  'ghost-unavailable': 'The current verified ghost is unavailable.',
  'event-closed': 'The event is not open.',
  rules: 'The result does not match the configured rules.',
  result: 'The submission data is invalid.',
  'idempotency-conflict': 'The idempotency key belongs to a different replay.',
  configuration: 'The competition store configuration is unavailable.',
});

export class TimeAttackStoreError extends Error {
  constructor(code) {
    const safeCode = Object.hasOwn(MESSAGES, code) ? code : 'configuration';
    super(MESSAGES[safeCode]);
    this.name = 'TimeAttackStoreError';
    Object.defineProperty(this, 'code', { value: safeCode, enumerable: true });
  }
}

const fail = code => { throw new TimeAttackStoreError(code); };
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const bounded = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max && !value.includes('\0');
const timestamp = value => Number.isSafeInteger(value) && value >= 0;
const identifier = value => typeof value === 'string' && ID.test(value);
const tokenHash = token => createHash('sha256').update(token, 'utf8').digest('hex');

function protectedPath(value, create) {
  if (!bounded(value, 4096) || value === ':memory:') fail('configuration');
  const absolute = path.resolve(value), filename = path.join(fs.realpathSync(path.dirname(absolute)), path.basename(absolute));
  if (create) {
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      try { fs.lstatSync(filename + suffix); fail('configuration'); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
  } else {
    const info = fs.lstatSync(filename);
    if (!info.isFile() || info.isSymbolicLink()) fail('configuration');
  }
  return filename;
}
function claimedFile(filename) {
  const fd = fs.openSync(filename, 'wx', 0o600);
  try { fs.fchmodSync(fd, 0o600); return { filename, ...fs.fstatSync(fd) }; }
  finally { fs.closeSync(fd); }
}
function removeOwnedFile(file) {
  if (!file) return;
  const current = fs.lstatSync(file.filename, { throwIfNoEntry: false });
  if (!current?.isFile() || current.isSymbolicLink() || current.dev !== file.dev || current.ino !== file.ino) return;
  for (const suffix of ['', '-wal', '-shm', '-journal']) fs.rmSync(file.filename + suffix, { force: true });
}

function configuredEvents(events) {
  if (!Array.isArray(events) || events.length > 256) fail('configuration');
  const configured = new Map();
  for (const event of events) {
    if (!record(event) || !identifier(event.eventId) || !identifier(event.courseEventId ?? event.eventId) || configured.has(event.eventId) ||
        !bounded(event.name, 160) || !bounded(event.contextKey, 180) || !bounded(event.rulesSignature, 16000) ||
        !timestamp(event.opensAt) || !timestamp(event.closesAt) || event.closesAt <= event.opensAt) fail('configuration');
    // Copy the trusted configuration so external mutation cannot change an active competition.
    configured.set(event.eventId, Object.freeze({
      eventId: event.eventId, courseEventId: event.courseEventId ?? event.eventId, name: event.name, contextKey: event.contextKey,
      rulesSignature: event.rulesSignature, opensAt: event.opensAt, closesAt: event.closesAt,
    }));
  }
  return configured;
}

function submissionArguments(value) {
  if (!record(value)) fail('result');
  if (!identifier(value.playerId)) fail('identity');
  if (typeof value.idempotencyKey !== 'string' || !IDEMPOTENCY_KEY.test(value.idempotencyKey) ||
      typeof value.replayHash !== 'string' || !REPLAY_HASH.test(value.replayHash)) fail('result');
}

const receipt = row => ({
  submissionId: row.submission_id, eventId: row.event_id, playerId: row.player_id,
  time: row.time, timeMs: row.time_ms, improved: row.improved === 1, receivedAt: row.received_at,
});
const leaderboardEntry = row => ({
  rank: row.rank, playerId: row.player_id, displayName: row.display_name,
  timeMs: row.time_ms, receivedAt: row.received_at,
});

/** Synchronous, single-writer local service storage. Never pass HTTP claims as a
 * verified result: commitVerified belongs behind the internal replay verifier.
 * Node API reference: https://nodejs.org/download/release/v25.7.0/docs/api/sqlite.html
 * Also exercised on the installed Node 24.22.3 LTS runtime. */
export class TimeAttackServiceStore {
  #db;
  #events;
  #legacyEvents;
  #now;
  #closed = false;
  #sql;
  #journal = null;
  #legacyIsolated = false;
  #ready = false;
  #guardDepth = 0;

  constructor(options = {}) {
    let ownedMain = null, ownedJournal = null;
    try {
      if (!record(options) || !bounded(options.path, 4096) ||
          (options.now !== undefined && typeof options.now !== 'function') ||
          (options.create !== undefined && typeof options.create !== 'boolean') ||
          (options.legacyIsolated !== undefined && typeof options.legacyIsolated !== 'boolean')) fail('configuration');
      this.#legacyIsolated = options.legacyIsolated ?? false;
      if (this.#legacyIsolated && options.journalPath !== undefined) fail('configuration');
      this.#events = configuredEvents(options.events);
      this.#legacyEvents = new Set([...this.#events.values()].filter(event => event.eventId === event.courseEventId).map(event => event.eventId));
      this.#now = options.now ?? Date.now;
      this.#clock();
      const memory = options.path === ':memory:', create = options.create ?? false;
      let databasePath = options.path;
      if (!this.#legacyIsolated) {
        if (memory) {
          if (options.journalPath !== undefined && options.journalPath !== ':memory:') fail('configuration');
          // The entire pair is ephemeral; no durability/backup claim for RAM tests.
          this.#journal = new TimeAttackDeletionJournal({ path: ':memory:', create: true });
        } else {
          databasePath = protectedPath(options.path, create);
          const journalPath = protectedPath(options.journalPath, create);
          // Each SQLite database owns its main file and sidecar names. Reject
          // overlaps before either connection/file is created or opened.
          const suffixes = ['', '-wal', '-shm', '-journal'];
          const mainFamily = new Set(suffixes.map(suffix => databasePath + suffix));
          if (suffixes.some(suffix => mainFamily.has(journalPath + suffix))) fail('configuration');
          if (!create) {
            const a = fs.statSync(databasePath), b = fs.statSync(journalPath);
            if (a.dev === b.dev && a.ino === b.ino) fail('configuration');
            // Reject unadopted schema1/2 before any writable open or journal creation.
            const probe = new DatabaseSync(databasePath, { readOnly: true, allowExtension: false, defensive: true });
            try {
              probe.exec('PRAGMA trusted_schema=OFF;');
              if (probe.prepare('PRAGMA user_version').get().user_version !== SCHEMA_VERSION) fail('configuration');
              const rows = probe.prepare('SELECT singleton,journal_id,applied_sequence FROM competition_metadata LIMIT 2').all();
              if (rows.length !== 1 || rows[0].singleton !== 1 || !timestamp(rows[0].applied_sequence)) fail('configuration');
              this.#journal = new TimeAttackDeletionJournal({ path: journalPath });
              const head = this.#journal.head();
              if (head.journalId !== rows[0].journal_id || head.headSequence < rows[0].applied_sequence) fail('configuration');
            } finally { probe.close(); }
          } else {
            ownedMain = claimedFile(databasePath);
            this.#journal = new TimeAttackDeletionJournal({ path: journalPath, create: true });
            ownedJournal = { filename: journalPath, ...fs.statSync(journalPath) };
          }
        }
      }
      this.#db = new DatabaseSync(databasePath, {
        enableForeignKeyConstraints: true, enableDoubleQuotedStringLiterals: false,
        allowExtension: false, defensive: true, timeout: 250,
      });
      // File-backed databases use WAL; SQLite keeps :memory: databases in memory journal mode.
      this.#db.exec('PRAGMA trusted_schema=OFF; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;');
      this.#transaction(() => {
        const version = this.#db.prepare('PRAGMA user_version').get().user_version;
        if (version === 0) {
          const tables = this.#db.prepare("SELECT count(*) AS count FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").get().count;
          if (tables !== 0) fail('configuration');
          this.#db.exec(`
            CREATE TABLE identities (
              player_id TEXT PRIMARY KEY,
              display_name TEXT NOT NULL,
              token_hash TEXT NOT NULL UNIQUE,
              created_at INTEGER NOT NULL CHECK (created_at >= 0),
              expires_at INTEGER NOT NULL CHECK (expires_at > created_at)
            ) STRICT;
            CREATE TABLE events (
              event_id TEXT PRIMARY KEY,
              name TEXT NOT NULL,
              context_key TEXT NOT NULL,
              rules_signature TEXT NOT NULL,
              opens_at INTEGER NOT NULL CHECK (opens_at >= 0),
              closes_at INTEGER NOT NULL CHECK (closes_at > opens_at)
            ) STRICT;
            CREATE TABLE submissions (
              submission_id TEXT PRIMARY KEY,
              event_id TEXT NOT NULL REFERENCES events(event_id),
              player_id TEXT NOT NULL REFERENCES identities(player_id),
              idempotency_key TEXT NOT NULL,
              replay_hash TEXT NOT NULL,
              time REAL NOT NULL CHECK (time > 0),
              time_ms INTEGER NOT NULL CHECK (time_ms >= 0),
              improved INTEGER NOT NULL CHECK (improved IN (0, 1)),
              received_at INTEGER NOT NULL CHECK (received_at >= 0),
              UNIQUE (player_id, idempotency_key)
            ) STRICT;
            CREATE TABLE personal_bests (
              event_id TEXT NOT NULL REFERENCES events(event_id),
              player_id TEXT NOT NULL REFERENCES identities(player_id),
              submission_id TEXT NOT NULL UNIQUE REFERENCES submissions(submission_id),
              PRIMARY KEY (event_id, player_id)
            ) STRICT;
            CREATE INDEX submissions_event_time ON submissions(event_id, time_ms, received_at, player_id);
            PRAGMA user_version = 1;
          `);
        } else if (!(this.#legacyIsolated ? [1, 2] : [SCHEMA_VERSION]).includes(version)) fail('configuration');

        if (version < 2) {
          this.#db.exec(`
            ALTER TABLE events ADD COLUMN course_event_id TEXT;
            UPDATE events SET course_event_id = event_id;
            CREATE TABLE verified_ghosts (
              submission_id TEXT PRIMARY KEY REFERENCES submissions(submission_id),
              payload TEXT NOT NULL CHECK (length(CAST(payload AS BLOB)) <= 2097152)
            ) STRICT;
            PRAGMA user_version = 2;
          `);
        }
        if (!this.#legacyIsolated) {
          if (version === 0) {
            this.#db.exec(`${COMPETITION_METADATA_SQL}; PRAGMA user_version=3;`);
            this.#db.prepare('INSERT INTO competition_metadata VALUES(1,?,0)').run(this.#journal.head().journalId);
          }
          applyPendingDeletions(this.#db, this.#journal);
        }
        const existing = this.#db.prepare('SELECT * FROM events WHERE event_id = ?');
        const insert = this.#db.prepare('INSERT INTO events (event_id, name, context_key, rules_signature, opens_at, closes_at, course_event_id) VALUES (?, ?, ?, ?, ?, ?, ?)');
        for (const event of this.#events.values()) {
          const previous = existing.get(event.eventId);
          if (previous) {
            if (previous.course_event_id !== event.courseEventId || previous.name !== event.name || previous.context_key !== event.contextKey ||
                previous.rules_signature !== event.rulesSignature || previous.opens_at !== event.opensAt ||
                previous.closes_at !== event.closesAt) fail('configuration');
          } else {
            if (event.eventId !== event.courseEventId && this.#db.prepare(`SELECT event_id FROM events
                WHERE course_event_id != event_id AND opens_at < ? AND closes_at > ? LIMIT 1`).get(event.closesAt, event.opensAt)) fail('configuration');
            insert.run(event.eventId, event.name, event.contextKey, event.rulesSignature, event.opensAt, event.closesAt, event.courseEventId);
          }
        }
      });
      // Keep historical challenges addressable after a dated schedule rolls forward.
      this.#events = new Map(this.#db.prepare('SELECT * FROM events').all().map(row => [row.event_id, Object.freeze({
        eventId: row.event_id, courseEventId: row.course_event_id, name: row.name, contextKey: row.context_key,
        rulesSignature: row.rules_signature, opensAt: row.opens_at, closesAt: row.closes_at,
      })]));
      this.#sql = {
        identity: this.#db.prepare('SELECT player_id, display_name, expires_at FROM identities WHERE player_id = ? AND expires_at > ?'),
        authenticate: this.#db.prepare('SELECT player_id, display_name, expires_at FROM identities WHERE token_hash = ? AND expires_at > ?'),
        insertIdentity: this.#db.prepare('INSERT INTO identities (player_id, display_name, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)'),
        submission: this.#db.prepare('SELECT * FROM submissions WHERE player_id = ? AND idempotency_key = ?'),
        best: this.#db.prepare('SELECT s.time_ms FROM personal_bests b JOIN submissions s ON s.submission_id = b.submission_id WHERE b.event_id = ? AND b.player_id = ?'),
        insertSubmission: this.#db.prepare('INSERT INTO submissions (submission_id, event_id, player_id, idempotency_key, replay_hash, time, time_ms, improved, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
        setBest: this.#db.prepare('INSERT INTO personal_bests (event_id, player_id, submission_id) VALUES (?, ?, ?) ON CONFLICT (event_id, player_id) DO UPDATE SET submission_id = excluded.submission_id'),
        leaderboard: this.#db.prepare(`
          WITH ranked AS (
            SELECT s.player_id, i.display_name, s.time_ms, s.received_at, s.submission_id,
              EXISTS(SELECT 1 FROM verified_ghosts g WHERE g.submission_id = s.submission_id) AS ghost_available,
              RANK() OVER (ORDER BY s.time_ms) AS rank,
              ROW_NUMBER() OVER (ORDER BY s.time_ms, s.received_at, s.player_id) AS position
            FROM personal_bests b
            JOIN submissions s ON s.submission_id = b.submission_id
            JOIN identities i ON i.player_id = b.player_id
            JOIN events e ON e.event_id = b.event_id
            WHERE e.event_id = ? AND e.context_key = ? AND e.rules_signature = ?
          )
          SELECT * FROM ranked WHERE position <= ? OR player_id = ? ORDER BY position
        `),
      };
      this.#ready = true;
      if (ownedMain) {
        const fd = fs.openSync(path.dirname(ownedMain.filename), 'r');
        try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
      }
    } catch (error) {
      try { this.#db?.close(); } catch { /* Preserve the sanitized initialization failure. */ }
      try { this.#journal?.close(); } catch {}
      try { removeOwnedFile(ownedMain); removeOwnedFile(ownedJournal); } catch {}
      this.#closed = true;
      throw error instanceof TimeAttackStoreError ? error : new TimeAttackStoreError('configuration');
    }
  }

  #clock() {
    const value = this.#now();
    if (!timestamp(value)) fail('configuration');
    return value;
  }

  #guard(operation) {
    if (this.#closed) fail('configuration');
    try {
      if (!this.#guardDepth) this.#reconcile();
      this.#guardDepth++;
      try { return operation(); } finally { this.#guardDepth--; }
    }
    catch (error) { throw error instanceof TimeAttackStoreError ? error : new TimeAttackStoreError('configuration'); }
  }

  #transaction(operation) {
    this.#db.exec('BEGIN IMMEDIATE');
    try {
      if (this.#ready) this.#reconcile();
      const result = operation();
      this.#db.exec('COMMIT');
      return result;
    } catch (error) {
      try { if (this.#db.isTransaction) this.#db.exec('ROLLBACK'); } catch { /* Do not expose SQLite diagnostics. */ }
      throw error;
    }
  }

  #reconcile() {
    if (!this.#journal) return;
    const rows = this.#db.prepare('SELECT singleton,journal_id,applied_sequence FROM competition_metadata LIMIT 2').all(), metadata = rows[0];
    const head = this.#journal.head();
    if (rows.length !== 1 || metadata.singleton !== 1 || metadata.journal_id !== head.journalId ||
        !timestamp(metadata.applied_sequence) || metadata.applied_sequence > head.headSequence) fail('configuration');
    if (metadata.applied_sequence === head.headSequence) return;
    if (this.#db.isTransaction) applyPendingDeletions(this.#db, this.#journal);
    else this.#transaction(() => undefined);
  }

  assertServingReady() {
    if (this.#legacyIsolated) fail('configuration');
    return this.#guard(() => true);
  }

  #publicEvent(event, now) {
    return {
      eventId: event.eventId, name: event.name, contextKey: event.contextKey,
      opensAt: event.opensAt, closesAt: event.closesAt,
      open: now >= event.opensAt && now < event.closesAt,
    };
  }

  #currentIdentity(playerId, now) {
    const identity = this.#sql.identity.get(playerId, now);
    if (!identity || this.#journal?.has(playerId)) fail('identity');
    return identity;
  }

  #lookup({ playerId, idempotencyKey, replayHash, challengeId }) {
    const previous = this.#sql.submission.get(playerId, idempotencyKey);
    if (previous && (previous.replay_hash !== replayHash || challengeId !== undefined && previous.event_id !== challengeId)) fail('idempotency-conflict');
    return previous ? receipt(previous) : null;
  }

  listEvents() {
    return this.#guard(() => {
      const now = this.#clock();
      return [...this.#events.values()].filter(event => this.#legacyEvents.has(event.eventId)).map(event => this.#publicEvent(event, now));
    });
  }

  getEvent(eventId) {
    return this.#guard(() => {
      const event = identifier(eventId) ? this.#events.get(eventId) : null;
      return event && this.#legacyEvents.has(event.eventId) ? this.#publicEvent(event, this.#clock()) : null;
    });
  }

  createIdentity() {
    return this.#guard(() => this.#transaction(() => {
      const createdAt = this.#clock(), expiresAt = createdAt + IDENTITY_TTL_MS;
      if (!timestamp(expiresAt)) fail('configuration');
      const playerId = `p_${randomUUID()}`, displayName = `Piloto ${playerId.slice(-8).toUpperCase()}`;
      if (this.#journal?.has(playerId)) fail('configuration');
      const token = randomBytes(32).toString('base64url');
      this.#sql.insertIdentity.run(playerId, displayName, tokenHash(token), createdAt, expiresAt);
      return { playerId, displayName, token, expiresAt };
    }));
  }

  authenticate(token) {
    return this.#guard(() => {
      if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token) ||
          Buffer.from(token, 'base64url').toString('base64url') !== token) return null;
      const identity = this.#sql.authenticate.get(tokenHash(token), this.#clock());
      return identity && !this.#journal?.has(identity.player_id)
        ? { playerId: identity.player_id, displayName: identity.display_name, expiresAt: identity.expires_at } : null;
    });
  }

  lookupSubmission(value) {
    return this.#guard(() => {
      submissionArguments(value);
      this.#currentIdentity(value.playerId, this.#clock());
      return this.#lookup(value);
    });
  }

  commitVerified(value) { return this.#commit(value, false); }

  commitChallengeVerified(value) { return this.#commit(value, true); }

  #commit(value, competitive) {
    return this.#guard(() => {
      submissionArguments(value);
      if (competitive && !identifier(value.challengeId)) fail('event');
      return this.#transaction(() => {
        const now = this.#clock();
        this.#currentIdentity(value.playerId, now);
        // A committed receipt remains retrievable after the event closes. New submissions do not.
        const challengeId = competitive ? value.challengeId : value.result?.eventId;
        const previous = this.#lookup({ ...value, challengeId });
        if (previous) return competitive ? this.#challengeReceipt(previous) : previous;
        const result = value.result;
        if (!record(result) || result.status !== 'verified-offline' || result.authority !== 'resimulated-inputs' ||
            !Number.isFinite(result.time) || result.time <= 0 || result.time > 180 ||
            !Number.isSafeInteger(Math.round(result.time * 1000)) || Math.round(result.time * 1000) < 1) fail('result');
        const event = identifier(challengeId) ? this.#events.get(challengeId) : null;
        if (!event || !competitive && event.eventId !== event.courseEventId) fail('event');
        if (result.eventId !== event.courseEventId) fail('rules');
        if (now < event.opensAt || now >= event.closesAt) fail('event-closed');
        if (result.contextKey !== event.contextKey || result.rulesSignature !== event.rulesSignature) fail('rules');
        const timeMs = Math.round(result.time * 1000);
        const ghostPayload = competitive ? this.#verifiedGhostPayload(event, value.playerId, result, timeMs) : null;
        const best = this.#sql.best.get(event.eventId, value.playerId);
        const improved = !best || timeMs < best.time_ms;
        const submissionId = `s_${randomUUID()}`;
        this.#sql.insertSubmission.run(submissionId, event.eventId, value.playerId, value.idempotencyKey,
          value.replayHash, result.time, timeMs, improved ? 1 : 0, now);
        if (improved) {
          this.#db.prepare('DELETE FROM verified_ghosts WHERE submission_id IN (SELECT submission_id FROM personal_bests WHERE event_id = ? AND player_id = ?)').run(event.eventId, value.playerId);
          this.#sql.setBest.run(event.eventId, value.playerId, submissionId);
          if (ghostPayload) {
            ghostPayload.submissionId = submissionId;
            const payload = JSON.stringify(ghostPayload);
            if (Buffer.byteLength(payload) > TIME_ATTACK_GHOST_MAX_BYTES) fail('result');
            this.#db.prepare('INSERT INTO verified_ghosts (submission_id, payload) VALUES (?, ?)').run(submissionId, payload);
          }
        }
        const committed = { submissionId, eventId: event.eventId, playerId: value.playerId, time: result.time, timeMs, improved, receivedAt: now };
        return competitive ? this.#challengeReceipt(committed) : committed;
      });
    });
  }

  leaderboard(eventId, options = {}) {
    return this.#guard(() => {
      const event = identifier(eventId) ? this.#events.get(eventId) : null;
      if (!event || !this.#legacyEvents.has(eventId)) fail('event');
      if (!record(options)) fail('result');
      const { limit = 20, playerId = null } = options;
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) fail('result');
      if (playerId !== null && !identifier(playerId)) fail('identity');
      const rows = this.#sql.leaderboard.all(eventId, event.contextKey, event.rulesSignature, limit, playerId);
      const self = rows.find(row => row.player_id === playerId);
      return {
        eventId, entries: rows.filter(row => row.position <= limit).map(leaderboardEntry),
        self: self ? leaderboardEntry(self) : null,
      };
    });
  }

  #challengeReceipt(value) {
    const { eventId, ...rest } = value;
    return { ...rest, challengeId: eventId, courseEventId: this.#events.get(eventId).courseEventId };
  }

  #challenge(event, now, detail = false) {
    const { eventId, ...publicEvent } = this.#publicEvent(event, now);
    return { challengeId: eventId, courseEventId: event.courseEventId, ...publicEvent,
      rulesDigest: tokenHash(event.rulesSignature), ...(detail ? { rulesSignature: event.rulesSignature } : {}) };
  }

  listChallenges() {
    return this.#guard(() => {
      const serverTime = this.#clock();
      const category = event => serverTime >= event.opensAt && serverTime < event.closesAt ? 0 : event.opensAt > serverTime ? 1 : 2;
      const events = [...this.#events.values()].sort((a, b) => category(a) - category(b) ||
        (category(a) === 2 ? b.opensAt - a.opensAt : a.opensAt - b.opensAt) || a.eventId.localeCompare(b.eventId));
      return { serverTime, challenges: events.slice(0, 64).map(event => this.#challenge(event, serverTime)) };
    });
  }

  getChallenge(challengeId) {
    return this.#guard(() => {
      const event = identifier(challengeId) ? this.#events.get(challengeId) : null;
      return event ? this.#challenge(event, this.#clock(), true) : null;
    });
  }

  lookupChallengeSubmission(value) {
    return this.#guard(() => {
      submissionArguments(value);
      if (!identifier(value.challengeId) || !this.#events.has(value.challengeId)) fail('event');
      this.#currentIdentity(value.playerId, this.#clock());
      const previous = this.#lookup(value);
      return previous ? this.#challengeReceipt(previous) : null;
    });
  }

  challengeLeaderboard(challengeId, { limit = 20, playerId = null } = {}) {
    return this.#guard(() => {
      const event = identifier(challengeId) ? this.#events.get(challengeId) : null;
      if (!event) fail('event');
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) fail('result');
      if (playerId !== null && !identifier(playerId)) fail('identity');
      const entry = row => ({ ...leaderboardEntry(row), submissionId: row.submission_id, ghostAvailable: row.ghost_available === 1 });
      const rows = this.#sql.leaderboard.all(challengeId, event.contextKey, event.rulesSignature, limit, playerId);
      const self = rows.find(row => row.player_id === playerId);
      return { challengeId, entries: rows.filter(row => row.position <= limit).map(entry), self: self ? entry(self) : null };
    });
  }

  #verifiedGhostPayload(event, playerId, result, timeMs) {
    if (!validGhost(result.ghost) || result.ghost.frames.length > TIME_ATTACK_GHOST_MAX_FRAMES ||
        !validSplitReference(result.splits, event.contextKey) || Math.abs(result.ghost.duration - result.time) > 1e-7 ||
        Math.abs(result.splits.duration - result.time) > 1e-7) fail('result');
    const payload = { challengeId: event.eventId, courseEventId: event.courseEventId, submissionId: 's_' + '0'.repeat(36),
      playerId, contextKey: event.contextKey, rulesDigest: tokenHash(event.rulesSignature), timeMs,
      ghost: result.ghost, splits: result.splits };
    if (Buffer.byteLength(JSON.stringify(payload)) > TIME_ATTACK_GHOST_MAX_BYTES) fail('result');
    return payload;
  }

  ghost(challengeId, submissionId) {
    return this.#guard(() => {
      if (!identifier(challengeId) || !this.#events.has(challengeId)) fail('event');
      if (!identifier(submissionId)) fail('ghost-unavailable');
      const row = this.#db.prepare(`SELECT g.payload FROM verified_ghosts g JOIN personal_bests b ON b.submission_id = g.submission_id
        WHERE b.event_id = ? AND b.submission_id = ?`).get(challengeId, submissionId);
      if (!row) fail('ghost-unavailable');
      if (Buffer.byteLength(row.payload) > TIME_ATTACK_GHOST_MAX_BYTES) fail('configuration');
      return JSON.parse(row.payload);
    });
  }

  renewIdentity(token) {
    return this.#guard(() => this.#transaction(() => {
      const current = this.authenticate(token);
      if (!current) fail('identity');
      const expiresAt = this.#clock() + IDENTITY_TTL_MS;
      if (!timestamp(expiresAt)) fail('configuration');
      this.#db.prepare('UPDATE identities SET expires_at = ? WHERE player_id = ?').run(expiresAt, current.playerId);
      return { ...current, expiresAt };
    }));
  }

  deleteIdentity(token) {
    return this.#guard(() => this.#transaction(() => {
      // Possession of an expired bearer grants deletion only, never renewal/submission.
      if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token) || Buffer.from(token, 'base64url').toString('base64url') !== token) fail('identity');
      const row = this.#db.prepare('SELECT player_id FROM identities WHERE token_hash = ?').get(tokenHash(token));
      if (row) {
        if (this.#journal) {
          // Durable intent first, main deletion+watermark second, HTTP acknowledgement last.
          this.#journal.append(row.player_id);
          applyPendingDeletions(this.#db, this.#journal);
        } else {
          // Explicit historical laboratory API only; assertServingReady rejects it.
          this.#db.prepare('DELETE FROM verified_ghosts WHERE submission_id IN (SELECT submission_id FROM submissions WHERE player_id = ?)').run(row.player_id);
          this.#db.prepare('DELETE FROM personal_bests WHERE player_id = ?').run(row.player_id);
          this.#db.prepare('DELETE FROM submissions WHERE player_id = ?').run(row.player_id);
          this.#db.prepare('DELETE FROM identities WHERE player_id = ?').run(row.player_id);
        }
      }
      return { deleted: true };
    }));
  }

  close() {
    if (this.#closed) return;
    this.#closed = true;
    let failed = false;
    try { this.#db.close(); } catch { failed = true; }
    try { this.#journal?.close(); } catch { failed = true; }
    if (failed) fail('configuration');
  }
}
