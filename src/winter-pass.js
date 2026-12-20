import {smoothStep} from './rally-stage.js';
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

export const springSections={deshielo:'Deshielo',bosque:'Abetos',cumbre:'Cumbre',horquillas:'Horquillas',
  tunel:'Túnel',rampa:'Salto',esqui:'Esquí',fiesta:'Après-ski'};

export function firstLight(){
  const pieces=[],markers={};
  const add=(name,...list)=>{markers[name]=pieces.length;pieces.push(...list);};
  add('salida',line(95),...sweep(-32,78,3),line(84,1,12),...switchSide(29,71,5),line(92,1,12));
  add('deshielo',bend(-105,69,14),line(52,1,6),bend(-75,57,8),line(70,1,9),
    ...sweep(-36,62,3),line(114,1,16),...sweep(31,60,3),line(99,1,12),
    ...sweep(38,70,0),line(83,1),bend(180,49,13));
  add('bosque',line(46,.82,5),...sweep(-46,57,0),line(85,.82),...sweep(-35,58,2),line(62,.82,8),...sweep(32,49,2),line(83,.83,8),
    ...switchSide(48,51,4),line(30),...switchSide(-48,51,4),line(92,.86,11),bend(-180,48,12));
  add('cumbre',line(65,.9,5),...sweep(38,59,1),line(85,1,10),...sweep(-33,67,2),line(76,1,4));
  add('horquillas',bend(161,37,-11),line(190,1,-22),bend(-161,32,-10),line(178,1,-21),
    bend(161,35,-10),line(193,1,-23),bend(-161,34,-9),line(194,1,-21),bend(161,38,-9),line(64,1,-7));
  add('tunel',line(32),bend(-71,104),line(32));
  add('rampa',line(97,1.04),{id:'gap-jump-short',launchLength:19,height:1.92,gapLength:9,landingLength:35});
  add('esqui',line(117,1.8,-20),...sweep(30,79,-2),...sweep(-23,102,-4),line(115,1.92,-14),bend(62,108,-17),
    ...switchSide(-36,90,-9),line(121,1.7,-19));
  add('fiesta',line(115,1.25),line(84,1.13));
  return {...presetConfig({id:'norway-sunrise',name:'Noruega · Primer sol',environmentTheme:'norway',pieces}),
    closed:false,pointToPoint:true,spring:true,nord:markers,width:12,region:'NORUEGA',weather:'clear',
    subtitle:'Del asfalto al descenso de esquí',difficulty:'Experto'};
}

// Road material, grip, snow spray and the sound of each contact share these
// two snow lines. The landing is fully covered just beyond the broken deck.
export function springSnow(s,m){
  return smoothStep(s.bosque,s.bosque+20,m)*(1-smoothStep(s.cumbre-8,s.cumbre+37,m))
    +smoothStep(s.span.lip+.4,s.span.land-2,m);
}

// Depth of loose powder above a fully snowy surface. Fade out before
// the village. The sheltered part of the ascent collects a lighter layer.
export function powderAt(s,m){
  return smoothStep(s.span.land,s.esqui+20,m)*(1-smoothStep(s.fiesta-36,s.fiesta+8,m))
    +.52*smoothStep(s.bosque+21,s.bosque+80,m)*(1-smoothStep(s.cumbre-57,s.cumbre-9,m));
}

// The viaduct rises out of the tunnel. The far bank is a separate snow
// slope several metres below the cantilever. Share the same profile between
// the roadbed, suspension and shadow sampler, including in qualifying.
function launchSpan(circuit,portal){
  const gap=circuit.gaps[0],lip=gap.from*circuit.length,land=gap.to*circuit.length;
  const start=portal+9,climb=68,height=6.4,origin=circuit.at(start/circuit.length);
  const end=circuit.at(gap.from),half=circuit.widthAt(gap.from)/2;
  const distance=(x,z)=>(x-origin.x)*origin.tangent.x+(z-origin.z)*origin.tangent.z;
  const length=distance(end.x,end.z);
  function lift(m){
    return height*smoothStep(start,start+climb,m)*(1-smoothStep(lip,land,m));
  }
  function grade(m){
    const t=(m-start)/climb;
    return t>0&&t<1?6*height*t*(1-t)/climb:0;
  }
  function point(m){
    const p=circuit.at(m/circuit.length);
    p.y+=lift(m)-.14;
    return p;
  }
  function sample(x,z){
    const d=distance(x,z);
    if(d<0||d>length||Math.abs((x-origin.x)*origin.normal.x+(z-origin.z)*origin.normal.z)>half+.2)return null;
    const u=Math.max(0,(d-(gap.launchFrom-start))/(length-(gap.launchFrom-start)));
    return origin.y-.14+lift(start+d)+(end.y-origin.y)*u*u;
  }
  return {start,lip,land,half,lift,grade,point,sample};
}

const sites=new WeakMap();
export function winterSites(circuit){
  if(!circuit.config.nord)return null;
  if(!sites.has(circuit)){
    const markers={};
    for(const [k,i] of Object.entries(circuit.config.nord))markers[k]=circuit.layout.sections[i].from;
    if(circuit.config.spring)markers.span=launchSpan(circuit,markers.rampa);
    sites.set(circuit,markers);
  }
  return sites.get(circuit);
}

export function winterPracticeSection(circuit,key){
  const sites=winterSites(circuit);
  const sections=circuit.config.spring?springSections:winterSections;
  if(!sites||!Object.hasOwn(sections,key))return null;
  const metres=sites[key];
  return {metres,label:sections[key],speed:16,turn:0,offset:0,progress:metres/circuit.length};
}
