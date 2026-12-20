// Impacts come from fixed simulation ticks, never from a render callback.
// Replace the snapshot on a hit: earlier frames in RallyTape must stay clean.
const clamp=x=>Math.max(0,Math.min(1,x));
const rearEngines=new Set(['c992','midori','stratos','turbine','kafer','buggy','dune',
  'jag','stern','rosso','cuneo','miura','testa','woking','vector','nord','enduro','sabai']);
export const smokeOnset=.56;
export const wheelZones=['wheelFL','wheelFR','wheelRL','wheelRR'];

// The kick can saturate early or include speed along the wall. Only the
// velocity into the obstacle crushes panels or starts a leak. Landings
// already carry a body-local impulse from the tumble solver.
export function bodyImpact(hit){
  return Number.isFinite(hit.normalSpeed)?Math.min(hit.strength,hit.normalSpeed/20):hit.strength;
}
const damageAt=strength=>clamp((strength-.29)/.71)**1.55;

export function accumulateDamage(car,hit){
  const amount=damageAt(hit.strength);
  if(!(amount>0))return car.wear;
  const v=car.vehicle,dx=hit.x-car.x,dz=hit.z-car.z;
  const sn=Math.sin(car.heading),cs=Math.cos(car.heading);
  const half=v.bodyLength/2||v.design?.halfLength||1.72;
  const width=v.bodyWidth/2||v.design?.width||.86;
  const x=hit.panel?.x??(cs*dx-sn*dz)/width;
  const z=hit.panel?.z??(sn*dx+cs*dz)/half;
  const prior=car.wear;
  const total=clamp((prior?.total||0)+amount);
  const rear=rearEngines.has(v.model);
  const wear={...prior,total,rear,severity:clamp((total-.53)/.47)};
  const add=(zone,value)=>{if(value>0)wear[zone]=clamp((wear[zone]||0)+value);};
  // Roof strikes strain the chassis, but cannot damage an arbitrary tyre.
  if(!(hit.panel?.y>.79)){
    const lateral=Math.abs(x),end=Math.abs(z);
    if(v.handling?.tricycle&&z>0){
      if(z>.43&&lateral<.43)add('wheelFC',amount);
    }else if(lateral>.55&&lateral>end*.93){
      add(wheelZones[(z<0?2:0)+(x>0?1:0)],amount);
    }else if(end>.24){
      const leak=damageAt(bodyImpact(hit));
      // A substantial new hit can vent a saturated panel again. A scrape
      // or an impact on another panel must not restart the plume.
      const vent=(zone,value)=>{
        add(zone,value);
        if(wear[zone]>smokeOnset&&(!(prior?.[zone]>smokeOnset)||value>=.15))
          wear[zone+'At']=car.damageTime;
      };
      if(rear===(z<0))vent('engine',leak);
      if(z<0&&v.powertrain?.engine!=='EV')vent('exhaust',leak*(rear?.78:1));
    }
  }
  return Object.freeze(wear);
}

// Rate changes affect the owner's solver only. The catalog, homologated
// runs, brakes and steering lock retain their original calibration.
export function impairedVehicle(v,k){
  const h=v.handling;
  return {...v,speed:v.speed*(1-.06*k),acceleration:v.acceleration*(1-.12*k),
    handling:h&&{...h,engineForce:h.engineForce*(1-.12*k),
      rollStiffness:h.rollStiffness*(1-.21*k),pitchStiffness:h.pitchStiffness*(1-.18*k),
      dampingRatio:h.dampingRatio*(1-.42*k),springFrequency:h.springFrequency*(1-.12*k)}};
}
export function steeringShake(car){
  if(!car.grounded||car.speed<1)return 0;
  const k=car.wear.severity*clamp((car.speed-1)/15);
  // Two harmonics over distance. No random walk, and no tug at a standstill.
  return k*(.046*Math.sin(car.distance*1.19)+.015*Math.sin(car.distance*1.99));
}
