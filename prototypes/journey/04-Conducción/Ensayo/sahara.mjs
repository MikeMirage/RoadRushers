// Lanzar desde la raíz de la versión jugable que se desea medir.
import {lap} from './motor.mjs';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const {VEHICLES}=await import(pathToFileURL(resolve('src/game-catalog.js')));
const stages=['world-sahara','world-norway','brasil-lama','brasil-costa','brasil-quedas','iceland-valle','sweden-skog','iceland-aurora'];
const drivers=['fairwind','borough','apex'];
const run=()=>{
  const results=[];
  for(const tid of stages)for(const {id} of VEHICLES)results.push(lap(id,tid,'stock',true));
  for(const tid of stages)for(const id of drivers)results.push(lap(id,tid,'stock',false));
  return results;
};
const rows=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):run();
const starts=rows.filter(r=>!r.profile.length),laps=rows.filter(r=>r.profile.length);
assert.equal(starts.length,VEHICLES.length*stages.length);
assert.equal(laps.length,drivers.length*stages.length);
const list=readFileSync(new URL('../Mediciones.csv',import.meta.url),'utf8').trim().split(/\r?\n/);
const fields=list.shift().split(';');
const prev=new Map();
for(const line of list){
  const values=line.split(';').map(x=>x.replaceAll('"',''));
  const r=Object.fromEntries(fields.map((f,i)=>[f,values[i]]));
  if(r.variant==='stock')prev.set(r.id+' '+r.tid,r);
}
const fmt=x=>x==null?'':String(x).replace('.',',');
const csv=[['coche','id','ruta','salida_kmh_3s_anterior','salida_kmh_3s_nueva','0_50_s_anterior','0_50_s_nuevo','agarre_nuevo','objetivo_kmh_nuevo','punta_kmh_anterior','punta_kmh_nueva','tiempo_s_anterior','tiempo_s_nuevo','penalizacion_s_nueva'].join(';')];
let matched=0;
for(const r of starts){
  const old=prev.get(r.id+' '+r.tid);
  const timed=laps.find(x=>x.id===r.id&&x.tid===r.tid);
  if(r.tid.startsWith('brasil-')){
    const desert=starts.find(x=>x.id===r.id&&x.tid==='world-sahara');
    for(const k of ['speed3','t50','limit','grip']){
      assert.ok(Number.isFinite(r[k]),r.id);
      assert.equal(r[k],desert[k],r.id+' '+r.tid+' '+k);
    }
    matched++;
  }
  if(timed)assert.ok(timed.done,r.tid+' '+r.id);
  csv.push([old.coche,r.id,r.tid,old.kmh3,r.speed3,old.a50,r.t50,r.grip,r.limit,timed&&old.punta,timed?.peak,timed&&old.segundos,timed?.seconds,timed?.penalty].map(fmt).join(';'));
}
writeFileSync(new URL('../Comparativa.csv',import.meta.url),'\ufeff'+csv.join('\r\n')+'\r\n');
console.log({starts:starts.length,matched,laps:laps.length,penalties:laps.filter(x=>x.penalty!==0).length});
