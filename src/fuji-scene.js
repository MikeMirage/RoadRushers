import * as T from 'three';
import {buildForestGround} from './sweden-ground.js';
import {rainfall} from './swedish-forest.js';
import {forestWeather} from './sweden-stage.js';
import {plantFuji,leafSwirl} from './fuji-grove.js';
import {fujiShore} from './fuji-lake.js';
import {fujiTown,roadDetails} from './fuji-town.js';

// Distance in the road frame keeps paint, grates, pedestrians' crossings
// and wet wheel paths locked together across width and camber changes.
function roadMarkings(kind){
  const autumn=kind==='pass',night=kind==='train';
  return {id:'fuji-road-'+kind,paint:`
    float edgeAA=clamp(.68*fwidth(x),.014,.28);
    float longAA=clamp(.68*fwidth(m),.03,.55);
    float town=vBed.z;
    float ax=abs(x);
    float yellow=1.-smoothstep(.075-edgeAA,.075+edgeAA,ax);
    float white=1.-smoothstep(.078-edgeAA,.078+edgeAA,abs(a+.32));
    float gutter=smoothstep(-.16,-.05,a)*(1.-smoothstep(.38,.54,a));
    float grille=1.-smoothstep(.058-longAA,.058+longAA,abs(mod(m+.16,.32)-.16));
    grille=mix(grille,.36,smoothstep(.06,.24,longAA));
    float steps=abs(mod(x+.52,1.04)-.52);
    float crossing=${night?'min(abs(m-111.),abs(m-170.))':'100.'};
    float zebra=(1.-smoothstep(.31-edgeAA,.31+edgeAA,steps))*
      (1.-smoothstep(1.57-longAA,1.57+longAA,crossing))*(1.-smoothstep(-.78,-.65,a));
    float stop=(1.-smoothstep(.13-longAA,.13+longAA,abs(crossing-3.24)))*(1.-smoothstep(-.56,-.48,a));
    yellow*=smoothstep(3.4,4.2,crossing);
    vec3 ink=vec3(${night?'.067,.071,.118':autumn?'.073,.081,.088':'.148,.134,.146'});
    vec3 paving=ink*(marks-.138*polish+.05*large.y-.19*mist);
    float wear=clamp(.87+.33*chip.g+.18*fine.g+.14*mid.b,.44,1.);
    paving=mix(paving,vec3(.89,.437,.054),yellow*wear);
    paving=mix(paving,vec3(.88,.866,.755),max(white,max(stop,zebra))*wear);
    paving=mix(paving,vec3(.161,.15,.164)*(.93-.49*grille),gutter);
    float join=1.-smoothstep(.04-longAA,.04+longAA,abs(mod(m+1.2,2.4)-1.2));
    vec3 walk=vec3(.21,.2,.215)*(.99+.26*fine.b-.18*join);
    vec3 margins=mix(moss,walk,town);
    bedColor=mix(paving,margins,smoothstep(.42,.8,a+.18*chip.b+(1.-town)*.44*mid.g));
    ${night?'':`
      float windrow=smoothstep(-1.52,-.14,a)*(.5+.5*sin(.22*m+x));
      float debris=smoothstep(.25,.4,${autumn?'chip.b':'grit(vSkog.xz*8.1).b'}+.08*fine.r+.22*mid.g);
      debris*=clamp(.08+.26*smoothstep(-2.1,-.23,a)+windrow,0.,1.)*(1.-smoothstep(.4,1.3,a));
      vec3 petals=mix(${autumn?'vec3(.51,.032,.009),vec3(1.,.29,.021)':'vec3(.94,.38,.54),vec3(1.,.83,.82)'},fine.r+.5);
      bedColor=mix(bedColor,petals,debris*(1.-smoothstep(.1,.45,longAA)));
    `}
    ${autumn?'bedColor*=1.-.29*damp;pool*=.84;':'pool=0.;'}
  `,light:`
    ${night?`
      // Alternate pools of light along the two shop fronts. The horizontal
      // reflection narrows as the viewing direction approaches the road.
      float along=mod(m-64.+step(0.,x)*6.,12.)-6.;
      vec2 delta=vec2(a+1.1,along);
      float falloff=exp(-.117*dot(delta,delta))*town;
      float streak=exp(-.32*delta.x*delta.x-.023*delta.y*delta.y)*town;
      float power=.83+.21*sin(floor((m+2.+step(0.,x)*6.)/12.)*2.7);
      outgoingLight+=vec3(.92,.32,.067)*(.135*falloff+(.021+.109*curve)*streak)*power;
      outgoingLight+=vec3(.018,.035,.099)*curve;
    `:autumn?`
      float split=abs(abs(x)-1.1);
      float skyGap=pow(1.-smoothstep(.1,1.43,split+.43*large.b+.23*chip.x),2.);
      outgoingLight+=vec3(.21,.255,.335)*(.2+curve)*(.36+.64*shade)*skyGap*mist;
    `:`
      outgoingLight+=vec3(.23,.118,.055)*curve*max(0.,1.-abs(x)*.2);
    `}
  `};
}

