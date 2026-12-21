import {pathToFileURL} from 'node:url';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Worker,workerData,isMainThread} from 'node:worker_threads';
const base=pathToFileURL(process.cwd()+'/').href;
const mod=k=>import(base+'src/'+k+'.js');
const {VEHICLES,SURFACES,WEATHER,PACES}=await mod('game-catalog');
const {playerCourses}=await mod('course-roster'),{Circuit}=await mod('circuit'),{stageType}=await mod('rally-stage');
const {TestPilot}=await mod('test-pilot'),{LapTracker,createDrive,scoringProgress}=await mod('rally-drive');
const {resolvePlayground}=await mod('playground'),{freeGrid}=await mod('driver-journey');
const {playerVehicle}=await mod('economy-config'),{carLevel,tyreCompounds}=await mod('car-progression');
const {FIXED_STEP:dt}=await mod('timing');
const {DriveModel}=await mod('physics');
const raw=fs.readFileSync(new URL('src/physics.js',base),'utf8');
const target="const traction=Math.min(1,(h.drive==='AWD'?1.25:this.rearLoad*1.9)*roadGrip);";
assert.ok(raw.includes(target));
const cand=raw.replaceAll("from './","from '"+base+"src/").replace(target,`
 const launchFactor=['dirt','gravel','mud'].includes(activeSurface)?Math.max(0,Math.min(1,(75-speed*3.6)/45)):0;
 const longitudinal=roadGrip+launchFactor*Math.max(0,Math.sqrt(roadGrip)-roadGrip);
 const traction=Math.min(1,(h.drive==='AWD'?1.25:this.rearLoad*1.9)*longitudinal);`);
