import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {DatabaseSync, backup as sqliteBackup} from 'node:sqlite';
import {backupCompetition, restoreCompetition} from '../server/time-attack-recovery.mjs';
import {TimeAttackDeletionJournal} from '../server/time-attack-deletion-journal.mjs';
import {TimeAttackServiceStore} from '../server/time-attack-service-store.mjs';
import {TimeAttackVerifierPool} from '../server/time-attack-verifier-pool.mjs';
import {TIME_ATTACK_EVENTS, createTimeAttackSettings, timeAttackContext} from '../src/time-attack.js';
import {Circuit} from '../src/circuit.js';
import {runTimeAttackCapture} from './fixtures/time-attack-capture.js';

const execute = promisify(execFile);
const cli = fileURLToPath(new URL('../scripts/recover-time-attack.mjs', import.meta.url));
const START = 1_800_000_000_000;
const courseEventId = TIME_ATTACK_EVENTS[0].id, settings = createTimeAttackSettings(courseEventId);
const context = timeAttackContext(courseEventId, settings, new Circuit(settings.track));
const event = {eventId: 'recovery_daily', courseEventId, name: 'Isolated recovery test', contextKey: context.key,
  rulesSignature: context.timeAttack.signature, opensAt: START, closesAt: START + 60000};
const sha = value => createHash('sha256').update(value).digest('hex');
const fileHash = async file => sha(await fs.readFile(file));
const databaseAt = directory => path.join(directory, 'competition.sqlite');
const manifestAt = directory => path.join(directory, 'manifest.json');
const receiptAt = directory => path.join(directory, 'restore-receipt.json');
const readManifest = async directory => JSON.parse(await fs.readFile(manifestAt(directory), 'utf8'));
const writeManifest = (directory, manifest) => fs.writeFile(manifestAt(directory), JSON.stringify(manifest));
const matchesCode = expected => error => error.name === 'CompetitionRecoveryError' && error.code === expected;

// Most tests seed the store's trusted commit boundary with minimal valid ghost
// data. The separate worker test below derives its result from real synthetic
// driving inputs. No test uses a public service, app storage, or a persistent DB.
const verified = (time = 25) => ({status: 'verified-offline', authority: 'resimulated-inputs', eventId: courseEventId,
  contextKey: context.key, rulesSignature: context.timeAttack.signature, time,
  ghost: {version: 1, duration: time, frames: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [time, 1, 0, 0, 0, 0, 0, 0, 1, 1]]},
  splits: {version: 1, contextKey: context.key, gates: Array.from({length: 8}, (_, i) => (i + 1) / 8),
    times: Array.from({length: 8}, (_, i) => time * (i + 1) / 8), duration: time}});
function submission(player, key, time = 25, result = verified(time)) {
  return {playerId: player.playerId, challengeId: event.eventId, idempotencyKey: key, replayHash: sha(key), result};
}

function inspect(file) {
  const db = new DatabaseSync(file, {readOnly: true});
  try {
    const orders = {identities: 'player_id', events: 'event_id', submissions: 'submission_id',
      personal_bests: 'event_id,player_id', verified_ghosts: 'submission_id'};
    return {schemaVersion: db.prepare('PRAGMA user_version').get().user_version,
      integrity: db.prepare('PRAGMA integrity_check').all(), foreignKeys: db.prepare('PRAGMA foreign_key_check').all(),
      tables: Object.fromEntries(Object.entries(orders).map(([table, order]) => [table, db.prepare(`SELECT * FROM ${table} ORDER BY ${order}`).all()]))};
  } finally { db.close(); }
}

async function fixture(t, {seed = true, legacyIsolated = false} = {}) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-recovery-test-'));
  const sourcePath = path.join(directory, 'live.sqlite'), journalPath = path.join(directory, 'deletions.sqlite'), stores = [], pools = [];
  const clock = {now: START + 1};
  const open = (file, create = false) => { const store = new TimeAttackServiceStore({path: file, events: [event], now: () => clock.now,
    ...(legacyIsolated ? {legacyIsolated: true} : {journalPath, create})}); stores.push(store); return store; };
  const store = open(sourcePath, true);
  t.after(async () => {
    for (const pool of pools) await pool.close();
    for (const entry of stores) entry.close();
    await fs.rm(directory, {recursive: true, force: true});
  });
  const players = seed ? [store.createIdentity(), store.createIdentity()] : [];
  const requests = seed ? [submission(players[0], 'recovery_request_a_0001', 27),
    submission(players[1], 'recovery_request_b_0001', 24), submission(players[0], 'recovery_request_a_0002', 22)] : [];
  const receipts = requests.map(request => store.commitChallengeVerified(request));
  return {directory, sourcePath, journalPath, store, open, clock, players, requests, receipts, pools,
    backupDirectory: path.join(directory, 'backup'), destinationDirectory: path.join(directory, 'restored')};
}

