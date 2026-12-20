import * as THREE from 'three';
import { venueId } from './rally-stage.js';

// A ribbon tile is eight metres square. Bake loose aggregate and corrugation
// once per finish, then carry bigger patterns along the actual route in metres.
const SIZE=256, MASK=SIZE-1, AREA=SIZE*SIZE, TAU=Math.PI*2;
const index=(x,y)=>(x&MASK)+((y&MASK)<<8);
const clamp=x=>Math.min(1,Math.max(0,x));
const profiles={
  pine:{seed:352,grain:.306,chips:810,radius:1.34,strength:.68,track:[.21,.032,.115,.079]},
  // Track parameters are rut contrast, relief, polish and broad colour variation.
  asphalt:{seed:83, grain:.17, chips:255, radius:1.55, strength:.36, track:[.14,.022,.085,.068]},
  dirt:   {seed:17, grain:.13, chips:342, radius:3.85, strength:.86, track:[.32,.18,.105,.158]},
  gravel: {seed:95, grain:.21, chips:1135,radius:4.10, strength:.91, track:[.24,.108,.087,.105]},
  sand:   {seed:43, grain:.11, chips:94,  radius:2.65, strength:.91, track:[.31,.19,.107,.135]},
  ice:    {seed:61, grain:.05, chips:44,  radius:1.35, strength:.23, track:[.08,.024,.059,.079]},
  mud:    {seed:37, grain:.12, chips:272, radius:3.3,  strength:1.04,track:[.37,.24,.146,.157]},
};
const tiles=new Map();

// Power-of-two cells wrap around the same random lattice on both axes.
function noise(random,step){
  const n=SIZE/step, grid=Float32Array.from({length:n*n},()=>random()-.5);
  const field=new Float32Array(AREA),ease=t=>t*t*(3-2*t);
  for(let y=0;y<SIZE;y++){
    const j=y/step|0,y0=j*n,y1=((j+1)%n)*n,ty=ease(y/step-j);
    for(let x=0;x<SIZE;x++){
      const i=x/step|0,k=(i+1)%n,tx=ease(x/step-i);
      const a=grid[y0+i]+(grid[y1+i]-grid[y0+i])*ty;
      const b=grid[y0+k]+(grid[y1+k]-grid[y0+k])*ty;
      field[y*SIZE+x]=a+(b-a)*tx;
    }
  }
  return field;
}

function aggregate(profile,random,height,tone){
  for(let n=0;n<profile.chips;n++){
    const x=random()*SIZE|0,y=random()*SIZE|0;
    const size=.55+random()**2*profile.radius,extent=Math.ceil(size*1.4);
    const skew=random()*.8-.4,aspect=.65+random()*.9;
    const albedo=random()*.63-.235;
    for(let v=-extent;v<=extent;v++)for(let u=-extent;u<=extent;u++){
      const a=(u+skew*v)/size,b=v*aspect/size,r=a*a+b*b;
      if(r>1.65)continue;
      const i=index(x+u,y+v);
      if(r>1){tone[i]-=(1.65-r)*.14;continue;}
      // A pale flat facet over a darker contact rim reads at miniature scale.
      const crown=Math.min(.8,1.3-r);
      tone[i]+=albedo*crown-(a+b)*.06;
      height[i]+=crown*size*.39;
    }
  }
}

function fissures(random,height,tone){
  for(let n=0;n<15;n++){
    let x=random()*SIZE,y=random()*SIZE,theta=random()*TAU;
    for(let branch=0;branch<4;branch++){
      const steps=6+random()*20;theta+=random()-.5;
      for(let k=0;k<steps;k++){
        const i=index(Math.floor(x),Math.floor(y));
        tone[i]+=.19;height[i]-=.28;
        tone[index(Math.floor(x)+1,Math.floor(y))]-=.055;
        x+=Math.cos(theta);y+=Math.sin(theta);
      }
    }
  }
}

