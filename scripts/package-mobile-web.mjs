#!/usr/bin/env node
/** Package a completed root-base build into a NEW directory; never alter sources. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { checkMobileRuntimeContract } from './mobile-runtime-contract.mjs';

const REVIEW_PAGES = ['vehicle-review.html', 'asset-library.html', 'corvette-garage.html', 'audio-review.html', 'corvette-studio.html', 'advertising-library.html', 'iridiscencia.html', 'gp-world-tour/index.html'];
const MEDIA = /\.(?:glb|gltf|bin|png|webp|jpe?g|svg|mp3|m4a|wav|ogg|woff2?|json|zip)$/i;
const ignoredManifestKeys = new Set(['original', 'originalSha256', 'source', 'sourcePage', 'sourceManifest', 'sourceProvenance', 'licenseUrl', 'previewUrl']);
// Known authoring exports, not the downloadable collection or live environment
// LODs. An unknown source surface or any incoming reference protects the group.
const MODEL_EXPORT_CANDIDATES = [
  { prefix: 'models/vehicle-truck-yellow.glb', token: 'vehicle-truck-yellow.glb', owners: [] },
  { prefix: 'models/collection/', token: 'models/collection/', owners: [], legacySlots: true },
  { prefix: 'models/starters/', token: 'starters', owners: [] },
  { prefix: 'models/corvette-c7/', token: 'corvette-c7', owners: ['src/corvette-model.js'] },
  { prefix: 'models/corvette-study/', token: 'corvette-study', owners: ['src/corvette-studio.js'] },
];
const MODEL_EXPORT_REASON = 'exportacion-de-modelo-sin-consumidor-en-superficies-conservadas';
// Reviewed empty-registry contract, not dead-code inference. A change to any
// loader/gate below keeps the entire tree until an explicit code review updates
// these pins. New importers and unresolved module surfaces also keep it.
const OPTIMIZED_PREFIX = 'models/optimized/';
const OPTIMIZED_REASON = 'modelos-optimizados-con-registro-vacio-y-consumidores-auditados';
const OPTIMIZED_CONTRACT = {
  'src/vehicle-assets.js': '43a7a5275273504476797acc533bd31a421df5bd68f191660bb9f10476d5bc5a',
  'src/vehicles.js': 'a1c7d7e6ed0a606041f7417632d0f0aaff8439c70309a91d7665617ae373f60e',
  'src/vehicle-customization.js': '7542dcf9f153ce7aa2163eb95eaf6f4a6823d0f7cd17b935ec229ac0c2a468a0',
  'src/vehicle-collection-ui.js': '4e9d4cb783b245bc785ea639b4001c673f8e403ff2b5393a1b46f2de62aced2c',
};
const ENVIRONMENT_PREFIX = 'assets/environment/';
const ENVIRONMENT_REASON = 'entorno-sin-consumidor-bajo-contrato-movil-revisado';
// Exact sorted path inventory of the audited 219-file tree. A new or missing
// resource keeps the whole group; these are not wildcard deletion rules for
// future assets. Content is never transformed or rehashed into this contract.
const ENVIRONMENT_PATHS_SHA256 = 'e63452235a5bfeaeffde3e35b5a8d6663e21e05d0155dc1798bf37b5a845b53e';
const ENVIRONMENT_MATERIALS_KEPT = new Set(['asphalt_track', 'brushed_concrete', 'gravel_road']);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const slash = value => value.split(path.sep).join('/');
const within = (base, target) => { const rel = path.relative(base, target); return rel && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel); };

export async function inventory(root) {
  const files = new Map();
  async function visit(directory) {
    for (const item of await fs.readdir(directory, { withFileTypes: true })) {
      const full = path.join(directory, item.name);
      if (item.isSymbolicLink()) throw new Error(`Symlink no permitido en build: ${full}`);
      if (item.isDirectory()) await visit(full);
      else if (item.isFile()) files.set(slash(path.relative(root, full)), (await fs.stat(full)).size);
    }
  }
  await visit(root); return files;
}

// Match module declaration grammar, rather than scanning from any `export`
// through arbitrary function bodies until a word `from` and a quoted string.
const IMPORT_DECLARATION = /(?<![\w."'`])\bimport\s*(?:(?:[$\w]+\s*(?:,\s*)?)?(?:\*\s*as\s+[$\w]+|\{[^}]*\})?\s*from\s*)?["']([^"']+)["']/g;
const EXPORT_DECLARATION = /(?<![\w."'`])\bexport\s*(?:\*\s*(?:as\s+[$\w]+\s*)?|\{[^}]*\})\s*from\s*["']([^"']+)["']/g;

export function importReferences(source) {
  const refs = [];
  for (const pattern of [
    IMPORT_DECLARATION, EXPORT_DECLARATION,
    /(?<![\w."'`])\bimport\s*\(\s*["'`]([^"'`]+)["'`]\s*\)/g,
    /\bnew\s+URL\s*\(\s*["'`]([^"'`]+)["'`]\s*,/g,
  ]) for (const match of source.matchAll(pattern)) refs.push(match[1]);
  return refs;
}

export function localReference(raw, origin) {
  if (!raw || /^(?:[a-z][\w+.-]*:|\/\/|#)/i.test(raw) || /[{}<>\n]/.test(raw)) return null;
  let value;
  try { value = decodeURIComponent(raw.split(/[?#]/)[0]); } catch { throw new Error(`URL mal formada en ${origin}`); }
  if (!value) return null;
  const resolved = path.posix.normalize(value.startsWith('/') ? value.slice(1) : path.posix.join(path.posix.dirname(origin), value));
  if (resolved === '..' || resolved.startsWith('../') || path.posix.isAbsolute(resolved) || resolved.includes('\\')) throw new Error(`URL escapa del paquete: ${origin}: ${raw}`);
  return resolved === '.' || resolved === './' ? 'index.html' : value.endsWith('/') ? `${resolved.replace(/\/$/, '')}/index.html` : resolved;
}

async function sourceClosure(root, entries = ['src/main.js']) {
  const pending = [...entries], files = new Map();
  while (pending.length) {
    const relative = pending.pop(); if (files.has(relative)) continue;
    const filename = path.resolve(root, relative);
    if (!within(root, filename)) throw new Error(`Import fuera del proyecto: ${relative}`);
    const content = await fs.readFile(filename, 'utf8'); files.set(relative, content);
    if (!/\.[cm]?js$/.test(relative)) continue;
    for (const ref of importReferences(content)) {
      if (!ref.startsWith('.')) continue;
      const next = slash(path.normalize(path.join(path.dirname(relative), ref)));
      if (/\.(?:[cm]?js|json|css)$/.test(next)) pending.push(next);
    }
  }
  return files;
}

function stringList(value) {
  const literals = [];
  const remainder = value.replace(/(['"])([^'"\\]*)\1/g, (_, quote, text) => { literals.push(text); return ''; });
  if (!literals.length || /[^\s,]/.test(remainder)) throw new Error('Contrato de audio desconocido: lista no literal; no se recorta audio.');
  return literals;
}

/** Deliberately fails closed if the runtime changes to an unrecognised loader. */
export function runtimeAudio(audio, music) {
  const root = /const\s+ROOT\s*=\s*['"]([^'"]+)['"]/.exec(audio)?.[1];
  const ui = /UI_SAMPLES\s*=\s*\{([^}]+)\}/.exec(audio)?.[1];
  const signals = /const\s+SIGNALS\s*=\s*new\s+Set\(\[([^\]]+)\]\)/.exec(audio)?.[1];
  const preload = /for\(const name of \[([^\]]+)\]\)this\.load\(name\)/.exec(audio)?.[1];
  if (root !== './audio/magnific-v2/' || !ui || !signals || !preload || (audio.match(/\bthis\.load\s*\(/g) || []).length !== 1) throw new Error('Contrato EngineAudio cambiado: revisar carga antes de excluir muestras.');
  const uiValues = stringList(ui.replace(/\b[a-zA-Z]+\s*:/g, ''));
  const signalNames = new Set(stringList(signals));
  const names = [...uiValues, ...stringList(preload.replace('...Object.values(UI_SAMPLES),', ''))];
  if (!audio.includes("SIGNALS.has(name)?'wav':'mp3'")) throw new Error('Extensión de EngineAudio desconocida.');
  const effects = [...new Set(names)].map(name => `audio/magnific-v2/${name}.${signalNames.has(name) ? 'wav' : 'mp3'}`);
  const literal = /const\s+selections\s*=\s*(\[[\s\S]*?\n\]);/.exec(music)?.[1];
  if (!literal || !music.includes('file:`./audio/suno/ready/${id}.mp3`') || !music.includes('`suno-${slug}-${variant}`')) throw new Error('Contrato MUSIC_TRACKS cambiado: revisar rutas de reproducción.');
  let selections;
  try { selections = JSON.parse(literal.replace(/'([^'\\]*)'/g, (_, text) => JSON.stringify(text)).replace(/,\s*\]/g, ']')); }
  catch { throw new Error('Selecciones de música no reconocidas.'); }
  const tracks = selections.flatMap(row => {
    if (!Array.isArray(row) || row.length !== 4 || !/^[a-z0-9-]+$/.test(row[0]) || !Array.isArray(row[3]) || !row[3].length || !row[3].every(v => /^[a-z0-9]+$/.test(v))) throw new Error('Selección musical no válida.');
    return row[3].map(variant => `audio/suno/ready/suno-${row[0]}-${variant}.mp3`);
  });
  return { effects, tracks, sourceHash: hash(audio + '\n' + music) };
}

