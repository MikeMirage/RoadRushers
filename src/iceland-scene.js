import * as T from 'three';
import {buildForestGround} from './sweden-ground.js';
import {rainfall} from './swedish-forest.js';
import {icelandWind,icelandSites,icelandSection,icelandWeather} from './iceland-stage.js';
import {islandBed,icelandWater} from './iceland-water.js';
import {volcanicPeak} from './iceland-volcano.js';
import {islandObjects} from './iceland-rocks.js';

// Fixed vent locations. Particles are reconstructed from the replay clock,
// so seeking backwards does not carry old steam into a new shot.
function vapour(c,root,u,random){
  const valley=c.config.iceland==='valle',sea=c.config.iceland==='arenas';
  const s=icelandSites(c),points=[];
  function add(m,x,n,size,kind){
    const p=c.at(m/c.length,x),g=root.userData.rallyAt(p.x,p.z);
    for(let i=0;i<n;i++){
      const a=random()*Math.PI*2,r=random()*size*.48;
      points.push([p.x+r*Math.sin(a),Math.max(g.height,-1)+.16,p.z+r*Math.cos(a),
        random(),size*(.63+random()*.61),kind,m]);
    }
  }
  if(valley){
    for(const [metres,sign] of [[s.pozas+61,-1],[s.pozas+132,1],[s.pozas+158,-1],[s.geyser+42,1],[s.vapor+64,1],[s.vapor+122,-1]]){
      let m=metres;
      const x=sign*10.81;
      while(m<metres+29){
        const p=c.at(m/c.length,x);
        if(root.userData.rallyAt.contactHeight(p.x,p.z)<-.81)break;
        m++;
      }
      add(m,x,106,.86,1);
      add(m,x,45,2.35,2);
      // Low, translucent wisps peel off the upwind bank over the tarmac.
      // Leave the road legible at the apex, even at maximum exposure.
      if(sign<0)add(m,x,23,3.92,4);
    }
    for(let m=38;m<c.length;m+=21.1){
      if(icelandSection(c,m).thermal>.37)add(m,random()>.5?12:-13,6,2.8,0);
    }
  }
  if(sea)for(let m=55;m<c.length;m+=3.2+random()*5.1){
    if(icelandSection(c,m).bay>.5)add(m,10.68+random()*2.2,6,.44+random()*.49,3);
  }
  if(!points.length)return null;
  const shape=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  shape.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(points.flatMap(p=>p.slice(0,3))),3));
  shape.setAttribute('puff',new T.InstancedBufferAttribute(new Float32Array(points.flatMap(p=>p.slice(3))),4));
  shape.instanceCount=points.length;
  const mat=new T.ShaderMaterial({
    uniforms:u,depthWrite:false,transparent:true,
    vertexShader:`
      attribute vec3 source;
      attribute vec4 puff;
      uniform float skogTime;
      uniform vec2 isWind;
      uniform vec3 skogFocus;
      varying float opacity;
      varying vec2 xy;
      void main(){
        vec3 center=source;
        float d=distance(skogFocus,source);
        if(d>112.){gl_Position=vec4(2.,2.,2.,1.);return;}
        float t=skogTime;
        float spray=1.-step(.5,abs(puff.z-3.));
        float mist=step(3.5,puff.z);
        float jet=1.-step(.5,abs(puff.z-1.));
        float burst=smoothstep(-.87,.66,sin(t*1.42+puff.w*.063));
        float age=fract(puff.x+t*(.32+jet*.55+spray*.61));
        // The narrow rising core breaks into windblown vapour near the top.
        float h=jet*age*(1.8-.8*age)*mix(6.24,15.2,burst);
        float rise=age*(2.9+2.63*puff.z*burst)*(1.-jet);
        rise=mix(rise,4.*age*(1.-age)*(.6+1.35*burst),spray);
        rise=mix(rise,1.71+age*1.48+.51*sin(31.*puff.x+t),mist);
        center.y+=h+rise;
        center.xz+=isWind*age*age*(.67-jet*.42-spray*.53+mist*.94);
        center.xz+=vec2(cos(puff.x*74.),sin(puff.x*74.))*age*(jet*.7+spray*.57);
        float radius=puff.y*(.53+age*1.63)*(1.-.31*spray-.43*jet);
        vec4 pos=viewMatrix*vec4(center,1.);
        pos.xy+=position.xy*radius*vec2(1.+mist*.63,1.+jet*1.77-mist*.41);
        xy=position.xy*2.;
        float fade=mix(1.-smoothstep(65.,110.,d),1.-smoothstep(15.,46.,d),spray);
        opacity=fade*sin(mix(age,.09+age*.91,jet)*3.14159)*(.127+jet*.46+spray*.056-mist*.081);
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      varying float opacity;
      varying vec2 xy;
      void main(){
        float edge=.061*sin(14.*xy.x+sin(xy.y*11.))*sin(xy.y*9.);
        float fall=clamp(1.-dot(xy,xy)+edge,0.,1.);
        gl_FragColor=vec4(.89,.964,1.,fall*fall*opacity);
      }`
  });
  const mesh=new T.Mesh(shape,mat);mesh.frustumCulled=false;mesh.renderOrder=3;
  mesh.name=valley?'iceland-geysers':'iceland-spindrift';root.add(mesh);
  return mesh;
}

