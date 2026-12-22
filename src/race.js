import {FIXED_STEP} from './timing.js';
import {setupInterval,stepInterval,intervalOrder} from './rally-qualifying.js';
import {edgeRadius} from './edge-contact.js';
import { createDrive,scoringProgress } from './rally-drive.js';
import { Circuit } from './circuit.js';
import { RivalDriver,RaceGuide,aiLevel,gridLevels } from './race-driver.js';
import {rivalPilots} from './rival-identity.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const progressDelta=(a,b)=>{let d=a-b;if(d<-.5)d++;if(d>.5)d--;return d;};
// Only the local Developer picker exposes extended grids. Other modes keep
// their own rules and saved player counts.
export const trialFields=Object.freeze([3,7,11,15]);
const validGridSizes=trialFields.map(n=>n+1);
const gridSize=count=>Number.isInteger(count)&&count>16?16:count===2||validGridSizes.includes(count)?count:12;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};

export function makeRaceTrack(base,width='original') {
  base=base.raceBaseConfig||base;
  const actual=width==='original'?base.width:Number(width);
  const config={...base,id:`${base.id}.grid-w${actual}`,width:actual,raceBaseId:base.id,raceBaseConfig:base};
  const circuit=new Circuit(config);
  let error=circuit.layout?.errors[0]||null,minWidth=Infinity,maxWidth=0;
  for(let i=0;i<circuit.count;i++){
    const u=i/circuit.count,w=circuit.widthAt(u);minWidth=Math.min(minWidth,w);maxWidth=Math.max(maxWidth,w);
    const a=circuit.at((i-1)/circuit.count),b=circuit.at((i+1)/circuit.count),angle=Math.abs(wrap(b.heading-a.heading));
    if(circuit.length*2/circuit.count/Math.max(angle,1e-7)<w/2+.7)error='Este ancho doblaría el borde interior de una curva. Elige uno menor.';
  }
  return {config,circuit,error,warnings:circuit.layout?.warnings||[],minWidth,maxWidth};
}

/** Ordered eighth-lap gates, starting behind the line on a real staggered grid. */
export class RaceProgress {
  constructor(raw,behind,length){this.previous=raw;this.absolute=-behind/length;this.nextGate=behind>0?0:1;this.completed=0;this.finishTime=null;this.wrongWay=false;this.lapTimes=[];this.lapStartedAt=0;}
  rewind(car){
    if(!car.respawned||car.rally?.respawn)return;
    this.absolute-=car.recoveryRewind;this.previous=car.road.progress;
    this.nextGate=Math.max(this.completed*8+1,Math.min(this.nextGate,Math.floor(this.absolute*8)+1));
  }
  step(dt,raw,elapsed,laps){
    const delta=progressDelta(raw,this.previous);this.previous=raw;this.wrongWay=delta<-.00008;
    if(Math.abs(delta)>.04)return false;
    const before=this.absolute;this.absolute+=delta;
    if(delta<=0||this.finishTime!=null)return false;
    while(this.absolute+1e-10>=this.nextGate/8&&before<this.nextGate/8){
      const gate=this.nextGate++;
      const crossing=elapsed-dt+dt*clamp((gate/8-before)/delta,0,1);
      if(gate>0&&gate%8===0){this.completed=gate/8;this.lapTimes.push(crossing-this.lapStartedAt);this.lapStartedAt=crossing;}
      if(gate===laps*8){this.finishTime=crossing;return true;}
    }
    return false;
  }
  lapNumber(total){return Math.min(total,this.completed+1);}
}