async function noPartialOutput(directory, operation, expected, sqliteAuxiliaries = []) {
  // A read-only connection may create WAL/SHM coordination files beside an
  // existing SQLite journal. They are not a new/replaced recovery destination.
  const entries = async parent => (await fs.readdir(parent)).filter(name => !sqliteAuxiliaries.includes(name)).sort();
  const parent = path.dirname(directory), before = await entries(parent);
  await assert.rejects(operation, expected ? matchesCode(expected) : undefined);
  await assert.rejects(fs.lstat(directory), error => error.code === 'ENOENT');
  assert.deepEqual(await entries(parent), before, 'failed recovery must not leave temporary output alongside the destination');
}

async function updateDatabaseChecksum(directory) {
  const manifest = await readManifest(directory), bytes = await fs.readFile(databaseAt(directory));
  manifest.database.bytes = bytes.length; manifest.database.sha256 = sha(bytes);
  await writeManifest(directory, manifest);
}

test('live WAL backup restores every pilot, rank, ghost and idempotent receipt without modifying the source', async t => {
  const f = await fixture(t), before = inspect(f.sourcePath);
  assert.equal(before.schemaVersion, 3); assert.deepEqual(before.foreignKeys, []);
  assert.ok((await fs.stat(f.sourcePath + '-wal')).size > 0, 'fixture must have uncheckpointed WAL writes while store stays open');
  const originalHashes = await Promise.all([fileHash(f.sourcePath), fileHash(f.sourcePath + '-wal')]);
  const board = f.store.challengeLeaderboard(event.eventId);
  const ghosts = board.entries.map(row => f.store.ghost(event.eventId, row.submissionId));
  const backup = await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  assert.equal(backup.operation, 'backup'); assert.deepEqual(backup.manifest, await readManifest(f.backupDirectory));
  assert.deepEqual(inspect(f.sourcePath), before);
  assert.deepEqual(await Promise.all([fileHash(f.sourcePath), fileHash(f.sourcePath + '-wal')]), originalHashes,
    'backup must not checkpoint or modify the live source DB/WAL');
  assert.deepEqual(inspect(databaseAt(f.backupDirectory)), before, 'snapshot must include rows still in the live WAL');

  const later = submission(f.players[1], 'recovery_written_later_01', 20);
  f.store.commitChallengeVerified(later); const newcomer = f.store.createIdentity();
  assert.notDeepEqual(f.store.challengeLeaderboard(event.eventId), board);
  const restore = await restoreCompetition({journalPath: f.journalPath, backupDirectory: f.backupDirectory, destinationDirectory: f.destinationDirectory});
  assert.equal(restore.operation, 'restore');
  assert.deepEqual(inspect(databaseAt(f.destinationDirectory)), before);
  const restored = f.open(databaseAt(f.destinationDirectory));
  assert.deepEqual(restored.challengeLeaderboard(event.eventId), board);
  for (const player of f.players) assert.equal(restored.authenticate(player.token)?.playerId, player.playerId);
  assert.equal(restored.authenticate(newcomer.token), null, 'post-backup identity must not appear in restored snapshot');
  for (const [index, request] of f.requests.entries()) assert.deepEqual(restored.lookupChallengeSubmission(request), f.receipts[index]);
  assert.equal(restored.lookupChallengeSubmission(later), null);
  for (const ghost of ghosts) assert.deepEqual(restored.ghost(event.eventId, ghost.submissionId), ghost);
  assert.deepEqual(restored.commitChallengeVerified(f.requests[0]), f.receipts[0], 'older accepted receipt remains idempotent even though it is no longer PB');
  assert.throws(() => restored.lookupChallengeSubmission({...f.requests[0], replayHash: sha('different replay')}), error => error.code === 'idempotency-conflict');
  assert.equal(inspect(databaseAt(f.destinationDirectory)).tables.submissions.length, f.requests.length);
  assert.equal(f.store.authenticate(newcomer.token)?.playerId, newcomer.playerId, 'restore must leave the live database usable and unchanged');
});

