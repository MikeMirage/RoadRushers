import {forestSites,forkOffset} from './sweden-stage.js';
import { SURFACES, WEATHER, PACES } from './config.js';
import { rallyDrivingSurface } from './rally-stage.js';
import { steeringTurnRate } from './physics.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const approach=(a,b,step)=>a+clamp(b-a,-step,step);

// These values affect decisions, never the car's physical capabilities.
export const AI_LEVELS={
  novice:{name:'Novato',reaction:.18,cornering:6.5,brakeMargin:15,precision:.88,passing:.7,defending:.28},
  club:{name:'Club',reaction:.12,cornering:17,brakeMargin:7,precision:1,passing:1,defending:.65},
  expert:{name:'Experto',reaction:.08,cornering:29,brakeMargin:3,precision:1.08,passing:1.25,defending:1},
};
export const aiLevel=id=>Object.hasOwn(AI_LEVELS,id)?id:'club';

export function gridLevels(count,difficulty,spread,random){
  const base=['novice','club','expert'].indexOf(aiLevel(difficulty));
  const levels=Array.from({length:count},(_,i)=>['novice','club','expert'][clamp(base+(spread==='uniform'?0:i%4===0?-1:i%4===3?1:0),0,2)]);
  for(let i=levels.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[levels[i],levels[j]]=[levels[j],levels[i]];}
  return levels;
}

/** Cached geometry shared by the grid. It contains no car state or shortcuts. */
export class RaceGuide {
  constructor(circuit){
    this.circuit=circuit;this.length=circuit.length;this.count=Math.max(240,Math.ceil(circuit.length/1.5));
    this.points=Array.from({length:this.count},(_,i)=>{
      const u=i/this.count,p=circuit.at(u),a=circuit.at(u-3/circuit.length),b=circuit.at(u+3/circuit.length);
      return {...p,width:circuit.widthAt(u),curvature:wrap(b.heading-a.heading)/6};
    });
  }
  at(u,offset=0){
    if(!this.circuit.closed&&(u<=0||u>=1-1/this.count)){
      const t=clamp(u,0,1),p=this.circuit.at(t,offset),extra=(u-t)*this.length;
      return {...p,x:p.x+extra*Math.sin(p.heading),z:p.z+extra*Math.cos(p.heading),
        curvature:0,width:this.circuit.widthAt(t)};
    }
    const f=((u%1+1)%1)*this.count,i=Math.floor(f),t=f-i,a=this.points[i%this.count],b=this.points[(i+1)%this.count];
    const heading=a.heading+wrap(b.heading-a.heading)*t,bank=a.bank+(b.bank-a.bank)*t;
    return {x:a.x+(b.x-a.x)*t+Math.cos(heading)*offset,z:a.z+(b.z-a.z)*t-Math.sin(heading)*offset,
      y:a.y+(b.y-a.y)*t+Math.tan(bank)*offset,heading,grade:a.grade+(b.grade-a.grade)*t,
      curvature:a.curvature+(b.curvature-a.curvature)*t,width:a.width+(b.width-a.width)*t};
  }
}

export function bodyWidth(car){return car.vehicle.bodyWidth??(car.vehicle.design?car.vehicle.design.width*2:car.vehicle.id==='coda'?1.6:1.9);}

