import { rollTick } from './rally-roll.js';
import { checkLake,sinkTick } from './rally-water.js';
import { AutoBox } from '../studio/p2/gearbox.js';
import { resolveBoulders } from './rally-boulders.js';
import { DriveModel } from './physics.js';
import { CRASH_SECONDS, OFF_COURSE_LIMIT, RECOVERY_SECONDS, bankHeight, smoothStep, stageType } from './rally-stage.js';

// On a rally stage the timed course is narrower than the supporting terrain.
// This view is private to the tyre solver. Timing, AI, geometry and conventional
// circuits keep the unmodified route, including its varying width and gaps.
function terrainSupport(route,type){
  const terrain=Object.create(route);
  const deck=route.config.saharaRoute&&route.layout.sections.find(s=>s.spec.kind==='bridge');
  terrain.route=route;
  terrain.widthAt=()=>Infinity;
  terrain.nearest=(x,z,options)=>{
    const road=route.nearest(x,z,options);
    const d=road.distance-route.widthAt(road.progress)/2;
    const m=road.progress*route.length;
    road.edgeDistance=d;
    const wood=deck&&m>=deck.from&&m<=deck.to&&d<=.9;
    road.wood=!!wood;
    road.terrainHeight=bankHeight(type,wood?-3:d,m);
    road.y+=road.terrainHeight;
    return road;
  };
  return terrain;
}

// Read the result of each fixed simulation step for sound and VFX. The
// verified time-trial solver remains independent of the presentation state.
class RaceDrive extends DriveModel {
  reset(circuit,progress,offset){
    super.reset(circuit,progress,offset);
    this.transmission=new AutoBox();
    this.contactPulse=null;this.pulseCooldown=0;
  }
  // Render-only event. Do not retrigger damage or audio during sustained contact.
  contactKick(nx,nz,strength){
    if(this.pulseCooldown>0&&strength<=this.contactPulse.strength+.18)return;
    this.contactPulse={nx,nz,strength};this.pulseCooldown=.15;
  }
  step(dt,input,surface,weather,pace,brake,throttle){
    super.step(dt,input,surface,weather,pace,brake,throttle);
    this.pulseCooldown=Math.max(0,this.pulseCooldown-dt);
    if(!this.respawned)this.transmission.step(dt,this.speed,throttle,this.braking);
    return this;
  }
  interpolated(alpha){
    const pose=super.interpolated(alpha);
    // The hit ID is discrete. Sample its normal and strength from the same tick.
    pose.edgeImpact=this.edgeImpact;pose.edgeNormalX=this.edgeNormalX;pose.edgeNormalZ=this.edgeNormalZ;
    pose.contactPulse=this.contactPulse;
    pose.transmission=this.transmission;
    pose.throttle=this.transmission.pedal;
    return pose;
  }
}

export function createDrive(circuit,vehicle){
  return stageType(circuit.config)?new RallyDrive(circuit,vehicle):new RaceDrive(circuit,vehicle);
}

export const scoringProgress=car=>car.rally?.progress??car.road.progress;

// Clock the whole excursion on fixed simulation ticks. The three-second
// stop is served on track so the timer, rivals, ghost and results all agree.
class RallyDrive extends RaceDrive {
  reset(circuit,progress=0,offset=0){
    const route=circuit.route||circuit,type=stageType(route.config);
    const support=this.circuit?.route===route?this.circuit:terrainSupport(route,type);
    super.reset(support,progress,offset);
    this.y=this.previousPose.y=this.renderPose.y=this.road.y;
    this.rally={type,progress,offTime:0,drag:0,penaltyLeft:0,penaltyTotal:0,respawn:false};
  }

  step(dt,input,surface,weather,pace,brake=false,throttle=1){
    const state=this.rally;
    this.respawned=state.respawn=false;
    if(state.penaltyLeft>0){
      state.penaltyLeft=Math.max(0,state.penaltyLeft-dt);
      if(state.penaltyLeft<1e-9)state.penaltyLeft=0;
      return this;
    }
    if(state.roll){
      rollTick(this,dt);
      resolveBoulders(this,dt,true);
      return this.excursion(dt);
    }
    if(state.sink){
      sinkTick(this,dt);
      return this.excursion(dt);
    }
    // Loose ground packs progressively under the tyres. A shallow cut
    // scrubs less speed than deep sand, snow or mud. Release smoothly too.
    if(state.offTime>0||state.drag>0){
      const target=state.offTime>0 ? .34+.66*smoothStep(0,3.6,this.road.edgeDistance) : 0;
      state.drag+=(target-state.drag)*(1-Math.exp(-dt*(target>state.drag?3.2:10)));
      if(state.drag<.0001)state.drag=0;
      if(this.grounded){
        const resistance=Math.exp(-dt*state.drag*.42);
        this.vx*=resistance;this.vz*=resistance;
        throttle=Math.min(throttle,1-.34*state.drag);
      }
    }
    super.step(dt,input,surface,weather,pace,brake,throttle);
    if(this.respawned){ // Existing failed jump recovery on authored layouts.
      this.rally.penaltyTotal=state.penaltyTotal;
      return this;
    }
    if(!this.vehicle.handling)this.stepSuspension(dt);
    if(this.road.supported===false||this.activeGap)return this;
    if(state.escapeLeft>0)state.escapeLeft-=dt;
    resolveBoulders(this,dt);
    if(state.roll)return this.excursion(dt);
    if(this.road.edgeDistance<=0){
      state.offTime=0;state.progress=this.road.progress;
      return this;
    }
    checkLake(this);
    return this.excursion(dt);
  }

