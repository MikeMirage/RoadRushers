import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inventory, importReferences, runtimeAudio, staticReferences, localReference, packageMobile } from '../scripts/package-mobile-web.mjs';
import { MOBILE_RUNTIME_PINNED_FILES } from '../scripts/mobile-runtime-contract.mjs';

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const audio = await fs.readFile(path.join(repo, 'src/audio.js'), 'utf8');
const music = await fs.readFile(path.join(repo, 'src/music-library.js'), 'utf8');
const contract = runtimeAudio(audio, music);

async function fixture(t) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-mobile-package-'));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const root = path.join(base, 'project'), from = path.join(root, 'dist-mobile'), to = path.join(base, 'lean');
  async function write(where, name, value) { const file = path.join(where, name); await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, value); }
  const source = (name, value) => write(root, name, value), build = (name, value) => write(from, name, value);
  await source('src/main.js', "import './vehicle-collection-ui.js';");
  await source('src/vehicle-collection-ui.js', "export const review = 'vehicle-review.html';");
  await source('src/audio.js', audio); await source('src/music-library.js', music);
  await build('index.html', '<script type="module" src="/assets/game.js"></script><a href="./">Inicio</a>');
  await build('assets/game.js', 'import "./child.js";'); await build('assets/child.js', 'export const game = true;');
  await build('vehicle-review.html', '<script type="module" src="/assets/review.js"></script>'); await build('assets/review.js', 'export const review = true;');
  await build('audio-review.html', '<script src="/assets/audio-review.js"></script>'); await build('assets/audio-review.js', 'export const removedPage = true;');
  await build('.DS_Store', 'metadata');
  await build('models/keep.gltf', JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'keep.bin' }] }));
  await build('models/keep.bin', 'geometry that stays');
  await build('audio/magnific-v2/menu-lounge.mp3', 'unused old music');
  await build('audio/magnific-v2/sources.json', JSON.stringify([{ file: '/audio/magnific-v2/menu-lounge.mp3' }]));
  for (const file of [...contract.effects, ...contract.tracks]) await build(file, 'audio retained byte for byte');
  const catalogue = contract.tracks.map((file, i) => ({ id: `track-${i}`, original: `original-${i}.m4a`, file: `/${file}` }));
  for (const track of catalogue) await build(`audio/suno/${track.original}`, 'original source that must remain in input');
  await build('audio/suno/catalogue.json', JSON.stringify(catalogue));
  return { root, from, to, build, source, catalogue };
}

test('packaging preserves accessible review, all models and playback without mutating input', async t => {
  const f = await fixture(t), before = await inventory(f.from);
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.deepEqual(await inventory(f.from), before);
  assert.deepEqual(report.retainedReviewPages, ['vehicle-review.html']);
  assert.equal(report.audit.status, 'passed');
  assert.ok(report.savedBytes > 0);
  assert.equal(await fs.readFile(path.join(f.to, 'models/keep.bin'), 'utf8'), 'geometry that stays');
  for (const file of [...contract.effects, ...contract.tracks]) assert.deepEqual(await fs.readFile(path.join(f.to, file)), await fs.readFile(path.join(f.from, file)));
  for (const file of ['audio-review.html', '.DS_Store', 'audio/magnific-v2/menu-lounge.mp3', 'audio/suno/original-0.m4a']) await assert.rejects(fs.stat(path.join(f.to, file)), { code: 'ENOENT' });
});

test('missing selected playback rejects before creating the output', async t => {
  const f = await fixture(t); await fs.unlink(path.join(f.from, contract.effects[0]));
  await assert.rejects(packageMobile({ from: f.from, to: f.to, sourceRoot: f.root }), /referencias ausentes/);
  await assert.rejects(fs.stat(f.to), { code: 'ENOENT' });
});

test('missing glTF dependency is caught even when no HTML points directly at the model', async t => {
  const f = await fixture(t); await fs.unlink(path.join(f.from, 'models/keep.bin'));
  await assert.rejects(packageMobile({ from: f.from, to: f.to, sourceRoot: f.root }), /models\/keep.bin/);
});

test('a second reachable audio loader prevents pruning its samples and catalogue', async t => {
  const f = await fixture(t); await f.source('src/main.js', "import './vehicle-collection-ui.js'; import './extra.js';");
  await f.source('src/extra.js', "export const root = './audio/magnific-v2/';");
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.warnings.length, 1);
  assert.ok((await fs.stat(path.join(f.to, 'audio/magnific-v2/menu-lounge.mp3'))).size > 0);
  assert.ok((await fs.stat(path.join(f.to, 'audio/magnific-v2/sources.json'))).size > 0);
});

