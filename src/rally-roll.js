import { terrainSampler,SEA } from './rally-water.js';

import {freeChassis,tumbleStep} from './rally-tumble.js';
const g=9.81;
const roofHeight={raptor:1.92,apex:1.56,stratos:1.34,velo:1.18,'c7-sport':1.30,s15:1.37};
const clamp=(x,b)=>Math.max(-b,Math.min(b,x));

function beginRoll(car,width,height,track,cg,inertia,angle,omega,yaw){
  const points=[]
  for(const s of [-1,1]){
    points.push([s*track,-cg,true],[s*width,-cg*.47,false],
      [s*width,(height-cg)*.42,false],[s*width*.72,height-cg,false])
  }
  car.rally.roll={angle,previousAngle:angle,cg,height,width,points,inertia,
    y:car.y+cg,vy:car.vy,gap:0,previousGap:0,downTime:0,omega,yaw}
}

// One pair of wheels runs out of droop before the other. Transfer the
// measured bank rate to the free body, bounded by the potential energy
// released by the unsupported side. A level departure adds no rotation.
export function releaseBank(car,bank,track,rate,axles){
  const v=car.vehicle,h=v.handling
  const width=(v.bodyWidth??(v.design?.width??.85)*2)*.5
  const height=roofHeight[v.id]??width*1.65
  const cg=h?.cgHeight??Math.max(.42,height*.39)
  const inertia=(4*width*width+height*height)/12
  const angle=car.roll+car.bodyRoll
  const drop=Math.max(0,Math.abs(Math.sin(bank-angle))*track-(h?.suspensionTravel??height*.083))
  const pivotI=inertia+track*track*.25
  const bound=Math.sqrt(g*drop/pivotI)
  // The last loaded contact carries only part of the body momentum.
  // Once both sides are clear the angular velocity stays unchanged.
  const fromSupport=car.grounded?clamp((bank-angle)*6,bound)*inertia/pivotI:0
  beginRoll(car,width,height,.5*track,cg,inertia,angle,
    car.rollVelocity+rate+fromSupport,car.angularSpeed)
  const spin=car.rally.roll
  spin.slope=true
  if(axles)freeChassis(car,spin,axles.base,track,axles.pitch,bank,axles.rate)
  else spin.y+=cg*(Math.cos(angle)-1)
  car.y=spin.y-cg
  car.roll=car.bodyRoll=0
}

// Normal impulse of a stationary obstacle at a wheel or sill. All inertia
// and impulses are per unit vehicle mass. A glancing nose hit tends to yaw,
// a low lateral catch tends to lift the opposite pair of tyres.
export function trip(car,closing,side,width,t,obstacleHeight){
  if(car.rally.roll||car.rally.sink)return;
  const v=car.vehicle,h=v.handling;
  const height=roofHeight[v.id]??width*1.65;
  const track=(h?.track??width*1.74)*.5;
  const cg=h?.cgHeight??Math.max(.42,height*.39);
  const inertia=(4*width*width+height*height)/12;
  const length=v.bodyLength??(v.design?.halfLength??1.84)*2;
  const yawI=(length*length+4*width*width)/12;
  const arm=side*(cg-Math.min(cg*.49,(obstacleHeight??height)*.21));
  const yawArm=t*side;
  const incoming=closing+car.angularSpeed*yawArm+car.rollVelocity*arm;
  if(incoming<=0)return;
  const impulse=1.12*incoming/(1+arm*arm/inertia+yawArm*yawArm/yawI);
  const momentum=inertia*car.rollVelocity-arm*impulse;
  // Below the suspension's load-transfer range use the ordinary damper.
  // No choice of final orientation is made at impact.
  const travel=h?.suspensionTravel??height*.083;
  const rise=Math.hypot(track,cg)-cg+travel*.5;
  if(.5*momentum*momentum/(inertia+track*track)<g*rise)return;
  beginRoll(car,width,height,track,cg,inertia,car.bodyRoll,momentum/inertia,
    car.angularSpeed-yawArm*impulse/yawI);
  return impulse;
}

