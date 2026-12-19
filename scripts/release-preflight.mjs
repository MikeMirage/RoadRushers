#!/usr/bin/env node
/** Read-only release prerequisites. Does not build, hydrate cloud files, sign or publish. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

export const CRITICAL_FILES = [
  'package.json', 'package-lock.json', 'vite.config.js', 'index.html', 'LICENSE',
  'src/main.js', 'src/config.js', 'src/circuit.js', 'src/physics.js',
  'src/vehicles.js', 'src/ghost.js', 'src/results.js', 'src/timing.js',
];
export const DEPENDENCY_FILES = [
  'node_modules/vite/bin/vite.js', 'node_modules/three/build/three.module.js',
  'node_modules/@fontsource/dm-sans/400.css', 'node_modules/@fontsource/barlow-condensed/500.css',
];
// Explicit runtime contract, not a claim to resolve every computed asset URL.
export const REQUIRED_ASSETS = [
  'favicon.svg', 'sprites/smoke.png', 'models/vehicle-truck-yellow.glb',
  'assets/prl/garage.webp', 'assets/prl/helmet-thumb.webp',
  'assets/prl/club/coastal-paddock.webp', 'assets/prl/meta/category-p2.jpg', 'assets/prl/meta/home-suzuka.jpg',
  'assets/environment/manifest.json',
  ...['ui-navigate', 'v8-steady', 'tire-scrub-r4', 'gravel-roll'].map(id => `audio/magnific-v2/${id}.mp3`),
  ...['contact-hit-a', 'contact-hit-b', 'edge-scrape', 'ui-confirm-r3', 'ui-back-r3', 'race-countdown-tick', 'race-start'].map(id => `audio/magnific-v2/${id}.wav`),
  ...['precision-objects-a', 'coastal-velocity-a', 'coastal-velocity-b', 'afterlight-express-a', 'afterlight-express-b', 'timberline-run-a', 'timberline-run-b', 'golden-apex-a', 'one-more-lap-a'].map(id => `audio/suno/ready/suno-${id}.mp3`),
];

const scopes = new Set(['web', 'ios', 'android', 'all']);
const textProbe = 'const fs=require("node:fs"); const f=fs.openSync(process.argv[1],"r"); try { fs.readSync(f,Buffer.alloc(1),0,1,0); } finally { fs.closeSync(f); }';
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 220);

export function runCommand(command, args = [], timeout = 5000) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout, maxBuffer: 65536, windowsHide: true });
  return { ok: result.status === 0 && !result.error, status: result.status,
    detail: clean(result.stdout || result.stderr || result.error?.message), code: result.error?.code || null };
}

function fileFlags(filename, stat) {
  if (process.platform !== 'darwin' || stat.blocks !== 0 || stat.size === 0) return '';
  const flags = runCommand('/usr/bin/stat', ['-f', '%Sf', filename], 1500);
  return flags.ok ? flags.detail : 'unknown';
}

/** Reject symlink traversal, including symlink parent directories, outside the chosen tree. */
export function inspectFile(root, relative, { probe = false, flags = fileFlags } = {}) {
  const base = path.resolve(root), filename = path.resolve(base, relative);
  const local = path.relative(base, filename);
  if (!local || local === '..' || local.startsWith(`..${path.sep}`) || path.isAbsolute(local)) return { path: relative, status: 'outside-root', bytes: 0 };
  try {
    let cursor = base;
    for (const segment of local.split(path.sep)) {
      cursor = path.join(cursor, segment);
      if (fs.lstatSync(cursor).isSymbolicLink()) return { path: relative, status: 'symlink', bytes: 0 };
    }
    const stat = fs.lstatSync(filename);
    const result = { path: relative, status: 'ok', bytes: stat.size };
    if (!stat.isFile()) return { ...result, status: 'not-file' };
    if (!stat.size) return { ...result, status: 'empty' };
    const cloudFlags = flags(filename, stat);
    if (/dataless|offline/.test(cloudFlags)) return { ...result, status: 'dataless' };
    if (cloudFlags === 'unknown') return { ...result, status: 'availability-unknown' };
    if (probe) {
      const read = runCommand(process.execPath, ['-e', textProbe, filename], 1500);
      if (!read.ok) return { ...result, status: read.code === 'ETIMEDOUT' ? 'read-timeout' : 'unreadable' };
    }
    return result;
  } catch (error) {
    return { path: relative, status: error.code === 'ENOENT' ? 'missing' : 'unreadable', bytes: 0, code: error.code };
  }
}