test('existing destinations, nested output and symlink input fail without changing files', async t => {
  const f = await fixture(t);
  await fs.mkdir(f.to); await fs.writeFile(path.join(f.to, 'keep.txt'), 'keep');
  await assert.rejects(packageMobile({ from: f.from, to: f.to, sourceRoot: f.root }), /ya existe/);
  assert.equal(await fs.readFile(path.join(f.to, 'keep.txt'), 'utf8'), 'keep');
  await assert.rejects(packageMobile({ from: f.from, to: path.join(f.from, 'nested'), sourceRoot: f.root }), /separado/);
  await assert.rejects(packageMobile({ from: f.from, to: path.join(f.root, 'public', 'generated'), sourceRoot: f.root }), /directorios fuente/);
  await fs.symlink('/tmp', path.join(f.from, 'external'));
  await assert.rejects(inventory(f.from), /Symlink/);
});

test('catalogue path traversal cannot authorize exclusion outside audio source folder', async t => {
  const f = await fixture(t); f.catalogue[0].original = '../outside.m4a';
  await f.build('audio/suno/catalogue.json', JSON.stringify(f.catalogue));
  await assert.rejects(packageMobile({ from: f.from, to: f.to, sourceRoot: f.root }), /original Suno no válida/);
});

test('audio parser fails closed when another load call changes the runtime contract', () => {
  assert.ok(contract.effects.includes('audio/magnific-v2/edge-scrape.wav'));
  assert.ok(!contract.effects.includes('audio/magnific-v2/edge-scrape.mp3'));
  assert.throws(() => runtimeAudio(audio + "\nthis.load('new-sample');", music), /Contrato EngineAudio cambiado/);
});

test('URL verification resolves HTML root links, CSS files and static chunks, rejecting traversal', () => {
  assert.equal(localReference('./', 'index.html'), 'index.html');
  assert.deepEqual(staticReferences('a{background:url(../sprites/a.png)}', 'assets/main.css'), ['sprites/a.png']);
  assert.deepEqual(staticReferences('import "./chunk.js"; new URL("/assets/worker.js", import.meta.url)', 'assets/main.js'), ['assets/chunk.js', 'assets/worker.js']);
  assert.throws(() => localReference('../../outside.mp3', 'index.html'), /escapa/);
  assert.deepEqual(importReferences("if(action==='export'){this.export();} if(action==='import'){this.import(file);} import './actual.js';"), ['./actual.js']);
  assert.deepEqual(importReferences("export function render(){return `latest from ${get('reward')}`;}"), []);
  for (const statement of [
    "import './module.js';", "import Thing from './module.js';",
    "import{thing as alias}from'./module.js';", "import*as things from'./module.js';",
    "export{thing as alias}from'./module.js';", "export*from'./module.js';",
    "await import('./module.js');", 'await import(`./module.js`);',
  ]) assert.deepEqual(importReferences(statement), ['./module.js'], statement);
});

async function withModelExports(f) {
  await f.source('index.html', '<script type="module" src="/src/main.js"></script>');
  await f.source('vehicle-review.html', '<script type="module" src="/src/review.js"></script>');
  await f.source('src/review.js', 'export const review = true;');
  for (const directory of ['starters', 'corvette-c7', 'corvette-study']) {
    await f.build(`models/${directory}/model.gltf`, JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'geometry.bin' }] }));
    await f.build(`models/${directory}/geometry.bin`, `authored export ${directory}`);
    await f.build(`models/${directory}/manifest.json`, JSON.stringify({ file: 'model.gltf' }));
  }
}

test('known authoring exports without consumers are omitted while downloadable collection models stay identical', async t => {
  const f = await fixture(t); await withModelExports(f);
  await f.build('models/collection/visible.gltf', JSON.stringify({ asset: { version: '2.0' } }));
  const before = await inventory(f.from), report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.modelExports.status, 'checked'); assert.equal(report.modelExports.groups.length, 3);
  assert.ok(report.modelExports.sourceEntries.includes('src/review.js'));
  assert.ok(report.modelExports.groups.every(group => group.decision === 'omitted-no-runtime-consumer'));
  for (const directory of ['starters', 'corvette-c7', 'corvette-study']) await assert.rejects(fs.stat(path.join(f.to, `models/${directory}`)), { code: 'ENOENT' });
  assert.deepEqual(await fs.readFile(path.join(f.to, 'models/collection/visible.gltf')), await fs.readFile(path.join(f.from, 'models/collection/visible.gltf')));
  assert.deepEqual(await inventory(f.from), before); assert.equal(report.audit.status, 'passed');
});

