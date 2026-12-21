import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=file=>readFile(new URL(file,import.meta.url),'utf8');
const {modelos}=JSON.parse(await read('../03-Campaña/catalogo.json'));
const {fabricantes,coches,alias}=JSON.parse(await read('fabricantes.json'));
const window={};
runInNewContext(await read('marcas.js'),{window});
const {prlMarca}=window;
const ids=Object.keys(modelos);
test('Se asigna exactamente una marca a cada uno de los 100 ID originales',()=>{
  assert.equal(ids.length,100);
  assert.equal(fabricantes.length,18);
  assert.deepEqual(fabricantes.flatMap(f=>f.modelos).sort(),[...ids].sort());
  assert.deepEqual(coches.map(x=>x.id),ids);
  for(const {id,name,model,fabricante} of coches){
    assert.equal(name,modelos[id].name);
    assert.equal(model,modelos[id].model);
    assert.equal(prlMarca(id).id,fabricante);
    const f=fabricantes.find(f=>f.id===fabricante);
    assert.ok(f.modelos.includes(id));
    assert.equal(prlMarca(id).name,f.name);
  }
});
test('KAZE agrupa los cuatro modelos pactados, con s15 como alias sin duplicar el garaje',()=>{
  assert.deepEqual(alias,{s15:'fairwind'});
  assert.deepEqual(prlMarca('s15'),prlMarca('fairwind'));
  for(const id of ['fairwind','hakone','kaze240','hako71']){
    assert.equal(prlMarca(id).id,'kaze');
    assert.equal(prlMarca(id).name,'KAZE');
  }
  assert.equal(prlMarca('boxer').name,'STERN');
  assert.equal(prlMarca('boxer-s').name,'BOREAL');
});
test('Sin acuerdo para un coche desconocido, sin inyección de atributos ni contaminación del ámbito global',()=>{
  assert.deepEqual(Object.keys(window),['prlMarca']);
  for(const input of [null,undefined,0,{},'','constructor','__proto__','kaze','cup-club','<script>'])assert.equal(prlMarca(input),null);
  for(const n of [undefined,-23,NaN,Infinity,'" onerror="alert(1)'])assert.equal(prlMarca('s15',n).svg,prlMarca('s15',24).svg);
  const m=prlMarca('s15');m.name='prueba';
  assert.equal(prlMarca('s15').name,'KAZE');
});
test('18 símbolos de tinta única, independientes y únicos, exportados sin recursos ni identificadores duplicados',async()=>{
  const formas=new Set();
  for(const {id,name,modelos:[v]} of fabricantes){
    const standalone=(await read('simbolos/'+id+'.svg')).trim();
    assert.equal(standalone,prlMarca(v,128).svg);
    formas.add(standalone.match(/ d="([^"]+)"/)[1]);
    for(const n of [20,24,48,96]){
      const {svg}=prlMarca(v,n);
      assert.ok(svg.includes('width="'+n+'" height="'+n+'"'));
      assert.ok(svg.includes('aria-label="'+name+'"'));
      assert.ok(svg.includes('fill="currentColor"'));
      assert.ok(svg.includes('viewBox="0 0 48 48"'));
      assert.doesNotMatch(svg,/\sid=|<style|<image|<script|<use|<text|href=|url\(/i);
    }
  }
  assert.equal(formas.size,18);
});
test('El CSV conserva todos los nombres y códigos originales en el orden del catálogo',async()=>{
  const lines=(await read('asignaciones.csv')).trim().split(/\r?\n/);
  assert.equal(lines.length,101);
  for(const [i,c] of coches.entries())assert.equal(lines[i+1],[c.id,c.name,c.model,c.fabricante,prlMarca(c.id).name].map(x=>'"'+x.replaceAll('"','""')+'"').join(';'));
});

test('18 firmas con rótulos propios, sin fuentes, archivos ni IDs compartidos',async()=>{
  const rotulos=new Set();
  for(const {id,name,modelos:[v]} of fabricantes){
    const {firma,svg}=prlMarca(v);
    assert.equal((await read('firmas/'+id+'.svg')).trim(),firma);
    assert.ok(firma.includes('aria-label="'+name+'"'));
    assert.ok(firma.includes('width="105" height="30" viewBox="0 0 210 60"'));
    assert.ok(firma.includes('fill="currentColor"'));
    assert.ok(firma.includes(svg.match(/ d="([^"]+)"/)[1]));
    assert.equal(prlMarca(v,20).firma,prlMarca(v,128).firma);
    assert.doesNotMatch(firma,/\sid=|<style|<image|<script|<use|<text|href=|url\(|undefined|NaN|Infinity/i);
    assert.match(firma,/class="prl-firma"/);
    rotulos.add(firma.split('</g>').slice(1).join(''));
  }
  assert.equal(rotulos.size,18);
});
test('La galería incluye la última versión de la función y los 100 nombres reales',async()=>{
  const pagina=await read('index.html');
  assert.ok(pagina.includes(await read('marcas.js')));
  for(const {name} of coches)assert.ok(pagina.includes(JSON.stringify(name)));
  assert.doesNotMatch(pagina,/src="https?:|@import|url\(https?:/i);
});
