/** Reviewed reachability contract. Pins change only after a new code/UI audit. */
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const pins = JSON.parse(readFileSync(new URL('./mobile-runtime-contract-pins.json', import.meta.url), 'utf8'));
export const MOBILE_RUNTIME_ENTRIES = Object.freeze(['index.html', 'vehicle-review.html']);
export const MOBILE_RUNTIME_PINNED_FILES = Object.freeze({ ...pins.files });
export const MOBILE_RUNTIME_PUBLIC_HTML = Object.freeze([...pins.publicHtml]);
const digest = data => createHash('sha256').update(data).digest('hex');
const sameList = (a, b) => a.length === b.length && a.every((item, index) => item === b[index]);

async function publicHtml(root) {
  const files = [];
  async function visit(relative) {
    const directory = path.join(root, relative);
    const info = await fs.lstat(directory);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Public directory is not a regular directory.');
    for (const item of await fs.readdir(directory, { withFileTypes: true })) {
      const name = path.posix.join(relative, item.name);
      if (item.isSymbolicLink()) throw new Error('Public symlinks are outside the reviewed contract.');
      if (item.isDirectory()) await visit(name);
      else if (item.isFile() && /\.html$/i.test(item.name)) files.push(name);
      else if (!item.isFile()) throw new Error('Unknown public entry type.');
    }
  }
  await visit('public');
  return files.sort();
}

/** A mismatch is a normal fallback, never permission to refresh the pins.
 * Both the builder and packager call this independently. No files are written.
 */
export async function checkMobileRuntimeContract(root) {
  const evidence = { contractId: pins.id, pinnedFiles: Object.keys(MOBILE_RUNTIME_PINNED_FILES).length,
    checkedFiles: 0, mismatches: [], publicHtml: { expected: [...MOBILE_RUNTIME_PUBLIC_HTML], actual: null } };
  let canonical;
  try { canonical = await fs.realpath(root); }
  catch { return { matched: false, reason: 'root-unreadable', ...evidence }; }
  if (pins.schema !== 'prl.mobile-runtime-contract.v1' ||
      !sameList(pins.entries, MOBILE_RUNTIME_ENTRIES) || !evidence.pinnedFiles) {
    return { matched: false, reason: 'invalid-pins', ...evidence };
  }
  await Promise.all(Object.entries(MOBILE_RUNTIME_PINNED_FILES).map(async ([file, expected]) => {
    let actual = null, status = 'unreadable';
    try {
      const filename = path.join(canonical, file);
      const info = await fs.lstat(filename);
      if (!info.isFile() || info.isSymbolicLink() || await fs.realpath(filename) !== filename) status = 'not-regular';
      else { actual = digest(await fs.readFile(filename)); status = actual === expected ? 'matched' : 'changed'; }
    } catch (error) { if (error.code === 'ENOENT') status = 'missing'; }
    evidence.checkedFiles++;
    if (status !== 'matched') evidence.mismatches.push({ path: file, status, expected, actual });
  }));
  evidence.mismatches.sort((a, b) => a.path.localeCompare(b.path));
  try { evidence.publicHtml.actual = await publicHtml(canonical); }
  catch { return { matched: false, reason: 'public-html-unreadable', ...evidence }; }
  if (!sameList(evidence.publicHtml.expected, evidence.publicHtml.actual)) {
    return { matched: false, reason: 'public-html-inventory-changed', ...evidence };
  }
  if (evidence.mismatches.length) return { matched: false, reason: 'pinned-file-mismatch', ...evidence };
  return { matched: true, reason: 'matched', ...evidence };
}
