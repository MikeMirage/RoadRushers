import * as T from 'three';
import {SEA} from './rally-water.js';
import {mallorcaSection,mallorcaSites} from './mallorca-stage.js';

// Two small local maps. Red is shallow water, green is quay lighting.
// They follow the road and the posts of Sa Riera in world space. The far
// side of a switchback cannot flip a view-dependent reflection.
function shoreline(c,u){
  const bounds=new T.Box3().setFromPoints(c.samples).expandByScalar(99);
  const {min,max}=bounds,city=c.config.mallorca==='palma';
  const scale=city?1.5:Math.min(.64,1536/(max.z-min.z));
  const w=Math.ceil((max.x-min.x)*scale),h=Math.ceil((max.z-min.z)*scale);
  const data=new Uint8Array(w*h*2);
  function stamp(p,r,channel,value){
    const cx=(p.x-min.x)*scale,cy=(p.z-min.z)*scale;
    const radius=r*scale,r2=radius*radius;
    for(let y=Math.max(0,Math.floor(cy-radius));y<=Math.min(h-1,cy+radius);y++){
      const v=(y-cy)*(y-cy);
      for(let x=Math.max(0,Math.floor(cx-radius));x<=Math.min(w-1,cx+radius);x++){
        const d=1-((x-cx)*(x-cx)+v)/r2;
        if(d>0){
          const i=(w*y+x)*2+channel;
          data[i]=Math.max(data[i],Math.round(value*d*d));
        }
      }
    }
  }
  for(let m=0;m<c.length;m+=3){
    const g=mallorcaSection(c,m);
    if(!g.coast&&!g.stream&&!g.park)continue;
    const waterSide=Math.sign(g.coast||-g.stream||g.park);
    const dist=g.half+(city||g.urban?6:g.beach?12:16);
    const p=c.at(m/c.length,waterSide*dist);
    stamp(p,city?32:g.beach?59:42,0,g.stream?90:245);
  }
  if(city){
    const first=mallorcaSites(c).riera+78;
    for(let i=0;i<17;i++){
      const f=(first+18*i)/c.length;
      for(const edge of [5.48,14.95])stamp(c.at(f,-c.widthAt(f)*.5-edge),7.2,1,251);
    }
  }
  const tex=new T.DataTexture(data,w,h,T.RGFormat);
  tex.unpackAlignment=1;tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  u.shore={value:tex};
  u.shoreUV={value:new T.Vector4(min.x,min.z,scale/w,scale/h)};
  return tex;
}
const tone=`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
const lighting=`
  uniform sampler2D field;
  uniform float skogTime,nightMix,cloud,sunset,bolt,skyCover,windTravel;
  uniform vec3 horizon,sunDir;
  uniform vec2 isWind;
  uniform float bearing;
  float noiseAt(vec2 uv){return texture2D(field,uv).r;}
  // Project compressed wavelets towards the horizon. De-correlate adjacent
  // rows so a sunset stays broken across the water even on a long descent.
  float seaFacets(float az,float h){
    float y=h*(57.-h*131.);
    vec2 uv=vec2(az*7.+.23*sin(y*4.1),y+.09*skogTime);
    float swell=noiseAt(uv*.173-vec2(.013,.022)*skogTime);
    float detail=noiseAt(uv*vec2(2.34,1.73)+vec2(.07*skogTime,swell));
    return .53*noiseAt(uv+.92*swell+.19*detail)+.47*detail;
  }
  vec3 skyTint(float h){
    vec3 blue=mix(vec3(.035,.269,.61),vec3(.102,.091,.265),sunset);
    blue=mix(blue,vec3(.082,.115,.19),cloud);
    blue=mix(blue,vec3(.003,.007,.027),nightMix);
    return mix(horizon,blue,smoothstep(0.,.47,h));
  }
  vec3 deepWater(vec3 dir){
    float h=abs(dir.y);
    vec3 sea=mix(vec3(.006,.115,.254),vec3(.069,.109,.205),sunset);
    sea=mix(sea,vec3(.035,.083,.114),cloud);
    sea=mix(sea,vec3(.004,.014,.044),nightMix);
    return mix(sea,horizon*.81,.88*exp(-11.*h));
  }
  vec3 afterglow(vec3 ray){
    float az=dot(normalize(ray.xz),normalize(sunDir.xz));
    float rim=smoothstep(.30,.99,az);
    return vec3(1.,.32,.084)*sunset*rim*exp(-abs(ray.y-sunDir.y)*7.6)*(1.-nightMix);
  }
