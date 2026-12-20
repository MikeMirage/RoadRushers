import {resolveEdgeContact} from './edge-contact.js';
import { SURFACES, WEATHER, PACES, VEHICLES } from './config.js';

const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const POSE_FIELDS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'speed', 'steer', 'slip', 'impact', 'pitch', 'roll', 'landing', 'brake', 'bodyPitch', 'bodyRoll', 'heave', 'steeringAngle', 'edgeImpact', 'edgeNormalX', 'edgeNormalZ'];
export const START_PROGRESS = 0;
const vehicleFrontLoad=vehicle=>vehicle.handling?.frontWeight??.5;

// Keep steering progressive above 108 km/h. Low-speed and
// countersteering response still use the same damped wheel/yaw controls.
export const steeringTurnRate=(vehicle,speed,surfaceId,grounded=true)=>
  2.65*vehicle.turn*Math.max(.4,Math.min(1,speed/7)) /
  (1+Math.max(0,speed-30)*.067)*(surfaceId==='ice'?.85:1)*(grounded?1:.25);

export class DriveModel {
  constructor(circuit, vehicle = VEHICLES[0]) { this.vehicle = vehicle; this.reset(circuit); }

  reset(circuit, progress = START_PROGRESS, offset = 0) {
    this.circuit = circuit;
    const start = circuit.at(progress,offset);
    Object.assign(this, { x: start.x, y:start.y||0, z: start.z, heading: start.heading, vx: 0, vy:0, vz: 0,
      edgeTouching:false,edgeImpact:0,edgeHitId:0,edgeScrape:0,edgePan:0,edgeNormalX:0,edgeNormalZ:0,edgeCooldown:0,edgeClosingSpeed:0,
      grounded:true, airTime:0, pitch:0, roll:0, landing:0,activeGap:null,recoveries:0,respawned:false,recoveryRewind:0,
      braking:false, brake:0, bodyPitch:0, bodyRoll:0, heave:0, steeringAngle:0,
      pitchVelocity:0, rollVelocity:0, heaveVelocity:0, longitudinalAcceleration:0, lateralAcceleration:0,
      frontLoad:vehicleFrontLoad(this.vehicle), rearLoad:1-vehicleFrontLoad(this.vehicle), leftLoad:.5, rightLoad:.5, frontUtilization:0, rearUtilization:0,
      steer: 0, angularSpeed: 0, drift: 0, driftAngle: 0, speed: 0, slip: 0, impact: 0, distance: 0 });
    this.road = circuit.nearest(this.x, this.z, {progress,y:this.y});
    this.previousPose = {}; this.renderPose = {};
    for (const field of POSE_FIELDS) this.previousPose[field] = this.renderPose[field] = this[field];
    this.previousPose.heading = this.renderPose.heading = this.heading;
  }

  step(dt, input, surfaceId, weatherId, paceId = 'normal', brakeInput = false, throttleInput = 1) {
    for (const field of POSE_FIELDS) this.previousPose[field] = this[field];
    this.previousPose.heading = this.heading;
    this.respawned=false;
    const priorRoad=this.road;
    const activeSurface = this.circuit.surfaceAt(this.road.progress, surfaceId);
    const surface = SURFACES[activeSurface], weather = WEATHER[weatherId], vehicle = this.vehicle;
    this.braking=Boolean(brakeInput);
    // Pressure builds while held; releasing immediately restores automatic throttle.
    const pressure=typeof brakeInput==='number'?Math.max(0,Math.min(1,brakeInput)):1;
    this.brake=this.braking?damp(this.brake,pressure,3.8,dt):0;
    const speed = Math.hypot(this.vx, this.vz);
    if(this.reversing)this.stepReverse(dt,input,surface,weather,throttleInput);
    else if (vehicle.handling) this.stepHandling(dt, input, surface, weather, activeSurface, paceId, throttleInput);
    else this.stepLegacyHandling(dt, input, surface, weather, activeSurface, paceId, throttleInput);
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.distance += speed * dt;
    this.road = this.circuit.nearest(this.x, this.z, {progress:priorRoad.progress,y:this.y});

    this.impact = Math.max(0, this.impact - dt * 4);
    resolveEdgeContact(this,dt);
    this.stepHeight(dt);
    this.speed = Math.hypot(this.vx, this.vz);
    // Measure the actual velocity after collisions, not a cosmetic body rotation.
    const fx=Math.sin(this.heading),fz=Math.cos(this.heading);
    const forward = this.vx * fx + this.vz * fz;
    const lateral = this.vx * fz - this.vz * fx;
    this.driftAngle = Math.atan2(lateral, Math.max(0.1, this.reversing?-forward:forward));
    this.slip = this.speed > 3 ? Math.min(1, Math.abs(this.driftAngle) / 0.75) : 0;
    if(vehicle.handling&&!this.respawned)this.stepSuspension(dt);
    return this;
  }

