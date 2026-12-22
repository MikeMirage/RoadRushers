import {forestWeather} from './sweden-stage.js';
import { damageEmitter,emitDamage } from './damage-plume.js';
import { SEA } from './rally-water.js';
import { stageType, smoothStep } from './rally-stage.js';
import * as THREE from 'three';

// At full load, 22 emissions of 6 elements per second on sand or 35
// pairs of spray and crystals on compact snow (up to 50 in powder). Keep the oldest visible tail alive.
// Three nearby opponents share this same draw and have a capped rate.
const SMOKE_COUNT = 512;
// Separate short spray from drifting clouds so high speed and replay
// cameras never evict the tail. Both batches share one point draw.
const CONTACT_COUNT = 40;
const POINT_COUNT = SMOKE_COUNT + CONTACT_COUNT;
const TRAIL_COUNT = 2400;
// One emitter per rear tyre. Dust expands in place and heavier stones arc
// outwards. Each particle keeps its own tint when the car crosses a seam.
const ROOST = {
  sand: ['#ffcf90','#c4773d',3.68,.86],
  dirt: ['#edb278','#884823',1.04,.28],
  gravel: ['#d7c6a5','#615342',.8,.20],
  mud: ['#94522b','#411f0b',.43,.126],
  water: ['#ddfbff','#88ddeb',1.18,.55],
  ice: ['#e0f9ff','#acf0ff',1.2,.36],
};
for(const p of Object.values(ROOST)){p[0]=new THREE.Color(p[0]);p[1]=new THREE.Color(p[1]);}
const smokeColor=new THREE.Color('#bdc3b7');


// A two-by-two atlas of puff volumes for the two rear tyres. Bake once on
// the first drift, snow or sand emission. RG holds the front normal, B is the height of the lobe and A its
// integrated opacity. Light stays in world space as each puff rotates.
let plumeMap;
function cloudVolume(){
  if(plumeMap)return plumeMap;
  const n=64,edge=2*n,pixels=new Uint8Array(edge*edge*4);
  const height=new Float32Array(n*n);
  for(let tile=0;tile<4;tile++){
    height.fill(0);
    // Smoothly merge a large core, rolling lobes and smaller wisps.
    for(let l=0;l<15;l++){
      const theta=l*2.4+tile*1.8;
      const reach=l===0?0:l<8?.365+.076*Math.sin(theta*7):.49+.086*Math.cos(theta*5);
      const radius=l===0?.61:l<8?.35+.06*Math.cos(theta*4):.21+.048*Math.sin(theta*3);
      const cx=(1+reach*Math.sin(theta))*n/2,cy=(1+reach*Math.cos(theta))*n/2;
      const r=radius*n/2;
      for(let y=Math.floor(cy-r);y<=cy+r;y++)for(let x=Math.floor(cx-r);x<=cx+r;x++){
        const d=1-((x-cx)**2+(y-cy)**2)/(r*r);
        if(d<=0)continue;
        const i=y*n+x,h=(.33+radius)*d*(1.42-.42*d);
        const blend=Math.max(0,1-Math.abs(height[i]-h)/.31);
        height[i]=Math.max(h,height[i])+.0775*blend*blend;
      }
    }
    for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
      const k=y*n+x,h=height[k];
      const dx=(height[k-1]-height[k+1])*5,dy=(height[k-n]-height[k+n])*5;
      const s=127/Math.sqrt(dx*dx+dy*dy+1);
      const i=((y+(tile>>1)*n)*edge+x+(tile&1)*n)*4;
      pixels[i]=128+dx*s; pixels[i+1]=128+dy*s;
      pixels[i+2]=Math.min(255,h*255);
      pixels[i+3]=255*(1-Math.exp(-h*h*7.4));
    }
  }
  plumeMap=new THREE.DataTexture(pixels,edge,edge);
  plumeMap.name='sand-plume-normal-height-density';
  plumeMap.generateMipmaps=true;
  plumeMap.minFilter=THREE.LinearMipmapLinearFilter;
  plumeMap.magFilter=THREE.LinearFilter;
  plumeMap.needsUpdate=true;
  return plumeMap;
}

