import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { checkMobileRuntimeContract, MOBILE_RUNTIME_ENTRIES, MOBILE_RUNTIME_PINNED_FILES } from '../scripts/mobile-runtime-contract.mjs';
import { buildMobileVite, mobileViteConfig, validateMobileViteEntries } from '../scripts/build-mobile-vite.mjs';
import { promoteMobileOutput } from '../scripts/build-mobile-web.mjs';

const repo = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'rr-mobile-contract-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await Promise.all(Object.keys(MOBILE_RUNTIME_PINNED_FILES).map(async file => {
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.copyFile(path.join(repo, file), path.join(root, file));
  }));
  return root;
}
function emitted(root) {
  return { output: [
    ...MOBILE_RUNTIME_ENTRIES.map((entry, index) => ({ type: 'chunk', fileName: 'assets/entry-' + index + '.js', isEntry: true, facadeModuleId: path.join(root, entry) })),
    ...MOBILE_RUNTIME_ENTRIES.map(fileName => ({ type: 'asset', fileName })),
    { type: 'chunk', fileName: 'assets/editor.js', isEntry: false, isDynamicEntry: true },
  ] };
}

test('reviewed runtime and build configuration match the static pins', async () => {
  const checked = await checkMobileRuntimeContract(repo);
  assert.equal(checked.matched, true, JSON.stringify(checked.mismatches));
  assert.equal(checked.checkedFiles, 492);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/scenery-packets.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/enduro.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/aichi.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/kaffa.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/roadside-kit.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/special-kits.js']);
  for(const file of ['dplus.js','dplus-catalog.js','dplus-settings.js'])assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/'+file],file);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/garage-repair.js']);
  for(const file of ['src/pilot-license.js','src/pilot-license.css']) assert.ok(MOBILE_RUNTIME_PINNED_FILES[file]);
  for (const file of ['src/free-practice.js', 'src/career-menu.css']) assert.ok(MOBILE_RUNTIME_PINNED_FILES[file], file);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/eventos/vuelta-oasis.json']);
  for(const name of ['ghost-challenge.js','ghost-grid.js'])assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/'+name],name);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/silver-art.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/garage-cutaway.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/driving-map.js']);
  for(const file of ['phantom.svg','showroom-marques.js'])
    assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/'+file],file);
  for(const name of ['grid-banners.css','grid-banners.js','race-grid.js','rival-identity.js'])
    assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/'+name],name);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/laboratorio.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/paddock.js']);
  for(const name of ['first-week.js','week-route-ui.js','week-route.css'])assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/'+name],name);
  for(const file of ['mallorca-route','mallorca-stage','mallorca-scene','mallorca-audio','mallorca-bays',
    'mallorca-wind','mallorca-paving','mallorca-coast','mallorca-palma','mallorca-tramuntana','mallorca-formentor',
    'palma-art','tramuntana-art','formentor-art','formentor-colomer','formentor-nau'])
    assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/'+file+'.js'],file);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/collection-expansion.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/america.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/berlinas.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/calle.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/clasicos.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/compactos.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/cupes.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/electricos.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/europa.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/frentes-p10.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/hibridos.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/japon.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/oriente.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/records-body.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/records.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/suv.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/tramo.js']);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['studio/p2/turismo.js']);
  for(const file of ['src/garage-icons.js','src/garage-price-ui.js'])assert.ok(MOBILE_RUNTIME_PINNED_FILES[file],file);
  for(const file of ['stage','scene','rocks','water','volcano'])
    assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/iceland-'+file+'.js'],file);
  for(const file of ['arcade-fx.js','race-calls.js','announcer-lines.js','race-announcer.mp3','chip-audio.js','reward-shower.js','coach-glove.svg'])
    assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/'+file],file);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/race-results.js']);
  for(const file of ['src/rally-welcome.js','src/rally-welcome-ui.js','src/rally-welcome.css'])assert.ok(MOBILE_RUNTIME_PINNED_FILES[file],file);
  assert.ok(MOBILE_RUNTIME_PINNED_FILES['src/rally-standings.js']);
  for(const f of ['src/gameplay-motion.js','src/rally-water-shader.js','src/brasil-bairro.js','src/brasil-mata.js','src/brasil-scene.js','src/brasil-stage.js','src/brasil-water.js','src/forest-water.js','src/fuji-grove.js','src/fuji-lake.js','src/fuji-scene.js','src/fuji-stage.js','src/fuji-town.js','src/rival-shadow.js','src/sweden-ground.js','src/sweden-grove.js','src/sweden-landmarks.js','src/sweden-stage.js','src/swedish-forest.js','src/league-art.js','src/helicopter-camera.js','studio/tramos/direccion.js','src/render-profiler.js','src/render-probe-gpu.js','src/perf-panel.js','src/perf-panel.css','src/rival-detail.js','src/drive-light.js','src/rally-qualifying.js','src/league-art.js','src/winter-pass.js','src/sol-scenery.js','src/ski-party.js','src/snowpack.js'])assert.ok(MOBILE_RUNTIME_PINNED_FILES[f]);
  for (const file of ['src/car-wash.js', 'src/wash-audio.js', 'src/wash-effects.js', 'studio/p2/floor-dirt.js']) assert.ok(MOBILE_RUNTIME_PINNED_FILES[file]);
  for (const name of ["car-reveal.js", "drift-reveal.js", "fireworks.wav", "new-car-unlocked.wav", "garage-foil.js", "pack-3d.js", "pack-effects.js", "pack-model.js", "pack-opening.js", "pack-sound.js", "reveal-audio.js", "reveal-engine.js", "upgrade-complete.wav", "upgrade-show.js", "car-progression.js", "garage-card-art.js", "garage-shop.js", "garage-shop.css", "workshop-store.js", "crest-3d.js", "driver-identity.css", "driver-rank.js", "team-liveries.js", "driver-showcase.js", "driver-showcase.css", "team-debut.js", "podium-3d.js", "player-banner.js", "team-art.js", "flag-countries.js", "duel-flags.js", "victory-cup.js"]) assert.ok(MOBILE_RUNTIME_PINNED_FILES[`src/${name}`], name);
  assert.deepEqual(checked.publicHtml.actual, checked.publicHtml.expected);
  for(const f of ['studio/identity/PRL-Cierre.m4a','studio/identity/PRL-Cierre.mp4','studio/identity/PRL-Nieve.svg','studio/identity/PRL-Tinta.svg','studio/p2/film-outro.js','studio/p2/silvia.js','studio/p2/stingray.js','src/game-catalog.js','src/workshop-vehicle.js','src/team-service.js','studio/p2/cars.js','studio/p2/cockpit.js','studio/p2/pilot-study.js','studio/p2/pilot-fit.js','studio/p2/fitment.js','studio/p2/wheel-motion.js','studio/p2/hangar.js','studio/p2/foothills.js','studio/p2/bay-optics.js','src/workshop-shine.js','studio/p2/anime.js','studio/p2/edges.js','studio/p2/cinema.js','studio/p2/cinema.css','src/impact-marks.js','src/rally-car-damage.js','src/rally-anchors.js','src/rally-interaction.js','src/rally-boulders.js','studio/p2/gearbox.js','studio/p2/film-stage.js','studio/p2/film-card.js','studio/p2/film-export.js','studio/p2/film-lap.js','studio/p2/chassis.js','studio/p2/film-audio.js','src/rally-water.js','studio/p2/optics.js','src/rally-roll.js'])assert.ok(MOBILE_RUNTIME_PINNED_FILES[f]);
  for (const file of ['src/road-audio.js','src/road-cuts.js','src/tyre-contact.js','src/vehicle-footprint.js','src/crash-audio.js','src/crash-cuts.js','src/road-relief.js','src/powertrain.js','src/engine-voice.js','src/game-entry.js','src/season.js','src/paddock-ui.js','src/paddock.css','src/feather-flags.js','src/league-art.js','src/meta-leagues.css','src/team-character.js', 'src/team-service.js', 'src/team-portraits.js', 'src/pit-lane.js', 'src/vehicle-shadow.js', 'src/biome-art.js', 'src/biome-foliage.js', 'src/biome-landmarks.js', 'src/copper-canyon.js', 'src/rally-stage.js', 'src/rally-drive.js', 'src/rally-landscape.js', 'src/rally-road.js', 'src/venue-landmarks.js', 'src/automatic-closure.js', 'src/closure-worker.js', 'src/desktop-workbench.js', 'src/insertion-preview.js', 'src/editor-desktop.js', 'src/editor-desktop.css', 'src/editor-autotest.css', 'src/editor-autotest.js', 'src/autotest-worker.js', 'src/circuit-autotest.js', 'src/autotest-models.js', 'src/autotest-view.js','src/club-calendar.js','src/club-motion.css','src/club-motion.js','src/driver-home.css','src/driver-home.js','src/driver-journey.js','src/club-canvas-garage.js','src/club-hub.css','src/club-setup.css','src/club-workshop.css','src/time-attack-canvas.js','src/bronze-guide.js','src/bronze-lines.js','src/time-attack-driving.js','src/time-attack-driving.css','src/time-attack-paint.js','src/time-attack-venue.js','src/time-attack-debrief.css','src/time-attack-journey.js','src/time-attack-journey-ui.js','src/time-attack-journey.css','src/preferences-licenses.css','src/time-attack-competition-config.js','src/time-attack-competition-storage.js','src/time-attack-competition-ui.js','src/time-attack-competition.css','src/time-attack-competition.js','src/time-attack-service-client.js','src/haptic-feedback.js', 'src/native-haptics.js', 'src/main.js', 'src/vehicle-assets.js', 'src/vehicles.js', 'src/vehicle-customization.js', 'src/vehicle-collection-ui.js', 'vite.config.js', 'package.json', 'package-lock.json', 'mobile/capacitor.config.json']) assert.ok(MOBILE_RUNTIME_PINNED_FILES[file]);
});

