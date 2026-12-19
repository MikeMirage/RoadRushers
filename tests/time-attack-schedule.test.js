import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { parseTimeAttackSchedule } from '../scripts/serve-time-attack.mjs';

const cli = fileURLToPath(new URL('../scripts/serve-time-attack.mjs', import.meta.url));
const row = (extra = {}) => ({ challengeId: 'daily_2026_12_01', courseEventId: 'ta-oval-v1', name: 'Óvalo del día',
  opensAt: '2026-12-01T00:00:00Z', closesAt: '2026-12-02T00:00:00Z', ...extra });
const schedule = (rows = [row()]) => ({ schema: 'prl.time-attack-schedule.v1', challenges: rows });
const courses = ['ta-oval-v1', 'ta-esses-v1'];

test('dated calendar parsing is independent of current time and permits adjacent daily windows', () => {
  const input = schedule([row({ challengeId: 'daily_2026_12_02', courseEventId: 'ta-esses-v1', opensAt: '2026-12-02T00:00:00Z', closesAt: '2026-12-03T00:00:00.000Z' }), row()]);
  const original = structuredClone(input), parsed = parseTimeAttackSchedule(input, courses);
  assert.equal(parsed[0].challengeId, 'daily_2026_12_01');
  assert.equal(parsed[0].closesAt, parsed[1].opensAt); assert.deepEqual(input, original);
  assert.equal(parsed[0].opensAt, Date.parse('2026-12-01T00:00:00Z'));
});

test('calendar rejects overlap, duplicate IDs, unknown courses, non-UTC/invalid dates, extra fields and excessive entries', () => {
  for (const value of [schedule([]), schedule(Array.from({ length: 65 }, (_, i) => row({ challengeId: `day_${i}` }))),
    schedule([row(), row()]), schedule([row(), row({ challengeId: 'overlap' })]),
    schedule([row({ courseEventId: 'unknown' })]), schedule([row({ challengeId: 'ta-oval-v1' })]),
    schedule([row({ opensAt: '2026-12-01T00:00:00+00:00' })]), schedule([row({ opensAt: '2026-02-30T00:00:00Z' })]),
    schedule([row({ closesAt: '2026-12-01T00:00:00Z' })]), schedule([row({ id: 'extra' })]),
    { ...schedule(), automaticDaily: true }]) assert.throws(() => parseTimeAttackSchedule(value, courses), /configuration/);
});

async function temporary(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-dated-schedule-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  return { directory, config: path.join(directory, 'dated.json'), database: path.join(directory, 'test.sqlite') };
}
async function start(t, config, database) {
  const create = !await fs.stat(database).then(() => true, () => false);
  const child = spawn(process.execPath, [cli, '--schedule', config, '--db', database, '--journal', `${database}.deletions.sqlite`,
    ...(create ? ['--initialize'] : []), '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '', stdout = ''; child.stderr.on('data', chunk => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = once(child, 'close'), watchdog = setTimeout(() => child.kill('SIGKILL'), 3000);
      child.kill('SIGTERM'); try { await closed; } finally { clearTimeout(watchdog); }
    }
  });
  const info = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('schedule CLI startup timed out')), 10000);
    child.once('error', reject); child.once('close', () => { clearTimeout(timeout); if (!stdout.includes('\n')) reject(new Error(stderr)); });
    child.stdout.on('data', chunk => { stdout += chunk; if (stdout.includes('\n')) { clearTimeout(timeout); try { resolve(JSON.parse(stdout.split('\n')[0])); } catch (error) { reject(error); } } });
  });
  return { info, async stop() { const closed = once(child, 'close'); child.kill('SIGTERM'); assert.equal((await closed)[0], 0, stderr); } };
}

test('CLI uses a fixed dated file across restart and rejects config conflicts without altering persisted calendar', { timeout: 20000 }, async t => {
  const f = await temporary(t); await fs.writeFile(f.config, JSON.stringify(schedule()));
  const first = await start(t, f.config, f.database);
  assert.equal(first.info.calendar, 'dated-file'); assert.equal(first.info.challengeCount, 1); assert.match(first.info.url, /^http:\/\/127\.0\.0\.1:/);
  const listing = await (await fetch(first.info.url + '/v2/challenges')).json();
  assert.equal(listing.challenges[0].challengeId, row().challengeId); assert.equal(listing.challenges[0].courseEventId, row().courseEventId);
  assert.deepEqual((await (await fetch(first.info.url + '/v1/events')).json()).events, []);
  await first.stop();
  const second = await start(t, f.config, f.database);
  assert.deepEqual((await (await fetch(second.info.url + '/v2/challenges')).json()).challenges, listing.challenges); await second.stop();
  await fs.writeFile(f.config, JSON.stringify(schedule([row({ challengeId: 'new_overlapping_id' })])));
  const conflict = spawnSync(process.execPath, [cli, '--schedule', f.config, '--db', f.database,
    '--journal', `${f.database}.deletions.sqlite`, '--port', '0'], { encoding: 'utf8', timeout: 10000 });
  assert.equal(conflict.status, 1); assert.equal(conflict.stdout, ''); assert.equal(conflict.stderr.includes(f.directory), false);
  const db = new DatabaseSync(f.database);
  assert.deepEqual(db.prepare('SELECT event_id FROM events').all().map(row => row.event_id), [row().challengeId]); db.close();
});

test('malformed/conflicting schedule arguments and invalid input never create a database', async t => {
  const f = await temporary(t); await fs.writeFile(f.config, JSON.stringify(schedule([row({ courseEventId: 'unknown' })])));
  for (const args of [ ['--schedule', f.config, '--opens-at', '2026-12-01T00:00:00Z', '--closes-at', '2026-12-02T00:00:00Z'], ['--schedule', f.config] ]) {
    const child = spawnSync(process.execPath, [cli, ...args, '--db', f.database, '--journal', `${f.database}.deletions.sqlite`,
      '--initialize', '--port', '0'], { encoding: 'utf8', timeout: 10000 });
    assert.ok([1, 2].includes(child.status)); assert.equal(child.stdout, ''); assert.equal(child.stderr.includes(f.directory), false);
    await assert.rejects(fs.access(f.database), { code: 'ENOENT' });
    await assert.rejects(fs.access(`${f.database}.deletions.sqlite`), { code: 'ENOENT' });
  }
});
