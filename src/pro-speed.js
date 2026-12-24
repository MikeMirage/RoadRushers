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
  testa:290,woking:370,vector:319,nord:342,enduro:310,volt:365,
  // The 48 workshop additions use the same Pro solver. The values below
  // are in-game targets, including a small Pro uplift for the microcars.
  tridente:348,p1:349,spyder:344,zen:307,
  alsace16:405,'zeta-c':354,iska:390,serpe:351,
  'stern-a':270,'gulf-gt':240,b95:215,suzuka:268,
  ingol:280,fuji:226,azur:264,vantor:314,
  munich:273,crown:322,'boxer-s':252,fiera:314,
  stelva:283,'ursa-sv':305,cayen:299,'ranger-sv':278,
  'silber-300':251,'sovereign-e':243,speed56:181,'belle-57':173,
  siete:311,yang:365,neyo:333,cyber:202,
  'paris-2':121,burbuja:115,'montane-110':210,d21:183,
  rocoso:210,fenix77:194,stinger63:229,tempesta:214,
  boreal22:241,selene4:245,'ingol-s':249,lago37:225,
  kaze240:205,'sakura-na':194,hako71:202,'sen-2':242,
  'ingol-q':211,sangue:310,'stern-63':282,levanto:300,
  'jade-y':253,'zeta-7x':210,'neyo-el':200,'avatar-11':200,
  flecha88:331,corsa04:358,kurz17:340,marano49:343,
  prisma74:254,'onix-h':325
};

// Leave enough room to engage the final gear under power, including 7–9 speeds.
const shiftPoints={
  7:[.26,.43,.59,.735,.86,.96,1.09],
  8:[.225,.38,.52,.65,.77,.875,.965,1.08],
  9:[.20,.34,.47,.59,.70,.80,.89,.965,1.075]
};

// The flat-road reference sets gearbox ratios and the drag coefficient.
// The solver integrates wheel force minus drag. No track length, speed clamp
// or target-velocity interpolation participates in a Pro acceleration tick.
export function proEngine(_circuit,vehicle){
  const p=vehicle.powertrain;
  if(!p||!vehicle.handling)return null;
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
    powertrain:{...p,shiftPoints:shiftPoints[p.gears],top:vehicle===stock?top:3.6*Math.cbrt(power/drag),zeroTo100},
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

// Estimate the dry sprint with the installed engine, gearing and mass.
// Integrate the same force curve used in the race, only on workshop updates.
export function roadPerformance(vehicle){
  const engine=proEngine(null,vehicle);
  if(!engine)return vehicle.powertrain;
  const dt=1/120;
  let v=0,t=0;
  while(v<100/3.6&&t<60){
    v=engine.advance(dt,v,1,1,vehicle);
    t+=dt;
  }
  return {...engine.powertrain,zeroTo100:t};
}