test('a model reference in a retained review source protects exports even when main does not import that review', async t => {
  const f = await fixture(t); await withModelExports(f);
  await f.source('src/review.js', "export const download = 'models/starters/model.gltf';");
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.modelExports.groups.find(group => group.prefix === 'models/starters/').decision, 'retained-source-reference');
  assert.ok((await fs.stat(path.join(f.to, 'models/starters/model.gltf'))).size);
});

test('a known model loader in the source graph protects its assets even when it constructs paths dynamically', async t => {
  const f = await fixture(t); await withModelExports(f);
  await f.source('src/review.js', "import './corvette-model.js';");
  await f.source('src/corvette-model.js', 'export const dynamicLoader = true;');
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.modelExports.groups.find(group => group.prefix === 'models/corvette-c7/').decision, 'retained-source-reference');
  assert.ok((await fs.stat(path.join(f.to, 'models/corvette-c7/model.gltf'))).size);
});

test('incoming glTF and reachable compiled references override model export pruning', async t => {
  const f = await fixture(t); await withModelExports(f);
  await f.build('models/starters/.DS_Store', 'metadata must stay excluded even if a model group is restored');
  await f.build('models/keep.gltf', JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'starters/geometry.bin' }] }));
  await f.build('assets/review.js', 'export const asset = "/models/corvette-study/model.gltf";');
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  for (const prefix of ['models/starters/', 'models/corvette-study/']) {
    assert.equal(report.modelExports.groups.find(group => group.prefix === prefix).decision, 'retained-incoming-reference');
    assert.ok((await fs.stat(path.join(f.to, prefix, 'geometry.bin'))).size);
  }
  await assert.rejects(fs.stat(path.join(f.to, 'models/starters/.DS_Store')), { code: 'ENOENT' });
  assert.equal(report.audit.status, 'passed');
});

test('a missing retained page source keeps all authoring exports instead of guessing reachability', async t => {
  const f = await fixture(t); await withModelExports(f); await fs.unlink(path.join(f.root, 'vehicle-review.html'));
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.modelExports.status, 'retained-unrecognized-source');
  for (const directory of ['starters', 'corvette-c7', 'corvette-study']) assert.ok((await fs.stat(path.join(f.to, `models/${directory}/model.gltf`))).size);
});

test('an inline or external script entry keeps exports until its resource contract is reviewed', async t => {
  const f = await fixture(t); await withModelExports(f);
  await f.source('vehicle-review.html', '<script>import("/src/" + location.hash.slice(1))</script>');
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.modelExports.status, 'retained-unrecognized-source');
  assert.ok((await fs.stat(path.join(f.to, 'models/starters/model.gltf'))).size);
});

// Exercise the actual reviewed loader/gates byte for byte. Their other imports
// are inert fixture modules: packaging resolves sources but never executes them.
async function withOptimizedModels(f) {
  const reviewed = ['src/vehicle-assets.js', 'src/vehicles.js', 'src/vehicle-customization.js', 'src/vehicle-collection-ui.js'];
  const sources = new Map(await Promise.all(reviewed.map(async name => [name, await fs.readFile(path.join(repo, name), 'utf8')])));
  for (const [name, text] of sources) {
    await f.source(name, text);
    for (const ref of importReferences(text).filter(ref => ref.startsWith('.'))) {
      const dependency = path.posix.normalize(path.posix.join(path.posix.dirname(name), ref));
      if (!sources.has(dependency)) await f.source(dependency, 'export {};');
    }
  }
  // This fixture covers retained review consumers. The player card no longer links the viewer.
  await f.source('src/main.js', "import './vehicles.js'; import './vehicle-collection-ui.js'; export const viewer='vehicle-review.html';");
  await f.source('index.html', '<script type="module" src="/src/main.js"></script>');
  await f.source('vehicle-review.html', '<script type="module" src="/src/review.js"></script>');
  await f.source('src/review.js', "import './vehicles.js'; export const inputId = 'editor-import-file';");
  await f.build('models/optimized/testcar/model.gltf', JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'geometry.bin' }] }));
  await f.build('models/optimized/testcar/geometry.bin', 'inactive optimized geometry');
}

