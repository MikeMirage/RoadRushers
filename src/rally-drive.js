import {forestRoad,forestWeather,basin} from './sweden-stage.js';
import {SURFACES,WEATHER} from './config.js';
import {tyreTerrain} from './car-progression.js';
import { winterSites,springSnow,powderAt } from './winter-pass.js';
import { accumulateDamage,impairedVehicle,steeringShake } from './race-damage.js';
import { sandProfile } from './road-relief.js';
import { snowPatches, snowSurface, snowTyres } from './snowpack.js';
import { releaseBank,rollTick } from './rally-roll.js';
import { checkLake,sinkTick,terrainSampler,SEA } from './rally-water.js';
import {mallorcaWind} from './mallorca-stage.js';
import {crosswindStep,swash} from './iceland-stage.js';
import { AutoBox } from '../studio/p2/gearbox.js';
import { rockFloor } from './rally-stone.js';
import { resolveBoulders } from './rally-boulders.js';
import { DriveModel, LapTracker as CircuitTimer } from './physics.js';
import { crashRecovery, OFF_COURSE_LIMIT, REVIVE_SECONDS, reviveHidden, WATER_SECONDS, HOLD_SECONDS, bankHeight, smoothStep, stageType, rallyDrivingSurface } from './rally-stage.js';

// Project the previous momentum onto the new tangent. Drive and braking
// impulses share the finite grip available on the slope. Gravity still
// acts down the fall line with the throttle held or the wheels locked.
function slopeGrip(car,dt,grade,cross,fx,fz,blend){
  const r=car.rally
  const slope=Math.hypot(grade,cross)*blend
  const loose=smoothStep(.32,.73,slope)
  r.skid=0
  if(!loose)return
  const nx=(grade*fx+cross*fz)*blend/slope,nz=(grade*fz-cross*fx)*blend/slope
  const denom=1+slope*slope
  const uphill=r.vx*nx+r.vz*nz
  const normalSpeed=Math.max(0,uphill*slope-car.vy)
  const projection=normalSpeed*slope/denom
  const vX=r.vx-nx*projection,vZ=r.vz-nz*projection
  const dx=car.vx-r.vx,dz=car.vz-r.vz
  const demand=Math.hypot(dx,dz,(dx*nx+dz*nz)*slope)
  const grip=(r.type==='snow'?.32:.54)*9.81*dt/Math.sqrt(denom)
  const applied=Math.min(1,grip/Math.max(1e-8,demand))
  const slide=9.81*dt*slope/denom
  const scrub=Math.max(0,uphill-projection)*(1-Math.exp(-dt*slope*1.52))
  car.vx+=loose*(vX+applied*dx-(slide+scrub)*nx-car.vx)
  car.vz+=loose*(vZ+applied*dz-(slide+scrub)*nz-car.vz)
  r.skid=loose*Math.max(1-applied,Math.min(1,Math.abs(uphill)*.24))
}

// On a rally stage the timed course is narrower than the supporting terrain.
// This view is private to the tyre solver. Timing, AI, geometry and conventional
// circuits keep the unmodified route, including its varying width and gaps.
function terrainSupport(route,type){
  const terrain=Object.create(route);
  const spring=route.config.spring&&winterSites(route);
  const deck=(route.config.saharaRoute||route.config.nord||route.config.nordLoop)&&route.layout.sections.find(s=>s.spec.kind==='bridge');
  terrain.route=route;
  if(type==='sand')terrain.sandProfile=sandProfile(route);
  terrain.widthAt=()=>Infinity;
  terrain.nearest=(x,z,options)=>{
    const road=route.nearest(x,z,options);
    if(type==='forest')return forestRoad(route,road);
    const d=road.distance-route.widthAt(road.progress)/2;
    const m=road.progress*route.length;
    road.edgeDistance=d;
    if(spring){
      road.packed=Math.max(springSnow(spring,m),smoothStep(-.35,1.45,d));
      road.powder=powderAt(spring,m);
    }
    const elevated=!!deck&&m>=deck.from&&m<=deck.to&&d<=.9;
    road.wood=elevated&&!route.config.nordLoop;
    road.viaduct=elevated&&!!route.config.nordLoop;
    road.terrainHeight=bankHeight(type,elevated?-3:d,m);
    if(spring&&m>=spring.span.start&&m<spring.span.land){
      const span=spring.span;
      road.viaduct=d<=.2&&m<=span.lip;
      if(road.viaduct||!road.supported){
        road.terrainHeight=-.14+span.lift(m);
        road.grade+=span.grade(m);
      }
    }
    road.y+=road.terrainHeight;
    return road;
  };
  return terrain;
}

