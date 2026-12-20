import {presetConfig} from './track-pieces.js';
import {smoothStep} from './rally-stage.js';

const line=(length,rise=0,widthFactorTo)=>({id:rise>0?'ramp-up':rise<0?'ramp-down':'straight',length,rise,widthFactorTo});
const arc=(a,r,rise=0,bank=.073*Math.sign(a))=>({id:a<0?'curve-wide-left':'curve-wide-right',angle:Math.abs(a),radius:r,rise,bank});
const esses=(a,r,h=0)=>[arc(a,r,h),arc(-2*a,r,2*h),arc(a,r,h)];
const jog=(a,r,h=0)=>[arc(a,r,h),arc(-a,r,h)];
const takeoff=(height=1.39,length=24)=>({id:'jump',height,length,waves:1});
const washboard=(length,waves)=>({id:'bumps',height:.19,length,waves});
const band=(m,a,b,e)=>smoothStep(a-e,a,m)*(1-smoothStep(b,b+e,m));

export const brasilSections={
  costa:{salto:'Salto del jaguar',catarata:'Cortina de agua',alto:'Mirador',morro:'Favela',praia:'Playa'},
  quedas:{velo:'Bajo la cascada',codo:'Horquillas',puente:'Puente del río',rapidos:'Rápidos'}
};

function itinerary(brasil,title,subtitle,difficulty){
  const pieces=[],markers={};
  function part(key,surface,...sections){
    markers[key]=pieces.length;
    for(const spec of sections)pieces.push({...spec,surface});
  }
  function build(){
    const closed=brasil==='lama';
    return {...presetConfig({id:'brasil-'+brasil,name:'Brasil · '+title,pieces}),
      brasil,markers,closed,pointToPoint:!closed,width:12,biome:'jungle',surface:'dirt',
      weather:brasil==='quedas'?'rain':'clear',region:'BRASIL',subtitle,difficulty};
  }
  return {part,build};
}

// A fictional continuous stage. The river and the final surf are both
// at datum. All altitude gained in the rainforest is lost on the descent.
function coast(){
  const {part,build}=itinerary('costa','De la selva al mar','Amazonia · Favela · Playa al atardecer','Mixto');
  part('largada','dirt',line(118),...jog(26,86),line(46,0,.95));
  part('salto','dirt',line(59),takeoff(1.65,17),line(65),arc(-57,66),arc(57,54));
  part('brejo','mud',line(62),washboard(47,3),...esses(22,72));
  part('catarata','gravel',line(164,0,1.05),arc(75,64),line(73,7),arc(-75,52,4));
  part('cipo','dirt',line(105,12,.88),...jog(-54,81,5),line(72,7),arc(115,53,6),line(60,3),arc(-115,43,2));
  part('barro','mud',line(64),...esses(-29,60),line(47,0,1));
  part('serra','gravel',line(119,16),arc(-145,41,7),line(92,10),arc(145,36,5),line(93,11));
  part('alto','asphalt',line(83),...esses(31,72,-3),line(96,-11),arc(66,50,-4),arc(-66,60,-6));
  part('morro','asphalt',line(106,-13,.86),...jog(-39,66,-4),line(104,-11),...esses(27,61,-2),
    line(92,-10,.95),arc(49,54,-4),arc(-49,48,-3),line(96,-10,1.13));
  part('orla','asphalt',line(88),...jog(26,72),line(68));
  part('praia','dirt',line(92,0,1.32),...esses(-17,96),line(180,0,1.16));
  return build();
}

function falls(){
  const {part,build}=itinerary('quedas','Velo de agua','Aguacero · Garganta y pasos de madera','Experto');
  part('largada','gravel',line(96),...jog(-38,86),line(71,0,.88));
  part('velo','dirt',line(143),arc(77,48,4),line(84,8),arc(-77,59,6));
  part('codo','gravel',line(76,5),arc(151,32,3),line(67,4),arc(-151,38,2),line(104,-9,1));
  part('argila','mud',...esses(-31,68,-2),line(88,-7),washboard(47,3),...jog(47,60,-4));
  part('puente','dirt',line(45,0,.84),line(89),line(46,0,1),arc(-72,64),arc(72,63));
  part('salto','dirt',line(52),takeoff(1.47,16),line(61),...esses(23,61));
  part('rapidos','mud',line(144),...jog(43,65),line(66),...jog(-39,60));
  part('saida','gravel',line(86),...esses(29,73),line(126));
  return build();
}

function marsh(){
  const {part,build}=itinerary('lama','Río de barro','Tres vueltas · Sol, roderas y doble salto','Rápido');
  // Opposed halves close exactly. Different braking surfaces and elevation
  // change the turn-in on the two banks without relocating the timing gate.
  for(const i of [0,1]){
    const k=i?'sur':'norte';
    part(k,i?'gravel':'dirt',line(99),takeoff(i?1.1:1.46),line(63),arc(67,56));
    part(k+'Barro',i?'dirt':'mud',arc(23,42),line(44,4,.94),...esses(-24,52,1),line(71,-8,1));
    part(k+'Orilla',i?'mud':'gravel',arc(116,52),arc(-26,71),line(74));
  }
  return build();
}
export const brasilCourses=()=>[coast(),falls(),marsh()];
const byTrack=new WeakMap();
export function brasilSites(c){
  if(!byTrack.has(c))byTrack.set(c,Object.fromEntries(Object.entries(c.config.markers).map(([id,i])=>[id,c.layout.sections[i].from])));
  return byTrack.get(c);
}
export function brasilPracticeSection(c,key){
  const label=brasilSections[c.config.brasil]?.[key];
  if(!label||!Object.hasOwn(c.config.markers,key))return null;
  const metres=brasilSites(c)[key];
  return {label,metres,offset:0,speed:16,turn:0,progress:metres/c.length};
}
export function brasilSection(c,m){
  const s=brasilSites(c),brasil=c.config.brasil,coast=brasil==='costa',falls=brasil==='quedas';
  const village=coast?band(m,s.morro+12,s.orla-22,23):0;
  const beach=coast?smoothStep(s.praia-16,s.praia+23,m):0;
  const bridge=falls?Math.min(m-s.puente-45,s.puente+134-m):-1;
  const bay=coast?smoothStep(s.orla+5,s.orla+42,m):0;
  const plunge=coast?band(m,s.catarata+12,s.catarata+148,16):falls?
    -band(m,s.velo+11,s.velo+127,16)+band(m,s.rapidos+17,s.rapidos+132,15):0;
  const river=bridge>-6&&falls?smoothStep(-6,2,bridge):0;
  return {m,brasil,half:c.widthAt(m/c.length)*.5,offset:0,lake:bridge,river,
    bay,plunge,beach,village,yard:-1,surface:c.surfaceAt(m/c.length),dry:coast&&m>=s.alto};
}

export function brasilWeather(id,time,progress=0){
  if(id==='lama')return {rain:0,water:.49};
  if(id==='quedas')return {rain:.75+.25*Math.sin(time*.086),water:.84+.16*smoothStep(5,48,time)};
  const shower=smoothStep(8,29,time)*(1-smoothStep(.38,.54,progress));
  return {rain:shower,water:(.61+.39*shower)*(1-smoothStep(.53,.64,progress))};
}