test('changed runtime source and missing loader fail closed without refreshing pins', async t => {
  const root = await fixture(t);
  await fs.appendFile(path.join(root, 'src/main.js'), '\n// changed consumer\n');
  await fs.unlink(path.join(root, 'src/environment-assets.js'));
  const checked = await checkMobileRuntimeContract(root);
  assert.equal(checked.matched, false);
  assert.equal(checked.reason, 'pinned-file-mismatch');
  assert.deepEqual(checked.mismatches.map(item => [item.path, item.status]), [['src/environment-assets.js', 'missing'], ['src/main.js', 'changed']]);
  assert.notEqual(checked.mismatches[1].actual, MOBILE_RUNTIME_PINNED_FILES['src/main.js']);
});

test('a new configured entry, dependency lock or Capacitor destination invalidates the profile', async t => {
  const root = await fixture(t);
  for (const file of ['vite.config.js', 'package-lock.json', 'mobile/capacitor.config.json']) {
    const original = await fs.readFile(path.join(root, file));
    await fs.appendFile(path.join(root, file), '\n ');
    const checked = await checkMobileRuntimeContract(root);
    assert.equal(checked.matched, false);
    assert.deepEqual(checked.mismatches.map(item => item.path), [file]);
    await fs.writeFile(path.join(root, file), original);
  }
});

