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
  return {kerb,grip:(friction[near]+friction[far])/2,drag:(resistance[near]+resistance[far])/2};
}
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
  const contact=proContact(car);
  if(contact){
    const drag=Math.exp(-dt*contact.drag);
    car.vx*=drag;car.vz*=drag;car.speed*=drag;
    if(contact.kerb)car.heaveVelocity+=dt*.9*Math.sin(car.distance*4);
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
  // Distinct transit and work lanes let a car pass a stationary crew.
  // Rejoin close to the right edge, leaving the racing line free.
  const fast=p.fast??p.lane;
  const approach=enter?smooth((pit.s-p.entry)/(p.wall-p.entry)):1;
  const box=1-smooth(Math.abs(pit.s-pit.bay)/19);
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
