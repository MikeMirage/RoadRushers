import * as THREE from 'three';

// A ribbon tile is eight metres square. Bake loose aggregate and corrugation
// once per finish, then carry bigger patterns along the actual route in metres.
const SIZE=256, MASK=SIZE-1, AREA=SIZE*SIZE, TAU=Math.PI*2;
const index=(x,y)=>(x&MASK)+((y&MASK)<<8);
const clamp=x=>Math.min(1,Math.max(0,x));
const profiles={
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
    }else if(id==='asphalt'){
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

export function rallyRoadMaterial(id,surface,config){
  const sahara=(config?.raceBaseId||config?.id)==='world-sahara';
  if(sahara&&id==='asphalt')id='sand';
  if(!Object.hasOwn(profiles,id))id='asphalt';
  const sand=id==='sand';
  const profile=profiles[id];
  // The cache holds bounded CPU arrays only. No renderer, scene, texture or
  // material is retained across circuits. Each owner frees its own GPU maps.
  if(!tiles.has(id))tiles.set(id,bakeTile(id));
  const tile=tiles.get(id);
  const map=repeatMap(tile.color,id+'-aggregate'),normalMap=repeatMap(tile.normal,id+'-relief');
  const material=new THREE.MeshStandardMaterial({
    name:'rally-road-'+id,color:sand?'#c3915c':surface.color,
    roughness:sand?.98:surface.roughness,side:THREE.DoubleSide,
    map,normalMap,normalScale:new THREE.Vector2(profile.strength,profile.strength),
  });
  const values=new THREE.Vector4(...profile.track);
  material.onBeforeCompile=shader=>{
    shader.uniforms.uRallyRoad={value:values};
    if(sand){
      const header='varying float vRoadHalfWidth;\n';
      shader.vertexShader=header+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvRoadHalfWidth=abs(uv.x)*8.0;');
      shader.fragmentShader=header+shader.fragmentShader;
    }
    shader.fragmentShader='uniform vec4 uRallyRoad;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',sand?wheelWear+sandBanks:wheelWear)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-roadWear*uRallyRoad.z+roadPatch*.038,.14,1.0);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        #ifdef USE_NORMALMAP_TANGENTSPACE
          float rutSlope=sign(roadM.x-.51*roadSweep)*sign(tireX)*tireLip*tireFade;
          float rutNormal=rutSlope*uRallyRoad.y;
          ${sand?'rutNormal+=sign(roadM.x)*sandLip*.22;':''}
          normal=normalize(normal-tbn[0]*rutNormal);
        #endif`);
  };
  material.customProgramCacheKey=()=>sand?'rally-road-v1-sand':'rally-road-v1';
  // Only the original gets this listener. LocalOcclusion variants share both
  // textures and may be discarded independently during a quality change.
  function release(){
    material.removeEventListener('dispose',release);
    map.dispose();normalMap.dispose();
  }
  material.addEventListener('dispose',release);
  return material;
}