test('new public HTML is rejected even when every pinned source still matches', async t => {
  const root = await fixture(t);
  await fs.mkdir(path.join(root, 'public/new-tool'));
  await fs.writeFile(path.join(root, 'public/new-tool/index.HTML'), '<script src="/new-loader.js"></script>');
  const checked = await checkMobileRuntimeContract(root);
  assert.equal(checked.matched, false);
  assert.equal(checked.reason, 'public-html-inventory-changed');
  assert.deepEqual(checked.mismatches, []);
  assert.ok(checked.publicHtml.actual.includes('public/new-tool/index.HTML'));
});

test('modified or missing public HTML and public symlinks cannot authorize the profile', async t => {
  const root = await fixture(t), page = path.join(root, 'public/iridiscencia.html');
  await fs.appendFile(page, '<script src="new-loader.js"></script>');
  assert.equal((await checkMobileRuntimeContract(root)).reason, 'pinned-file-mismatch');
  await fs.unlink(page);
  assert.equal((await checkMobileRuntimeContract(root)).reason, 'public-html-inventory-changed');
  await fs.symlink(path.join(root, 'index.html'), page);
  assert.equal((await checkMobileRuntimeContract(root)).reason, 'public-html-unreadable');
});

test('an unreadable root returns a mismatch rather than throwing', async t => {
  const root = await fixture(t);
  const checked = await checkMobileRuntimeContract(path.join(root, 'missing'));
  assert.equal(checked.matched, false);
  assert.equal(checked.reason, 'root-unreadable');
});

