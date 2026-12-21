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
try {
 const {playProfile,profiles,driveAttempt,lakeDuels}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 const indexes=profiles.map((_,i)=>i);
 const rates=[1,.75,.5,.25,0];
 const dir=process.argv[2];
 const write=(file,s)=>fs.appendFileSync(dir+'/'+file+'.jsonl',JSON.stringify(s)+'\n');
 for(const rate of rates){
  for(const i of indexes){
    const p=playProfile(i,{hardStop:true,rate});
    write('weeks',{rate,...p});
  }
  console.log('Rerun',rate,'completed',indexes.length,'pilots, baseline races',lakeDuels.length);
 }
 for(const r of lakeDuels.filter(d=>d.a.trackId==='fuji-lake')){
  const positions=rates.map(t=>driveAttempt(r.a,r.skill,t).position);
  assert.equal(positions[0],r.position);
  const oldNovice=driveAttempt({...r.a,difficulty:'novice'},r.skill).position;
  assert.equal(oldNovice,positions.at(-1));
  write('paired',{...r,positions});
 }
 console.log('PAIRED OK');
}catch(e){console.error(e.message.slice(0,185),e.stack?.split('\n').slice(1,7).map(a=>a.slice(-139)));process.exitCode=1}
