#!/usr/bin/env node
/** Build and verify a fresh package before replacing Capacitor's generated webDir. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { parseArgs } from 'node:util';
import { inventory, packageMobile } from './package-mobile-web.mjs';
import { assertTimeAttackRuleset } from './time-attack-ruleset-contract.mjs';

const RECEIPT = '.mobile-build-receipt.json';
const SCHEMA = 'prl.mobile-build.v1';
const sha256 = data => createHash('sha256').update(data).digest('hex');
const defaultRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const stat = name => fs.lstat(name).catch(error => { if (error.code === 'ENOENT') return null; throw error; });

export async function verifyMobileOutput(directory) {
  const info = await stat(directory);
  if (!info?.isDirectory() || info.isSymbolicLink()) throw new Error('La salida móvil no es una carpeta normal.');
  const files = await inventory(directory);
  const receipt = JSON.parse(await fs.readFile(path.join(directory, RECEIPT), 'utf8'));
  if (receipt.schema !== SCHEMA || !Array.isArray(receipt.files) || !receipt.files.length) throw new Error('Recibo móvil ausente o inválido.');
  files.delete(RECEIPT);
  if (new Set(receipt.files.map(file => file.path)).size !== receipt.files.length || files.size !== receipt.files.length) throw new Error('La salida móvil contiene archivos distintos del recibo.');
  for (const file of receipt.files) {
    // inventory supplies the safe relative paths, so reject unknown paths before reading.
    if (!files.has(file.path) || files.get(file.path) !== file.bytes || sha256(await fs.readFile(path.join(directory, file.path))) !== file.sha256) throw new Error(`La salida móvil cambió: ${file.path}`);
  }
  if (!files.has('index.html')) throw new Error('Falta index.html en la salida móvil.');
  return receipt;
}

/** Preserve unknown/changed previous builds; delete only an intact output we generated. */
export async function promoteMobileOutput({ root, prepared, report, rename = fs.rename }) {
  const output = path.join(root, 'dist-mobile');
  const previous = await stat(output);
  if (previous && (!previous.isDirectory() || previous.isSymbolicLink())) throw new Error('dist-mobile debe ser una carpeta normal; no se reemplaza.');
  let previousOwned = false;
  if (previous) {
    await inventory(output); // Reject symlinks even in an unknown previous build.
    previousOwned = await verifyMobileOutput(output).then(() => true, () => false);
  }
  const receipt = { schema: SCHEMA, generatedAt: new Date().toISOString(), files: report.files,
    before: report.before, after: report.after, savedBytes: report.savedBytes,
    omitted: report.omitted, retainedReviewPages: report.retainedReviewPages, audit: report.audit,
    optimizedModels: report.optimizedModels, environmentAssets: report.environmentAssets,
    rulesetContract: report.rulesetContract,
    limitations: report.limitations };
  await fs.writeFile(path.join(prepared, RECEIPT), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  await verifyMobileOutput(prepared);
  const backup = previous ? path.join(root, `dist-mobile.previous-${randomUUID()}`) : null;
  if (backup) await rename(output, backup);
  try { await rename(prepared, output); }
  catch (error) {
    if (backup) {
      try { await fs.rename(backup, output); }
      catch (recovery) { throw new Error(`Promoción fallida (${error.message}); restaurar manualmente ${backup}: ${recovery.message}`); }
    }
    throw error;
  }
  const warnings = [];
  let preservedBackup = backup;
  if (backup && previousOwned) {
    try { await fs.rm(backup, { recursive: true }); preservedBackup = null; }
    catch (error) { warnings.push(`Salida nueva válida; no se pudo limpiar copia anterior: ${error.message}`); }
  }
  return { ...receipt, output, receiptFile: path.join(output, RECEIPT), preservedBackup, warnings };
}

async function runVite(root, output) {
  const binary = path.join(root, 'scripts/build-mobile-vite.mjs');
  await fs.access(binary);
  await new Promise((resolve, reject) => {
    // No shell interpolation; keep stdout clean when this script emits JSON.
    const child = spawn(process.execPath, [binary, '--root', root, '--out-dir', output], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.pipe(process.stderr); child.stderr.pipe(process.stderr);
    child.once('error', reject);
    child.once('exit', (code, signal) => code === 0 ? resolve() : reject(new Error(`Vite falló (${signal || code}); se conserva dist-mobile.`)));
  });
}

export async function buildMobileWeb({ root = defaultRoot, build = runVite } = {}) {
  root = await fs.realpath(root);
  const config = JSON.parse(await fs.readFile(path.join(root, 'mobile/capacitor.config.json'), 'utf8'));
  if (config.webDir !== '../dist-mobile' || config.server?.url) throw new Error('Configuración Capacitor inesperada; revisar destino local antes de compilar.');
  const lockPath = path.join(root, '.mobile-build.lock');
  let lock;
  try { lock = await fs.open(lockPath, 'wx'); }
  catch (error) { if (error.code === 'EEXIST') throw new Error('Ya hay un build móvil o un lock pendiente. Comprobar el proceso antes de retirar .mobile-build.lock.'); throw error; }
  let temporary;
  try {
    await lock.writeFile(JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }));
    const beforeRuleset = await assertTimeAttackRuleset(root);
    // Same filesystem makes promotion atomic. Only this newly-created directory is cleaned.
    temporary = await fs.mkdtemp(path.join(root, '.mobile-build-'));
    const full = path.join(temporary, 'full'), lean = path.join(temporary, 'lean');
    await build(root, full);
    const report = await packageMobile({ from: full, to: lean, sourceRoot: root });
    const afterRuleset = await assertTimeAttackRuleset(root);
    const identity = ['contractId', 'physicsVersion', 'rulesVersion', 'contractSha256', 'sourceSha256'];
    if (identity.some(key => beforeRuleset[key] !== afterRuleset[key])) {
      const error = new Error('El contrato de competición cambió durante la build; se conserva dist-mobile.');
      error.code = 'ruleset-changed-during-build';
      throw error;
    }
    // Persist only portable evidence, never local root/manifest paths. Both
    // checks must succeed before promotion can touch the previous output.
    report.rulesetContract = Object.fromEntries(['matched', 'reason', ...identity, 'checkedFiles']
      .map(key => [key, afterRuleset[key]]));
    report.rulesetContract.mismatches = [];
    report.rulesetContract.dependency = Object.fromEntries(['name', 'version', 'esmEntry', 'lockIntegrity']
      .map(key => [key, afterRuleset.dependency[key]]));
    report.rulesetContract.checks = ['before-build', 'before-promotion'];
    return await promoteMobileOutput({ root, prepared: lean, report });
  } finally {
    try { if (temporary) await fs.rm(temporary, { recursive: true, force: true }); }
    finally { await lock.close(); await fs.unlink(lockPath); }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { root: { type: 'string' }, json: { type: 'boolean' }, 'verify-only': { type: 'boolean' } } });
    const root = values.root || defaultRoot;
    const report = values['verify-only'] ? await verifyMobileOutput(path.join(root, 'dist-mobile')) : await buildMobileWeb({ root });
    console.log(JSON.stringify(values.json ? report : { status: 'verified', before: report.before, after: report.after, savedBytes: report.savedBytes,
      indexSha256: report.files.find(file => file.path === 'index.html')?.sha256, preservedBackup: report.preservedBackup, warnings: report.warnings }, null, 2));
  } catch (error) { console.error(error.message); process.exitCode = error.code?.startsWith('ERR_PARSE_ARGS') ? 2 : 1; }
}