function bakeTile(id){
  const profile=profiles[id];
  let seed=profile.seed;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const broad=noise(random,32),small=noise(random,8);
  const tone=new Float32Array(AREA),height=new Float32Array(AREA);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const i=y*SIZE+x,fine=(random()-.5)*profile.grain;
    const cloud=broad[i],fleck=small[i];
    let light=.723+fine+cloud*.16+fleck*.115,h=cloud*1.5+fleck*.7+fine*1.35;
    if(id==='dirt'||id==='sand'||id==='mud'){
      const ripple=Math.sin(y*TAU*18/SIZE+cloud*7+fleck*1.4);
      const wave=ripple*(.45+cloud)*(id==='sand'?1.45:1);
      h+=wave*.74;light+=wave*.109+cloud*.145;
      if(id==='mud'){
        const pool=clamp((.01-cloud-fleck*.28)*6);
        h=h*(1-pool)-pool*.88;light-=pool*.13;
      }
    }else if(id==='asphalt'||id==='pine'){
      h=fine*1.5+fleck*.2;light-=cloud*.062;
    }else if(id==='ice'){
      h=cloud+fleck*.25;light+=Math.max(0,cloud-.14)*.4;
    }
    tone[i]=light;height[i]=h;
  }
  aggregate(profile,random,height,tone);
  if(id==='ice')fissures(random,height,tone);
  const color=new Uint8Array(AREA*4),normal=new Uint8Array(AREA*4);
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    const i=y*SIZE+x,j=i*4;
    const dx=(height[index(x-1,y)]-height[index(x+1,y)])*.5;
    const dy=(height[index(x,y-1)]-height[index(x,y+1)])*.5;
    const inv=127.5/Math.sqrt(1+dx*dx+dy*dy);
    normal[j]=Math.round(127.5+dx*inv);normal[j+1]=Math.round(127.5+dy*inv);
    normal[j+2]=Math.round(127.5+inv);normal[j+3]=255;
    const shade=tone[i],tint=broad[i]*(id==='asphalt'?.04:.118);
    color[j]=clamp(shade+tint)*255;color[j+1]=clamp(shade)*255;
    color[j+2]=clamp(shade-tint)*255;color[j+3]=255;
  }
  return {color,normal};
}

function repeatMap(bytes,name){
  // Linear multipliers, not an sRGB photograph. Both maps keep normalised
  // tangent-space UVs and mips to avoid gravel sparkle at racing speed.
  const map=new THREE.DataTexture(bytes,SIZE,SIZE);
  map.name=name;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;
  return map;
}

// Keep tyre pairs 1.42 m apart in road-local space. Their gentle drift and
// different fade lengths break up the tile without extra decal draws.
const wheelWear=`
  #include <color_fragment>
  vec2 roadM=vMapUv*8.0;
  float roadSweep=sin(roadM.y*.139)+.43*sin(roadM.y*.339+1.73);
  float roadPatch=sin(roadM.x*.81+roadSweep)*sin(roadM.y*.233+roadM.x*.33);
  float tireX=abs(roadM.x-.51*roadSweep)-.71;
  float tireDistance=abs(tireX);
  float tireFade=clamp(.72+.29*sin(roadM.y*.319+roadM.x)+roadPatch*.26,.17,1.0);
  float tireRut=1.0-smoothstep(.085,.29,tireDistance);
  float tireLip=1.0-smoothstep(.017,.108,abs(tireDistance-.23));
  float tireLane=1.0-smoothstep(.12,.65,abs(abs(roadM.x+3.37+.37*roadSweep)-.71));
  float treadPhase=roadM.y*3.25+tireDistance*2.7;
  float treadDetail=1.0-smoothstep(.17,.45,fwidth(treadPhase));
  float tread=(.5-smoothstep(.065,.32,abs(fract(treadPhase)-.5)))*treadDetail;
  float roadWear=(tireRut*(1.0+tread*uRallyRoad.y*3.9)-.48*tireLip+.36*tireLane)*tireFade;
  diffuseColor.rgb*=1.375*(1.0+roadPatch*uRallyRoad.w-roadWear*uRallyRoad.x);
`;

const pineFinish=`
  // Polished rubber has a narrow, darker tread and an intermittent scuffed
  // edge. Both are in road metres and travel through the same banking as UV0.
  vec2 pineUv=vec2(.86*vMapUv.x-.52*vMapUv.y,.52*vMapUv.x+.86*vMapUv.y);
  vec2 sampleRock=texture2D(map,pineUv*1.63).rg;
  float binder=sampleRock.y-.721;
  float mottle=texture2D(map,pineUv*.291).g-.721;
  float contact=abs(tireDistance-.065);
  float treadCore=1.-smoothstep(.085,.129+.62*fwidth(tireX),tireDistance+.04*binder);
  float shoulder=1.-smoothstep(.02,.093,abs(tireDistance-.129));
  float rubber=(.307*treadCore+.105*shoulder-.073*smoothstep(.042,.065,contact)*treadCore);
  float fade=clamp(.82+.18*sin(.23*roadM.y+roadM.x)+.23*mottle,.44,.99);
  float verge=1.-smoothstep(.28,1.54,apron);
  diffuseColor.rgb*=max(.45,1.+.96*binder+.39*mottle-.12*verge-rubber*fade);
  diffuseColor.rgb+=vec3(.029,.023,.016)*smoothstep(.153,.258,binder)*(.7+verge);
`;