export class RivalDriver {
  constructor(random,index,level,guide){
    this.gridIndex=index;
    this.level=aiLevel(level);this.profile=AI_LEVELS[this.level];this.guide=guide;
    this.interval=this.profile.reaction*(.94+random()*.12);this.confidence=.96+random()*.08;
    this.bias=(index%2?1:-1)*(.18+random()*.28);this.personality=random();
    this.reset(0);
  }
  reset(lane){
    this.timer=0;this.gridLane=lane;this.lane=lane;this.targetLane=lane;this.steerTarget=0;this.speedTarget=Infinity;this.braking=false;this.brakeTime=0;
    this.input={steer:0,brake:false};this.maneuver='cruise';this.maneuverTime=0;this.opponent=null;this.defendedAgainst=null;
  }
  traffic(racer,field){
    const car=racer.drive;
    const nearby=[];
    if(car.reviveLeft>0)return nearby;
    for(const other of field){
      const d=other.drive;
      if(other===racer||Math.abs(d.y-car.y)>=1.4)continue;
      let gap=d.road.progress-car.road.progress;
      if(this.guide.circuit.closed)gap-=Math.round(gap);
      else if(other.finishTime!=null)continue;
      if(d.reviveLeft>0||car.reviveOverlaps?.has(d))continue;
      gap*=this.guide.length;
      if(gap<=-25||gap>=40)continue;
      nearby.push({racer:other,gap,offset:d.road.offset,speed:d.vx*d.road.tx+d.vz*d.road.tz,
        lateral:d.vx*d.road.nx+d.vz*d.road.nz,width:bodyWidth(d)});
    }
    return nearby;
  }
  clearLane(lane,traffic,car,ignore){
    const clearance=bodyWidth(car)/2;
    return !traffic.some(t=>t.racer!==ignore&&[0,.55,1.1].some(seconds=>
      Math.abs(lane-t.offset-t.lateral*seconds)<clearance+t.width/2+.55&&Math.abs(t.gap+(t.speed-car.speed)*seconds)<5));
  }
  plan(racer,field,circuit,interaction,surface,weather,pace){
    const car=racer.drive,u=car.road.progress,v=car.speed,p=this.profile;
    const near=this.guide.at(u),look=this.guide.at(u+(8+v*.6)/circuit.length);
    let limit=near.width/2-bodyWidth(car)/2-.65;
    for(const d of [6,12,20])limit=Math.min(limit,this.guide.at(u+d/circuit.length).width/2-bodyWidth(car)/2-.65);
    if(circuit.layout&&interaction==='contact'&&[0,10,20,30,40].some(d=>Math.abs(this.guide.at(u+d/circuit.length).curvature)>.018)){
      limit=Math.min(limit,1.2);
    }
    limit=Math.max(.3,limit);
    const preferred=clamp(this.bias+Math.tanh(look.curvature*24)*Math.min(1,limit*.28),-limit,limit);
    const traffic=interaction==='contact'?this.traffic(racer,field):[];
    const front=traffic.filter(t=>t.gap>0&&t.gap<38&&Math.abs(t.offset-car.road.offset)<(t.width+bodyWidth(car))/2+.55).sort((a,b)=>a.gap-b.gap)[0];
    const behind=traffic.filter(t=>t.gap< -4.8&&t.gap> -16&&t.speed>v+.35).sort((a,b)=>b.gap-a.gap)[0];
    const opponent=traffic.find(t=>t.racer.id===this.opponent);
    if(this.maneuver==='pass'&&(!opponent||opponent.gap< -6||this.maneuverTime>6))this.maneuver='cruise';
    if(this.maneuver==='defend'&&this.maneuverTime>2.8&&(!opponent||opponent.gap< -17||opponent.gap>5))this.maneuver='cruise';
    if(this.defendedAgainst&&!traffic.some(t=>t.racer.id===this.defendedAgainst&&t.gap>-24&&t.gap<5))this.defendedAgainst=null;
    if(this.maneuver==='cruise'){
      this.targetLane=preferred;
      if(front&&front.gap<12+6*p.passing+Math.max(0,v-front.speed)*1.5&&(v>front.speed+.25||front.speed<14)){
        const separation=(bodyWidth(car)+front.width)/2+.8;
        const choices=[front.offset-separation,front.offset+separation].filter(lane=>Math.abs(lane)<=limit&&this.clearLane(lane,traffic,car,front.racer));
        choices.sort((a,b)=>Math.abs(a-car.road.offset)+Math.abs(a-preferred)*.4-Math.abs(b-car.road.offset)-Math.abs(b-preferred)*.4);
        if(choices.length){this.maneuver='pass';this.targetLane=choices[0];this.opponent=front.racer.id;this.maneuverTime=0;}
      }else if(behind&&this.defendedAgainst!==behind.racer.id&&this.personality<p.defending&&Math.abs(near.curvature)<.045){
        // One early move per attack. Hold the lane once a car draws alongside.
        const defend=clamp(Math.abs(look.curvature)>.012?Math.sign(look.curvature)*limit*.58:behind.offset,-limit,limit);
        if(this.clearLane(defend,traffic,car,behind.racer)){
          this.maneuver='defend';this.targetLane=defend;this.opponent=behind.racer.id;this.defendedAgainst=behind.racer.id;this.maneuverTime=0;
        }
      }
    }
    this.targetLane=clamp(this.targetLane,-limit,limit);
    // Keep the two queues apart while the back of a long grid launches.
    // Blend each car out by distance driven, including starts behind the line.
    const queued=field.length>=16&&interaction==='contact'?clamp((68-car.distance)/36,0,1):0;
    if(queued){
      const slot=clamp(this.gridLane,-limit,limit);
      this.targetLane+=(slot-this.targetLane)*queued;
    }
    // Never keep moving across a car that is already alongside.
    const overlap=traffic.find(t=>Math.abs(t.gap)<4.5&&Math.abs(t.offset-car.road.offset)<(t.width+bodyWidth(car))/2+.65&&
      (this.targetLane-car.road.offset)*(t.offset-car.road.offset)>0);
    if(overlap)this.targetLane=clamp(car.road.offset,-limit,limit);

    let speedLimit=Infinity;
    // Scan a full stopping distance at the current speed, including reaction and pressure build-up.
    // The Atlas switchbacks have no barrier or run-off. Reserve lateral grip
    // for braking on a descent, while leaving the long straights open.
    const exposed=car.rally?.type==='sand'&&circuit.config.pointToPoint&&car.vehicle.powertrain;
    const cornering=exposed?4.5+p.cornering*.14:
      car.vehicle.powertrain&&!car.rally?Math.min(p.cornering,6+p.cornering*.30):p.cornering;
    const peninsula=circuit.config.mallorca==='formentor';
    const horizon=Math.max(48,Math.min(220,v*v/(2*4)+v*(this.interval+.45)+p.brakeMargin));
    for(let d=0;d<=horizon;d+=4){
      const q=this.guide.at(u+d/circuit.length),surfaceId=rallyDrivingSurface(car.rally?.type,circuit.surfaceAt(u+d/circuit.length,surface)),s=SURFACES[surfaceId];
      const loose=['dirt','gravel'].includes(surfaceId)?car.vehicle.looseGrip:1;
      const grip=clamp(s.grip/9.5*car.vehicle.grip*loose,.18,1.2)*WEATHER[weather].grip;
      let cornerSpeed=Math.sqrt(cornering*this.confidence*grip/Math.max(.002,Math.abs(q.curvature)));
      // Reserve steering time before a tight change of direction.
      const tight=Math.abs(q.curvature)>.025;
      if(circuit.layout&&(tight||peninsula&&Math.abs(q.curvature)>.017)){
        const opposite=this.guide.at(u+(d+17)/circuit.length).curvature;
        const reversal=q.curvature*opposite;
        if(tight&&reversal<-.00065)cornerSpeed=Math.min(cornerSpeed,13);
        // Formentor's 39–51 m reverse bends change lock before the rear has
        // settled. Leave a steering reserve here, then reopen on the exit.
        else if(peninsula&&reversal<-.0004)cornerSpeed=Math.min(cornerSpeed,20);
      }
      if(Math.abs(q.grade)>.22)cornerSpeed=Math.min(cornerSpeed,15+p.precision*2);
      const cruise=s.speed*PACES[pace].speed*car.vehicle.speed;
      const safe=Math.min(cruise,cornerSpeed),brakingDistance=Math.max(0,d-p.brakeMargin-v*.18);
      speedLimit=Math.min(speedLimit,Math.sqrt(safe*safe+2*7*grip*brakingDistance));
    }
    let hazard=false;
    for(const t of traffic){
      const clearance=(bodyWidth(car)+t.width)/2+.45;
      if(t.gap>0&&Math.abs(t.offset-car.road.offset)<clearance&&(Math.abs(this.lane-t.offset)<clearance||t.gap<6)){
        const gap=Math.max(0,t.gap-5-v*.22+queued*(1.1+v*.135)),deceleration=5*WEATHER[weather].grip;
        speedLimit=Math.min(speedLimit,Math.sqrt(Math.max(0,t.speed)**2+2*deceleration*gap),Math.max(0,t.speed+(t.gap-4.6+queued*.71)*1.2));
        if(t.gap<4.8-queued*.78&&v>t.speed+.8)hazard=true;
      }
    }
    const lead=4.5+v*.36;
    let lane=this.lane,branchCurve=0;
    if(circuit.config.sweden){
      const m=u*circuit.length;
      const fork=forestSites(circuit).forks.find(f=>m+lead>=f.from&&m<f.to);
      if(fork&&(this.gridIndex+fork.id)%3===0){
        // A constant decision per driver and split avoids mid-island changes
        // when overtaking. Steer towards the physical branch, never teleport.
        const scale=Math.PI/(fork.to-fork.from),t=(m+lead-fork.from)*scale;
        const delta=forkOffset(fork,m+lead);
        lane=delta+lane*.52;
        branchCurve=2*fork.swing*scale*scale*Math.cos(2*t);
        speedLimit=Math.min(speedLimit,33);
      }
    }
    this.speedTarget=speedLimit;
    const aim=this.guide.at(u+lead/circuit.length,lane);
    const angle=Math.atan2(aim.x-car.x,aim.z-car.z),error=wrap(angle-car.heading);
    const trackSurface=rallyDrivingSurface(car.rally?.type,car.road.forest?.branch?car.road.forest.surface:circuit.surfaceAt(u,surface));
    const s=SURFACES[trackSurface],loose=['dirt','gravel'].includes(trackSurface)?car.vehicle.looseGrip:1;
    const grip=Math.max(.65,s.grip*car.vehicle.grip*loose*(1-car.drift*car.vehicle.drift))*WEATHER[weather].grip;
    const curvature=(near.curvature+aim.curvature)*.5+branchCurve;
    const noseLead=Math.atan(v*curvature/Math.max(1,grip));
    const yawFeed=curvature*v;
    const desiredYaw=yawFeed+wrap(error+noseLead)*2.5-(car.angularSpeed-yawFeed)*.7;
    const turn=steeringTurnRate(car.vehicle,v,circuit.surfaceAt(u,surface),car.grounded);
    this.steerTarget=clamp(-desiredYaw/turn,-1,1);
    // Braking may continue through a bend; all tire forces still come from DriveModel.
    if(this.braking){if(this.brakeTime>.24&&v<Math.max(.25,speedLimit-.65))this.braking=false;}
    else if(v>speedLimit+.7||hazard){this.braking=true;this.brakeTime=0;}
  }
  decide(dt,racer,field,circuit,interaction,surface,weather,pace='normal'){
    this.timer-=dt;this.maneuverTime+=dt;this.brakeTime+=dt;
    if(this.timer<=0){this.timer+=this.interval;this.plan(racer,field,circuit,interaction,surface,weather,pace);}
    const laneRate=this.maneuver==='cruise'?.8:1.35;
    this.lane=approach(this.lane,this.targetLane,laneRate*dt);
    // Bound wheel demand changes every physics tick, not just every AI decision.
    this.input.steer=approach(this.input.steer,this.steerTarget,2.1*dt);
    this.input.brake=this.braking;
    return this.input;
  }
}