// Read the result of each fixed simulation step for sound and VFX. The
// verified time-trial solver remains independent of the presentation state.
const damp = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Point-to-point events finish at progress 1, without wrapping the start.
// Retain the certified lap clock and its ordered split checks for loops.
export class LapTracker extends CircuitTimer {
  constructor(progress=0,pointToPoint=false){
    super(progress);this.pointToPoint=pointToPoint;
  }
  step(dt,progress){
    if(!this.pointToPoint)return super.step(dt,progress);
    const previous=this.previous;
    if(progress>=1-1e-9&&previous>.94&&this.last===null&&progress>previous){
      const result=super.step(dt,0);
      this.previous=progress;
      return result;
    }
    if(Math.abs(progress-previous)>.5){
      this.time+=dt;this.elapsed+=dt;this.previous=progress;
      this.wrongWay=progress<previous;
      return null;
    }
    return super.step(dt,progress);
  }
}

class RaceDrive extends DriveModel {
  // A monotonic simulation clock keeps hit times valid across rescues,
  // even while rolling or invisible. A fresh run clears the wear snapshot.
  damageTime=0;
  step(dt,input,surface,weather,pace,brake,throttle){
    this.damageTime+=dt;
    const result=this.stepVehicle(dt,input,surface,weather,pace,brake,throttle);
    // Contacts are solved after movement. Count a pair touching on the very
    // last protected step, even if it wasn't touching on the preceding one.
    this.reviveEndsNow=!this.respawned&&this.reviveLeft>0&&this.reviveLeft<=dt+1e-9;
    this.reviveLeft=this.respawned?REVIVE_SECONDS:this.reviveLeft>dt+1e-9?this.reviveLeft-dt:0;
    return result;
  }
  applyImpact(hit){
    const wear=accumulateDamage(this,hit);
    if(wear===this.wear)return;
    if(wear.severity>0&&this.wear?.severity!==wear.severity)
      this.impaired=impairedVehicle(this.vehicle,wear.severity);
    this.wear=wear;
    // Keep contact coordinates in the simulation frame, independent of
    // interpolation and camera. Rally scenery has its own persistent event.
    this.bodyStrike=hit;
  }
  drivingSurface(id){
    const g=this.road.forest,terrain=g?.branch?g.surface:id;
    if(this.homologated||g?.wood)return terrain;
    return rallyDrivingSurface(this.rally?.type,terrain);
  }
  contactSurface(surface,dt,activeSurface,weather){
    let wet=weather===WEATHER.rain;
    const terrain=this.road.forest?.branch?this.road.forest.surface:activeSurface;
    if(this.drivingSurface(activeSurface)!==terrain){
      // Use the entire Sahara contact, including on the wet sections of
      // Brazil. Regional water still renders. Global weather is applied once.
      surface=SURFACES.asphalt;
      activeSurface='sand';
    }else if(this.road.forest){
      const {forest:g,sheltered,progress,edgeDistance:d}=this.road;
      const water=sheltered?0:forestWeather(this.rally.forestTime,g.japan,g.brasil,progress,g.iceland,g.mallorca).water;
      const m=this.circuit.length*progress;
      const pool=!g.dry&&!g.wood&&!sheltered&&d<0&&(!g.mallorca||water>.07)&&
        (basin(m,g.local,g.mud,water)>0||swash(g,m,this.rally.forestTime)>.05);
      const bed=g.wood?SURFACES.asphalt:g.branch?SURFACES[g.surface]:surface;
      activeSurface=g.beach>.5?'sand':g.wood?'asphalt':g.branch?g.surface:activeSurface;
      wet||=pool||water>.2;
      const grip=bed.grip*(1-water*(g.wood?.31:g.mud?.18:.13))*(pool?.77:1)*(1-.24*g.leaves)*(1-.16*g.beach)*(1-(g.stone||0)*(.045+.085*water));
      const loose=smoothStep(-.19,.58,d);
      surface={...bed,grip:grip+(Math.min(3.65,grip*.67)-grip)*loose};
    }
    // Apply compound after the snow/forest model, at the actual contact patch.
    // The sealed Time Attack simulation never imports race equipment.
    if(this.vehicle.tyres){
      const ground=tyreTerrain(activeSurface,this.rally?.type,weather===WEATHER.snow?'snow':wet?'rain':'clear');
      surface={...surface,grip:surface.grip*(1+this.vehicle.tyres[ground]/100)};
    }
    const gripLoss=this.contactSlip;
    if(!gripLoss)return surface;
    this.contactSlip=gripLoss>.005?gripLoss*Math.exp(-4.3*dt):0;
    return {...surface,grip:surface.grip*(1-.74*gripLoss)};
  }
  stepHandling(dt,input,surface,weather,activeSurface,pace,throttle){
    surface=this.contactSurface(snowSurface(this,surface),dt,activeSurface,weather);
    if(this.reversing)return this.stepReverse(dt,input,surface,weather,throttle);
    return super.stepHandling(dt,input,surface,weather,this.drivingSurface(activeSurface),pace,throttle);
  }
  stepLegacyHandling(dt,input,surface,weather,activeSurface,pace,throttle){
    surface=this.contactSurface(snowSurface(this,surface),dt,activeSurface,weather);
    if(this.reversing)return this.stepReverse(dt,input,surface,weather,throttle);
    const pedal=this.brake;
    this.brake*=this.vehicle.brakePower??1;
    try{return super.stepLegacyHandling(dt,input,surface,weather,this.drivingSurface(activeSurface),pace,throttle);}
    finally{this.brake=pedal;}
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
    const forward=this.braking?Math.sign(speed)*Math.max(0,Math.abs(speed)-13*grip*dt*(v.brakePower??1)):
      damp(speed,-6.25*Math.min(1,pedal),1.75*grip,dt);
    const lateral=side*Math.exp(-11*grip*dt);
    this.vx=forward*Math.sin(this.heading)+lateral*Math.cos(this.heading);
    this.vz=forward*Math.cos(this.heading)-lateral*Math.sin(this.heading);
    this.longitudinalAcceleration=damp(this.longitudinalAcceleration,(forward-speed)/dt,12,dt);
    this.lateralAcceleration=damp(this.lateralAcceleration,this.angularSpeed*speed,12,dt);
  }
  reset(circuit,progress,offset){
    super.reset(circuit,progress,offset);
    this.wear=this.impaired=null;
    this.transmission=new AutoBox(this.vehicle.powertrain);
    this.stopHold=0;this.reversing=false;
    this.slideTime=this.burst=this.cooldown=0;
    this.contactPulse=null;this.pulseCooldown=0;this.contactSlip=0;
    this.bodyStrike=null;
    this.reviveLeft=0;this.reviveEndsNow=false;
    if(this.reviveOverlaps){
      for(const other of this.reviveOverlaps)other.reviveOverlaps.delete(this);
      this.reviveOverlaps.clear();
    }
  }
  // Render-only event. Do not retrigger damage or audio during sustained contact.
  contactKick(nx,nz,strength,trunk=false){
    if(!trunk&&this.pulseCooldown>0&&strength<=this.contactPulse.strength+.18)return;
    this.contactPulse={nx,nz,strength,trunk};this.pulseCooldown=.15;
  }
  // A controlled slide charges a single burst. Trigger on the exit and
  // require another continuous drift after the cooldown. No render timers.
  stepNitro(dt,throttle,brake){
    if(this.homologated||!this.vehicle.nitro||this.reversing||!this.grounded||this.speed<6||this.impact>.1){
      this.slideTime=this.burst=0;
      return;
    }
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.burst=brake||throttle<.55?0:Math.max(0,this.burst-dt);
    if(this.cooldown>0)return;
    if(this.drift>.32&&this.slip>.075)this.slideTime+=dt;
    else if(this.drift<.19||this.slip<.04){
      if(this.slideTime>=.35&&throttle>=.55&&!brake){
        this.burst=1.2;this.cooldown=4;
      }
      this.slideTime=0;
    }
  }
  stepVehicle(dt,input,surface,weather,pace,brake,throttle){
    // Only a continued brake command at a complete stop selects reverse.
    // The short neutral interval lets a player stop without backing up.
    const pedal=Number(brake)||0;
    if(!this.reversing){
      this.stopHold=pedal>.05&&this.grounded&&Math.hypot(this.vx,this.vz)<.001?this.stopHold+dt:0;
      if(this.stopHold>=.32)this.reversing=true;
    }else if(!pedal&&this.speed<.001){
      this.reversing=false;this.stopHold=0;
    }
    if(this.reversing){throttle=pedal;brake=!pedal;}
    const original=this.vehicle,wear=this.wear,impaired=this.impaired,hitId=this.edgeHitId;
    if(impaired&&!this.homologated){
      input=Math.max(-1,Math.min(1,input+steeringShake(this)));
      this.vehicle=impaired;
    }
    if(this.rally?.snow&&!this.homologated&&this.road.edgeDistance<=.2&&(this.road.packed??1)>.5)this.vehicle=snowTyres(this.vehicle);
    if(original.nitro){
      this.stepNitro(dt,throttle??1,brake);
      if(this.burst>0){
        const source=this.vehicle;
        if(this.burstSource!==source){
          this.burstSource=source;
          const factor=1+original.nitro;
          this.burstVehicle={...source,acceleration:source.acceleration*factor,
            handling:source.handling&&{...source.handling,engineForce:source.handling.engineForce*factor}};
        }
        this.vehicle=this.burstVehicle;
      }
    }
    try{super.step(dt,input,surface,weather,pace,brake,throttle);}
    finally{this.vehicle=original;}
    if(this.respawned){
      this.wear=wear;this.impaired=impaired;
    }else if(this.edgeHitId!==hitId){
      // resolveEdgeContact already applies the rebound and the suspension kick.
      const along=this.edgeNormalX*Math.sin(this.heading)+this.edgeNormalZ*Math.cos(this.heading);
      const reach=Math.sign(along)*(original.handling?.wheelbase??2.1)*.5*Math.min(1,Math.abs(along)*4);
      this.applyImpact({x:this.x+.8*this.edgeNormalX+reach*Math.sin(this.heading),
        z:this.z+.8*this.edgeNormalZ+reach*Math.cos(this.heading),strength:this.edgeClosingSpeed/15,
        normalSpeed:this.edgeClosingSpeed});
    }
    if(this.reversing){
      const fx=Math.sin(this.heading),fz=Math.cos(this.heading);
      this.driftAngle=Math.atan2(this.vx*fz-this.vz*fx,Math.max(.1,-this.vx*fx-this.vz*fz));
      this.slip=this.speed>3?Math.min(1,Math.abs(this.driftAngle)/.75):0;
    }
    this.pulseCooldown=Math.max(0,this.pulseCooldown-dt);
    if(!this.respawned)this.transmission.step(dt,this.speed,throttle,this.braking);
    return this;
  }
  interpolated(alpha){
    const pose=super.interpolated(alpha);
    // The hit ID is discrete. Sample its normal and strength from the same tick.
    pose.edgeImpact=this.edgeImpact;pose.edgeNormalX=this.edgeNormalX;pose.edgeNormalZ=this.edgeNormalZ;
    pose.respawned=pose.recovering=this.respawned;
    pose.reviveLeft=this.reviveLeft;
    pose.reviveHidden=reviveHidden(this.reviveLeft);
    pose.bodyStrike=this.bodyStrike;
    pose.contactPulse=this.contactPulse;
    pose.wear=this.wear;
    pose.damageTravel=this.distance;
    pose.damageTime=this.damageTime;
    pose.reversing=this.reversing;
    pose.transmission=this.transmission;
    pose.nitro=this.burst>0;
    pose.throttle=this.transmission.pedal;
    return pose;
  }
}