  stepReverse(dt,input,surface,weather,pedal){
    const v=this.vehicle,grip=Math.min(1.1,surface.grip/9.5*v.grip*weather.grip);
    const fx=Math.sin(this.heading),fz=Math.cos(this.heading);
    const speed=this.vx*fx+this.vz*fz,side=this.vx*fz-this.vz*fx;
    this.steer=damp(this.steer,input,9*v.response,dt);
    this.steeringAngle=-.51*this.steer;
    this.drift=0;
    if(!this.grounded)return;
    const wheelbase=v.handling?.wheelbase??2*(v.design?.wheelbase??1.12);
    this.angularSpeed=damp(this.angularSpeed,Math.tan(this.steeringAngle)*speed/wheelbase,7*grip,dt);
    this.heading=wrap(this.heading+this.angularSpeed*dt);
    const forward=this.braking?Math.sign(speed)*Math.max(0,Math.abs(speed)-13*grip*dt):
      damp(speed,-6.25*Math.min(1,pedal),1.75*grip,dt);
    const lateral=side*Math.exp(-11*grip*dt);
    this.vx=forward*Math.sin(this.heading)+lateral*Math.cos(this.heading);
    this.vz=forward*Math.cos(this.heading)-lateral*Math.sin(this.heading);
    this.longitudinalAcceleration=damp(this.longitudinalAcceleration,(forward-speed)/dt,12,dt);
    this.lateralAcceleration=damp(this.lateralAcceleration,this.angularSpeed*speed,12,dt);
  }

  stepLegacyHandling(dt,input,surface,weather,activeSurface,paceId,throttleInput){
    const vehicle=this.vehicle;
    this.steer = damp(this.steer, Math.max(-1, Math.min(1, input)), 9 * vehicle.response, dt);
    const speed = Math.hypot(this.vx, this.vz);
    // Break rear traction progressively while cornering at speed. When released,
    // the tires recover over time, so momentum can carry a slide into countersteer.
    const driftTarget = Math.max(0, Math.min(1, (Math.abs(this.steer) * speed - 4) / 8));
    this.drift = damp(this.drift, driftTarget, driftTarget > this.drift ? 5 : 2.2, dt);
    const terrainGrip = activeSurface === 'dirt' || activeSurface === 'gravel' || activeSurface === 'mud' ? vehicle.looseGrip : 1;
    const grip = Math.max(0.65, surface.grip * vehicle.grip * terrainGrip * (1 - this.drift * vehicle.drift)) * weather.grip;
    // Steering always means left/right relative to the vehicle, in either camera.
    // Keep enough steering authority to recover after a head-on wall contact.
    const turn = steeringTurnRate(vehicle,speed,activeSurface);
    this.angularSpeed = damp(this.angularSpeed, -this.steer * turn * (this.grounded?1:.25), 4.5 * vehicle.yawResponse, dt);
    this.heading = wrap(this.heading + this.angularSpeed * dt);
    const fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    let forward = this.vx * fx + this.vz * fz;
    let lateral = this.vx * fz - this.vz * fx;
    const cruiseSpeed = surface.speed * PACES[paceId].speed * vehicle.speed;
    const throttle=Math.max(0,Math.min(1,Number.isFinite(throttleInput)?throttleInput:1));
    const target = cruiseSpeed * (1 - Math.abs(this.steer) * 0.08)*throttle;
    if(this.grounded){
      // Original acceleration response paired with the restored cruise ceilings.
      if(!this.braking)forward = damp(forward, target, 1.45 * vehicle.acceleration, dt);
      // Static holding avoids creeping backwards when braking at rest on a ramp.
      if(!this.braking||speed>.05)forward -= Math.sin(Math.atan(this.road.grade||0))*5*dt;
    }
    lateral *= Math.exp(-(this.grounded?grip:.05) * dt);
    this.vx = fx * forward + fz * lateral;
    this.vz = fz * forward - fx * lateral;
    if(this.braking&&this.grounded){
      const brakingGrip=Math.max(.2,Math.min(1.15,surface.grip/9.5*vehicle.grip*terrainGrip))*weather.grip;
      const currentSpeed=Math.hypot(this.vx,this.vz),deceleration=12*this.brake*brakingGrip;
      const retained=Math.max(0,currentSpeed-deceleration*dt)/Math.max(1e-9,currentSpeed);
      // Slow the real momentum, including a slide, without reversing or snapping direction.
      this.vx*=retained;this.vz*=retained;
    }
    const velocityScale = Math.min(1, cruiseSpeed * 1.08 / Math.max(0.001, Math.hypot(this.vx, this.vz)));
    this.vx *= velocityScale;
    this.vz *= velocityScale;
    this.steeringAngle=-this.steer*.35;
  }