export function icelandScene(c,root,random){
  const id=c.config.iceland,night=id==='aurora';
  const u={skogCar:{value:new T.Vector2()},skogFocus:{value:new T.Vector3()},
    skogWet:{value:icelandWeather(id,0).water},skogRain:{value:0},skogTime:root.userData.clock,swashTime:{value:0},
    skogYard:{value:-1000},calderaLight:{value:0},isWind:{value:new T.Vector2()},horizon:{value:new T.Color()}};
  const finishGround=buildForestGround(c,root,u,islandBed(id));
  const rocks=islandObjects(c,root,u,random);
  finishGround();
  icelandWater(c,root,u);
  const peak=id==='lava'?volcanicPeak(c,root,u,random):null;
  const ash=new T.Color(0x9fadc2),storm=new T.Color(0xbad6f2),blue=new T.Color(0x94adc7);
  const moon=new T.Color(0xffecd9),snow=new T.Color(0xdad8f5);
  const steam=vapour(c,root,u,random);
  const rain=id==='arenas'?rainfall(u,random):null;
  if(rain)root.add(rain);
  const wind={};
  root.userData.forest={u,update(pose,w,base,settings,look){
    const time=pose.forestTime??0;
    const {water,rain:rate}=icelandWeather(id,time);
    icelandWind(c,pose.progress*c.length,time,wind);
    const {data,key,sky,mist}=settings;
    const reduce=w.cameraRig.reducedMotionQuery?.matches;
    const fx=!reduce&&w.effectsEnabled;
    u.skogTime.value=reduce?0:time;
    // Readable even in reduced motion. The leading edge still affects grip.
    u.swashTime.value=time;
    u.skogRain.value=rate;u.skogWet.value=water;
    u.skogCar.value.set(pose.x,pose.z);
    u.skogFocus.value.set(pose.x,pose.y,pose.z);
    u.isWind.value.set(wind.x,wind.z);
    if(steam)steam.visible=fx;
    if(rain)rain.visible=fx;
    if(w.driftEffects){
      w.driftEffects.windX=.42*wind.x;w.driftEffects.windZ=.42*wind.z;
    }
    root.userData.rallyAt.waterFrame?.(time,fx,pose.heading);
    rocks(pose,time,reduce);
    const heat=peak?peak(pose,time,fx):0;
    const ice=night?icelandSection(c,pose.progress*c.length).seracs:0;
    u.calderaLight.value=heat;
    w.sun.color.copy(key).lerp(storm,heat).lerp(moon,.81*ice);
    w.sun.intensity=base.sun*data.sun*.01*(1-.32*rate-.59*heat+.87*ice);
    w.hemisphere.color.copy(sky).lerp(blue,heat).lerp(snow,.84*ice);
    w.hemisphere.intensity=base.ambient*data.ambient*.01*(1-.22*heat+.53*ice);
    w.scene.background.copy(mist).lerp(ash,heat).lerp(blue,.46*ice);
    u.horizon.value.copy(w.scene.background);
    w.scene.fog?.color.copy(w.scene.background);
    w.hazeScale=data.haze*.01*(night?.77:id==='valle'?.61:id==='lava'?.91-.36*heat:.514+.085*rate);
    look.prlHorizon.value.copy(w.scene.background);
    w.alpineDusk=night?1:rate*.59;
    look.prlNight.value=w.alpineDusk;
    look.prlBeam?.value.set(pose.x,pose.z,Math.sin(pose.heading),Math.cos(pose.heading));
  }};
}