export function createDrive(circuit,vehicle){
  return stageType(circuit.config)?new RallyDrive(circuit,vehicle):new RaceDrive(circuit,vehicle);
}

export const scoringProgress=car=>car.rally?.progress??car.road.progress;

const wheelFields=['wheelFL','wheelFR','wheelRL','wheelRR'];

// Only the excursion is timed. The player can drive immediately after rescue.
class RallyDrive extends RaceDrive {
  reset(circuit,progress=0,offset=0){
    const route=circuit.route||circuit,type=stageType(route.config);
    const support=this.circuit?.route===route?this.circuit:terrainSupport(route,type);
    super.reset(support,progress,offset);
    this.y=this.previousPose.y=this.renderPose.y=this.road.y;
    this.rally={type,progress,offTime:0,drag:0,respawn:false};
    if(type==='forest')this.rally.forestTime=0;
    if(type==='snow')this.rally.snow={field:snowPatches(route)};
    if(type==='sand'){
      this.rally.contacts=new Float32Array(4);
      this.rally.prior=new Float32Array(4);
    }
  }

  stepVehicle(dt,input,surface,weather,pace,brake=false,throttle=1){
    if(this.rally.type==='forest')this.rally.forestTime+=dt;
    const before=this.rally.strike;
    this.stepRally(dt,input,surface,weather,pace,brake,throttle);
    const hit=this.rally.strike;
    if(hit&&hit!==before)this.applyImpact(hit);
    return this;
  }
  stepRally(dt,input,surface,weather,pace,brake,throttle){
    const state=this.rally;
    this.respawned=state.respawn=false;
    if(state.sink){
      sinkTick(this,dt);
      return this.excursion(dt);
    }
    if(state.roll){
      rollTick(this,dt);
      if(this.road.edgeDistance>0&&this.road.y<=SEA+.02)checkLake(this);
      if(state.sink)return this.excursion(dt);
      resolveBoulders(this,dt,true);
      if(!state.roll&&this.road.edgeDistance<=0){
        state.rescueHold=null;
        state.stillTime=state.crashTime=0;state.offTime=0;state.progress=this.road.progress;
        return this;
      }
      return this.excursion(dt);
    }
    // Loose ground packs progressively under the tyres. A shallow cut
    // scrubs less speed than deep sand, snow or mud. Release smoothly too.
    if(!state.crashTime)state.rescueHold=null;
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
    if(this.road.forest?.iceland&&!this.homologated)crosswindStep(this,dt);
    if(this.road.forest?.mallorca&&!this.homologated)crosswindStep(this,dt,mallorcaWind);
    if(this.road.forest&&this.grounded&&this.road.bank){
      const camber=-9.81*Math.sin(this.road.bank)*dt;
      this.vx+=camber*this.road.nx;this.vz+=camber*this.road.nz;
    }
    state.vx=this.vx;state.vz=this.vz;state.skid=0;
    super.stepVehicle(dt,input,surface,weather,pace,brake,throttle);
    if(this.respawned)return this; // Existing failed jump recovery on authored layouts.
    if(state.roll)return this.excursion(dt);
    this.slip=Math.max(this.slip,state.skid);
    if(!this.vehicle.handling)this.stepSuspension(dt);
    if(this.road.supported===false||this.activeGap)return this;
    if(state.escapeLeft>0)state.escapeLeft-=dt;
    resolveBoulders(this,dt);
    if(state.roll)return this.excursion(dt);
    if(this.road.edgeDistance<=0){
      state.rescueHold=null;
      state.stillTime=state.crashTime=0;state.offTime=0;state.progress=this.road.progress;
      return this;
    }
    if(!state.rockSupport)checkLake(this);
    return this.excursion(dt);
  }