export function staticReferences(text, origin) {
  const refs = [];
  if (/\.html$/.test(origin)) {
    for (const match of text.matchAll(/\b(?:src|href)\s*=\s*['"]([^'"]+)['"]/g)) refs.push(match[1]);
  } else if (/\.css$/.test(origin)) {
    for (const match of text.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g)) refs.push(match[1]);
  } else if (/\.[cm]?js$/.test(origin)) {
    refs.push(...importReferences(text).filter(ref => ref.startsWith('.') || ref.startsWith('/')));
    for (const match of text.matchAll(/["'`]((?:\/|\.\/)(?:assets|audio|models|sprites)\/[^"'`\n{}<>]+)["'`]/g)) if (MEDIA.test(match[1])) refs.push(match[1]);
  }
  return [...new Set(refs.map(ref => localReference(ref, origin)).filter(Boolean))];
}

function manifestReferences(value, origin, result = [], key = '') {
  if (ignoredManifestKeys.has(key)) return result;
  if (typeof value === 'string' && (['file', 'url', 'uri'].includes(key) || MEDIA.test(value))) {
    const ref = localReference(/^(?:assets|audio|models|sprites)\//.test(value) ? `/${value}` : value, origin); if (ref && MEDIA.test(value.split(/[?#]/)[0])) result.push(ref);
  } else if (Array.isArray(value)) value.forEach(item => manifestReferences(item, origin, result));
  else if (value && typeof value === 'object') for (const [name, child] of Object.entries(value)) manifestReferences(child, origin, result, name);
  return result;
}

function glbJSON(bytes, file) {
  if (bytes.length < 20 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2) throw new Error(`GLB inválido: ${file}`);
  const size = bytes.readUInt32LE(12);
  if (bytes.readUInt32LE(16) !== 0x4e4f534a || size + 20 > bytes.length) throw new Error(`GLB sin JSON válido: ${file}`);
  return JSON.parse(bytes.subarray(20, 20 + size).toString('utf8').replace(/[\u0000\s]+$/, ''));
}

export async function auditReferences(root, files, required = []) {
  const failures = [], checked = new Set(), visited = new Set();
  const check = (ref, origin) => { checked.add(`${origin} -> ${ref}`); if (!files.has(ref) || !files.get(ref)) failures.push({ from: origin, missing: ref }); };
  for (const file of required) check(file, 'runtime-audio-contract');
  const pending = [...files.keys()].filter(file => file.endsWith('.html'));
  while (pending.length) {
    const origin = pending.pop(); if (visited.has(origin)) continue; visited.add(origin);
    const text = await fs.readFile(path.join(root, origin), 'utf8');
    for (const ref of staticReferences(text, origin)) {
      check(ref, origin);
      if (files.has(ref) && /\.(?:js|css|html)$/.test(ref)) pending.push(ref);
    }
  }
  let manifests = 0, models = 0;
  for (const file of files.keys()) {
    const name = path.basename(file);
    if (name === 'manifest.json' || name === 'catalogue.json' || file.endsWith('.gltf') || file.endsWith('.glb')) {
      const bytes = await fs.readFile(path.join(root, file));
      const data = file.endsWith('.glb') ? glbJSON(bytes, file) : JSON.parse(bytes.toString('utf8'));
      if (/\.gl(?:tf|b)$/.test(file)) models++; else manifests++;
      for (const ref of manifestReferences(data, file)) check(ref, file);
    }
  }
  return { status: failures.length ? 'failed' : 'passed', staticDocumentsAndChunks: visited.size, manifests, models, references: checked.size, failures,
    coverage: 'URLs estáticas de documentos/chunks alcanzables, manifiestos, dependencias glTF/GLB y contrato de audio. Las URLs construidas dinámicamente requieren recorrido offline.' };
}

/** All retained pages, not just main: a review page can load different assets.
 * Unknown/inline/external script entry points keep the known export groups. */
async function retainedSourceSurfaces(root, pages) {
  const entries = new Set(['src/main.js']), html = new Map();
  for (const page of pages) {
    let text;
    try { text = await fs.readFile(path.join(root, page), 'utf8'); }
    catch { return { complete: false, reason: `Falta fuente HTML de ${page}.`, entries: [...entries] }; }
    html.set(page, text);
    for (const tag of text.matchAll(/<script\b([^>]*)>/gi)) {
      const source = /\bsrc\s*=\s*['"]([^'"]+)['"]/i.exec(tag[1])?.[1];
      const file = source && localReference(source, page);
      if (!file || !/\.[cm]?js$/.test(file)) return { complete: false, reason: `Entry de script no reconocido en ${page}.`, entries: [...entries] };
      entries.add(file);
    }
  }
  try {
    const files = await sourceClosure(root, [...entries]);
    for (const [name, text] of html) files.set(name, text);
    return { complete: true, entries: [...entries], files };
  } catch { return { complete: false, reason: 'No se pudo cerrar el grafo de fuentes de todas las páginas conservadas.', entries: [...entries] }; }
}

async function pruneUnusedModelExports({ source, root, sourceFiles, omitted, required, warnings }) {
  const candidates = MODEL_EXPORT_CANDIDATES.filter(group => {
    const present=[...sourceFiles.keys()].filter(file=>file.startsWith(group.prefix));
    return group.legacySlots?present.length===52:present.length>0;
  });
  if (!candidates.length) return { status: 'not-present', groups: [] };
  const pages = [...sourceFiles.keys()].filter(file => file.endsWith('.html') && !omitted.has(file));
  const surfaces = await retainedSourceSurfaces(root, pages);
  if (!surfaces.complete) {
    warnings.push(`Se conservan exportaciones de modelos: ${surfaces.reason}`);
    return { status: 'retained-unrecognized-source', sourceEntries: surfaces.entries, groups: candidates.map(group => ({ prefix: group.prefix, decision: 'retained' })) };
  }
  const sourceText = [...surfaces.files.values()].join('\n'), groups = [];
  // The frozen time trial profiles include a legacy model URL. The reviewed
  // game catalog strips it before display. Never infer this on source drift,
  // unknown models or when any other consumer still reads a model URL.
  const legacyModels = [...sourceFiles.keys()].filter(file=>file.startsWith('models/collection/'));
  const records = surfaces.files.get('src/vehicle-catalog.js')||'';
  const workshopOnly = surfaces.files.has('src/game-catalog.js') &&
    legacyModels.length===52 && legacyModels.every(file=>{
      const name=path.basename(file);
      if(name==='manifest.json'||name==='wrap-template.svg')return true;
      return /^[a-z0-9-]+\.glb$/.test(name)&&records.includes("['"+name.slice(0,-4)+"',");
    }) &&
    (await checkMobileRuntimeContract(root)).matched &&
    ![...surfaces.files].some(([file, text]) =>
      file !== 'src/vehicle-catalog.js' && (text.includes('models/collection/') ||
        file !== 'src/game-catalog.js' && text.includes('modelUrl')));
  for (const group of candidates) {
    const used = group.owners.some(owner => surfaces.files.has(owner)) || (group.legacySlots ? !workshopOnly : sourceText.includes(group.token));
    const decision = { prefix: group.prefix, decision: used ? 'retained-source-reference' : 'omitted-no-runtime-consumer' };
    groups.push(decision);
    if (!used) for (const file of sourceFiles.keys()) if (file.startsWith(group.prefix) && !omitted.has(file)) omitted.set(file, MODEL_EXPORT_REASON);
  }
  // A retained manifest/glTF or compiled HTML/CSS/chunk can protect a candidate
  // even if no matching source token was recognised. Restore the whole group.
  for (let pass = 0; pass < candidates.length; pass++) {
    const planned = new Map([...sourceFiles].filter(([file]) => !omitted.has(file)));
    const probe = await auditReferences(source, planned, required);
    const protectedGroups = groups.filter(group => group.decision.startsWith('omitted') && probe.failures.some(failure => failure.missing.startsWith(group.prefix)));
    if (!protectedGroups.length) break;
    for (const group of protectedGroups) {
      group.decision = 'retained-incoming-reference';
      for (const file of sourceFiles.keys()) if (file.startsWith(group.prefix) && omitted.get(file) === MODEL_EXPORT_REASON) omitted.delete(file);
      warnings.push(`Se conserva ${group.prefix}: otra dependencia empaquetada lo referencia.`);
    }
  }
  return { status: 'checked', sourceEntries: surfaces.entries, sourceFiles: surfaces.files.size,
    sourceHash: hash([...surfaces.files].sort(([a], [b]) => a.localeCompare(b)).map(([file, text]) => `${file}\n${text}`).join('\n')), groups };
}

async function pruneInactiveOptimizedModels({ source, root, sourceFiles, omitted, required, warnings }) {
  const files = [...sourceFiles.keys()].filter(file => file.startsWith(OPTIMIZED_PREFIX));
  if (!files.length) return { prefix: OPTIMIZED_PREFIX, decision: 'not-present' };
  const retain = (decision, reason, extra = {}) => {
    warnings.push(`Se conserva ${OPTIMIZED_PREFIX}: ${reason}`);
    return { prefix: OPTIMIZED_PREFIX, decision, reason, ...extra };
  };
  const pages = [...sourceFiles.keys()].filter(file => file.endsWith('.html') && !omitted.has(file));
  const surfaces = await retainedSourceSurfaces(root, pages);
  if (!surfaces.complete) return retain('retained-unrecognized-source', surfaces.reason);
  const loader = surfaces.files.get('src/vehicle-assets.js');
  if (!loader || !/export\s+const\s+PRODUCTION_VEHICLES\s*=\s*Object\.freeze\(\s*\{\s*\}\s*\)\s*;/.test(loader)) {
    return retain('retained-registry-not-proven-empty', 'El registro no es el literal vacío auditado.');
  }
  const reviewed = Object.entries(OPTIMIZED_CONTRACT).map(([file, expected]) => ({
    file, expected, actual: surfaces.files.has(file) ? hash(surfaces.files.get(file)) : null,
  }));
  if (reviewed.some(item => item.actual !== item.expected)) {
    return retain('retained-contract-changed', 'Cambió o falta un cargador/consumidor auditado.', { reviewed });
  }
  for (const [file, text] of surfaces.files) {
    const known = Object.hasOwn(OPTIMIZED_CONTRACT, file);
    const references = importReferences(text);
    const importsLoader = references.some(ref => ref.startsWith('.') &&
      path.posix.normalize(path.posix.join(path.posix.dirname(file), ref)) === 'src/vehicle-assets.js');
    // This includes aliased imports/re-exports and raw paths in CSS/HTML/JSON.
    if (!known && (importsLoader || /\b(?:optimized|PRODUCTION_VEHICLES|preloadVehicleAsset|createVehicleAsset|createVehicleAssetWithLOD|vehicleAssetReady)\b/.test(text))) {
      return retain('retained-unreviewed-consumer', `Consumidor o ruta sin auditar en ${file}.`, { reviewed });
    }
    if (!/\.[cm]?js$/.test(file)) continue;
    const dynamic = [...text.matchAll(/(?<![\w."'`])\bimport\s*\(/g)].some(match =>
      !/^\s*(['"`])([^'"`]*?)\1\s*\)/.test(text.slice(match.index + match[0].length)) ||
      /^\s*`[^`]*\$\{/.test(text.slice(match.index + match[0].length)));
    const staticImports = new Set([...text.matchAll(IMPORT_DECLARATION)].map(match => match.index));
    const unknownImport = [...text.matchAll(/(?<![\w."'`])\bimport(?=\s|["'{*(/])/g)].some(match =>
      !/^import\s*[.(]/.test(text.slice(match.index)) && !staticImports.has(match.index));
    // Comments splitting a declaration need a parser review; never infer that
    // such syntax proves absence of a new consumer.
    const staticExports = new Set([...text.matchAll(EXPORT_DECLARATION)].map(match => match.index));
    const unknownExport = [...text.matchAll(/(?<![\w."'`])\bexport\s*(?:\*|\{|\/[/*])/g)].some(match => {
      if (staticExports.has(match.index)) return false;
      const rest = text.slice(match.index);
      // A local `export { names };` creates no new source dependency. A
      // re-export with an unrecognised separator/comment must retain assets.
      const local = /^export\s*\{[^}]*\}([\s\S]*)/.exec(rest);
      return !local || /^\s*(?:from\b|\/[/*])/.test(local[1]);
    });
    // Vite expands this one local WebP template into the reviewed garage
    // thumbnails. Any other variable URL keeps the conservative fallback.
    const workshopImage = ref => file === 'src/workshop-thumbs.js' && ref === './workshop-thumbs/${file}.webp';
    const unknownModule = references.some(ref => ref.startsWith('/') ||
      ref.startsWith('.') && !/\.(?:[cm]?js|json|css)$/.test(ref) && !workshopImage(ref) ||
      !ref.startsWith('.') && ref !== 'three' && !ref.startsWith('three/') && !ref.startsWith('@fontsource/'));
    if (dynamic || unknownImport || unknownExport || unknownModule) return retain('retained-unrecognized-source', `Carga de módulo no reconocida en ${file}.`, { reviewed });
  }
  for (const file of files) if (!omitted.has(file)) omitted.set(file, OPTIMIZED_REASON);
  const planned = new Map([...sourceFiles].filter(([file]) => !omitted.has(file)));
  const audit = await auditReferences(source, planned, required);
  const incoming = audit.failures.filter(failure => failure.missing.startsWith(OPTIMIZED_PREFIX));
  if (incoming.length) {
    for (const file of files) if (omitted.get(file) === OPTIMIZED_REASON) omitted.delete(file);
    return retain('retained-incoming-reference', 'Otra dependencia empaquetada referencia el árbol.', { reviewed, incoming });
  }
  return { prefix: OPTIMIZED_PREFIX, decision: 'omitted-empty-reviewed-registry', reviewed,
    sourceEntries: surfaces.entries, sourceFiles: surfaces.files.size,
    files: files.filter(file => omitted.get(file) === OPTIMIZED_REASON).length,
    bytes: files.reduce((total, file) => total + (omitted.get(file) === OPTIMIZED_REASON ? sourceFiles.get(file) : 0), 0) };
}

async function pruneInactiveEnvironment({ source, root, sourceFiles, omitted, required, warnings }) {
  const paths = [...sourceFiles.keys()].filter(file => file.startsWith(ENVIRONMENT_PREFIX)).sort();
  const candidates = paths.filter(file => {
    const relative = file.slice(ENVIRONMENT_PREFIX.length);
    return relative === 'manifest.json' || relative.startsWith('models/') || relative.startsWith('previews/') ||
      relative.startsWith('materials/') && !ENVIRONMENT_MATERIALS_KEPT.has(relative.split('/')[1]);
  });
  if (!candidates.length) return { prefix: ENVIRONMENT_PREFIX, decision: 'not-present' };
  const retain = (decision, reason, extra = {}) => {
    warnings.push(`Se conserva ${ENVIRONMENT_PREFIX}: ${reason}`);
    return { prefix: ENVIRONMENT_PREFIX, decision, reason, ...extra };
  };
  const actualPathsSha256 = hash(paths.join('\n') + '\n');
  const inventory = { files: paths.length, expectedSha256: ENVIRONMENT_PATHS_SHA256, actualSha256: actualPathsSha256 };
  if (actualPathsSha256 !== ENVIRONMENT_PATHS_SHA256) {
    return retain('retained-inventory-changed', 'El inventario de rutas no coincide con el árbol auditado.', { inventory });
  }
  let contract;
  try { contract = await checkMobileRuntimeContract(root); }
  catch { return retain('retained-contract-unavailable', 'No se pudo comprobar el contrato de fuentes móviles.', { inventory }); }
  const { matched, ...contractEvidence } = contract;
  const runtimeContract = { match: matched, ...contractEvidence };
  if (matched !== true) return retain('retained-runtime-contract-changed', contract.reason, { inventory, runtimeContract });
  for (const file of candidates) if (!omitted.has(file)) omitted.set(file, ENVIRONMENT_REASON);
  const planned = new Map([...sourceFiles].filter(([file]) => !omitted.has(file)));
  const probe = await auditReferences(source, planned, required);
  const incoming = probe.failures.filter(failure => candidates.includes(failure.missing));
  if (incoming.length) {
    for (const file of candidates) if (omitted.get(file) === ENVIRONMENT_REASON) omitted.delete(file);
    return retain('retained-incoming-reference', 'Otra dependencia empaquetada referencia el grupo; se restaura completo.', { inventory, runtimeContract, incoming });
  }
  const removed = candidates.filter(file => omitted.get(file) === ENVIRONMENT_REASON);
  return { prefix: ENVIRONMENT_PREFIX, decision: 'omitted-reviewed-runtime-contract', inventory, runtimeContract,
    files: removed.length, bytes: removed.reduce((sum, file) => sum + sourceFiles.get(file), 0),
    kept: paths.filter(file => !omitted.has(file)) };
}

export async function packageMobile({ from, to, sourceRoot = process.cwd() }) {
  if (!from || !to) throw new Error('Se necesitan --from BUILD y --to NEW_DIRECTORY.');
  const source = path.resolve(from), destination = path.resolve(to), root = path.resolve(sourceRoot);
  if (source === destination || within(source, destination) || within(destination, source) || destination === root || within(destination, root)) throw new Error('El destino debe ser nuevo y separado de la build y de los directorios fuente.');
  const projectFolder = path.relative(root, destination).split(path.sep)[0];
  if (within(root, destination) && ['src', 'public', 'mobile', 'art', 'docs', 'scripts', 'tests', 'node_modules', '.git', '.agents', '.codex'].includes(projectFolder)) throw new Error('El destino no puede estar dentro de directorios fuente o de configuración.');
  try { await fs.lstat(destination); throw new Error('El destino ya existe; no se sobrescriben directorios.'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const sourceFiles = await inventory(source);
  const html = await fs.readFile(path.join(source, 'index.html'), 'utf8');
  if (!/src=["']\/assets\//.test(html) || html.includes('/RoadRushers/assets/')) throw new Error('Se necesita una build Vite con base / y entry index.html.');
  const closure = await sourceClosure(root), allSource = [...closure.values()].join('\n');
  const audio = runtimeAudio(await fs.readFile(path.join(root, 'src/audio.js'), 'utf8'), await fs.readFile(path.join(root, 'src/music-library.js'), 'utf8'));
  const omitted = new Map(), retainedReviewPages = [];
  for (const file of sourceFiles.keys()) if (path.basename(file) === '.DS_Store' || file.split('/').some(part => part === '__MACOSX')) omitted.set(file, 'metadata-del-sistema');
  for (const page of REVIEW_PAGES) {
    if (!sourceFiles.has(page)) continue;
    if (allSource.includes(page)) retainedReviewPages.push(page);
    else omitted.set(page, 'pagina-de-revision-sin-referencia-en-el-grafo-del-juego');
  }
  // References from retained HTML pages can protect another review page.
  let changed = true;
  while (changed) {
    changed = false;
    for (const page of [...sourceFiles.keys()].filter(file => file.endsWith('.html') && !omitted.has(file))) {
      for (const ref of staticReferences(await fs.readFile(path.join(source, page), 'utf8'), page)) if (omitted.get(ref)?.startsWith('pagina-')) {
        omitted.delete(ref); retainedReviewPages.push(ref); changed = true;
      }
    }
  }
  const catalogue = JSON.parse(await fs.readFile(path.join(source, 'audio/suno/catalogue.json'), 'utf8'));
  if (!Array.isArray(catalogue) || !catalogue.length) throw new Error('Falta catálogo Suno válido para comprobar originales y reproducción.');
  for (const track of catalogue) {
    if (typeof track.original !== 'string' || path.basename(track.original) !== track.original || !track.original.endsWith('.m4a')) throw new Error('Ruta original Suno no válida.');
    const playback = localReference(track.file, 'index.html');
    if (!playback?.startsWith('audio/suno/ready/') || !sourceFiles.get(playback)) throw new Error(`Falta reproducción de ${track.id}.`);
    const original = `audio/suno/${track.original}`;
    if (sourceFiles.has(original)) omitted.set(original, 'original-suno-con-mp3-preparado-conservado');
  }
  const otherAudioLoader = [...closure].find(([name, text]) => name !== 'src/audio.js' && text.includes('magnific-v2'));
  const warnings = [];
  if (otherAudioLoader || !omitted.has('audio-review.html') && sourceFiles.has('audio-review.html')) warnings.push('Se conserva todo Magnific: existe otra superficie que puede cargarlo.');
  else {
    const keep = new Set(audio.effects);
    for (const file of sourceFiles.keys()) if (/^audio\/magnific-v2\/[^/]+\.(?:mp3|wav)$/.test(file) && !keep.has(file)) omitted.set(file, 'muestra-de-revision-no-cargada-por-EngineAudio');
    // This provenance/preview catalogue is used by audio-review only, contains temporary URLs,
    // and describes excluded source clips. Originals remain untouched in public/.
    if (sourceFiles.has('audio/magnific-v2/sources.json')) omitted.set('audio/magnific-v2/sources.json', 'catalogo-exclusivo-de-revision-con-originales-y-previews-temporales');
  }
  const modelExports = await pruneUnusedModelExports({ source, root, sourceFiles, omitted,
    required: [...audio.tracks, ...audio.effects], warnings });
  const optimizedModels = await pruneInactiveOptimizedModels({ source, root, sourceFiles, omitted,
    required: [...audio.tracks, ...audio.effects], warnings });
  const environmentAssets = await pruneInactiveEnvironment({ source, root, sourceFiles, omitted,
    required: [...audio.tracks, ...audio.effects], warnings });
  const planned = new Map([...sourceFiles].filter(([file]) => !omitted.has(file)));
  const audit = await auditReferences(source, planned, [...audio.tracks, ...audio.effects]);
  if (audit.failures.length) throw new Error(`Paquete rechazado: ${audit.failures.length} referencias ausentes: ${JSON.stringify(audit.failures.slice(0, 12))}`);
  await fs.mkdir(destination, { recursive: false });
  for (const file of planned.keys()) {
    await fs.mkdir(path.dirname(path.join(destination, file)), { recursive: true });
    await fs.copyFile(path.join(source, file), path.join(destination, file));
  }
  const after = await inventory(destination);
  if (after.size !== planned.size) throw new Error('El inventario copiado no coincide con el plan.');
  const files = [];
  for (const [file, bytes] of after) {
    const inputHash = hash(await fs.readFile(path.join(source, file))), outputHash = hash(await fs.readFile(path.join(destination, file)));
    if (bytes !== planned.get(file) || inputHash !== outputHash) throw new Error(`Copia distinta: ${file}`);
    files.push({ path: file, bytes, sha256: outputHash });
  }
  const copiedAudit = await auditReferences(destination, after, [...audio.tracks, ...audio.effects]);
  if (copiedAudit.failures.length) throw new Error('La validación posterior a la copia no pasó.');
  const bytesBefore = [...sourceFiles.values()].reduce((a, b) => a + b, 0), bytesAfter = [...after.values()].reduce((a, b) => a + b, 0);
  return { schema: 'prl.mobile-package.v1', generatedAt: new Date().toISOString(), source, destination, sourceRoot: root,
    before: { files: sourceFiles.size, bytes: bytesBefore }, after: { files: after.size, bytes: bytesAfter }, savedBytes: bytesBefore - bytesAfter,
    omitted: [...omitted].map(([file, reason]) => ({ path: file, bytes: sourceFiles.get(file), reason })), retainedReviewPages: [...new Set(retainedReviewPages)],
    retainedAudio: audio, modelExports, optimizedModels, environmentAssets, audit: copiedAudit, copyIntegrity: 'sha256-equal-for-every-retained-file', files, warnings,
    limitations: ['No recomprime ni modifica playback, modelos o entornos; solo excluye exportaciones sin consumidor comprobado.', 'No se ha medido descarga AAB/App Store; ZIP es solo aproximación.', 'Requiere recorrido offline de URLs calculadas y prueba nativa después de cap sync.', 'Derechos de audio y assets pendientes de verificación; empaquetar no acredita licencia.'] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { from: { type: 'string' }, to: { type: 'string' }, 'source-root': { type: 'string' }, json: { type: 'boolean' } } });
    const report = await packageMobile({ from: values.from, to: values.to, sourceRoot: values['source-root'] });
    if (values.json) console.log(JSON.stringify(report, null, 2));
    else console.log(JSON.stringify({ before: report.before, after: report.after, savedBytes: report.savedBytes, omittedFiles: report.omitted.length, retainedReviewPages: report.retainedReviewPages, audit: report.audit, limitations: report.limitations }, null, 2));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
