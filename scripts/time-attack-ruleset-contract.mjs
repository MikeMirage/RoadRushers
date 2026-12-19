import fs from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Review boundary: add a new entry and new version IDs after reviewing the new
// dependency closure. Never update this digest merely to bless source drift.
const REVIEWED = Object.freeze([Object.freeze({
  contractId: 'ta-drive-120hz-v3-legacy-speed-standing-stock-q1024-2',
  physicsVersion: 'drive-120hz-v3-legacy-speed',
  rulesVersion: 'standing-stock-q1024-2',
  manifest: 'scripts/rulesets/drive-120hz-v3-legacy-speed__standing-stock-q1024-2.json',
  sha256: '5f2bd68798b746054faa2e152353174c969ff7728afe742f93629298e0544b99',
})]);
export const TIME_ATTACK_RULESET_MANIFEST_PATH = REVIEWED[0].manifest;
export const TIME_ATTACK_RULESET_MANIFEST_SHA256 = REVIEWED[0].sha256;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function canonicalRoot(root) {
  try {
    const resolved = await fs.realpath(root);
    return (await fs.stat(resolved)).isDirectory() ? resolved : null;
  } catch { return null; }
}

// Reject links in every component, including links to otherwise identical bytes.
// Canonicalizing the caller's root permits macOS /tmp -> /private/tmp aliases.
async function inspectPath(root, relative) {
  let current = root;
  const parts = relative.split('/');
  for (let index = 0; index < parts.length; index++) {
    current = path.join(current, parts[index]);
    let stat;
    try { stat = await fs.lstat(current); }
    catch (error) { return { status: error?.code === 'ENOENT' ? 'missing' : 'unreadable' }; }
    if (stat.isSymbolicLink()) return { status: 'symlink' };
    if (index < parts.length - 1 && !stat.isDirectory()) return { status: 'not-directory' };
    if (index === parts.length - 1) return { status: 'present', stat };
  }
  return { status: 'unreadable' };
}

async function readRegular(root, relative, maxBytes = 16 * 1024 * 1024) {
  const inspected = await inspectPath(root, relative);
  if (inspected.status !== 'present') return inspected;
  if (!inspected.stat.isFile()) return { status: 'not-file' };
  if (inspected.stat.size > maxBytes) return { status: 'too-large' };
  let handle;
  try {
    handle = await fs.open(path.join(root, relative), constants.O_RDONLY | constants.O_NOFOLLOW);
    const before = await handle.stat();
    if (!before.isFile() || before.size > maxBytes) return { status: 'unreadable' };
    const bytes = await handle.readFile();
    const after = await handle.stat();
    const final = await inspectPath(root, relative);
    if (final.status !== 'present') return { status: final.status };
    if (before.ino !== after.ino || before.size !== after.size || before.mtimeMs !== after.mtimeMs ||
        after.ino !== final.stat.ino || after.size !== bytes.length) return { status: 'changed-during-read' };
    return { status: 'read', bytes };
  } catch { return { status: 'unreadable' }; }
  finally { if (handle) await handle.close().catch(() => {}); }
}

async function reviewedManifest(root, entry) {
  const read = await readRegular(root, entry.manifest, 512 * 1024);
  if (read.status !== 'read') return { reason: 'manifest-unreadable', status: read.status };
  const actual = hash(read.bytes);
  // Verify the reviewed bytes BEFORE parsing paths or accepting any new hashes.
  if (actual !== entry.sha256) return { reason: 'manifest-unreviewed', status: 'changed', actual };
  try {
    const manifest = JSON.parse(read.bytes.toString('utf8'));
    if (manifest.schema !== 'prl.time-attack-ruleset.v1' || manifest.contractId !== entry.contractId ||
        manifest.physicsVersion !== entry.physicsVersion || manifest.rulesVersion !== entry.rulesVersion) {
      return { reason: 'manifest-unreviewed', status: 'invalid' };
    }
    return { manifest };
  } catch { return { reason: 'manifest-unreviewed', status: 'invalid' }; }
}

