import {presetConfig} from './track-pieces.js';
import {smoothStep as smooth} from './rally-stage.js';

const line=(length,rise=0,widthFactorTo)=>({id:rise>0?'ramp-up':rise<0?'ramp-down':'straight',length,rise,widthFactorTo});
const bend=(a,r,rise=0,bank=.067*Math.sign(a))=>({id:a<0?'curve-wide-left':'curve-wide-right',angle:Math.abs(a),radius:r,rise,bank});
const s=(a,r,h=0)=>[bend(a,r,h),bend(-2*a,r,2*h),bend(a,r,h)];
const sweep=(a,r,h=0)=>[bend(a,r,h),bend(-a,r,h)];
const crest=(height=1.35,length=19)=>({id:'jump',height,length,waves:1});
const ripple=(length,waves)=>({id:'bumps',length,waves,height:.17});
const zone=(m,a,b,fade)=>smooth(a-fade,a,m)*(1-smooth(b,b+fade,m));

export const icelandSections={
  arenas:{agujas:'Los farallones',organos:'Órganos de basalto',corte:'Horquillas del cabo',caida:'Bajada al mar',espuma:'Rompiente',faro:'El faro'},
  valle:{pozas:'Pozas turquesa',geyser:'Gran géiser',azufre:'Horquillas de azufre',fuente:'Tobogán de barro',vapor:'Paso de vapor'},
  lava:{puente:'Viaducto',trepada:'Subida al volcán',crater:'Cráter en erupción',descenso:'Bajada de lava',salto:'Salto de ceniza'},
  aurora:{laguna:'Laguna glaciar',glaciar:'Garganta de hielo',puerto:'Puerto de hielo',cima:'Paso del Norte',descenso:'Las eses',luces:'Aurora boreal'}
};

function route(iceland,title,subtitle,difficulty,weather='clear'){
  const pieces=[],markers={};
  function part(id,surface,...specs){
    markers[id]=pieces.length;
    for(const spec of specs)pieces.push({...spec,surface});
  }
  function build(){
    const closed=iceland==='lava';
    return {...presetConfig({id:'iceland-'+iceland,name:'Islandia · '+title,pieces}),
      iceland,markers,region:'ISLANDIA',subtitle,difficulty,closed,pointToPoint:!closed,
      width:12,biome:'volcanic',surface:pieces[0].surface,weather};
  }
  return {part,build};
}

// Alternate the direction and radius at speed, with room to brake before
// the tighter second apex. Bends are signed in degrees, radii in metres.
function strand(){
  const {part,build}=route('arenas','Arenas negras','Atlántico · Arena volcánica y marejada','Rápido','rain');
  part('salida','asphalt',line(138),bend(-51,38),bend(102,29),bend(-51,34),line(22,0,1.1));
  part('agujas','gravel',line(126),bend(53,46),bend(-94,35),bend(41,54),
    line(58),bend(-67,43),bend(111,33),bend(-44,52));
  part('organos','dirt',line(42,0,.91),bend(97,47),bend(-63,36),line(50),bend(-34,76));
  part('corte','gravel',line(76,10),bend(120,28,7),bend(-82,36,3),bend(-38,52,2),
    line(63,9),bend(-148,38,8),line(68,7),bend(148,30,-4));
  part('caida','dirt',...s(-38,57,-5),line(92,-12,1.18),bend(64,37,-4),bend(-105,29,-4),bend(41,44,-2),ripple(52,3));
  part('espuma','dirt',line(94),bend(-79,42),bend(119,29),bend(-40,58),line(42),crest(1.18),line(62),...sweep(52,64));
  part('faro','gravel',line(132),bend(-107,32),bend(139,28),bend(-32,47),line(53,0,1));
  part('meta','asphalt',bend(55,35),bend(-85,29),bend(30,55),line(124));
  return build();
}

function springs(){
  const {part,build}=route('valle','Valle geotérmico','Géiseres · Pistas de azufre y vapor','Técnico','fog');
  part('salida','gravel',line(153),bend(38,52),bend(57,26),bend(-95,35),line(22));
  part('pozas','asphalt',line(136,0,.92),bend(33,45),bend(-91,32),bend(58,43),line(54));
  part('geyser','asphalt',line(118),bend(121,30),bend(-87,40),line(57),bend(-34,51));
  part('flanco','gravel',line(61,8,.87),bend(-124,28,4),bend(106,39,8),bend(18,56,2),...sweep(47,44,6),line(62,7));
  part('azufre','gravel',line(48,7),bend(158,34,4),line(75,7),bend(-158,28,4),line(75,-10));
  part('fuente','mud',bend(-42,46,-3),bend(88,32,-6),bend(-46,42,-3),ripple(41,3),
    line(68,-9,1.05),bend(-108,39,-8),bend(141,34,-9),bend(-33,70,-5),line(68,-10));
  part('vapor','asphalt',line(96),bend(-71,32),bend(124,31),bend(-53,51),line(103),bend(91,29),bend(-91,34));
  part('meta','gravel',line(61),bend(-44,38),bend(78,36),bend(-34,55),line(118));
  return build();
}