test('real synthetic capture and worker-derived ghost survive backup and cold restore without HTTP', {timeout: 30000}, async t => {
  const f = await fixture(t, {seed: false});
  const pool = new TimeAttackVerifierPool({concurrency: 1, maxQueue: 1, timeoutMs: 10000}); f.pools.push(pool);
  const run = runTimeAttackCapture(courseEventId);
  assert.equal(run.source, 'synthetic-fixture-not-for-ranking');
  const result = await pool.verify(run.serialized);
  assert.equal(result.time, run.time); assert.deepEqual(result.splits, run.splits); assert.ok(result.ghost.frames.length > 2);
  const player = f.store.createIdentity(), rival = f.store.createIdentity();
  const requests = [player, rival].map((pilot, i) => ({...submission(pilot, `worker_recovery_request_${i}`, result.time, result), replayHash: sha(run.serialized)}));
  const receipts = requests.map(request => f.store.commitChallengeVerified(request));
  const expected = receipts.map(receipt => f.store.ghost(event.eventId, receipt.submissionId));
  await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  f.store.close(); await pool.close();
  await restoreCompetition({journalPath: f.journalPath, backupDirectory: f.backupDirectory, destinationDirectory: f.destinationDirectory});
  f.clock.now = event.closesAt;
  const restored = f.open(databaseAt(f.destinationDirectory));
  for (const [index, request] of requests.entries()) {
    assert.deepEqual(restored.lookupChallengeSubmission(request), receipts[index], 'closed challenge must preserve prior idempotent receipt');
    assert.deepEqual(restored.ghost(event.eventId, receipts[index].submissionId), expected[index]);
  }
  assert.equal(restored.challengeLeaderboard(event.eventId).entries.length, 2);
  assert.ok(restored.challengeLeaderboard(event.eventId).entries.every(row => row.rank === 1), 'ties remain server ranks after recovery');
  assert.equal(restored.authenticate(player.token)?.playerId, player.playerId);
});

test('restore reconciles later deletions into the new copy while preserving the rival and archived bytes', async t => {
  const f = await fixture(t), player = f.players[0], rival = f.players[1];
  const backup = await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  const originalDBHash = await fileHash(databaseAt(f.backupDirectory)), originalManifestHash = await fileHash(manifestAt(f.backupDirectory));
  f.store.deleteIdentity(player.token);
  assert.equal(f.store.authenticate(player.token), null);
  const result = await restoreCompetition({journalPath: f.journalPath, backupDirectory: f.backupDirectory, destinationDirectory: f.destinationDirectory});
  assert.equal(result.receipt.source.manifestSha256, originalManifestHash);
  assert.equal(result.receipt.source.databaseSha256, originalDBHash);
  assert.equal(result.receipt.database.sha256, await fileHash(databaseAt(f.destinationDirectory)));
  assert.notEqual(result.receipt.database.sha256, originalDBHash);
  assert.deepEqual(result.receipt.journal, {journalId: backup.manifest.journal.journalId, appliedSequenceBefore: 0, appliedSequenceAfter: 1, observedHeadSequence: 1});
  assert.equal(await fileHash(databaseAt(f.backupDirectory)), originalDBHash);
  assert.equal(await fileHash(manifestAt(f.backupDirectory)), originalManifestHash);
  assert.equal(inspect(databaseAt(f.destinationDirectory)).tables.identities.some(row => row.player_id === player.playerId), false,
    'deletion must already be applied before opening the restored store');
  const restored = f.open(databaseAt(f.destinationDirectory));
  assert.equal(restored.authenticate(player.token), null);
  assert.equal(restored.authenticate(rival.token)?.playerId, rival.playerId);
  assert.deepEqual(restored.lookupChallengeSubmission(f.requests[1]), f.receipts[1]);
  assert.equal(restored.challengeLeaderboard(event.eventId).entries.length, 1);
  assert.equal(restored.ghost(event.eventId, f.receipts[1].submissionId).playerId, rival.playerId);
  assert.throws(() => restored.ghost(event.eventId, f.receipts[0].submissionId), error => error.code === 'ghost-unavailable');
  assert.equal(f.store.authenticate(player.token), null);
});

test('backup and restore outputs are private, hash-checked standalone snapshots with no bearer in manifest or CLI output', async t => {
  const f = await fixture(t);
  const backed = await execute(process.execPath, [cli, 'backup', '--source', f.sourcePath, '--journal', f.journalPath, '--destination', f.backupDirectory], {timeout: 15000});
  const restored = await execute(process.execPath, [cli, 'restore', '--backup', f.backupDirectory, '--journal', f.journalPath, '--destination', f.destinationDirectory], {timeout: 15000});
  const output = [backed.stdout, backed.stderr, restored.stdout, restored.stderr].join('\n');
  for (const directory of [f.backupDirectory, f.destinationDirectory]) {
    assert.equal((await fs.stat(directory)).mode & 0o777, 0o700);
    const document = directory === f.backupDirectory ? manifestAt(directory) : receiptAt(directory);
    assert.deepEqual((await fs.readdir(directory)).sort(), ['competition.sqlite', path.basename(document)]);
    for (const file of [databaseAt(directory), document]) assert.equal((await fs.stat(file)).mode & 0o777, 0o600);
    const raw = await fs.readFile(document, 'utf8'), manifest = JSON.parse(raw), bytes = await fs.readFile(databaseAt(directory));
    assert.equal(manifest.format, directory === f.backupDirectory ? 'prl.competition-backup.v2' : 'prl.competition-restore.v1'); assert.equal(manifest.database.schemaVersion, 3);
    assert.equal(manifest.database.file, 'competition.sqlite'); assert.equal(manifest.database.bytes, bytes.length); assert.equal(manifest.database.sha256, sha(bytes));
    assert.match(manifest.database.schemaSQLSha256, /^[a-f0-9]{64}$/);
    assert.deepEqual(manifest.counts, {identities: 2, events: 1, submissions: 3, personal_bests: 2, verified_ghosts: 2});
    for (const player of f.players) {
      assert.equal(raw.includes(player.token), false, 'manifest must never disclose a bearer');
      assert.equal(output.includes(player.token), false, 'CLI stdout/stderr must never disclose a bearer');
      assert.equal(bytes.includes(Buffer.from(player.token)), false, 'SQLite stores a token hash, not the original bearer');
    }
  }
});

