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
    const canal=city&&g.stream>.36;
    stamp(p,city?32:g.beach?59:42,0,city?168:245);
    if(canal)stamp(c.at(m/c.length,-g.half-10),29,0,255);
  }
  if(city){
    const first=mallorcaSites(c).riera+78;
    for(let i=0;i<17;i++){
      const f=(first+18*i)/c.length;
      const edge=c.widthAt(f)*.5;
      for(const x of [edge+1.62,-edge-1.62,-edge-18.62])stamp(c.at(f,x),2.35,1,255);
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
    float y=log(1.+22.*h)*4.7;
    vec2 uv=vec2(sin(az)*5.13+.18*sin(y*4.1),y+.13*skogTime+cos(az)*.83);
    float swell=noiseAt(uv*.173-vec2(.013,.022)*skogTime);
    float detail=noiseAt(uv*vec2(2.34,1.73)+vec2(.07*skogTime,swell));
    return .53*noiseAt(uv+.92*swell+.19*detail)+.47*detail;
  }
  vec3 skyTint(float h){
    vec3 blue=mix(vec3(.015,.143,.405),vec3(.102,.091,.265),sunset);
    blue=mix(blue,vec3(.082,.115,.19),cloud);
    blue=mix(blue,vec3(.003,.007,.027),nightMix);
    return mix(horizon,blue,smoothstep(0.,.356,h));
  }
  vec3 deepWater(vec3 dir){
    float h=abs(dir.y);
    vec3 sea=mix(vec3(.007,.196,.31),vec3(.012,.123,.263),sunset);
    sea=mix(sea,vec3(.035,.083,.114),cloud);
    sea=mix(sea,vec3(.004,.014,.044),nightMix);
    return mix(sea,horizon*.82,.93*exp(-18.*h));
  }
  // This function is shared by the finite sunlit bay and the infinite
  // sea on the sky dome. Match phase, heading and colour at the join.
  vec3 offshore(vec3 ray,vec2 dir){
    float h=-min(0.,ray.y);
    float alignment=dot(dir,normalize(sunDir.xz));
    float energy=(1.-nightMix)*(1.-cloud);
    float stripe=seaFacets(atan(dir.x,dir.y),h);
    float path=exp(-max(0.,1.-alignment)*mix(2200.,510.,smoothstep(.0,.38,h)));
    float nearSun=pow(max(0.,alignment),18.)*exp(-h*20.);
    float reflectivity=smoothstep(.451,.716,stripe);
    vec3 water=deepWater(ray)*(.958+.13*stripe);
    water+=vec3(1.18,.47,.134)*nearSun*sunset*energy*.27;
    water+=mix(vec3(1.,.88,.65),vec3(1.93,.826,.213),sunset)*energy*path*(.087+1.45*reflectivity);
    float echo=dot(dir,vec2(cos(bearing),-sin(bearing)));
    water+=vec3(.38,.54,1.)*bolt*exp(-1700.*echo*echo-9.*h)*(.08+reflectivity);
    return water;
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
    float path=.049*kink+.021*(noiseAt(vec2(index,y*14.9))-.5)+.011*spine+.0023*sin(y*343.+spine*31.);
    float dx=p.x+.18*y-path;
    float branch=min(abs(dx+.48*(y-.083)+.71*path),abs(dx-.55*(y-.104)+.49*path));
    float side=smoothstep(.021,.052,y)*(1.-smoothstep(.097,.156,y));
    float d=abs(dx);
    float px=max(.00065,fwidth(p.x));
    float twig=side*(1.-smoothstep(.00028,.00028+px,branch));
    return (.113*exp(-141.*d)+.56*twig+2.3*(1.-smoothstep(.00051,.00051+px,d)))*
      (1.-smoothstep(.097,.164,y))*smoothstep(.0,.003,y);
  }
`;

function atmosphere(root,u,cape){
  // A missing bank leaves the analytic sky, rain and sunsets functional.
  const bank=typeof document==='undefined'?null:new T.TextureLoader().load(
    (import.meta.env?.BASE_URL??'/')+'assets/prl/mallorca/cumulus.png');
  if(bank){
    bank.wrapS=T.RepeatWrapping;bank.minFilter=T.LinearFilter;
    bank.generateMipmaps=false;
  }
  u.cumulus={value:bank};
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
      uniform sampler2D cumulus;
      ${lighting}
      ${cape?electric:''}
      void main(){
        vec3 ray=normalize(sight);
        float h=ray.y,az=atan(ray.x,ray.z);
        vec2 heading=ray.xz/max(.001,length(ray.xz));
        // Advect the cirrus layer separately from the low self-shadowed
        // cumuli. Cylindrical coordinates remain continuous across north.
        vec2 p=vec2(az*.63661977,h*1.7)+vec2(windTravel*.39,.0);
        float n=noiseAt(p),med=noiseAt(p*2.+.59*n);
        float cirrus=noiseAt(p*vec2(2.,6.6)+med*.19);
        float textureCloud=.53*n+.28*med+.19*cirrus;
        float toward=max(0.,dot(ray,sunDir));
        float glint=pow(toward,31.);
        float heat=(1.-cloud)*(1.-nightMix);
        vec3 sky=skyTint(h)+afterglow(ray);
        float altitude=smoothstep(.022,.25,h+.04*(med-.45));
        vec3 lavender=mix(vec3(.51,.215,.27),vec3(.081,.046,.193),altitude);
        sky=mix(sky,lavender,sunset*.86*(1.-cloud)*smoothstep(.012,.116,h));
        float wisps=smoothstep(.52,.80,textureCloud+.193*cirrus);
        sky=mix(sky,mix(vec3(1.43,1.38,1.26),vec3(1.2,.405,.225),sunset),
          wisps*(.135+.29*sunset)*smoothstep(.0,.26,h)*heat);
        float v=h*mix(1.417,1.18,sunset)+.034*(med-.5)+.023*(cirrus-.48);
        float u=az*.159154943+windTravel*.025-.058*sunset+.0026*(med-.5);
        vec3 cell=texture2D(cumulus,vec2(u,v)).rgb;
        // When fronts meet, a denser veil moves in from behind. Coverage is
        // independent of the wind speed and of camera steering.
        float squall=max(cloud,skyCover);
        vec3 front=texture2D(cumulus,vec2(-u+.456+windTravel*.102,v*.68-.041)).rgb;
        cell+=front*squall*(1.-cell.r);
        float light=dot(vec2(heading.y,-heading.x),sunDir.xz);
        float bright=mix(cell.g,cell.b,smoothstep(-.55,.55,light));
        float scatter=clamp(.86*bright+.24*max(cell.g,cell.b),0.,1.);
        float under=smoothstep(.03,.24,h);
        vec3 shade=mix(vec3(.46,.424,.455),vec3(.204,.215,.294),under);
        vec3 cream=mix(vec3(1.56,1.166,.76),vec3(1.8,1.34,.89),glint);
        shade=mix(shade,vec3(.062,.047,.167),sunset);
        cream=mix(cream,vec3(.973,.395,.308),sunset);
        float edge=(1.-smoothstep(.03,.13,h))*sunset;
        vec3 mist=shade+vec3(.074,.074,.093)*(med-.45)
          +(cream-shade)*scatter+vec3(.95,.256,.057)*edge*(.24+.49*glint);
        float cover=cell.r*(.94+.06*under);
        float frontCover=smoothstep(.25,.61,textureCloud+.37*squall)*squall;
        vec3 rain=mix(vec3(.057,.085,.163),vec3(.008,.017,.056),nightMix)
          *(.69+.8*textureCloud+.44*(med-n)+.96*scatter);
        sky=mix(sky,mist,cover);
        sky=mix(sky,mix(rain,rain+vec3(.037,.075,.135)*exp(-16.*max(0.,h)),nightMix),frontCover*smoothstep(-.05,.145,h+.12*(textureCloud-.43)));
        float sun=1.-smoothstep(.019,.022,length(ray-sunDir));
        sky+=heat*vec3(1.18,.668,.337)*(.13*glint+.4*pow(toward,470.)+sun*8.)*(1.-.92*cover);
        // Distant limestone headlands stay registered to the world. Only
        // atmospheric scattering, never the terrain profile, follows weather.
        float notch=smoothstep(.7,.992,dot(heading,vec2(.586,.810)));
        float land=smoothstep(.22,.73,abs(heading.x*.55+heading.y*.84))*(1.-nightMix*smoothstep(.75,.95,heading.y));
        float shale=noiseAt(heading*.98);
        float ledge=noiseAt(heading*3.16);
        // The exposed limestone has short, fractured edges separated by
        // saddles. Use integer angular periods to close the full panorama.
        float spine=abs(sin(az*19.+.32))+abs(sin(az*33.-.42))*.48;
        float grain=abs(sin(az*78.+2.7*shale))*.005+abs(sin(az*147.-3.17*ledge))*.0029;
        float karst=abs(shale-.46)*.107+abs(ledge-.5)*.045+grain;
        float headland=max(0.,1.-notch);
        ${cape?`
        // Seaward of the Punta de la Nau the skyline is the actual 3D
        // peninsula. Do not draw the distant mountain band across the strait.
        float nau=smoothstep(429.,681.,cameraPosition.z)*(1.-smoothstep(941.,1190.,cameraPosition.z));
        headland*=1.-nau*smoothstep(.57,.786,dot(heading,vec2(.975,.222)));`:''}
        float farH=(.055+.094*shale+.039*abs(sin(az*6.))+.037*ledge-.024*spine-karst)*headland*land;
        float nearH=(.033+.041*ledge+.045*abs(cos(az*9.))-.82*karst-.015*spine)*
          headland*smoothstep(.18,.78,abs(heading.x-.24*heading.y))*(1.-nightMix);
        float highFog=smoothstep(.0,.15,h);
        vec3 tint=mix(vec3(.042,.137,.223),vec3(.104,.077,.165),sunset);
        tint=mix(tint,vec3(.006,.012,.031),nightMix);
        vec3 high=mix(horizon,tint,.306+.24*highFog);
        vec3 low=mix(horizon,tint,.554+.25*highFog);
        // Keep these strata static in wind. Offset the folds on each layer.
        float face=smoothstep(.39,.59,noiseAt(heading*4.67+h*1.31));
        float toe=smoothstep(.011,.057,h);
        high*=1.+toe*(.11*face+.19*ledge-.17);
        low*=1.+toe*(.22*face+.29*shale-.31);
        sky=mix(sky,high,smoothstep(h,h+.0025,farH)*smoothstep(.0,.008,farH));
        sky=mix(sky,low,smoothstep(h,h+.0023,nearH)*smoothstep(.0,.006,nearH));
        ${cape?`
        if(bolt>.001){
          float delta=az-bearing;
          float flash=lightning(vec2(delta,h),bearing);
          vec2 halo=vec2(delta,h-.064-.07*(textureCloud-.51));
          float backlight=exp(-11.5*length(halo));
          float ceiling=smoothstep(.057,.118,h+.071*(textureCloud-.45));
          float silver=(1.-ceiling)*smoothstep(.014,.071,h+.067*(med-.39));
          sky+=vec3(.367,.48,1.)*bolt*backlight*(.69-.63*ceiling+.41*silver);
          sky+=vec3(.65,.793,1.)*bolt*flash*1.95;
        }`:''}
        vec3 ocean=offshore(ray,heading);
        gl_FragColor=vec4(mix(ocean,sky,smoothstep(-.001,.001,h)),1.);
        ${tone}
      }`
  });
  if(bank)shader.addEventListener('dispose',()=>bank.dispose());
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
      ${city?'uniform vec4 skBounds; uniform sampler2D skTrees;':''}
      ${lighting}
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        float dist=length(world-cameraPosition);
        float t=skogTime;
        float surfaceWind=min(1.,length(isWind)*.06);
        vec2 uv=(world.xz-shoreUV.xy)*shoreUV.zw;
        vec2 bay=texture2D(shore,uv).rg;
        float coastal=${city?'min(1.,bay.r*1.46)':'bay.r'},nearby=1.-smoothstep(55.,245.,dist);
        vec2 q=world.xz*vec2(.062,.117);
        q+=.48*noiseAt(world.xz*.009+vec2(.004,.002)*t)+.11*noiseAt(world.xz*.019);
        float a=noiseAt(q+vec2(t*.023,t*.047));
        float b=noiseAt(mat2(.62,-.4,.4,.62)*q+vec2(-t*.018,t*.012)+a*.12);
        float c=noiseAt(q*vec2(1.66,2.8)+vec2(.06*t,-.032*t)+.25*b);
        float caustic=1.-smoothstep(.025,.095,abs(a+.55*b-.74));
        float glimmer=(.53*a+.31*b+.16*c);
        vec3 sea=deepWater(ray)+afterglow(ray)*.095;
        vec3 shallow=mix(vec3(.006,.376,.466),vec3(.042,.692,.588),coastal);
        shallow*=mix(vec3(1.),vec3(.65,.78,.85),sunset);
        shallow*=1.-.55*cloud;
        sea=mix(sea,shallow,coastal*.81*(1.-nightMix));
        sea+=vec3(.12,.42,.37)*nearby*(1.-nightMix)*coastal*(.16*caustic+.59*(glimmer-.46));
        // The highlight runs from the horizon to the camera along a broken
        // trail of facets. Its azimuth never follows the car.
        vec2 dir=normalize(ray.xz);
        float bearingError=1.-dot(dir,normalize(sunDir.xz));
        float path=exp(-max(0.,bearingError)*mix(922.,118.,abs(ray.y)));
        float fragment=smoothstep(.49,.727,c+.34*(b-.5));
        float glint=path*(.034+1.12*fragment+.16*glimmer);
        float amber=(1.-cloud)*(1.-nightMix);
        sea+=mix(vec3(1.,.874,.662),vec3(1.85,.723,.174),sunset)*amber*glint*
          (.22+1.13*sunset+.94*nearby);
        sea+=vec3(.7,.91,1.)*smoothstep(.749,.91,c+.21*(a-.4))*(1.-nightMix)*(.34+.32*surfaceWind)*(.2+.8*nearby);
        float caps=smoothstep(.72,.98,coastal+.28*(b-.44))*smoothstep(.51,.72,a+.47*(c-.41));
        sea=mix(sea,vec3(.63,.85,.891),caps*nearby*(1.-nightMix)*${city?'.17':'.84'});
        ${city?`
          sea=mix(sea,sea*vec3(.36,.40,.46)+horizon*.058,cloud*.91);
          // Sheltered channel. Trees and buildings occlude the reflected sky.
          // Bay red is reserved above .74 here; no open-sea whitecaps or sun trail.
          float canal=smoothstep(.74,.87,bay.r);
          if(canal>0.){
            vec2 slope=ray.xz/max(.22,-ray.y);
            vec2 jitter=vec2(c-.45,b-.53)*1.37+.43*(a-.46);
            vec2 reflection=(world.xz-skBounds.xy+jitter)*skBounds.zw;
            float plane=texture2D(skTrees,reflection+slope*7.6*skBounds.zw).r;
            float front=texture2D(skTrees,reflection+slope*13.2*skBounds.zw).g;
            vec3 ink=vec3(.004,.027,.051)+.074*horizon*(.18+.92*glimmer);
            vec3 image=mix(ink,vec3(.078,.066,.072),front);
            image*=1.-.78*plane;
            image+=vec3(.014,.041,.058)*fragment*(.21+.56*cloud);
            image*=.84+.42*glimmer;
            sea=mix(sea,image,canal);
          }
          float lampFog=smoothstep(.24,.84,cloud);
          vec2 lampRay=ray.xz/max(.2,-ray.y)*5.52;
          float lamp=texture2D(shore,uv+shoreUV.zw*(lampRay+vec2(a,b)*1.28-.6)).g;
          sea+=vec3(.86,.356,.092)*lampFog*lamp*(.27+.85*fragment);
        `:''}
        sea+=vec3(.022,.045,.115)*bolt*(.23+glimmer);
        sea=mix(sea,offshore(ray,dir),smoothstep(275.,610.,dist));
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
