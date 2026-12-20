import {PACES} from './config.js';

// Pro race tuning, keyed by body (the save slot can keep an older name).
// Only Júlia uses the published Giulia QV 510 CV reference, see LOMBARDIA.md.
// The remaining values are PRL balance targets in km/h, not manufacturer data.
const targets={
  julia:307,vier:295,'c7-sport':306,velo:255,c992:310,
  apex:250,hakone:265,aichi:270,rotor:252,midori:270,s15:245,
  delta:220,stratos:226,turbine:235,borough:155,kafer:140,classic:158,
  mustang:218,charger:234,superbird:258,hachiro:192,
  raptor:195,buggy:172,trailmaster:155,titan:160,dune:270,
  jag:338,viper:275,stern:325,rosso:324,cuneo:292,miura:275,
  testa:290,woking:370,vector:319,nord:342,enduro:310,volt:365
};
const profiles=new WeakMap();

// Measure one uninterrupted stretch including a possible start-line crossing.
// A 32 m chord smooths survey jitter. Narrow or missing pavement reduces the
// usable distance. Open stages do not connect their finish to their start.
export function speedProfile(circuit){
  if(profiles.has(circuit))return profiles.get(circuit);
  const length=circuit.length,n=Math.ceil(length/4),step=length/n,span=Math.min(16,length/8);
  let run=0,prefix=0,longest=0,first=true;
  for(let i=0;i<n;i++){
    const u=i/n;
    const a=circuit.at(u-span/length),b=circuit.at(u+span/length);
    const diff=b.heading-a.heading;
    const curvature=Math.abs(Math.atan2(Math.sin(diff),Math.cos(diff)))/(2*span);
    const width=circuit.widthAt(u);
    if(curvature<1/500&&width>4&&a.supported!==false&&b.supported!==false){
      run+=step*Math.min(1,(width-4)/6);
      if(first)prefix=run;
      longest=Math.max(longest,run);
    }else{
      first=false;run=0;
    }
  }
  if(circuit.closed&&!first)longest=Math.max(longest,run+prefix);
  const result=Object.freeze({length,usable:Math.min(longest,circuit.closed?length/2:length)});
  profiles.set(circuit,result);
  return result;
}

// A circuit-wide ceiling avoids taking speed away on entering a corner.
// Keep the compact tune for the first 80 m, then budget half the mean launch
// acceleration for additional runway. The solver still has to reach that speed.
export function proCeiling(profile,spec,model){
  const sprint=spec.top/3.6,room=Math.max(0,profile.usable-80);
  const mean=100/3.6/spec.zeroTo100;
  return Math.min(targets[model]??spec.top,3.6*Math.sqrt(sprint*sprint+mean*room));
}

const launch=(kmh,seconds)=>kmh/3.6*Math.atanh(100/kmh)/seconds;
export function proEngine(circuit,vehicle){
  const p=vehicle.powertrain;
  if(!circuit.config.pro||!p||!vehicle.handling)return null;
  const top=proCeiling(speedProfile(circuit),p,vehicle.model);
  if(top<=p.top+.01)return null;
  const zeroTo100=vehicle.model==='julia'?3.9:p.zeroTo100;
  const scale=top/p.top;
  const force=launch(top,zeroTo100)/launch(p.top,p.zeroTo100);
  // Above the launch range, available thrust falls as power / road speed.
  // Calibrated against the measured 0–150 mph run for Júlia. The existing
  // tyre solver already applies drag, slope, brake pressure and wheel slip.
  const knee=(vehicle.model==='julia'?94:Math.max(100,top*.34))/3.6;
  const powertrain={...p,top,zeroTo100};
  const tuned={...vehicle,powertrain,handling:{...vehicle.handling}};
  return {powertrain,scale,atSpeed(base,speed,pace='normal'){
    // Fast pace asks for extra thrust without turning a 307 km/h car into a
    // 368 km/h one. The shared solver multiplies the speed by the pace later.
    const boost=Math.max(1,PACES[pace].speed);
    // Never mutate the catalogue, other drivers, workshop upgrades or wear.
    tuned.speed=base.speed*scale/boost;
    tuned.grip=base.grip;
    tuned.handling.engineForce=base.handling.engineForce*force*boost*knee/Math.max(knee,speed);
    return tuned;
  }};
}
