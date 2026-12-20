import * as T from 'three';
import {stageType} from './rally-stage.js';
import {snowPatches} from './snowpack.js';
import {snowLight,snowUniforms,snowfall,BASE_FLAKES} from './fjord-weather.js';
import {winterSites} from './winter-pass.js';

// Multipliers are relative to the authored light rig. Keep weather, routes
// and saves independent even when several tracks use the same terrain.
export const controls={
  sun:['Sol',0,200,100],exposure:['Exposición',50,170,100],ambient:['Luz ambiente',0,220,100],
  azimuth:['Giro del sol',-180,180,0,'°'],elevation:['Altura del sol',14,86,null,'°'],
  shadows:['Intensidad',0,100,null],softness:['Suavidad',0,300,100],
  haze:['Bruma',0,350,100],clouds:['Nubes',0,100,0],cloudSpeed:['Velocidad',0,200,50],
  wind:['Arena en suspensión',0,100,0],windSpeed:['Velocidad de ráfaga',0,150,55],direction:['Dirección del viento',-180,180,0,'°'],
  flurry:['Nevada',0,100,52],spindrift:['Nieve a ras de suelo',0,100,65],
  vignette:['Viñeta',0,90,0],focus:['Desenfoque lejano',0,300,100],
  motionBlur:['Desenfoque de velocidad',0,180,100]
};
export const colors={key:'Color del sol',sky:'Luz ambiente',bounce:'Rebote del suelo',shadow:'Color de sombra',mist:'Color de bruma',sand:'Color de la arena'};
const rad=Math.PI/180;
const dusk=new T.Color(0xff995e),moon=new T.Color(0x81b2ff),evening=new T.Color(0xc8aff6);
const twilight=new T.Color(0xffb29a),nightAir=new T.Color(0x192950),nightSky=new T.Color(0x779eef),nightBounce=new T.Color(0x504871);
const colorHex=c=>'#'+c.getHexString();
export function readLook(input,original){
  const result={...original};
  for(const [key,[,min,max]] of Object.entries(controls)){
    const value=input?.[key];
    if(Number.isFinite(value))result[key]=Math.max(min,Math.min(max,Math.round(value)));
  }
  for(const key of Object.keys(colors)){
    const value=input?.[key];
    if(typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value))result[key]=value;
  }
  return result;
}

export function lookKey(config,weather){
  return 'prl.environment.v1.'+(config.raceBaseId||config.id)+'.'+weather;
}

// Tileable value noise. Generated once on demand, never loaded from the network.
function cloudField(){
  const size=128,field=new Float32Array(size*size);
  let seed=831;
  const smooth=t=>t*t*(3-2*t);
  const lerp=(a,b,t)=>a+(b-a)*t;
  for(let n=4,gain=.55;n<=64;n*=2,gain*=.48){
    const grid=Float32Array.from({length:n*n},()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    });
    const sample=(i,j)=>grid[(j%n)*n+i%n];
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x*n/size,v=y*n/size,i=Math.floor(u),j=Math.floor(v),a=smooth(u-i);
      field[y*size+x]+=gain*lerp(lerp(sample(i,j),sample(i+1,j),a),lerp(sample(i,j+1),sample(i+1,j+1),a),smooth(v-j));
    }
  }
  const tex=new T.DataTexture(Uint8Array.from(field,f=>Math.min(255,f*245)),size,size,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
const atmosphere=`
  uniform sampler2D prlField;
  uniform vec4 prlWeather;
  uniform vec2 prlWind;
  uniform vec3 prlSand,prlShade;
  uniform float prlClock;
  float prlCloud(vec2 xz){
    vec2 uv=(xz-prlWind*(prlClock*prlWeather.y))*.009;
    float n=.78*texture2D(prlField,uv).r+.22*texture2D(prlField,uv*2.8+vec2(.38,.54)).r;
    return smoothstep(.63-.39*prlWeather.x,.84-.34*prlWeather.x,n)*smoothstep(0.,.25,prlWeather.x);
  }
`;

// Work after the venue shader and local vehicle shadow. The moving fields
// follow the ground in metres, including banks, slopes and the whole pass.
function receiveWeather(material,uniforms,sandy,snowy){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-prl-air-'+Number(sandy)+Number(snowy);
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec2 prlGround;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      prlGround=(modelMatrix*vec4(transformed,1.)).xz;
    `);
    shader.fragmentShader=atmosphere+(snowy?snowUniforms:'')+'varying vec2 prlGround;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float prlCover=1.-smoothstep(.08,.81,length(reflectedLight.directDiffuse)/max(.001,length(diffuseColor.rgb)));
      outgoingLight*=mix(vec3(1.),prlShade,prlCover);
      float prlCloudShade=prlWeather.x>0.?prlCloud(prlGround):0.;
      outgoingLight*=mix(vec3(1.),vec3(.51,.59,.74),prlCloudShade*(1.-.55*prlCover));
      ${sandy?`
        if(prlWeather.z>0.){
          vec2 q=vec2(dot(prlGround,prlWind),dot(prlGround,vec2(-prlWind.y,prlWind.x)));
          q.x-=prlClock*prlWeather.w;
          float sweep=texture2D(prlField,q*vec2(.033,.072)).r;
          q.y+=1.7*sweep;
          float streak=texture2D(prlField,q*vec2(.067,.58)).r;
          float dust=smoothstep(.31,.76,sweep)*(.32+smoothstep(.26,.87,streak));
          vec3 sandLight=prlSand*(1.23-.45*prlCover-.26*prlCloudShade);
          outgoingLight=mix(outgoingLight,sandLight,dust*prlWeather.z*.68);
        }
      `:''}
      ${snowy?material.userData.thaw?`if(vThaw.y>.15||vTrail.z>0.||vThaw.z>0.)${snowLight}`:snowLight:''}
      #include <opaque_fragment>
    `);
  };
  material.needsUpdate=true;
}

