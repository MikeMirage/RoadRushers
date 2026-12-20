import * as T from 'three';
import {buildForestGround} from './sweden-ground.js';
import {rainfall} from './swedish-forest.js';
import {brasilWeather,brasilSites} from './brasil-stage.js';
import {plantMata} from './brasil-mata.js';
import {brasilWaters,bayLight} from './brasil-water.js';
import {bairro,beachMarkers} from './brasil-bairro.js';

const wetSand=`
    float wash=0.,foam=0.;
    if(beach>.001){
      float d=x-w-5.83+.93*sin(m*.098)+.4*sin(m*.38);
      float surge=d+swash(m,skogTime)+.15*mid.g+.12*chip.b;
      wash=smoothstep(-7.5,-3.89,d+.91*large.r+.19*mid.z+.54*(surge-d));
      foam=smoothstep(-1.22,-.28,surge)*(.55+.59*chip.y+.36*mid.x);
      float ripple=sin(x*15.+1.3*sin(m*.89)+mid.g)*.034;
      vec3 sand=mix(vec3(.86,.412,.129),vec3(.229,.089,.051),wash);
      sand*=.94+ripple+.21*fine.r+.091*mid.z+.17*large.g-.11*polish-.094*gouge;
      bedColor=mix(bedColor,sand,beach*smoothstep(-21.,-13.,x+large.g));
    }`;

function beachLight(markers){
  const count=markers.length;
  if(!count)return '';
  const first=markers[0].shore,spacing=count>1?markers[1].shore-first:1;
  return `
    if(wash>.001){
      float az=atan(-skEye.x,-skEye.z);
      float streak=exp(-16.*abs(az-disk.x+.031*mid.g+.029*large.y));
      float caustic=glints(az,skEye.y,skogTime);
      vec3 film=vec3(.293,.152,.143)+vec3(.68,.401,.19)*streak*(1.54+caustic);
      film*=.82+.48*large.g+.14*mid.x;
      // Intersect the horizontal reflected ray with the post below the sand.
      int index=int(clamp(floor((m-${first.toFixed(3)})/${spacing.toFixed(3)}+.72),0.,${count-1}.));
      vec2 delta=vSkog.xz-markerCentres[index];
      vec2 view=skEye.xz/max(.001,length(skEye.xz));
      float height=dot(delta,view)*max(.03,skEye.y)/max(.001,length(skEye.xz));
      float lateral=abs(dot(delta,vec2(-view.y,view.x))+.09*mid.r+.07*chip.b);
      float size=.065+.142*smoothstep(.92,.98,height);
      float post=(1.-smoothstep(size*.5,size+.052,lateral))*step(.0,height)*(1.-smoothstep(1.38,1.61,height));
      film=mix(film,vec3(.057,.048,.049),post*(.85-.23*height));
      outgoingLight=mix(outgoingLight,film,.86*beach*wash);
      outgoingLight=mix(outgoingLight,vec3(.942,1.14,1.18),beach*min(foam,1.));
    }`;
}

