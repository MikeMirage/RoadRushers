import {presetConfig} from './track-pieces.js';

const line=(length,widthFactorTo,rise=0)=>({id:rise?(rise>0?'ramp-up':'ramp-down'):'straight',length,rise,widthFactorTo});
const bend=(a,radius,rise=0)=>({id:a>0?'curve-wide-right':'curve-wide-left',angle:Math.abs(a),radius,rise});
const switchSide=(a,r,h=0)=>[bend(a,r,h),bend(-a,r,h)];
const sweep=(a,r,h=0)=>[bend(a,r,h),bend(-2*a,r,h*2),bend(a,r,h)];
const deck=length=>({id:'bridge',length});

export const winterSections={madera:'Madera',garganta:'Garganta',cascada:'Cascada',subida:'Subida',
  cima:'Cima',bajada:'Bajada',bosque:'Bosque',piedra:'Piedra',pueblo:'Pueblo'};

// Markers are section indices rather than fractions of a lap. Changing an
// upstream corner moves the scenery, practice starts and weather together.
export function winterPass(){
  const pieces=[],markers={};
  function add(name,...list){markers[name]=pieces.length;pieces.push(...list);}
  add('salida',line(64),...sweep(-32,63),line(35));
  add('madera',line(58,1,7),deck(48),line(57,1,-7),line(36),
    bend(94,55),line(23),bend(86,47));
  add('garganta',line(48,.81),...sweep(24,49),line(44),...switchSide(-34,51),
    line(48,1.04),...switchSide(34,51),line(39),bend(-180,43));
  add('orilla',line(51),...switchSide(-29,63),line(34));
  add('cascada',line(86),bend(53,61),bend(-53,61),line(54),bend(138,46),bend(42,69));
  add('subida',line(78,1,11),...sweep(-38,59,4),line(89,.96,13),line(32),
    bend(-110,47,8),line(24),bend(-70,43,5));
  add('balcon',line(83,1,13),...switchSide(51,63,7),line(78,1,12),
    ...switchSide(-51,63,7),line(65,1,9));
  add('cima',line(42),bend(92,41,4),line(27),bend(88,37,1),line(37));
  add('bajada',line(98,1.49,-13),...sweep(42,66,-4),line(105,1.55,-16),
    bend(-128,62,-10),bend(-52,48,-5));
  add('valle',line(104,1.47,-16),...sweep(-39,72,-5),line(98,1.13,-14),
    bend(108,53,-7),line(24),bend(72,47,-3));
  add('bosque',line(43,1),...switchSide(-44,49),line(28),...switchSide(44,49),
    line(46),...sweep(33,52),line(38),bend(-180,44));
  add('piedra',line(52,.9,7),deck(44),line(56,.91,-7));
  add('pueblo',line(42,.82),...sweep(-22,60),line(94,.82));
  return {...presetConfig({id:'norway-cascade',name:'Noruega · Paso de la Cascada',environmentTheme:'norway',pieces}),
    closed:false,pointToPoint:true,nord:markers,width:12,region:'NORUEGA',
    subtitle:'Tramo lineal · Del lago helado al pueblo',difficulty:'Avanzado'};
}

// Two unequal loops sharing a single crossing. The return straights close
// the two lobes independently, with flat approaches on both levels.
export function winterLoop(){
  const pieces=[
    line(143),line(68,1.08,7),...sweep(-30,46,1),bend(-90,49,6),line(76,1.12,5),
    ...sweep(24,41,-1),bend(-149,34,-4),bend(59,44,-2),line(85.140951,1,-3),bend(-90,56),
    {id:'bumps',length:67,height:3.1,waves:1},line(34.877779,1),deck(60),
    line(75,1,-9),...sweep(34,39),bend(90,43),line(98,1,11),...sweep(-25,51,2),
    bend(90,56,5),line(59.543031,1.23,-6),...sweep(29,38,-1),bend(90,46,-6),
    line(71.214125,1,-8),{id:'bumps',length:56,height:2,waves:1}
  ];
  return {...presetConfig({id:'norway-eight',name:'Noruega · Ocho boreal',environmentTheme:'norway',pieces}),
    nordLoop:true,width:12,region:'NORUEGA',difficulty:'Experto',
    subtitle:'Circuito de nieve · Viaducto y horquilla'};
}

const sites=new WeakMap();
export function winterSites(circuit){
  if(!circuit.config.nord)return null;
  if(!sites.has(circuit)){
    const markers={};
    for(const [k,i] of Object.entries(circuit.config.nord))markers[k]=circuit.layout.sections[i].from;
    sites.set(circuit,markers);
  }
  return sites.get(circuit);
}

export function winterPracticeSection(circuit,key){
  const sites=winterSites(circuit);
  if(!sites||!Object.hasOwn(winterSections,key))return null;
  const metres=sites[key];
  return {metres,label:winterSections[key],speed:16,turn:0,offset:0,progress:metres/circuit.length};
}
