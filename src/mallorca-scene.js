import * as T from 'three';
import {buildForestGround} from './sweden-ground.js';
import {rainfall} from './swedish-forest.js';
import {mallorcaWeather,mallorcaWind,mallorcaSection,mallorcaSites,lightningPulse} from './mallorca-stage.js';
import {islandBed} from './mallorca-paving.js';
import {gulls,islandSpectators} from './mallorca-bays.js';
import {mediterranean} from './mallorca-coast.js';
import {autumnLeaves,updateAutumn} from './mallorca-wind.js';
import {palmaArt} from './palma-art.js';
import {tramuntanaArt} from './tramuntana-art.js';
import {formentorArt} from './formentor-art.js';

const venues={palma:palmaArt,tramuntana:tramuntanaArt,formentor:formentorArt};
export function mallorcaScene(c,root,random){
  const id=c.config.mallorca;
  const u={riera:{value:(mallorcaSites(c).riera??-1000)+78},skogCar:{value:new T.Vector2()},skogFocus:{value:new T.Vector3()},
    skogWet:{value:0},skogRain:{value:0},skogTime:root.userData.clock,nightMix:{value:0},
    skogYard:{value:-1000},isWind:{value:new T.Vector2()},horizon:{value:new T.Color()},
    sunset:{value:0},cloud:{value:0},bolt:{value:0},sunDir:{value:new T.Vector3()}};
  const finishGround=buildForestGround(c,root,u,islandBed(id));
  const props=venues[id](c,root,u,random);
  finishGround();
  const coast=mediterranean(c,root,u),birds=gulls(c,root,u);
  let spectators;
  const rain=id==='tramuntana'?null:rainfall(u,random);
  if(rain)root.add(rain);
  const leaves=id==='tramuntana'?autumnLeaves(u,random):null;
  if(leaves)root.add(leaves);
  const wind={},weather={};
  const seaMist=new T.Color(0x4e7693);
  const night=new T.Color(0x263153),cloud=new T.Color(0x778eaa),sundown=new T.Color(0xff825a);
  const moon=new T.Color(0x8faafc),dusk=new T.Color(0xc4a7e1),flash=new T.Color(0xc9dfff);
  root.userData.forest={u,finishVenue(){spectators=islandSpectators(c,root);},update(pose,w,base,settings,look){
    const time=pose.forestTime??0,m=pose.progress*c.length;
    const zone=mallorcaSection(c,m);
    mallorcaWeather(id,time,pose.progress,weather);
    mallorcaWind(c,m,time,wind);
    const {data,key,sky,mist}=settings;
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
    const n=weather.night,t=weather.sunset,a=weather.cloud;
    const event=lightningPulse(time);
    const storm=fx&&id==='formentor'?event*(1-zone.tunnel)*n:0;
    u.field.value=look.prlField.value;u.skyCover.value=data.clouds*.01;
    u.windTravel.value=u.skogTime.value*.00006*data.cloudSpeed;
    u.bolt.value=storm;
    u.bearing.value=.149+.029*Math.cos(Math.floor(time/7.3)*4.41);
    w.sun.color.copy(key).lerp(sundown,.75*t).lerp(cloud,.68*a).lerp(moon,n).lerp(flash,.71*storm);
    w.sun.intensity=base.sun*data.sun*.01*((1-.79*a)*(1-.52*n)+.49*storm);
    w.hemisphere.color.copy(sky).lerp(dusk,t*.8).lerp(moon,n).lerp(flash,.71*storm);
    w.hemisphere.intensity=base.ambient*data.ambient*.01*(1-.21*a-.32*n+.34*storm);
    w.scene.background.copy(mist).lerp(sundown,.84*t).lerp(cloud,.86*a).lerp(night,n).lerp(flash,.29*storm);
    u.horizon.value.copy(w.scene.background);
    u.sunDir.value.copy(w.sunOffset).normalize();
    if(id==='formentor'){
      u.sunDir.value.y=(.351-.32*t-.17*n)*data.elevation/21;
      u.sunDir.value.normalize();
    }
    w.scene.fog?.color.copy(w.scene.background);
    if(id==='tramuntana')w.scene.fog?.color.lerp(seaMist,.79);
    w.hazeScale=data.haze*.01*((id==='tramuntana'?.48:.56)+.31*a+.11*n);
    look.prlHorizon.value.copy(w.scene.background);
    w.alpineDusk=Math.max(n,a*.57,zone.tunnel);
    look.prlNight.value=w.alpineDusk;
    look.prlBeam?.value.set(pose.x,pose.z,Math.sin(pose.heading),Math.cos(pose.heading));
    birds(pose,fx);spectators?.(pose,u.skogTime.value);
    coast(pose);
  }};
}