const alt=await import('data:text/javascript;base64,'+Buffer.from(cand).toString('base64'));
DriveModel.prototype.stepHandling=alt.DriveModel.prototype.stepHandling;
const courses=playerCourses(),cars=Object.fromEntries(VEHICLES.map(v=>[v.id,v]));
const dir=fileURLToPath(new URL('.',import.meta.url));
const cache=new Map(),dec=(n,d=3)=>n==null?null:+n.toFixed(d);
function setup(trackId){
 if(cache.has(trackId))return cache.get(trackId);
 const p=resolvePlayground(freeGrid('fairwind',trackId),courses);
 assert.ok(!p.error&&p.settings.track.id===trackId);
 const track=p.settings.track,c=new Circuit(track),a={track,c,guide:new TestPilot(c)};
 cache.set(trackId,a);return a;
}
export function lap(id,tid,variant='stock',isLaunch=false){
 const {track,c,guide}=setup(tid);
 const car=cars[id];
 const tyres=['stock','rain','slick','offroad'].indexOf(variant);
 const kit=tyres>0?{tires:tyres}:null;
 const pro=variant==='pro',sport=variant==='sport',elite=variant==='elite';
 const level=elite?5:pro?3:sport?2:1,components=elite?[3,3,3,3]:pro?[2,1,0,0]:sport?[1,0,0,0]:[0,0,0,0];
 const v=playerVehicle(car,{vehicleId:id,eventId:'quick',mode:'race',level,cap:5,components},()=>kit);
 const drive=createDrive(c,v),clock=new LapTracker(0,track.pointToPoint),pilot=guide;
 pilot.reset();
 const weather=variant==='wet'?'rain':'clear',pace='normal',surface='track';
 let gearUp=0,b=0,off=0,steps=0,max=0,total=0,speed3=null,t50=null,t80=null,t100=null,peak3=0,ceiling=0,sumGrip=0,near=0,done=false,prev=0;
 const trace=[],surfaces={},old=drive.contactSurface;
 let here;
 drive.contactSurface=function(s,...args){
   const original=old.call(this,s,...args);
   here=variant==='topOnly'?{...original,speed:21}:variant==='gripOnly'?{...original,grip:9.5}:original;
   return here;
 };
 const profile=new Array(100).fill(null);let j=0;
 const stop=isLaunch?12:Math.min(720,Math.max(180,c.length/4.75));
 for(let i=0;i<stop/dt;i++){
  const cmd=isLaunch?{steer:0,brake:false,throttle:1}:pilot.input(dt,drive,{surface,weather,pace});
  here=null;
  drive.step(dt,cmd.steer,surface,weather,pace,cmd.brake,cmd.throttle??1);
  const speed=drive.speed*3.6,u=scoringProgress(drive);assert.ok(Number.isFinite(speed));
  if(here){
   const target=here.speed*v.speed*3.6;
   ceiling+=target;sumGrip+=here.grip;gearUp++;
   if(speed>=target*.95)near++;
   const code=String(here.speed);surfaces[code]=(surfaces[code]||0)+1;
  }
  const timeTo=t=>i*dt+dt*(t-prev)/(speed-prev);
  if(t50==null&&speed>=50)t50=timeTo(50);
  if(t80==null&&speed>=80)t80=timeTo(80);
  if(t100==null&&speed>=100)t100=timeTo(100);
  if(i<3/dt)peak3=Math.max(peak3,speed);
  if(i===3/dt-1)speed3=speed;
  if(cmd.brake)b++;
  if(drive.road.edgeDistance>0)off++;
  steps++;total+=speed;max=Math.max(speed,max);prev=speed;
  if(i%12===11&&i<6/dt)trace.push(Math.round(speed*10));
  if(!isLaunch){
   if(u<.5||j>0)while(j<100&&u>=(j+1)/100)profile[j++]=Math.round(speed);
   if(clock.step(dt,u)){done=true;break;}
  }else if(drive.distance>=80||drive.rally.offTime>.01||drive.recoveries||drive.edgeTouching){done=drive.distance>=80;break;}
 }
 const m=gearUp||1;
 return {id,tid,variant,done,t50:dec(t50),t80:dec(t80),t100:dec(t100),speed3:dec(speed3,2),peak:dec(max,2),mean:dec(total/steps,2),seconds:dec(done&&!isLaunch?clock.last:dt*steps),grip:dec(sumGrip/m),limit:dec(ceiling/m,2),near:dec(100*near/steps,1),brake:dec(100*b/steps,1),off:dec(100*off/steps,1),penalty:dec(drive.rally.penaltyTotal),surfaces,trace,profile:isLaunch?[]:profile,distance:dec(c.length,1)};
}
const sample=['fairwind','borough','apex','hakone','rosso','woking','sovereign','delta','dune','molsheim','coda','volt'];
const focus=['brasil-lama','world-sahara','brasil-costa','brasil-quedas','sahara-palmeral','sahara-macizo','sahara-cumbre'];
const ids=VEHICLES.map(v=>v.id).sort((a,b)=>(sample.includes(b)?1:0)-(sample.includes(a)?1:0));
const tracks=[...focus,...courses.map(t=>t.id).filter(t=>!focus.includes(t))];
if(!isMainThread){
 const {chunks,out}=workerData;
 const fd=fs.openSync(dir+out,'wx');
 for(const r of chunks){
   try{const row=lap(...r);fs.writeSync(fd,JSON.stringify(row)+'\n')}
   catch(e){console.error('Test failed',r,e.message);process.exit(2)}
 }
 fs.closeSync(fd);
}else if(process.argv[1]===fileURLToPath(import.meta.url)){
 const test=process.argv[2]||'check',n=Number(process.argv[3]||5);
 if(test==='check'){
  for(const tid of focus.slice(0,4))for(const start of [true,false]){
   const d=lap('fairwind',tid,'stock',start);
   console.log(tid,start,d.done,d.seconds,d.speed3,d.t50,d.t100,d.mean,d.peak,d.limit,d.grip,d.off,d.penalty);
  }
 }else{
  const todo=[];
  if(test==='tune'||test==='push'){
   for(const tid of focus.filter(t=>t.startsWith('brasil')))for(const id of ids)todo.push([id,tid,'tune',test==='push']);
  }else if(test==='full'||test==='launch'){
   for(const tid of tracks)for(const id of ids)todo.push([id,tid,'stock',test==='launch']);
  }else if(test==='kits'){
   for(const tid of tracks)for(const k of ['offroad','slick','rain','pro','elite','sport','wet'])for(const id of sample)todo.push([id,tid,k]);
  }else if(test==='split'){
   for(const tid of focus.filter(t=>t.startsWith('brasil')))for(const k of ['topOnly','gripOnly'])for(const id of ids)todo.push([id,tid,k]);
  }else throw Error(test);
  console.log('tasks',todo.length,'workers',n);
  await Promise.all(Array.from({length:n},(_,j)=>new Promise((ok,bad)=>{
    const w=new Worker(new URL(import.meta.url),{workerData:{chunks:todo.filter((r,i)=>i%n===j),out:test+j+'.ndjson'}});
    w.on('error',bad);w.on('exit',c=>c?bad(Error('worker '+j)):ok());
  })));
  console.log('ok',test,todo.length);
 }
}
