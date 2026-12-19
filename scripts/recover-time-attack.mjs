#!/usr/bin/env node
import { realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const usage = `Local competition database recovery (Node 24.12 or newer).
  node scripts/recover-time-attack.mjs backup --source PATH --journal EXISTING_PATH --destination NEW_DIRECTORY
  node scripts/recover-time-attack.mjs restore --backup DIRECTORY --journal EXISTING_PATH --destination NEW_DIRECTORY
  Add --legacy-isolated instead of --journal only for unprotected schema-2 archives.

Every destination must be new; its parent must already exist. Never replaces a live database.
Protected restore replays the existing deletion journal into a new copy and writes a restore receipt.
Restore remains isolated. Stop/drain the service before operator-controlled activation.
Legacy isolated recovery never reconciles deletions and must not be served over HTTP.
A checksum detects corruption, not authenticity. No tokens, player names or filesystem paths are logged.
`;
function argumentsFor(args) {
  if (args.length === 1 && args[0] === '--help') return { help: true };
  const [operation, ...fields] = args;
  if (!['backup', 'restore'].includes(operation)) throw new Error('arguments');
  const input = operation === 'backup' ? '--source' : '--backup';
  const allowed = new Set([input, '--destination', '--journal']);
  const parsed = {};
  for (let index = 0; index < fields.length;) {
    const flag = fields[index++];
    if (flag === '--legacy-isolated') {
      if (Object.hasOwn(parsed, flag)) throw new Error('arguments');
      parsed[flag] = true; continue;
    }
    const value = fields[index++];
    if (!allowed.has(flag) || Object.hasOwn(parsed, flag) || typeof value !== 'string' || !value.length || value.startsWith('--')) throw new Error('arguments');
    parsed[flag] = value;
  }
  if (!parsed[input] || !parsed['--destination'] || Boolean(parsed['--journal']) === Boolean(parsed['--legacy-isolated'])) throw new Error('arguments');
  return { operation, destinationDirectory: parsed['--destination'], journalPath: parsed['--journal'], legacyIsolated: parsed['--legacy-isolated'] === true,
    ...(operation === 'backup' ? { sourcePath: parsed['--source'] } : { backupDirectory: parsed['--backup'] }) };
}

export async function runCompetitionRecovery(args = process.argv.slice(2)) {
  let options;
  try { options = argumentsFor(args); }
  catch {
    process.stderr.write(JSON.stringify({ error: { code: 'arguments', message: 'Invalid recovery arguments. Use --help.' } }) + '\n');
    process.exitCode = 2; return;
  }
  if (options.help) { process.stdout.write(usage); return; }
  try {
    const [major, minor] = process.versions.node.split('.').map(Number);
    if (major < 24 || major === 24 && minor < 12) throw new Error('runtime');
    const { backupCompetition, restoreCompetition } = await import('../server/time-attack-recovery.mjs');
    const result = options.operation === 'backup' ? await backupCompetition(options) : await restoreCompetition(options);
    process.stdout.write(JSON.stringify({ status: 'validated', ...result }) + '\n');
  } catch (error) {
    const allowed = new Set(['source-invalid', 'destination-exists', 'destination-invalid', 'manifest-invalid', 'schema-invalid', 'snapshot-invalid', 'snapshot-mismatch', 'journal-invalid', 'journal-missing', 'journal-mismatch', 'journal-behind', 'journal-unavailable', 'recovery-failed']);
    const code = allowed.has(error?.code) ? error.code : 'recovery-failed';
    process.stderr.write(JSON.stringify({ error: { code, message: 'Competition recovery failed. No live database was replaced.' } }) + '\n');
    process.exitCode = 1;
  }
}
if (process.argv[1] && await realpath(process.argv[1]).catch(() => null) === fileURLToPath(import.meta.url)) await runCompetitionRecovery();
