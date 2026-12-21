// Reutiliza los recursos locales de PRL, sin descargar ni instalar dependencias.
import { resolve,join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile, writeFile, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
const local=fileURLToPath(new URL('.',import.meta.url));
if(!process.argv[2])throw Error('Indica el directorio de RoadRushers');
const base=resolve(process.argv[2]);
const req=createRequire(join(base,'package.json'));
const {rolldown}=await import(pathToFileURL(req.resolve('rolldown')).href);
const componente=await readFile(join(base,'src/victory-cup.js'),'utf8');
const escudos=await readFile(join(base,'src/crest-3d.js'),'utf8');
const fuente=await readFile(join(local,'presentacion.mjs'),'utf8');
const entrada=join(base,'src','__prl_escaparate_virtual__.js');
const virtual=entrada.replace('virtual__.js','medallon__.js');
const trofeo=entrada.replace('virtual__.js','trofeo__.js');
const bundle=await rolldown({input:entrada,plugins:[{
  name:'prl',
  resolveId(id){
    if(id===entrada)return entrada;
    if(id==='prl-medallon')return virtual;
    if(id==='prl-trofeo')return trofeo;
  },
  load(id){
    if(id===entrada)return fuente;
    if(id===trofeo)return componente.split('export function mountCup(')[0]+'\nexport {stamp};';
    if(id===virtual)return escudos.split('const camera=')[0]
      .replace('depth:.105','depth:.16').replace('-.055','-.08')
      .replace('bevelSize:.006','bevelSize:.012')
      .replace('bevelThickness:.009','bevelThickness:.014')
      +'\nexport {stamp as medallon,vertexShader,fragmentShader};';
  }
}]});
const {output}=await bundle.generate({format:'iife',minify:true,codeSplitting:false});
const js=output.find(x=>x.type==='chunk').code.replace(/<\/script/ig,'<\\/script');
const licencia=await readFile(join(base,'node_modules/three/LICENSE'),'utf8');
const out=join(local,'emblema.js');
await writeFile(out,'/*! PRL · Escaparate 3D. Incluye Three.js\n'+licencia+'\n*/\n'+js+'\n');
console.log((await stat(out)).size,'bytes');
await bundle.close();