  excursion(dt){
    const state=this.rally;
    state.offTime+=dt;
    const overtime=state.offTime>OFF_COURSE_LIMIT+1e-9;
    const hold=state.rescueHold;
    if(hold)hold.elapsed+=dt;
    const forced=hold&&hold.elapsed>=HOLD_SECONDS-1e-9;
    const automatic=state.sink
      ? !state.sink.falling&&state.sink.age>=WATER_SECONDS-1e-9
      : crashRecovery(this,dt)||(!state.crashTime&&overtime);
    if(forced||automatic){
      const count=this.recoveries+1,travel=this.distance;
      // Progress was frozen on departure. An excursion cannot collect
      // split gates or finish the lap, and returning never rewinds twice.
      const {wear,impaired}=this;
      super.reset(this.circuit,state.progress);
      this.wear=wear;this.impaired=impaired;
      this.y=this.previousPose.y=this.renderPose.y=this.road.y;
      this.recoveries=count;this.distance=travel;
      this.respawned=state.respawn=true;
      state.rescueHold=state.sink=state.roll=null;
      state.contacts?.fill(0);state.prior?.fill(0);
      state.mesh=state.airborne=false;state.noseRate=state.bankRate=state.skid=0;
      state.offTime=0;state.drag=0;state.escapeLeft=0;state.strike=null;
      state.stillTime=state.crashTime=0;state.rockSupport=false;
    }
    return this;
  }