function capsule(car) {
  const width=car.vehicle.bodyWidth??(car.vehicle.design?car.vehicle.design.width*2:car.vehicle.id==='coda'?1.6:1.9);
  const length=car.vehicle.bodyLength??(car.vehicle.design?car.vehicle.design.halfLength*2:car.vehicle.id==='coda'?3:3.35);
  const radius=width/2,half=Math.max(.1,length/2-radius);
  const fx=Math.sin(car.heading),fz=Math.cos(car.heading);
  const invMass=1/(car.vehicle.handling?.mass||1400);
  return {x:car.x-fx*half,z:car.z-fz*half,dx:fx*half*2,dz:fz*half*2,radius,
    invMass,invInertia:12*invMass/(length*length+width*width)};
}

function pushCar(car,body,nx,nz,arm,impulse){
  const dv=impulse*body.invMass;
  car.vx+=nx*dv;car.vz+=nz*dv;
  const yaw=arm*impulse*body.invInertia;
  car.angularSpeed+=clamp(yaw,-2.3,2.3);
  // Tyres briefly slide under a sideways shove. A square bumper hit
  // transfers speed without destabilising the steering.
  const side=Math.abs(dv*(nx*Math.cos(car.heading)-nz*Math.sin(car.heading)));
  car.contactSlip=Math.max(car.contactSlip||0,clamp((side+Math.abs(yaw)*.65-.3)/3.25,0,1));
}

// Clear both references on actual separation, including a change of bridge deck.
function separatePair(a,b){
  if(!a.reviveOverlaps?.has(b))return;
  a.reviveOverlaps.delete(b);
  b.reviveOverlaps.delete(a);
}

