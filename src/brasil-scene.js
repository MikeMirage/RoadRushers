import * as T from 'three';
import {buildForestGround} from './sweden-ground.js';
import {rainfall} from './swedish-forest.js';
import {brasilWeather,brasilSites} from './brasil-stage.js';
import {plantMata} from './brasil-mata.js';
import {brasilWaters} from './brasil-water.js';
import {bairro} from './brasil-bairro.js';

function surfacePaint(c){
  const sites=brasilSites(c);
  return {id:'brasil-'+c.config.brasil,paint:`
    float village=max(0.,-vBed.z);
    float beach=max(0.,vBed.z);
    float town=(1.-gritRoad)*(1.-grass);
    float clay=gritRoad*(1.-wood)*(1.-grass);
    float grooves=abs(abs(x+.29*sin(.31*m)+.65*cos(.088*m)+.11*mid.y)-2.86);
    float gouge=1.-smoothstep(.04,.38,grooves+.23*bands.x);
    bedColor*=mix(vec3(1.),vec3(.56,1.23,.96),grass);
    bedColor*=mix(vec3(1.),vec3(1.27,1.03,.81)*(.98+.21*large.r-.21*gouge-.1*polish),clay);
    float walk=smoothstep(${(sites.orla??10000).toFixed(2)},${((sites.orla??10000)+14).toFixed(2)},m);
    if(town+village+walk>.001){
      float line=1.-smoothstep(.052,.111,abs(abs(x)-.154));
      float edgeLine=1.-smoothstep(.049,.106,abs(a+.31));
      float crossing=(1.-smoothstep(1.36,1.47,abs(mod(m,97.)-10.)))*village;
      float dash=smoothstep(.14,.22,abs(fract(x*1.16)-.5));
      bedColor=mix(bedColor,vec3(.95,.55,.033),town*line*(1.-crossing)*.89);
      bedColor=mix(bedColor,vec3(.85,.77,.65),max(crossing*dash,edgeLine)*town*(.77+.2*mid.z));
      float stoneWalk=step(0.,sin(4.7*x+2.*sin(m*1.55)));
      vec3 paving=mix(vec3(.37,.279,.246),mix(vec3(.056,.046,.061),vec3(.85,.78,.61),stoneWalk),walk);
      bedColor=mix(bedColor,paving*(.89+.34*chip.r+.36*fine.z),
         smoothstep(.04,.31,a)*(1.-smoothstep(2.25,2.48,a))*max(village,walk));
      bedColor=mix(bedColor,vec3(.24,.113,.065)*marks,village*smoothstep(2.28,2.73,a));
    }
    if(beach>.001){
      float wash=smoothstep(w+1.35,w+6.3,x+.73*large.r);
      float ripple=sin(x*15.+1.3*sin(m*.89)+mid.g)*.034;
      vec3 sand=mix(vec3(.92,.63,.329),vec3(.48,.313,.224),wash);
      sand*=.94+ripple+.15*fine.r+.071*mid.z+.11*large.g-.23*polish-.157*gouge;
      sand*=1.-.18*smoothstep(.04,.11,abs(a))*(1.-smoothstep(.08,.18,abs(a)));
      sand*=1.-.07*smoothstep(-.31,.32,abs(a))*(1.-smoothstep(.3,1.4,abs(a)));
      bedColor=mix(bedColor,sand,beach*smoothstep(-21.,-13.,x+large.g));
    }`,
    light:`
      outgoingLight+=clay*mist*(.014+.061*curve)*light*(1.-pool)*vec3(.53,.72,.91);
      outgoingLight+=vec3(.46,.25,.096)*beach*.11;
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.91,.73,.63)+vec3(.028,.009,.004),pool*clay*.51);
    `};
}

export function brasilScene(c,root,random){
  const id=c.config.brasil;
  const u={skogCar:{value:new T.Vector2()},skogFocus:{value:new T.Vector3()},
    skogWet:{value:brasilWeather(id,0).water},skogRain:{value:0},skogTime:root.userData.clock,skogYard:{value:-100}};
  const reflectTrees=buildForestGround(c,root,u,surfacePaint(c));
  const forest=plantMata(c,root,u,random);
  reflectTrees();
  brasilWaters(c,root,u,random);
  bairro(c,root,random);
  const rain=id==='lama'?null:rainfall(u,random);
  if(rain)root.add(rain);
  const blue=new T.Color(0x80afc9),haze=new T.Color(0x86b0b2),dusk=new T.Color(0xffbb91);
  const amber=new T.Color(0xffbd81),violet=new T.Color(0xb5afdd);
  root.userData.forest={u,update(pose,w,base,settings,look){
    const time=pose.forestTime??0;
    const {rain:rate,water}=brasilWeather(id,time,pose.progress);
    const {data,key,mist,sky}=settings;
    const reduce=w.cameraRig.reducedMotionQuery?.matches,fx=!reduce&&w.effectsEnabled;
    const evening=id==='costa'?T.MathUtils.smoothstep(pose.progress,.61,.94):0;
    if(u.brasilDusk)u.brasilDusk.value=evening;
    u.skogTime.value=reduce?0:time;
    root.userData.rallyAt.waterFrame?.(time,fx,pose.heading);
    u.skogWet.value=water;u.skogRain.value=rate;
    u.skogCar.value.set(pose.x,pose.z);u.skogFocus.value.set(pose.x,pose.y,pose.z);
    if(rain)rain.visible=fx&&rate>0;
    forest(pose);
    w.sun.color.copy(key).lerp(amber,.66*evening);
    w.sun.intensity=base.sun*data.sun*.01*(1-.29*rate);
    w.hemisphere.color.copy(sky).lerp(blue,.41*rate).lerp(violet,.62*evening);
    w.scene.background.copy(mist).lerp(haze,.21+.48*rate).lerp(dusk,.93*evening);
    w.scene.fog?.color.copy(w.scene.background);
    w.hazeScale=data.haze*.01*(.96+.48*rate-.49*evening);
    look.prlHorizon.value.copy(w.scene.background);
    w.alpineDusk=.54*rate+.38*evening;
    look.prlNight.value=w.alpineDusk;
  }};
}