  stepHandling(dt,input,surface,weather,activeSurface,paceId,throttleInput){
    const v=this.vehicle,h=v.handling,speed=Math.hypot(this.vx,this.vz);
    const demand=Math.max(-1,Math.min(1,Number.isFinite(input)?input:0));
    this.steer=damp(this.steer,demand,Math.abs(demand)<Math.abs(this.steer)?h.releaseRate:h.steeringRate,dt);
    const throttle=this.braking?0:Math.max(0,Math.min(1,Number.isFinite(throttleInput)?throttleInput:1));
    const loose=['dirt','gravel','mud'].includes(activeSurface)?v.looseGrip:1;
    const roadGrip=Math.max(.12,surface.grip/9.5*weather.grip*loose);
    // Acceleration shifts normal load rearwards; braking shifts it forward.
    const transfer=Math.max(-.20,Math.min(.20,this.longitudinalAcceleration/9.81*h.cgHeight/h.wheelbase));
    this.frontLoad=Math.max(.25,Math.min(.75,h.frontWeight-transfer));this.rearLoad=1-this.frontLoad;
    const lateralTransfer=Math.max(-.23,Math.min(.23,this.lateralAcceleration/9.81*h.cgHeight/h.track*.45));
    this.leftLoad=.5+lateralTransfer;this.rightLoad=.5-lateralTransfer;
    // Tire load and combined demand affect traction, independently of steering input.
    const frontLoadGrip=Math.pow(this.frontLoad/h.frontWeight,.18);
    const rearLoadGrip=Math.pow(this.rearLoad/(1-h.frontWeight),.18);
    const longitudinalDemand=Math.min(.75,Math.abs(this.longitudinalAcceleration)/(12*roadGrip));
    const frontCombined=Math.sqrt(Math.max(.35,1-longitudinalDemand**2*(h.drive==='AWD'?.38:this.brake*h.brakeBias)));
    const rearCombined=Math.sqrt(Math.max(.35,1-longitudinalDemand**2*(this.braking?1-h.brakeBias:h.drive==='RWD'?.42:.22)));
    const frontGrip=roadGrip*v.grip*h.frontGrip*frontLoadGrip*frontCombined;
    const rearGrip=roadGrip*v.grip*h.rearGrip*rearLoadGrip*rearCombined;
    const cornerDemand=Math.abs(this.steer)*speed;
    const driftTarget=Math.max(0,Math.min(1,(cornerDemand-h.driftEntry)/10));
    this.drift=damp(this.drift,driftTarget,driftTarget>this.drift?h.driftBuild:h.recovery,dt);
    // Steering remains responsive while its full-lock rate becomes gentler at high speed.
    // Grip controls lateral momentum independently of this wheel demand.
    const turn=steeringTurnRate(v,speed,activeSurface);
    const targetYaw=-this.steer*turn*(this.grounded?1:.25);
    this.angularSpeed=damp(this.angularSpeed,targetYaw,h.yawRate,dt);
    this.heading=wrap(this.heading+this.angularSpeed*dt);
    this.steeringAngle=-this.steer*(.40-.10*Math.min(1,speed/25));
    const fx=Math.sin(this.heading),fz=Math.cos(this.heading);
    let forward=this.vx*fx+this.vz*fz,lateral=this.vx*fz-this.vz*fx;
    const oldForward=forward,oldVx=this.vx,oldVz=this.vz;
    const top=surface.speed*PACES[paceId].speed*v.speed;
    if(this.grounded){
      if(throttle>0){
        const traction=Math.min(1,(h.drive==='AWD'?1.25:this.rearLoad*1.9)*roadGrip);
        const rate=h.engineForce/h.mass/Math.max(1,top)*(1+Math.min(1,Math.max(0,forward)/top))*traction;
        forward=damp(forward,top*throttle,rate,dt);
      }else if(!this.braking)forward*=Math.exp(-.18*dt);
      if(!this.braking||speed>.05)forward-=Math.sin(Math.atan(this.road.grade||0))*5*dt;
      // Scrub costs speed according to slip and cornering load, rather than an
      // arbitrary fixed speed reduction whenever a direction is held.
      forward*=Math.exp(-h.cornerDrag*(Math.abs(this.angularSpeed)*Math.min(1,speed/10)+Math.abs(lateral)*.10)*dt);
    }
    const axleGrip=(frontGrip*.40+rearGrip*.60)*(1-this.drift*h.rearSlip);
    lateral*=Math.exp(-(this.grounded?Math.max(.28,9.5*axleGrip):.05)*dt);
    this.vx=fx*forward+fz*lateral;this.vz=fz*forward-fx*lateral;
    if(this.braking&&this.grounded){
      // Each axle is limited by its current normal load. A forward bias is
      // stable, but cannot use the unloaded rear axle as if all four were equal.
      const frontCapacity=this.frontLoad/Math.max(.01,h.brakeBias);
      const rearCapacity=this.rearLoad/Math.max(.01,1-h.brakeBias);
      const brakeEfficiency=Math.min(1,frontCapacity)*h.brakeBias+Math.min(1,rearCapacity)*(1-h.brakeBias);
      const deceleration=h.brakeForce/h.mass*this.brake*Math.min(1.15,roadGrip*v.grip)*brakeEfficiency;
      const current=Math.hypot(this.vx,this.vz),retained=Math.max(0,current-deceleration*dt)/Math.max(1e-9,current);
      this.vx*=retained;this.vz*=retained;
    }
    const scale=Math.min(1,top*1.08/Math.max(.001,Math.hypot(this.vx,this.vz)));this.vx*=scale;this.vz*=scale;
    const ax=(this.vx-oldVx)/dt,az=(this.vz-oldVz)/dt;
    // Filter measured acceleration, excluding collisions, before load transfer.
    this.longitudinalAcceleration=damp(this.longitudinalAcceleration,this.grounded?(this.vx*fx+this.vz*fz-oldForward)/dt:0,12,dt);
    this.lateralAcceleration=damp(this.lateralAcceleration,this.grounded?ax*fz-az*fx:0,12,dt);
    this.frontUtilization=Math.min(2,Math.abs(this.angularSpeed)*speed/Math.max(1,9.81*frontGrip));
    this.rearUtilization=Math.min(2,Math.abs(lateral)/Math.max(1,5*rearGrip)+this.drift*h.rearSlip);
  }

