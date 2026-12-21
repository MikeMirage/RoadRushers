import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
const read=id=>fs.readFileSync(id+'.jsonl','utf8').trim().split('\n').map(JSON.parse);
const today=JSON.parse(fs.readFileSync('comparison.json','utf8'));
const f=read('control'),w=read('norway'),p=read('grid'),ref=read('paired');
const win=(a,k)=>a.filter(r=>r[k]===1).length;
const racers=[...new Set(f.map(v=>v.vehicleId))];
const controls=[];
assert.equal(ref.length,30);assert.equal(p.length,30);
assert.equal(w.length,96);assert.equal(f.length,96);
assert.equal(new Set(f.map(d=>d.seed)).size,12);
assert.ok(!ref.some(d=>f.some(y=>y.seed===d.a.seed)));
assert.equal(racers.length,4);
assert.deepEqual(f.map(r=>[r.vehicleId,r.skill,r.seed,r.vs]),w.map(r=>[r.vehicleId,r.skill,r.seed,r.vs]));
assert.deepEqual(ref.map(r=>[r.index,r.a.seed,r.skill,r.position]),p.map(r=>[r.index,r.seed,r.skill,r.base]));
assert.ok(ref.every(r=>r.a.vehicleId==='fairwind'));
for(const id of racers){
 const rows=f.filter(d=>d.vehicleId===id);
 const groups=[];
 for(const skill of ['club','expert']){
  const a=rows.filter(d=>d.skill===skill),b=w.filter(d=>d.vehicleId===id&&d.skill===skill);
  assert.equal(a.length,12);assert.equal(new Set(a.map(d=>d.seed)).size,12);
  groups.push({skill,fuji:win(a,'base'),half:win(a,'half'),quarter:win(a,'quarter'),mirror:win(a,'mirror'),north:win(b,'base')});
 }
 const sum=key=>groups[0][key]+groups[1][key];
 controls.push({id,name:rows[0].model,rating:rows[0].rating,groups,fuji:sum('fuji'),half:sum('half'),quarter:sum('quarter'),mirror:sum('mirror'),north:sum('north')});
}
const slots={n:p.length,wins:Object.fromEntries(['base','swap','mirror','mirrorSwap'].map(k=>[k,win(p,k)]))};
const pairedStats={raw:p.length,uniqueSeeds:new Set(p.map(d=>d.seed)).size,conditions:new Set(ref.map(r=>[r.a.seed,r.skill,r.a.level,r.a.components].join(','))).size};
const summary=today.summaries.map(s=>{
 const cohort=today.outcomes.filter(r=>r.rate===s.t&&today.ids.includes(r.id));
 return {...s,under:cohort.filter(v=>v.credits<v.fee).length,baseCredits:400*(2*s.wins-s.duels),rallies:cohort.reduce((t,r)=>t+r.finishes,0)};
});
const stats={build:'10c1e80f9e8d782fade970715fcca4e2c996a101',pairedStats,overall:today.overall,summary,slots,controls};
fs.writeFileSync('study.json',JSON.stringify(stats,null,2));
console.log(slots,pairedStats,controls.map(o=>[o.name,o.rating,o.fuji,o.half,o.quarter,o.mirror,o.north]));
const output=process.argv[2];if(output){
 fs.mkdirSync(output,{recursive:true});
 for(const file of ['study.json','comparison.json','weeks.jsonl','grid.jsonl','control.jsonl','norway.jsonl','aggregate.mjs','slots.mjs','fuji.mjs','control.mjs','norway.mjs','report.mjs'])fs.copyFileSync(file,path.join(output,file));
 fs.writeFileSync(path.join(output,'paired.jsonl'),ref.map(row=>{delete row.a.id;return JSON.stringify(row)}).join('\n')+'\n');
}