const dustShading=`
  vec2 q=gl_PointCoord-.5;
  if(vCloud.w< -1.5){
    // Fine water filaments follow the projected velocity at the contact.
    vec2 uv=vec2(dot(q,vCloud.xy),dot(q,vec2(-vCloud.y,vCloud.x)));
    float streak=1.-smoothstep(.08,.46,length(uv*vec2(1.,7.)));
    float beads=1.-smoothstep(.012,.055,min(length(uv-vec2(.14,.15)),length(uv+vec2(.18,.13))));
    diffuseColor.a*=max(streak,beads*.87);
  }else if(vCloud.w<0.){
    // Velocity-aligned hot core and a soft amber halo, in the same draw.
    vec2 streak=vec2(dot(q,vCloud.xy),dot(q,vec2(-vCloud.y,vCloud.x)));
    float core=1.-smoothstep(.07,.46,length(streak*vec2(1.,5.)));
    float glow=1.-smoothstep(.04,.5,length(streak*vec2(1.,2.1)));
    diffuseColor.rgb*=mix(vec3(.6,.22,.1),vec3(1.,1.7,5.),core);
    diffuseColor.a*=max(core,.85*glow);
  }else if(vCloud.w>0.){
    mat2 spin=mat2(vCloud.x,vCloud.y,-vCloud.y,vCloud.x);
    float tile=mod(vCloud.w-1.,4.);
    vec2 offset=vec2(mod(tile,2.),floor(tile*.5));
    vec2 st=spin*q;
    vec4 lobe=texture2D(dustVolume,(clamp(st,vec2(-.48),vec2(.48))+.5+offset)*.5);
    vec2 n=lobe.rg*2.-1.;
    vec3 normal=vec3(n,sqrt(max(0.,1.-dot(n,n))));
    vec3 key=vec3(spin*vSun.xy,vSun.z);
    float sun=smoothstep(-.54,1.,dot(normal,key));
    float elevation=smoothstep(.08,.83,lobe.b);
    float scatter=clamp(.54*sun+.335*elevation+.59*dot(q,vSun.xy)-.31*q.y,0.,1.);
    vec3 clay=vec3(.27,.066,.026);
    vec3 lit=vec3(1.61,.484,.096);
    vec3 front=mix(clay,lit,scatter)+vec3(.21,.091,.022)*sun*sun;
    // Project an offset penumbra beneath the airborne dust. Composite both
    // layers here so there is no second terrain pass or screen-space blur.
    float shade=(1.-smoothstep(.035,.36,length(q+vSun.xy*.129-vec2(0.,.078))))*.56;
    vec3 shadow=vec3(.154,.041,.024);
    if(vCloud.w>4.){
      // Snow catches crisp skylight whereas the soot plume stays neutral.
      bool snow=vCloud.w<=8.;
      shadow=snow?vec3(.18,.32,.62):vec3(.055,.063,.091);
      vec3 fill=snow?vec3(.43,.61,.95):vec3(.19,.215,.269);
      vec3 sky=snow?vec3(1.59,1.84,2.05):vec3(1.01,.985,.943);
      front=mix(fill,sky,scatter)+.15*pow(sun,4.);
      if(snow){
        // Grade live particles, including the short spray under each tyre.
        // A weak bounce at birth dies out before the powder lifts away.
        float nearTyre=1.-smoothstep(.0,.26,vCloud.z);
        vec3 sheen=snowLightTint+.024*nearTyre*(1.-min(1.,snowLightTint.r));
        front*=sheen*mix(vec3(.39,.57,.86),vec3(1.),vSunlight);
        shadow*=snowLightTint;
      }
      shade*=snow?.33:.46;
    }else{
      // The colour attribute carries the linear albedo sampled at birth.
      // Divide out the reference sand used to author the scattering ramp.
      vec3 scale=1./vec3(1.113,.370,.087);
      front=mix(front*vec3(.265,.315,.66)+vec3(.023,.023,.141),front,vSunlight)*scale;
      shadow*=scale;
      shade*=mix(.23,1.,vSunlight);
    }
    // Interleave a second drifting lobe with the first. Use optical
    // thickness instead of hard sprite alpha. Successive source-over
    // layers multiply transmittance even where the tyre plumes overlap.
    if(vCloud.w<=4.){
      vec2 curl=vec2(st.y,-st.x)*1.18+vec2(.084,-.064)+n*.036+.06*vCloud.z;
      vec4 wisps=texture2D(dustVolume,(clamp(curl,vec2(-.48),vec2(.48))+.5+1.-offset)*.5);
      float body=1.-smoothstep(.025,.51,length(q));
      float mass=body*(.49+.32*lobe.b+.36*wisps.b);
      float backlit=clamp(.58+dot(q,vSun.xy)-q.y*.28,0.,1.);
      float glow=(1.-body)*backlit*(1.-.54*vCover);
      vec3 rim=vec3(1.82,.76,.23)*mix(vec3(.29,.32,.63),vec3(1.),vSunlight);
      front=mix(front,rim/vec3(1.113,.370,.087),.39*glow);
      front*=mix(vec3(1.),vec3(.74,.56,.55),vCover*(.79-.27*backlit));
      float thickness=mass*(1.48+.48*vCover)+.13*wisps.a*body;
      float tail=1.-smoothstep(.0,.51,length(q+vSun.xy*.077-vec2(0.,.052)));
      float ambient=tail*tail*(1.-smoothstep(.08,.46,vCloud.z))*.29;
      diffuseColor.rgb=mix(shadow,front,thickness/max(.001,thickness+ambient*.43));
      diffuseColor.a=1.-exp(-diffuseColor.a*(thickness+ambient));
    }else{
    shade*=1.-smoothstep(.12,.7,vCloud.z);
    float density=mix(lobe.a,1.-smoothstep(.0,.47,length(q)),.14+.51*vCloud.z);
    density*=1.-smoothstep(.385,.5,length(q));
    float a=density+shade*(1.-density);
    diffuseColor.rgb=mix(shadow,front,density/max(a,.001));
    diffuseColor.a*=a;
    }
  }else{
    #include <map_particle_fragment>
    diffuseColor.rgb*=mix(vec3(.26,.31,.66),vec3(1.),vSunlight);
    diffuseColor.a*=1.-smoothstep(.1,.5,length(q));
  }`;

// One draw for all smoke, pebbles and sand, with no per-frame sorting. The
// index orders both rings by age, with the short wheel spray on top.
// The scene sun already owns a PCF depth texture. Sample a small footprint
// per point at its current 3D position, not per pixel or at the car centre.
const dustShadow=`
  #if defined(PRL_DUST_SUN) && defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
    uniform highp sampler2DShadow dustDepth;
    uniform mat4 dustProjection;
    uniform float dustStrength;
    float visibility(vec3 centre,float radius){
      vec3 uvw=(dustProjection*vec4(centre,1.)).xyz;
      if(any(lessThan(uvw,vec3(.01)))||any(greaterThan(uvw,vec3(.99))))return 1.;
      vec3 dx=dustProjection[0].xyz*radius;
      vec3 dz=dustProjection[2].xyz*radius;
      uvw.z-=.00018;
      float light=texture(dustDepth,uvw)*.36+.16*(
        texture(dustDepth,uvw+dx)+texture(dustDepth,uvw-dx)+
        texture(dustDepth,uvw+dz)+texture(dustDepth,uvw-dz));
      return mix(1.,light,dustStrength);
    }
  #endif
`;

function particleMaterial(texture,volume,sun,shading,snowTint){
  const material=new THREE.PointsMaterial({map:texture,vertexColors:true,size:1,transparent:true,depthWrite:false});
  if(shading)material.defines={PRL_DUST_SUN:1};
  material.onBeforeCompile=shader=>{
    if(shading)Object.assign(shader.uniforms,shading);
    shader.uniforms.dustVolume=volume;
    shader.uniforms.dustSun={value:sun};
    shader.uniforms.snowLightTint=snowTint;
    const vars='varying float vCover; varying float vSunlight; varying vec4 vCloud; varying vec3 vSun; varying float vOpacity;\n';
    shader.vertexShader=vars+dustShadow+`
      uniform vec3 dustSun;
      attribute float aCover;
      attribute vec2 aDust;
      attribute float aOpacity;
      attribute float aSize;
    `+shader.vertexShader.replace('gl_PointSize = size;',`
      // Expired puffs keep their final size in the age-ordered ring.
      // Clip their centres before rasterizing those transparent squares.
      if(aOpacity==0.){
        gl_Position=vec4(2.,2.,2.,1.);
        gl_PointSize=1.;
        return;
      }
      gl_PointSize=size*aSize;
      vOpacity=aOpacity;
      vCover=aCover;
      vSunlight=1.;
      #if defined(PRL_DUST_SUN) && defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
        if(aDust.x>=-1. && aDust.x!=0. && aDust.x<16.)
          vSunlight=visibility(position,clamp(aSize*.175,.064,.84));
      #endif
      vCloud=vec4(0.);
      vSun=vec3(0.);
      if(aDust.x>=32.){
        vec3 flight=mat3(viewMatrix)*vec3(sin(aDust.y),aDust.x-32.,cos(aDust.y));
        vCloud=vec4(normalize(flight.xy*vec2(1.,-1.)+vec2(.0001,0.)),0.,-2.);
      }else if(aDust.x < -1.5){
        vec3 flight=mat3(viewMatrix)*vec3(sin(aDust.y),-aDust.x-2.,cos(aDust.y));
        vCloud=vec4(normalize(flight.xy*vec2(1.,-1.)+vec2(.0001,0.)),0.,-1.);
      }else if(aDust.x>0.){
        float seed=mod(aDust.x,8.);
        float angle=seed+sign(sin(seed*4.))*1.28*aDust.y;
        vCloud=vec4(cos(angle),sin(angle),aDust.y,1.+mod(floor(seed*2.),4.)+4.*floor(aDust.x/8.));
        // Blend the moving sun with soft overhead fill so the volume
        // keeps modelling even when the camera faces directly down-light.
        vec3 key=normalize(mat3(viewMatrix)*dustSun);
        vSun=normalize(key*vec3(.85,-.61,.42)+vec3(-.1,-.51,.275));
        // Keep the front face above the ground at shallow camera angles.
        vec4 front=projectionMatrix*vec4(mvPosition.xyz+vec3(0.,0.,min(.95,aSize*.19)),1.);
        gl_Position.z=front.z*gl_Position.w/front.w;
      }`);
    shader.fragmentShader=vars+'uniform sampler2D dustVolume; uniform vec3 snowLightTint;\n'+shader.fragmentShader
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor=vec4(diffuse,opacity*vOpacity);')
      .replace('#include <map_particle_fragment>',dustShading);
  };
  return material;
}

