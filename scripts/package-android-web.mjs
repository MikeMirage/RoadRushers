import { cp, lstat, readFile, readdir } from 'node:fs/promises';
import { resolve, dirname, relative, isAbsolute, join, extname, sep } from 'node:path';
import { parseArgs } from 'node:util';

// Package a root-base Vite build for a future Android container.
// Usage: node scripts/package-android-web.mjs --from BUILD --to NEW_DIRECTORY
const { values } = parseArgs({
  options: { from: { type: 'string' }, to: { type: 'string' } },
});
if (!values.from || !values.to) {
  throw new Error('Both --from BUILD and --to NEW_DIRECTORY are required.');
}
const source = resolve(values.from);
const destination = resolve(values.to);
const destinationRelative = relative(source, destination);
if (!destinationRelative || (destinationRelative.split(sep)[0] !== '..' && !isAbsolute(destinationRelative))) {
  throw new Error('Destination must be outside the input build.');
}
try {
  await lstat(destination);
  throw new Error('Destination already exists. Choose a new output directory.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const html = await readFile(join(source, 'index.html'), 'utf8');
if (html.includes('/RoadRushers/assets/')) {
  throw new Error('Use the Vite build with base /, not the Pages build.');
}
const audioDirectory = join(source, 'audio', 'suno');
const catalogue = JSON.parse(await readFile(join(audioDirectory, 'catalogue.json'), 'utf8'));
if (!Array.isArray(catalogue) || !catalogue.length) {
  throw new Error('Expected a nonempty Suno catalogue.');
}
const originals = new Set();
for (const song of catalogue) {
  const original = resolve(audioDirectory, song.original);
  if (dirname(original) !== audioDirectory || extname(original) !== '.m4a') {
    throw new Error(`Invalid original source path for ${song.id}.`);
  }
  if (!song.file.startsWith('/audio/suno/ready/') || extname(song.file) !== '.mp3') {
    throw new Error(`Expected prepared local MP3 playback for ${song.id}.`);
  }
  const playback = resolve(source, '.' + song.file);
  if (dirname(playback) !== join(audioDirectory, 'ready')) {
    throw new Error(`Invalid playback path for ${song.id}.`);
  }
  const playbackStat = await lstat(playback);
  const originalStat = await lstat(original);
  if (!playbackStat.isFile() || !playbackStat.size || !originalStat.isFile()) {
    throw new Error(`Missing playback or original source for ${song.id}.`);
  }
  originals.add(original);
}

async function measure(directory) {
  let files = 0;
  let bytes = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink in build: ${path}`);
    if (entry.isDirectory()) {
      const nested = await measure(path);
      files += nested.files;
      bytes += nested.bytes;
    } else {
      files++;
      bytes += (await lstat(path)).size;
    }
  }
  return { files, bytes };
}

const before = await measure(source);
await cp(source, destination, {
  recursive: true,
  force: false,
  errorOnExist: true,
  filter: path => !originals.has(resolve(path)),
});
const after = await measure(destination);
console.log(JSON.stringify({
  schema: 'prl.android-web-package.v1',
  source,
  destination,
  before,
  after,
  savedBytes: before.bytes - after.bytes,
  omittedOriginals: [...originals].map(path => relative(source, path)),
  playbackTracks: catalogue.length,
  androidPackageStatus: 'pending',
  physicalOfflineTest: 'pending',
}, null, 2));