// The last two straights solve the X/Z closure after the switchbacks.
function lava(){
  const {part,build}=route('lava','Campos de lava','Viaducto · Ascenso al cráter en erupción','Experto');
  part('salida','asphalt',line(112,8),bend(-41,36,3),bend(82,29,3),bend(-41,36,3),line(54,3,.95));
  part('puente','asphalt',line(140));
  part('trepada','gravel',bend(45,32,2),bend(-80,27,2),bend(85,45,2),line(65,9,.91),
    bend(-150,29,7),line(84,11),bend(154,31,8),line(86,12),bend(-54,65,7));
  part('crater','asphalt',line(78,7,1.05),bend(-120,39,8),bend(66,43,-2),line(72,4),bend(-126,37,-5));
  part('descenso','asphalt',line(103,-14,1.13),bend(66,32,-4),bend(-120,27,-6),bend(54,38,-5),
    line(48,-6),bend(75,57,-6),bend(-126,41,-12),bend(51,63,-6),line(94,-6,1.22));
  part('salto','gravel',line(36,-4),crest(1.65,15),line(103,-4),...s(26,67,-3));
  part('musgo','asphalt',bend(-69,32,-1),bend(111,29,-2),bend(-42,44,-1),line(45,-3,.93),
    bend(-90,45),bend(61,36),bend(-107,31),bend(46,43),line(8.854,0,1),bend(-90,42),line(92.067));
  return build();
}

function lights(){
  const {part,build}=route('aurora','Aurora boreal','Rally nocturno · Hielo y laguna glaciar','Experto');
  part('salida','asphalt',line(176),bend(-48,31),bend(108,27),bend(-60,40),line(22));
  part('laguna','asphalt',line(124),bend(94,37),bend(-126,31),bend(32,65),line(108),
    bend(-62,41),bend(108,29),bend(-46,42));
  part('glaciar','gravel',line(48,4,.88),bend(49,54,5),bend(-93,36,6),bend(44,47,3),line(63,6),
    bend(-89,56,8),bend(124,36,8),bend(-35,62,3),line(61,5,.95));
  part('puerto','asphalt',line(78,11),bend(-152,34,6),line(87,9),bend(152,29,6),line(84,12));
  part('escarcha','ice',line(67),bend(-35,79),bend(53,62),bend(-18,87));
  part('cima','asphalt',line(91,8),bend(120,28,3),bend(-86,39,-5),bend(-34,54,-6),
    line(78,-12),bend(118,45,-8),line(67,-7),bend(-118,31,-1));
  part('descenso','gravel',line(75,-12,1.17),bend(-48,48,-4),bend(91,33,-8),bend(-43,61,-4),
    line(72,-11),bend(129,33,-8),line(48,-4,.97),bend(-129,36,-8),...sweep(43,68,-2.5));
  part('lengua','ice',line(48),bend(-35,75),bend(68,63),bend(-33,82),line(40));
  part('luces','asphalt',line(122),bend(62,32),bend(-114,28),bend(52,39),line(116),bend(-97,38),bend(97,29));
  part('meta','asphalt',line(89,0,1),bend(-49,31),bend(92,30),bend(-43,54),line(134));
  return build();
}
export const icelandCourses=()=>[strand(),springs(),lava(),lights()];
const cache=new WeakMap();
export function icelandSites(c){
  if(!cache.has(c))cache.set(c,Object.fromEntries(Object.entries(c.config.markers).map(([k,i])=>[k,c.layout.sections[i].from])));
  return cache.get(c);
}
export function icelandPracticeSection(c,key){
  const label=icelandSections[c.config.iceland]?.[key];
  if(!label||!Object.hasOwn(c.config.markers,key))return null;
  const metres=icelandSites(c)[key];
  return {label,metres,progress:metres/c.length,speed:17,turn:0,offset:0};
}

// The fixed-step race clock is also recorded on the rally tape. A gust is
// shared by the pack. Cuts shelter the car, a viaduct exposes it to the wind.
const climates={
  arenas:{bearing:-1.27,peak:24,rain:.46,water:.72},
  valle:{bearing:1.4,peak:17,rain:0,water:.53},
  lava:{bearing:-1.02,peak:23,rain:0,water:0},
  aurora:{bearing:1.84,peak:19,rain:0,water:.26}
};
export function icelandWeather(id,t){
  const spec=climates[id];
  if(id!=='arenas')return spec;
  const shower=.5+.5*Math.sin(t*.129);
  return {rain:.15+.64*shower,water:.57+.25*shower};
}
export function icelandWind(c,m,t,out={}){
  const id=c.config.iceland,p=climates[id],s=icelandSites(c);
  const exposure=id==='arenas'?1-.81*zone(m,s.organos+35,s.espuma-55,61):
    id==='valle'?.82-.64*zone(m,s.azufre,s.fuente+117,50):
    id==='lava'?.32+.68*zone(m,s.puente+13,s.puente+125,45)+.54*zone(m,s.crater,s.descenso+60,87)+.48*zone(m,s.salto,s.salto+108,63):
    .68+.32*zone(m,s.escarcha,s.descenso-50,60)-.54*zone(m,s.glaciar,s.puerto+70,55);
  const a=p.bearing+.42*Math.sin(.38*t)+.21*Math.sin(1.19*t+.7);
  const burst=smooth(-.32,.89,Math.sin(t*.93+1.1*Math.sin(t*.33)+.4)+.24*Math.sin(t*2.43));
  const speed=p.peak*exposure*(.23+.77*burst);
  out.x=Math.sin(a)*speed;out.z=Math.cos(a)*speed;out.speed=speed;
  return out;
}