// Fixture convenience only. Authorization always reads the caller's manifest
// independently and checks its digest; this exported map cannot refresh pins.
const moduleRoot = await canonicalRoot(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const localManifest = moduleRoot ? await reviewedManifest(moduleRoot, REVIEWED[0]) : {};
export const TIME_ATTACK_RULESET_PINNED_FILES = Object.freeze({ ...(localManifest.manifest?.files ?? {}) });

function versionFrom(bytes, name) {
  const matches = [...bytes.toString('utf8').matchAll(new RegExp(`\\bexport\\s+const\\s+${name}\\s*=\\s*(['"])([A-Za-z0-9._-]{1,80})\\1\\s*;`, 'g'))];
  return matches.length === 1 ? matches[0][2] : null;
}

/** Read-only source identity check. Does not import or execute game code. */
export async function checkTimeAttackRuleset(root) {
  const report = {
    matched: false, reason: 'root-unreadable', contractId: null,
    physicsVersion: null, rulesVersion: null, contractSha256: null,
    sourceSha256: null, checkedFiles: 0, mismatches: [],
  };
  const directory = await canonicalRoot(root);
  if (!directory) return report;
  const versionFiles = [['src/results.js', 'PHYSICS_VERSION', 'physicsVersion'], ['src/time-attack.js', 'TIME_ATTACK_RULES_VERSION', 'rulesVersion']];
  for (const [file, name, field] of versionFiles) {
    const read = await readRegular(directory, file);
    if (read.status !== 'read') {
      report.reason = 'version-source-unreadable';
      report.mismatches.push({ path: file, status: read.status });
      return report;
    }
    report[field] = versionFrom(read.bytes, name);
  }
  const entry = REVIEWED.find(item => item.physicsVersion === report.physicsVersion && item.rulesVersion === report.rulesVersion);
  if (!entry) return { ...report, reason: 'version-unreviewed' };
  report.contractId = entry.contractId;
  const reviewed = await reviewedManifest(directory, entry);
  if (!reviewed.manifest) {
    report.reason = reviewed.reason;
    report.mismatches.push({ path: entry.manifest, status: reviewed.status, expected: entry.sha256, actual: reviewed.actual ?? null });
    return report;
  }
  report.contractSha256 = entry.sha256;
  const manifest = reviewed.manifest;
  const actualFiles = [];
  for (const [file, expected] of Object.entries(manifest.files).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    const read = await readRegular(directory, file);
    report.checkedFiles++;
    const actual = read.status === 'read' ? hash(read.bytes) : null;
    actualFiles.push([file, actual]);
    if (actual !== expected) report.mismatches.push({ path: file, status: read.status === 'read' ? 'changed' : read.status, expected, actual });
  }
  report.sourceSha256 = hash(JSON.stringify(actualFiles));
  if (report.mismatches.length) return { ...report, reason: 'source-mismatch' };
  for (const file of manifest.resolution.absentPaths) {
    const inspected = await inspectPath(directory, file);
    if (inspected.status !== 'missing') report.mismatches.push({ path: file, status: inspected.status === 'present' ? 'unexpected-resolution-path' : inspected.status });
  }
  if (report.mismatches.length) return { ...report, reason: 'resolution-changed' };
  return {
    ...report, matched: true, reason: 'matched',
    dependency: { name: manifest.dependency.name, version: manifest.dependency.version,
      esmEntry: manifest.dependency.esmEntry, lockIntegrity: manifest.dependency.lock.integrity },
  };
}

export class RulesetContractError extends Error {
  constructor(report) {
    super('El reglamento competitivo no coincide con una versión revisada.');
    this.name = 'RulesetContractError';
    this.code = 'ruleset-unreviewed';
    this.reason = report.reason;
    this.report = report;
  }
}

export async function assertTimeAttackRuleset(root) {
  const report = await checkTimeAttackRuleset(root);
  if (!report.matched) throw new RulesetContractError(report);
  return report;
}
