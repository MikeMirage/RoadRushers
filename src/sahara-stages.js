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

export function saharaStages(){
  return [
    ['palmeral','Sáhara · El Palmeral','1,5× · Puente del oasis y dunas',palmeral()],
    ['macizo','Sáhara · Gran Macizo','2,5× · Puerto del cañón y doble salto',macizo()]
  ].map(([route,name,subtitle,pieces])=>({
    ...presetConfig({id:'sahara-'+route,name,environmentTheme:'sahara',pieces}),
    saharaRoute:route,region:'SÁHARA',subtitle,width:12,difficulty:route==='macizo'?'Avanzado':'Intermedio'
  }));
}