`;
const electric=`
  // The fork is projected on a fixed azimuth so the camera can pan past it.
  float lightning(vec2 p,float index){
    float y=p.y;
    float kink=noiseAt(vec2(y*3.45,index))-.5;
    float line=y*24.+index*4.;
    float spine=mix(sin(floor(line)*67.),sin((floor(line)+1.)*67.),fract(line));
    float path=.081*kink+.026*(noiseAt(vec2(index,y*14.9))-.5)+.011*spine+.0023*sin(y*343.+spine*31.);
    float dx=p.x+.18*y-path;
    float branch=min(abs(dx+.46*(y-.115)+.53*path),abs(dx-.31*(y-.171)+.46*path));
    float side=smoothstep(.036,.073,y)*(1.-smoothstep(.159,.201,y));
    float d=min(abs(dx),branch+.061*(1.-side));
    float px=max(.00065,fwidth(p.x));
    return (.27*exp(-99.*d)+1.6*(1.-smoothstep(.0007,.0007+px,d)))*
      (1.-smoothstep(.161,.295,y))*smoothstep(.0,.032,y);
  }
`;

function atmosphere(root,u,cape){
  const shader=new T.ShaderMaterial({
    uniforms:u,depthWrite:false,
    vertexShader:`
      varying vec3 sight;
      void main(){
        sight=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 sight;
      ${lighting}
      ${cape?electric:''}
      void main(){
        vec3 ray=normalize(sight);
        float h=ray.y,az=atan(ray.x,ray.z);
        vec2 heading=ray.xz/max(.001,length(ray.xz));
        vec2 p=vec2(az*.77,h*1.88)+vec2(windTravel,.0);
        float n=noiseAt(p),med=noiseAt(p*2.31+.7*n);
        float cirrus=noiseAt(p*vec2(2.65,6.6)+med*.22);
        float textureCloud=.57*n+.28*med+.15*cirrus;
        float mass=clamp(.28+.6*cloud+.48*skyCover+.24*sunset,0.,1.);
        float weather=smoothstep(.62-.26*mass,.78-.23*mass,textureCloud);
        float cover=weather*smoothstep(.025,.137,h+.23*(textureCloud-.55)+.08*cloud);
        cover=max(cover,sunset*smoothstep(.045,.128,h+.157*(textureCloud-.53))*smoothstep(.375,.703,textureCloud));
        float toward=max(0.,dot(ray,sunDir));
        float glint=pow(toward,31.);
        vec3 sky=skyTint(h)+afterglow(ray);
        sky=mix(sky,vec3(.063,.034,.159)+vec3(.37,.061,.061)*textureCloud,
          sunset*.91*(1.-cloud)*smoothstep(.056,.284,h+.071*textureCloud));
        vec3 mist=mix(vec3(1.34,1.315,1.22),vec3(.32,.174,.315),sunset);
        mist=mix(mist,vec3(.115,.158,.234),cloud);
        mist=mix(mist,vec3(.037,.055,.124),nightMix);
        mist*=1.04+.84*(med-n)+.51*cirrus;
        float rim=exp(-21.*max(0.,h-.032))*(1.-nightMix);
        mist+=vec3(1.,.345,.079)*sunset*rim*(.37+.93*glint);
        sky=mix(sky,mist,cover);
        float heat=(1.-cloud)*(1.-nightMix);
        float sun=1.-smoothstep(.023,.026,length(ray-sunDir));
        sky+=heat*vec3(1.18,.658,.295)*(.26*glint+.44*pow(toward,470.)+sun*9.)*(1.-.86*cover);
        // Two peninsulas with overlapping crests, separated by sea haze.
        float notch=smoothstep(.71,1.,dot(heading,normalize(sunDir.xz)));
        float ridge=.11+.054*sin(az*5.)+.032*sin(az*13.)+.012*sin(az*38.)+.04*(med-.5);
        float strip=abs(heading.x*.48+heading.y*.88);
        float farH=ridge*(1.-notch)*smoothstep(.13,.64,strip);
        float nearH=(.038+.031*cos(az*11.)+.012*sin(az*37.)+.018*(cirrus-.5))*
          (1.-notch)*smoothstep(.29,.74,abs(heading.x));
        vec3 high=mix(horizon,vec3(.059,.094,.181),.42);
        vec3 low=mix(horizon,vec3(.024,.057,.097),.7);
        sky=mix(sky,high*(.96+.14*med),smoothstep(h,h+.003,farH)*smoothstep(.0,.012,farH));
        sky=mix(sky,low*(.93+.23*cirrus),smoothstep(h,h+.002,nearH)*smoothstep(.0,.006,nearH));
        ${cape?`
        if(bolt>.001){
          float delta=az-bearing;
          float flash=lightning(vec2(delta,h),bearing);
          sky+=vec3(.415,.597,1.)*bolt*(.3*textureCloud+.57*exp(-2.9*abs(delta))+flash*2.75);
        }`:''}
        vec3 ocean=deepWater(ray)+afterglow(ray)*.36;
        float flare=pow(max(0.,dot(heading,normalize(sunDir.xz))),510.);
        float facets=seaFacets(az,h);
        float trail=smoothstep(.45,.69,facets);
        ocean+=vec3(1.43,.519,.122)*heat*flare*(.11+1.57*trail);
        ocean*=.976+.092*facets;
        gl_FragColor=vec4(mix(ocean,sky,smoothstep(-.001,.001,h)),1.);
        ${tone}
      }`
  });
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),shader);
  sky.frustumCulled=false;sky.renderOrder=901;sky.name='mallorca-horizon';root.add(sky);
}

export function mediterranean(c,root,u){
  const cape=c.config.mallorca==='formentor',city=c.config.mallorca==='palma';
  const mask=shoreline(c,u);
  u.field={value:null};u.windTravel={value:0};u.skyCover={value:0};u.bearing={value:0};
  atmosphere(root,u,cape);
  const mat=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform vec4 shoreUV;
      uniform sampler2D shore;
      ${lighting}
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        float dist=length(world-cameraPosition);
        float t=skogTime;
        float surfaceWind=min(1.,length(isWind)*.06);
        vec2 uv=(world.xz-shoreUV.xy)*shoreUV.zw;
        vec2 bay=texture2D(shore,uv).rg;
        float coastal=bay.r,nearby=1.-smoothstep(55.,245.,dist);
        vec2 q=world.xz*vec2(.062,.117);
        q+=.48*noiseAt(world.xz*.009+vec2(.004,.002)*t)+.11*noiseAt(world.xz*.019);
        float a=noiseAt(q+vec2(t*.023,t*.047));
        float b=noiseAt(mat2(.62,-.4,.4,.62)*q+vec2(-t*.018,t*.012)+a*.12);
        float c=noiseAt(q*vec2(1.66,2.8)+vec2(.06*t,-.032*t)+.25*b);
        float caustic=1.-smoothstep(.025,.095,abs(a+.55*b-.74));
        float glimmer=(.53*a+.31*b+.16*c);
        vec3 sea=deepWater(ray)+afterglow(ray)*.26;
        vec3 shallow=mix(vec3(.007,.355,.442),vec3(.044,.645,.566),coastal);
        shallow*=mix(vec3(1.),vec3(.58,.53,.63),sunset);
        shallow*=1.-.55*cloud;
        sea=mix(sea,shallow,coastal*.81*(1.-nightMix));
        sea+=vec3(.12,.42,.37)*nearby*(1.-nightMix)*coastal*(.16*caustic+.59*(glimmer-.46));
        // The highlight runs from the horizon to the camera along a broken
        // trail of facets. Its azimuth never follows the car.
        vec2 dir=normalize(ray.xz);
        float bearingError=1.-dot(dir,normalize(sunDir.xz));
        float path=exp(-max(0.,bearingError)*mix(401.,47.,abs(ray.y)));
        float fragment=smoothstep(.49,.727,c+.34*(b-.5));
        float glint=path*(.11+.79*fragment+.37*glimmer);
        float amber=(1.-cloud)*(1.-nightMix);
        sea+=mix(vec3(1.,.874,.662),vec3(1.85,.535,.092),sunset)*amber*glint*
          (.22+1.13*sunset+.94*nearby);
        sea+=vec3(.7,.91,1.)*smoothstep(.749,.91,c+.21*(a-.4))*(1.-nightMix)*(.34+.32*surfaceWind)*(.2+.8*nearby);
        float caps=smoothstep(.72,.98,coastal+.28*(b-.44))*smoothstep(.51,.72,a+.47*(c-.41));
        sea=mix(sea,vec3(.63,.85,.891),caps*nearby*(1.-nightMix)*${city?'.17':'.84'});
        ${city?`
          sea=mix(sea,sea*vec3(.36,.40,.46)+horizon*.058,cloud*.91);
          float lamp=texture2D(shore,uv+vec2(.004,.011)*(c-.49)).g;
          sea+=vec3(.212,.084,.018)*smoothstep(.18,.78,cloud)*lamp*(.12+.87*fragment);
        `:''}
        sea+=vec3(.114,.22,.465)*bolt*(.46+glimmer);
        float farGrain=seaFacets(atan(ray.x,ray.z),ray.y);
        vec3 farColor=deepWater(ray)+afterglow(ray)*.36+vec3(1.43,.519,.122)*amber*
          pow(max(0.,dot(dir,normalize(sunDir.xz))),510.)*(.11+1.57*smoothstep(.45,.69,farGrain));
        sea=mix(sea,farColor*(.976+.092*farGrain),smoothstep(357.,651.,dist));
        gl_FragColor=vec4(sea,1.);
        ${tone}
      }`
  });
  mat.addEventListener('dispose',()=>mask.dispose());
  const sea=new T.Mesh(new T.PlaneGeometry(1500,1500).rotateX(-Math.PI/2),mat);
  sea.name='mallorca-mediterranean';sea.position.y=SEA;
  sea.receiveShadow=false;root.add(sea);
  return pose=>{sea.position.set(pose.x,SEA,pose.z);sea.updateMatrix();};
}
