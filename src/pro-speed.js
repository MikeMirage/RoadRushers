import {VEHICLES} from './game-catalog.js';

// Pro race tuning, keyed by body (the save slot can keep an older name).
// Only Júlia uses the published Giulia QV 510 CV reference, see LOMBARDIA.md.
// The remaining values are PRL balance targets in km/h, not manufacturer data.
const referenceKmh={
  julia:307,vier:295,'c7-sport':306,velo:255,c992:310,
  apex:250,hakone:265,aichi:270,rotor:252,midori:270,s15:245,
  delta:220,stratos:226,turbine:235,borough:155,kafer:140,classic:158,
  mustang:218,charger:234,superbird:258,hachiro:192,
  raptor:195,buggy:172,trailmaster:155,titan:160,dune:270,
  jag:338,viper:275,stern:325,rosso:324,cuneo:292,miura:275,
  testa:290,woking:370,vector:319,nord:342,enduro:310,volt:365
};

// The flat-road reference sets gearbox ratios and the drag coefficient.
// The solver integrates wheel force minus drag. No track length, speed clamp
// or target-velocity interpolation participates in a Pro acceleration tick.
export function proEngine(circuit,vehicle){
  const p=vehicle.powertrain;
  if(!circuit.config.pro||!p||!vehicle.handling)return null;
  const stock=VEHICLES.find(v=>v.model===vehicle.model)??vehicle;
  const top=referenceKmh[vehicle.model]??p.top;
  const julia=vehicle.model==='julia',zeroTo100=julia?3.9:p.zeroTo100;
  const knee=(julia?75:Math.max(100,top*.34))/3.6;
  // a = F/m - k*v² below the power band. Match the dry launch time.
  // Júlia enters that band before 100 km/h, so fit both measured sprints.
  const curve=Math.sqrt((top/3.6)**3/knee);
  const launch=julia?7.51:curve*Math.atanh((100/3.6)/curve)/zeroTo100;
  const force=launch*p.mass;
  const stockPower=force*knee;
  const ratio=vehicle.handling.engineForce/stock.handling.engineForce;
  // Short gears add launch torque. Engine and turbo also add wheel power.
  const power=stockPower*(ratio-(vehicle.launchBoost??0));
  const drag=stockPower/(top/3.6*vehicle.speed/stock.speed)**3;
  return {
    powertrain:{...p,top,zeroTo100},
    advance(dt,forward,throttle,traction,current){
      const speed=Math.abs(forward);
      const condition=current.handling.engineForce/vehicle.handling.engineForce;
      const launchForce=force*ratio*traction;
      const thrust=throttle*condition*Math.min(launchForce,power/Math.max(1,speed));
      const resistance=drag*forward*speed*(vehicle.speed/current.speed);
      return forward+dt*(thrust-resistance)/current.handling.mass;
    }
  };
}
