import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import db from '../03-Campaña/catalogo.json' with {type:'json'};
const code=f=>readFileSync(new URL(f,import.meta.url));
const window={};
runInNewContext(code('./catalogo.js').toString(),{window});
const {config,models,fleet}=window.CAMARAS;
const poses=config.map(c=>c[0]);
test('100 modelos, un acabado deportivo y tres rivales',()=>{
 assert.equal(models.length,101);
 assert.equal(new Set(poses).size,8);
 assert.equal(fleet,true);
 assert.deepEqual(new Set([...models.map(c=>c.id)]),new Set([...Object.keys(db.modelos),'gold992']));
});
function inspect(file,count,expectedMargin){
 const meta=JSON.parse(code(file+'/qa.json'));
 assert.equal(meta.frames.length,8);
 const unique=new Set();
 for(const pose of poses){
   const info=meta.frames.find(v=>v.pose===pose);
   const bytes=code(file+'/'+pose+'.webp');
   assert.equal(bytes.toString('ascii',8,12),'WEBP');
   assert.equal(bytes.length,info.bytes);
   assert.ok(info.border>=expectedMargin,file+' '+pose);
   count.n++;
   unique.add(bytes.toString('base64'));
 }
 assert.equal(unique.size,8);
 return meta;
}
test('832 miniaturas con la carrocería entera, ocho vistas distintas por coche',()=>{
 const cnt={n:0};
 for(const m of models)inspect('render/'+m.id,cnt,3);
 for(const [i,p] of ['#327d9c','#c44a32','#61913b'].entries())
   assert.equal(inspect('render/fairwind-r'+i,cnt,3).paint,p);
 assert.equal(cnt.n,832);
});
test('40 vistas ampliadas para los cinco ejemplos del visor',()=>{
 const cnt={n:0};
 for(const m of models.filter(m=>m.hd))inspect('render/hd/'+m.id,cnt,8);
 assert.equal(cnt.n,40);
});