  // On the timed bed, including authored jumps, keep the homologated
  // solver. Beyond the berm the four contact patches move onto the mesh.
  stepHeight(dt){
    const road=this.road,r=this.rally,at=terrainSampler(this.circuit.route);
    const d=road.edgeDistance;
    r.rockSupport=false;
    if((this.activeGap||road.gap)&&this.circuit.route.config.spring){
      // Keep the nose above the receiving slope at touchdown. Unlike the
      // velocity vector, chassis pitch is constrained by the front axle.
      super.stepHeight(dt);
      if(road.supported&&!this.respawned){
        const clearance=Math.max(0,this.y-road.y);
        const slope=Math.atan(road.grade||0);
        const limit=Math.min(.27,clearance/2.1);
        this.pitch=Math.max(slope-limit,Math.min(slope+limit,this.pitch));
      }
      return;
    }
    if(!at||road.wood||road.viaduct||road.supported===false||this.activeGap||d<=0&&!r.airborne){
      r.mesh=false;r.airborne=false;r.bankRate=r.noseRate=0;
      return super.stepHeight(dt);
    }
    const {x,z,heading,vehicle:v}=this,centre=at(x,z);
    if(centre.d<0&&d>2){r.mesh=false;return super.stepHeight(dt);}
    const base=v.handling?.wheelbase??2*(v.design?.wheelbase??1.04);
    const track=v.handling?.track??1.87*(v.design?.width??.8);
    const fx=Math.sin(heading),fz=Math.cos(heading);
    const wheel=(i,j)=>{
      const sx=x+fx*i+fz*j,sz=z+fz*i-fx*j;
      const ground=Math.max(SEA,at(sx,sz).height);
      const h=rockFloor(this.circuit.route,sx,sz,this.y+.19,ground);
      if(h>ground)r.rockSupport=true;
      return h;
    };
    const fl=wheel(base/2,-track/2),fr=wheel(base/2,track/2);
    const rl=wheel(-base/2,-track/2),rr=wheel(-base/2,track/2);
    const pitch=Math.atan2(fl+fr-rl-rr,2*base),bank=Math.atan2(fr+rr-fl-rl,2*track);
    // A single hanging wheel cannot pull the chassis through the other
    // three. A bridge drop, on the other hand, can release both axles.
    const blend=smoothStep(0,1.65,d);
    const mesh=Math.max((fl+rr)*.5,(fr+rl)*.5,Math.max(SEA,centre.height)-.07);
    const roadBase=road.y,baseFloor=roadBase+(mesh-roadBase)*blend;
    const floor=rockFloor(this.circuit.route,x,z,this.y+.19,baseFloor);
    r.rockSupport||=floor>baseFloor;
    if(r.rockSupport&&this.vy<-4&&this.y+this.vy*dt<=floor+.003){
      const strength=Math.min(1,-this.vy/13);
      r.strike={x:x+fx*base*.5,z:z+fz*base*.5,strength};
      this.contactKick(fx,fz,strength);
    }
    const channel=!r.rockSupport&&at.overChannel?.(x,z)&&centre.height<SEA-.16;
    const g=24-(24-9.81)*blend,freeY=this.y+(this.vy-.5*g*dt)*dt;
    // Compare the ballistic path to the new contact plane, not merely
    // the height at the centre. A convex crest cannot pull the car down.
    const rise=(floor-this.y)/dt;
    const leaving=this.vy>1&&rise<this.vy-g*dt;
    const airborne=channel||freeY>floor+(this.grounded&&!leaving?.88*dt:0);
    r.mesh=true;r.airborne=airborne;
    road.y=floor;
    this.landing=Math.max(0,this.landing-dt*3);
    const cross=Math.tan(bank),grade=Math.tan(pitch);
    const highSide=Math.abs(bank)*blend;
    const falling=this.vy< -3&&this.airTime>.29;
    const exposed=highSide>.25&&airborne&&floor<roadBase-.34&&this.airTime<.10;
    const tip=highSide>.73&&!airborne&&d>1.45;
    const landing=falling&&!airborne&&Math.abs(bank-this.roll)>.22;
    // Front and rear wheels can also lose support together. Detect that
    // ledge while one axle is still loaded, before the flight assist has
    // time to steer the nose towards the velocity vector.
    const across=Math.abs(pitch-this.pitch)*blend;
    const lip=airborne&&this.airTime<.12&&across>.27&&floor<roadBase-.38&&
      roadBase-Math.max(SEA,at(x+this.vx*.22,z+this.vz*.22).height)>2.45;
    const cliff=airborne&&this.y-floor>2.45&&floor<roadBase-2.2;
    const heavy=falling&&!airborne&&this.vy< -9;
    if(!channel&&(exposed||tip||landing||lip||cliff||heavy)){
      const axles=lip||cliff||heavy||exposed?{base,pitch:pitch*blend,rate:r.noseRate||0}:null;
      releaseBank(this,bank*blend,track,r.bankRate||0,axles);
      return;
    }
    if(airborne){
      this.grounded=false;this.airTime+=dt;
      this.y=freeY;this.vy-=g*dt;
      const aim=Math.atan2(this.vy,Math.max(5,Math.hypot(this.vx,this.vz)));
      this.pitch+=(aim-this.pitch)*(1-Math.exp(-3.5*dt));
      this.roll+=(r.bankRate||0)*dt;
    }else{
      slopeGrip(this,dt,grade,cross,fx,fz,blend);
      const slope=grade*(this.vx*fx+this.vz*fz)+cross*(this.vx*fz-this.vz*fx);
      const along=Math.hypot(this.vx,this.vz);
      const support=Math.min(11.5,Math.max(-11.5,slope))*blend/
        Math.hypot(1,slope/Math.max(1,along));
      if(this.airTime>.08){
        this.landing=Math.max(0,Math.min(1,(support-this.vy)/10));
        if(this.landing>.12)this.contactKick(fx,fz,this.landing*.55);
      }
      this.y=floor;
      // Suspension can push the chassis up. A falling contact plane
      // cannot accelerate it downward faster than gravity.
      this.vy+=Math.max(-g*dt,(support-this.vy)*(this.grounded?1-Math.exp(-28*dt):1));
      this.airTime=0;this.grounded=true;
      const follow=1-Math.exp(-13*dt);
      const nose=(pitch-this.pitch)*follow;
      const previous=r.noseRate||0,limit=Math.sqrt(2*g/base);
      r.noseRate=Math.max(-limit,Math.min(limit,previous+(nose/dt-previous)*(1-Math.exp(-dt*8))));
      this.pitch+=nose;
      const delta=(bank-this.roll)*follow;
      const rate=r.bankRate||0;
      const maxRate=Math.sqrt(2*g/track);
      r.bankRate=Math.max(-maxRate,Math.min(maxRate,rate+(delta/dt-rate)*(1-Math.exp(-dt*8))));
      this.roll+=delta;
    }
  }

