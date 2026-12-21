import {prepararPrueba} from '../02-Garaje/garaje.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir=process.argv[2]+'/';
const read=n=>fs.readdirSync(dir).filter(f=>f.startsWith(n)&&f.endsWith('.ndjson')).flatMap(f=>fs.readFileSync(dir+f,'utf8').trim().split('\n').map(JSON.parse));
const rounds=[...read('kits'),...read('full')];
const contact=read('ground');
assert.equal(contact.length,276);
const marks=[];
const variants=['stock','rain','slick','offroad'],labels=['Serie','Lluvia','Slick','Offroad'];
for(const r of contact){
 const {id,tid,freq:{dry,wet,loose}}=r;
 const runs=variants.map(k=>rounds.find(s=>s.id===id&&s.tid===tid&&s.variant===k));
 assert(runs.every(r=>r.done));
 const times=runs.map(r=>r.seconds);
 assert.equal(times[0],r.seconds);
 const sum=dry+wet+loose;
 const t=prepararPrueba({owned:[id],equipment:{[id]:['tires=1','tires=2','tires=3']}},id,{tramos:[{surface:'asphalt',peso:dry},{surface:'asphalt',wet:true,peso:wet},{surface:'gravel',peso:loose}]});
 const k=t.kit.tires,best=Math.min(...times);
 marks.push({id,tid,seco:+(100*dry/sum).toFixed(2),mojado:+(100*wet/sum).toFixed(2),suelto:+(100*loose/sum).toFixed(2),elegido:labels[k],mejor:labels[times.indexOf(best)],mejor_s:best,auto_s:times[k],serie_s:times[0],perdida_pct:+(100*(times[k]/best-1)).toFixed(3)});
}
console.log('Casos',marks.length,'Mejor o empate', marks.filter(m=>m.auto_s===m.mejor_s).length,'Más de un 1% de pérdida',marks.filter(m=>m.perdida_pct>1).length,'Peor >1s que serie',marks.filter(m=>m.auto_s>m.serie_s+1).length);
console.log(marks.filter(m=>m.id==='fairwind'&&['fuji-pass','brasil-lama','world-sahara'].includes(m.tid)));
const keys=Object.keys(marks[0]);fs.writeFileSync(new URL('Contacto.csv',import.meta.url),'\ufeff'+[keys.join(';'),...marks.map(m=>keys.map(k=>String(m[k]).replace('.',',')).join(';'))].join('\r\n')+'\r\n');fs.writeFileSync(dir+'contacto.json',JSON.stringify(marks));