export function fujiScene(c,root,random){
  const kind=c.config.japan;
  const u={skogCar:{value:new T.Vector2()},skogFocus:{value:new T.Vector3()},
    skogWet:{value:0},skogRain:{value:0},skogTime:root.userData.clock,skogYard:{value:-100}};
  const reflectTrees=buildForestGround(c,root,u,roadMarkings(kind));
  const forest=plantFuji(c,root,u,random);
  reflectTrees();
  const train=fujiTown(c,root);
  roadDetails(c,root);
  if(kind==='lake')fujiShore(c,root,u);
  const rain=kind==='pass'?rainfall(u,random):null;
  const leaves=kind!=='train'?leafSwirl(u,random,kind==='pass'):null;
  if(rain)root.add(rain);
  if(leaves)root.add(leaves);
  const blue=new T.Color(0x7286af),haze=new T.Color(0xa8b3bf),ridge=new T.Color(0x6f7894);
  root.userData.forest={u,update(pose,w,base,settings,look){
    const time=pose.forestTime??0;
    const {rain:rate,water}=forestWeather(time,kind);
    const {data,key,mist,sky}=settings;
    const reduce=w.cameraRig.reducedMotionQuery?.matches,fx=!reduce&&w.effectsEnabled;
    const metres=c.length*pose.progress;
    const fog=rain?.39+.46*T.MathUtils.smoothstep(pose.y,70,126):0;
    u.skogTime.value=reduce?0:time;
    root.userData.rallyAt.waterFrame?.(time,fx,pose.heading);
    u.skogWet.value=water;u.skogRain.value=rate;
    u.skogCar.value.set(pose.x,pose.z);
    u.skogFocus.value.set(pose.x,pose.y,pose.z);
    if(rain)rain.visible=fx;
    if(leaves){
      leaves.visible=fx&&!(kind==='lake'&&metres>115&&metres<286);
      u.petalTravel.value.set(Math.sin(pose.heading),Math.cos(pose.heading),Math.min(1,pose.speed/23));
    }
    forest(pose);
    train?.(time,pose,reduce);
    w.sun.color.copy(key);
    w.sun.intensity=base.sun*data.sun*.01*(1-.29*fog);
    w.hemisphere.color.copy(sky).lerp(blue,fog*.27);
    w.scene.background.copy(mist).lerp(haze,fog*.34);
    w.scene.fog?.color.copy(w.scene.background);
    if(kind==='lake'&&w.scene.fog){
      // Match the distant apron to the lowest ridge at the waterline.
      w.scene.fog.color.lerp(ridge,.92*(1-T.MathUtils.smoothstep(pose.y,2,13)));
    }
    w.hazeScale=data.haze*.01*(1+fog*.79);
    look.prlHorizon.value.copy(w.scene.background);
    w.alpineDusk=kind==='train'?.89:rain?.34+fog*.24:0;
    look.prlNight.value=w.alpineDusk;
  }};
}
