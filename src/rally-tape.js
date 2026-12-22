import {reviveHidden} from './rally-stage.js';

// Replay data is presentation-only. No saved scores, controller input,
// or mutable references to the physics body are played back.
const fields=['reviveLeft','forestTime','damageTime','damageTravel','x','y','z','vx','vy','vz','groundY','pitch','roll','speed','steeringAngle',
  'wheelFL','wheelFR','wheelRL','wheelRR',
  'bodyRoll','bodyPitch','heave','brake','slip','steer','airTime','landing','impact'];
const trim=x=>Math.atan2(Math.sin(x),Math.cos(x));
const mix=(a,b,u)=>a+(b-a)*u;
function snapshot(drive){
  const p=drive.interpolated(1);
  const s=p.rollover;
  let rollover=null;
  if(s){
    const {points,angular,inverseI,q,prevQ,...lean}=s;
    rollover={...lean,q:q?.clone(),prevQ:prevQ?.clone()};
  }
  // Scraping and pan live on the fixed-step driver. Keep the impact ID and
  // strength from the same tick instead of interpolating across the onset.
  return {...p,rollover,wood:!!drive.road?.wood,edgePan:drive.edgePan,edgeScrape:drive.edgeScrape,
    edgeTouching:drive.edgeTouching,edgeImpact:drive.edgeImpact??p.edgeImpact,sink:p.sink?{...p.sink}:null,transmission:{...p.transmission}};
}
function interpolate(a,b,u){
  // Cut on a rescue. Travelling through the mountain would create false
  // tyre marks, damage and camera motion on the way back to the road.
  const pose={...a};
  if(a.offStage||b?.offStage||!b||a===b||u<=0||a.recovering!==b.recovering||b.reviveLeft>a.reviveLeft||
    Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>5){
    pose.reviveHidden=!a.offStage&&reviveHidden(a.reviveLeft);
    return pose;
  }
  pose.heading=a.heading+trim(b.heading-a.heading)*u;
  for(const key of fields)if(Number.isFinite(a[key])&&Number.isFinite(b[key]))pose[key]=mix(a[key],b[key],u);
  // Respect the current accessibility setting, even on a previously recorded lap.
  pose.reviveHidden=reviveHidden(pose.reviveLeft);
  const s=a.rollover,t=b.rollover;
  if(s&&t){
    const roll={...s,angle:mix(s.angle,t.angle,u),gap:mix(s.gap,t.gap,u)};
    if(s.q&&t.q)roll.q=s.q.clone().slerp(t.q,u);
    pose.rollover=roll;pose.rollAlpha=1;
  }
  if(a.sink&&b.sink)pose.sink={...a.sink,age:mix(a.sink.age,b.sink.age,u)};
  return pose;
}
export class RallyTape{
  constructor(){this.clear();}
  clear(){this.frames=[];this.duration=0;this.interval=1/24;}
  record(time,drive,rivals=[],force=false){
    const last=this.frames.at(-1);
    if(last&&(!force&&time<last.time+this.interval-1e-8||time<=last.time))return;
    // Bound memory on very long runs, preserving the start and finish.
    if(this.frames.length>=Math.floor(9600/Math.max(1,(rivals.length+1)/4))){
      this.frames=this.frames.filter((_,i)=>!(i%2));this.interval*=2;
    }
    this.frames.push({time,car:snapshot(drive),field:rivals.map(r=>r.livePose?{...r.livePose}:snapshot(r.drive))});
    this.duration=time;
  }
  sample(time,rivals=[]){
    const a=this.frames;
    if(!a.length)return null;
    let l=0,r=a.length;
    while(l+1<r){const i=(l+r)>>1;if(a[i].time<=time)l=i;else r=i;}
    const f=a[l],next=a[l+1],u=next?Math.max(0,(time-f.time)/(next.time-f.time)):0;
    rivals.forEach((r,i)=>{r.replayPose=interpolate(f.field[i],next?.field[i],u);});
    return interpolate(f.car,next?.car,u);
  }
}