// Reference shadows have a blue-green bounce even on a warm, rough surface.
// Reuse actual Lambert irradiance. Zero extra shadow-map fetches.
const pineBounce=`
  float canopy=1.-smoothstep(.17,.84,reflectedLight.directDiffuse.r/max(.001,diffuseColor.r));
  outgoingLight*=mix(vec3(1.),vec3(.51,.83,1.19),canopy);
  outgoingLight+=vec3(.001,.0045,.008)*canopy;
  #include <opaque_fragment>`;

// Kerb and asphalt share a scale, but have distinct GPU texture lifetimes.
export function pineKerb(material){
  if(!tiles.has('pine'))tiles.set('pine',bakeTile('pine'));
  const grain=repeatMap(tiles.get('pine').color,'pine-kerb-pigment');
  grain.anisotropy=4;
  material.addEventListener('dispose',()=>grain.dispose());
  material.customProgramCacheKey=()=> 'pine-kerb-1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.pigment={value:grain};
    shader.vertexShader='varying vec2 paintUv;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n paintUv=uv;');
    shader.fragmentShader='varying vec2 paintUv; uniform sampler2D pigment;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 st=paintUv;
        float dust=texture2D(pigment,st*vec2(.29,.166)).g-.72;
        float peel=texture2D(pigment,st*vec2(.10,.067)).g-.72;
        float pores=texture2D(pigment,st*vec2(.63,.32)).g-.72;
        float edge=1.-smoothstep(.19,.34,abs(st.x-.68));
        float abrasion=1.-edge+.17*sin(st.y*2.1+st.x*4.);
        float missing=smoothstep(.11,.268,peel*.76+dust*.65+pores*.29+.076*abrasion);
        float join=abs(fract(st.y/2.3+.006*dust+.5)-.5);
        float seam=1.-smoothstep(.002,.008+.5*fwidth(join),join);
        vec3 oxide=mix(vec3(.16,.145,.135),vec3(.29,.21,.142),smoothstep(-.11,.084,peel));
        vec3 paint=diffuseColor.rgb*(1.+.37*dust+.27*peel-.095*abrasion);
        diffuseColor.rgb=mix(paint,oxide,.049+missing*.75+.08*abrasion)*(1.-.28*seam);
      `).replace('#include <opaque_fragment>',pineBounce);
  };
}

// Width comes from both ribbon vertices, so windblown sand follows the real
// shoulders on narrowing bends and widened starting grids. No extra geometry.
const sandBanks=`
  float sandDist=max(0.0,vRoadHalfWidth-abs(roadM.x));
  float wind=sin(roadM.y*.46+roadM.x*.72)+.38*sin(roadM.y*1.73+roadM.x*.44);
  float duneWidth=clamp(vRoadHalfWidth*.27,.68,2.25)+wind*.44+roadPatch*.56;
  float ridge=sandDist-duneWidth;
  float sandCover=1.0-smoothstep(-.48,.54,ridge);
  float sandLip=1.0-smoothstep(.016,.25,abs(ridge));
  diffuseColor.rgb*=mix(vec3(1.0),vec3(1.35,1.49,1.62),sandCover);
  diffuseColor.rgb*=1.0-sandLip*.177+roadPatch*.052;
