import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const root=pathToFileURL(process.cwd()+'/src/').href;
const mod=id=>import(root+id+'.js');
const {RaceSession,RaceProgress}=await mod('race');
const {RivalDriver,RaceGuide}=await mod('race-driver');
const {TestPilot}=await mod('test-pilot');
const {Circuit}=await mod('circuit');
const {FIXED_STEP:dt}=await mod('timing');
const {playerCourses}=await mod('course-roster');
const {freeGrid}=await mod('driver-journey');
const {resolvePlayground}=await mod('playground');
const {playerVehicle,upgradedVehicle}=await mod('economy-config');
const {carLevel}=await mod('car-progression');
const {fitsRange}=await mod('vehicle-regulations');
const courses=playerCourses();
export const read=id=>fs.readFileSync(new URL(id+'.jsonl',import.meta.url),'utf8').trim().split('\n').map(JSON.parse);
export function output(id){
 const file=new URL(id+'.jsonl',import.meta.url);
 fs.writeFileSync(file,'',{flag:'wx'});
 return d=>fs.appendFileSync(file,JSON.stringify(d)+'\n');
}
export const stock=(s,track='fuji-lake')=>({vehicleId:s.vehicleId,eventId:'duel-mediterranean',cap:3,level:1,category:'p2',mode:'race',count:2,trackId:track,laps:1,seed:s.seed,difficulty:'club',loan:false});
const round=x=>Number(x.toFixed(6));
const cache=new Map();
export function run(a,skill,{mirror=false,side=2,gap=-.5,reset='normal',contact=true,tune=base=>base,eligible=null,clockBoth=false}={}){
 assert.equal(a.eventId,'duel-mediterranean');
 assert.ok([1,2].includes(side));
 const category=mirror?'same-model':a.category;
 const key=[a.vehicleId,a.trackId,a.level,a.components,category,a.cap].join('|');
 if(!cache.has(key)){
  const built=resolvePlayground({...freeGrid(a.vehicleId,a.trackId),mode:a.mode,count:a.count,carCategory:category,laps:a.laps,difficulty:a.difficulty},courses);
  assert.ok(!built.error&&built.settings.vehicle.id===a.vehicleId);
  const {track,vehicle:base,raceRules:rules}=built.settings;
  const car=playerVehicle(base,a,()=>null),road=new Circuit(track),level=Math.min(a.level,a.cap);
  const pool=rules.vehiclePool.map(v=>upgradedVehicle(v,fitsRange(category,carLevel({levels:{[v.id]:level}},v))?level:1,a.cap));
  cache.set(key,{car,road,rules,pool});
 }
 const {car,road,rules,pool}=cache.get(key);
 const pilot=new TestPilot(road);
 pilot.driver=new RivalDriver(()=>.5,0,skill,new RaceGuide(road));pilot.reset();
 const field=eligible?pool.filter(v=>eligible.has(v.id)):pool;
 assert.ok(field.length);
 const race=new RaceSession(road,tune(car),{...rules,vehiclePool:field,seed:a.seed,leagueDuel:true,startPosition:side,interaction:contact?'contact':'ghost'});
 assert.equal(race.player.slot+1,side);
 const rival=race.rivals[0],me=race.player;
 if(mirror)assert.equal(rival.drive.vehicle.id,me.drive.vehicle.id);
 const length=road.length,midpoint=road.config.pointToPoint?-.25:3.25;
 for(const r of race.racers){
  // Keep a fixed midpoint. A positive gap puts the player closer to the timing line.
  const behind=midpoint+(r.isPlayer?-1:1)*gap/2;
  const u=road.closed?((1-behind/length)%1+1)%1:-behind/length;
  if((side===2&&gap===-.5)||(side===1&&gap===.5)){
   assert.equal(r.tracker.previous+0,u+0);assert.equal(r.tracker.absolute+0,-behind/length+0);
  }
  const lane=(r.slot%2?1:-1)*Math.min(2.4,road.widthAt(u)*.23);
  r.drive.reset(road,u,lane);
  r.tracker=new RaceProgress(u,behind,length);
  r.controller?.reset(lane);
  if(r.isPlayer&&reset==='lane')pilot.driver.reset(lane);
 }
 const ahead=round((me.tracker.absolute-rival.tracker.absolute)*length);assert.equal(ahead+0,gap+0);
 const start=midpoint-gap/2,marks=[-start+25,-start+50,...Array.from({length:8},(_,i)=>(i+1)*length/8)];
 const time=[],kmh=[],lead=[],contactCounts=[];
 let t50=null,t100=null,firstContact=null,hits=0,wasColliding=false;
 const drive=me.drive;
 for(let t=0;t<600/dt;t++){
  const before=me.tracker.absolute*length,s0=drive.speed*3.6,old=race.contacts;
  const input=pilot.input(dt,drive,{race});
  if(process.argv.includes('--trace')&&[0,120,1200,6000,20000].includes(t))console.log('at',t,'side',side,gap,mirror,round(drive.speed),round(me.tracker.absolute),round(drive.road.offset),me.tracker.nextGate,me.tracker.previous);
  const done=race.step(dt,input,'track','clear','normal');
  const current=me.tracker.absolute*length,s1=drive.speed*3.6;
  const now=race.contacts>old;
  if(now&&!wasColliding){hits++;firstContact??=round(race.elapsed)}
  wasColliding=now;
  if(t50===null&&s1>=50)t50=round(race.elapsed-dt+dt*(50-s0)/(s1-s0));
  if(t100===null&&s1>=100)t100=round(race.elapsed-dt+dt*(100-s0)/(s1-s0));
  for(const [i,x] of marks.entries()){
   if(time[i]!==undefined||current+1e-7<x||before>=x||current<=before)continue;
   const f=(x-before)/(current-before);
   time[i]=round(race.elapsed-dt+dt*f);kmh[i]=round(s0+f*(s1-s0));
   lead[i]=round(current-rival.tracker.absolute*length);contactCounts[i]=hits;
  }
  if(done){
   assert.equal(time.filter(t=>t!=null).length,10);assert.ok(Math.abs(time[9]-me.finishTime)<.00001);
   let margin=null;
   if(clockBoth){
    if(rival.finishTime==null)for(const _ of race.finishRivals()){}
    if(Number.isFinite(rival.finishTime))margin=round(rival.finishTime-me.finishTime);
   }
   return {rival:rival.drive.vehicle.id,...(clockBoth?{margin,rivalName:rival.name}:{}),slot:me.slot+1,gap,length:round(length),place:race.position,time,kmh,lead,contactCounts,t50,t100,hits,firstContact,penalty:drive.rally?.penaltyTotal??0};
  }
 }
 throw Error('Timeout '+JSON.stringify({dt,side,gap,mirror,track:a.trackId,rival:rival.drive.vehicle.id,time,len:road.length,now:race.elapsed,drive:[drive.x,drive.z,drive.speed,drive.rally?.progress],tracker:me.tracker,contacts:hits}).slice(0,1049));
}
