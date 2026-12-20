import {FIXED_STEP} from './timing.js';
import {scoringProgress} from './rally-drive.js';

export const START_INTERVAL=15;
const hz=15,stepFrames=Math.round(1/(hz*FIXED_STEP)),block=256;
const keys=['x','y','z','heading','vx','vy','speed','pitch','roll','bodyPitch','bodyRoll',
  'heave','steeringAngle','brake','slip','groundY','progress','airTime','packed'];
const stride=keys.length+1;

// One pass through the real fixed-step controller per rival. Non-contact runs
// are independent, so we can solve a little ahead and sample the SAME run at
// two times: time on the road for rendering, net time for the live standings.
// Store compact samples, with no second rig, input recording or reroll.
class PaceRun{
  constructor(rival){
    this.r=rival;
    this.frames=0;this.steps=0;this.blocks=[];this.done=false;
    this.capture();
  }
  capture(){
    const n=this.frames++,k=(n%block)*stride;
    if(k===0)this.blocks.push(new Float32Array(block*stride));
    const data=this.blocks.at(-1),pose=this.r.drive.interpolated(1);
    for(let i=0;i<keys.length;i++)data[k+i]=pose[keys[i]]??0;
    data[k+keys.length]=this.r.tracker.absolute;
  }
  sample(t,pose){
    const f=Math.max(0,t*hz),a=Math.min(Math.floor(f),this.frames-1),b=Math.min(a+1,this.frames-1);
    const A=this.blocks[Math.floor(a/block)],B=this.blocks[Math.floor(b/block)];
    const x=(a%block)*stride,y=(b%block)*stride;
    const u=Math.abs(A[x]-B[y])+Math.abs(A[x+2]-B[y+2])>9?0:Math.min(1,f-a);
    if(pose){
      for(let i=0;i<keys.length;i++){
        let delta=B[y+i]-A[x+i];
        if(keys[i]==='heading')delta=Math.atan2(Math.sin(delta),Math.cos(delta));
        if(keys[i]==='progress')delta-=Math.round(delta);
        pose[keys[i]]=A[x+i]+u*delta;
      }
      pose.braking=pose.brake>.01;pose.grounded=pose.airTime===0;
    }
    return A[x+keys.length]+u*(B[y+keys.length]-A[x+keys.length]);
  }
  advance(target,circuit,surface,weather,pace){
    const r=this.r,car=r.drive;
    // Stop a stranded AI rather than storing an unbounded timeline.
    while(!this.done&&this.steps<Math.min(Math.round(target/FIXED_STEP),720/FIXED_STEP)){
      const input=r.controller.decide(FIXED_STEP,r,[r],circuit,'ghost',surface,weather,pace);
      car.step(FIXED_STEP,input.steer,surface,weather,pace,input.brake,input.throttle??1);
      r.tracker.rewind(car);
      const t=++this.steps*FIXED_STEP;
      if(r.tracker.step(FIXED_STEP,scoringProgress(car),t,1)){
        this.done=true;
        r.finishTime=r.tracker.finishTime;
      }
      if(this.steps%stepFrames===0||this.done)this.capture();
    }
  }
  tick(t,circuit,surface,weather,pace){
    const r=this.r,roadTime=t-r.startAt;
    this.advance(Math.max(roadTime+.08,t*2),circuit,surface,weather,pace);
    r.netDistance=this.sample(t);
    r.livePose.offStage=roadTime< -1e-7||roadTime>=(r.finishTime??720);
    if(!r.livePose.offStage)this.sample(roadTime,r.livePose);
  }
}

export function setupInterval(race){
  for(const [i,r] of race.rivals.entries()){
    r.startAt=(i<2?i-2:i-1)*START_INTERVAL;
    delete r.replayPose;
    r.livePose={};r.run=new PaceRun(r);
    r.run.tick(0,race.circuit,'track',race.circuit.config.weather,'normal');
  }
  race.player.startAt=0;
  race.player.netDistance=0;
}

export function stepInterval(race,dt,input,surface,weather,pace){
  const p=race.player,car=p.drive;
  car.step(dt,input.steer,surface,weather,pace,input.brake,input.throttle??1);
  p.tracker.rewind(car);
  const crossed=p.tracker.step(dt,scoringProgress(car),race.elapsed,1);
  p.netDistance=p.tracker.absolute;
  for(const rival of race.rivals)rival.run.tick(race.elapsed,race.circuit,surface,weather,pace);
  if(crossed){
    p.finishTime=p.tracker.finishTime;
    race.finished=true;
    race.finishers=intervalOrder(race).filter(r=>r.finishTime!=null);
    race.finishers.forEach((r,i)=>{r.place=i+1;});
  }
  return crossed;
}

export function intervalOrder(race){
  const net=r=>r.finishTime!=null&&(race.finished||r.finishTime<=race.elapsed)?r.finishTime:Infinity;
  return [...race.racers].sort((a,b)=>net(a)-net(b)||b.netDistance-a.netDistance||a.startAt-b.startAt);
}