test('profile replaces both input aliases without concatenation and preserves plugins/options', () => {
  const plugin = { name: 'retained-plugin', generateBundle() {} }, originalInput = ['index.html', 'asset-library.html'];
  const base = { plugins: [plugin], define: { CUSTOM: 'true' }, build: { target: 'es2022', rollupOptions: { input: originalInput, output: { assetFileNames: 'retained/[name]' } }, rolldownOptions: { input: ['another.html'], external: ['external-library'] } } };
  const config = mobileViteConfig(base, { root: '/reviewed', output: '/new-output', matched: true });
  assert.deepEqual(config.build.rollupOptions.input, ['/reviewed/index.html', '/reviewed/vehicle-review.html']);
  assert.deepEqual(config.build.rolldownOptions.input, config.build.rollupOptions.input);
  assert.equal(config.plugins, base.plugins);
  assert.equal(config.plugins[0], plugin);
  assert.equal(config.define, base.define);
  assert.equal(config.build.target, 'es2022');
  assert.deepEqual(config.build.rollupOptions.output, base.build.rollupOptions.output);
  assert.deepEqual(config.build.rolldownOptions.external, ['external-library']);
  assert.equal(config.configFile, false);
  assert.equal(config.base, '/');
  assert.deepEqual(base.build.rollupOptions.input, originalInput);
  const fallback = mobileViteConfig(base, { root: '/reviewed', output: '/new-output', matched: false });
  assert.equal(fallback.build.rollupOptions, base.build.rollupOptions);
  assert.equal(fallback.build.rolldownOptions, base.build.rolldownOptions);
});

test('entry validation allows dynamic chunks and rejects extra/missing/duplicate HTML or facades', () => {
  assert.deepEqual(validateMobileViteEntries(emitted('/reviewed'), '/reviewed').html, [...MOBILE_RUNTIME_ENTRIES]);
  for (const mutate of [
    data => data.output.push({ type: 'chunk', isEntry: true, facadeModuleId: '/reviewed/asset-library.html' }),
    data => data.output.push({ type: 'asset', fileName: 'asset-library.html' }),
    data => data.output.push({ type: 'asset', fileName: 'index.html' }),
    data => data.output.splice(2, 1),
    data => { data.output[0].facadeModuleId = '/unreviewed/index.html'; },
  ]) {
    const data = emitted('/reviewed'); mutate(data);
    assert.throws(() => validateMobileViteEntries(data, '/reviewed'), /entradas o HTML/);
  }
  assert.throws(() => validateMobileViteEntries(undefined, '/reviewed'), /entradas o HTML/);
});

test('worker loads config once and applies the reviewed profile without importing native Vite in tests', async t => {
  const root = await fixture(t), output = path.join(root, 'new-build'), plugin = { name: 'real-config-plugin' };
  let loads = 0, builds = 0;
  t.mock.method(console, 'error', () => {});
  const report = await buildMobileVite({ root, output, vite: {
    async loadConfigFromFile(env, file, directory) { loads++; assert.deepEqual(env, { command: 'build', mode: 'production' }); assert.equal(file, undefined); assert.equal(directory, root); return { config: { plugins: [plugin], build: { rollupOptions: { input: ['index.html', 'asset-library.html'] } } } }; },
    async build(config) { builds++; assert.equal(config.plugins[0], plugin); assert.deepEqual(config.build.rollupOptions.input, MOBILE_RUNTIME_ENTRIES.map(entry => path.join(root, entry))); return emitted(root); },
  } });
  assert.equal(loads, 1); assert.equal(builds, 1);
  assert.equal(report.profile, 'reviewed-two-entry');
  await assert.rejects(fs.stat(output), { code: 'ENOENT' }); // The worker itself writes no marker/output.
});