test('backup and restore never overwrite existing directories, regular files or destination symlinks', async t => {
  const f = await fixture(t); await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  for (const operation of ['backup', 'restore']) for (const kind of ['directory', 'file', 'symlink', 'dangling']) {
    const destinationDirectory = path.join(f.directory, `${operation}-${kind}`), linked = path.join(f.directory, `${operation}-${kind}-target`);
    if (kind === 'directory') { await fs.mkdir(destinationDirectory); await fs.writeFile(path.join(destinationDirectory, 'keep'), 'untouched'); }
    if (kind === 'file') await fs.writeFile(destinationDirectory, 'untouched');
    if (kind === 'symlink') { await fs.mkdir(linked); await fs.writeFile(path.join(linked, 'keep'), 'untouched'); }
    if (kind === 'symlink' || kind === 'dangling') await fs.symlink(linked, destinationDirectory);
    const run = operation === 'backup' ? () => backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory})
      : () => restoreCompetition({journalPath: f.journalPath, backupDirectory: f.backupDirectory, destinationDirectory});
    await assert.rejects(run, matchesCode('destination-exists'));
    if (kind === 'directory') assert.deepEqual(await fs.readdir(destinationDirectory), ['keep']);
    if (kind === 'file') assert.equal(await fs.readFile(destinationDirectory, 'utf8'), 'untouched');
    if (kind === 'symlink' || kind === 'dangling') assert.equal(await fs.readlink(destinationDirectory), linked);
    if (kind === 'symlink') assert.deepEqual(await fs.readdir(linked), ['keep']);
    if (kind === 'dangling') await assert.rejects(fs.lstat(linked), error => error.code === 'ENOENT');
  }
});

test('a missing source or final source symlink cannot create an empty backup or follow another database', async t => {
  const f = await fixture(t), missing = path.join(f.directory, 'missing.sqlite'), link = path.join(f.directory, 'source-link.sqlite');
  await fs.symlink(f.sourcePath, link);
  for (const sourcePath of [missing, link]) {
    const destinationDirectory = path.join(f.directory, sourcePath === missing ? 'missing-output' : 'link-output');
    await noPartialOutput(destinationDirectory, () => backupCompetition({journalPath: f.journalPath, sourcePath, destinationDirectory}), 'source-invalid');
  }
  await assert.rejects(fs.lstat(missing), error => error.code === 'ENOENT');
  assert.equal(await fs.readlink(link), f.sourcePath); assert.equal(f.store.challengeLeaderboard(event.eventId).entries.length, 2);
});

test('restore rejects symlinked database and manifest entries without changing their targets', async t => {
  const f = await fixture(t); await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  for (const name of ['competition.sqlite', 'manifest.json']) {
    const backupDirectory = path.join(f.directory, `linked-${name}`), destinationDirectory = path.join(f.directory, `linked-${name}-output`);
    await fs.cp(f.backupDirectory, backupDirectory, {recursive: true});
    const entry = path.join(backupDirectory, name), target = path.join(f.backupDirectory, name), before = await fileHash(target);
    await fs.unlink(entry); await fs.symlink(target, entry);
    await noPartialOutput(destinationDirectory, () => restoreCompetition({journalPath: f.journalPath, backupDirectory, destinationDirectory}));
    assert.equal(await fs.readlink(entry), target); assert.equal(await fileHash(target), before);
  }
});

test('unsupported schema, missing tables and broken foreign keys fail backup without publishing output', async t => {
  const f = await fixture(t); await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  const cases = [
    ['version', 'PRAGMA user_version = 1', 'schema-invalid'],
    ['missing-table', 'DROP TABLE verified_ghosts', 'schema-invalid'],
    ['foreign-key', 'PRAGMA foreign_keys=OFF; DELETE FROM identities', 'snapshot-invalid'],
    ['extra-trigger', 'CREATE TRIGGER unexpected AFTER INSERT ON identities BEGIN SELECT 1; END', 'schema-invalid'],
  ];
  for (const [name, sql, expected] of cases) {
    const sourcePath = path.join(f.directory, `${name}.sqlite`), destinationDirectory = path.join(f.directory, `${name}-output`);
    await fs.copyFile(databaseAt(f.backupDirectory), sourcePath);
    const db = new DatabaseSync(sourcePath, {enableForeignKeyConstraints: false}); db.exec(sql); db.close();
    await noPartialOutput(destinationDirectory, () => backupCompetition({journalPath: f.journalPath, sourcePath, destinationDirectory}), expected);
  }
});