// Contact impulses at the bottom of a rolling 2D cross section. A point
// may push the body away from the ground, never pull it back onto a face.
import {rockFloor} from './rally-stone.js';

function integrate(car,s,dt,floor,at){
  if(s.dentDelay>0)s.dentDelay-=dt;
  s.vy-=g*dt;
  s.y+=s.vy*dt;s.angle+=s.omega*dt;
  car.x+=car.vx*dt;car.z+=car.vz*dt;car.heading+=s.yaw*dt;
  const sin=Math.sin(s.angle),cos=Math.cos(s.angle),fx=Math.sin(car.heading),fz=Math.cos(car.heading);
  const I=s.inertia;
  const terrain=x=>{
    const px=car.x+fz*x,pz=car.z-fx*x;
    return rockFloor(car.circuit.route,px,pz,s.y+.1,Math.max(SEA,at(px,pz,null,false,s.y).height));
  };
  const slope=at&&s.slope;
  let gap=Infinity,highTyre=-Infinity,normal=0,hit=0,body=false;
  for(let pass=0;pass<3;pass++)for(let i=0;i<s.points.length;i++){
    const [a,b,tyre]=s.points[pass===1?s.points.length-i-1:i];
    const x=a*cos-b*sin,y=b*cos+a*sin;
    const distance=s.y+y-(slope?terrain(x):floor);
    gap=Math.min(gap,distance);
    if(tyre)highTyre=Math.max(highTyre,distance);
    if(distance>.002)continue;
    // Use the normal under the contacting tyre, sill or roof. Resolve the
    // reaction at its actual lever arm, then limit tangential friction.
    const grade=slope?(terrain(x+.18)-terrain(x-.18))/.36:0;
    const ny=1/Math.hypot(1,grade),nx=-grade*ny;
    const arm=x*ny-y*nx,lever=-x*nx-y*ny;
    const lateral=car.vx*fz-car.vz*fx;
    const vn=s.vy*ny+lateral*nx+s.omega*arm;
    if(vn>=0)continue;
    const j=-vn*(vn< -1.5?1.13:1)/(1+arm*arm/I);
    normal+=j;s.vy+=j*ny;s.omega+=j*arm/I;
    const slip=(lateral+j*nx)*ny-s.vy*nx+s.omega*lever;
    const friction=clamp(-slip/(1+lever*lever/I),(tyre?.38:.61)*j);
    const push=nx*j+friction*ny;
    car.vx+=push*fz;car.vz-=push*fx;
    s.vy-=friction*nx;s.omega+=friction*lever/I;
    if(!tyre){hit=Math.max(hit,-vn);body=true;}
  }
  if(gap<0)s.y-=gap;
  s.gap=Math.max(0,gap);
  const drag=clamp(car.vx*fx+car.vz*fz,normal*(body?.67:.05));
  car.vx-=fx*drag;car.vz-=fz*drag;
  // The tyres scrub yaw and a body sliding on its flank ploughs into
  // the sand. Both resistances vanish when the body loses support.
  s.yaw*=Math.exp(-normal*.64);
  if(body)s.omega-=clamp(s.omega,normal*.17);
  if(hit>1.45){
    s.hit={strength:Math.min(1,hit/8)};
    car.contactKick?.(fz,-fx,s.hit.strength);
    if(hit>3.2&&car.rally&&!(s.dentDelay>0)){
      const side=Math.sign(sin)||1;
      car.rally.strike={x:car.x+fz*side,z:car.z-fx*side,strength:s.hit.strength};
      s.dentDelay=.24;
    }
  }
  if(cos>.6)s.downTime=0;
  else if(body||s.downTime>0)s.downTime+=dt;
  return cos>0&&highTyre<.023&&normal>0&&Math.abs(s.omega)<.65&&Math.abs(s.vy)<.5;
}