test('empty reviewed production registry omits only optimized models and preserves every retained byte', async t => {
  const f = await fixture(t); await withOptimizedModels(f);
  const before = await inventory(f.from), report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.optimizedModels.decision, 'omitted-empty-reviewed-registry');
  assert.equal(report.optimizedModels.files, 2);
  assert.equal(report.optimizedModels.reviewed.length, 4);
  await assert.rejects(fs.stat(path.join(f.to, 'models/optimized')), { code: 'ENOENT' });
  for (const { path: name } of report.files) assert.deepEqual(await fs.readFile(path.join(f.to, name)), await fs.readFile(path.join(f.from, name)));
  assert.deepEqual(await inventory(f.from), before);
  assert.equal(report.audit.status, 'passed');
});

test('activating a production registry entry retains the entire optimized tree', async t => {
  const f = await fixture(t); await withOptimizedModels(f);
  const file = path.join(f.root, 'src/vehicle-assets.js');
  await fs.writeFile(file, (await fs.readFile(file, 'utf8')).replace('Object.freeze({})', "Object.freeze({coda:'testcar'})"));
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.optimizedModels.decision, 'retained-registry-not-proven-empty');
  assert.deepEqual(await fs.readFile(path.join(f.to, 'models/optimized/testcar/geometry.bin')), await fs.readFile(path.join(f.from, 'models/optimized/testcar/geometry.bin')));
});

test('an edited audited gate keeps optimized assets until its hash contract is reviewed', async t => {
  const f = await fixture(t); await withOptimizedModels(f);
  await fs.appendFile(path.join(f.root, 'src/vehicles.js'), '\n// reviewed behavior may have changed\n');
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.optimizedModels.decision, 'retained-contract-changed');
  assert.ok((await fs.stat(path.join(f.to, 'models/optimized/testcar/model.gltf'))).size);
});

test('a new loader consumer in a retained review protects optimized models even with an aliased import', async t => {
  for (const consumer of [
    "import {preloadVehicleAsset as load} from './vehicle-assets.js'; load('testcar');",
    "export*from'./vehicle-assets.js';",
    "const module = await import('./vehicle-assets.js');",
  ]) {
    const f = await fixture(t); await withOptimizedModels(f);
    await f.source('src/review.js', consumer);
    const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
    assert.equal(report.optimizedModels.decision, 'retained-unreviewed-consumer');
    assert.match(report.optimizedModels.reason, /src\/review.js/);
    assert.ok((await fs.stat(path.join(f.to, 'models/optimized/testcar/geometry.bin'))).size);
  }
});

test('incoming compiled, glTF and manifest references each restore optimized assets', async t => {
  for (const kind of ['compiled', 'gltf', 'manifest']) {
    const f = await fixture(t); await withOptimizedModels(f);
    await f.build('models/optimized/.DS_Store', 'metadata stays excluded');
    if (kind === 'compiled') await f.build('assets/review.js', 'export const model = "/models/optimized/testcar/model.gltf";');
    if (kind === 'gltf') await f.build('models/keep.gltf', JSON.stringify({ asset: { version: '2.0' }, buffers: [{ uri: 'optimized/testcar/geometry.bin' }] }));
    if (kind === 'manifest') await f.build('assets/manifest.json', JSON.stringify({ file: '/models/optimized/testcar/model.gltf' }));
    const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
    assert.equal(report.optimizedModels.decision, 'retained-incoming-reference', kind);
    assert.ok((await fs.stat(path.join(f.to, 'models/optimized/testcar/model.gltf'))).size, kind);
    await assert.rejects(fs.stat(path.join(f.to, 'models/optimized/.DS_Store')), { code: 'ENOENT' });
    assert.equal(report.audit.status, 'passed');
  }
});

test('unknown dynamic modules and missing retained page sources conservatively keep optimized assets', async t => {
  for (const kind of ['dynamic', 'comment-import', 'comment-export', 'extensionless', 'missing-page']) {
    const f = await fixture(t); await withOptimizedModels(f);
    if (kind === 'dynamic') await f.source('src/review.js', "const name = 'anything'; import('./' + name + '.js');");
    else if (kind === 'comment-import') await f.source('src/review.js', "import /* unrecognised syntax must keep assets */ './extra.js';");
    else if (kind === 'comment-export') await f.source('src/review.js', "export {thing} /* unrecognised syntax */ from './extra.js';");
    else if (kind === 'extensionless') await f.source('src/review.js', "import './extra';");
    else await fs.unlink(path.join(f.root, 'vehicle-review.html'));
    const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
    assert.equal(report.optimizedModels.decision, 'retained-unrecognized-source', kind);
    assert.ok((await fs.stat(path.join(f.to, 'models/optimized/testcar/model.gltf'))).size);
  }
});

