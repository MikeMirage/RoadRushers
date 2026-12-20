import {SURFACES, ORIGINAL_VEHICLES} from './config.js';
import {vehicleStats} from './vehicle-performance.js';

// Arcade targets on a dry, flat start, normal pace. The compact tracks
// compress terminal speed, while launch times keep the cars' character.
// Key by workshop body, never by the old save slot or by a livery.
function tune(engine,gears,limit,drive,mass,zeroTo100,top,grip,slide,loose,frontWeight){
  return Object.freeze({engine,gears,limit,drive,mass,zeroTo100,top,grip,slide,loose,frontWeight});
}
export const powertrains=Object.freeze({
  //                            rpm   drive   kg   s  km/h  grip slip loose front
  julia:      tune('V6 TT',  8, 7000,'RWD',1580, 4.0,136,1.10,.51,1.12,.50),
  vier:       tune('I6 TT',  8, 7200,'RWD',1660, 4.1,137,1.11,.53,1.05,.52),
  'c7-sport': tune('V8',     7, 6600,'RWD',1510, 3.9,140,1.10,.52,1.04,.49),
  velo:       tune('V8',     4, 6400,'RWD',1080, 4.4,133,1.00,.65,1.06,.48),
  c992:       tune('F6 TT',  8, 7600,'RWD',1500, 3.6,142,1.16,.48,1.06,.40),
  // Rally, tuners and light sports cars
  apex:       tune('I4 T',   5, 7600,'AWD',1360, 4.5,128,1.10,.40,1.63,.59),
  hakone:     tune('I6 TT',  6, 8000,'AWD',1540, 4.9,132,1.14,.45,1.32,.56),
  aichi:      tune('I6 TT',  6, 7000,'RWD',1520, 5.0,133,1.06,.59,1.07,.53),
  rotor:      tune('2R TT',  5, 8400,'RWD',1260, 5.2,131,1.10,.57,1.08,.50),
  midori:     tune('V6',     5, 8100,'RWD',1360, 5.5,134,1.15,.48,1.05,.43),
  s15:        tune('I4 T',   6, 7600,'RWD',1240, 5.9,126,1.04,.63,1.12,.54),
  delta:      tune('I4 T',   5, 6900,'AWD',1320, 5.6,123,1.14,.43,1.72,.57),
  stratos:    tune('V6',     5, 7800,'RWD', 980, 5.0,126,1.08,.60,1.61,.42),
  turbine:    tune('I4 T',   5, 8000,'AWD', 990, 3.5,130,1.13,.49,1.75,.46),
  // Classics
  borough:    tune('I4',     4, 6800,'FWD', 710, 9.2,111,1.12,.42,1.44,.61),
  kafer:      tune('F4',     4, 5200,'RWD', 850,12.0,108, .99,.55,1.29,.42),
  classic:    tune('V8',     4, 4900,'RWD',1690, 9.5,113, .96,.62,1.34,.57),
  mustang:    tune('V8',     4, 6000,'RWD',1460, 6.2,125,1.01,.61,1.06,.55),
  charger:    tune('V8',     4, 5700,'RWD',1790, 5.9,129, .98,.65,1.02,.56),
  superbird:  tune('V8',     4, 6200,'RWD',1730, 5.7,135,1.01,.61,1.01,.56),
  hachiro:    tune('I4',     5, 7800,'RWD', 965, 8.1,117,1.02,.67,1.21,.52),
  // Raid and off-road
  raptor:     tune('V8',     6, 6100,'AWD',2260, 5.5,119,1.05,.49,1.69,.55),
  buggy:      tune('F4',     4, 6500,'RWD', 760, 7.1,114,1.07,.51,1.86,.40),
  trailmaster:tune('I6',     4, 4800,'AWD',1620,10.2,110,1.04,.44,1.91,.56),
  titan:      tune('V8 D',   8, 3200,'AWD',7900, 8.4,115,1.03,.38,1.88,.59),
  dune:       tune('F6 TT',  6, 7300,'AWD',1390, 4.2,134,1.17,.43,1.87,.42),
  // Exotics, prototypes and electric drive
  jag:        tune('V6 TT',  5, 7200,'RWD',1470, 3.8,149,1.08,.54,1.02,.43),
  viper:      tune('V10',    6, 5800,'RWD',1490, 4.6,140,1.04,.65,1.01,.49),
  stern:      tune('V12',    6, 7600,'RWD',1130, 3.6,151,1.21,.42,1.00,.43),
  rosso:      tune('V8 TT',  5, 7800,'RWD',1240, 4.1,148,1.14,.57, .99,.43),
  cuneo:      tune('V12',    5, 7600,'RWD',1500, 4.9,141,1.02,.61, .96,.44),
  miura:      tune('V12',    5, 7700,'RWD',1300, 5.8,137,1.02,.59,1.00,.44),
  testa:      tune('F12',    5, 7100,'RWD',1560, 5.2,140,1.06,.56,1.01,.43),
  woking:     tune('V12',    6, 8200,'RWD',1150, 3.3,159,1.20,.47, .97,.43),
  vector:     tune('V8 TT',  3, 6400,'RWD',1610, 4.2,147,1.06,.53,1.00,.46),
  nord:       tune('F6 TT',  6, 7800,'RWD',1150, 3.7,152,1.23,.45,1.00,.43),
  enduro:     tune('V8',     5, 6900,'RWD',1120, 4.5,145,1.12,.54,1.04,.42),
  volt:       tune('EV',     1,18000,'AWD',2140, 2.1,162,1.22,.37,1.05,.48)
});

const templates=Object.fromEntries(ORIGINAL_VEHICLES.map(v=>[v.id,v.handling]));
// Correction measured on the 120 Hz test straight for front-heavy cars.
// Their initial axle load limits how much of the requested force gets through.
const launchTrim={borough:1.138,classic:1.048,mustang:1.034,charger:1.054,
  hachiro:1.013,s15:1.016,superbird:1.054};
export function fitPowertrain(v){
  const p=powertrains[v.model];
  if(!p)throw new Error('Missing powertrain for '+v.model);
  const raid=['raptor','trailmaster','classic','buggy','titan'].includes(v.model);
  const base=v.handling??templates[raid?'coda':p.loose>=1.4?'apex':'c7-sport'];
  // The tyre solver integrates dv/dt = F/m * (1 - (v/top)^2).
  // Solve for F instead of faking a fast launch with speedometer scaling.
  const top=p.top/3.6;
  const force=top*Math.atanh(100/p.top)/p.zeroTo100*(launchTrim[v.model]??1);
  const h={...base,mass:p.mass,drive:p.drive,frontWeight:p.frontWeight,
    engineForce:p.mass*force,brakeForce:p.mass*(raid?14:13.5+Math.min(4,(p.top-108)*.09)),
    rearSlip:p.slide,steeringRate:base.steeringRate*(v.response/1.1),
    yawRate:base.yawRate*(v.yawResponse/1.05)};
  if(v.design){
    h.wheelbase=2*v.design.wheelbase;
    h.track=1.85*v.design.width;
  }
  if(v.model==='julia'){
    h.wheelbase=2.26;h.track=1.36;
    v.bodyWidth=1.65;v.bodyLength=3.5;v.turn=1.02;h.steeringRate=12;h.yawRate=6;
  }
  Object.assign(v,{powertrain:p,speed:top/SURFACES.asphalt.speed,grip:p.grip,
    acceleration:force/8,looseGrip:p.loose,drift:p.slide,handling:h});
  // Preserve the progression scale used for cosmetic grades.
  v.stats=vehicleStats({...v,speed:.80+.50*(p.top-108)/54});
}