  stepSuspension(dt){
    const h=this.vehicle.handling;
    const rollTarget=this.grounded?Math.max(-.12,Math.min(.12,this.lateralAcceleration*h.cgHeight/(9.81*h.track*h.rollStiffness)*.20)):0;
    const pitchTarget=this.grounded?Math.max(-.09,Math.min(.09,this.longitudinalAcceleration*h.cgHeight/(9.81*h.wheelbase*h.pitchStiffness)*.28)):0;
    const heaveTarget=this.grounded?-this.landing*h.suspensionTravel*.75:0;
    // Analytic damped spring: stable at both simulation rates, no random shake.
    for(const [key,target]of [['bodyRoll',rollTarget],['bodyPitch',pitchTarget],['heave',heaveTarget]]){
      const velocityKey=key==='bodyRoll'?'rollVelocity':key==='bodyPitch'?'pitchVelocity':'heaveVelocity';
      const omega=2*Math.PI*h.springFrequency,zeta=h.dampingRatio,wd=omega*Math.sqrt(1-zeta*zeta);
      const displacement=this[key]-target,velocity=this[velocityKey],decay=Math.exp(-zeta*omega*dt);
      const c=Math.cos(wd*dt),sn=Math.sin(wd*dt),b=(velocity+zeta*omega*displacement)/wd;
      this[key]=target+decay*(displacement*c+b*sn);
      this[velocityKey]=decay*(velocity*c-(zeta*omega*b+displacement*wd)*sn);
    }
  }

