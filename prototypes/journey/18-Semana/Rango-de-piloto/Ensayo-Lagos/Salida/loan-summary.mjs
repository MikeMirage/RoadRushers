import fs from "node:fs";
const read=k=>fs.readFileSync(new URL(k+".jsonl",import.meta.url),"utf8").trim().split("\n").map(JSON.parse);
const fixed=x=>+x.toFixed(3);
const mean=a=>fixed(a.reduce((s,v)=>s+v,0)/a.length);
const sum=a=>a.reduce((s,v)=>s+v,0);
const median=a=>{let x=a.slice().sort((a,b)=>a-b);return fixed((x[Math.floor((x.length-1)/2)]+x[Math.ceil((x.length-1)/2)])/2)};
const win=a=>a.filter(r=>r.place===1).length;
import assert from 'node:assert/strict';
const all=read('loan-week'),pairs=read('loan-pairs'),grid=read('loan-grid'),lake='duel-mediterranean',release=read('week-baseline');
const week=k=>all.filter(r=>r.policy===k);
const group=new Set(week('base').filter(r=>r.log.some(v=>v.mode===lake)).map(v=>v.index));
const stats=a=>{
 const q=a.flatMap(r=>r.log),l=q.filter(v=>v.mode===lake),e=a.map(r=>r.sessions.at(-1));
 const z=e.filter(v=>v.credits<v.entry);
 const re=a.flatMap(r=>r.log.slice(r.log.findIndex(v=>v.mode===lake)).filter(v=>v.mode==='quick'));
 return {n:a.length,sessions:sum(a.map(r=>r.sessions.length)),starts:q.length,reached:a.filter(r=>r.first.final!=null).length,
  gold:a.filter(r=>r.first.gold!=null).length,finished:q.filter(v=>!v.interrupted).length,
  paid:l.filter(v=>v.fee===400).length,startsLake:l.length,wins:win(l),endsLake:l.filter(v=>!v.interrupted).length,pending:e.filter(v=>v.paid&&v.run===lake).length,
  cost:sum(l.map(v=>v.fee))-800*win(l),laterFree:re.length,below:z.length,belowNoPaid:z.filter(v=>!v.paid).length,cash:median(e.map(v=>v.credits)),desert:e.filter(v=>v.entry>=700).length};
};
assert.equal(pairs.length,grid.length);assert.equal(all.length,80);assert.equal(pairs.length,60);assert.equal(release.length,20);
const snap={};
for(const row of week('base')){const ref=release.find(v=>v.index===row.index);assert.deepEqual(row.log,ref.log);assert.deepEqual(row.sessions,ref.sessions)}
for(const k of ['base','both','fuji-lake','norway-eight']){
 const data=week(k),g=data.filter(r=>group.has(r.index));
 assert.equal(data.length,20);
 for(const r of data){
  const base=week('base').find(x=>x.index===r.index);
  const ix=base.log.findIndex(l=>l.mode===lake);
  assert.deepEqual(r.log.slice(0,ix===-1?undefined:ix),base.log.slice(0,ix===-1?undefined:ix));
  for(const l of r.log.filter(q=>q.mode===lake))assert.equal(l.car,k===l.track||k==='both'?'sovereign':'fairwind');
 }
 snap[k]={all:stats(data),focus:stats(g)};
 const s=snap[k].focus;assert.equal(s.paid,s.endsLake+s.pending);
}
const test=(g)=>{
 const metrics={n:g.length};
 for(const k of ['base','loan','sameRival','sameRivalHigh']){
  const a=g.map(x=>x[k]);metrics[k]=[win(a),median(a.map(t=>t.margin))];
 }
 metrics.winFromLoss=g.filter(v=>v.loan.place===1&&v.base.place===2).length;
 metrics.lossFromWin=g.filter(v=>v.loan.place===2&&v.base.place===1).length;
 metrics.timeSaved=median(g.map(r=>r.base.seconds-r.loan.seconds));
 return metrics;
};
snap.league=grouper(grid);snap.noRepeats=grouper([...new Map(grid.map(v=>[v.key,v])).values()]);
function grouper(rows){return Object.fromEntries(['all','fuji-lake','norway-eight'].map(k=>[k,test(rows.filter(r=>k==='all'||r.track===k))]))}
snap.scaled=pairs.filter(r=>r.own.vsLevel!==r.borrowed.vsLevel).length;
snap.individual=[...group].map(index=>[index,...['base','both'].map(k=>stats(week(k).filter(r=>r.index===index)))]);
console.log(JSON.stringify(snap,null,2));