test('corrupt or truncated snapshot bytes fail restore before a partial directory is left behind', async t => {
  const f = await fixture(t); await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  for (const damage of ['checksum', 'truncated-with-new-hash', 'bad-header-with-new-hash']) {
    const backupDirectory = path.join(f.directory, damage), destinationDirectory = path.join(f.directory, `${damage}-output`);
    await fs.cp(f.backupDirectory, backupDirectory, {recursive: true});
    const original = await fs.readFile(databaseAt(backupDirectory));
    const corrupted = damage === 'truncated-with-new-hash' ? original.subarray(0, 160) : Buffer.from(original);
    if (damage !== 'truncated-with-new-hash') corrupted[0] ^= 0xff;
    await fs.writeFile(databaseAt(backupDirectory), corrupted);
    if (damage !== 'checksum') await updateDatabaseChecksum(backupDirectory);
    await noPartialOutput(destinationDirectory, () => restoreCompetition({journalPath: f.journalPath, backupDirectory, destinationDirectory}));
  }
});

test('manifest format, path, size, hash, schema fingerprint and row counts are all checked', async t => {
  const f = await fixture(t); await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  const changes = [
    value => { value.format = 'future-or-unknown'; },
    value => { value.createdAt = 'not-a-date'; },
    value => { value.database.file = '../live.sqlite'; },
    value => { value.database.bytes++; },
    value => { value.database.sha256 = '0'.repeat(64); },
    value => { value.database.schemaVersion = 1; },
    value => { value.database.schemaSQLSha256 = '0'.repeat(64); },
    value => { value.counts.submissions--; },
  ];
  for (const [index, change] of changes.entries()) {
    const backupDirectory = path.join(f.directory, `manifest-${index}`), destinationDirectory = path.join(f.directory, `manifest-${index}-output`);
    await fs.cp(f.backupDirectory, backupDirectory, {recursive: true});
    const manifest = await readManifest(backupDirectory); change(manifest); await writeManifest(backupDirectory, manifest);
    await noPartialOutput(destinationDirectory, () => restoreCompetition({journalPath: f.journalPath, backupDirectory, destinationDirectory}));
  }
  for (const [index, raw] of ['{broken', ' '.repeat(16 * 1024 + 1)].entries()) {
    const backupDirectory = path.join(f.directory, `malformed-${index}`), destinationDirectory = path.join(f.directory, `malformed-${index}-output`);
    await fs.cp(f.backupDirectory, backupDirectory, {recursive: true}); await fs.writeFile(manifestAt(backupDirectory), raw);
    await noPartialOutput(destinationDirectory, () => restoreCompetition({journalPath: f.journalPath, backupDirectory, destinationDirectory}), 'manifest-invalid');
  }
});

test('restore rechecks schema and foreign keys even when corrupted snapshot bytes have a matching manifest hash', async t => {
  const f = await fixture(t); await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  for (const [name, sql] of [['schema', 'PRAGMA user_version=1'], ['foreign-key', 'PRAGMA foreign_keys=OFF; DELETE FROM identities']]) {
    const backupDirectory = path.join(f.directory, `restore-${name}`), destinationDirectory = path.join(f.directory, `restore-${name}-output`);
    await fs.cp(f.backupDirectory, backupDirectory, {recursive: true});
    const db = new DatabaseSync(databaseAt(backupDirectory), {enableForeignKeyConstraints: false}); db.exec(sql); db.close();
    await updateDatabaseChecksum(backupDirectory);
    await noPartialOutput(destinationDirectory, () => restoreCompetition({journalPath: f.journalPath, backupDirectory, destinationDirectory}));
  }
});

test('concurrent requests for the same new destination produce one valid backup, never replace a winner', async t => {
  const f = await fixture(t);
  const outcomes = await Promise.allSettled([backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory}),
    backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory})]);
  assert.equal(outcomes.filter(value => value.status === 'fulfilled').length, 1);
  assert.equal(outcomes.filter(value => value.status === 'rejected').length, 1);
  assert.equal(outcomes.find(value => value.status === 'rejected').reason.code, 'destination-exists');
  assert.deepEqual(inspect(databaseAt(f.backupDirectory)), inspect(f.sourcePath));
  await restoreCompetition({journalPath: f.journalPath, backupDirectory: f.backupDirectory, destinationDirectory: f.destinationDirectory});
  assert.deepEqual(inspect(databaseAt(f.destinationDirectory)), inspect(f.sourcePath));
});