/** Dissipative capsule contacts, isolated by bridge deck. */
export function resolveCarContacts(racers,circuit,iterations=3) {
  let contacts=0;
  for(let iteration=0;iteration<iterations;iteration++)for(let i=0;i<racers.length;i++)for(let j=i+1;j<racers.length;j++){
    const a=racers[i].drive,b=racers[j].drive;
    if(Math.abs(a.x-b.x)>5||Math.abs(a.z-b.z)>5||Math.abs(a.y-b.y)>1.4){separatePair(a,b);continue;}
    if(racers[i].finishTime!=null||racers[j].finishTime!=null)continue;
    if(a.rally?.sink||b.rally?.sink||a.rally?.roll||b.rally?.roll){separatePair(a,b);continue;}
    const p=capsule(a),q=capsule(b),rx=p.x-q.x,rz=p.z-q.z;
    const aa=p.dx*p.dx+p.dz*p.dz,ee=q.dx*q.dx+q.dz*q.dz,bb=p.dx*q.dx+p.dz*q.dz,cc=p.dx*rx+p.dz*rz,ff=q.dx*rx+q.dz*rz;
    const denom=aa*ee-bb*bb;let s=denom>1e-8?clamp((bb*ff-cc*ee)/denom,0,1):0,t=(bb*s+ff)/ee;
    // Parallel sides touch along a span. Use its centre, otherwise the
    // arbitrary first endpoint makes even a centred shove spin both cars.
    if(denom<=1e-8){
      const l=-cc/aa,r=l+bb/aa,lo=Math.max(0,Math.min(l,r)),hi=Math.min(1,Math.max(l,r));
      if(hi>=lo){s=(lo+hi)*.5;t=(bb*s+ff)/ee;}
    }
    if(t<0){t=0;s=clamp(-cc/aa,0,1);}else if(t>1){t=1;s=clamp((bb-cc)/aa,0,1);}
    let dx=p.x+p.dx*s-q.x-q.dx*t,dz=p.z+p.dz*s-q.z-q.dz*t,distance=Math.hypot(dx,dz);
    if(distance>=p.radius+q.radius){separatePair(a,b);continue;}
    // Only the two cars still intersecting keep their pass-through. A third
    // car can collide with either of them as soon as the second is over.
    if(a.reviveOverlaps?.has(b))continue;
    if(a.reviveLeft>0||b.reviveLeft>0||a.reviveEndsNow||b.reviveEndsNow){
      (a.reviveOverlaps??=new Set()).add(b);
      (b.reviveOverlaps??=new Set()).add(a);
      continue;
    }
    if(distance<1e-6){dx=a.x-b.x;dz=a.z-b.z;distance=Math.hypot(dx,dz);if(distance<1e-6){dx=a.road.nx;dz=a.road.nz;distance=1;}}
    const nx=dx/distance,nz=dz/distance,penetration=p.radius+q.radius-Math.hypot(p.x+p.dx*s-q.x-q.dx*t,p.z+p.dz*s-q.z-q.dz*t);
    const correction=Math.min(.18,Math.max(0,penetration-.008)*.38);
    const inv=p.invMass+q.invMass;
    const da=correction*2*p.invMass/inv,db=correction*2*q.invMass/inv;
    a.x+=nx*da;a.z+=nz*da;b.x-=nx*db;b.z-=nz*db;
    // Signed lever arms about the vertical axis, with the point velocity
    // recomputed each iteration so a separating corner is never kicked twice.
    const armA=(s-.5)*(p.dz*nx-p.dx*nz),armB=(t-.5)*(q.dz*nx-q.dx*nz);
    const closing=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz+a.angularSpeed*armA-b.angularSpeed*armB;
    if(closing<-.85){
      const strength=Math.min(1,-closing/13);
      a.contactKick?.(-nx,-nz,strength);b.contactKick?.(nx,nz,strength);
      if(strength>.29){
        a.applyImpact?.({x:p.x+p.dx*s-nx*p.radius,z:p.z+p.dz*s-nz*p.radius,strength,normalSpeed:-closing});
        b.applyImpact?.({x:q.x+q.dx*t+nx*q.radius,z:q.z+q.dz*t+nz*q.radius,strength,normalSpeed:-closing});
      }
    }
    if(closing<0){
      // Small restitution on hard contacts only. Split one impulse by
      // effective mass and lever arm, even if the solver iterates again.
      const rebound=a.homologated||b.homologated?0:clamp((-closing-5)*.09,0,1.35);
      const impulse=(rebound-closing)/(inv+armA*armA*p.invInertia+armB*armB*q.invInertia);
      pushCar(a,p,nx,nz,armA,impulse);
      pushCar(b,q,nx,nz,armB,-impulse);
      const impact=Math.min(1,-closing/12);
      a.impact=Math.max(a.impact,impact);b.impact=Math.max(b.impact,impact);
    }
    contacts++;
    for(const car of [a,b]){
      car.road=(car.rally?car.circuit:circuit).nearest(car.x,car.z,{progress:car.road.progress,y:car.y});
      if(car.road.supported===false||car.activeGap&&car.y>car.road.y+1){car.speed=Math.hypot(car.vx,car.vz);continue;}
      if(car.rally){if(car.grounded)car.y=car.road.y;car.speed=Math.hypot(car.vx,car.vz);continue;}
      const limit=Math.max(.15,circuit.widthAt(car.road.progress)/2-edgeRadius(car)),offset=clamp(car.road.offset,-limit,limit);
      if(offset!==car.road.offset){car.x=car.road.x+car.road.nx*offset;car.z=car.road.z+car.road.nz*offset;car.road.offset=offset;}
      if(Math.abs(offset)>=limit-.002){const outward=(car.vx*car.road.nx+car.vz*car.road.nz)*Math.sign(offset);if(outward>0){car.vx-=car.road.nx*Math.sign(offset)*outward;car.vz-=car.road.nz*Math.sign(offset)*outward;}}
      if(car.grounded)car.y=car.road.y;
      car.speed=Math.hypot(car.vx,car.vz);
    }
  }
  return contacts;
}