`;


// The lighting bands use the same road-space coordinates as the tyre marks.
// x is surface wetness, y selects night lights, z is snow, w is loose grit.
const roadsideLight=`
  float apron=max(0.0,vRoadHalfWidth-abs(roadM.x));
  float noiseBand=texture2D(map,vMapUv*vec2(1.9,.53)).r;
  float wetPatch=smoothstep(-.73,.56,roadPatch+noiseBand*.55+.13*sin(roadM.y*1.73))*uConditions.x;
  diffuseColor.rgb*=1.-.30*wetPatch;
  diffuseColor.rgb*=.80+.2*smoothstep(.0,1.46,apron);
  float rim=1.-smoothstep(.45,2.28,apron+.45*roadPatch+.23*roadSweep);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.87,1.),rim*rim*uConditions.z*.87);
  diffuseColor.rgb+=vec3(.10,.064,.028)*rim*uConditions.w;
  if(uConditions.y>.5){
    float lane=roadM.x<0.?1.:0.;
    float signPhase=roadM.y*.263+lane*3.14159;
    float flood=.5+.5*cos(signPhase+.4);
    float ripple=(noiseBand-.7)*.73+.19*sin(roadM.y*11.+roadM.x)+roadPatch*.12;
    float reflectX=abs(apron-1.54-ripple-.4*roadSweep);
    float shaft=(1.-smoothstep(.06,1.17,reflectX))*(.19+.81*flood*flood);
    vec3 neon=mix(vec3(.018,.44,.87),vec3(.87,.018,.29),lane);
    if(uConditions.y>1.5)neon=mix(vec3(.91,.24,.02),vec3(.59,.07,.34),lane);
    diffuseColor.rgb+=neon*(.12*flood+.21*shaft)*(.4+.6*noiseBand)*(.34+.66*wetPatch);
  }
`;

export function updateRoadLight(material,weather){
  const conditions=material.userData?.conditions;
  if(!conditions)return;
  conditions.x=weather==='rain'?1:conditions.y?.65:0;
  conditions.z=weather==='snow'||material.userData.fjord?1:0;
}

export function rallyRoadMaterial(id,surface,config){
  const venue=venueId(config);
  const sahara=venue==='world-sahara';
  if(sahara&&id==='asphalt')id='sand';
  if(!Object.hasOwn(profiles,id))id='asphalt';
  const sand=id==='sand';
  const pine=venue==='world-woodland'&&id==='asphalt',finish=pine?'pine':id;
  const profile=profiles[finish];
  // The cache holds bounded CPU arrays only. No renderer, scene, texture or
  // material is retained across circuits. Each owner frees its own GPU maps.
  if(!tiles.has(finish))tiles.set(finish,bakeTile(finish));
  const tile=tiles.get(finish);
  const map=repeatMap(tile.color,id+'-aggregate'),normalMap=repeatMap(tile.normal,id+'-relief');
  if(pine)map.anisotropy=normalMap.anisotropy=4;
  const material=new THREE.MeshStandardMaterial({
    name:'rally-road-'+id,color:sand?'#c3915c':pine?'#736b62':surface.color,
    roughness:sand?.98:surface.roughness,side:THREE.DoubleSide,
    map,normalMap,normalScale:new THREE.Vector2(profile.strength,profile.strength),
  });
  const values=new THREE.Vector4(...profile.track);
  const lights=venue==='world-tokyo'?1:venue==='world-bund'?2:0;
  const conditions=new THREE.Vector4(0,lights,0,['dirt','mud','gravel'].includes(id)?1:0);
  material.userData.conditions=conditions;
  material.userData.fjord=venue==='world-norway';
  updateRoadLight(material,config?.weather);
  material.onBeforeCompile=shader=>{
    shader.uniforms.uRallyRoad={value:values};
    shader.uniforms.uConditions={value:conditions};
    {
      const header='varying float vRoadHalfWidth;\n';
      shader.vertexShader=header+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvRoadHalfWidth=abs(uv.x)*8.0;');
      shader.fragmentShader=header+shader.fragmentShader;
    }
    shader.fragmentShader='uniform vec4 uRallyRoad,uConditions;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',wheelWear+roadsideLight+(sand?sandBanks:pine?pineFinish:''))
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-roadWear*uRallyRoad.z+roadPatch*.038-.45*wetPatch,.14,1.0);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        #ifdef USE_NORMALMAP_TANGENTSPACE
          float rutSlope=sign(roadM.x-.51*roadSweep)*sign(tireX)*tireLip*tireFade;
          float rutNormal=rutSlope*uRallyRoad.y;
          ${sand?'rutNormal+=sign(roadM.x)*sandLip*.22;':''}
          normal=normalize(normal-tbn[0]*rutNormal);
        #endif`);
    if(pine)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',pineBounce);
  };
  material.customProgramCacheKey=()=>pine?'rally-pine-1':sand?'rally-road-v1-sand':'rally-road-v1';
  // Only the original gets this listener. LocalOcclusion variants share both
  // textures and may be discarded independently during a quality change.
  function release(){
    material.removeEventListener('dispose',release);
    map.dispose();normalMap.dispose();
  }
  material.addEventListener('dispose',release);
  return material;
}