test('worker keeps the original full input list when the contract changes', async t => {
  const root = await fixture(t), originalInput = ['index.html', 'vehicle-review.html', 'asset-library.html'];
  await fs.appendFile(path.join(root, 'src/track-workbench.js'), '\n// new environment access\n');
  t.mock.method(console, 'error', () => {});
  const report = await buildMobileVite({ root, output: path.join(root, 'new-build'), vite: {
    async loadConfigFromFile() { return { config: { build: { rollupOptions: { input: originalInput } } } }; },
    async build(config) { assert.equal(config.build.rollupOptions.input, originalInput); return { output: [] }; },
  } });
  assert.equal(report.profile, 'full');
  assert.equal(report.contract.matched, false);
  assert.equal(report.emitted, null);
});

test('worker refuses changed sources during a reduced build and unexpected emitted entries', async t => {
  const root = await fixture(t);
  t.mock.method(console, 'error', () => {});
  const loadConfigFromFile = async () => ({ config: {} });
  await assert.rejects(buildMobileVite({ root, output: path.join(root, 'extra-entry'), vite: {
    loadConfigFromFile, async build() { const data = emitted(root); data.output.push({ type: 'asset', fileName: 'new.html' }); return data; },
  } }), /entradas o HTML/);
  await assert.rejects(buildMobileVite({ root, output: path.join(root, 'source-drift'), vite: {
    loadConfigFromFile, async build() { await fs.appendFile(path.join(root, 'src/main.js'), '\n// changed while building\n'); return emitted(root); },
  } }), /cambiaron durante la build/);
});

test('worker never builds into an existing directory', async t => {
  const root = await fixture(t); let called = false;
  await assert.rejects(buildMobileVite({ root, output: root, vite: { async loadConfigFromFile() { called = true; } } }), /ya existe/);
  assert.equal(called, false);
});

test('worker CLI is invoked through a symlink and rejects missing output before loading Vite', async t => {
  const root = await fixture(t), entry = path.join(root, 'worker-link.mjs');
  await fs.symlink(path.join(repo, 'scripts/build-mobile-vite.mjs'), entry);
  await assert.rejects(promisify(execFile)(process.execPath, [entry, '--root', root], { timeout: 5000 }), error => {
    assert.equal(error.code, 1);
    assert.match(error.stderr, /directorio de salida nuevo/);
    assert.equal(error.stdout, '');
    return true;
  });
  await assert.rejects(promisify(execFile)(process.execPath, [entry, '--unknown-option'], { timeout: 5000 }), error => {
    assert.equal(error.code, 2);
    assert.match(error.stderr, /Unknown option/);
    assert.equal(error.stdout, '');
    return true;
  });
});

test('build receipt preserves the optional model and environment decisions', async t => {
  const root = await fixture(t), prepared = path.join(root, 'prepared');
  await fs.mkdir(prepared);
  const bytes = Buffer.from('test build'); await fs.writeFile(path.join(prepared, 'index.html'), bytes);
  const optimizedModels = { decision: 'omitted-empty-reviewed-registry' };
  const environmentAssets = { decision: 'omitted-reviewed-environment', runtimeContract: { matched: true, checkedFiles: 139 } };
  const receipt = await promoteMobileOutput({ root, prepared, report: {
    files: [{ path: 'index.html', bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }],
    optimizedModels, environmentAssets,
  } });
  const written = JSON.parse(await fs.readFile(receipt.receiptFile, 'utf8'));
  assert.equal(written.schema, 'prl.mobile-build.v1');
  assert.deepEqual(written.optimizedModels, optimizedModels);
  assert.deepEqual(written.environmentAssets, environmentAssets);
});