// Once timed, a rival leaves the simulation. Keep its actual crossing pose
// for playback and coast down the road outside the scoring/contact field.
function clearFinish(r,circuit,elapsed){
  if(r.livePose?.offStage)return;
  const p=r.livePose??={...r.drive.interpolated(1)};
  p.reviveLeft=0;p.reviveHidden=false;
  const start=r.runout??={x:p.x,y:p.y,z:p.z,heading:p.heading,
    lane:r.drive.road.offset||0,end:circuit.at(1,r.drive.road.offset||0),speed:clamp(p.speed,9,65)};
  const t=Math.max(0,elapsed-r.finishTime);
  const d=start.speed*(.68*t+.48*(1-Math.exp(-t/1.5)));
  if(d>65||t>5){p.offStage=true;return;}
  const end=start.end,u=circuit.closed?d/circuit.length:1;
  const a=circuit.closed?circuit.at(u,start.lane):end;
  const k=Math.min(1,d/9),straight=circuit.closed?0:d;
  p.x=a.x+Math.sin(a.heading)*straight+(start.x-end.x)*(1-k);
  p.z=a.z+Math.cos(a.heading)*straight+(start.z-end.z)*(1-k);
  p.y=p.groundY=a.y+(start.y-end.y)*(1-k);
  p.heading=start.heading+wrap(a.heading-start.heading)*k;
  p.progress=u;p.speed=start.speed*(.68+.32*Math.exp(-t/1.5));
  p.vx=Math.sin(p.heading)*p.speed;p.vz=Math.cos(p.heading)*p.speed;
  p.slip=p.steeringAngle=p.brake=0;p.braking=false;
}

