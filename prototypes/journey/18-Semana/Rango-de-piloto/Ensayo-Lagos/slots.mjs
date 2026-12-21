import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const root=pathToFileURL(process.cwd()+'/src/').href;
let src=fs.readFileSync('docs/economy/first-week.mjs','utf8').replaceAll('../../src/',root);
function patch(needle,replace){
 if(src.split(needle).length!==2)throw Error(needle);src=src.replace(needle,()=>replace)
}
patch('function driveAttempt(a,skill){',`
import {AI_LEVELS} from '${root}race-driver.js';
export const lakeDuels=[];
const reference=AI_LEVELS.club;
function opponent(t){
 if(t===1)return reference;if(t===0)return AI_LEVELS.novice;
 const sample={...reference};
 for(const [k,v] of Object.entries(AI_LEVELS.novice))if(typeof v==='number')sample[k]=v+(reference[k]-v)*t;
 return sample;
}
export function driveAttempt(a,skill,rate=1){`);
patch('const key=[skill,','const key=[rate,skill,');
patch('const race=a.mode',`
  const tune=rate!==1;
  if(tune){
    if(a.eventId!=='duel-mediterranean'||a.trackId!=='fuji-lake'||a.difficulty!=='club'||rules.fieldLevels!=='uniform')throw Error(a.eventId+'/'+a.trackId+'/'+a.difficulty+'/'+rules.fieldLevels);
    AI_LEVELS.club=opponent(rate);
  }
  let race;
  try{race=a.mode`);
patch("leagueDuel:a.eventId.startsWith('duel-')}):null;",`leagueDuel:a.eventId.startsWith('duel-')}):null;}finally{AI_LEVELS.club=reference;}
  if(tune&&(race.rivals.length!==1||race.rivals[0].controller.profile.cornering!==opponent(rate).cornering||pilot.driver.profile!==AI_LEVELS[skill]))throw Error('Profile integrity');`);
patch('chooseShort=false}={})','chooseShort=false,rate=1}={})');
patch('const result=driveAttempt(a,skill);',`
  const lake=a.eventId==='duel-mediterranean';
  const change=lake&&a.trackId==='fuji-lake';
  const result=driveAttempt(a,skill,change?rate:1);`);
patch('const r=league.settle(a.id,result);',`
  if(lake&&rate===1)lakeDuels.push({index,skill,a:structuredClone(a),position:result.position});
  const r=league.settle(a.id,result);`);
patch('sessions.push({day,',`const top=s.opened.at(-1),entry=league.event('duel-'+top).fee;
    sessions.push({day,xp:s.xp,run:s.run?.eventId,paid:s.run?.paid,entry,`);
patch('new RaceSession(road,car,{...rules,vehiclePool:pool,seed:a.seed,','new RaceSession(road,car,{...rules,vehiclePool:pool,seed:a.seed,startPosition:a.startPosition,');
patch('const result={complete:true,position:', 'const result={vs:race?.rivals[0]?.drive.vehicle.id,slot:race?.player.slot,complete:true,position:');
try {
 const {playProfile,profiles,driveAttempt,lakeDuels}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));

 const dir=process.argv[2],sample=fs.readFileSync(dir+'/paired.jsonl','utf8').trim().split('\n').map(JSON.parse);
 assert.equal(sample.length,30);
 const tally={base:0,swap:0,mirror:0,mirrorSwap:0};
 for(const {index,skill,a,position} of sample){
  const data={index,skill,seed:a.seed,level:a.level};
  for(const k of Object.keys(tally)){
   const mirror=k.startsWith('mirror'),first=k.toLowerCase().endsWith('swap');
   const b={...a,startPosition:first?1:2,category:mirror?'same-model':a.category};
   const result=driveAttempt(b,skill,1);
   assert.equal(result.slot,first?0:1);
   if(k==='base'){assert.equal(result.position,position);data.rival=result.vs}
   if(mirror)assert.equal(result.vs,a.vehicleId);
   if(!mirror)assert.equal(result.vs,data.rival);
   if(result.position===1)tally[k]++;
   data[k]=result.position;
  }
  fs.appendFileSync(dir+'/grid.jsonl',JSON.stringify(data)+'\n');
 }
 console.log('GRID OK',tally);
}catch(e){console.error(e.message.slice(0,166),e.stack?.split('\n').slice(1,6).map(a=>a.slice(-131)));process.exitCode=1}
