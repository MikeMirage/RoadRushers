import fs from "node:fs";
const read=k=>fs.readFileSync(new URL(k+".jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
const fixed=x=>+x.toFixed(3);
const mean=a=>fixed(a.reduce((s,v)=>s+v,0)/a.length);
const sum=a=>a.reduce((s,v)=>s+v,0);
const median=a=>{let x=a.slice().sort((a,b)=>a-b);return fixed((x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2)};
const win=a=>a.filter(r=>r.place===1).length;
import assert from 'node:assert/strict';
const data=read("validation16");
assert.equal(data.length,192);
assert.equal(new Set(data.map(r=>[r.track,r.model,r.skill,r.seed].join('-'))).size,192);
const measure=z=>({
 n:z.length,wins:win(z),gap:median(z.map(r=>Math.abs(r.margin))),median:median(z.map(r=>r.margin)),within3:z.filter(r=>Math.abs(r.margin)<=3).length,large:z.filter(r=>Math.abs(r.margin)>10).length,
 contact:z.filter(r=>r.hits>0).length,early:z.filter(r=>r.firstContact!=null&&r.firstContact<=5).length,leaderWins50:z.filter(r=>r.leading50===(r.place===1)).length,pass:z.filter(r=>!r.leading50&&r.place===1).length
});
const compare=(group,before,after)=>({fromLoss:group.filter(r=>r[before].place===2&&r[after].place===1).length,fromWin:group.filter(r=>r[before].place===1&&r[after].place===2).length,saved:median(group.map(r=>r[before].seconds-r[after].seconds))});
const out={};
for(const id of ['fairwind','sovereign']){
 const q=data.filter(r=>r.model===id);
 const o=out[id]={};
 for(const key of ['both','fuji-lake','norway-eight','club','novice','expert']){
  const subset=q.filter(r=>key==='both'||r.skill===key||r.track===key),t=o[key]={};
  for(const mode of ['actual','group','ghost',...id==='fairwind'?['mirrored','tuned']:[]])t[mode]=measure(subset.map(r=>r[mode]));
  if(id==='fairwind'){
   t.currentBenefit=compare(subset,'actual','mirrored');t.experimentalBenefit=compare(subset,'group','tuned');
  }
 }
}
for(const [m,q] of Object.entries(out))assert.equal(q.both.actual.n,96);
console.log(JSON.stringify(out,null,2));