export class RaceSession {
  constructor(circuit,vehicle,{count=12,interaction='ghost',laps=3,seed=38171,difficulty='club',fieldLevels='mixed',qualifying=false,vehiclePool=[vehicle],startPosition,leagueDuel=false}={}){
    if(!circuit.closed&&!circuit.config.pointToPoint)throw new Error('La carrera requiere un circuito cerrado.');
    this.circuit=circuit;this.vehicle=vehicle;this.count=gridSize(count);
    this.interaction=interaction==='contact'?'contact':'ghost';this.lapCount=circuit.config.pointToPoint||circuit.config.singleLap?1:[1,3,5].includes(laps)?laps:3;this.seed=seed;
    this.qualifying=qualifying&&this.interaction==='ghost';
    if(this.qualifying)this.lapCount=1;
    this.difficulty=aiLevel(difficulty);this.fieldLevels=fieldLevels==='uniform'?'uniform':'mixed';
    const random=seeded(seed),guide=new RaceGuide(circuit),levels=gridLevels(this.count-1,this.difficulty,this.fieldLevels,random);
    const grid=raceGridVehicles(vehicle,{count:this.count,seed,vehiclePool});
    this.racers=Array.from({length:this.count},(_,index)=>{
      const isPlayer=index===this.count-1,controller=isPlayer?null:new RivalDriver(random,index,levels[index],guide);
      const identity=leagueDuel&&this.count===2?1+((seed>>>0)%(rivalPilots.length-1)):index;
      const pilot=rivalPilots[identity];
      return {id:isPlayer?'player':`rival-${index}`,slot:index,isPlayer,name:isPlayer?'TÚ':pilot.name,color:isPlayer?vehicle.color:pilot.color,drive:createDrive(circuit,grid[index]),controller,level:isPlayer?null:levels[index]};
    });
    this.player=this.racers.at(-1);this.rivals=this.racers.slice(0,-1);
    if(!this.qualifying&&Number.isInteger(startPosition)&&startPosition>0&&startPosition<this.count){
      const other=this.racers[startPosition-1];
      [other.slot,this.player.slot]=[this.player.slot,other.slot];
    }
    this.reset();
  }
  reset(){
    this.elapsed=0;this.finishers=[];this.contacts=0;this.finished=false;
    for(const racer of this.racers){
      delete racer.livePose;delete racer.runout;delete racer.replayPose;
      const slot=racer.slot;
      const behind=this.qualifying?0:this.circuit.config.pointToPoint?
        -(Math.floor((this.count-1-slot)/2)*5.1+((this.count-1-slot)%2)*.5):
        3+Math.floor(slot/2)*5.1+(slot%2)*.5;
      const u=this.circuit.closed?((1-behind/this.circuit.length)%1+1)%1:-behind/this.circuit.length;
      const lane=this.qualifying?0:(racer.slot%2?1:-1)*Math.min(2.4,this.circuit.widthAt(u)*.23);
      racer.drive.reset(this.circuit,u,lane);racer.tracker=new RaceProgress(u,behind,this.circuit.length);racer.finishTime=null;racer.place=null;
      racer.controller?.reset(lane);
    }
    if(this.qualifying)setupInterval(this);
  }
  step(dt,input,surface='track',weather='clear',pace='normal'){
    if(this.finished)return false;this.elapsed+=dt;
    if(this.qualifying)return stepInterval(this,dt,input,surface,weather,pace);
    // After the first finisher, leave only active competitors in AI planning.
    const field=this.finishers.length?this.racers.filter(r=>r.finishTime==null):this.racers;
    this.advanceGrid(field,dt,this.elapsed,input,surface,weather,pace);
    for(const r of this.finishers)if(!r.isPlayer)clearFinish(r,this.circuit,this.elapsed);
    if(this.player.finishTime!=null){this.finished=true;return true;}
    return false;
  }
  advanceGrid(field,dt,elapsed,input,surface,weather,pace){
    const decisions=field.map(r=>r.isPlayer?input:r.controller.decide(dt,r,field,this.circuit,this.interaction,surface,weather,pace));
    field.forEach((r,i)=>{
      r.drive.step(dt,decisions[i].steer,surface,weather,pace,decisions[i].brake,decisions[i].throttle??1);
    });
    if(this.interaction==='contact')this.contacts+=resolveCarContacts(field,this.circuit);
    const arrivals=[];
    for(const r of field){
      r.tracker.rewind(r.drive);
      if(r.tracker.step(dt,scoringProgress(r.drive),elapsed,this.lapCount)){r.finishTime=r.tracker.finishTime;arrivals.push(r);}
    }
    arrivals.sort((a,b)=>a.finishTime-b.finishTime||a.slot-b.slot);
    for(const r of arrivals){r.place=this.finishers.length+1;this.finishers.push(r);}
    return arrivals;
  }
  // The player's clock, replay tape and reward snapshot stop at their line.
  // Run only unfinished rivals on their original controllers, in small slices.
  *finishRivals({surface='track',weather='clear',pace='normal'}={}){
    if(!this.finished||this.qualifying)return;
    let field=this.rivals.filter(r=>r.finishTime==null);
    for(const r of field)r.livePose={...r.drive.interpolated(1)};
    // Bound the work even if an AI gets stranded. Never project a finish time.
    const limit=Math.min(120,Math.max(30,this.elapsed));
    let elapsed=this.elapsed;
    for(let i=0;field.length&&this.finished&&i*FIXED_STEP<limit;i++){
      elapsed+=FIXED_STEP;
      const arrivals=this.advanceGrid(field,FIXED_STEP,elapsed,null,surface,weather,pace);
      if(arrivals.length)field=field.filter(r=>r.finishTime==null);
      yield arrivals;
    }
  }
  standings(){return this.qualifying?intervalOrder(this):[...this.racers].sort((a,b)=>a.place&&b.place?a.place-b.place:a.place?-1:b.place?1:b.tracker.absolute-a.tracker.absolute||a.slot-b.slot);}
  get position(){return this.player.place||this.standings().indexOf(this.player)+1;}
}

/** Use a separate seed stream so choosing a field never changes AI difficulty. */
export function raceGridVehicles(vehicle,{count=12,seed=38171,vehiclePool=[vehicle]}={}){
  const random=seeded(seed^0x52414345),pool=vehiclePool.length?vehiclePool:[vehicle],size=gridSize(count);
  return Array.from({length:size},(_,i)=>i===size-1?vehicle:pool[Math.floor(random()*pool.length)]);
}
