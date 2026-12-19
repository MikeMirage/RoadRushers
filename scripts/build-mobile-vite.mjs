#!/usr/bin/env node
/** Vite worker: preserve the original build unless the reviewed profile matches. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
import { checkMobileRuntimeContract, MOBILE_RUNTIME_ENTRIES } from './mobile-runtime-contract.mjs';

const defaultRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sameList = (a, b) => a.length === b.length && a.every((item, index) => item === b[index]);

/** Explicit replacement avoids mergeConfig's array concatenation. */
export function mobileViteConfig(base, { root, output, matched }) {
  const build = { ...base.build, outDir: output, emptyOutDir: false };
  if (matched) {
    const input = MOBILE_RUNTIME_ENTRIES.map(entry => path.join(root, entry));
    build.rollupOptions = { ...base.build?.rollupOptions, input };
    // Vite 8's current name can coexist with the compatibility alias.
    if (base.build?.rolldownOptions) build.rolldownOptions = { ...base.build.rolldownOptions, input };
  }
  return { ...base, configFile: false, root, base: '/', build };
}

/** Validate emitted HTML, not public HTML copied verbatim by Vite. The latter
 * is pinned separately and is handled by the existing packager.
 */
export function validateMobileViteEntries(result, root) {
  const outputs = (Array.isArray(result) ? result : [result]).flatMap(item => item?.output || []);
  const expected = MOBILE_RUNTIME_ENTRIES.map(entry => path.join(root, entry)).sort();
  const actual = outputs.filter(item => item.type === 'chunk' && item.isEntry).map(item => item.facadeModuleId).sort();
  const html = outputs.filter(item => item.type === 'asset' && /\.html$/i.test(item.fileName)).map(item => item.fileName).sort();
  if (!sameList(actual, expected) || !sameList(html, [...MOBILE_RUNTIME_ENTRIES].sort())) {
    throw new Error('Perfil móvil rechazado: Vite emitió entradas o HTML distintos de los dos auditados.');
  }
  return { entries: actual, html };
}

/** Lazy loading keeps Node-only contract tests independent of Rolldown's native
 * binding. The wrapper supplies its existing Node process for the actual build.
 */
export async function buildMobileVite({ root = defaultRoot, output, vite } = {}) {
  root = await fs.realpath(root);
  if (!output) throw new Error('Se necesita un directorio de salida nuevo.');
  output = path.resolve(output);
  try { await fs.lstat(output); throw new Error('La salida Vite ya existe; no se sobrescribe.'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const contract = await checkMobileRuntimeContract(root);
  if (!vite) {
    const require = createRequire(path.join(root, 'package.json'));
    vite = await import(pathToFileURL(require.resolve('vite')));
  }
  const loaded = await vite.loadConfigFromFile({ command: 'build', mode: 'production' }, undefined, root);
  const config = mobileViteConfig(loaded?.config || {}, { root, output, matched: contract.matched });
  console.error('Perfil Vite móvil: ' + (contract.matched ? 'dos entradas auditadas' : 'completo; ' + contract.reason));
  const result = await vite.build(config);
  let emitted = null;
  if (contract.matched) {
    emitted = validateMobileViteEntries(result, root);
    const after = await checkMobileRuntimeContract(root);
    if (!after.matched) throw new Error('Las fuentes/configuración cambiaron durante la build; se conserva dist-mobile.');
  }
  return { profile: contract.matched ? 'reviewed-two-entry' : 'full', contract, emitted };
}

const invoked = process.argv[1] && await fs.realpath(process.argv[1]).catch(() => null);
if (invoked === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { root: { type: 'string' }, 'out-dir': { type: 'string' } } });
    await buildMobileVite({ root: values.root || defaultRoot, output: values['out-dir'] });
  } catch (error) { console.error(error.message); process.exitCode = error.code?.startsWith('ERR_PARSE_ARGS') ? 2 : 1; }
}
