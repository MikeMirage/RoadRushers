import fs from "node:fs";
const read=k=>fs.readFileSync(new URL(k+".jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
const fixed=x=>+x.toFixed(3);
const mean=a=>fixed(a.reduce((s,v)=>s+v,0)/a.length);
const sum=a=>a.reduce((s,v)=>s+v,0);
const median=a=>{let x=a.slice().sort((a,b)=>a-b);return fixed((x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2)};
const win=a=>a.filter(r=>r.place===1).length;
import assert from 'node:assert/strict';
const a=read('loan-pools'),g=read('loan-grid'),p=read('loan-pairs');
assert.equal(a.length,60);
for(const [i,row] of a.entries()){
 assert.equal(row.key,g[i].key);
 assert.equal(row.seed,p[i].seed);
 row.stock={own:g[i].sameRival,loan:g[i].loan};row.normal={own:g[i].base,loan:g[i].loan};row.level=p[i].own.level;
}
function calculate(z){
 const r={n:z.length};
 for(const variant of ['normal','stock','points8','pace8','pace16']){
  const out={};
  for(const car of ['own','loan']){
   const pool=z.map(s=>s[variant][car]);
   out[car]={wins:win(pool),timeGap:median(pool.map(o=>Math.abs(o.margin))),within3:pool.filter(o=>Math.abs(o.margin)<=3).length,over10:pool.filter(o=>Math.abs(o.margin)>10).length};
   if(pool.every(q=>q.hits!=null))out[car].contact=pool.filter(q=>q.hits>0).length;
  }
  const subset=z.filter(s=>s.level>1&&s[variant].ownStock).map(s=>s[variant]);
  if(subset.length)out.upgrade={n:subset.length,base:win(subset.map(s=>s.ownStock)),tuned:win(subset.map(s=>s.own)),faster:subset.filter(s=>s.own.seconds<s.ownStock.seconds).length,becameWin:subset.filter(s=>s.ownStock.place===2&&s.own.place===1).length,becameLoss:subset.filter(s=>s.ownStock.place===1&&s.own.place===2).length,saved:median(subset.map(s=>s.ownStock.seconds-s.own.seconds))};
  r[variant]=out;
 }
 return r;
}
const outcome={};
for(const [key,sample] of [['all',a],['unique',[...new Map(a.map(s=>[s.key,s])).values()]]]){
 const o=outcome[key]={};
 for(const filter of ['both','fuji-lake','norway-eight','club','novice','expert'])o[filter]=calculate(sample.filter(r=>filter==='both'||r.track===filter||r.skill===filter));
}
console.log(JSON.stringify(outcome,null,2));