/** Metadata only. No file contents, hidden directories, symlinks or production sources are followed. */
export function inventoryDirectory(root, directory, { flags = fileFlags } = {}) {
  const files = [], issues = [], base = path.resolve(root), start = path.resolve(base, directory);
  const rel = path.relative(base, start);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return { files, issues: [{ path: directory, status: 'outside-root' }], count: 0, logicalBytes: 0, groups: {} };
  function visit(dir) {
    let entries;
    try {
      if (fs.lstatSync(dir).isSymbolicLink()) { issues.push({ path: path.relative(base, dir), status: 'symlink' }); return; }
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (error) { issues.push({ path: path.relative(base, dir), status: error.code === 'ENOENT' ? 'missing' : 'unreadable' }); return; }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name.startsWith('.')) continue;
      const name = path.join(dir, entry.name), relative = path.relative(base, name).split(path.sep).join('/');
      if (entry.isSymbolicLink()) { issues.push({ path: relative, status: 'symlink' }); continue; }
      if (entry.isDirectory()) visit(name);
      else if (entry.isFile()) files.push(inspectFile(base, relative, { flags }));
    }
  }
  visit(start);
  const groups = {};
  for (const file of files) {
    const group = file.path.split('/').slice(0, 3).join('/');
    groups[group] ||= { files: 0, logicalBytes: 0, unavailable: 0 };
    groups[group].files++; groups[group].logicalBytes += file.bytes;
    if (file.status !== 'ok') groups[group].unavailable++;
  }
  return { files, issues, count: files.length, logicalBytes: files.reduce((sum, file) => sum + file.bytes, 0), groups };
}

export function exitCode(report, scope = 'all') {
  if (!scopes.has(scope)) return 2;
  return report.checks.some(check => check.status === 'fail' && (scope === 'all' || check.scope === 'web' || check.scope === scope)) ? 1 : 0;
}

