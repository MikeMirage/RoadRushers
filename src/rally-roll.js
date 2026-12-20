import {OFF_COURSE_LIMIT} from './rally-stage.js';

// A fixed obstacle catching the outside shoulder of a moving car can
// lift that side. A head-on collision has no leverage around its long axis.
export function trip(car,closing,side,halfWidth){
  const r=car.rally;
  const lateral=closing*Math.abs(side);
  // A tyre caught almost side-on can trip the car at a slightly lower
  // normal speed than a bumper strike. A scrape still needs real impulse.
  const minimum=13-Math.max(0,Math.abs(side)-.6)*2.5;
  if(r.roll||r.sink||r.offTime>OFF_COURSE_LIMIT-1.5||car.speed<19||
     closing<minimum||Math.abs(side)<.34||lateral<8.5)return;
  const energy=Math.min(1,(lateral-8.5)/6);
  r.roll={age:0,duration:1.02+.16*energy,sign:Math.sign(side),halfWidth,energy};
}

// Rotate around the cabin instead of the tyre contact line. The centre
// follows a ballistic arc, bounded below by the rotated support rectangle.
export function rollPose(state){
  const u=Math.min(1,state.age/state.duration);
  const phase=2*Math.PI*u;
  // The tyre climbs first, the shell tucks in mid-air, the suspension
  // takes the last part of the rotation. One full turn at any tick rate.
  const roll=state.sign*(phase-.48*Math.sin(phase));
  const centre=.72*state.halfWidth;
  const pitch=(.13+.09*state.energy)*Math.sin(phase);
  const rise=4.905*state.duration**2*u*(1-u);
  const support=state.halfWidth*Math.abs(Math.sin(roll))+centre*(Math.abs(Math.cos(roll))-1);
  const lift=centre*(1-Math.cos(roll))+Math.max(rise,support);
  return {lift,roll,pitch};
}

export function rollTick(car,dt){
  const r=car.rally,spin=r.roll;
  for(const k in car.previousPose)car.previousPose[k]=car[k];
  spin.age+=dt;
  // Keep just the velocity left by the rock solver. Steering, throttle
  // and checkpoint collection resume only after the landing.
  const drag=1.66,decay=Math.exp(-drag*dt);
  car.x+=car.vx*(1-decay)/drag;car.z+=car.vz*(1-decay)/drag;
  car.vx*=decay;car.vz*=decay;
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
  if(spin.age+1e-9<spin.duration)return;
  r.roll=null;
  car.landing=.72+.26*spin.energy;
  car.heave=-.052*car.landing;
  car.rollVelocity=spin.sign*.54;
  car.pitchVelocity=-.32*car.landing;
  car.edgeCooldown=.19;
}
