import {smoothStep as smooth} from './rally-stage.js';
import {sites} from './mallorca-route.js';
import {palmaCourse,palmaSections,palmaSection,palmaGround} from './mallorca-palma.js';
import {tramuntanaCourse,tramuntanaSections,tramuntanaSection,tramuntanaGround} from './mallorca-tramuntana.js';
import {formentorCourse,formentorSections,formentorSection,formentorGround} from './mallorca-formentor.js';

export {sites as mallorcaSites};
export const mallorcaCourses=()=>[palmaCourse(),tramuntanaCourse(),formentorCourse()];
export const mallorcaSections={palma:palmaSections,tramuntana:tramuntanaSections,formentor:formentorSections};
const sections={palma:palmaSection,tramuntana:tramuntanaSection,formentor:formentorSection};
const ground={palma:palmaGround,tramuntana:tramuntanaGround,formentor:formentorGround};

export function mallorcaPracticeSection(c,key){
  const label=mallorcaSections[c.config.mallorca]?.[key];
  if(!label||!Object.hasOwn(c.config.markers,key))return null;
  // Hand control over on a straight with room to look ahead. The cathedral
  // and the stream come into view just beyond their entry bends.
  const first=c.layout.sections[c.config.markers[key]];
  const exit=key==='seu'||key==='riera';
  const metres=exit?first.to+1:first.spec.angle?first.from-51:first.from;
  return {label,metres,progress:metres/c.length,speed:key==='portella'?12:17,turn:0,offset:0,forestTime:metres/24};
}
export function mallorcaSection(c,m){
  const mallorca=c.config.mallorca,p=m/c.length;
  const detail=sections[mallorca](c,m,sites(c));
  return {mallorca,m,half:c.widthAt(p)*.5,surface:c.surfaceAt(p),offset:0,lake:-1,elevation:c.at(p).y,district:detail.cobble,...detail};
}
// Wheel contacts only need the height. A single frame gives the banking,
// width and elevation for all three routes, without constructing vectors.
export function mallorcaContactHeight(c,m,x){
  const progress=m/c.length;
  const u=c.closed?((progress%1)+1)%1:Math.max(0,Math.min(1,progress));
  const frame=c.curve.frame(u),half=.5*frame.width,id=c.config.mallorca;
  const base=frame.y+Math.tan(frame.bank)*x;
  if(id==='formentor'&&Math.abs(x)<=half)return base;
  const detail=sections[id](c,m,sites(c));
  if(Math.abs(x)<=half)return base+pavingHeight(detail.cobble,m,x,half);
  return base+ground[id]({m,half,elevation:frame.y,...detail},x);
}
function pavingHeight(cobble,m,x,half){
  return cobble*smooth(0,1,half-Math.abs(x))*.009*Math.sin(m*17+x*.22);
}
export function mallorcaGround(g,x){
  const {mallorca,surface,tunnel,cobble,beach,m,half}=g;
  const edge=Math.abs(x)-half;
  const stone=cobble*smooth(0,1,-edge);
  const autumn=mallorca==='tramuntana'?smooth(-2,.35,edge)*(.48+.35*Math.sin(m*.24+x*.75))*(1-tunnel):0;
  return {mallorca,edge,surface,local:x,height:ground[mallorca](g,x)+pavingHeight(cobble,m,x,half),
    beach:(beach||0)*smooth(.5,4,edge)*Math.max(0,Math.sign(x)*g.coast),leaves:autumn,stone,
    wood:false,branch:false,sheltered:tunnel>.45,dry:tunnel>.45,mud:false};
}

// Keep changes on the peninsula tied to the rider's position. The same
// sunset can be seen in a sector start, a slow run and a replay. In Palma
// time drives the passing shower across the lap boundary.
export function mallorcaWeather(id,time,progress=0,out={}){
  if(id==='palma'){
    const t=time%210;
    out.rain=.89*smooth(34,51,t)*(1-smooth(88,114,t));
    out.water=.74*smooth(39,64,t)*(1-smooth(99,191,t));
    out.cloud=smooth(19,47,t)*(1-smooth(82,124,t));
    out.sunset=0;out.night=0;
  }else if(id==='formentor'){
    out.sunset=smooth(.028,.45,progress);
    out.night=smooth(.55,.88,progress);
    out.cloud=smooth(.54,.89,progress);
    out.rain=.88*smooth(.72,.918,progress);
    out.water=.77*smooth(.744,.937,progress);
  }else{
    out.cloud=.28*smooth(.18,.48,progress)*(1-smooth(.65,.85,progress));
    out.sunset=.43*smooth(.25,.97,progress);
    out.night=0;out.rain=0;out.water=0;
  }
  return out;
}

// A single discharge, followed by a dim afterglow. Reproducible on the
// rally tape and separated by several seconds, even at maximum storm.
export function lightningAge(time){
  const cycle=Math.floor(time/7.3);
  return time-cycle*7.3-1.37-.83*Math.sin(3.48*cycle);
}
export function lightningPulse(time){
  const age=lightningAge(time);
  return age<0?0:smooth(0,.068,age)*Math.exp(-3.9*Math.max(0,age-.118));
}

export function mallorcaAmbience(c,progress,time){
  const id=c.config.mallorca,m=c.length*progress,s=sites(c);
  const section=sections[id](c,m,s),exposure=1-section.tunnel;
  const weather=mallorcaWeather(id,time,progress);
  const distance=id==='tramuntana'?s.soller+104-m:Infinity;
  // The tram rings as it comes into view. Thunder lags the visible discharge
  // and sounds closer as the driver approaches the cape.
  return {id,time,water:weather.water*exposure,rain:weather.rain*exposure,
    wind:mallorcaWind(c,m,time,{},section).speed/23,cobbles:section.cobble,
    distance,thunder:weather.night*exposure,delay:lightningAge(time)-(1.4-.74*weather.night)};
}
export function mallorcaWind(c,m,t,out={},shelter=null){
  const id=c.config.mallorca,p=m/c.length,s=sites(c);
  const angle=.27*Math.sin(.79*t)+.39*Math.cos(.32*t)+(id==='formentor'?1.28:-1.11);
  const strength=id==='tramuntana'?5+18*smooth(0,s.miramar+113,m)*(1-.77*smooth(s.cim,s.port,m)):
    id==='formentor'?5+17*smooth(.31,.86,p):3+7*mallorcaWeather(id,t,p).rain;
  const gust=smooth(-.39,.94,Math.sin(t*1.23+.64*Math.sin(t*.41))+.21*Math.sin(t*3.21));
  shelter??=sections[id](c,m,s);
  const speed=strength*(1-shelter.tunnel)*(1-.51*shelter.urban)*(.26+.74*gust);
  out.x=Math.sin(angle)*speed;out.z=Math.cos(angle)*speed;out.speed=speed;
  return out;
}
