import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {runInNewContext} from 'node:vm';
const local=k=>new URL(k,import.meta.url);
const window={};
runInNewContext(await readFile(local('patrocinadores.js'),'utf8'),{window});
const logo=window.prlPatrocinador;
const marcas={
  gripzen:['cup-club','cup-pyrenees','masters-open'],
  pistora:['cup-forest','cup-tokyo'],
  rimnex:['cup-mediterranean','cup-bund'],
  torqiva:['cup-desert','cup-reunion','club-open'],
  brakvolt:['cup-winter','sport-open']
};
for(const [marca,ids] of Object.entries(marcas)){
  const plantilla=(await readFile(local('patrocinador-'+marca+'.svg'),'utf8')).trim();
  for(const id of ids)test(id+' · '+marca.toUpperCase(),()=>{
    const icon=logo(id);
    assert.equal(icon,plantilla);
    assert.equal(icon,logo(id));
    assert.match(icon,/viewBox="0 0 200 44"/);
    assert.match(icon,/fill="currentColor"/);
    assert.match(icon,/role="img"/);
    assert.ok(icon.includes('aria-label="'+marca.toUpperCase()+'"'));
    assert.ok(icon.includes('data-marca="'+marca+'"'));
    assert.ok(icon.includes('<title>'+marca.toUpperCase()+'</title>'));
    assert.doesNotMatch(icon,/<(text|image|use|defs|style|script)|\bid=|\bhref=|font-|url\(|\b(?:fill|stroke)="(?!currentColor|none)/i);
  });
}
test('Cinco rótulos distintos y un responsable por competición',()=>{
  const eventos=Object.values(marcas).flat();
  assert.equal(eventos.length,12);
  assert.equal(new Set(eventos).size,12);
  assert.equal(new Set(eventos.map(logo)).size,5);
});
test('No inventa patrocinador cuando falta una referencia conocida',()=>{
  for(const k of ['',null,undefined,'toString','__proto__','cup-<script>',{},['cup-club']])assert.equal(logo(k),'');
});
test('Las cinco marcas pertenecen a la familia de automoción de PRL',{skip:!process.env.PRL_CODIGO},async()=>{
  const src=resolve(process.env.PRL_CODIGO);
  const { ADVERTISING_BRANDS }=await import(pathToFileURL(join(src,'src/advertising-brands.js')).href);
  for(const id of Object.keys(marcas)){
    const b=ADVERTISING_BRANDS.find(x=>x.id===id);
    assert.equal(b.name,id.toUpperCase());
    assert.equal(b.category,'parts');
  }
});
test('Se cubre la selección real de copas y torneos del prototipo',{skip:!process.env.PRL_CAMPANA},async()=>{
  const {calendario}=await import(pathToFileURL(resolve(process.env.PRL_CAMPANA)).href);
  assert.deepEqual(calendario().map(e=>e.id).sort(),Object.values(marcas).flat().sort());
});
