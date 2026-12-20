// Distance coordinates are metres along the same curve used by Circuit.
// Positive offsets point left. The longitudinal origin is the timing line.
const distance=(s,length)=>s-length*Math.round(s/length);
export function proSection(circuit,progress){
  const {pit,curves,tyres}=circuit.config.pro;
  const s=progress*circuit.length,u=distance(s,circuit.length);
  const kerb=curves.find(([a,b])=>s>=a&&s<=b)?.[2]||0;
  const stack=tyres.find(([a,b])=>u>=a&&u<=b||s>=a&&s<=b)?.[2]||0;
  return {u,kerb,stack,pit:u>=pit.entry&&u<=pit.exit};
}

export function proLimit(circuit,road){
  const {pit}=circuit.config.pro;
  const {u,stack}=proSection(circuit,road.progress);
  const side=Math.sign(road.offset);
  if(side<0&&u>=pit.wall-1.6&&u<=pit.end+1.6)return 7.12;
  return circuit.config.width/2+(stack===side&&side?3.17:3.89);
}

export function proSurface(circuit,road){
  const edge=Math.abs(road.offset)-circuit.config.width/2;
  if(edge<0)return 'asphalt';
  const q=proSection(circuit,road.progress),side=Math.sign(road.offset);
  if(q.kerb===side&&edge<=1)return 'kerb';
  if(-q.kerb===side)return 'gravel';
  if(q.pit&&side===-1)return 'asphalt';
  return 'grass';
}

export const PRO_CRITICAL=.70;
export const proPower=damage=>1-.62*damage;

export function proVehicle(v,damage){
  const power=proPower(damage);
  return {...v,acceleration:v.acceleration*power,speed:v.speed*(1-.46*damage),grip:v.grip*(1-.36*damage),
    handling:v.handling&&{...v.handling,engineForce:v.handling.engineForce*power}};
}

export function createPit(circuit){
  if(!circuit.config.pro)return null;
  return {phase:'track',requested:false,time:0,remaining:0,duration:0,stops:0,impact:null,strike:null,
    bay:circuit.config.pro.pit.box,auto:false};
}
export function requestPit(car){
  if(!car?.pit||car.pit.phase!=='track')return false;
  car.pit.requested=!car.pit.requested;
  return true;
}
export function pitDistance(car){
  const {length,config}=car.circuit;
  return (config.pro.pit.entry-car.road.progress*length+2*length)%length;
}

const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
export function proAfterStep(car,previous,dt){
  const {pit,road,circuit}=car,damage=car.wear?.total||0;
  pit.time+=dt;
  if(pit.auto&&damage>=.45)pit.requested=true;
  const s=proSurface(circuit,road);
  if(s!=='asphalt'){
    const drag=Math.exp(-dt*({gravel:1.1,grass:.33,kerb:.035})[s]);
    car.vx*=drag;car.vz*=drag;car.speed*=drag;
    if(s==='kerb')car.heave+=.003*Math.sin(car.distance*4);
  }
  // Only a forward crossing triggers a stop. A reverse trip across the
  // stripe or spawning on the grid cannot silently pay the service time.
  const p=circuit.config.pro.pit,L=circuit.length;
  const before=distance(previous*L-p.entry,L),after=distance(road.progress*L-p.entry,L);
  if(!(before<0&&after>=0&&after-before<4))return;
  if(pit.requested){
    pit.phase='entry';pit.s=p.entry+after;pit.startX=road.offset;
  }else if(damage>=PRO_CRITICAL){
    pit.phase='out';car.vx=car.vz=car.speed=0;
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
  const limit=p.limit/3.6;
  const target=work?0:enter?Math.min(limit,Math.sqrt(2*6*Math.max(0,left))):limit;
  const oldSpeed=car.speed;
  car.speed=Math.min(target,oldSpeed+dt*6);
  car.braking=oldSpeed>target||work;car.brake=car.braking?1:0;
  const advance=Math.min(car.speed*dt,enter?left:Infinity);
  pit.s+=advance;car.distance+=advance;
  if(enter&&pit.bay-pit.s<.002){
    pit.s=pit.bay;pit.phase='service';car.speed=0;
    pit.damage=car.wear?.total||0;
    pit.duration=pit.remaining=2.5+5.5*pit.damage;
  }else if(work){
    pit.remaining=Math.max(0,pit.remaining-dt);
    if(!pit.remaining){
      pit.stops++;pit.phase='exit';pit.requested=false;
      car.wear=car.impaired=pit.strike=null;
    }
  }
  const x=enter?pit.startX+(p.lane-pit.startX)*smooth((pit.s-p.entry)/(p.wall-p.entry)):
    p.lane*(1-smooth((pit.s-p.end)/(p.exit-p.end)));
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
