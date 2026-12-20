import {forestLandmarks} from './sweden-landmarks.js';
import * as T from 'three';
import {forestWeather,forestSites,forestSection,forestGround} from './sweden-stage.js';
import {buildForestGround} from './sweden-ground.js';
import {forestGrove} from './sweden-grove.js';

// Soft bands of sunlight in the moist air between canopies. Each bundle
// is fixed to a clearing and faces the lens around the actual sun axis.
function clearings(c,u){
  const plane=new T.PlaneGeometry(1,1);
  const light=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      uniform vec3 skogFocus,skogSun;
      uniform float skogRain;
      varying vec2 band;
      varying float strength;
      void main(){
        vec3 base=instanceMatrix[3].xyz;
        vec3 sight=normalize(cameraPosition-base);
        vec3 across=cross(sight,skogSun);
        float d=length(across);
        vec3 p=base+skogSun*uv.y*26.+across/max(d,.01)*(uv.x-.5)*(10.-uv.y*4.);
        strength=(1.-smoothstep(.0,.89,skogRain))*smoothstep(.17,.45,d)*(1.-smoothstep(35.,64.,length(skogFocus-base)));
        band=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 band;
      varying float strength;
      void main(){
        float x=band.x;
        float fan=exp(-18.*(x-.53)*(x-.53))+.62*exp(-570.*(x-.19)*(x-.19));
        fan*=.77+.23*sin(43.*x)+.12*cos(92.*x);
        float fade=smoothstep(.0,.45,band.y)*(1.-smoothstep(.62,1.,band.y));
        gl_FragColor=vec4(1.,.78,.38,.104*strength*fan*fade);
      }`
  });
  const bases=[[87,2],[128,-4],[211,4],[305,-4],[325,2],[396,5],[461,0],
    [643,-4],[700,-1],[799,4],[935,-5],[1168,4],[1212,1],[1370,-5],[1453,3],[1664,-1],[1741,5]];
  const shafts=new T.InstancedMesh(plane,light,bases.length);
  const matrix=new T.Matrix4();
  bases.forEach(([m,x],i)=>{
    const p=c.at(m/c.length,x);
    shafts.setMatrixAt(i,matrix.makeTranslation(p.x,p.y,p.z));
  });
  shafts.name='skog-sunbeams';
  shafts.frustumCulled=false;
  return shafts;
}

export function rainfall(u,rand){
  const lines=new T.BufferGeometry(),xyz=[];
  for(let i=0;i<1650;i++){
    const x=rand()*42,y=rand()*25,z=rand()*42;
    xyz.push(x,y,z,x,y,z);
  }
  lines.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:u,
    vertexShader:`
      ${u.isWind?'uniform vec2 isWind;':''}
      uniform float skogTime;
      uniform vec3 skogFocus;
      varying float alpha;
      void main(){
        float tip=mod(float(gl_VertexID),2.);
        vec3 fall=${u.isWind?'vec3(isWind.x*.77,-18.,isWind.y*.77)':'vec3(2.2,-18.,.66)'};
        // Crosswind bends each drop over its own short flight. A gust
        // late in a race must not move the field by the entire race time.
        vec3 p=position+${u.isWind?'vec3(0.,-18.,0.)':'fall'}*skogTime;
        vec3 field=vec3(42.,25.,42.);
        vec3 d=mod(p-skogFocus+field*.5,field)-field*.5;
        ${u.isWind?'d.xz=mod(d.xz+fall.xz*(12.5-d.y)/18.+21.,42.)-21.;':''}
        d.y+=9.;
        alpha=(.25+tip*.75)*smoothstep(-2.,.5,d.y)*(1.-smoothstep(12.,21.,length(d.xz)));
        gl_Position=projectionMatrix*viewMatrix*vec4(skogFocus+d+fall*tip*.028,1.);
      }`,
    fragmentShader:`
      uniform float skogRain;
      varying float alpha;
      void main(){gl_FragColor=vec4(.84,.9,1.,alpha*skogRain*.21);}
    `
  });
  const rain=new T.LineSegments(lines,material);
  rain.frustumCulled=false;rain.visible=false;rain.name='skog-rain';
  return rain;
}

export function swedishForestScene(c,root,random){
  const u={skogCar:{value:new T.Vector2()},skogFocus:{value:new T.Vector3()},
    skogWet:{value:0},skogRain:{value:0},skogTime:root.userData.clock};
  const mill=forestSites(c).mill;
  u.skogYard={value:(mill.from+mill.to)*.5};
  const reflectTrees=buildForestGround(c,root,u);
  const forest=forestGrove(c,root,u,random),sites=forestSites(c);
  reflectTrees();
  forestLandmarks(c,root,u,random);
  const rain=rainfall(u,random);root.add(rain);
  u.skogSun={value:new T.Vector3()};
  const sunbeams=c.config.singleLap?clearings(c,u):null;
  if(sunbeams)root.add(sunbeams);
  const fog=new T.Color(0x7a88af),blue=new T.Color(0xa5c2f2),sky=new T.Color(0x8f99c5);
  const yard=c.config.sweden==='mill';
  root.userData.forest={u,update(pose,w,base,settings,look){
    const time=pose.forestTime??0;
    const {water,rain:rate}=forestWeather(time);
    const metres=c.length*pose.progress;
    const section=forestSection(c,metres);
    const center=c.at(pose.progress);
    const offset=(pose.x-center.x)*center.normal.x+(pose.z-center.z)*center.normal.z;
    const shelter=forestGround(section,offset).sheltered;
    // The grid sits behind the timing line, near the end of the lap.
    const approach=T.MathUtils.smoothstep(metres,sites.mill.from-270,sites.mill.from);
    const dusk=yard?.93:Math.max(T.MathUtils.smoothstep(time,60,90)*approach,T.MathUtils.smoothstep(time,113,145));
    const cloud=Math.max(rate*.65,dusk);
    const {data,key,mist,sky:fill}=settings;
    const reduce=w.cameraRig.reducedMotionQuery?.matches;
    u.skogTime.value=reduce?0:time;
    root.userData.rallyAt.waterFrame(time,!reduce&&w.effectsEnabled,pose.heading);
    u.skogWet.value=water;u.skogRain.value=rate;
    u.skogCar.value.set(pose.x,pose.z);
    u.skogFocus.value.set(pose.x,pose.y,pose.z);
    rain.visible=!reduce&&!shelter&&w.effectsEnabled&&u.skogRain.value>0;
    if(sunbeams){
      sunbeams.visible=!!w.sunOffset&&w.effectsEnabled&&data.sun>0&&cloud<.58;
      if(sunbeams.visible)u.skogSun.value.copy(w.sunOffset).normalize();
    }
    forest(pose);
    w.sun.color.copy(key).lerp(blue,cloud);
    w.sun.intensity=base.sun*data.sun*.01*(1-.55*cloud-.24*dusk);
    w.hemisphere.color.copy(fill).lerp(sky,cloud);
    w.hemisphere.intensity=base.ambient*data.ambient*.01*(1-.36*dusk);
    w.scene.background.copy(mist).lerp(fog,cloud);
    w.scene.fog?.color.copy(w.scene.background);
    w.hazeScale=data.haze*.01*(1+.33*cloud);
    look.prlHorizon.value.copy(w.scene.background);
    w.alpineDusk=.39*rate+.53*dusk;
    look.prlNight.value=w.alpineDusk;
  }};
}
