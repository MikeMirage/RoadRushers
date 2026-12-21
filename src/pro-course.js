import {dustDose} from './car-wash.js';

// Distance coordinates are metres along the same curve used by Circuit.
// Positive offsets point left. The longitudinal origin is the timing line.
const distance=(s,length)=>s-length*Math.round(s/length);
// The tangent at the timing seam averages the approach and departure.
// Aim each stationary grid slot down its own lane once, before the lights.
export function alignProGrid(car,circuit,progress=0,offset=0){
  const grid=circuit.config.pro.grid;
  if(!grid||!circuit.closed)return;
  const s=distance(progress*circuit.length,circuit.length);
  if(s>0||s < -grid.back)return;
  const target=circuit.at(grid.aim/circuit.length,offset);
  const heading=Math.atan2(target.x-car.x,target.z-car.z);
  car.previousPose.heading=car.renderPose.heading=car.heading=heading;
}

export function proSection(circuit,progress){
  const {pit,curves,tyres}=circuit.config.pro;
  const s=progress*circuit.length,u=distance(s,circuit.length);
  const kerb=curves.find(([a,b])=>s>=a&&s<=b)?.[2]||0;
  const stack=tyres.find(([a,b])=>u>=a&&u<=b||s>=a&&s<=b)?.[2]||0;
  return {u,kerb,stack,pit:u>=pit.entry&&u<=pit.exit};
}

// The private tyre view widens contact up to the rail. Draw and classify
// surfaces using the original public road profile, including its tapers.
const halfWidth=(circuit,u)=>(circuit.route??circuit).widthAt(u)/2;
export function proRail(circuit,s,side){
  const d=(s+circuit.length)%circuit.length;
  const span=circuit.config.pro.runoff?.find(([a,b,x])=>x===side&&d>=a&&d<=b);
  const extra=span?span[3]*smooth(Math.min(d-span[0],span[1]-d)/32):0;
  const nominal=halfWidth(circuit,d/circuit.length)+4+extra;
  const tight=circuit.config.pro.inside?.find(([a,,,b,x])=>x===side&&d>=a&&d<=b);
  if(!tight)return nominal;
  const [a,start,end,b,,radius]=tight;
  const weight=smooth(Math.min((d-a)/(start-a),(b-d)/(b-end)));
  return nominal+(radius-nominal)*weight;
}

export function proLimit(circuit,road){
  const {pit}=circuit.config.pro;
  const {u,stack}=proSection(circuit,road.progress);
  const side=Math.sign(road.offset);
  if(side<0&&u>=pit.wall-1.6&&u<=pit.end+1.6)return 7.12;
  return proRail(circuit,road.progress*circuit.length,side)-(stack===side&&side ? .83 : .11);
}

export function proSurface(circuit,road){
  const edge=Math.abs(road.offset)-halfWidth(circuit,road.progress);
  if(edge<0)return 'asphalt';
  const q=proSection(circuit,road.progress),side=Math.sign(road.offset);
  if(q.kerb===side&&edge<=1)return 'kerb';
  if(-q.kerb===side||circuit.config.pro.runoff?.some(([a,b,x])=>side===x&&road.progress*circuit.length>=a&&road.progress*circuit.length<=b))return 'gravel';
  if(q.pit&&side===-1)return 'asphalt';
  return 'grass';
}

// Apply partial grip as soon as the outer tyre crosses the painted edge.
// A car with two wheels on asphalt must retain more grip than one in gravel.
export function proContact(car){
  const {road,circuit,vehicle}=car;
  const reach=(vehicle.bodyWidth??(vehicle.design?.width*2||1.75))*.43;
  const edge=Math.abs(road.offset)-halfWidth(circuit,road.progress);
  if(edge< -reach)return null;
  const side=Math.sign(road.offset);
  const near=proSurface(circuit,{...road,offset:road.offset-side*reach});
  const far=proSurface(circuit,{...road,offset:road.offset+side*reach});
  const kerb=near==='kerb'||far==='kerb';
  // Weight the workshop compound by the traction available on each side.
  const total=friction[near]+friction[far];
  const looseShare=(looseGrip(near)+looseGrip(far))/total;
  return {kerb,looseShare,grip:total/2,drag:(resistance[near]+resistance[far])/2};
}
const looseGrip=surface=>surface==='grass'||surface==='gravel'?friction[surface]:0;
const friction={asphalt:1,grass:.58,kerb:.89,gravel:.42};
const resistance={asphalt:0,grass:.33,kerb:.035,gravel:1.1};

export const PRO_CRITICAL=.70;
export const proPower=damage=>1-.62*damage;

export function proVehicle(v,damage){
  const power=proPower(damage);
  return {...v,acceleration:v.acceleration*power,speed:v.speed*(1-.46*damage),grip:v.grip*(1-.36*damage),
    handling:v.handling&&{...v.handling,engineForce:v.handling.engineForce*power}};
}

