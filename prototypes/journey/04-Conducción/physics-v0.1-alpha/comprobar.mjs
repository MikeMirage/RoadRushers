import {readFileSync as read, writeFileSync as write} from 'node:fs';
import assert from 'node:assert/strict';
const url=f=>new URL(f,import.meta.url);
const {cars,field,dt,cases}=JSON.parse(read(url('referencia.json')));
assert.equal(dt,1/120);assert.equal(cars.length,100);assert.equal(field.length,500);
const old=read(url('../Comparativa.csv'),'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(';'));
const oldRows=new Map(old.map(r=>[r[1]+r[2],r]));
const csv=(target,rows)=>write(url(target),'\ufeff'+rows.map(a=>a.map(x=>typeof x==='number'?String(x).replace('.',','):'"'+String(x).replaceAll('"','""')+'"').join(';')).join('\r\n')+'\r\n');
const table=[['modelo','id','tracción','grupo','variante','prueba','detalle','0-50 s','0-80 s','0-100 s','km/h 3 s','50-0 m','80-0 m','80-0 s','100-0 m','100-0 s','80-35 s','inicio recuperación km/h','recuperación a 80 s']];
const routes=[['modelo','id','circuito','clima','práctica habitual','0-50 s','km/h 3 s','80-0 m','80-0 s']];
for(const c of cars){
 const r=c.rows;
 assert.deepEqual(r.driveFWD,r.driveRWD);
 assert.deepEqual(r.sand0,r.base);
 assert.deepEqual(r.wet0,r.rain);
 assert.deepEqual(r.storm0,r.rain);
 for(const key of ['springs','body','rim'])assert.deepEqual(r[key],r.base);
 assert.equal(r.grip.a50,r.base.a50);assert.equal(r.stop.a50,r.base.a50);
 assert.ok(r.instant.b80<r.stop.b80&&r.stop.b80<r.base.b80&&r.base.b80<r.rain.b80);
 assert.ok(r.full.a50<r.base.a50&&r.full.b80<r.base.b80);
 const found=field.filter(t=>t.id===c.id);
 assert.equal(found.length,5);assert.equal(found.filter(t=>t.practice).length,4);
 for(const f of found){
  const m=r[f.weather==='clear'?'base':'rain'];
  for(const key of ['a50','v3','b80','s80'])assert.equal(f[key],m[key]);
  if(f.weather==='clear'){
    const a=oldRows.get(c.id+f.track);
    assert.ok(Math.abs(+a[4].replace(',','.')-f.v3)<=.0051);
    assert.ok(Math.abs(+a[6].replace(',','.')-f.a50)<=.00051);
  }
  routes.push([c.name,c.id,f.track,f.weather,f.practice?'Sí':'No',f.a50,f.v3,f.b80,f.s80]);
 }
 for(const p of cases){
  const t=r[p.code];
  if(!t){assert(['turbo','hood'].includes(p.code));continue}
  assert.ok(Object.values(t).every(v=>Number.isFinite(v)&&v>0));
  assert.ok(t.b50<t.b80&&t.b80<t.b100&&t.a50<t.a80&&t.a80<t.a100);
  table.push([c.name,c.id,c.drive,p.group,p.code,p.title,p.detail,t.a50,t.a80,t.a100,t.v3,t.b50,t.b80,t.s80,t.b100,t.s100,t.edge,t.entry,t.back]);
 }
}
assert.equal(table.length,5927);
csv('Banco.csv',table);csv('Brasil.csv',routes);
console.log(table.length-1,'registros de banco y',routes.length-1,'de pista coinciden con la referencia.');