export function javaMajor(version) {
  const value = /(?:version\s+"|(?:openjdk|java|javac)\s+)(\d+)(?:\.(\d+))?/i.exec(version);
  return value ? Number(value[1] === '1' ? value[2] : value[1]) : null;
}

export function createReport({ root = process.cwd(), nativeRoot = root, commands = runCommand, flags = fileFlags } = {}) {
  root = path.resolve(root); nativeRoot = path.resolve(nativeRoot);
  const checks = [], add = (id, scope, ok, detail) => checks.push({ id, scope, status: ok ? 'pass' : 'fail', detail });
  const critical = CRITICAL_FILES.map(file => inspectFile(root, file, { probe: true, flags }));
  const dependencies = DEPENDENCY_FILES.map(file => inspectFile(root, file, { probe: true, flags }));
  const assets = REQUIRED_ASSETS.map(file => inspectFile(root, `public/${file}`, { probe: true, flags }));
  for (const [kind, rows] of [['source', critical], ['dependency', dependencies], ['asset', assets]]) {
    for (const row of rows) add(`${kind}:${row.path}`, 'web', row.status === 'ok', row.status);
  }
  const sources = inventoryDirectory(root, 'src', { flags }), inventory = inventoryDirectory(root, 'public', { flags });
  for (const row of [...sources.files, ...sources.issues, ...inventory.files, ...inventory.issues]) {
    if (row.status !== 'ok' && !checks.some(check => check.id.endsWith(`:${row.path}`))) add(`availability:${row.path}`, 'web', false, row.status);
  }
  add('public:inventory', 'web', inventory.count > 0 && !inventory.issues.length, `${inventory.count} archivos; ${inventory.logicalBytes} bytes lógicos, no tamaño de descarga`);
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  add('tool:node', 'web', nodeMajor >= 22, `Node ${process.versions.node}; Capacitor 8 requiere >=22`);
  const xcode = commands('xcodebuild', ['-version']), sdk = commands('xcrun', ['--sdk', 'iphoneos', '--show-sdk-version']);
  const xcodeMajor = Number(/Xcode\s+(\d+)/.exec(xcode.detail)?.[1]);
  const sdkMajor = Number(/^(\d+)/.exec(sdk.detail)?.[1]);
  add('tool:xcode', 'ios', xcode.ok && xcodeMajor >= 26, xcode.detail || 'No encontrado');
  add('tool:ios-sdk', 'ios', sdk.ok && sdkMajor >= 26, sdk.detail || 'No encontrado');
  const studioJava = '/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/java';
  const configuredJava = process.env.JAVA_HOME && path.join(process.env.JAVA_HOME, 'bin/java');
  const javaCommand = configuredJava || (fs.existsSync(studioJava) ? studioJava : 'java');
  const java = commands(javaCommand, ['-version']);
  add('tool:java', 'android', java.ok && javaMajor(java.detail) === 21, `${java.detail || 'No encontrado'}; este contenedor requiere JDK 21`);
  const javacCommand = path.isAbsolute(javaCommand) ? path.join(path.dirname(javaCommand), 'javac') : 'javac';
  const javac = commands(javacCommand, ['-version']);
  add('tool:javac', 'android', javac.ok && javaMajor(javac.detail) === 21, javac.detail || 'Falta compilador JDK 21');
  const candidates = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, path.join(os.homedir(), 'Library/Android/sdk')].filter(Boolean);
  const androidSDK = candidates.find(folder => fs.existsSync(path.join(folder, 'platforms/android-36/android.jar')));
  add('tool:android-sdk-36', 'android', Boolean(androidSDK), androidSDK ? 'SDK Android API 36 encontrado' : 'API 36 ausente en rutas configuradas/habituales');
  const adbPath = androidSDK ? path.join(androidSDK, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb') : 'adb';
  const adb = commands(adbPath, ['version']);
  add('tool:adb', 'android', adb.ok, adb.detail || 'No encontrado');
  for (const platform of ['ios', 'android']) {
    const config = ['capacitor.config.ts', 'capacitor.config.js', 'capacitor.config.json'].map(file => inspectFile(nativeRoot, file, { flags })).find(file => file.status === 'ok');
    add(`native:${platform}:configuration`, platform, Boolean(config), config?.path || 'Configuración Capacitor ausente en native-root');
    const projectFile = platform === 'ios' ? 'ios/App/App.xcodeproj/project.pbxproj' : 'android/app/build.gradle';
    const project = inspectFile(nativeRoot, projectFile, { flags });
    add(`native:${platform}:project`, platform, project.status === 'ok', `${projectFile}: ${project.status}`);
    for (const pkg of ['core', 'cli', platform]) {
      const file = inspectFile(nativeRoot, `node_modules/@capacitor/${pkg}/package.json`, { flags });
      add(`native:${platform}:package:${pkg}`, platform, file.status === 'ok', file.status);
    }
  }
  const git = inspectFile(root, '.git/HEAD', { probe: true, flags });
  return {
    schemaVersion: 1, generatedAt: new Date().toISOString(), root, nativeRoot,
    purpose: 'Comprobación previa de archivos y herramientas; no es certificación de build, firma ni publicación.',
    status: checks.some(check => check.status === 'fail') ? 'blocked' : 'prerequisites-present', checks,
    publicInventory: inventory, sourceAvailability: sources.files.filter(file => file.status !== 'ok'),
    provenance: { gitHead: git.status, note: 'No se lee configuración Git ni claves.' },
    manualGates: [
      'Build web reproducible y auditoría de todas las URLs calculadas/manifiestos de recursos.',
      'Compilación nativa, prueba en móvil físico y matriz de rendimiento/ciclo de vida.',
      'Firma, cuenta de desarrollador, identidad legal y elegibilidad de distribución.',
      'Derechos de assets/audio, soporte, privacidad, rating y declaraciones de datos.',
      'Revisión de tienda y pruebas cerradas exigibles; no se infieren desde archivos locales.',
    ],
  };
}

export function parseArgs(args) {
  const options = { root: process.cwd(), nativeRoot: null, scope: 'all', json: false };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--json') options.json = true;
    else if (arg === '--help') options.help = true;
    else if (['--root', '--native-root', '--scope'].includes(arg)) {
      const value = args[++i];
      if (!value || value.startsWith('--')) throw new Error(`Falta valor para ${arg}`);
      options[arg === '--root' ? 'root' : arg === '--native-root' ? 'nativeRoot' : 'scope'] = value;
    } else throw new Error(`Opción desconocida: ${arg}`);
  }
  if (!scopes.has(options.scope)) throw new Error('scope debe ser web, ios, android o all');
  options.nativeRoot ||= options.root;
  return options;
}

function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) { console.log('node scripts/release-preflight.mjs [--root DIR] [--native-root DIR] [--scope web|ios|android|all] [--json]'); return; }
    const report = createReport(options), code = exitCode(report, options.scope);
    report.selectedScope = options.scope; report.selectedScopeStatus = code ? 'blocked' : 'prerequisites-present';
    if (options.json) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`RoadRushers preflight (${options.scope}): ${report.selectedScopeStatus}`);
      const failures = report.checks.filter(check => check.status === 'fail' && (options.scope === 'all' || check.scope === 'web' || check.scope === options.scope));
      for (const check of failures) console.log(`FAIL [${check.scope}] ${check.id}: ${check.detail}`);
      console.log(`Public: ${report.publicInventory.count} archivos, ${report.publicInventory.logicalBytes} bytes lógicos. Git HEAD: ${report.provenance.gitHead}.`);
      console.log(`${failures.length} bloqueos en el alcance elegido. ${report.purpose}`);
      console.log('Las cuentas, derechos, pruebas en dispositivo y aprobación de tiendas siguen siendo gates manuales.');
    }
    process.exitCode = code;
  } catch (error) {
    console.error(`Preflight no completado: ${error.message}`); process.exitCode = 2;
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
