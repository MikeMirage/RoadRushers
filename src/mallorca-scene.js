import * as T from 'three';
import {buildForestGround} from './sweden-ground.js';
import {rainfall} from './swedish-forest.js';
import {mallorcaWeather,mallorcaWind,mallorcaSection,mallorcaSites,lightningPulse} from './mallorca-stage.js';
import {islandBed,islandSilhouettes} from './mallorca-paving.js';
import {jonquet} from './mallorca-jonquet.js';
import {gulls,islandSpectators,shafts} from './mallorca-bays.js';
import {mediterranean} from './mallorca-coast.js';
import {autumnLeaves,updateAutumn} from './mallorca-wind.js';
import {palmaArt} from './palma-art.js';
import {tramuntanaArt} from './tramuntana-art.js';
import {formentorArt} from './formentor-art.js';

const venues={palma:palmaArt,tramuntana:tramuntanaArt,formentor:formentorArt};
export function mallorcaScene(c,root,random){
  const id=c.config.mallorca;
  const sites=mallorcaSites(c);
  const u={riera:{value:(sites.riera??-1000)+78},skogCar:{value:new T.Vector2()},skogFocus:{value:new T.Vector3()},
    skogWet:{value:0},skogRain:{value:0},skogTime:root.userData.clock,nightMix:{value:0},
    skogYard:{value:-1000},isWind:{value:new T.Vector2()},horizon:{value:new T.Color()},
    sunset:{value:0},cloud:{value:0},bolt:{value:0},sunDir:{value:new T.Vector3()}};
  const finishGround=buildForestGround(c,root,u,islandBed(id));
  const props=venues[id](c,root,u,random);
  if(id==='palma')jonquet(root);
  finishGround();
  const lamp=root.getObjectByName('formentor-haz-giratorio');
  if(lamp){
    const p=lamp.position;
    u.capeLamp={value:new T.Vector4(p.x,p.y,p.z,1)};
    u.capeEntry={value:sites.meta-11};
  }
  if(id==='tramuntana')u.tramEntry={value:sites.soller+104};
  const coast=mediterranean(c,root,u),birds=gulls(c,root,u);
  const beams=shafts(c,root,u);
  let spectators;
  const rain=id==='tramuntana'?null:rainfall(u,random);
  if(rain)root.add(rain);
  const leaves=id==='tramuntana'?autumnLeaves(u,random):null;
  if(leaves)root.add(leaves);
  const wind={},weather={};
  const seaMist=new T.Color(0x4e7693);
  const night=new T.Color(0x263153),cloud=new T.Color(0x6983a1),sundown=new T.Color(0xff825a);
  const tide=new T.Color(0x62577c),shade=new T.Color(0x697b92),midnight=new T.Color(0x354377);
  const moon=new T.Color(0x8faafc),dusk=new T.Color(0xa7b8fa),flash=new T.Color(0xc9dfff);
  root.userData.forest={u,finishVenue(){
    islandSilhouettes(root,u);
    spectators=islandSpectators(c,root);
  },update(pose,w,base,settings,look){
    const time=pose.forestTime??0,m=pose.progress*c.length;
    const zone=mallorcaSection(c,m);
    mallorcaWeather(id,time,pose.progress,weather);
    mallorcaWind(c,m,time,wind);
    const {data,key,sky,mist,bounce}=settings;
    const reduce=w.cameraRig.reducedMotionQuery?.matches;
    const fx=!reduce&&w.effectsEnabled;
    u.skogTime.value=reduce?0:time;
    u.skogRain.value=weather.rain*(1-zone.tunnel);u.skogWet.value=weather.water;
    u.nightMix.value=weather.night;u.sunset.value=weather.sunset;u.cloud.value=weather.cloud;
    u.skogCar.value.set(pose.x,pose.z);u.skogFocus.value.set(pose.x,pose.y,pose.z);
    u.isWind.value.set(wind.x,wind.z);
    if(rain)rain.visible=fx&&u.skogRain.value>.001;
    if(leaves)updateAutumn(u,leaves,pose,time,wind,fx,zone);
    if(w.driftEffects){
      w.driftEffects.windX=.42*wind.x;w.driftEffects.windZ=.42*wind.z;
    }
    root.userData.rallyAt.waterFrame?.(time,fx,pose.heading);
    props?.(pose,time,fx,weather);
    if(lamp)u.capeLamp.value.w=lamp.material.uniforms.strength.value;
    const n=weather.night,t=weather.sunset,a=weather.cloud;
    const event=lightningPulse(time);
    const storm=fx&&id==='formentor'?event*(1-zone.tunnel)*n:0;
    u.field.value=look.prlField.value;u.skyCover.value=data.clouds*.01;
    u.windTravel.value=u.skogTime.value*.00006*data.cloudSpeed;
    u.bolt.value=storm;
    u.bearing.value=-.145+.044*Math.cos(Math.floor(time/7.3)*4.41);
    w.sun.color.copy(key).lerp(sundown,.72*t).lerp(cloud,.68*a).lerp(moon,n).lerp(flash,.71*storm);
    w.sun.intensity=base.sun*data.sun*.01*((1-.78*a)*(1-.42*n)+.31*storm);
    w.hemisphere.color.copy(sky).lerp(dusk,t*.8).lerp(moon,n).lerp(flash,.71*storm);
    w.hemisphere.groundColor.copy(bounce).lerp(tide,.64*t).lerp(shade,.68*a).lerp(midnight,n);
    w.hemisphere.intensity=base.ambient*data.ambient*.01*(1-.18*a-.25*n+.146*storm);
    w.scene.background.copy(mist).lerp(sundown,.84*t).lerp(cloud,.86*a).lerp(night,n).lerp(flash,.093*storm);
    u.horizon.value.copy(w.scene.background);
    // Anchor every frame to the user look, including during a seek/rewind.
    // Keep the shadow frustum above the terrain as the last rays disappear.
    const light=w.sunOffset;
    u.sunDir.value.copy(light).normalize();
    if(id==='formentor'){
      const angle=data.azimuth*Math.PI/180;
      const sunHeight=data.elevation*Math.PI/180*(1-.926*t)-.164*n;
      // The sun faces the seafront in the port, and clears the mountains
      // as we climb. Rotate gradually once the harbour is behind the camera.
      const coastArc=1-T.MathUtils.smoothstep(m,191,2350);
      const theta=Math.atan2(base.offset.x,base.offset.z)+angle-1.44*coastArc;
      u.sunDir.value.set(Math.sin(theta)*Math.cos(sunHeight),Math.sin(sunHeight),Math.cos(theta)*Math.cos(sunHeight));
      const elevation=Math.max(.147,sunHeight)+n*.385;
      light.copy(u.sunDir.value);light.y=0;
      light.setLength(Math.cos(elevation));light.y=Math.sin(elevation);
      light.multiplyScalar(base.offset.length());
      if(!w.renderer.shadowMap.enabled)w.sun.position.copy(w.sun.target.position).add(light);
    }
    w.scene.fog?.color.copy(w.scene.background);
    if(id==='tramuntana')w.scene.fog?.color.lerp(seaMist,.79);
    w.hazeScale=data.haze*.01*((id==='tramuntana'?.48:.56)+.31*a+.11*n);
    look.prlHorizon.value.copy(w.scene.background);
    w.alpineDusk=Math.max(n,a*.57,zone.tunnel);
    look.prlNight.value=w.alpineDusk;
    look.prlBeam?.value.set(pose.x,pose.z,Math.sin(pose.heading),Math.cos(pose.heading));
    birds(pose,fx);spectators?.(pose,u.skogTime.value);
    beams?.(m,fx);coast(pose);
  }};
}
