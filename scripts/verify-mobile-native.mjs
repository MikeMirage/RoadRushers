#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { inventory } from './package-mobile-web.mjs';
import { verifyMobileOutput } from './build-mobile-web.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const defaultRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export async function verifyNativeWeb({ root = defaultRoot, platform = 'all' } = {}) {
  if (!['ios', 'android', 'all'].includes(platform)) throw new Error('Plataforma inválida: ios, android o all.');
  const receipt = await verifyMobileOutput(path.join(root, 'dist-mobile'));
  const result = [];
  for (const target of platform === 'all' ? ['ios', 'android'] : [platform]) {
    const directory = path.join(root, target === 'ios' ? 'mobile/ios/App/App/public' : 'mobile/android/app/src/main/assets/public');
    const actual = await inventory(directory), expected = new Set(receipt.files.map(file => file.path));
    for (const file of receipt.files) {
      if (actual.get(file.path) !== file.bytes || hash(await fs.readFile(path.join(directory, file.path))) !== file.sha256) throw new Error(`${target}: recurso ausente o diferente: ${file.path}`);
    }
    const extras = [...actual.keys()].filter(file => !expected.has(file));
    const unknown = extras.filter(file => !['cordova.js', 'cordova_plugins.js', '.mobile-build-receipt.json'].includes(file));
    if (unknown.length) throw new Error(`${target}: recursos extra no autorizados: ${unknown.slice(0, 5).join(', ')}`);
    if (actual.has('.mobile-build-receipt.json')) {
      const [source, native] = await Promise.all(['dist-mobile/.mobile-build-receipt.json', path.relative(root, path.join(directory, '.mobile-build-receipt.json'))].map(file => fs.readFile(path.join(root, file))));
      if (!source.equals(native)) throw new Error(`${target}: recibo copiado diferente.`);
    }
    result.push({ platform: target, status: 'sha256-equal', retainedFiles: receipt.files.length, generatedFiles: extras.filter(file => file !== '.mobile-build-receipt.json'), indexSha256: receipt.files.find(file => file.path === 'index.html').sha256 });
  }
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { root: { type: 'string' }, platform: { type: 'string' } } });
    console.log(JSON.stringify(await verifyNativeWeb({ root: values.root, platform: values.platform }), null, 2));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
