import {presetConfig} from './track-pieces.js';
import {smoothStep} from './rally-stage.js';

const straight=(length,rise=0,widthFactorTo)=>({id:rise>0?'ramp-up':rise<0?'ramp-down':'straight',length,rise,widthFactorTo});
const bend=(degrees,radius,rise=0,bank=Math.sign(degrees)*.065)=>({
  id:degrees>0?'curve-wide-right':'curve-wide-left',angle:Math.abs(degrees),radius,rise,bank
});
const esses=(angle,r,h=0)=>[bend(angle,r,h),bend(-2*angle,r,2*h),bend(angle,r,h)];
const offset=(angle,r,h=0)=>[bend(angle,r,h),bend(-angle,r,h)];
const crest=(length,height)=>({id:'bumps',length,height,waves:1});

export const fujiSections={
  lake:{orilla:'Orilla del Fuji',santuario:'Santuario',balcon:'Mirador',muelle:'Embarcadero'},
  pass:{arces:'Doble ese',subida:'Horquillas',cumbre:'Cumbre',bosque:'Bosque',bajada:'Descenso'},
};
function route(japan,name,subtitle,difficulty){
  const pieces=[],markers={};
  return {
    part(key,...list){markers[key]=pieces.length;pieces.push(...list);},
    config(){
      const closed=japan==='train';
      return {...presetConfig({id:'fuji-'+japan,name:'Japón · '+name,pieces}),
        japan,markers,width:12,closed,pointToPoint:!closed,biome:'forest',
        weather:japan==='pass'?'rain':'clear',region:'JAPÓN · FUJI',subtitle,difficulty};
    }
  };
}

// The straight opens onto the lake. The *outside* bank of the long right
// is kept low and dry enough to see the reflection from the racing line.
function lake(){
  const {part,config}=route('lake','Lago espejo','Sprint · Cerezos al amanecer','Rápido');
  part('salida',straight(78));
  part('orilla',straight(77),bend(62,96,0,0),bend(28,67,0,0),straight(93));
  part('santuario',straight(64,4,.94),...esses(-34,68,2),straight(52,6),bend(-85,49,5),bend(85,57,3),straight(82,-6,1));
  part('puerto',...offset(48,78,4),straight(91,10),bend(-124,49,7),straight(35),bend(-56,72,3),crest(92,2.8));
  part('balcon',straight(85,0,.88),...esses(-31,60,-2),straight(65,-7),bend(68,48,-3),straight(48,-4),bend(-68,66,-3));
  part('valle',straight(124,-11,1.13),...offset(-27,103,-3),bend(-56,79,-2),straight(71,-2),bend(56,58,-2),straight(78,0,1));
  part('muelle',straight(76),bend(68,88,0,0),straight(94),...esses(-21,74),straight(140));
  return config();
}

// Each pair of hairpins has a different braking point. A mid-corner change
// of radius and two adverse cambers invite a slower, late turn-in in rain.
function pass(){
  const {part,config}=route('pass','Paso del arce','Puerto · Lluvia entre cedros','Experto');
  part('salida',straight(97,0,.97),...offset(-29,98,3),straight(60,6));
  part('arces',...esses(38,64,3),straight(42,3),...esses(-31,58,2),straight(86,9,.87));
  part('subida',bend(117,37,6,.09),bend(63,32,2),straight(104,13),...esses(24,64,1),straight(78,9),
    bend(-152,40,6,-.074),bend(-28,56,2),straight(62,8),...offset(-39,65,4),straight(81,10),
    bend(174,34,4),straight(47,5),bend(6,115),straight(77,6,.99));
  part('cumbre',...esses(26,79,1),crest(81,2.4),bend(-72,54,1,.038),straight(82),bend(-108,43,-3),
    straight(104,-10,1.08),...offset(-34,74,-4),straight(90,-9));
  part('bosque',...esses(45,54,-2),straight(52,-6,.86),bend(96,54,-6),straight(34,-3),bend(84,40,-2),
    straight(111,-14),...offset(42,60,-4),straight(54,-6));
  part('bajada',bend(-138,36,-6),bend(-42,62,-3),straight(89,-11,1.06),...esses(-37,62,-2),
    straight(79,-8),bend(70,57,-3,-.024),straight(50,-3),bend(-70,45,-3),straight(54,-3,1));
  part('pueblo',straight(85),...esses(22,59),straight(123));
  return config();
}

function train(){
  const {part,config}=route('train','Último tren','Circuito · Hora azul en la aldea','Técnico');
  part('salida',straight(65));
  part('estacion',straight(147),bend(92,48),bend(-2,75),straight(73,6,.92));
  part('ladera',...esses(-27,53,1),straight(44,4),bend(137,36,1),straight(38,-2),bend(-47,52,-3));
  part('curva',straight(65,-9,1.09),bend(-38,51,-1),bend(76,51),bend(-38,51),straight(58,0,1),bend(90,51));
  part('faroles',straight(90.548027),...offset(-27,52),bend(90,57),straight(120.280254));
  return config();
}
export const fujiCourses=()=>[lake(),pass(),train()];

const cache=new WeakMap();
export function fujiSites(c){
  let sites=cache.get(c);
  if(!sites){
    sites=Object.fromEntries(Object.entries(c.config.markers).map(([key,i])=>[key,c.layout.sections[i].from]));
    cache.set(c,sites);
  }
  return sites;
}
export function fujiPracticeSection(c,key){
  const labels=fujiSections[c.config.japan];
  if(!labels||!Object.hasOwn(labels,key))return null;
  const metres=fujiSites(c)[key];
  return {metres,label:labels[key],speed:16,turn:0,offset:0,progress:metres/c.length};
}
const zone=(m,a,b,fade)=>smoothStep(a-fade,a,m)*(1-smoothStep(b,b+fade,m));
export function fujiSection(c,m){
  const japan=c.config.japan,s=fujiSites(c);
  const shore=japan==='lake'?zone(m,s.orilla+13,s.santuario-12,23)+zone(m,s.muelle+5,s.muelle+223,28):0;
  const village=japan==='train'?zone(m,55,213,16)+zone(m,s.faroles,s.faroles+93,14):
    japan==='pass'?zone(m,s.pueblo,s.pueblo+81,12):0;
  return {m,japan,shore,village,half:c.widthAt(m/c.length)*.5,
    surface:c.surfaceAt(m/c.length),lake:-1,offset:0,yard:-1};
}