  stepHeight(dt) {
    const ground=this.road.y,along=this.vx*this.road.tx+this.vz*this.road.tz;
    const supportVy=(this.road.grade||0)*along,previousY=this.y,supported=this.road.supported!==false;
    if(this.road.gap)this.activeGap=this.road.gap;
    if(!supported)this.grounded=false;
    this.landing=Math.max(0,this.landing-dt*3);
    // Lose contact only at a physical crest; there is no procedural vibration.
    if(this.grounded&&this.vy>1&&supportVy<this.vy-24*dt-.015)this.grounded=false;
    if(this.grounded){this.y=ground;this.vy=supportVy;this.airTime=0;}
    else{
      this.airTime+=dt;this.y+=this.vy*dt-12*dt*dt;this.vy-=24*dt;
      const within=Math.abs(this.road.offset)<=this.circuit.widthAt(this.road.progress)/2-.6;
      if(supported&&within&&(!this.activeGap||previousY>=ground-.2)&&this.y<=ground&&(this.vy<=supportVy||(!this.activeGap&&previousY>=ground-.35))){
        this.landing=this.airTime>.08?Math.min(1,Math.max(0,(supportVy-this.vy)/12)):0;
        const retain=1-this.landing*.04;this.vx*=retain;this.vz*=retain;
        this.y=ground;this.vy=supportVy;this.grounded=true;this.airTime=0;this.activeGap=null;
      }
    }
    if(this.activeGap&&this.y<ground-1.2){
      const gap=this.activeGap,circuit=this.circuit,distance=this.distance,recoveries=this.recoveries+1;
      const rewind=circuit.closed?((this.road.progress-gap.recovery)%1+1)%1:Math.max(0,this.road.progress-gap.recovery);
      this.reset(circuit,gap.recovery);this.distance=distance;this.recoveries=recoveries;this.respawned=true;this.recoveryRewind=rewind;return;
    }
    const slope=(this.road.grade||0)*(Math.sin(this.heading)*this.road.tx+Math.cos(this.heading)*this.road.tz);
    this.pitch=damp(this.pitch,this.grounded?Math.atan(slope):Math.atan2(this.vy,Math.max(6,Math.hypot(this.vx,this.vz))),10,dt);
    this.roll=damp(this.roll,this.grounded?(this.road.bank||0)*Math.cos(this.heading-Math.atan2(this.road.tx,this.road.tz)):0,10,dt);
  }

  interpolated(alpha) {
    const t = Math.max(0, Math.min(1, alpha));
    for (const field of POSE_FIELDS) this.renderPose[field] = this.previousPose[field] + (this[field] - this.previousPose[field]) * t;
    this.renderPose.heading = this.previousPose.heading + wrap(this.heading - this.previousPose.heading) * t;
    this.renderPose.progress = this.road.progress;
    this.renderPose.grounded=this.grounded;this.renderPose.groundY=this.road.y;this.renderPose.airTime=this.airTime;
    this.renderPose.edgeHitId=this.edgeHitId;
    this.renderPose.braking=this.braking;this.renderPose.roadSupported=this.road.supported!==false;
    return this.renderPose;
  }
}

export class LapTracker {
  constructor(progress = START_PROGRESS,pointToPoint=false) { this.pointToPoint=pointToPoint;this.reset(progress); }
  reset(progress = START_PROGRESS) {
    this.previous = progress;
    this.nextGate = 1;
    this.time = 0;
    this.lap = 1;
    this.last = null;
    this.wrongWay = false;
    this.elapsed=0;this.lapTimes=[];this.lapStartedAt=0;
  }
  rewind(progress){this.previous=progress;this.nextGate=Math.min(this.nextGate,Math.floor(progress*8)+1);this.wrongWay=false;}
  step(dt, progress) {
    this.time += dt;
    this.elapsed += dt;
    let delta = progress - this.previous;
    if(!this.pointToPoint){
      if (delta < -0.5) delta += 1;
      if (delta > 0.5) delta -= 1;
    }
    this.wrongWay = delta < -0.00008;
    const prev = this.previous;
    this.previous = progress;
    // Ordered gates and bounded movement reject shortcuts and spawn teleports.
    if (delta <= 0 || delta > 0.06) return null;
    const gate = this.nextGate / 8;
    if (this.nextGate < 8 && prev < gate && progress >= gate) this.nextGate++;
    const crossed=this.pointToPoint?progress>=1-1e-9&&this.last===null:progress<.06;
    if (prev > 0.94 && crossed && this.nextGate === 8) {
      const crossing=this.elapsed-dt+dt*(1-prev)/delta;
      this.last=crossing-this.lapStartedAt;this.lapTimes.push(this.last);this.lapStartedAt=crossing;
      this.time=this.elapsed-crossing;
      this.lap++;
      this.nextGate = 1;
      return this.last;
    }
    return null;
  }
  get progress() { return (this.nextGate - 1) / 8; }
}

export function formatTime(seconds) {
  if (seconds == null) return '—:—.——';
  const hundredths = Math.floor(seconds * 100 + 1e-7);
  return `${Math.floor(hundredths / 6000)}:${String(Math.floor(hundredths / 100) % 60).padStart(2, '0')}.${String(hundredths % 100).padStart(2, '0')}`;
}