export function rollPose(s,alpha=1,width=s.width,height=s.height){
  const roll=s.previousAngle+(s.angle-s.previousAngle)*alpha;
  const gap=s.previousGap+(s.gap-s.previousGap)*alpha;
  const sin=Math.sin(roll),cos=Math.cos(roll);
  if(s.slope){
    const cg=height*s.cg/s.height;
    return {roll,lift:cg*(1-cos),offset:cg*sin};
  }
  const lift=width*Math.abs(sin)+height*Math.max(0,-cos);
  return {roll,lift:lift+gap,offset:height*s.cg/s.height*sin};
}

export function placeWreck(group,drive,model){
  const opt=model?.serviceCar?.opt,scale=opt?model.wheelRadius/opt.radius:1;
  const w=opt?(opt.axle+opt.width*.5)*scale:undefined;
  const h=roofHeight[opt?.id]*scale||undefined;
  const s=drive.rollover;
  if(s.q){
    group.quaternion.copy(s.prevQ).slerp(s.q,drive.rollAlpha??1);
    group.position.y+=s.cg;
    group.translateY(-s.cg);
    return {...drive,pitch:0,roll:0,grounded:false};
  }
  const {lift,offset,roll}=rollPose(drive.rollover,drive.rollAlpha,w,h);
  group.rotation.set(-drive.pitch,drive.heading,drive.rollover.slope?0:drive.roll,'YXZ');
  group.translateX(offset);group.translateY(lift);group.rotateZ(roll);
  return {...drive,pitch:0,roll:0,grounded:false};
}

export function rollTick(car,dt){
  const spin=car.rally.roll,at=terrainSampler(car.circuit.route);
  for(const k in car.previousPose)car.previousPose[k]=car[k];
  spin.prevQ?.copy(spin.q);
  spin.previousAngle=spin.angle;spin.previousGap=spin.gap;
  const steps=Math.ceil(dt*240),h=dt/steps;
  let floor=car.y,landed=false;
  for(let i=0;i<steps;i++){
    if(at){
      const px=car.x+car.vx*h,pz=car.z+car.vz*h;
      floor=rockFloor(car.circuit.route,px,pz,spin.y+.1,Math.max(SEA,at(px,pz,null,false,spin.y).height));
    }
    landed=spin.q&&at?tumbleStep(car,spin,h,at):integrate(car,spin,h,floor,at);
  }
  car.speed=Math.hypot(car.vx,car.vz);
  car.road=car.circuit.nearest(car.x,car.z,{progress:car.road.progress,y:car.y});
  car.road.y=at?floor:car.road.y;
  car.y=spin.slope?spin.y-spin.cg:car.road.y;
  if(spin.slope){
    car.grounded=spin.gap<.015;
    car.airTime=car.grounded?0:car.airTime+dt;
    car.rally.airborne=!car.grounded;
    if(!spin.q)car.pitch*=Math.exp(-dt*1.3);
  }
  car.impact=Math.max(0,car.impact-dt*4);
  car.edgeImpact=car.impact;
  car.steer=car.slip=car.drift=car.driftAngle=car.brake=car.steeringAngle=0;
  car.angularSpeed=car.rollVelocity=car.pitchVelocity=car.vy=0;
  car.bodyPitch=car.bodyRoll=car.heave=car.landing=0;
  car.braking=false;
  if(landed){
    car.rally.roll=null;
    car.angularSpeed=spin.yaw;car.rollVelocity=spin.omega;
    const rest=Math.atan2(Math.sin(spin.angle),Math.cos(spin.angle));
    if(spin.slope){
      car.roll=rest;car.previousPose.roll=rest;
      car.rally.noseRate=car.rally.bankRate=0;car.vy=spin.vy;
      if(spin.q)car.previousPose.heading=car.heading;
    }else car.bodyRoll=rest;
  }
  car.transmission.step(dt,car.speed,0);
}
