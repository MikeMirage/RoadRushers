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
  volt:       tune('EV',     1,18000,'AWD',2140, 2.1,162,1.22,.37,1.05,.48),
  // Engine codes describe the combustion bank. Targets include hybrid assist.
  tridente: tune('V12',   7,9250,'RWD',1585,2.9,162,1.24,.48,.96,.41),
  p1:       tune('V8 TT', 7,8500,'RWD',1490,2.8,161,1.25,.47,.97,.42),
  spyder:   tune('V8',    7,9150,'AWD',1674,2.6,160,1.24,.43,1.02,.43),
  zen:      tune('V6 TT', 9,7500,'AWD',1725,3.1,154,1.21,.44,1.04,.42),
  alsace16: tune('W16 QT',7,6600,'AWD',1888,2.5,161,1.21,.397,1.02,.45),
  'zeta-c': tune('V12',   6,7500,'RWD',1210,3.4,157,1.24,.472,.975,.43),
  iska:     tune('V8 TT', 9,8500,'RWD',1420,2.8,162,1.26,.477,.94,.42),
  serpe:    tune('V12',   7,8700,'AWD',1525,2.8,159,1.235,.431,1.021,.43),
  'stern-a':   tune('I4 T',8,7200,'AWD',1625,3.9,145,1.10,.40,1.12,.59),
  'gulf-gt':   tune('I4 T',6,6700,'FWD',1370,6.4,133,1.1,.42,1.21,.60),
  'b95':       tune('I4 T',5,6800,'FWD',1045,6.7,123,1.16,.42,1.24,.61),
  'suzuka':    tune('I4 T',6,7000,'FWD',1380,5.7,144,1.12,.43,1.29,.61),
  'ingol':     tune('I5 T',7,7000,'AWD',1475,3.7,144,1.13,.434,1.054,.588),
  'fuji':      tune('F4',6,7400,'RWD',1240,7.6,129,1.06,.623,1.169,.53),
  'azur':      tune('I4 T',7,6900,'RWD',1109,4.2,142,1.148,.547,1.14,.438),
  'vantor':    tune('V8 TT',8,7000,'RWD',1530,3.6,151,1.131,.536,1.03,.50),
  'munich':    tune('V8',6,7000,'RWD',1795,5.3,138,1.126,.569,1.103,.512),
  'crown':     tune('V8 SC',6,6600,'RWD',1870,3.9,152,1.135,.546,1.038,.532),
  'boxer-s':   tune('F4 T',6,8000,'AWD',1470,5.5,134,1.164,.427,1.638,.588),
  'fiera':     tune('V8 SC',8,6800,'AWD',1745,3.7,154,1.191,.446,1.116,.515),
  'stelva':    tune('V6 TT',8,7000,'AWD',1830,3.8,143,1.095,.457,1.448,.52),
  'ursa-sv':   tune('V8 TT',8,6800,'AWD',2197,3.5,153,1.081,.448,1.42,.565),
  'cayen':     tune('V8 TT',8,6800,'AWD',2220,3.3,152,1.127,.424,1.441,.549),
  'ranger-sv': tune('V8 SC',8,6600,'AWD',2310,4.5,142,1.077,.431,1.631,.543),
  'silber-300':tune('I6',4,6500,'RWD',1295,8.8,132,1.019,.593,1.047,.515),
  'sovereign-e':tune('I6',4,5500,'RWD',1233,7.1,135,1.041,.558,1.041,.502),
  'speed56':   tune('F4',4,5500,'RWD',815,12.8,113,.993,.543,1.093,.392),
  'belle-57':  tune('V8',3,5800,'RWD',1520,8.5,120,.976,.621,1.096,.57),
  'siete':     tune('EV',1,27200,'AWD',2360,2.1,155,1.176,.405,1.141,.495),
  'yang':      tune('EV',1,21000,'AWD',2475,2.36,162,1.188,.391,1.058,.487),
  'neyo':      tune('EV',1,18900,'AWD',1735,2.7,164,1.237,.339,1.037,.473),
  'cyber':     tune('EV',1,16500,'AWD',1985,3.2,142,1.092,.445,1.091,.498),
  'paris-2':   tune('F2',4,6000,'FWD',602,13.2,111,.961,.535,1.223,.614),
  'burbuja':   tune('I1',4,5450,'RWD',360,13.5,109,.981,.548,1.137,.447),
  'montane-110':tune('I4',5,7000,'RWD',715,7.8,134,1.063,.566,1.303,.41),
  'd21':       tune('I4',4,5750,'FWD',1310,11.9,118,.984,.475,1.164,.614),
  'rocoso':    tune('V8',4,6300,'RWD',1528,6.5,128,1.046,.606,1.119,.541),
  'fenix77':   tune('V8',4,5450,'RWD',1612,7.6,125,1.027,.623,1.127,.555),
  'stinger63': tune('V8',4,6700,'RWD',1371,5.9,131,1.069,.613,1.075,.505),
  'tempesta':  tune('V8',4,5850,'RWD',1578,6.8,127,1.009,.641,1.092,.561),
  'boreal22':  tune('F4 T',5,8000,'AWD',1270,4.7,131,1.137,.433,1.733,.575),
  'selene4':   tune('I4 T',5,7200,'AWD',1380,6.1,129,1.105,.44,1.63,.593),
  'ingol-s':   tune('I5 T',5,7300,'AWD',1298,4.9,132,1.109,.472,1.76,.612),
  'lago37':    tune('I4 SC',5,7500,'RWD',1170,6.1,127,1.118,.576,1.567,.435),
  'kaze240':   tune('I6',5,7000,'RWD',1080,8.1,122,1.062,.592,1.241,.522),
  'sakura-na': tune('I4',5,7200,'RWD',940,8.8,119,1.085,.593,1.188,.502),
  'hako71':    tune('I6',5,7500,'RWD',1100,8.2,123,1.038,.612,1.162,.53),
  'sen-2':     tune('I4',6,9000,'RWD',1240,6.2,137,1.127,.617,1.112,.497),
  'ingol-q':   tune('EV',1,16700,'AWD',2325,5.9,137,1.102,.451,1.452,.497),
  'sangue':    tune('V12',8,8250,'AWD',2133,3.3,155,1.129,.454,1.389,.49),
  'stern-63':  tune('V8 TT',9,7000,'AWD',2380,3.8,148,1.083,.456,1.485,.551),
  'levanto':   tune('V8 TT',8,7200,'AWD',2170,4.1,146,1.096,.445,1.42,.515),
  'jade-y':    tune('EV',1,22000,'AWD',2405,3.23,153,1.162,.424,1.342,.49),
  'zeta-7x':   tune('EV',1,20000,'AWD',2535,3.8,146,1.132,.446,1.438,.494),
  'neyo-el':   tune('EV',1,17000,'AWD',2560,4.1,142,1.104,.462,1.463,.484),
  'avatar-11': tune('EV',1,18000,'AWD',2425,4.5,143,1.146,.442,1.36,.492),
  'flecha88':  tune('V6 TT',6,12500,'RWD',540,2.85,159,1.214,.456,1.062,.419),
  'corsa04':   tune('V10',7,18800,'RWD',605,2.64,164,1.248,.416,1.037,.44),
  'kurz17':    tune('F12',5,8400,'RWD',840,3.23,156,1.119,.526,1.077,.387),
  'marano49':  tune('V6 TT',7,8300,'AWD',1040,2.88,162,1.207,.371,1.079,.462),
  'prisma74':  tune('EV',1,19100,'RWD',2110,4,148,1.117,.478,1.123,.47),
  'onix-h':    tune('V8 D',6,5200,'RWD',1100,2.9,161,1.197,.448,1.066,.421),
  'recreo':    tune('V8 D',5,3850,'RWD',4120,10.3,112,.98,.412,1.49,.545),
  'sorbet':    tune('I4',4,5900,'RWD',1760,10.9,111,.993,.484,1.391,.556),
  'metro-v8':  tune('V8',4,6200,'RWD',1738,6.8,126,1.041,.621,1.268,.552),
  'sabai':     tune('I1',4,6650,'RWD',451,11.8,110,1.017,.591,1.332,.382),
  'landau':    tune('F2',4,6100,'RWD',396,12.3,109,.977,.556,1.191,.421),
  'axol':      tune('EV',1,14600,'AWD',577,7.3,117,1.044,.492,1.23,.507),
  'pipo':      tune('EV',1,11800,'RWD',344,11.4,108,1.015,.524,1.178,.437)
});
export const studioPowertrains=powertrains;
const templates=Object.fromEntries(ORIGINAL_VEHICLES.map(v=>[v.id,v.handling]));
// Correction measured on the 120 Hz test straight for front-heavy cars.
// Their initial axle load limits how much of the requested force gets through.
const launchTrim={recreo:1.0534,sorbet:1.1004,'metro-v8':1.0404,
  borough:1.138,classic:1.048,mustang:1.034,charger:1.054,
  hachiro:1.013,s15:1.016,superbird:1.054,
  'gulf-gt':1.151,b95:1.182,suzuka:1.152,fuji:1.019,
  'silber-300':1.0048,'belle-57':1.10441,
  'paris-2':1.272565,d21:1.26557,
  rocoso:1.02203,fenix77:1.05417,tempesta:1.05505,
  kaze240:1.01211,'sakura-na':1.00201,hako71:1.02338};
export function fitPowertrain(v){
  const p=studioPowertrains[v.model];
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