function surfacePaint(c,markers){
  const sites=brasilSites(c);
  const fragment='uniform vec3 mataSun;\n'+(markers.length?bayLight+`\nuniform vec2 markerCentres[${markers.length}];`:'');
  return {id:'brasil-'+c.config.brasil,fragment,paint:`
    float village=max(0.,-vBed.z);
    float beach=max(0.,vBed.z);
    float town=(1.-gritRoad)*(1.-grass);
    float clay=gritRoad*(1.-wood)*(1.-grass);
    float grooves=abs(abs(x+.29*sin(.31*m)+.65*cos(.088*m)+.11*mid.y)-2.86);
    float gouge=1.-smoothstep(.04,.38,grooves+.23*bands.x);
    bedColor*=mix(vec3(1.),vec3(.39,.87,.88),grass);
    bedColor*=mix(vec3(1.),vec3(1.13,.675,.47)*(.95+.23*large.r-.29*gouge-.11*polish),clay);
    float walk=smoothstep(${(sites.orla??10000).toFixed(2)},${((sites.orla??10000)+14).toFixed(2)},m);
    float canopy=(1.-walk)*(1.-village);
    // Reuse the tree atlas for a softer second layer of canopy shade.
    if(canopy>.001){
      vec2 branch=vSkog.xz+normalize(mataSun).xz*10.+.84*large.rg+.25*mid.gb;
      float gap=trees(branch,1.)+.36*large.g+.21*mid.r;
      float edge=smoothstep(-3.75,1.7,e+.81*large.r+.54*mid.z);
      float shadeMask=clamp(.59*edge+.52*smoothstep(.14,.94,gap),0.,1.);
      bedColor*=mix(vec3(1.),vec3(.27,.39,.52),canopy*shadeMask);
    }
    float rivulet=0.;
    if(town+village+walk>.001){
      float kerb=smoothstep(-2.43,-.48,a+.86*large.g+.37*mid.r);
      float seep=smoothstep(.02,.25,large.r+.32*mid.z+.23*chip.r+.17*kerb);
      rivulet=village*kerb*seep*town;
      bedColor*=mix(vec3(1.),vec3(.52,.59,.69),rivulet);
      bedColor*=mix(vec3(1.),vec3(.92,.83,1.12),walk*(1.-beach)*town);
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
      bedColor*=mix(vec3(1.),vec3(.39,.49,.68),village*smoothstep(-1.37,2.74,a+.12*mid.z));
    }
    ${markers.length?wetSand:''}`,
    light:`
      if(village+walk>.001){
        float direct=length(reflectedLight.directDiffuse);
        float shadowMaskBR=(1.-smoothstep(.004,.063,direct))*(1.-beach);
        outgoingLight*=mix(vec3(1.),vec3(.51,.71,.97),shadowMaskBR*max(village,walk));
        outgoingLight+=rivulet*(.16+.33*large.r+curve)*vec3(.168,.209,.312)*(.87-.71*shadowMaskBR);
      }
      outgoingLight+=clay*mist*(.014+.061*curve)*light*(1.-pool)*vec3(.53,.72,.91);
      ${beachLight(markers)}
      if(pool>.001){
        vec2 ray=-skEye.xz/max(.27,skEye.y);
        float boughs=trees(vSkog.xz+ray*12.+.87*mid.rg,0.);
        float crowns=max(shade,smoothstep(.12,.94,boughs+.49*mid.w+.13*chip.x));
        float deep=smoothstep(-.02,.38,basinEdge);
        vec3 tint=mix(vec3(.91,.87,.91),vec3(.089,.21,.257),crowns);
        outgoingLight*=mix(vec3(1.),tint*(.51+.49*deep),pool*clay);
      }
    `};
}

export function brasilScene(c,root,random){
  const id=c.config.brasil;
  const u={skogCar:{value:new T.Vector2()},skogFocus:{value:new T.Vector3()},
    skogWet:{value:brasilWeather(id,0).water},skogRain:{value:0},skogTime:root.userData.clock,skogYard:{value:-100}};
  const markers=beachMarkers(c);
  if(markers.length)u.markerCentres={value:markers.map(p=>p.centre)};
  const reflectTrees=buildForestGround(c,root,u,surfacePaint(c,markers));
  const forest=plantMata(c,root,u,random);
  reflectTrees();
  brasilWaters(c,root,u,random);
  const crowd=bairro(c,root,random,markers);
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
    u.mataPower.value=data.sun*.01;
    forest(pose,w);
    crowd?.(pose,time);
    w.sun.color.copy(key).lerp(amber,.66*evening);
    w.sun.intensity=base.sun*data.sun*.01*(1-.29*rate);
    w.hemisphere.color.copy(sky).lerp(blue,.23+.38*rate).lerp(violet,.82*evening);
    w.hemisphere.intensity=base.ambient*data.ambient*.01*(.87+.13*rate);
    w.scene.background.copy(mist).lerp(haze,.21+.48*rate).lerp(dusk,.93*evening);
    w.scene.fog?.color.copy(w.scene.background);
    w.hazeScale=data.haze*.01*(.96+.48*rate-.49*evening);
    look.prlHorizon.value.copy(w.scene.background);
    w.alpineDusk=.54*rate+.38*evening;
    look.prlNight.value=w.alpineDusk;
  }};
}