export function createPit(circuit){
  if(!circuit.config.pro)return null;
  return {phase:'track',requested:false,time:0,peak:0,remaining:0,duration:0,stops:0,impact:null,strike:null,
    pocket:!!circuit.config.pro.pocket,dirt:0,snow:0,required:false,locked:false,
    bay:circuit.config.pro.pit.box,auto:false,trafficLimit:Infinity,hold:false};
}
export const BAY_PITCH=7.5;
export function setupPocketPit(racer,race){
  const pit=racer.drive.pit;
  pit.bay-=BAY_PITCH*racer.slot;
  pit.required=!race.qualifying&&race.lapCount>1;
  pit.deadline=race.lapCount-1;
  pit.auto=!racer.isPlayer;
}

// All drivers owe the same stop. A crew can call its driver in earlier,
// but once the penultimate lap starts, the booking can't be cancelled.
function planPocketStop({drive,tracker,slot,finishTime}){
  const pit=drive.pit;
  if(finishTime!=null||pit.phase!=='track')return;
  const due=pit.required&&!pit.stops;
  pit.locked=due&&tracker.completed+1>=pit.deadline;
  const early=due&&slot%2===1;
  if(pit.locked||pit.auto&&(early||drive.wear?.total>=.45))pit.requested=true;
}

export function requestPit(car){
  if(!car?.pit||car.pit.phase!=='track'||car.pit.locked)return false;
  car.pit.requested=!car.pit.requested;
  return true;
}
export function pitDistance(car){
  const {length,config}=car.circuit;
  return (config.pro.pit.entry-car.road.progress*length+2*length)%length;
}

const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
export function proAfterStep(car,previous,dt,weather){
  const {pit}=car;
  pit.time+=dt;
  const contact=proContact(car);
  if(contact){
    const drag=Math.exp(-dt*contact.drag);
    car.vx*=drag;car.vz*=drag;car.speed*=drag;
    if(contact.kerb)car.heaveVelocity+=dt*.9*Math.sin(car.distance*4);
  }
  if(pit.pocket){
    const ground=proSurface(car.circuit,car.road);
    const dose=dustDose(car,dt,ground==='grass'?'dirt':ground,weather);
    pit.dirt=Math.min(1,pit.dirt+dose*(1-.84*pit.dirt));
    if(pit.snow)pit.snow*=Math.exp(-dose*4);
  }
  pit.peak=Math.max(pit.peak,car.speed);
  checkPitEntry(car,previous);
}

// A contact correction can push a car across the stripe after its driving
// tick. Both paths use this test without charging time or grip twice.
export function checkPitEntry(car,previous){
  const {pit,road,circuit}=car,damage=car.wear?.total||0;
  if(pit.phase!=='track')return;
  if(!pit.pocket&&pit.auto&&damage>=.45)pit.requested=true;
  // Only a forward crossing triggers a stop. A reverse trip across the
  // stripe or spawning on the grid cannot silently pay the service time.
  const p=circuit.config.pro.pit,L=circuit.length;
  const before=distance(previous*L-p.entry,L),after=distance(road.progress*L-p.entry,L);
  if(!(before<0&&after>=0&&after-before<4))return;
  if(pit.requested){
    pit.phase='entry';pit.s=p.entry+after;pit.startX=road.offset;
    const speed=Math.hypot(car.vx,car.vz),limit=p.limit/3.6;
    if(speed>limit){
      car.vx*=limit/speed;car.vz*=limit/speed;car.speed=limit;
    }
    pit.trafficLimit=Infinity;pit.hold=false;
  }else if(damage>=PRO_CRITICAL){
    pit.phase='out';car.vx=car.vz=car.speed=0;
  }
}

// Plan from one snapshot, before any car moves. In a side-by-side arrival
// the inside car wins a tie. Adjacent bays share their turning space, while
// traffic heading past a distant occupied bay may use the transit lane.
const boxTurn=19;
const separation=5.5; // Longest current body is 4.3 m.
// Open a gap while the arrivals are still on their own parallel paths.
const mergeStart=8,mergeLength=30,turnIn=mergeStart+mergeLength+3;
export function planPitTraffic(field){
  const queue=[];
  for(const racer of field){
    const p=racer.drive.pit;
    if(p.phase==='out')continue;
    if(p.pocket)planPocketStop(racer);
    p.trafficLimit=Infinity;p.hold=false;
    if(p.phase==='track'){
      // Brake approaching traffic before the first car hits the limiter.
      if(!p.requested)continue;
      const toGate=pitDistance(racer.drive);
      if(toGate>60)continue;
      p.s=racer.drive.circuit.config.pro.pit.entry-toGate;
      p.startX=racer.drive.road.offset;
    }
    queue.push(racer);
  }
  if(queue.length<2)return;
  queue.sort((a,b)=>b.drive.pit.s-a.drive.pit.s||
    a.drive.pit.startX-b.drive.pit.startX||a.slot-b.slot);
  for(let i=0;i<queue.length;i++){
    const car=queue[i].drive,p=car.pit;
    if(p.phase==='service')continue;
    const merge=smooth((p.s-car.circuit.config.pro.pit.entry-mergeStart)/mergeLength);
    for(let j=0;j<queue.length;j++){
      const other=queue[j].drive,lead=other.pit,gap=lead.s-p.s;
      if(lead.phase==='service'&&Math.abs(p.bay-lead.bay)>boxTurn+separation){
        // Hold a completed stop until the through lane is clear.
        if(gap>=-separation&&gap<10)lead.hold=true;
        continue;
      }
      if(j>=i)continue;
      const twoLanes=merge<1&&Math.abs(p.startX-lead.startX)>2;
      if(twoLanes&&!merge)continue;
      const space=gap-(twoLanes?separation*merge:5+.5*merge);
      const speed=Math.min(other.speed,lead.trafficLimit);
      // Bleed off a staggered start before the two routes converge. Keep
      // enough braking distance behind another car on its final approach.
      const cap=space<0 ? speed+space*1.25 : Math.sqrt(speed*speed+12*space);
      p.trafficLimit=Math.min(p.trafficLimit,Math.max(0,cap));
    }
  }
}