/** Pooled tire marks and smoke, using the smoke sprite from the original kit. */
export class DriftEffects {
  constructor(scene,texture = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}sprites/smoke.png`),shadow=null) {
    this.trailPositions = new Float32Array(TRAIL_COUNT * 18);
    this.trailGeometry = new THREE.BufferGeometry();
    this.trailGeometry.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3).setUsage(THREE.DynamicDrawUsage));
    this.trailGeometry.setDrawRange(0, 0);
    this.trails = new THREE.Mesh(this.trailGeometry, new THREE.MeshBasicMaterial({
      transparent:true,side:THREE.DoubleSide,forceSinglePass:true,depthWrite:false
    }));
    this.powder={value:0};
    this.frost={value:0};
    this.snowTint={value:new THREE.Color()};
    // A single draw can span dry pavement, a sandy verge and the next
    // stretch of pavement. Archive the ink, shoulder and opacity per mark.
    this.ink=0;this.inkAlpha=97;
    const palette=[0x251e19,0xbf692e,0xd7eff0,0x6599c3].map(rgb=>new THREE.Color(rgb));
    const prints=new THREE.BufferAttribute(new Uint8Array(TRAIL_COUNT*6*4),4).setUsage(THREE.DynamicDrawUsage);
    this.trailGeometry.setAttribute('aPrint',prints);
    this.trails.material.onBeforeCompile=shader=>{
      shader.uniforms.tyreInk={value:palette};
      shader.uniforms.snowLightTint=this.snowTint;
      const vary='varying vec4 vInk,vTrack;\n';
      shader.vertexShader=vary+'attribute vec4 aPrint; uniform vec3 tyreInk[4];\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        int id=gl_VertexID%6;
        float across=id==2||id==3||id==5?1.:-1.;
        vInk=vec4(tyreInk[int(aPrint.x)],aPrint.z/255.);
        vTrack=vec4(across,aPrint.y,float(aPrint.x==1.),aPrint.w);`);
      shader.fragmentShader=vary+'uniform vec3 snowLightTint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float x=abs(vTrack.x),shoulder=vTrack.y,sand=vTrack.z,snow=vTrack.w;
        float loose=max(snow,max(sand,shoulder));
        diffuseColor*=vInk;
        diffuseColor.a*=(1.-loose*smoothstep(.12,1.,x))*(1.+(.76+.54*sand)*shoulder);
        // Keep the compacted bed dark. A narrow, softer lip catches light
        // in loose material, without cutting the terrain or changing grip.
        vec3 crest=mix(vec3(.82,.59,.31),vec3(1.,1.12,1.22),snow);
        float lip=mix(sand*shoulder*smoothstep(.52,.78,x)*.24,smoothstep(.36,.73,x)*.86,snow);
        diffuseColor.rgb=mix(diffuseColor.rgb,crest,lip)*mix(vec3(1.),snowLightTint,snow);
      `);
    };
    this.trails.frustumCulled = false;
    scene.add(this.trails);

    this.positions = new Float32Array(POINT_COUNT * 3);
    this.colors = new Float32Array(POINT_COUNT * 3);
    this.opacities = new Float32Array(POINT_COUNT);
    this.sizes = new Float32Array(POINT_COUNT);
    this.dust=new Float32Array(POINT_COUNT*2);
    this.nextDust=this.dustRandom.bind(this);
    // Keep the long trail's noise independent of the wheel spray rate.
    this.nextSpray=()=>{
      this.spraySeed=(Math.imul(this.spraySeed,1664525)+1013904223)>>>0;
      return this.spraySeed/4294967296;
    };
    const geometry = new THREE.BufferGeometry();
    this.cover=new Float32Array(POINT_COUNT);
    geometry.setAttribute('aCover',new THREE.BufferAttribute(this.cover,1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aDust',new THREE.BufferAttribute(this.dust,2).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aOpacity', new THREE.BufferAttribute(this.opacities, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(POINT_COUNT),1).setUsage(THREE.DynamicDrawUsage));
    this.volume={value:null};
    this.sun=new THREE.Vector3(47,69,84);
    this.tint=new THREE.Color();
    this.grain=new THREE.Color();
    const shading=shadow&&{dustProjection:{value:shadow.matrix},dustDepth:{value:null},dustStrength:{value:0}};
    const material=particleMaterial(texture,this.volume,this.sun,shading,this.snowTint);
    this.smoke = new THREE.Points(geometry, material);
    if(shadow)this.smoke.onBeforeRender=()=>{
      // Shadow targets may be reallocated when the quality level changes.
      shading.dustDepth.value=shadow.map?.depthTexture;
      shading.dustStrength.value=shading.dustDepth.value?shadow.intensity:0;
    };
    this.smoke.frustumCulled = false;
    scene.add(this.smoke);
    this.particles = Array.from({ length: SMOKE_COUNT }, () => ({ life: 0, vx: 0, vz: 0, vy: 0, size: 0 }));
    this.pool=this.particles.concat(Array.from({length:CONTACT_COUNT},()=>({
      life:0,jet:true,contact:true,cloud:true,core:true,sand:true
    })));
    this.lastTires = [{ x: 0, y:0, z: 0 }, { x: 0, y:0, z: 0 }];
    this.tires = [{ x: 0, y:0, z: 0 }, { x: 0, y:0, z: 0 }];
    this.waterTracks=Array.from({length:4},()=>({}));
    this.waterPoint=new THREE.Vector3();
    this.reset();
  }

  bind(model) {
    this.damage=damageEmitter(model);
    const left=model.sockets?.['trail-rear-left']?.position;
    this.rearOffset=left?-left.z:.77;this.halfTrack=left?Math.abs(left.x):.57;
    this.wheelbase=model.group?.userData?.wheelbase??model.root?.userData?.wheelbase??2*this.rearOffset;
    this.reset();
  }

  bindFleet(fleet) {
    this.followers=[];
    if(!fleet||fleet.session.interaction==='ghost')return;
    for(const group of fleet.fleets??[fleet]){
      const left=group.source.sockets?.['trail-rear-left']?.position;
      const track=left?Math.abs(left.x):.62,rear=left?-left.z:.87;
      for(const rival of group.session.rivals){
        this.followers.push({rival,track,rear,time:0,point:new THREE.Vector3(),damage:damageEmitter(group.source)});
      }
    }
    this.nearby=[];
  }

  // A hint of the opponent's wake sells relative speed. Use the same atlas
  // and draw as the player's cloud, at most three sources and no skid marks.
  emitFleet(dt,drive,loose,alpha){
    if(!this.followers?.length)return;
    const near=this.nearby;
    near.length=0;
    for(const item of this.followers){
      const r=item.rival.replayPose??item.rival.livePose??item.rival.drive;
      if(r.offStage)continue;
      const distance=(drive.x-r.x)**2+(drive.z-r.z)**2;
      if(distance>38*38||r.respawned||!r.wear&&(r.speed<3||!r.grounded||!this.forestProbe&&!loose&&r.slip<.21))continue;
      item.distance=distance;
      let j=near.length;
      while(j&&near[j-1].distance>distance)j--;
      if(j<3){near.splice(j,0,item);if(near.length>3)near.length=3;}
    }
    for(const item of near){
      const r=item.rival.replayPose??item.rival.livePose??item.rival.drive.interpolated(alpha);
      if(r.wear)emitDamage(this,item.damage,r,dt,.32);
      item.time-=dt;
      if(item.time>0||r.speed<3||!r.grounded)continue;
      if(this.forestProbe){
        // On a split the opponent can be on a different surface.
        if(r.wood)continue;
        loose=ROOST[r.forestSurface];
      }
      if(!this.forestProbe&&!loose&&r.slip<.21)continue;
      if(r.roadSupported===false)continue;
      if(this.onTimber?.(r.x,r.z)||r.sink||r.rollover)continue;
      const speed=Math.min(1,r.speed/20),fx=Math.sin(r.heading),fz=Math.cos(r.heading);
      item.time=Math.max(0,item.time+1/(8+8*speed));
      for(let side=-1;side<=1;side+=2){
        const p=item.point.set(r.x+fz*item.track*side-fx*item.rear,r.y+.09,r.z-fx*item.track*side-fz*item.rear);
        const ground=this.forestProbe?.(p.x,p.z);
        const material=ground?.pool?ROOST.water:ground?.surface?ROOST[ground.surface]:loose;
        if(ground?.wood||!material&&r.slip<.21)continue;
        const puff=this.particles[this.smokeIndex%SMOKE_COUNT];
        if(ground?.pool&&r.speed>4)
          this.forestProbe.kick?.(p,fx,fz,side,speed*.48,r.speed,0);
        this.emit(p,p,0,fx,fz,side,speed,material,false,false,r.slip,(r.powder||0)*.65);
        puff.opacity*=.39;puff.size*=.79;
      }
    }
  }

  reset() {
    this.forestProbe?.clearWater?.();
    this.surface=null;
    this.waterReady=false;
    this.damage?.step.fill(0);
    for(const entry of this.followers??[]){entry.time=0;entry.damage.step.fill(0);}
    this.lastRockStrike=null;this.lastBodyHit=null;
    this.emitted=false;this.trailIndex = 0; this.smokeIndex = 0; this.emitTime = 0; this.hasLastTires = false; this.activeCount = 0;
    this.trailGeometry.setDrawRange(0, 0);
    this.opacities.fill(0); this.sizes.fill(0);this.dust.fill(0);this.dustSeed=82465;this.scrapeTime=0;
    this.smoke.geometry.attributes.aOpacity.needsUpdate = true;
    this.smoke.geometry.attributes.aSize.needsUpdate = true;
    this.pool.forEach(p => { p.life = 0; });
    this.contactIndex=0;
    this.spraySeed=57031;
    this.orderStart=-1;
    for(const t of this.tires)t.phase=0;
    this.smoke.geometry.setDrawRange(0,0);
    this.smoke.visible = false;
  }

  lightSnow(sun,sky){
    // Normalise the linear key + sky irradiance against the daytime fjord.
    // Changes in the lighting panel also affect particles already in flight.
    const k=sun.intensity*.59,h=sky.intensity*.67;
    const channel=(a,b,white)=>Math.min(1.45,.012+Math.pow((k*a+h*b)/white,1.39));
    this.snowTint.value.setRGB(channel(sun.color.r,sky.color.r,2.49),
      channel(sun.color.g,sky.color.g,2.64),channel(sun.color.b,sky.color.b,3.0));
  }

  // Sweep all four wheel paths, including the portion between rendered
  // frames. Rate is per metre, with an immediate burst at the wet edge.
  splash(dt,drive,fx,fz,touching){
    if(!touching||drive.rollover||drive.inWater){this.waterReady=false;return;}
    const at=this.forestProbe,span=this.wheelbase??1.54;
    const speed=Math.abs(this.spraySpeed),slip=Math.min(1,Math.abs(drive.slip||0)*3.5);
    for(let i=0;i<4;i++){
      const t=this.tires[i%2],side=i%2?1:-1,front=i>=2;
      const x=t.x+(front?fx*span:0),z=t.z+(front?fz*span:0);
      const prev=this.waterTracks[i];
      const dist=this.waterReady?Math.hypot(x-prev.x,z-prev.z):0;
      if(!this.waterReady||dist>Math.min(6,speed*dt*2+1.5)||speed<1.2){
        prev.wet=false;prev.travel=0;
      }else if(dist>.001){
        const count=Math.min(18,Math.ceil(dist/.34));
        for(let j=1;j<=count;j++){
          const back=1-j/count,px=x+(prev.x-x)*back,pz=z+(prev.z-z)*back;
          const g=!front&&j===count?t.ground:at(px,pz);
          if(!g?.pool||g.wood){prev.wet=false;prev.travel=0;continue;}
          const entry=!prev.wet;
          prev.wet=true;prev.travel+=dist/count;
          if(!entry&&prev.travel<.93)continue;
          prev.travel=entry?0:prev.travel-.93;
          const depth=Math.min(1,Math.sqrt(Math.max(0,g.depth??1)));
          const power=Math.min(1,(speed-1)*.046)*(.58+.42*depth)*(entry?1.26:1)*(front?1:.86)*(1+.23*slip);
          const point=this.waterPoint.set(px,g.height+.035,pz),elapsed=back*dt;
          at.kick?.(point,fx,fz,side,power,speed,elapsed);
          if(power<.09)continue;
          const drops=Math.ceil((entry?14:8)*power);
          for(let k=0;k<=drops;k++){
            const particle=this.particles[this.smokeIndex%SMOKE_COUNT];
            this.emit(point,point,0,fx,fz,side,power,ROOST.water,k>0,false,slip);
            particle.birth=elapsed;
          }
        }
      }
      prev.x=x;prev.z=z;
    }
    this.waterReady=true;
  }

  update(dt, drive, running, surface, config, sun, keyColor, terrainAt, alpha=1) {
    if (!(dt>0)) return;
    dt=Math.min(dt,.1);
    const stage=drive.packed<.5?null:stageType(config);
    this.forestWet=stage==='forest'?forestWeather(drive.forestTime||0,config.japan,config.brasil,drive.progress,config.iceland,config.mallorca).water:null;
    this.forestProbe=stage==='forest'?terrainAt:null;
    this.blackSand=config?.iceland==='arenas';
    this.redClay=!!config?.brasil;
    this.spraySpeed=Math.min(drive.speed,42);
    if(stage==='forest')surface=drive.forestSurface||surface;
    else if(stage)surface=stage==='snow'?'ice':stage;
    const loose=drive.inWater?ROOST.water:ROOST[surface];
    const sand=surface==='sand',snow=stage==='snow';
    const powder=snow&&drive.powder?drive.powder*(1+.36*smoothStep(.15,3,drive.vy||0)):0;
    if(!snow)this.snowTint.value.setRGB(1,1,1);
    this.terrain=sand?terrainAt:null;
    this.onTimber=terrainAt?.onTimber||this.terrain?.onDeck;
    if(sun)this.sun.copy(sun);
    if(sand){
      // Cooler moonlight on the night layouts reaches the suspended grains.
      const cool=keyColor?THREE.MathUtils.clamp((keyColor.b-keyColor.r)*1.6,0,1):0;
      this.tint.setRGB(1-.88*cool,1-.52*cool,1+2.48*cool);
    }
    this.powder.value=sand?1:0;
    this.frost.value=snow?1:0;
    const beach=sand&&this.redClay;
    this.ink=surface==='ice'?(stage?3:2):sand?1:0;
    this.inkAlpha=Math.round(255*(beach?.34:sand?.132:snow?.28:stage?.17:.38));
    if(surface!==this.surface){
      this.surface=surface;
      this.emitTime=0;
    }
    const fx = Math.sin(drive.heading), fz = Math.cos(drive.heading);
    const offset=this.rearOffset??.77,track=this.halfTrack??.57;
    const backX = drive.x - fx * offset, backZ = drive.z - fz * offset;
    const tires = this.tires;
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      tires[i].y=(drive.groundY??drive.y??0)-Math.tan(drive.pitch||0)*offset+Math.tan(drive.roll||0)*side*track+.075
        +((i?drive.wheelRR:drive.wheelRL)||0);
      tires[i].x = backX + fz * side * track; tires[i].z = backZ - fx * side * track;
    }
    if(running)for(const t of tires){
      const sample=stage&&terrainAt?.(t.x,t.z,null,false,t.y);
      t.ground=sample;
      t.wet=!!(drive.inWater||sample&&!sample.wood&&
        (sample.pool||(sample.d>0&&sample.height<=SEA)||terrainAt.puddle?.(t.x,t.z,sample.d)));
      if(t.wet&&sample?.height<SEA)t.y=SEA+.035;
      else if(sand&&sample&&!sample.wood&&Math.abs(sample.height-t.y)<.32)t.y=sample.height+.013;
    }
    const onLooseGround=stage&&drive.offRoad&&!drive.recovering;
    const touching=running&&!this.onTimber?.(backX,backZ)&&!drive.recovering&&!drive.sink&&
      !drive.rollover&&!drive.offStage&&!drive.respawned&&drive.grounded!==false&&drive.roadSupported!==false;
    // The spray and tyre ribbon share a contact history. Never interpolate
    // it across a rescue, a scrub through a replay or a teleport at speed.
    if(this.hasLastTires){
      const step=Math.min(6,Math.abs(drive.speed)*dt*2+1);
      for(let i=0;i<2;i++){
        const a=tires[i],b=this.lastTires[i];
        if(!touching||(a.x-b.x)**2+(a.z-b.z)**2+(a.y-b.y)**2>step*step){
          this.hasLastTires=false;
          this.waterReady=false;
          break;
        }
      }
    }
    if(this.forestProbe&&(!config.japan||config.japan==='pass'))this.splash(dt,drive,fx,fz,touching);
    else this.waterReady=false;
    const sliding=touching&&drive.speed>4&&drive.slip>.18&&(drive.impact||0)<.3;
    const throwing=touching&&loose&&drive.speed>(onLooseGround?.65:2.8);
    const spray=touching&&stage==='forest'&&drive.speed>3&&(tires[0].wet||tires[1].wet);
    const strength=Math.min(1,Math.max(0,(drive.speed-2)/18)+(drive.slip||0)*.6);
    this.trailGeometry.attributes.position.clearUpdateRanges();
    this.trailGeometry.attributes.aPrint.clearUpdateRanges();
    if(running&&sand&&stage){
      const hit=drive.rockStrike;
      if(!drive.recovering&&!drive.inWater){
        if(hit&&this.lastRockStrike!==hit)this.sandBurst(drive,hit);
        const contact=drive.rollover?.hit;
        if(contact&&contact!==this.lastBodyHit)this.sandBurst(drive,null,contact.strength);
        const spin=drive.rollover;
        if(spin&&spin.gap<.12&&(spin.up??Math.cos(spin.angle))<.73){
          const scrape=Math.min(1,(drive.speed+(spin.spinRate??Math.abs(spin.omega))*1.2)/12);
          this.scrapeTime+=dt*scrape;
          if(this.scrapeTime>.078){this.scrapeTime%=.078;this.sandBurst(drive,null,scrape*.64,true);}
        }else this.scrapeTime=0;
      }
      this.lastRockStrike=hit;
      this.lastBodyHit=drive.rollover?.hit;
    }
    if(running&&!drive.hero&&this.followers?.length)this.emitFleet(dt,drive,ROOST[surface],alpha);
    if ((sliding||throwing||spray) && this.hasLastTires) {
      if(sliding||onLooseGround||snow||beach)for(let side=0;side<2;side++){
        if(!tires[side].wet&&!this.lastTires[side].wet)
          this.mark(this.lastTires[side],tires[side],onLooseGround||beach,stage&&terrainAt);
      }
      this.emitTime+=dt;
      const interval=1/(sand?8+strength*14:stage==='forest'?15+Math.min(48,drive.speed*1.3):loose?12+strength*23+powder*11:48);
      while(this.emitTime>=interval){
        this.emitTime-=interval;
        const mix=this.emitTime/dt;
        // Lateral tyre speed breaks up the paired plumes in a slide.
        const drift=Math.min(1,(drive.slip||0)*3.5);
        for(let i=0;i<2;i++){
          const side=i?1:-1;
          if(tires[i].wet){
            if(this.forestProbe&&tires[i].ground?.pool&&!drive.inWater)continue;
            // Never interpolate across a dry bank on entry. Break the
            // leading splash into a fan of short-lived ballistic droplets.
            const prev=this.lastTires[i],entry=!prev.wet;
            const drops=(entry?5:1)+Math.round(3*drift+(spray?strength*4:0));
            for(let j=0;j<=drops;j++)
              this.emit(tires[i],prev,entry?0:Math.min(1,mix),fx,fz,side,strength,ROOST.water,j>0,false,drift);
            continue;
          }
          if(!throwing&&!sliding)continue;
          this.emit(tires[i],this.lastTires[i],Math.min(1,mix),fx,fz,side,strength,loose,false,false,drift,powder);
          if(throwing&&loose===ROOST.sand){
            this.emit(tires[i],this.lastTires[i],Math.min(1,mix),fx,fz,side,strength,loose,false,true,drift);
          }
          if(throwing)this.emit(tires[i],this.lastTires[i],Math.min(1,mix),fx,fz,side,strength,loose,true,false,drift,powder);
          if(loose===ROOST.sand&&this.sandMode!=='classic'&&strength>.32&&
             Math.hypot(tires[i].x-this.lastTires[i].x,tires[i].z-this.lastTires[i].z)>.03){
            // Stagger the fine grit between the large lobes. This remains
            // in the shared draw and dies before the long suspended tail.
            const count=1+Math.floor(this.nextDust()*3);
            for(let n=0;n<count;n++){
              this.emit(tires[i],this.lastTires[i],Math.min(1,mix+this.nextDust()*.58),fx,fz,side,strength,loose,true);
              const grit=this.particles[(this.smokeIndex-1)%SMOKE_COUNT];
              const kick=3+strength*6*this.nextDust();
              grit.vx-=fx*kick;grit.vz-=fz*kick;
              grit.size*=.78;grit.opacity=.83;grit.life=grit.duration*=.62;
            }
          }
        }
      }
    } else this.emitTime=0;
    if(throwing&&(snow||loose===ROOST.sand&&this.sandMode!=='classic')&&this.hasLastTires&&!drive.rollover)
      this.contactSpray(dt,drive.speed,drive.slip||0,fx,fz,snow,powder);
    else for(const t of tires)t.phase=0;
    if (running) {
      for (let i = 0; i < 2; i++) { this.lastTires[i].x = tires[i].x; this.lastTires[i].z = tires[i].z; this.lastTires[i].y=tires[i].y;this.lastTires[i].wet=tires[i].wet; }
      this.hasLastTires = touching;
    }
    if(running&&drive.wear)emitDamage(this,this.damage??=damageEmitter(),drive,dt);
    if (!sliding && !throwing && !this.activeCount && !this.emitted) return;
    this.emitted=false;
    this.activeCount = 0;
    for (let i = 0; i < POINT_COUNT; i++) {
      const p = this.pool[i];
      if (p.life <= 0) continue;
      // Integrate only the elapsed fraction of a new contact puff's frame.
      const elapsed=p.birth??dt;
      p.birth=undefined;
      p.life = Math.max(0, p.life - elapsed);
      if (p.life > 0) this.activeCount++;
      const age = 1 - p.life / p.duration;
      if(p.cloud){
        // Suspended dust, powder and damage smoke drift in the same air.
        // Use the time since birth even on a partial frame. Keep stones,
        // sparks and water droplets on their separate ballistic paths.
        const k=p.jet?(p.core?8.6:6.1):(p.core?2.3:1.66);
        const loss=-Math.expm1(-elapsed*k),travel=loss/k;
        const wx=this.windX??.39,wz=this.windZ??-.18,rise=p.jet?.11:.13;
        const x=p.vx-wx,y=p.vy-rise,z=p.vz-wz;
        this.positions[i*3]+=wx*elapsed+x*travel;
        this.positions[i*3+1]+=rise*elapsed+y*travel;
        this.positions[i*3+2]+=wz*elapsed+z*travel;
        p.vx-=x*loss;p.vy-=y*loss;p.vz-=z*loss;
      }else{
        this.positions[i * 3] += p.vx * elapsed;
        this.positions[i * 3 + 1] += (p.vy-.5*p.gravity*elapsed)*elapsed;
        p.vy-=p.gravity*elapsed;
        this.positions[i * 3 + 2] += p.vz * elapsed;
      }
      this.opacities[i] = p.life > 0 ? (1-age)*p.opacity : 0;
      if(p.cloud){
        const seconds=p.duration-p.life;
        this.dust[2*i+1]=age;
        if(p.contact){
          // A dense low cone opens into the lofted cloud, then dissipates.
          this.sizes[i]=p.size*(.48+1.28*Math.sqrt(age));
          this.opacities[i]=p.opacity*(1-age*age);
          continue;
        }
        const grow=Math.sqrt(1-Math.exp(-seconds*2.1));
        this.sizes[i]=p.size*(p.jet?.16+1.43*grow+.5*age:.29+1.27*grow+.54*age);
        if(p.sand)this.sizes[i]*=1.13;
        if(p.fume)this.sizes[i]+=.25*(1-age);
        const density=p.core?1:.45+.55*Math.exp(-seconds*2.3);
        this.opacities[i]*=density*Math.min(1,(1-age)*2.5)*Math.min(1,seconds*18+(p.fume?.7:0));
      }else this.sizes[i]=p.size*(p.gravity?1:.72+age*2.15);
    }
    if(sand)this.plumeLight();
    for (const attr of Object.values(this.smoke.geometry.attributes)) attr.needsUpdate = true;
    const count=Math.min(this.smokeIndex,SMOKE_COUNT);
    const start=(this.smokeIndex-count)%SMOKE_COUNT;
    const contacts=Math.min(this.contactIndex,CONTACT_COUNT);
    const contactStart=(this.contactIndex-contacts)%CONTACT_COUNT;
    const length=count+contacts;
    if(this.orderStart!==start||this.contactStart!==contactStart||this.orderCount!==count||this.orderLength!==length){
      const index=this.smoke.geometry.index;
      for(let i=0;i<count;i++)index.array[i]=(start+i)%SMOKE_COUNT;
      for(let i=0;i<contacts;i++)index.array[count+i]=SMOKE_COUNT+(contactStart+i)%CONTACT_COUNT;
      index.needsUpdate=true;
      this.orderStart=start;this.contactStart=contactStart;
      this.orderCount=count;this.orderLength=length;
      this.smoke.geometry.setDrawRange(0,length);
    }
    this.smoke.visible = this.activeCount > 0;
  }

  mark(a, b, offRoad=false, terrainAt=null) {
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    if (length < 0.005 || length > 3) return;
    const width=offRoad?.205:this.powder.value?.245:this.frost.value?.174:.11;
    const nx = -dz / length * width, nz = dx / length * width;
    const offset = this.trailIndex % TRAIL_COUNT * 18;
    this.trailPositions.set([
      a.x - nx, a.y, a.z - nz, b.x - nx, b.y, b.z - nz, a.x + nx, a.y, a.z + nz,
      a.x + nx, a.y, a.z + nz, b.x - nx, b.y, b.z - nz, b.x + nx, b.y, b.z + nz,
    ], offset);
    const prints=this.trailGeometry.attributes.aPrint;
    for(let i=0;i<6;i++)prints.setXYZW(offset/3+i,this.ink,offRoad?1:0,this.inkAlpha,this.frost.value);
    prints.addUpdateRange(offset/3*4,24);prints.needsUpdate=true;
    // Conform both edges independently. The rear axle can span the bank
    // when the car returns at a shallow angle.
    if(terrainAt)for(let i=offset;i<offset+18;i+=3){
      const p=this.trailPositions;
      p[i+1]=terrainAt(p[i],p[i+2],null,false,p[i+1]).height+.034;
    }
    this.trailIndex++;
    this.trailGeometry.attributes.position.needsUpdate = true;
    this.trailGeometry.attributes.position.addUpdateRange(offset, 18);
    this.trailGeometry.setDrawRange(0, Math.min(TRAIL_COUNT, this.trailIndex) * 6);
  }

  // The long-lived plume is clocked in seconds. At 130 km/h that leaves
  // over 1.6 m between births. Fill just the first few metres by distance,
  // interpolating the actual two wheel paths, including during a powerslide.
  contactSpray(dt,speed,slip,fx,fz,snow,powder=0){
    const load=smoothStep(11-6*powder,38-13*powder,speed),step=.55-.29*load;
    for(let wheel=0;wheel<2;wheel++){
      const t=this.tires[wheel],prev=this.lastTires[wheel];
      const dx=t.x-prev.x,dz=t.z-prev.z,length=Math.hypot(dx,dz);
      if(!load||t.wet||prev.wet||length>speed*dt*1.8+.6){
        t.phase=0;
        continue;
      }
      if(length<.0001)continue;
      // Fractional phase survives changes of speed and refresh rate.
      const steps=length/step;
      t.phase=(t.phase||0)+steps;
      if(t.phase<1)continue;
      if(snow)this.grain.setRGB(.86,.96,1.08);
      else{
        this.grain.setRGB(1.113,.370,.087);
        this.terrain?.(t.x,t.z,this.grain);
        this.grain.multiply(this.tint);
      }
      const side=wheel?1:-1,drift=Math.min(1,slip*3.5);
      while(t.phase>=1){
        t.phase-=1;
        const mix=t.phase/steps;
        const i=SMOKE_COUNT+this.contactIndex++%CONTACT_COUNT,k=i*3;
        const p=this.pool[i],random=this.nextSpray;
        // Wake suction pulls some of the spray back into the centre.
        const fan=side*((random()-.56)*(2.6+3*load+3*drift)+(snow?1.25+powder*1.68:-1.24)*load);
        const kick=1.2+random()*3.5,scatter=(random()-.5)*.23;
        const wake=.15+random()*.06;
        this.positions[k]=t.x-dx*mix-fx*wake+fz*scatter;
        this.positions[k+1]=t.y+(prev.y-t.y)*mix+.08;
        this.positions[k+2]=t.z-dz*mix-fz*wake-fx*scatter;
        p.vx=fz*fan-fx*kick;
        p.vz=-fx*fan-fz*kick;
        p.vy=1.5+random()*2.35+2.37*powder;
        p.size=(1.19+.77*random())*(.89+.28*load+.16*drift+.34*powder);
        p.sand=!snow;
        p.opacity=load*((snow?.47:.63)+.28*random());
        p.life=p.duration=Math.min(.22,(3.8+1.15*random())/speed);
        p.birth=dt*mix;
        this.dust[2*i]=(snow?8:0)+.1+random()*6;
        this.grain.toArray(this.colors,k);
      }
    }
    if(this.contactIndex&&!this.volume.value)this.volume.value=cloudVolume();
  }

  // A bounded neighbourhood in the emission ring approximates optical
  // depth along the sun ray. Only nearby, sunward dust can occlude a puff.
  // No depth copy or second pass, including the low-power mobile renderer.
  plumeLight(){
    const sun=this.sun,inv=1/(sun.length()||1),sx=sun.x*inv,sy=sun.y*inv,sz=sun.z*inv;
    const p=this.positions,rad=this.sizes;
    for(let i=0;i<POINT_COUNT;i++){
      this.cover[i]=0;
      if(!this.pool[i].sand||!this.opacities[i])continue;
      const start=i<SMOKE_COUNT?0:SMOKE_COUNT,n=start?CONTACT_COUNT:SMOKE_COUNT;
      let depth=0;
      for(let offset=-9;offset<=9;offset+=2){
        const j=start+(i-start+offset+n)%n;
        if(!this.pool[j].sand||!this.opacities[j])continue;
        const x=p[3*j]-p[3*i],y=p[3*j+1]-p[3*i+1],z=p[3*j+2]-p[3*i+2];
        const distance=x*x+y*y+z*z;
        const along=x*sx+y*sy+z*sz;
        const r=.33*rad[j]+.145*rad[i];
        if(along<-.35*r||distance>r*r*4)continue;
        const overlap=1-(distance-.79*along*along)/(r*r);
        if(overlap>0)depth+=overlap*this.opacities[j]*Math.min(1,.48+along/r);
      }
      this.cover[i]=Math.min(1,depth*.62);
    }
  }

  dustRandom(){
    this.dustSeed=(Math.imul(this.dustSeed,1664525)+1013904223)>>>0;
    return this.dustSeed/4294967296;
  }

  // Reuse the existing dust pool. Fan sand away from the contact patch
  // on impact. A side or roof strike lifts a low, bilateral puff.
  sandBurst(drive,hit,power=hit?.strength,scrape=false){
    const strength=Math.min(1,power);
    const fx=hit?.nx??Math.sin(drive.heading),fz=hit?.nz??Math.cos(drive.heading);
    const at={x:hit?.x??drive.x,y:drive.groundY??drive.y??0,z:hit?.z??drive.z};
    const count=scrape?7:6+Math.floor(strength*(hit?21:34));
    for(let i=0;i<count;i++){
      const side=i%2?1:-1,stone=i%3===0;
      const angle=hit?(this.nextDust()-.5)*2.3:side*(1.16+this.nextDust()*.91);
      const c=Math.cos(angle),s=Math.sin(angle),ax=fx*c+fz*s,az=fz*c-fx*s;
      const index=this.smokeIndex%SMOKE_COUNT;
      this.emit(at,at,0,ax,az,side,strength,ROOST.sand,stone,i%2===0);
      const p=this.particles[index];
      const kick=(stone?3.6:1.5)*(strength+.27+this.nextDust()*.66);
      p.vx=-ax*kick;p.vz=-az*kick;
      if(!hit)p.vy*=scrape?.72:1.26;
      if(stone)p.life=p.duration=2*p.vy/p.gravity;
      else {
        p.size*=scrape?.96:1.18;p.opacity*=scrape?.63:.86;
        p.vx+=drive.vx*.16||0;p.vz+=drive.vz*.16||0;
      }
    }
  }

  emit(tire,prev,mix,fx,fz,side,strength,loose,stone,inner=false,drift=0,powder=0){
    this.emitted=true;
    const i=this.smokeIndex++%SMOKE_COUNT, index=i*3, p=this.particles[i];
    const sand=loose===ROOST.sand;
    const snow=loose===ROOST.ice;
    const forest=this.forestWet!=null&&!!loose&&!sand;
    const rand=sand||snow||!loose||forest?this.nextDust:Math.random;
    p.fume=false;
    p.sand=sand&&!stone;
    p.jet=p.sand&&this.sandMode!=='classic';
    p.water=loose===ROOST.water;
    p.cloud=(sand||snow||forest||!loose)&&!stone;
    p.core=inner;
    if(p.cloud&&!this.volume.value)this.volume.value=cloudVolume();
    this.dust[2*i]=p.cloud?(sand?0:snow?8:16)+.1+rand()*6:sand?-1:0;
    this.dust[2*i+1]=0;
    const spread=p.sand?side*(inner?-.67-rand()*1.56:-.15+rand()*1.97)*(.33+strength+.83*drift):
      side*(stone?1.2+rand()*2.4:.3+rand()*1.2)*(.55+strength);
    const speed=stone?2.5+rand()*4.5:loose?.45+rand()*1.5:-.75;
    const wake=p.sand?(p.jet?.07+.13*rand():.36+.64*rand()):0;
    const jitter=p.sand?.31+.18*drift:.16;
    this.positions[index]=tire.x+(prev.x-tire.x)*mix+(rand()-.5)*jitter-fx*wake;
    this.positions[index+1]=tire.y+(prev.y-tire.y)*mix+.08;
    this.positions[index+2]=tire.z+(prev.z-tire.z)*mix+(rand()-.5)*jitter-fz*wake;
    const color=loose?loose[stone&&rand()>.3?1:0]:smokeColor;
    color.toArray(this.colors,index);
    p.vx=fz*spread-fx*speed;
    p.vz=-fx*spread-fz*speed;
    p.vy=stone?1.1+rand()*2.4:.48+rand()*.68;
    p.gravity=stone?12:0;
    p.life=p.duration=stone?p.vy/6:loose?.62+rand()*.4:1.25;
    p.size=stone?.12+rand()*.24:loose?loose[2]*(.64+rand()*.56)*(.45+.72*strength):.9+rand()*.4;
    p.opacity=stone?.94:loose?loose[3]*(.36+.72*strength):.2;
    if(sand){
      this.grain.setRGB(1.113,.370,.087);
      // Sample under the interpolated contact patch before wake/jitter.
      this.terrain?.(tire.x+(prev.x-tire.x)*mix,tire.z+(prev.z-tire.z)*mix,this.grain);
      this.grain.multiply(this.tint);
    }
    if(forest){
      // Use the same textured density atlas as smoke. Wet dirt settles
      // quickly, while the mist from a puddle fans out well beyond the tyre.
      if(this.blackSand&&!p.water)this.grain.setRGB(.086,.094,.116).toArray(this.colors,index);
      const wet=this.forestWet,fan=side*(.38+rand())*strength*(p.water?8.6:3.15);
      // Water is pushed outwards and retains some forward speed.
      const jet=p.water?-this.spraySpeed*(.16+rand()*.56):strength*(3+rand()*4);
      p.vx+=fz*fan-fx*jet;p.vz-=fx*fan+fz*jet;
      if(stone){
        p.vy*=p.water?.38+strength*1.14:.88;
        p.gravity=15;p.life=p.duration=2*p.vy/p.gravity;
        if(p.water){
          p.size=(.14+.56*rand())*(.54+strength*.63);
          p.opacity=Math.min(.96,.31+.78*strength);
          this.dust[2*i]=32+p.vy/Math.max(.5,Math.hypot(p.vx,p.vz));
          this.dust[2*i+1]=Math.atan2(p.vx,p.vz);
        }else if(this.redClay&&loose===ROOST.mud){
          p.size*=1.17;
          p.vy*=1.38;p.gravity=18;p.life=p.duration=2*p.vy/p.gravity;
        }else p.size*=.68;
      }else{
        p.jet=true;
        p.vy+=strength*(p.water?2.7:1.3)*rand();
        const scale=(.48+strength*.61)*(.81+.41*rand());
        p.size=scale*(p.water?3.2:2.56-.57*wet);
        p.opacity=p.water?.08+.39*strength:.24-.10*wet;
        p.life=p.duration=p.water?.22+.13*rand():.66-.28*wet+rand()*.22;
        if(!p.water)for(let k=index;k<index+3;k++)this.colors[k]*=.72-.36*wet;
      }
    }else if(p.sand){
      // The denser plume lofts behind the contact patch. A shorter eddy
      // curls into the wake, closing the gap between the tracks at speed.
      const heat=.92+.13*rand();
      this.grain.multiplyScalar(heat).toArray(this.colors,index);
      p.vy=(inner?1.12:.55)+rand()*1.24+drift*.64;
      if(p.jet){
        const kick=(.32+.68*strength)*(1+.24*drift);
        const jet=(inner?11:6.5)*kick*(.55+rand()*.96);
        p.vx+=fz*spread*.84-fx*jet;p.vz-=fx*spread*.84+fz*jet;
        p.size*=.82+.31*rand();
        p.vy=(p.vy+1.18)*kick*1.46;
      }
      p.size*=(inner?.79:1.11)+.1*drift;
      p.life=p.duration=inner?.54+.2*rand():1.85+.55*rand();
      p.opacity*=inner?.66:.82+.17*rand();
    }else if(sand){
      this.grain.multiplyScalar(color===loose[0]?1.24:.56).toArray(this.colors,index);
      if(this.sandMode!=='classic'){
        p.vx-=fx*strength*4.5;p.vz-=fz*strength*4.5;
        p.gravity=16;p.life=p.duration=p.vy/8;
      }
      p.size*=.82;
    }else if(snow&&stone){
      p.vy*=1.32+.55*powder;p.gravity=9;p.life=p.duration=p.vy*.22;
      p.size*=.68+.33*powder;p.opacity=.98;
    }else if(p.cloud){
      p.life=p.duration=(snow?1.82:2.04)+.47*rand();
      p.size=(snow?3.52:2.43)*(.69+rand()*.43)*(.48+.56*strength);
      p.opacity=(snow?.43:.33)*(.48+.52*strength);
      p.vy+=.52*rand();
      if(snow){
        p.jet=true;
        p.size*=1+.4*powder;p.opacity*=1+.38*powder;
        const jet=strength*(4.6+rand()*7.1+powder*3.1);
        const fan=side*strength*(rand()*(5.8+powder*4.15)-.88+drift*2.45+1.34*powder);
        p.vx+=fz*fan-fx*jet;p.vz-=fx*fan+fz*jet;
        p.vy+=strength*(.55+rand()*2.51+powder*2.21);
      }
    }else if(loose===ROOST.water){
      const fan=side*(.6+rand()*2.8)*(.42+strength+drift*.7);
      const jet=(2.6+strength*(3.8+rand()*4.4))*(1+.25*drift);
      p.vx=fz*fan-fx*jet;p.vz=-fx*fan-fz*jet;
      p.gravity=16;p.vy=(stone?1.4+rand()*3:1.6)*(.5+.52*strength+.36*drift);
      p.life=p.duration=2*p.vy/p.gravity;
      p.size*=stone?.67:.84;p.opacity=stone?.96:.54;
    }else if(loose===ROOST.mud&&stone){
      p.size*=1.43;
      p.opacity=1;
      p.life=p.duration=.78*p.duration;
    }
    return i;
  }
}
