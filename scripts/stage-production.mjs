import { lstatSync, readdirSync, readFileSync, copyFileSync, mkdirSync, writeFileSync, existsSync, realpathSync } from 'node:fs';
import { resolve, relative, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

// Overlay readable working files onto an independently recovered checkout.
// This never repairs or writes the original Drive placeholders or .git.
const source = realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const requested = process.argv[2] && resolve(process.argv[2]);
const destination = requested && (existsSync(requested) ? realpathSync(requested) : requested);
if (!destination || destination === source || destination.startsWith(source + '/')) {
  console.error('Usage: node scripts/stage-production.mjs /absolute/path/to/recovered-checkout');
  process.exit(2);
}
if (!existsSync(join(destination, '.git')) || !existsSync(join(destination, 'package.json'))) {
  console.error('Destination must be an existing, recovered Git checkout.');
  process.exit(2);
}
const report = { source, destination, createdAt: new Date().toISOString(), copied: [], skipped: [], changed: [] };
const digest = buffer => createHash('sha256').update(buffer).digest('hex');
function overlay(path) {
  const stat = lstatSync(path), name = relative(source,path);
  if (name.split('/').some(part=>['node_modules','.git','.DS_Store','__pycache__','build','dist','dist-mobile'].includes(part)) || /mobile\/ios\/App\/App\/public(?:\/|$)/.test(name) || /mobile\/android\/app\/src\/main\/assets\/public(?:\/|$)/.test(name)) return;
  if (stat.isSymbolicLink()) { report.skipped.push({path:name,reason:'symlink'}); return; }
  if (stat.isDirectory()) { for (const entry of readdirSync(path)) overlay(join(path,entry)); return; }
  if (!stat.isFile()) return;
  try {
    const data = readFileSync(path), target = join(destination,name);
    const hash = digest(data), previous = existsSync(target) ? digest(readFileSync(target)) : null;
    if (hash !== previous) report.changed.push({path:name,previous,sha256:hash});
    mkdirSync(dirname(target),{recursive:true}); copyFileSync(path,target); report.copied.push(name);
  } catch (error) { report.skipped.push({path:name,reason:error.code || error.message}); }
}
for (const dir of ['src','server','tests','scripts','public','docs/production-week','mobile']) {
  const path = join(source,dir); if (existsSync(path)) overlay(path);
}
for (const entry of readdirSync(source)) {
  if (/\.(?:html|json|js|mjs|css)$/.test(entry) && lstatSync(join(source,entry)).isFile()) overlay(join(source,entry));
}
for (const entry of ['.gitignore','README.md']) if(existsSync(join(source,entry))) overlay(join(source,entry));
writeFileSync(join(destination,'production-overlay.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({destination,copied:report.copied.length,changed:report.changed.length,skipped:report.skipped},null,2));