  // Resolve the bank under all four wheels in the vehicle's own frame.
  // The road centre sample supports the tyres. The shell compresses over
  // a crest and extends in a hollow. All samples use the mesh's profile.
  stepSuspension(dt){
    const {handling:h,design}=this.vehicle,road=this.road;
    let pitch=0,roll=0,heave=0;
    if(this.grounded&&!this.rally.mesh&&!road.wood&&!road.viaduct&&road.edgeDistance> -4){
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
    // The chassis is sprung, the wheels track their own contact patches.
    // This short relief never changes the longitudinal solver or triggers
    // a jump on top of an authored take-off.
    if(this.circuit.sandProfile){
      const state=this.rally;
      const prev=state.prior;state.prior=state.contacts;state.contacts=prev;
      const wheels=state.contacts;
      if(this.grounded&&!state.mesh&&!state.roll&&!state.sink&&!road.wood&&
          road.supported!==false&&road.edgeDistance<-.35){
        const base=h?.wheelbase??2*(design?.wheelbase??1),track=h?.track??1.4;
        const fx=Math.sin(this.heading),fz=Math.cos(this.heading);
        const along=fx*road.tx+fz*road.tz,across=fx*road.nx+fz*road.nz;
        const m=road.progress*this.circuit.length,half=this.circuit.route.widthAt(road.progress)*.5;
        for(let i=0;i<4;i++){
          const fore=i<2?base*.5:-base*.5,side=i%2?track*.5:-track*.5;
          const x=road.offset+across*fore+along*side;
          const s=m+along*fore-across*side;
          wheels[i]=this.circuit.sandProfile(s,x,Math.abs(x)-half,road.grade,true);
        }
        const [fl,fr,rl,rr]=wheels;
        heave+=(fl+fr+rl+rr)*.25;
        pitch+=Math.atan2(fl+fr-rl-rr,2*base);
        roll+=Math.atan2(fr+rr-fl-rl,2*track);
      }else wheels.fill(0);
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
    const {contacts,prior}=this.rally;
    if(contacts){
      const t=Math.max(0,Math.min(1,alpha));
      const rolling=!(this.rally.roll||this.rally.sink||this.respawned);
      for(let i=0;i<4;i++)pose[wheelFields[i]]=rolling?prior[i]+(contacts[i]-prior[i])*t:0;
    }
    pose.sceneryPhysics=true;
    pose.meshSupport=!!this.rally.mesh;
    pose.rollover=this.rally.roll??null;
    pose.rollAlpha=Math.max(0,Math.min(1,alpha));
    pose.sink=this.rally.sink??null;
    pose.rockStrike=this.rally.strike;
    if(this.road.forest){
      pose.forestTime=this.rally.forestTime;
      pose.forestSurface=this.road.forest.beach>.5?'sand':this.road.edgeDistance>0?'gravel':this.road.forest.surface;
    }
    pose.offRoad=this.rally.offTime>0;
    pose.edgeDistance=this.road.edgeDistance;
    if(this.road.packed!=null){pose.packed=this.road.packed;pose.powder=this.road.powder;}
    return pose;
  }
}