  excursion(dt){
    const state=this.rally;
    state.offTime+=dt;
    const overtime=state.offTime>OFF_COURSE_LIMIT+1e-9;
    if(overtime||state.roll?.age>=CRASH_SECONDS-1e-9){
      const count=this.recoveries+1,travel=this.distance;
      // Progress was frozen on departure. An excursion cannot collect
      // split gates or finish the lap, and returning never rewinds twice.
      super.reset(this.circuit,state.progress);
      this.y=this.previousPose.y=this.renderPose.y=this.road.y;
      this.recoveries=count;this.distance=travel;
      this.respawned=state.respawn=true;
      state.sink=state.roll=null;
      state.offTime=0;state.drag=0;state.escapeLeft=0;state.strike=null;
      // The wreck already cost real race time. Only an expired excursion
      // incurs the stage's separate stop, never two recoveries.
      state.penaltyLeft=overtime?RECOVERY_SECONDS:0;
      state.penaltyTotal+=state.penaltyLeft;
    }
    return this;
  }

  // Resolve the bank under all four wheels in the vehicle's own frame.
  // The road centre sample supports the tyres. The shell compresses over
  // a crest and extends in a hollow. All samples use the mesh's profile.
  stepSuspension(dt){
    const {handling:h,design}=this.vehicle,road=this.road;
    let pitch=0,roll=0,heave=0;
    if(this.grounded&&!road.wood&&road.edgeDistance> -4){
      const type=this.rally.type,d=road.edgeDistance,m=road.progress*this.circuit.length;
      const base=h?.wheelbase??2*(design?.wheelbase??1),track=h?.track??1.94*(design?.width??.72);
      const fx=Math.sin(this.heading),fz=Math.cos(this.heading),side=Math.sign(road.offset);
      const along=fx*road.tx+fz*road.tz,across=fx*road.nx+fz*road.nz;
      const fd=side*across*base/2,fm=along*base/2,rd=side*along*track/2,rm=-across*track/2;
      const fl=bankHeight(type,d+fd-rd,m+fm-rm),fr=bankHeight(type,d+fd+rd,m+fm+rm);
      const rl=bankHeight(type,d-fd-rd,m-fm-rm),rr=bankHeight(type,d-fd+rd,m-fm+rm);
      pitch=Math.atan((fl+fr-rl-rr)/(2*base));
      roll=Math.atan((fr+rr-fl-rl)/(2*track));
      const travel=(h?.suspensionTravel??.08)*.65;
      heave=Math.max(-travel,Math.min(travel,((fl+fr+rl+rr)*.25-road.terrainHeight)*1.55));
      // Match the ground-following filter in DriveModel.stepHeight. The
      // remaining quarter goes through the softer sprung body below.
      const follow=.75*(1-Math.exp(-10*dt));
      this.pitch+=pitch*follow;this.roll+=roll*follow;
      pitch*=.25;roll*=.25;
    }
    // Shift the spring's rest pose without changing its handling targets,
    // wheel loads, ground contact or the authored jump/landing behaviour.
    this.bodyPitch-=pitch;this.bodyRoll-=roll;this.heave-=heave;
    if(h)super.stepSuspension(dt);
    else{
      // Collection cars have a sprung shell but no per-model spring rates.
      const decay=Math.exp(-9*dt);
      this.bodyPitch*=decay;this.bodyRoll*=decay;this.heave*=decay;
    }
    this.bodyPitch+=pitch;this.bodyRoll+=roll;this.heave+=heave;
  }

  interpolated(alpha){
    const pose=super.interpolated(alpha);
    pose.rollover=this.rally.roll??null;
    pose.rollAlpha=Math.max(0,Math.min(1,alpha));
    pose.sink=this.rally.sink??null;
    pose.rockStrike=this.rally.strike;
    pose.offRoad=this.rally.offTime>0;
    pose.edgeDistance=this.road.edgeDistance;
    pose.recovering=this.rally.penaltyLeft>0;
    return pose;
  }
}