export function crosswindStep(car,dt,sampleWind=icelandWind){
  const c=car.circuit.route,state=car.rally;
  const v=sampleWind(c,car.road.progress*c.length,state.forestTime,state.wind);
  state.wind=v;
  const nx=Math.cos(car.heading),nz=-Math.sin(car.heading);
  const side=v.x*nx+v.z*nz;
  // Cross-section and apparent wind. No steering input or change to yaw.
  // Static tyre friction holds a stopped vehicle even in the strongest gust.
  const dv=.0047*side*Math.hypot(side,Math.min(car.speed,37))*
    smooth(2,15,car.speed)*(car.grounded?1:1.18)*dt;
  car.vx+=nx*dv;car.vz+=nz*dv;
}

export function icelandSection(c,m){
  const s=icelandSites(c),iceland=c.config.iceland;
  const bay=iceland==='arenas'?zone(m,s.agujas-47,s.corte-58,42)+zone(m,s.espuma+24,s.meta-55,38):
    iceland==='aurora'?zone(m,s.laguna-45,s.glaciar-45,39)+zone(m,s.lengua+38,s.meta-52,35):0;
  const thermal=iceland==='valle'?zone(m,s.pozas-58,s.flanco-35,31)+zone(m,s.vapor-53,s.meta-55,36):0;
  const span=iceland==='lava'?zone(m,s.puente+24,s.puente+116,18):0;
  const caldera=iceland==='lava'?zone(m,s.crater-54,s.descenso-30,85):0;
  const seracs=iceland==='aurora'?zone(m,s.glaciar+24,s.puerto-12,60)+zone(m,s.lengua-65,s.lengua+115,42):0;
  const surface=c.surfaceAt(m/c.length);
  return {iceland,m,half:c.widthAt(m/c.length)*.5,surface,offset:0,lake:-1,bay,thermal,span,caldera,seracs,
    dry:iceland==='lava'||surface==='ice',district:bay+thermal-span+caldera-seracs};
}

// Pool rims, the intertidal shelf and the bridge cut are sampled by both
// the rendered strip and the off-road solver. Water is at the rally datum.
export function icelandGround(section,x){
  const {m,half,iceland,bay,thermal,span,surface,dry}=section;
  const edge=Math.abs(x)-half;
  const shore=bay>0?x-half+.86*Math.sin(m*.093)+.51*Math.sin(m*.31):-20;
  const shelf=bay*smooth(1.8,9.3,shore);
  const inlet=thermal*smooth(.45,3.2,edge)*smooth(-.07,.74,
    .82*Math.cos(.46*(edge-6.34))+.74*Math.sin(.224*m+Math.sign(x)*1.71)+.22*Math.sin(m*.51+x*.9));
  const gorge=span*smooth(.05,2.8,edge);
  const off=smooth(.03,5,edge),mud=surface==='mud'||surface==='dirt';
  const shoulder=off*(.32+.18*Math.cos(x*.92+m*.46))+smooth(3,23,edge)*
    (2.89+1.42*Math.sin(m*.13+x*.27)+1.09*Math.sin(m*.041-x*.31));
  const bumps=mud?.035*Math.cos(m*1.27+x*.51)*Math.sin(m*.36):0;
  const flank=section.caldera*smooth(2,29,edge)*(x<0?9.4:-11.2);
  const iceBank=section.seracs*smooth(.5,7,edge)*(1.5+.61*Math.cos(m*.35));
  const height=bumps+flank+iceBank+shoulder*(1-Math.max(x>0?bay:0,thermal,gorge))-shelf*2.7-inlet*2.3-gorge*23.5;
  return {iceland,edge,surface,local:x,height,beach:0,leaves:0,wood:false,branch:false,
    sheltered:false,dry,mud,inlet,shelf,span,shore,bay};
}

// Same swash front as the strand shader, without the centimetre-scale foam.
// It can wet the outside tyres even between puddles. Open water is handled
// independently by the immersion test.
export function swash(g,m,time){
  if(g.iceland!=='arenas'||g.shore<-1.57||g.bay<=.1)return 0;
  const crest=g.shore+2.52*Math.sin(.115*m+1.94*time)+.48*Math.sin(1.88*time+.45*m);
  return smooth(.1,.37,g.bay)*smooth(1.43,2.69,crest);
}
