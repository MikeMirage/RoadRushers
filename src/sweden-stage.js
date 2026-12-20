import {presetConfig} from './track-pieces.js';
import {smoothStep} from './rally-stage.js';

const line=(length,rise=0,widthFactorTo)=>({id:rise>0?'ramp-up':rise<0?'ramp-down':'straight',length,rise,widthFactorTo});
const arc=(angle,radius,rise=0,bank=0)=>({id:angle<0?'curve-wide-left':'curve-wide-right',angle:Math.abs(angle),radius,rise,bank});
const bumps=(length,height,waves,surface)=>({id:'bumps',length,height,waves,surface});
const split=(index,length,surface='asphalt')=>({...line(length),split:index,surface});
const gallery=(side,piece)=>({...piece,gallery:side});
const pieces=[
  // Lake shore, flat throttle onto the timber causeway, then a tightening S.
  line(93),arc(-23,112,0,-.044),arc(23,112,0,.07),
  line(43,0,.89),{...line(79),lake:true},line(37,0,1),
  split(1,200,'gravel'),
  arc(-62,46,2,-.08),line(71,4),arc(62,60,-2,.04),line(86,-4),
  arc(48,68,4,.085),line(14),arc(42,43,2,.056),

  // Climb through two cantilevered galleries to the granite switchbacks.
  line(125,11),arc(-71,57,4,-.09),line(80,-5),arc(71,44,1,.064),line(78),arc(-34,74,2,-.055),arc(68,57,-2,.088),arc(-34,74,0,-.06),gallery(-1,arc(39,103,6,.063)),gallery(-1,arc(-39,103,5,-.052)),
  line(80,8,.85),arc(-163,31,5,-.078),line(99,8),
  arc(163,28,1,-.031),line(136,0,1),
  gallery(1,arc(90,71,-4,.105)),

  // The high road. A hollow, a wet saddle and a descending double apex.
  split(2,241.58132),
  line(86),arc(-62,60,-4,-.066),line(71,-2),arc(62,46,6,.028),
  bumps(55,.42,3,'dirt'),arc(-35,67,-3,-.04),
  arc(70,56,-4,-.036),arc(-35,67,-2,-.04),line(157,-11,.82),arc(-49,63,-3,-.070),line(26),arc(49,63,3,.062),
  arc(112,52,-5,.098),arc(-22,84,-2,.03),

  // Forest service road past the mill. Cross the drains, then a quick
  // left-right-left opens onto the start straight.
  {...line(94,-8,.94),surface:'dirt',mill:true},bumps(55,.22,4,'mud'),
  split(3,203,'dirt'),
  line(78),arc(-71,36,0,.028),line(80),arc(71,65,0,.084),
  line(82,-7,1),
  arc(-28,44,-2,-.026),arc(56,45,-2,.05),arc(-28,44,0,-.036),
  line(41.039727),arc(90,56,0,.09),line(55)
];

export function swedishForest(){
  return {...presetConfig({id:'sweden-skog',name:'Suecia · Bosque de Värmland',environmentTheme:'woodland',pieces}),
    sweden:true,singleLap:true,width:12,weather:'clear',region:'SUECIA · VÄRMLAND',difficulty:'Técnico',
    subtitle:'Tres desvíos entre abetos · Lluvia al minuto'};
}

// Keep the lobes of Lazos del Aserradero. Replace the back-to-back kinks
// with a delayed apex and a long off-centre curve round the logging yard.
export function millLoop(){
  const scale=1.874126;
  const points=[[0,66],[34,67],[63,53],[77,29],[70,10],[32,-6],[34,-24],[53,-38],
    [44,-63],[12,-74],[-15,-68],[-46,-74],[-74,-50],[-73,-27],[-57,-2],
    [-39,12],[-54,35],[-37,55]].map(([x,z])=>[x*scale,z*scale]);
  return {id:'sweden-mill',name:'Suecia · Lazos del Aserradero ×2',sweden:'mill',points,
    width:12,cornerSmoothing:3,widthProfile:[[0,1],[.15,1.06],[.33,.90],[.46,1],[.65,.86],[.81,.98],[1,1]],
    biome:'forest',environmentTheme:'woodland',weather:'clear',surface:'asphalt',region:'SUECIA · ASERRADERO',
    difficulty:'Mixto',subtitle:'Curvas rápidas y tierra junto al aserradero',closed:true,
    zones:[{from:.22,to:.37,surface:'gravel'},{from:.61,to:.81,surface:'dirt'}]};
}

