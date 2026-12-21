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
patch("const result={complete:true,position:", "const result={vs:race?.rivals[0]?.drive.vehicle.id,complete:true,position:");
try {
 const {playProfile,profiles,driveAttempt,lakeDuels}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));

 const dir=process.argv[2];
 const {League,duelTrack,raceSeed}=await import(root+'league.js');
 const {VEHICLES}=await import(root+'game-catalog.js');
 const {eligibleScore,garageScore}=await import(root+'vehicle-regulations.js');
 const e=new League({getItem(){return null},setItem(){}}).event('duel-mediterranean');
 const model=id=>VEHICLES.find(v=>v.id===id);
 const previous=new Map();
 for(const vehicleId of ['fairwind','apex','hakone','rosso']){
  const v=model(vehicleId);assert.ok(eligibleScore(null,v,e.category));
  for(const skill of ['club','expert']){
   const wins={base:0,half:0,quarter:0,mirror:0};
   for(let k=0;k<12;k++){
    const s={stats:{races:100+k*2}};
    const a={vehicleId,eventId:e.id,cap:e.cap,level:1,category:e.category,mode:'race',count:2,trackId:duelTrack(s,e),laps:e.laps,seed:raceSeed(s,e),difficulty:'club',loan:false};
    assert.equal(a.trackId,'fuji-lake');
    const row={skill,vehicleId,model:v.name,rating:garageScore(null,v),seed:a.seed};
    for(const [key,val] of Object.entries({base:1,half:.5,quarter:.25,mirror:1})){
     const match=key==='mirror';
     const result=driveAttempt(match?{...a,category:'same-model'}:a,skill,val);
     if(match)assert.equal(result.vs,vehicleId);
     else if(previous.has(a.seed))assert.equal(result.vs,previous.get(a.seed));
     else previous.set(a.seed,result.vs);
     if(!match){row.vs=result.vs;row.ratingVs=garageScore(null,model(row.vs));}
     row[key]=result.position;if(result.position===1)wins[key]++;
    }
    fs.appendFileSync(dir+'/control.jsonl',JSON.stringify(row)+'\n');
   }
   console.log(vehicleId,skill,wins);
  }
 }
 console.log('CONTROL OK',previous.size);
}catch(e){console.error(e.message.slice(0,166),e.stack?.split('\n').slice(1,6).map(a=>a.slice(-131)));process.exitCode=1}
