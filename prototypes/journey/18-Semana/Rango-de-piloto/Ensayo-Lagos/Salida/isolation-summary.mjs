import fs from "node:fs";
const read=k=>fs.readFileSync(new URL(k+".jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
const fixed=x=>+x.toFixed(3);
const mean=a=>fixed(a.reduce((s,v)=>s+v,0)/a.length);
const sum=a=>a.reduce((s,v)=>s+v,0);
const median=a=>{let x=a.slice().sort((a,b)=>a-b);return fixed((x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2)};
const win=a=>a.filter(r=>r.place===1).length;
import assert from 'node:assert/strict';
const q=read('isolated-upgrade'),out={};
assert.equal(q.length,96);
for(const key of ['all','fuji-lake','norway-eight','club','expert','novice']){
 const a=q.filter(v=>key==='all'||v.track===key||v.skill===key),data=out[key]={n:a.length};
 for(const v of ['actual','sport','sportFixed','pro','proFixed']){
  const w=win(a.map(r=>r[v]));
  const gain=a.filter(r=>r.actual.place===2&&r[v].place===1).length,loss=a.filter(r=>r.actual.place===1&&r[v].place===2).length;
  assert.equal(win(a.map(r=>r.actual))+gain-loss,w);
  data[v]={wins:w,fromLoss:gain,fromWin:loss,saved:median(a.map(r=>r.actual.seconds-r[v].seconds)),
    marginDelta:median(a.map(r=>r[v].margin-r.actual.margin)),faster:a.filter(r=>r[v].seconds<r.actual.seconds).length};
 }
}
console.log(JSON.stringify(out,null,2));