// Both routes share longitudinal timing gates. Only the footprint of each
// ribbon counts as road. The wooded island between them is normal terrain.
const cache=new WeakMap();
export function forestSites(circuit){
  let sites=cache.get(circuit);
  if(sites)return sites;
  const forks=[],galleries=[];
  let lake,mill;
  if(circuit.config.sweden==='mill'){
    lake={from:-200,to:-120};
    mill={from:.63*circuit.length,to:.74*circuit.length};
  }
  for(const s of circuit.layout?.sections??[]){
    const {split,gallery,lake:water,mill:yard}=pieces[s.index];
    if(split)forks.push({...s,id:split,swing:[0,18,-24,20][split],half:[0,4.7,4.9,4.5][split],
      surface:split===2?'dirt':'asphalt'});
    if(gallery)galleries.push({...s,side:gallery});
    if(water)lake=s;
    if(yard)mill=s;
  }
  sites={forks,galleries,lake,mill};
  cache.set(circuit,sites);
  return sites;
}
export function forkOffset(fork,m){
  if(m<=fork.from||m>=fork.to)return 0;
  const k=(m-fork.from)/(fork.to-fork.from);
  return fork.swing*Math.sin(Math.PI*k)**2;
}
export function forestWeather(seconds){
  return {rain:smoothStep(60,78,seconds),water:smoothStep(60,118,seconds)};
}

// A deterministic basin every 13 m, alternating in/out of the wheel paths.
// The same radial field drives the puddle edge in the material and tyre spray.
export function basin(m,x,mud,water){
  const n=Math.floor(m/13);
  const dx=x-3.52*Math.sin(n*2.17),dz=m-13*n-6.5;
  const radius=(mud?1.29:.44)+.41*Math.sin(n*4.1)+water*(mud?1.2:1.04);
  return radius-Math.hypot(dx+.22*Math.sin(2*dz),.58*dz+.12*Math.cos(dx*4));
}

export function forestSection(c,m){
  const u=m/c.length,sites=forestSites(c);
  const fork=sites.forks.find(f=>m>=f.from&&m<=f.to);
  const offset=fork?forkOffset(fork,m):0,half=c.widthAt(u)*.5;
  const lake=Math.min(m-sites.lake.from,sites.lake.to-m);
  const surface=c.surfaceAt(u);
  const gallery=sites.galleries.find(g=>m>g.from&&m<g.to);
  // Cantilevered roof, with a wavy leading edge over the inside lane.
  const canopy=gallery?gallery.side:0;
  const rhythm=gallery?Math.ceil((gallery.to-gallery.from)/4.7)*(m-gallery.from)/(gallery.to-gallery.from)-.5:0;
  const reach=canopy?half*(1.545+.225*Math.cos(rhythm*.55)):0;
  const yard=Math.min(m-sites.mill.from,sites.mill.to-m);
  return {m,half,fork,offset,lake,surface,canopy,reach,yard};
}

export function forestGround(section,x){
  const {m,half,fork,offset,lake,canopy,reach}=section;
  const sheltered=!!canopy&&x*canopy>half+2.51-reach&&x*canopy<half+2.51;
  const main=Math.abs(x)-half,alt=fork?Math.abs(x-offset)-fork.half:Infinity;
  const edge=Math.min(main,alt);
  const branch=alt<main&&Math.abs(offset)>1.5;
  const surface=branch?fork.surface:section.surface;
  const local=branch?x-offset:x;
  const wood=lake>=0&&main<=.12;
  const mud=surface==='dirt'||surface==='mud';
  const grass=smoothStep(.2,4,edge),off=smoothStep(2,15,edge);
  const inlet=smoothStep(0,12,main)*(.94*Math.sin(x*.79)+2.32*Math.sin(m*.13+x*.41));
  const shore=smoothStep(-7,2,lake+inlet)*smoothStep(.05,1.1,main);
  const bumps=mud?.046*Math.sin(m*1.13+x*.48)*Math.cos(m*.28)*(branch?smoothStep(1.5,5,Math.abs(offset)):1):0;
  const grade=x>half?smoothStep(0,16,section.yard)*(1-smoothStep(16,21,x)):0;
  const height=bumps+grass*(.15+.13*Math.sin(m*.39+x*.6))+
    off*(1.67+.91*Math.cos(m*.069+x*.12)+.7*Math.sin(m*.17-x*.31));
  return {edge,branch,local,surface,wood,mud,sheltered,height:height*(1-shore)*(1-.94*grade)-shore*2.55};
}
export function forestRoad(c,road){
  const section=forestSection(c,c.length*road.progress);
  const ground=forestGround(section,road.offset);
  road.forest=ground;
  road.sheltered=ground.sheltered;
  road.edgeDistance=ground.edge;
  road.wood=ground.wood;
  road.terrainHeight=ground.height;
  road.y+=ground.height;
  return road;
}
