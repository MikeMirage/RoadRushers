import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=name=>fs.existsSync(name+'.jsonl')?fs.readFileSync(name+'.jsonl','utf8').trim().split('\n').filter(Boolean).map(r=>JSON.parse(r)):[];
const weeks=read('weeks'),paired=read('paired');
const rateList=[1,.75,.5,.25,0];
const outcomes=weeks.map(w=>{
 const end=w.sessions.at(-1),done=w.log.filter(r=>!r.interrupted);
 const lakes=done.filter(r=>r.mode==='duel-mediterranean'),fuji=lakes.filter(r=>r.track==='fuji-lake'),eight=lakes.filter(r=>r.track==='norway-eight');
 const wins=a=>a.filter(r=>r.place===1).length;
 let worst=0,current=0;
 for(const {place} of lakes){current=place===1?0:current+1;worst=Math.max(current,worst)}
 const due=end.credits<end.entry&&!(end.run==='duel-'+end.league&&end.paid);
 return {id:w.index,profile:w.name,skill:w.skill,rate:w.rate,visits:w.sessions.length,starts:w.log.length,finishes:done.length,final:w.first.final!=null,gold:w.first.gold!=null,cars:end.cars,xp:end.xp,credits:end.credits,league:end.league,paid:end.paid,fee:end.entry,due,endEvent:end.run,worst,fujiWins:wins(fuji),fuji:fuji.length,northWins:wins(eight),north:eight.length,wins:wins(lakes),games:lakes.length,quick:done.filter(r=>r.mode==='quick').length};
});
const base=outcomes.filter(r=>r.rate===1);
const ids=base.filter(r=>r.games>0).map(r=>r.id);
const add=(a,k)=>a.reduce((s,r)=>s+Number(r[k]),0);
const summaries=[];
for(const [i,t] of rateList.entries()){
 const all=outcomes.filter(r=>r.rate===t);
 if(all.length!==20)continue;
 const a=all.filter(r=>ids.includes(r.id)),total=k=>add(a,k);
 assert.equal(a.length,ids.length);
 const summary={t,pilots:a.length,duels:total('games'),wins:total('wins'),fujiWins:total('fujiWins'),fuji:total('fuji'),northWins:total('northWins'),north:total('north'),worst:Math.max(...a.map(r=>r.worst)),streaks:a.filter(r=>r.worst>=5).length,quick:total('quick'),due:total('due'),credits:total('credits'),cars:total('cars'),final:total('final'),desert:a.filter(r=>r.league==='desert').length,pairedWins:paired.filter(p=>p.positions[i]===1).length,paired:paired.length};
 summaries.push(summary);console.log('Summary',JSON.stringify(summary));
}
const overall={visits:add(base,'visits'),starts:add(base,'starts'),finishes:add(base,'finishes'),final:add(base,'final'),gold:add(base,'gold'),due:add(base,'due'),rank:base.filter(r=>r.xp>=400).length,models:weeks[0]?.models};
console.log('Base',base.length,overall,'Affected',ids);
if(summaries.length===5&&paired.length){
 assert.equal(summaries[0].fuji,paired.length);assert.equal(summaries[0].fujiWins,summaries[0].pairedWins);
 for(const t of rateList)for(const w of weeks.filter(p=>p.rate===t&&!ids.includes(p.index))){
  const b=weeks.find(p=>p.rate===1&&p.index===w.index);
  assert.deepEqual(w.log,b.log);
 }
 fs.writeFileSync('comparison.json',JSON.stringify({overall,ids,summaries,outcomes,paired:paired.map(p=>({id:p.index,model:p.a.vehicleId,opponentSeed:p.a.seed,skill:p.skill,positions:p.positions}))},null,2));
 console.log('CHECKS PASSED');
}