test('writes after observable snapshot creation while the backup helper is pending stay outside that snapshot', {timeout: 10000}, async t => {
  const f = await fixture(t), before = inspect(f.sourcePath);
  let settled = false, observedPending = false, latePlayer;
  const backing = backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  void backing.then(() => { settled = true; }, () => { settled = true; });
  try {
    const deadline = Date.now() + 3000;
    while (!settled && Date.now() < deadline) {
      let created = false;
      try { created = (await fs.stat(databaseAt(f.backupDirectory))).isFile(); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
      if (created && !settled) {
        // The helper creates this file after BEGIN + its first source read. This
        // observes a concurrent write during the real async helper without hooks.
        // It does not claim a particular native backup-page callback was running.
        observedPending = true;
        latePlayer = f.store.createIdentity();
        f.store.commitChallengeVerified(submission(latePlayer, 'during_backup_request_01', 19));
        break;
      }
    }
  } finally { await backing; }
  assert.equal(observedPending, true, 'must observe the live helper before attributing concurrency coverage');
  assert.equal(inspect(f.sourcePath).tables.identities.length, before.tables.identities.length + 1);
  assert.equal(inspect(f.sourcePath).tables.submissions.length, before.tables.submissions.length + 1);
  assert.deepEqual(inspect(databaseAt(f.backupDirectory)), before);
  await restoreCompetition({journalPath: f.journalPath, backupDirectory: f.backupDirectory, destinationDirectory: f.destinationDirectory});
  const restored = f.open(databaseAt(f.destinationDirectory));
  assert.equal(restored.authenticate(latePlayer.token), null);
  assert.equal(f.store.authenticate(latePlayer.token)?.playerId, latePlayer.playerId);
});


async function cloneJournal(sourcePath, targetPath) {
  const source = new DatabaseSync(sourcePath, {readOnly: true});
  try { await sqliteBackup(source, targetPath); } finally { source.close(); }
  const target = new DatabaseSync(targetPath);
  try { target.exec('PRAGMA journal_mode=WAL'); } finally { target.close(); }
  // Keep the final journal contract (WAL). A read-only open may create SQLite
  // coordination files; establish those before output-cleanup assertions.
  const reader = new DatabaseSync(targetPath, {readOnly: true});
  try { reader.prepare('PRAGMA user_version').get(); } finally { reader.close(); }
}

test('protected recovery rejects missing, foreign and symlink journals without creating or replacing them', async t => {
  const f = await fixture(t);
  await backupCompetition({journalPath: f.journalPath, sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory});
  const foreignPath = path.join(f.directory, 'foreign.sqlite'), missingPath = path.join(f.directory, 'missing-journal.sqlite');
  const foreign = new TimeAttackDeletionJournal({path: foreignPath, create: true}); foreign.close();
  const linkPath = path.join(f.directory, 'journal-link.sqlite'); await fs.symlink(f.journalPath, linkPath);
  const original = inspect(f.sourcePath), archiveHash = await fileHash(databaseAt(f.backupDirectory));
  for (const [name, journalPath, code] of [['missing-option', undefined, 'journal-missing'], ['missing-file', missingPath, 'journal-missing'],
    ['foreign', foreignPath, 'journal-mismatch'], ['link', linkPath, 'journal-invalid']]) {
    for (const operation of ['backup', 'restore']) {
      const destinationDirectory = path.join(f.directory, `${operation}-${name}`);
      await noPartialOutput(destinationDirectory, () => operation === 'backup'
        ? backupCompetition({sourcePath: f.sourcePath, journalPath, destinationDirectory})
        : restoreCompetition({backupDirectory: f.backupDirectory, journalPath, destinationDirectory}), code,
      name === 'foreign' ? ['foreign.sqlite-shm', 'foreign.sqlite-wal'] : []);
    }
  }
  await assert.rejects(fs.lstat(missingPath), error => error.code === 'ENOENT');
  assert.equal(await fs.readlink(linkPath), f.journalPath);
  assert.deepEqual(inspect(f.sourcePath), original);
  assert.equal(await fileHash(databaseAt(f.backupDirectory)), archiveHash);
});

test('observed journal head is enforced even when main has not yet applied a durable deletion intent', async t => {
  const f = await fixture(t), stalePath = path.join(f.directory, 'stale-journal.sqlite');
  await cloneJournal(f.journalPath, stalePath);
  const journal = new TimeAttackDeletionJournal({path: f.journalPath});
  try { journal.append(f.players[0].playerId); } finally { journal.close(); }
  const backup = await backupCompetition({sourcePath: f.sourcePath, journalPath: f.journalPath, destinationDirectory: f.backupDirectory});
  assert.equal(backup.manifest.journal.appliedSequence, 0);
  assert.equal(backup.manifest.journal.observedHeadSequence, 1);
  await noPartialOutput(f.destinationDirectory, () => restoreCompetition({backupDirectory: f.backupDirectory,
    journalPath: stalePath, destinationDirectory: f.destinationDirectory}), 'journal-behind');
  await restoreCompetition({backupDirectory: f.backupDirectory, journalPath: f.journalPath, destinationDirectory: f.destinationDirectory});
  assert.equal(inspect(databaseAt(f.destinationDirectory)).tables.identities.some(row => row.player_id === f.players[0].playerId), false);
  assert.equal(inspect(f.sourcePath).tables.identities.some(row => row.player_id === f.players[0].playerId), true,
    'recovery only mutates its new copy; the source store applies its intent through its own lifecycle');
});

test('journal tail gaps and gaps within its prefix reject restore without publishing a partial copy', async t => {
  const f = await fixture(t);
  await backupCompetition({sourcePath: f.sourcePath, journalPath: f.journalPath, destinationDirectory: f.backupDirectory});
  const journal = new TimeAttackDeletionJournal({path: f.journalPath});
  try { journal.append(f.players[0].playerId); journal.append(f.players[1].playerId); } finally { journal.close(); }
  for (const sequence of [1, 2]) {
    const badPath = path.join(f.directory, `gap-${sequence}.sqlite`), destinationDirectory = path.join(f.directory, `gap-${sequence}-output`);
    await cloneJournal(f.journalPath, badPath);
    const db = new DatabaseSync(badPath);
    try { db.prepare('DELETE FROM revocations WHERE sequence=?').run(sequence); } finally { db.close(); }
    await noPartialOutput(destinationDirectory, () => restoreCompetition({backupDirectory: f.backupDirectory,
      journalPath: badPath, destinationDirectory}), 'journal-invalid', [path.basename(badPath) + '-shm', path.basename(badPath) + '-wal']);
  }
});

test('deletions appended after restore are reconciled when the protected restored store opens', async t => {
  const f = await fixture(t);
  await backupCompetition({sourcePath: f.sourcePath, journalPath: f.journalPath, destinationDirectory: f.backupDirectory});
  const result = await restoreCompetition({backupDirectory: f.backupDirectory, journalPath: f.journalPath, destinationDirectory: f.destinationDirectory});
  assert.equal(result.receipt.journal.appliedSequenceAfter, 0);
  const initialHash = await fileHash(databaseAt(f.destinationDirectory));
  f.store.deleteIdentity(f.players[0].token);
  assert.equal(await fileHash(databaseAt(f.destinationDirectory)), initialHash, 'new journal entries do not remotely mutate the isolated restored file');
  const restored = f.open(databaseAt(f.destinationDirectory));
  assert.equal(restored.authenticate(f.players[0].token), null);
  assert.equal(restored.authenticate(f.players[1].token)?.playerId, f.players[1].playerId);
  assert.equal(restored.challengeLeaderboard(event.eventId).entries.length, 1);
  assert.deepEqual(restored.lookupChallengeSubmission(f.requests[1]), f.receipts[1]);
  assert.equal(JSON.parse(await fs.readFile(receiptAt(f.destinationDirectory), 'utf8')).database.sha256, initialHash,
    'the receipt describes the initial restoration, not future service writes');
});

test('original manifest and schema binding are validated before journal deletions may alter a restore copy', async t => {
  const f = await fixture(t);
  await backupCompetition({sourcePath: f.sourcePath, journalPath: f.journalPath, destinationDirectory: f.backupDirectory});
  f.store.deleteIdentity(f.players[0].token);
  const original = await readManifest(f.backupDirectory);
  for (const [index, mutate] of [
    value => { value.journal.journalId = '00000000-0000-4000-8000-000000000000'; },
    value => { value.journal.appliedSequence = 1; value.journal.observedHeadSequence = 1; },
    value => { value.journal.observedHeadSequence = 2; },
    value => { value.journal.extra = true; },
  ].entries()) {
    const backupDirectory = path.join(f.directory, `binding-${index}`), destinationDirectory = path.join(f.directory, `binding-${index}-output`);
    await fs.cp(f.backupDirectory, backupDirectory, {recursive: true});
    const manifest = structuredClone(original); mutate(manifest); await writeManifest(backupDirectory, manifest);
    const before = await fileHash(databaseAt(backupDirectory));
    await noPartialOutput(destinationDirectory, () => restoreCompetition({backupDirectory, journalPath: f.journalPath, destinationDirectory}));
    assert.equal(await fileHash(databaseAt(backupDirectory)), before);
  }
});

test('journal cannot reside inside an archive and is never removed by failed output cleanup', async t => {
  const f = await fixture(t);
  await backupCompetition({sourcePath: f.sourcePath, journalPath: f.journalPath, destinationDirectory: f.backupDirectory});
  const containedPath = path.join(f.backupDirectory, 'journal.sqlite'); await cloneJournal(f.journalPath, containedPath);
  const before = await fileHash(containedPath);
  await noPartialOutput(f.destinationDirectory, () => restoreCompetition({backupDirectory: f.backupDirectory,
    journalPath: containedPath, destinationDirectory: f.destinationDirectory}), 'journal-invalid');
  assert.equal(await fileHash(containedPath), before);
  const nonexistentDestination = path.join(f.directory, 'uncreated');
  await noPartialOutput(nonexistentDestination, () => backupCompetition({sourcePath: f.sourcePath,
    journalPath: path.join(nonexistentDestination, 'journal.sqlite'), destinationDirectory: nonexistentDestination}), 'journal-missing');
});

test('legacy schema2 archives require explicit isolation and restore writes a clearly unprotected receipt', async t => {
  const f = await fixture(t, {legacyIsolated: true});
  assert.equal(inspect(f.sourcePath).schemaVersion, 2);
  await noPartialOutput(f.backupDirectory, () => backupCompetition({sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory}), 'journal-missing');
  const backup = await backupCompetition({sourcePath: f.sourcePath, destinationDirectory: f.backupDirectory, legacyIsolated: true});
  assert.equal(backup.manifest.format, 'prl.competition-backup.v1');
  assert.equal(Object.hasOwn(backup.manifest, 'journal'), false);
  await noPartialOutput(f.destinationDirectory, () => restoreCompetition({backupDirectory: f.backupDirectory, destinationDirectory: f.destinationDirectory}), 'journal-missing');
  const result = await restoreCompetition({backupDirectory: f.backupDirectory, destinationDirectory: f.destinationDirectory, legacyIsolated: true});
  assert.equal(result.receipt.journal, null); assert.equal(result.receipt.database.schemaVersion, 2);
  assert.deepEqual(inspect(databaseAt(f.destinationDirectory)), inspect(f.sourcePath));
  assert.throws(() => f.open(databaseAt(f.destinationDirectory)).assertServingReady());
  const cliDestination = path.join(f.directory, 'legacy-cli');
  const response = await execute(process.execPath, [cli, 'restore', '--backup', f.backupDirectory, '--destination', cliDestination, '--legacy-isolated']);
  assert.equal(JSON.parse(response.stdout).receipt.journal, null);
});

test('CLI requires one explicit recovery mode and rejects ambiguous or duplicate options', async t => {
  const f = await fixture(t);
  for (const args of [
    ['backup', '--source', f.sourcePath, '--destination', f.backupDirectory],
    ['backup', '--source', f.sourcePath, '--destination', f.backupDirectory, '--journal', f.journalPath, '--legacy-isolated'],
    ['backup', '--source', f.sourcePath, '--destination', f.backupDirectory, '--legacy-isolated', '--legacy-isolated'],
  ]) {
    await assert.rejects(execute(process.execPath, [cli, ...args]), error => error.code === 2 && JSON.parse(error.stderr).error.code === 'arguments');
    await assert.rejects(fs.lstat(f.backupDirectory), error => error.code === 'ENOENT');
  }
});


test('recovery rejects overlapping main/journal SQLite sidecar paths in both directions before opening them', async t => {
  const f = await fixture(t), originals = inspect(f.sourcePath);
  const hashes = await Promise.all([fileHash(f.sourcePath), fileHash(f.sourcePath + '-wal'), fileHash(f.journalPath), fileHash(f.journalPath + '-wal')]);
  for (const suffix of ['-wal', '-shm']) for (const reverse of [false, true]) {
    const destinationDirectory = path.join(f.directory, `overlap${suffix}-${reverse}`);
    const sourcePath = reverse ? f.journalPath + suffix : f.sourcePath;
    const journalPath = reverse ? f.journalPath : f.sourcePath + suffix;
    await noPartialOutput(destinationDirectory, () => backupCompetition({sourcePath, journalPath, destinationDirectory}), 'journal-invalid');
  }
  assert.deepEqual(inspect(f.sourcePath), originals);
  assert.deepEqual(await Promise.all([fileHash(f.sourcePath), fileHash(f.sourcePath + '-wal'), fileHash(f.journalPath), fileHash(f.journalPath + '-wal')]), hashes);
});

test('hardlinks between journal and main or its WAL are rejected without touching archived or live bytes', async t => {
  const f = await fixture(t);
  await backupCompetition({sourcePath: f.sourcePath, journalPath: f.journalPath, destinationDirectory: f.backupDirectory});
  for (const [index, aliased] of [f.sourcePath, f.sourcePath + '-wal', databaseAt(f.backupDirectory)].entries()) {
    const journalPath = path.join(f.directory, `hardlink-journal-${index}`), destinationDirectory = path.join(f.directory, `hardlink-output-${index}`);
    await fs.link(aliased, journalPath); const before = await fileHash(aliased);
    await noPartialOutput(destinationDirectory, () => index === 2
      ? restoreCompetition({backupDirectory: f.backupDirectory, journalPath, destinationDirectory})
      : backupCompetition({sourcePath: f.sourcePath, journalPath, destinationDirectory}), 'journal-invalid');
    assert.equal(await fileHash(aliased), before); assert.equal(await fileHash(journalPath), before);
  }
});
