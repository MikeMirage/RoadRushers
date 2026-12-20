import {presetConfig} from './track-pieces.js';
import {smoothStep as smooth} from './rally-stage.js';

export const line=(length,rise=0,widthFactorTo)=>({id:rise>0?'ramp-up':rise<0?'ramp-down':'straight',length,rise,widthFactorTo});
export const bend=(a,r,rise=0,bank=.067*Math.sign(a))=>({id:a<0?'curve-wide-left':'curve-wide-right',angle:Math.abs(a),radius:r,rise,bank});
export const s=(a,r,h=0)=>[bend(a,r,h),bend(-2*a,r,2*h),bend(a,r,h)];
export const sweep=(a,r,h=0)=>[bend(a,r,h),bend(-a,r,h)];
export const crest=(height=1.35,length=19)=>({id:'jump',height,length,waves:1});
export const ripple=(length,waves)=>({id:'bumps',length,waves,height:.17});
export const zone=(m,a,b,fade)=>smooth(a-fade,a,m)*(1-smooth(b,b+fade,m));

export function route(mallorca,title,subtitle,difficulty,closed=false){
  const pieces=[],markers={};
  function part(id,surface,...specs){
    markers[id]=pieces.length;
    for(const spec of specs)pieces.push({...spec,surface});
  }
  function build(){
    return {...presetConfig({id:'mallorca-'+mallorca,name:'Mallorca · '+title,pieces}),
      mallorca,markers,region:'MALLORCA',subtitle,difficulty,closed,pointToPoint:!closed,
      width:12,biome:'coast',surface:pieces[0].surface,weather:'clear'};
  }
  return {part,build};
}

const cache=new WeakMap();
export function sites(c){
  if(!cache.has(c))cache.set(c,Object.fromEntries(Object.entries(c.config.markers).map(([k,i])=>[k,c.layout.sections[i].from])));
  return cache.get(c);
}
