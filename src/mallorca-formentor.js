import {route,line,bend,zone} from './mallorca-route.js';
import {smoothStep as smooth} from './rally-stage.js';

// The replay tripod and waterfront frontage share this survey point.
export const portHouseMetres=75.78;
// Centre and coping of the beach wall. Both sea kayaks bear on its seaward edge.
export const pollencaWall={x:-10.98,width:.55,top:.606};

// Looking out from the three arches (-X), +Z is left. The fishing
// basin separates two runs of sand. Each cut is hidden inside stone.
export const pollencaQuays={channel:43.5,access:56.5,cafe:100.18,fishing:113.65};
export const pollencaShores=[
  [pollencaQuays.channel+1.36,pollencaQuays.cafe-2],
  [pollencaQuays.fishing+11.8,203.18]
];

// Absolute heights reach sea level at t = 1, then descend below the bay.
export function pollencaWidth(z){
  const north=17.8+3.1*Math.sin((z-101)*.078)+1.23*Math.sin((z-118)*.161)+.53*Math.sin(z*.349);
  if(z>102)return north;
  const cove=23.75+.91*Math.sin((z-49)*.171)+.37*Math.sin(z*.38);
  return cove+(north-cove)*smooth(95,102,z);
}
export function pollencaSand(x,z){
  const t=Math.max(0,-11.3-x)/pollencaWidth(z);
  const depth=Math.max(0,t-1);
  return .04-1.06*t*(.76+.24*t)-(z<98?2.3*depth*depth:0);
}
export const formentorSections={
  creueta:'Coll de la Creueta',colomer:'Mirador des Colomer',albercutx:'Talaia d’Albercutx',
  baixada:'Baixada de la Talaia',platja:'Platja de Formentor',fumat:'Túnel del Fumat',
  ferestes:'Penya-segats del cap',far:'Subida al faro',meta:'Far de Formentor'
};

// Distances compressed for a single stage. The two sides of the watchtower
// spur share the same bends in reverse order, on separate rock shelves.
export function formentorCourse(){
  const {part,build}=route('formentor','Cap de Formentor','Port de Pollença · Ocaso y tormenta','Experto',false);
  part('salida','asphalt',line(207),bend(-54,47,2),bend(91,34,3),bend(-37,54,3),line(67,9,.9));
  part('creueta','asphalt',line(93,12),bend(-142,32,8),line(61,9),bend(151,29,7),
    line(88,10,.84),bend(62,43,5),bend(-116,31,6),bend(45,49,5));
  part('colomer','asphalt',line(104,3,.94),bend(90,41,4),line(48,6,.82));
  part('ramal','asphalt',bend(37,48,3),bend(-78,40,6),bend(41,50,4),line(80,12),
    bend(-46,49,4),bend(83,39,6),bend(-37,51,3));
  part('albercutx','asphalt',line(108,13,.89),bend(-180,32,0,0));
  part('baixada','asphalt',line(108,-13,.92),bend(37,51,-3),bend(-83,39,-6),bend(46,49,-4),
    line(80,-12),bend(-41,50,-4),bend(78,40,-6),bend(-37,48,-3),
    line(48,-6),bend(91,42,-5));
  part('pinar','asphalt',line(109,-15,.94),bend(136,36,-10),line(70,-10),bend(-137,30,-9),
    line(92,-13),bend(-51,46,-5),bend(115,31,-7),bend(-64,37,-5),line(64,-7));
  part('platja','asphalt',line(149,0,1),bend(-41,49,2),bend(75,36,4),bend(-34,43,2),
    line(114,16,.82),bend(122,28,6),bend(-78,37,5),bend(-44,46,4));
  part('fumat','asphalt',line(59,7),line(93,0,.8),line(41,5),bend(-63,39,4),bend(129,29,6),bend(-66,34,4));
  part('ferestes','asphalt',line(111,16),bend(-154,28,8),line(64,-8),bend(161,31,-9),
    line(69,9),bend(71,41,4),bend(-132,28,-7),bend(54,34,-3));
  part('far','asphalt',line(163,-21,.86),bend(127,30,6),line(55,8),bend(-127,28,6),
    line(74,11),bend(-38,38,2),bend(88,30,4),bend(-50,43,2));
  part('meta','asphalt',line(83,5,1),line(68));
  return build();
}

export function formentorSection(c,m,s){
  const urban=zone(m,-100,182,41);
  const beach=zone(m,s.platja-10,s.platja+150,47);
  const tunnel=zone(m,s.fumat+60,s.fumat+151,2);
  const mountain=zone(m,s.fumat+57,s.fumat+153,39);
  const summit=zone(m,s.albercutx+45,s.baixada+34,52);
  const lookout=zone(m,s.colomer+36,s.colomer+92,19);
  const finish=zone(m,s.meta+60,c.length+124,50);
  // A change in aspect exposes the north coast at the viewpoint. On the
  // return the inside of the U stays on the left, towards the watchtower.
  const coast=zone(m,s.colomer-89,s.colomer+97,56)
    -zone(m,-110,s.creueta-33,55)-zone(m,s.ramal-26,s.platja+180,51)
    +zone(m,s.fumat-184,s.far+135,60)-zone(m,s.meta-166,c.length+120,63);
  return {coast,urban,beach,tunnel,mountain,summit,lookout,finish,cobble:0};
}

// Narrow stone verge before the drop. Keep the foot of cliffs and quays
// below the shared sea datum regardless of the height of this road shelf.
export function formentorGround(section,x){
  const {m,half,coast,elevation,urban,beach,mountain,summit,lookout,finish}=section;
  const e=Math.abs(x)-half;
  if(e<=0)return 0;
  if(x<=-11.3){
    for(const [start,end] of pollencaShores){
      if(m>=start&&m<=end)return Math.max(-4,pollencaSand(x,m))-elevation;
    }
  }
  const side=Math.sign(x),out=Math.max(0,coast*side);
  const terrace=side>0?Math.max(lookout,finish*1.85,summit):finish*.61;
  const apron=1.25+terrace*16+urban*3.5+beach*2.2;
  const ledge=smooth(apron,apron+3.4,e),slope=Math.max(0,e-apron);
  const rock=.55*Math.cos(.17*m+x*.2)+.28*Math.sin(m*.33-x*.8)+.62*Math.sin(.057*m);
  const cut=(.28+.12*rock)*ledge+Math.min(13,slope)*(.31+.088*rock+.21*mountain+.14*Math.max(0,-coast*side));
  const inland=cut*(1-urban)*(1-.82*beach)*(1-smooth(18,44,e));
  const drop=(elevation+4)*smooth(apron,apron+17+4*rock,e);
  const coastH=-drop*(1-urban-beach)-urban*3.5*smooth(5,7,e)
    -beach*(.054*e+3*smooth(14,26,e));
  return inland+(coastH-inland)*out*(1-mountain);
}
