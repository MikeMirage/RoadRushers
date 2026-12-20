import {presetConfig} from './track-pieces.js';

const flat=length=>({id:'straight',length});
const turn=(angle,radius,rise=0)=>({id:angle<0?'curve-wide-left':'curve-wide-right',angle:Math.abs(angle),radius,rise});
const ramp=(length,rise)=>({id:rise<0?'ramp-down':'ramp-up',length,rise});
const whoops=(length,height,waves=1)=>({id:'bumps',length,height,waves});
const crest=(length,height)=>({id:'jump',length,height});
const deck=length=>({id:'bridge',length});

// Each pair of sectors has the same horizontal displacement in its own
// frame, but a different vertical profile. The second starts 180° round.
// The short straights compensate for the actual arc length of the climbs.
function palmeral(){
  const bend=climb=>[turn(82,56),turn(-38,51,climb*2),turn(50,48,-climb*2),flat(51.723303),turn(86,61)];
  return [
    flat(36),ramp(46,6),deck(42),ramp(48,-6),flat(22),...bend(1),
    flat(33),crest(14,1.5),flat(43),whoops(25,.24,2),whoops(17,.42),whoops(22,.17,2),flat(40),...bend(0)
  ];
}

function macizo(){
  const pass=high=>[
    turn(114,57,high?5:0),flat(29),turn(-72,48,high?3:0),
    ...(high?[flat(28),whoops(32,.32,2),whoops(23,.22,2),flat(37)]:[flat(36),crest(15,1.66),flat(69)]),
    turn(46,68,high?-4:0),flat(20.950653),turn(-48,47,high?-4:0),
    flat(31),turn(140,43)
  ];
  return [
    flat(54),crest(14,1.58),flat(71),whoops(18,.32),whoops(29,.24,2),whoops(16,.43),flat(46),
    ...pass(true),
    flat(31),ramp(65,8),deck(62),ramp(60,-8),flat(30),...pass(false)
  ];
}

// One open traverse. The first two valleys lead to a switchback climb,
// a high shelf around the massif, and a longer descent on its far side.
// The paired half bends create an S with no net change of heading.
function cumbre(){
  const sweep=(a,r,h=0)=>[turn(a,r,h),turn(-2*a,r,h),turn(a,r,h)];
  const cut=(a,r,h)=>[turn(a,r,h),turn(-a,r,h)];
  return [
    flat(46),...sweep(31,59),flat(20),whoops(28,.32,2),flat(39),crest(16,1.57),flat(66),
    turn(121,55),flat(36),turn(59,46),
    flat(51),...cut(39,54,0),flat(36),ramp(63,8),deck(56),ramp(63,-8),flat(56),
    turn(-180,54,6),
    ramp(88,10),...sweep(-41,64,4),ramp(98,13),flat(13),
    turn(96,50,7),flat(31),turn(84,44,7),
    ...cut(47,66,7),ramp(90,14),...cut(-51,72,8),ramp(85,10),
    turn(-180,51,13),
    ramp(98,10),...sweep(36,76,4),ramp(104,9),flat(24),
    turn(119,65,6),turn(61,49,2),
    flat(46),...sweep(-49,71,-1),whoops(45,.22,2),flat(32),
    turn(-180,53,-11),
    ramp(88,-12),...cut(-47,64,-7),flat(51),...cut(47,64,-8),ramp(75,-9),
    turn(78,52,-6),flat(34),turn(102,49,-9),
    ramp(113,-14),...sweep(42,62,-5),ramp(118,-14),
    turn(-180,45,-10),
    ramp(91,-10),...sweep(33,78,-3),flat(39),ramp(91,-9),
    turn(105,57),turn(75,53),
    flat(48),crest(16,1.55),flat(82),...sweep(-30,62),whoops(34,.27,2),flat(87)
  ];
}

export function saharaStages(){
  return [
    ['palmeral','Sáhara · El Palmeral','1,5× · Puente del oasis y dunas',palmeral()],
    ['macizo','Sáhara · Gran Macizo','2,5× · Puerto del cañón y doble salto',macizo()],
    ['cumbre','Sáhara · Paso del Atlas','Tramo lineal · Ascenso al macizo y descenso a meta',cumbre()]
  ].map(([route,name,subtitle,pieces])=>({
    ...presetConfig({id:'sahara-'+route,name,environmentTheme:'sahara',pieces}),
    ...(route==='cumbre'?{closed:false,pointToPoint:true}:{}),
    saharaRoute:route,region:'SÁHARA',subtitle,width:12,difficulty:route!=='palmeral'?'Avanzado':'Intermedio'
  }));
}

// Only explicit solo practice links can start partway through the pass.
// The art viewer uses the same positions and velocities as the game.
export const atlasSections={
  subida:{label:'Subida',metres:1320},
  cima:{label:'Cima',metres:2672},
  bajada:{label:'Descenso',metres:3260},
  meta:{label:'Recta final',metres:-118},
  barranco:{label:'Barranco',metres:2720,turn:.42,speed:21,inset:1},
  ladera:{label:'Ladera',metres:1892,turn:1.46,speed:13,inset:.5}
};
export function atlasPracticeSection(circuit,key){
  if((circuit.config.raceBaseId||circuit.config.id)!=='sahara-cumbre'||!circuit.config.pointToPoint||!Object.hasOwn(atlasSections,key))return null;
  const section=atlasSections[key];
  const progress=(section.metres<0?1:0)+section.metres/circuit.length;
  const offset=section.inset?circuit.widthAt(progress)*.5-section.inset:0;
  return {speed:18,turn:0,...section,progress,offset};
}

export function startAtlasSection(circuit,drive,laps,section){
  const {progress,offset,turn,speed}=section;
  drive.reset(circuit,progress,offset);
  if(section.forestTime!=null&&drive.rally?.type==='forest'){
    drive.rally.forestTime=section.forestTime;
    drive.previousPose.forestTime=section.forestTime;
  }
  drive.heading+=turn;
  drive.speed=speed;
  drive.vx=speed*Math.sin(drive.heading);
  drive.vz=speed*Math.cos(drive.heading);
  Object.assign(drive.previousPose,{heading:drive.heading,speed,vx:drive.vx,vz:drive.vz});
  laps.reset(progress);
  laps.nextGate=Math.floor(progress*8)+1;
}