// Only the marked service road is guided. Timing still sees each fixed tick,
// including the full time at rest, with no reset of RaceProgress or lap gates.
export function serviceTick(car,dt){
  const {pit,circuit}=car,p=circuit.config.pro.pit;
  if(pit.phase==='out')return;
  pit.time+=dt;
  for(const key in car.previousPose)car.previousPose[key]=car[key];
  car.reversing=false;car.stopHold=0;car.angularSpeed=car.steeringAngle=car.steer=0;
  car.drift=car.slip=car.impact=car.edgeImpact=car.edgeScrape=car.contactSlip=0;
  car.bodyPitch=car.bodyRoll=car.heave=car.pitchVelocity=car.rollVelocity=car.heaveVelocity=0;
  car.lateralAcceleration=car.longitudinalAcceleration=0;
  car.contactPulse=null;car.pulseCooldown=0;car.edgeTouching=false;
  const enter=pit.phase==='entry',work=pit.phase==='service';
  const left=pit.bay-pit.s;
  const limit=Math.min(p.limit/3.6,pit.trafficLimit);
  const target=work?0:enter?Math.min(limit,Math.sqrt(2*6*Math.max(0,left))):limit;
  const oldSpeed=car.speed;
  car.speed=Math.min(target,oldSpeed+dt*6);
  car.braking=oldSpeed>target||work;car.brake=car.braking?1:0;
  const advance=Math.min(car.speed*dt,enter?left:Infinity);
  pit.s+=advance;car.distance+=advance;
  if(enter&&pit.bay-pit.s<.002){
    pit.s=pit.bay;pit.phase='service';car.speed=0;
    pit.damage=car.wear?.total||0;pit.coating=pit.dirt;pit.powder=pit.snow;
    pit.duration=pit.remaining=2.5+5.5*pit.damage;
  }else if(work){
    pit.remaining=Math.max(0,pit.remaining-dt);
    if(pit.pocket){
      const left=smooth(2*pit.remaining/pit.duration-1);
      pit.dirt=pit.coating*left;pit.snow=pit.powder*left;
    }
    if(!pit.remaining){
      car.wear=car.impaired=pit.strike=pit.impact=null;
      if(!pit.hold){
        pit.stops++;pit.phase='exit';pit.requested=pit.locked=false;
      }
    }
  }
  // Distinct transit and work lanes let a car pass a stationary crew.
  // Rejoin close to the right edge, leaving the racing line free.
  const fast=p.fast??p.lane;
  const approach=enter?smooth((pit.s-p.entry-turnIn)/(p.wall-p.entry-turnIn)):1;
  const box=1-smooth(Math.abs(pit.s-pit.bay)/boxTurn);
  const release=smooth((pit.s-p.end)/(p.exit-p.end));
  const x=(1-approach)*(pit.startX??0)+approach*fast+(p.lane-fast)*box+
    (-halfWidth(circuit,p.exit/circuit.length)+1.8-fast)*release;
  const progress=(pit.s+circuit.length)%circuit.length/circuit.length;
  const a=circuit.at(progress,x);
  const dx=a.x-car.x,dz=a.z-car.z;
  car.x=a.x;car.z=a.z;car.y=a.y;
  car.heading=Math.hypot(dx,dz)>.001?Math.atan2(dx,dz):a.heading;
  car.pitch=a.pitch;car.roll=a.bank;
  car.vx=Math.sin(car.heading)*car.speed;car.vz=Math.cos(car.heading)*car.speed;
  car.road=circuit.nearest(a.x,a.z,{progress,y:a.y});
  car.road.progress=progress;
  car.transmission.step(dt,car.speed,car.braking?0:.4,car.braking);
  if(pit.s>=p.exit)pit.phase='track';
}