// Only visible in cameras that actually see the horizon. From overhead
// the same field is read as a moving cloud shadow on the stage.
function skyLayer(uniforms){
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,vertexShader:`
      varying vec3 prlRay;
      void main(){
        vec2 xy=position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        prlRay=vec3(xy,-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,fragmentShader:atmosphere+`
      uniform vec3 prlHorizon;
      uniform float prlNight;
      varying vec3 prlRay;
      void main(){
        vec3 ray=normalize(prlRay);
        float layer=prlCloud(cameraPosition.xz+ray.xz*42./max(.04,ray.y));
        float night=max(prlNight,1.-smoothstep(.045,.32,max(prlHorizon.r,prlHorizon.g)));
        vec3 zenith=mix(vec3(.086,.395,.885),vec3(.004,.008,.033),night);
        vec3 blue=mix(prlHorizon,zenith,smoothstep(.0,.48,ray.y));
        // Wispy high haze at optical infinity, independent of the low cloud
        // field. A pan or a fast downhill run should never drag it with the car.
        vec2 high=ray.xz*2.2+vec2(.0008*prlClock,ray.y*2.6);
        float veil=texture2D(prlField,high).r*.7+texture2D(prlField,high*2.3).r*.3;
        blue=mix(blue,prlHorizon,smoothstep(.46,.71,veil)*.58*smoothstep(.05,.29,ray.y));
        vec3 cloud=mix(prlHorizon,mix(vec3(1.44,1.42,1.38),vec3(.1,.14,.21),night),layer);
        gl_FragColor=vec4(mix(blue,cloud,layer*smoothstep(0.,.14,ray.y)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.name='moving-clouds';sky.frustumCulled=false;sky.renderOrder=900;
  return sky;
}

export class EnvironmentLook{
  constructor(world,storage){
    this.world=world;this.storage=storage;
    this.bound=new WeakSet();
    this.uniforms={
      prlClock:{value:0},prlField:{value:null},prlWeather:{value:new T.Vector4()},
      prlWind:{value:new T.Vector2()},prlHorizon:{value:new T.Color()},
      prlSand:{value:new T.Color()},prlShade:{value:new T.Color()},
      prlBeam:{value:new T.Vector4()},prlNight:{value:0},prlBlow:{value:0},prlDrift:{value:0}
    };
  }
  setGlobalBlur(value){
    this.globalBlur=value;
    this.world.renderPipeline.motionStrength=(value??this.saved?.motionBlur??100)/100;
  }
  begin(){
    const w=this.world,{sun,hemisphere,scene}=w;
    const stage=stageType(w.circuit.config);
    this.forest=stage==='forest'&&w.environment.getObjectByName('time-attack-venue')?.userData.forest;
    this.sandy=stage==='sand';this.snowy=stage==='snow';
    this.pass=w.circuit.config.nord?winterSites(w.circuit):null;
    w.alpineDusk=0;
    this.uniforms.prlNight.value=0;
    this.flakes=null;
    if(this.snowy){
      this.uniforms.icePatches={value:snowPatches(w.circuit)};
      this.flakes=w.environment.getObjectByName('PRL snowfall');
      if(!this.flakes){
        this.flakes=snowfall(this.uniforms,w.car.position);
        w.environment.add(this.flakes);
      }
    }
    this.key=lookKey(w.circuit.config,w.weatherId);
    this.base={sun:sun.intensity,ambient:hemisphere.intensity,exposure:w.renderer.toneMappingExposure,
      offset:w.sunOffset.clone(),fog:scene.fog,penumbra:w.penumbra,radius:sun.shadow.radius,
      aperture:w.renderPipeline.aperture||0};
    const defaults=Object.fromEntries(Object.entries(controls).map(([id,spec])=>[id,spec[3]]));
    this.original={...defaults,elevation:Math.round(Math.asin(w.sunOffset.y/w.sunOffset.length())/rad),
      shadows:Math.round(100*sun.shadow.intensity),key:colorHex(sun.color),sky:colorHex(hemisphere.color),
      bounce:colorHex(hemisphere.groundColor),shadow:'#ffffff',mist:colorHex(scene.background),sand:'#ffda98'};
    let stored;
    try{stored=JSON.parse(this.storage?.getItem(this.key)||'null');}catch{}
    this.saved=readLook(stored,this.original);
    this.uniforms.prlClock.value=0;
    this.uniforms.prlBlow.value=this.uniforms.prlDrift.value=0;
    this.apply(this.saved);
  }
  save(values){
    this.saved=readLook(values,this.original);
    this.apply(this.saved);
    try{
      if(!this.storage)return false;
      if(Object.keys(this.saved).every(key=>this.saved[key]===this.original[key]))this.storage.removeItem(this.key);
      else this.storage.setItem(this.key,JSON.stringify(this.saved));
      return true;
    }catch{return false;}
  }
  apply(data){
    const w=this.world,{sun,hemisphere,scene,renderer}=w,b=this.base,u=this.uniforms;
    if(this.pass||this.forest)this.passLight={data,key:new T.Color(data.key),sky:new T.Color(data.sky),
      bounce:new T.Color(data.bounce),mist:new T.Color(data.mist)};
    sun.color.set(data.key);sun.intensity=b.sun*data.sun/100;
    sun.shadow.intensity=data.shadows/100;
    w.penumbra=b.penumbra*data.softness/100;sun.shadow.radius=b.radius*data.softness/100;
    const dir=w.sunOffset.copy(b.offset);
    if(data.elevation!==this.original.elevation){
      const h=dir.length(),theta=Math.atan2(dir.z,dir.x),e=data.elevation*rad;
      dir.set(h*Math.cos(e)*Math.cos(theta),h*Math.sin(e),h*Math.cos(e)*Math.sin(theta));
    }
    dir.applyAxisAngle(T.Object3D.DEFAULT_UP,data.azimuth*rad);
    sun.position.copy(sun.target.position).add(dir);w.shadowReady=false;
    hemisphere.intensity=b.ambient*data.ambient/100;
    hemisphere.color.set(data.sky);hemisphere.groundColor.set(data.bounce);
    renderer.toneMappingExposure=b.exposure*data.exposure/100;
    scene.background.set(data.mist);
    if(!b.fog)scene.fog=data.haze===100?null:(scene.fog||new T.Fog(data.mist,60,180));
    scene.fog?.color.set(data.mist);
    w.hazeScale=data.haze/100;
    w.renderPipeline.setLens(b.aperture*data.focus/100);
    w.renderPipeline.motionStrength=(this.globalBlur??data.motionBlur)/100;
    renderer.domElement.parentElement?.style.setProperty('--stage-vignette',data.vignette/100);
    const a=data.direction*rad,wind=this.snowy?data.spindrift/100:this.sandy?data.wind/100:0;
    u.prlWind.value.set(Math.cos(a),Math.sin(a));
    u.prlHorizon.value.copy(scene.background);
    u.prlShade.value.set(data.shadow);u.prlSand.value.set(data.sand);
    u.prlWeather.value.set(data.clouds/100,data.cloudSpeed*.05,wind,data.windSpeed*.105);
    if(this.flakes){
      const g=this.flakes.geometry;
      g.setDrawRange(0,Math.round(BASE_FLAKES*data.flurry/100));
      this.flakes.visible=!!data.flurry&&!w.cameraRig.reducedMotionQuery?.matches;
    }
    if(w.driftEffects){
      w.driftEffects.windX=.39+u.prlWind.value.x*wind*data.windSpeed*.065;
      w.driftEffects.windZ=-.18+u.prlWind.value.y*wind*data.windSpeed*.065;
    }
    if(!this.sky){this.sky=skyLayer(u);scene.add(this.sky);}
    this.sky.visible=!!data.clouds||w.cameraRig.mode==='chase-rally';
    u.prlField.value??=cloudField();
    if(!this.snowy&&!wind&&!data.clouds&&data.shadow==='#ffffff')return;
    const terrain=w.environment.getObjectByName('rally-terrain')?.material;
    const materials=[terrain,...(w.roadMesh.visible?w.roadMaterials:[])];
    for(const m of materials){
      if(!m||this.bound.has(m))continue;
      receiveWeather(m,u,this.sandy&&m===terrain,this.snowy&&m===terrain);
      this.bound.add(m);
    }
  }
  // Drive this transition from the recorded route position, so a rewind,
  // practice start or pause lands in exactly the same light as a full run.
  updatePass(pose){
    const w=this.world,{sun,hemisphere,scene}=w,b=this.base,u=this.uniforms,s=this.pass;
    const {data,key,sky,bounce,mist}=this.passLight;
    const metres=(pose.progress??0)*w.circuit.length;
    const phase=T.MathUtils.smoothstep;
    if(w.circuit.config.spring){
      const tunnel=phase(metres,s.tunel-6,s.tunel+9)*(1-phase(metres,s.rampa-10,s.rampa+5));
      const forest=phase(metres,s.bosque,s.bosque+30)*(1-phase(metres,s.cumbre,s.cumbre+21));
      sun.intensity=b.sun*data.sun*.01*(1-.96*tunnel);
      hemisphere.color.copy(sky).lerp(evening,.75*tunnel);
      hemisphere.intensity=b.ambient*data.ambient*.01*(1-.65*tunnel);
      w.alpineDusk=tunnel;
      u.prlNight.value=tunnel;
      u.prlBeam.value.set(pose.x,pose.z,Math.sin(pose.heading),Math.cos(pose.heading));
      u.prlWeather.value.z=data.spindrift*.01*(.12+.43*forest+.5*phase(metres,s.esqui,s.esqui+26))*(1-tunnel);
      this.flakes.geometry.setDrawRange(0,Math.round(BASE_FLAKES*data.flurry*.0012*forest));
      return;
    }
    const sunset=phase(metres,s.cima-66,s.valle+135);
    const night=phase(metres,s.valle+140,s.piedra-20);
    const squall=phase(metres,s.subida,s.cima)*(1-phase(metres,s.bajada,s.valle));
    const weather=.78*squall+1.27*night;
    sun.color.copy(key).lerp(dusk,.89*sunset).lerp(moon,.93*night);
    sun.intensity=b.sun*data.sun*.01*(1-.22*sunset-.54*night-.13*squall);
    hemisphere.intensity=b.ambient*data.ambient*.01*(1-.14*sunset-.45*night);
    hemisphere.color.copy(sky).lerp(evening,.52*sunset).lerp(nightSky,.91*night);
    hemisphere.groundColor.copy(bounce).lerp(nightBounce,night);
    scene.background.copy(mist).lerp(twilight,.82*sunset).lerp(nightAir,night);
    scene.fog?.color.copy(scene.background);
    u.prlHorizon.value.copy(scene.background);
    w.hazeScale=data.haze*.01*(1+.32*squall+.38*night);
    w.alpineDusk=night;
    u.prlNight.value=night;
    u.prlBeam.value.set(pose.x,pose.z,Math.sin(pose.heading),Math.cos(pose.heading));
    u.prlWeather.value.z=Math.min(1,data.spindrift*.01*(1+.67*weather));
    u.prlWeather.value.w=data.windSpeed*.105*(1+.58*weather);
    const g=this.flakes.geometry;
    g.setDrawRange(0,Math.min(g.attributes.position.count,Math.round(BASE_FLAKES*data.flurry*.01*(1+weather))));
  }
  tick(dt,pose){
    if(this.pass&&pose)this.updatePass(pose);
    if(this.forest&&pose)this.forest.update(pose,this.world,this.base,this.passLight,this.uniforms);
    if(this.sky)this.sky.visible=this.uniforms.prlWeather.value.x>0||this.world.cameraRig.mode==='chase-rally';
    const reduce=this.world.cameraRig.reducedMotionQuery?.matches;
    if(!reduce){
      const u=this.uniforms,step=Math.min(.05,dt);
      u.prlClock.value+=step;
      // Integrate distance so a change in wind never jumps the entire storm.
      u.prlBlow.value+=step*u.prlWeather.value.w;
      u.prlDrift.value+=step*u.prlWeather.value.w*u.prlWeather.value.z;
    }
    if(this.flakes)this.flakes.visible=!reduce&&this.flakes.geometry.drawRange.count>0;
  }
}