let environmentPaths;
async function withAuditedEnvironment(f) {
  // Use the actual pinned source/config contract without importing game code.
  for (const name of Object.keys(MOBILE_RUNTIME_PINNED_FILES)) await f.source(name, await fs.readFile(path.join(repo, name)));
  environmentPaths ??= [...(await inventory(path.join(repo, 'public/assets/environment'))).keys()]
    .filter(name => path.basename(name) !== '.DS_Store' && !name.split('/').includes('__MACOSX'))
    .map(name => `assets/environment/${name}`).sort();
  for (const name of environmentPaths) {
    // The test needs real inventory paths, not 126 MB of unrelated pixels and
    // geometry. JSON dependencies are isolated; copy equality is still checked.
    const value = name.endsWith('.gltf') ? JSON.stringify({ asset: { version: '2.0' } }) :
      name.endsWith('.json') ? '{}' : `retained bytes for ${name}`;
    await f.build(name, value);
  }
}

test('matching runtime and exact environment inventory omit 209 assets while keeping all live maps and license identical', async t => {
  const f = await fixture(t); await withAuditedEnvironment(f);
  const before = await inventory(f.from), report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.environmentAssets.decision, 'omitted-reviewed-runtime-contract');
  assert.equal(report.environmentAssets.runtimeContract.match, true);
  assert.equal(report.environmentAssets.files, 209);
  const kept = ['assets/environment/LICENSE.txt', ...['asphalt_track', 'brushed_concrete', 'gravel_road'].flatMap(material =>
    ['arm', 'color', 'normal'].map(map => `assets/environment/materials/${material}/${map}.webp`))].sort();
  assert.deepEqual([...report.environmentAssets.kept].sort(), kept);
  for (const name of kept) assert.deepEqual(await fs.readFile(path.join(f.to, name)), await fs.readFile(path.join(f.from, name)));
  assert.deepEqual(await inventory(f.from), before);
  assert.equal(report.audit.status, 'passed');
});

test('source contract drift keeps the complete environment group', async t => {
  const f = await fixture(t); await withAuditedEnvironment(f);
  await fs.appendFile(path.join(f.root, 'src/main.js'), '\n// new runtime requires a review\n');
  const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
  assert.equal(report.environmentAssets.decision, 'retained-runtime-contract-changed');
  assert.equal(report.environmentAssets.runtimeContract.match, false);
  for (const name of environmentPaths) assert.ok((await fs.stat(path.join(f.to, name))).size);
});

test('an added or missing environment path keeps all available environment resources', async t => {
  for (const kind of ['added', 'missing']) {
    const f = await fixture(t); await withAuditedEnvironment(f);
    if (kind === 'added') await f.build('assets/environment/models/new-model/new.bin', 'never exclude an unreviewed asset');
    else await fs.unlink(path.join(f.from, 'assets/environment/previews/fern_02.webp'));
    const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
    assert.equal(report.environmentAssets.decision, 'retained-inventory-changed', kind);
    for (const [name] of await inventory(f.from)) if (name.startsWith('assets/environment/'))
      assert.deepEqual(await fs.readFile(path.join(f.to, name)), await fs.readFile(path.join(f.from, name)));
  }
});

test('incoming environment manifest, glTF and compiled references restore the entire 209-asset group', async t => {
  for (const kind of ['catalogue', 'gltf', 'compiled']) {
    const f = await fixture(t); await withAuditedEnvironment(f);
    if (kind === 'catalogue') {
      await f.build('index.html', '<script type="module" src="/assets/game.js"></script><a href="./vehicle-review.html">Review</a>');
      await f.build('assets/review.js', 'export const catalogue = "/assets/environment/manifest.json";');
    }
    if (kind === 'gltf') await f.build('models/keep.gltf', JSON.stringify({ asset: { version: '2.0' }, images: [{ uri: '../assets/environment/previews/fern_02.webp' }] }));
    if (kind === 'compiled') await f.build('assets/game.js', 'export const model = "/assets/environment/models/fern_02/lod0.gltf";');
    const report = await packageMobile({ from: f.from, to: f.to, sourceRoot: f.root });
    assert.equal(report.environmentAssets.decision, 'retained-incoming-reference', kind);
    assert.ok(report.environmentAssets.incoming.length);
    for (const name of environmentPaths) assert.ok((await fs.stat(path.join(f.to, name))).size);
    assert.equal(report.audit.status, 'passed');
  }
});
