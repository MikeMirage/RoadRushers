import fs from "node:fs";
const read=k=>fs.readFileSync(new URL(k+".jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
const fixed=x=>+x.toFixed(3);
const mean=a=>fixed(a.reduce((s,v)=>s+v,0)/a.length);
const sum=a=>a.reduce((s,v)=>s+v,0);
const median=a=>{let x=a.slice().sort((a,b)=>a-b);return fixed((x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2)};
const win=a=>a.filter(r=>r.place===1).length;
import assert from 'node:assert/strict';
const report={};
const tracks=['fuji-lake','norway-eight'],variants=['current','points','pace'];
const sector=read('sector'),up=read('upgrades'),solo=read('solo'),street=read('street'),cars=read('catalogue');
assert.equal(sector.length,192);
const bykey=r=>[r.track,r.model,r.skill,r.seed].join(',');
const index=new Map(sector.map(s=>[bykey(s),s])),names=new Map(cars.map(s=>[s.id,s.name]));
const dist=(a,f)=>median(a.map(f));
const rates=a=>({n:a.length,wins:win(a),close1:a.filter(r=>Math.abs(r.margin)<=1).length,close3:a.filter(r=>Math.abs(r.margin)<=3).length,large:a.filter(r=>Math.abs(r.margin)>10).length,typical:dist(a,r=>Math.abs(r.margin)),touch:a.filter(r=>r.hits>0).length});
for(const track of tracks){
 const q=sector.filter(s=>s.track===track),a=q.filter(s=>s.model==='fairwind'),b=q.filter(s=>s.model==='apex');
 const result=report[track]={};
 result.sectors=[1,2,5,9].map(k=>dist(a,r=>r.time[k]-index.get(bykey({...r,model:'apex'})).time[k]));
 result.frontWins=[q,...[a,b]].map(t=>[t.length,t.filter(r=>(r.lead[1]>0)===(r.place===1)).length]);
 result.model={};
 for(const id of ['fairwind','apex']){
  const s=up.filter(r=>r.model===id&&r.track===track).map(r=>({...r,base:index.get(bykey(r))}));
  result.model[id]={};
  for(const kind of ['base','sport','sportFixed','pro','proFixed']){
   const arr=s.map(r=>r[kind]);
   result.model[id][kind]=[win(arr),dist(s,r=>r.base.time[9]-r[kind].time[9]),s.filter(r=>r.base.place===2&&r[kind].place===1).length,s.filter(r=>r.base.place===1&&r[kind].place===2).length];
  }
 }
 result.noTraffic=Object.fromEntries(solo.filter(r=>r.track===track&&r.skill==='club').map(r=>[r.k,[r.t100,r.time[1],r.time[9]].map(fixed)]));
 const set=read('field-'+track);
 assert.equal(set.length,128);assert.equal(new Set(set.map(bykey)).size,128);
 assert.equal(new Set(set.map(r=>r.seed)).size,16);
 const combos=['all','fairwind','apex','hakone','rosso','club','expert'];
 result.heldOut={};
 for(const tag of combos){
  let chosen=tag==='all'?set:set.filter(r=>r.model===tag||r.skill===tag);
  result.heldOut[tag]={};
  for(const k of variants){
    const v=chosen.map(r=>r[k]);
    assert.ok(v.every(r=>Number.isFinite(r.margin)));
    result.heldOut[tag][k]=rates(v);
  }
 }
 result.differentRivals=variants.map(k=>Object.fromEntries(['fairwind','apex','hakone','rosso'].map(id=>[id,new Set(set.filter(r=>r.model===id).map(r=>r[k].vs)).size])));
}
report.grid={};
for(const [key,sample] of [['starts',street],['distinct',[...new Map(street.map(r=>[r.key,r])).values()]]]){
 report.grid[key]={n:sample.length,asShipped:[],sameCar:[]};
 for(const mirror of [false,true])for(const g of [-.5,0,.5])report.grid[key][mirror?'sameCar':'asShipped'].push([2,1].map(k=>win(sample.map(r=>r.cases[[mirror,k,g].join('|')]))));
}
report.names=Object.fromEntries(['fairwind','apex','hakone','rosso'].map(id=>[id,names.get(id)]));report.prices=read('prices');
console.log(JSON.stringify(report,null,2));
