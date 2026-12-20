// A low, solid obstacle has to catch a loaded shoulder. A scrape has
// little closing speed and a square impact has almost no roll moment.
export function trip(car,closing,side,halfWidth){
  const r=car.rally,leverage=Math.abs(side),lateral=closing*leverage;
  if(r.roll||r.sink||car.speed<21.5||closing<17||leverage<.43||lateral<10.15)return;
  // Equivalent rounded body rotating about the loaded tyre, per unit mass.
  // Limit the share of the impact that can become angular motion.
  const h=.68*halfWidth,inertia=.86*(halfWidth**2+h**2);
  const kick=Math.min(5.45,lateral*.38)*Math.sqrt(halfWidth);
  r.roll={age:0,sign:Math.sign(side),halfWidth,h,inertia,omega:kick/Math.sqrt(inertia),
    angle:0,previousAngle:0,contacts:0,rest:false,yaw:-Math.sign(side)*Math.min(1.55,lateral*.1)};
}

const quarter=Math.PI/2,gravity=9.81;
function pivot(spin,dt){
  const {angle,h,halfWidth:w,inertia}=spin;
  // Gravity first resists the tilt, then pulls the body down past the
  // balance point. At each new face, width and height swap roles.
  const face=Math.floor(angle/quarter),a=angle-face*quarter;
  const lever=face%2?h*Math.cos(a)-w*Math.sin(a):w*Math.cos(a)-h*Math.sin(a);
  const accel=-gravity*lever/inertia;
  spin.angle+=spin.omega*dt+.5*accel*dt*dt;
  spin.omega+=accel*dt;
  const next=Math.floor(spin.angle/quarter);
  if(next===face)return;

  // The shoulder digs in unless enough kinetic energy survives to lift
  // the roof edge over the next crest. Otherwise absorb the blow locally.
  const axis=Math.max(next,face)*quarter;
  const crest=gravity*(Math.hypot(w,h)-w);
  const through=spin.contacts===0&&.5*inertia*(spin.omega*.57)**2>crest;
  spin.contacts++;
  if(spin.contacts===1||axis===Math.PI&&spin.contacts===2){
    spin.hit={strength:Math.min(1,Math.abs(spin.omega)*.32)};
  }
  spin.omega*=through?.76:.21;
  if(Math.abs(spin.omega)<.36){
    spin.angle=axis;spin.omega=0;spin.rest=true;
  }else spin.angle=axis+(spin.angle-axis)*(through?.76:.21);
}

// Draw around the centre of mass, keeping the lowest edge on the terrain.
// Render dimensions can differ from the homologated handling profile.
export function rollPose(spin,alpha=1,width=spin.halfWidth,height=spin.h*2){
  const roll=spin.sign*(spin.previousAngle+(spin.angle-spin.previousAngle)*alpha);
  const sin=Math.sin(roll),cos=Math.cos(roll);
  const lift=width*Math.abs(sin)+height*Math.max(0,-cos);
  return {roll,lift,offset:height*.5*sin,pitch:.064*Math.sin(2*Math.abs(roll))};
}

// World units before the workshop's per-chassis race scale. The body
// rests on the fender/roof, ignoring mirrors and detachable accessories.
const roofHeight={raptor:1.92,apex:1.56,stratos:1.34,velo:1.18,'c7-sport':1.30,s15:1.37};
export function placeWreck(group,drive,model){
  const opt=model?.serviceCar?.opt,scale=opt?model.wheelRadius/opt.radius:1;
  const w=opt?(opt.axle+opt.width*.5)*scale:undefined;
  const h=roofHeight[opt?.id]*scale||undefined;
  const {lift,offset,roll,pitch}=rollPose(drive.rollover,drive.rollAlpha,w,h);
  group.rotation.set(-drive.pitch,drive.heading,drive.roll,'YXZ');
  group.translateX(offset);
  group.translateY(lift);
  group.rotateX(pitch);
  group.rotateZ(roll);
  // The parent already owns the bank and slope. Suppress tyre contacts
  // and suspension on the child rig while it is on its side or roof.
  return {...drive,pitch:0,roll:0,grounded:false};
}

export function rollTick(car,dt){
  const spin=car.rally.roll;
  for(const k in car.previousPose)car.previousPose[k]=car[k];
  spin.age+=dt;spin.previousAngle=spin.angle;
  // Substeps keep the impact energy independent of 60/120 Hz simulation.
  const steps=Math.ceil(dt*240);
  for(let i=0;i<steps&&!spin.rest;i++)pivot(spin,dt/steps);

  // The body skids with its post-impact momentum. Sand arrests the slide
  // rapidly once a flank digs in. No engine force or automatic steering.
  const drag=spin.contacts?5.8:1.9,decay=Math.exp(-drag*dt);
  car.x+=car.vx*(1-decay)/drag;car.z+=car.vz*(1-decay)/drag;
  car.heading+=spin.yaw*(1-decay)/drag;
  car.vx*=decay;car.vz*=decay;spin.yaw*=decay;
  if(Math.hypot(car.vx,car.vz)<.09)car.vx=car.vz=spin.yaw=0;
  car.speed=Math.hypot(car.vx,car.vz);
  car.road=car.circuit.nearest(car.x,car.z,{progress:car.road.progress,y:car.y});
  car.y=car.road.y;
  car.impact=Math.max(0,car.impact-dt*4);
  car.edgeImpact=car.impact;
  car.steer=car.slip=car.drift=car.driftAngle=car.brake=car.steeringAngle=0;
  car.angularSpeed=car.rollVelocity=car.pitchVelocity=car.vy=0;
  car.bodyPitch=car.bodyRoll=car.heave=car.landing=0;
  car.braking=false;
  car.transmission.step(dt,car.speed,0);
}
