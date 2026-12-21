import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { pathToFileURL } from 'node:url';
import { join,resolve } from 'node:path';
const js=await readFile(new URL('destinos.js',import.meta.url),'utf8');
const ventana={};
runInNewContext(js,{window:ventana});
const icono=ventana.prlDestino;
const espera=[
 ['sahara','Sáhara',['world-sahara','sahara-palmeral','sahara-macizo','sahara-cumbre']],
 ['norway','Noruega',['world-norway','norway-cascade','norway-eight','norway-sunrise']],
 ['sweden','Suecia',['sweden-skog','sweden-mill']],
 ['japan','Japón',['fuji-lake','fuji-pass','fuji-train']],
 ['brasil','Brasil',['brasil-costa','brasil-quedas','brasil-lama']],
 ['iceland','Islandia',['iceland-arenas','iceland-valle','iceland-lava','iceland-aurora']],
 ['mallorca','Mallorca',['mallorca-palma','mallorca-tramuntana','mallorca-formentor']]
];
const lista=espera.flatMap(f=>f[2]);
for(const [id,nombre,pistas] of espera){
  for(const pista of pistas)test(pista+' pertenece a '+nombre,()=>{
    for(const n of [32,38,42]){
      const svg=icono(pista,n);
      assert.ok(svg.includes('data-destino="'+id+'"'));
      assert.ok(svg.includes('role="img" aria-label="'+nombre+'"'));
      assert.ok(svg.includes('<title>'+nombre+'</title>'));
      assert.ok(svg.includes('width="'+n+'" height="'+n+'"'));
      assert.ok(svg.endsWith('</svg>'));
    }
  });
}
test('El inventario coincide con playerCourses del juego', {skip:!process.env.PRL_CODIGO},async()=>{
  const ruta=resolve(process.env.PRL_CODIGO);
  const {playerCourses}=await import(pathToFileURL(join(ruta,'src/course-roster.js')).href);
  const cursos=playerCourses().map(x=>x.id);
  assert.equal(cursos.length,23);
  assert.deepEqual(lista.toSorted(),cursos.toSorted());
});
test('Referencias locales únicas al repetir los 23 iconos y al recargar el script',()=>{
  const ids=new Set();
  for(let i=0;i<3;i++){
    runInNewContext(js,{window:ventana});
    for(const pista of lista){
      const icono=ventana.prlDestino(pista);
      const locales=[...icono.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]);
      assert.ok(locales.length>0);
      for(const key of locales){assert.ok(!ids.has(key));ids.add(key);}
      for(const m of icono.matchAll(/url\(#([^)]+)\)/g))assert.ok(locales.includes(m[1]));
    }
  }
});
test('Destinos desconocidos no se mezclan con otros emblemas y el tamaño se valida',()=>{
  for(const key of ['',null,undefined,'__proto__','puerto','world-sahara<h1>','norway-unknown'])assert.equal(icono(key),'');
  for(const size of ['42" onload="alert(1)',NaN,-2,Infinity])assert.match(icono('fuji-lake',size),/width="38" height="38"/);
});
test('Los siete SVG independientes coinciden con la salida de la interfaz y no cargan referencias externas',async()=>{
  const limpiar=s=>s.replace(/(prld-[a-z]+-)\d+/g,'$1').trim();
  for(const [id,,pistas] of espera){
    const svg=await readFile(new URL(id+'.svg',import.meta.url),'utf8');
    assert.equal(limpiar(svg),limpiar(icono(pistas[0],256)));
    assert.doesNotMatch(svg,/<(script|image|use|foreignObject)|href=|url\([^#]/i);
  }
});
