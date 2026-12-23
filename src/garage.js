import {teamUniform} from './team-liveries.js';
import {createSection} from './garage-cutaway.js';
import { setStopPower } from '../studio/p2/cars.js';
import { FlyingLap } from '../studio/p2/film-lap.js';
import { CarFilm, bindFilm } from '../studio/p2/cinema.js';
import { animeEdges } from '../studio/p2/edges.js';
import { animeDefaults } from '../studio/p2/anime.js';
import * as THREE from 'three';
import {bindGarageLight,createHangar,garageLighting,garageNight} from '../studio/p2/hangar.js';
import {showDents} from './garage-repair.js';
import {washCycle} from './wash-effects.js';
import {serviceOnModel,serviceFor,serviceCamera,isCompleteKit} from './team-service.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VEHICLES, collectionPage } from './game-catalog.js';
import { buildVehicle, preloadVehicles,vehicleAvailable } from './vehicles.js';
import { vehiclesOnPage } from './vehicle-catalog.js';
import { disposeVehicle } from './vehicle-modeler.js';
import { updateCustomization, setCustomWrapping } from './vehicle-customization.js';

// The mirror sees the same car and orbit camera as the main pass. A small
// render target softens the reflection without a second full-resolution view.
function showroomFloor(){
  const shader={...Reflector.ReflectorShader,fragmentShader:`
    varying vec4 vUv;
    uniform sampler2D tDiffuse;
    void main(){
      vec2 uv=vUv.xy/vUv.w;
      vec2 d=vec2(.002,.005)*(1.-smoothstep(.04,.44,uv.y));
      vec4 c=texture2D(tDiffuse,uv)*.4;
      c+=.15*(texture2D(tDiffuse,uv+d)+texture2D(tDiffuse,uv-d)
        +texture2D(tDiffuse,uv+vec2(d.x,-d.y))+texture2D(tDiffuse,uv+vec2(-d.x,d.y)));
      gl_FragColor=vec4(c.rgb,.62*c.a*smoothstep(.09,.40,uv.y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`};
  const mirror=new Reflector(new THREE.PlaneGeometry(50,50),{shader,textureWidth:512,textureHeight:512,multisample:0});
  mirror.rotation.x=-Math.PI/2;
  mirror.position.y=-.018;
  mirror.material.transparent=true;
  mirror.material.depthWrite=false;
  mirror.renderOrder=-1;
  return mirror;
}

// The lens ranges come from the lamp, wheel and overhead shots in CarFilm.
// Each marque edits those shots in its own order, then signs off with its claim.
const lenses={F:[4.2,2.6,.82],W:[6.8,2.85,.87],B:[15.95,3.05,2.42]};
export function showroomCut(time,make){
  const {shots,style}=make;
  const smooth=THREE.MathUtils.smoothstep;
  const reel=smooth(time,0,.75)*(1-smooth(time,14.4,15.35));
  const copy=shots.length?smooth(time,11.35,12.25)*reel:reel;
  if(!shots.length||time<=0||time>=11.35)return {fade:0,reel,copy};
  const cursor=time*shots.length/11.35;
  const i=Math.floor(cursor),p=cursor-i;
  const [start,length,base]=lenses[shots[i]];
  const fast=style==='motorsport'||style==='action';
  const progress=style==='grandtour'||style==='sculpture'?.13+.74*p:p;
  const fade=smooth(p,0,i===0?.15:fast?.028:.075)*
    (1-smooth(p,i===shots.length-1?.84:fast?.972:.925,1));
  const zoom=base*(fast?.94+.15*p:1);
  const bank=style==='action'?.086*Math.sin(Math.PI*p)*(i%2?1:-1):
    style==='terrain'?.018*Math.sin(19*time):0;
  return {fade,reel,copy,lensTime:start+length*progress,zoom,bank};
}

// Render the tunnel at twice the LED resolution. Camera motion and twists
// complete whole turns so the end of the presentation meets its first frame.
function phantomVortex(){
  const scene=new THREE.Scene(),camera=new THREE.Camera();
  const uniforms={cycle:{value:0},aspect:{value:1}};
  const material=new THREE.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform float cycle,aspect;
      float hash(vec2 p){
        vec3 h=fract(p.xyx*vec3(.1031,.1137,.1379));
        h+=dot(h,h.yzx+19.19);
        return fract((h.x+h.y)*h.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float t=cycle*6.2831853;
        vec2 p=(v-vec2(.53+.11*sin(t),.54+.055*cos(2.*t)))*vec2(aspect,1.);
        float r=max(.004,length(p));
        float zoom=1.-.28*cos(t);
        float depth=log(r*zoom);
        float a=atan(p.y,p.x)+1.82*depth-t;
        vec2 q=vec2(cos(a),sin(a));
        float haze=noise(q*3.+vec2(4.*depth,cos(t)*2.));
        float wisp=noise(q*9.+vec2(haze*3.,depth*5.));
        float dust=noise(q*32.+vec2(7.*wisp,depth*12.));
        float plume=pow(.5+.5*cos(4.*a+4.*haze+.75*wisp),2.);
        float stream=pow(.5+.5*cos(16.*a+6.*wisp+3.*dust),5.);
        vec3 blue=vec3(.055,.20,1.),lilac=vec3(.65,.14,1.);
        vec3 hue=mix(blue,lilac,.5+.5*sin(3.*a+depth+2.*haze));
        float cloud=(.12+.83*plume+.22*stream)*(.18+haze*wisp*2.+.26*dust);
        float rim=exp(-abs(r*zoom-.124)*58.);
        vec3 c=hue*cloud+vec3(.51,.46,1.)*rim*(.18+plume);
        c+=vec3(.52,.72,1.)*pow(plume*wisp,4.)*1.65;
        c*=smoothstep(.048,.16,r*zoom)*(1.-smoothstep(.34,1.46,r));
        vec2 stars=p*92.;
        float seed=hash(floor(stars));
        float spark=smoothstep(.968,1.,seed)*(1.-smoothstep(.08,.46,length(fract(stars)-.5)));
        c+=vec3(.73,.79,1.)*spark*(.45+.4*sin(t*3.+seed*854.));
        gl_FragColor=vec4(c+vec3(.008,.004,.035),1.);
      }`
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
  return (renderer,elapsed,aspect)=>{
    uniforms.cycle.value=elapsed/18;
    uniforms.aspect.value=aspect;
    renderer.render(scene,camera);
  };
}

// Reuse the workshop's tracked lenses for a silent presentation. The screen
// belongs only to the main camera, never to its own feed or the floor mirror.
function presentationWall(scene,camera,mirror){
  const film=new CarFilm(),lap=new FlyingLap();
  const target=new THREE.WebGLRenderTarget(640,320);
  const uniforms={feed:{value:target.texture},fade:{value:0},cells:{value:new THREE.Vector2()},grade:{value:new THREE.Color()},chroma:{value:0}};
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=vec4(position.x,uv.y*1.16-.16,.99999,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D feed;
      uniform vec2 cells;
      uniform vec3 grade;
      uniform float fade,chroma;
      void main(){
        // One video sample per emitter, with a dark mask between diodes.
        vec2 led=v*cells;
        vec2 center=(floor(led)+.5)/cells;
        vec4 frame=texture2D(feed,center);
        float luma=dot(frame.rgb,vec3(.213,.715,.072));
        vec3 film=mix(vec3(luma)*grade,frame.rgb,chroma);
        float edge=smoothstep(.0,.25,v.y)*(1.-.32*smoothstep(.75,1.,v.y));
        float title=smoothstep(.02,.54,v.x+.42*(1.-v.y));
        float r=length(fract(led)-.5);
        float aa=.42*fwidth(r);
        float diode=1.-smoothstep(.38-aa,.38+aa,r);
        vec3 emission=film*frame.a+vec3(.031,.041,.058);
        gl_FragColor=vec4(emission*(.16+1.48*diode),fade*edge*(.21+.53*title));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  screen.renderOrder=-2;
  screen.frustumCulled=false;
  screen.layers.set(8);
  mirror.getReflectionCamera(camera).layers.disable(8);
  camera.layers.enable(8);
  scene.add(screen);
  let elapsed=0,last=-1,vortex;
  function reset(){
    elapsed=0;last=-1;screen.visible=false;
  }
  return {reset,release(){reset();target.dispose();},
    update(renderer,car,dt,host,make){
      elapsed=(elapsed+dt)%18;
      const time=elapsed-2.4;
      if(last<=elapsed&&elapsed-last<1/24)return;
      last=elapsed;
      const style=host.parentElement.style;
      const pitch=Math.max(3,host.clientWidth/210);
      uniforms.cells.value.set(host.clientWidth/pitch,host.clientHeight*.58/pitch);
      const abstract=make.style==='phantom';
      const cells=uniforms.cells.value;
      target.setSize(abstract?Math.ceil(cells.x)*2:640,abstract?Math.ceil(cells.y)*2:320);
      if(abstract){
        const smooth=THREE.MathUtils.smoothstep;
        const reveal=1-smooth(elapsed,3,5)+smooth(elapsed,10,13);
        style.setProperty('--phantom-title',reveal.toFixed(3));
        screen.visible=true;
        uniforms.fade.value=1.1-.36*reveal;
        uniforms.chroma.value=1;
        vortex??=phantomVortex();
        const previous=renderer.getRenderTarget();
        try{
          renderer.setRenderTarget(target);
          vortex(renderer,elapsed,camera.aspect/.58);
        }finally{renderer.setRenderTarget(previous);}
        return;
      }
      const {fade,lensTime,zoom,bank,reel,copy}=showroomCut(time,make);
      screen.visible=fade>0;
      style.setProperty('--reel',reel.toFixed(3));
      style.setProperty('--copy',copy.toFixed(3));
      style.setProperty('--phase',(time/14.4).toFixed(4));
      if(!screen.visible)return;
      uniforms.fade.value=fade;
      uniforms.grade.value.set(make.grade);
      uniforms.chroma.value=make.style==='precision'?.09:make.style==='grandtour'?.29:.62;
      film.time=lensTime;
      film.camera.zoom=zoom;
      const moving=['motorsport','metro','terrain','action'].includes(make.style);
      const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
      try{
        mirror.visible=false;
        if(moving)lap.pose(car,elapsed,18,dt);
        const lens=film.update(car,camera.aspect/.58);
        lens.rotateZ(bank);
        renderer.shadowMap.autoUpdate=false;
        renderer.setRenderTarget(target);
        renderer.render(scene,lens);
      }finally{
        renderer.setRenderTarget(old);
        renderer.shadowMap.autoUpdate=shadows;
        mirror.visible=true;
        if(moving)lap.restore();
      }
    }};
}

// As the view turns, each vertex sweeps a circle. Fit its horizontal tangent
// and both vertical extremes once, so the camera never pumps in and out.
export function showroomFit(group,camera,target){
  const point=new THREE.Vector3(),offset=camera.position.clone().sub(target);
  const distance=offset.length(),sin=offset.y/distance,cos=Math.sqrt(1-sin*sin);
  const focal=1/Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  let width=0,above=0,below=0;
  group.traverseVisible(o=>{
    if(!o.isMesh||o.material.isShaderMaterial)return;
    const positions=o.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(o.matrixWorld).sub(target);
      const radius=Math.hypot(point.x,point.z),depth=distance-point.y*sin;
      const near=depth-radius*cos,far=depth+radius*cos;
      width=Math.max(width,focal*radius/Math.sqrt(near*far));
      above=Math.max(above,focal*(point.y*cos+radius*sin)/far);
      below=Math.max(below,focal*(radius*sin-point.y*cos)/near);
    }
  });
  return aspect=>Math.min(2.5,.88*aspect/width,.31/above,.58/below);
}

// Mirror the service rig’s wheel conversion and the turntable fit.
const workshopScale=model=>model.wheelRadius/model.serviceCar.opt.radius*model.group.scale.x;

// Neon spill and exhaust flames are camera-facing effects. Their bounds
// would shrink the car on the turntable when a player mounts a new exhaust.
function coachworkBounds(group){
  const bounds=new THREE.Box3(),part=new THREE.Box3();
  group.traverseVisible(o=>{
    if(!o.isMesh||o.material.isShaderMaterial)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    bounds.union(part.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  });
  return bounds;
}

// The road has an opaque floor. A transparent studio canvas also needs a
// coverage mask for the additive spill, including around exhaust flames.
function studioLighting(model){
  const spill=model.group.getObjectByName('Luz bajo el chasis')?.material;
  if(!spill)return;
  spill.premultipliedAlpha=true;
  spill.fragmentShader=spill.fragmentShader.replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
    gl_FragColor.a=clamp(max(max(gl_FragColor.r,gl_FragColor.g),gl_FragColor.b),0.,1.);`);
}

/** Fit the actual model, including its depth, inside the perspective viewport. */
export function garageCameraFrame(bounds,aspect,fov=40){
  const target=bounds.getCenter(new THREE.Vector3()),direction=new THREE.Vector3(2.8,1.6,3.2).normalize();
  const right=new THREE.Vector3().crossVectors(THREE.Object3D.DEFAULT_UP,direction).normalize(),up=new THREE.Vector3().crossVectors(direction,right);
  const vertical=Math.tan(THREE.MathUtils.degToRad(fov/2))*.82,horizontal=vertical*aspect;
  let distance=4.8;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    const point=new THREE.Vector3(x,y,z).sub(target);
    distance=Math.max(distance,point.dot(direction)+Math.max(Math.abs(point.dot(right))/horizontal,Math.abs(point.dot(up))/vertical));
  }
  return {target,position:target.clone().addScaledVector(direction,distance),distance};
}

export function studioCameraFrame(aspect,fov=36){
  const bounds=new THREE.Box3(new THREE.Vector3(-1.4,0,-1.65),new THREE.Vector3(1.4,1.65,1.65));
  const frame=garageCameraFrame(bounds,aspect,fov);
  frame.position.sub(frame.target).multiplyScalar(.82).add(frame.target);
  return frame;
}

/** One renderer shared by the home car, studio lineup and cached card images. */
export class GarageView {
  constructor(onSelect,readDust=()=>0,onWashSound,readSnow=()=>0,onToolSound,readFine=()=>0,readDents=()=>[]) {
    this.onSelect=onSelect;this.readDust=readDust;this.onWashSound=onWashSound;this.onToolSound=onToolSound;this.readSnow=readSnow;this.readFine=readFine;this.readDents=readDents;
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.68;
    this.renderer.setClearColor('#15191e',0);this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap;
    this.renderer.domElement.setAttribute('aria-label','Estudio 3D. Desliza a izquierda o derecha para cambiar de coche.');
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(36,1,.05,180);
    this.drawCar=animeEdges(this.renderer,this.scene,this.camera);
    const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(this.renderer);
    this.environmentTarget=pmrem.fromScene(room,.06);this.scene.environment=this.environmentTarget.texture;this.scene.environmentIntensity=.5;
    room.dispose();pmrem.dispose();
    this.lights=[];
    const ambient=new THREE.HemisphereLight('#e5efff','#29323e',1.1);
    const key=new THREE.DirectionalLight('#fff8f2',3);key.position.set(-4,7,6);key.castShadow=true;
    key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-12,right:12,top:10,bottom:-10,near:.1,far:35});key.shadow.normalBias=.035;key.shadow.bias=-.0001;key.shadow.radius=4;
    const fill=new THREE.DirectionalLight('#d6e8ff',1.25);fill.position.set(5,3,5);
    const rim=new THREE.DirectionalLight('#9bceff',3.2);rim.position.set(3,5,-5);
    this.key=key;
    for(const light of [ambient,key,fill,rim]){this.scene.add(light);this.lights.push(light);}
    this.floor=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.ShadowMaterial({color:'#050a12',opacity:.28,depthWrite:false}));
    this.floor.rotation.x=-Math.PI/2;this.floor.position.y=-.015;this.floor.receiveShadow=true;this.scene.add(this.floor);
    this.night=garageNight();this.film=new CarFilm();
    this.inspection=new THREE.DirectionalLight('#ffeddb',3.95);
    this.inspection.position.set(3,-6,3);this.inspection.visible=false;this.scene.add(this.inspection);
    this.illuminate=garageLighting(this.scene,this.lights,this.floor.material);
    this.cardLights=this.lights.map(light=>light.clone());
    this.lineup=new THREE.Group();this.scene.add(this.lineup);
    this.rowDirection=new THREE.Vector3(3.2,0,-2.8).normalize();this.spacing=3.6;this.slideTarget=new THREE.Vector3();
    this.models=new Map();this.displays=new Map();this.modelData=new Map();this.thumbnails=new Map();this.thumbnailPending=new Map();
    this.pendingModels=new Map();this.modelRequests=new Map();this.pageVersion=0;this.visible=false;this.page=null;this.mode='detail';this.presentation='garage';
    this.selectedId=VEHICLES[0].id;const motion=matchMedia('(prefers-reduced-motion: reduce)');this.reducedMotion=motion.matches;motion.addEventListener('change',e=>{this.reducedMotion=e.matches;});
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;this.controls.enablePan=false;
    this.controls.autoRotateSpeed=-1.65;
    this.controls.addEventListener('start',()=>{
      this.previewAngle=null;this.pieceView=null;
    });
    this.controls.minPolarAngle=.01;this.controls.maxPolarAngle=Math.PI*.992;this.controls.enabled=false;
    this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();
    let start;
    this.renderer.domElement.addEventListener('pointerdown',e=>{if(!e.isPrimary)return;start=[e.clientX,e.clientY];this.renderer.domElement.setPointerCapture(e.pointerId);});
    this.renderer.domElement.addEventListener('pointercancel',()=>{start=null;});
    this.renderer.domElement.addEventListener('pointerup',e=>{
      if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
      if(this.mode==='customize')return;
      if(this.presentation==='garage'&&Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)*1.3){this.onSelect(this.neighbor(dx<0?1:-1));return;}
      if(Math.hypot(dx,dy)>8)return;
      const rect=this.renderer.domElement.getBoundingClientRect();this.pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
      this.raycaster.setFromCamera(this.pointer,this.camera);
      const hit=this.raycaster.intersectObjects([...this.displays.values()],true)[0];
      let node=hit?.object;while(node&&!node.userData.vehicleId)node=node.parent;
      if(node)this.onSelect(node.userData.vehicleId);
    });
    this.resizeObserver=new ResizeObserver(()=>this.resize());
  }
  loadPage(page){
    if(this.page===page)return;
    this.finishService();this.cancelPreview();
    this.pageVersion++;for(const data of this.modelData.values())disposeVehicle(data);
    this.lineup.clear();this.models.clear();this.modelData.clear();this.displays.clear();this.pendingModels.clear();this.modelRequests.clear();this.page=page;
    this.pageVehicles=(this.allowedIds?VEHICLES.filter(v=>this.allowedIds.includes(v.id)):vehiclesOnPage(VEHICLES,page)).filter(vehicleAvailable);
    for(const [index,v]of this.pageVehicles.entries()){
      const display=new THREE.Group();display.userData.vehicleId=v.id;display.position.copy(this.rowDirection).multiplyScalar(index*this.spacing);
      this.lineup.add(display);this.displays.set(v.id,display);
    }
    this.selectedId=this.pageVehicles[0].id;this.positionLineup(true);
  }
  async ensureModel(id,quality='garage',refresh=false){
    const current=this.modelData.get(id);if(!refresh&&current&&current.group.userData.studioQuality===quality){current.setDust?.(this.readDust(id),this.readSnow(id),this.readFine(id));showDents(this.scene,current,this.readDents?.(id));return true;}
    const key=`${id}:${quality}`;if(this.pendingModels.has(key))return this.pendingModels.get(key);
    const version=this.pageVersion,request=Symbol(id);this.modelRequests.set(id,request);
    const promise=(async()=>{
      const vehicle=VEHICLES.find(v=>v.id===id);if(!vehicle)return false;
      await preloadVehicles(vehicle,quality);
      if(this.pageVersion!==version||this.modelRequests.get(id)!==request)return false;
      const data=buildVehicle(vehicle,{quality,showPilot:quality==='garage',environment:this.scene.environment});
      data.setDust?.(this.readDust(id),this.readSnow(id),this.readFine(id));
      studioLighting(data);
      const old=this.modelData.get(id);if(old)disposeVehicle(old);
      const group=data.group;group.userData.studioQuality=quality;group.userData.vehicleId=id;group.rotation.y=-.22;
      group.updateWorldMatrix(true,true);
      const bounds=coachworkBounds(group),size=bounds.getSize(new THREE.Vector3());
      const scale=3.25/Math.max(size.x,size.z);group.scale.multiplyScalar(scale);group.updateWorldMatrix(true,true);
      const fitted=coachworkBounds(group),center=fitted.getCenter(new THREE.Vector3());
      group.position.set(-center.x,-fitted.min.y,-center.z);
      group.rotation.y=this.mode==='customize'?0:refresh||this.reducedMotion?-.22:-.42;
      group.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial){o.castShadow=!o.material.transparent;o.receiveShadow=true;}});
      this.displays.get(id).add(group);this.models.set(id,group);
      showDents(this.scene,data,this.readDents?.(id));
      this.modelData.set(id,data);return true;
    })();
    this.pendingModels.set(key,promise);
    try{return await promise;}finally{if(this.pageVersion===version)this.pendingModels.delete(key);}
  }
  neighbor(direction){
    const index=this.pageVehicles.findIndex(v=>v.id===this.selectedId);
    return this.pageVehicles[THREE.MathUtils.clamp(index+direction,0,this.pageVehicles.length-1)].id;
  }
  async loadNeighbors(){
    if(this.presentation!=='garage')return;
    const version=this.pageVersion,index=this.pageVehicles.findIndex(v=>v.id===this.selectedId);
    const nearby=this.pageVehicles.filter((_,i)=>Math.abs(i-index)<=2);
    await Promise.allSettled(nearby.map(v=>this.ensureModel(v.id,v.id===this.selectedId?'garage':'race')));
    if(version!==this.pageVersion)return;
    // Keep only a small working set in GPU memory, even for larger categories.
    for(const [id,data]of this.modelData)if(!nearby.some(v=>v.id===id)){disposeVehicle(data);this.modelData.delete(id);this.models.delete(id);}
  }
  positionLineup(immediate=false){
    const index=this.pageVehicles.findIndex(v=>v.id===this.selectedId);
    this.slideTarget.copy(this.rowDirection).multiplyScalar(-Math.max(0,index)*this.spacing);
    if(immediate||this.reducedMotion)this.lineup.position.copy(this.slideTarget);
    if(this.reducedMotion)for(const [id,model]of this.models)model.rotation.y=id===this.selectedId?-.22:-.42;
    this.host?.setAttribute('aria-busy',String(this.lineup.position.distanceTo(this.slideTarget)>.005||[...this.models].some(([id,model])=>Math.abs(model.rotation.y-(id===this.selectedId?-.22:-.42))>.005)));
    for(const [id,display]of this.displays)display.visible=this.presentation==='garage'||id===this.selectedId;
  }
  async showPage(page){this.loadPage(page);this.mode='detail';await this.ensureModel(this.selectedId);this.resize();this.loadNeighbors();}
  async select(id){
    this.finishService();this.cancelPreview();
    if(!VEHICLES.some(v=>v.id===id))return;
    if(this.allowedIds&&!this.allowedIds.includes(id))return;
    const page=this.allowedIds?'owned':collectionPage(id),changed=this.page!==page;this.loadPage(page);this.selectedId=id;
    await this.ensureModel(id);if(this.selectedId!==id)return;
    this.mode='detail';this.controls.enabled=false;this.positionLineup(changed);this.loadNeighbors();
  }
  customize(patch){
    const model=this.modelData.get(this.selectedId);if(!model?.materials&&!model?.setCustomization)return false;
    if(this.trial){
      Object.assign(this.trial.tint,patch);
      model.setCustomization(patch);this.dressCrew(model);return false;
    }
    this.thumbnails.delete(this.selectedId);
    const result=updateCustomization(model,patch);
    if(this.mode==='customize')this.dressCrew(model);
    return result;
  }
  bindCinema(button,light){
    this.cinema?.stop();
    const editor=this.host.closest('#garage-content');
    this.cinema=bindFilm(this.film,button,{
      host:this.host,model:()=>this.modelData.get(this.selectedId).serviceCar,light:()=>light.click(),draw:()=>this.resize(),
      open:()=>{
        if(this.mode!=='customize'||this.service||!this.visible||!this.modelData.get(this.selectedId)?.serviceCar)return false;
        this.previewAngle=null;
        editor.classList.add('in-film');
      },
      close:()=>editor.classList.remove('in-film')
    });
    this.filmButton=button;
  }
  bindBayLight(button){
    bindGarageLight(button,this.night,night=>{this.night=night;});
  }
  dressCrew(model){
    if(!model?.serviceCar)return;
    const palette=teamUniform();
    const scale=workshopScale(model);
    const id=[palette.paint,palette.accent,palette.foil,scale].join('/');
    if(id===this.suitId)return;
    this.hangar??=createHangar(this.scene,this.renderer,{contact:true});
    this.hangar.suit(model.serviceCar,palette,scale);
    this.suitId=id;
  }
  finishService(){
    if(this.filmButton)this.filmButton.disabled=false;
    if(this.wash)this.onWashSound?.(null);
    else if(this.service)this.onToolSound?.(null);
    this.wash?.dispose();this.wash=null;this.washFrame=null;this.repairFrame=null;
    this.service?.dispose();this.service=null;
    if(this.removed){disposeVehicle(this.removed);this.removed=null;}
    const settled=this.onFitted;this.onFitted=null;settled?.();
  }
  playWash(id,dirt,progress,settled){
    const model=this.modelData.get(id);
    if(!dirt||id!==this.selectedId||!model?.serviceCar?.washTime||
       this.reducedMotion||document.body.dataset.clubMotion==='off')return false;
    this.cinema?.stop();
    this.startService('wash');
    if(!this.service)return false;
    this.wash=washCycle(model,dirt);
    this.washFrame=progress;
    this.onFitted=settled;
    return true;
  }
  startService(job,donor,upgrade=false){
    this.clearSection();
    this.finishService();
    if(this.reducedMotion||this.trial||this.mode!=='customize'||!this.visible||document.body.dataset.clubMotion==='off')return;
    const model=this.modelData.get(this.selectedId);
    if(!model?.serviceCar)return;
    this.previewRev=0;
    if(this.filmButton)this.filmButton.disabled=true;
    this.service=serviceOnModel(model,job,donor,upgrade);
    this.serviceRate=upgrade?2:1;this.serviceTime=0;
    this.service.step(0);
    if(job==='wash'&&!donor){this.focusPiece('wash');return;}
    const [yaw,pitch]=serviceCamera(job,model.serviceCar.opt,donor&&isCompleteKit(donor.kit,model.kit));
    this.focusPiece('hero');
    if(upgrade&&this.pieceView){
      const p=this.pieceView;
      const turn=THREE.MathUtils.degToRad(yaw)-p.start.theta;
      p.turn=Math.atan2(Math.sin(turn),Math.cos(turn));
      p.pitch=THREE.MathUtils.degToRad(90-pitch);
      p.zoom=({engine:.82,gears:.81,tool:.63,suspension:.67})[job]||.75;
      if(job==='engine')p.target.z+=.89*p.scale;
      return;
    }
    // The fitter controls the orbit. Only pull back and recenter the lens.
    if(this.pieceView){this.pieceView.turn=0;this.pieceView.pitch=this.pieceView.start.phi;}
    this.servicePitch=Math.PI/2-THREE.MathUtils.degToRad(pitch);
    this.previewAngle=THREE.MathUtils.degToRad(yaw)+model.group.rotation.y;
  }
  // A trial has no persistent side effects. Retain the old assembly until
  // the last removed wheel is out of view or the user cancels the fitting.
  cancelPreview(){
    this.clearSection();
    if(!this.trial)return;
    const {id,base}=this.trial;
    this.trial=null;
    const staged=this.modelData.get(id);
    if(staged&&staged!==base)disposeVehicle(staged);
    this.displays.get(id).add(base.group);
    this.modelData.set(id,base);this.models.set(id,base.group);
    this.dressCrew(base);
  }
  previewKit(key,kit,skinColors){
    this.finishService();
    const id=this.selectedId,shown=this.modelData.get(id);
    if(!shown||this.mode!=='customize')return;
    const data=buildVehicle(shown.vehicle,{quality:'garage',showPilot:true,environment:this.scene.environment,previewKit:kit});
    data.setDust?.(this.readDust(id),this.readSnow(id),this.readFine(id));
    studioLighting(data);
    const group=data.group;
    showDents(this.scene,data,this.readDents?.(id));
    group.position.copy(shown.group.position);
    group.quaternion.copy(shown.group.quaternion);
    group.scale.copy(shown.group.scale);
    group.userData.vehicleId=id;
    group.traverse(o=>{if(o.isMesh&&!o.material.isShaderMaterial){o.castShadow=!o.material.transparent;o.receiveShadow=true;}});
    this.trial??={id,base:shown,tint:{}};
    if(key==='skin')this.trial.tint=skinColors??{};
    if(this.trial.tint) data.setCustomization(this.trial.tint);
    shown.group.removeFromParent();
    if(this.trial.base!==shown)disposeVehicle(shown);
    this.displays.get(id).add(group);
    this.models.set(id,group);this.modelData.set(id,data);
    this.dressCrew(data);
    this.focusPiece(key);
  }
  installPreview(previous,kit,piece,settled){
    if(!this.trial)return;
    const {id,base,tint}=this.trial;
    this.trial=null;
    this.thumbnails.delete(id);
    const data=this.modelData.get(id);
    if(Object.keys(tint).length)updateCustomization(data,tint);
    if(piece)this.startService(serviceFor(previous,kit,piece),base.serviceCar);
    if(this.service){
      this.removed=base;
      this.onFitted=settled;
    }else{
      disposeVehicle(base);
      settled?.();
    }
  }
  clearSection(){
    this.section?.dispose();
    this.section=null;
  }
  inspectSection(key,grade,grades,detail){
    const model=this.modelData.get(this.selectedId);
    this.clearSection();
    if(!model?.serviceCar?.suspension||this.mode!=='customize'||this.service)return;
    this.section=createSection(model,key,grade,grades,detail);
  }
  // studio/p2/viewer.js focus(): keep the studio lens distance and convert
  // the original model coordinates to the fitted vehicle's world space.
  focusPiece(key){
    const model=this.modelData.get(this.selectedId),stage=this.host;
    const c=model?.serviceCar?.opt;
    if(!c||!stage||this.mode!=='customize')return;
    const part=({caliperColor:'brakes',rimColor:'rims',plate:'plateStyle',label:'lettering',gears:'gearbox'})[key]||key;
    const view=this.section?.key===key?this.section.view:{
      differential:[125,9,1.56,[0,c.radius,c.rear]],
      gearbox:[66,12,1.56,[c.axle,.43,.27]],
      wheelArt:[76,12,2.1,[c.axle,c.radius,c.front]],
      sticker:[82,15,1.3,[0,c.h*.45,0]],
      lensTint:[18,13,1.52,[0,c.h*.42,c.front]],
      stopLed:[172,14,1.57,[0,c.h*.62,c.rear]],
      visor:[3,17,1.88,[0,c.h-.14,c.id==='titan'?1.49:.36]],
      wash:[35,28,.792,[0,c.h*.47,0]],
      wing:[144,21,1.26,[0,c.h*.56,-.66]],
      plateStyle:[177,6,2.45,[0,c.id==='raptor'?.78:.515,c.rear-.55]],
      lettering:[79,6,stage.clientHeight<420?3.06:3.6,[c.axle,c.radius,c.front]],
      accessory:[38,29,1.42,[0,c.h,-.04]],
      pipeStyle:model.kit?.pipeStyle===1?[111,12,1.32,[.56,.36,-.28]]:[141,17,1.07,[0,.64,-.83]],
      nitroFx:[124,17,.8,[0,.56,-1.15]],
      exhaust:c.id==='velo'?[119,10,1.59,[.63,.32,-.28]]:[145,9,1.18,[0,c.base+.25,-.65]],
      flame:c.id==='velo'?[122,11,1.5,[.57,.31,-.39]]:[151,10,1.41,[0,.45,c.rear-.48]],
      engine:[29,35,1.28,[0,c.h*.58,.64]],
      turbo:[34,21,1.28,[0,c.h*.48,.7]],
      neon:[54,11,.96,[0,c.h*.43,0]],
      tires:[65,12,2.24,[c.axle,c.radius,c.front]],
      rims:[81,9,2.67,[c.axle,c.radius,c.front]],
      brakes:[82,7,2.98,[c.axle,c.radius,c.front]],
      suspension:[61,16,2.15,[c.axle,c.radius*1.48,c.front]],
      glass:[32,25,1.68,[0,c.h*.74,.25]],
      glassOpacity:[32,25,1.68,[0,c.h*.74,.25]]
    }[part];
    const {camera,controls}=this;
    const scale=workshopScale(model);
    const offset=camera.position.clone().sub(controls.target);
    const start=new THREE.Spherical().setFromVector3(offset);
    const [yaw,tilt,zoom,point]=view||[37,17.5,.825,[-.133,(c.id==='raptor'?.8:c.id==='velo'?.565:.59)+.26,.115]];
    const target=new THREE.Vector3(...point).multiplyScalar(scale).add(model.group.position);
    const angle=THREE.MathUtils.degToRad(yaw)-start.theta;
    this.previewAngle=null;
    this.pieceView={key,start,from:controls.target.clone(),initial:camera.zoom,
      turn:Math.atan2(Math.sin(angle),Math.cos(angle)),pitch:THREE.MathUtils.degToRad(90-tilt),
      scale,zoom,target,width:({apex:5.64,stratos:5.56,velo:5.63,raptor:6.08})[c.id]||5.64,time:0};
    this.previewNitro=key==='nitroFx';
    this.previewRev=!this.reducedMotion&&['engine','turbo','exhaust','flame','pipeStyle','nitroFx'].includes(key)?(key==='nitroFx'?1.68:.62):0;
  }
  updatePieceView(dt){
    const p=this.pieceView,{camera,controls,host}=this;
    if(!p||!host||!controls.enabled)return;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const frame=Math.min(w*1.13,Math.max(124,h-98)*1.79);
    const distance=7.35*p.scale;
    const zoom=2*distance*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*p.zoom*frame/(h*p.width*p.scale);
    const t=this.reducedMotion||document.body.dataset.clubMotion==='off'?1:Math.min(1,p.time+=dt/.48);
    const ease=t*t*(3-2*t);
    controls.target.lerpVectors(p.from,p.target,ease);
    camera.position.setFromSphericalCoords(THREE.MathUtils.lerp(p.start.radius,distance,ease),
      THREE.MathUtils.lerp(p.start.phi,p.pitch,ease),p.start.theta+p.turn*ease).add(controls.target);
    camera.zoom=THREE.MathUtils.lerp(p.initial,zoom,ease);
    camera.updateProjectionMatrix();
    if(t===1)this.pieceView=null;
  }
  async uploadWrap(file){
    if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024)throw new Error('Usa una imagen PNG, JPG o WEBP de hasta 8 MB.');
    const model=this.modelData.get(this.selectedId),url=URL.createObjectURL(file);
    if(!model){URL.revokeObjectURL(url);return;}
    try{const texture=await new THREE.TextureLoader().loadAsync(url);if(this.modelData.get(this.selectedId)!==model){texture.dispose();return;}setCustomWrapping(model,texture);this.thumbnails.delete(this.selectedId);}finally{URL.revokeObjectURL(url);}
  }
  async mount(host,selectedId,{presentation='garage',allowedIds=null}={}){
    if(JSON.stringify(this.allowedIds)!==JSON.stringify(allowedIds))this.page=null;this.allowedIds=allowedIds;
    this.finishService();this.cancelPreview();
    this.presentation=presentation;this.host=host;host.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('aria-label',presentation==='home'?'Tu miniatura en 3D. Abrir garaje.':'Estudio 3D. Desliza a izquierda o derecha para cambiar de coche.');
    this.resizeObserver.disconnect();this.resizeObserver.observe(host);this.visible=true;
    this.loadPage(this.allowedIds?'owned':collectionPage(selectedId));this.selectedId=selectedId;this.mode='detail';
    await this.ensureModel(selectedId);if(this.host!==host||this.selectedId!==selectedId)return;
    this.positionLineup(true);this.resize();this.loadNeighbors();
  }
  hide(){this.cinema?.stop();this.finishService();this.cancelPreview();this.drawCar.release();this.mirror?.getRenderTarget().dispose();this.wall?.release();this.visible=false;this.controls.enabled=false;this.resizeObserver.disconnect();}
  setGraphics(policy){this.renderer.shadowMap.enabled=policy.shadowSize>0;}
  resize(){
    if(!this.host||!this.visible)return;
    const width=this.host.clientWidth,height=this.host.clientHeight;if(!width||!height)return;
    this.renderer.setSize(width,height);this.camera.aspect=width/height;this.camera.updateProjectionMatrix();
    // Rotating the phone or opening a panel must preserve the chosen angle.
    if(this.mode!=='customize')this.setView(this.mode);
  }
  setView(mode,rimColor=null,make=null){
    this.marque=make;
    const showroom=Boolean(rimColor);
    this.controls.autoRotate=false;
    if(showroom){
      if(!this.showroomRim){
        this.showroomRim=new THREE.DirectionalLight(rimColor,2.35);
        this.scene.add(this.showroomRim);
      }
      this.showroomRim.color.set(rimColor).lerp(new THREE.Color(0xffffff),.18);
    }
    if(this.showroomRim)this.showroomRim.visible=showroom;
    this.showroom=showroom;
    this.controls.enableDamping=!showroom;
    if(showroom&&!this.mirror){
      this.mirror=showroomFloor();
      this.scene.add(this.mirror);
      this.wall=presentationWall(this.scene,this.camera,this.mirror);
    }
    this.wall?.reset();
    if(showroom){
      this.host.parentElement.style.removeProperty('--reel');
      this.host.parentElement.style.removeProperty('--copy');
      this.host.parentElement.style.removeProperty('--phantom-title');
    }
    if(this.mirror)this.mirror.visible=showroom;
    this.controls.maxPolarAngle=showroom?1.52:Math.PI*.992;
    this.cinema?.stop();
    if(mode!=='customize'){this.finishService();this.cancelPreview();}
    this.previewAngle=null;this.pieceView=null;this.previewRev=0;
    this.mode=mode;this.positionLineup(mode==='customize');
    this.camera.fov=mode==='customize'?49:36;
    this.camera.updateProjectionMatrix();
    const bounds=new THREE.Box3(new THREE.Vector3(-1.4,0,-1.65),new THREE.Vector3(1.4,1.65,1.65));
    const frame=mode!=='customize'?studioCameraFrame(this.camera.aspect,this.camera.fov):garageCameraFrame(bounds,this.camera.aspect,this.camera.fov);
    if(mode==='customize'){
      const model=this.modelData.get(this.selectedId);
      if(model)model.group.rotation.y=0;
      if(!showroom)this.dressCrew(model);
      frame.distance=THREE.MathUtils.clamp(frame.distance*.782,4.31,7.3);
      frame.target.set(-.12,.8,.09);
      if(showroom){
        model.group.updateWorldMatrix(true,true);
        coachworkBounds(model.group).getCenter(frame.target);
        frame.target.y+=.15;
        frame.distance=6.2;
      }
      frame.position.setFromSphericalCoords(frame.distance,showroom?1.37:1.27,.65).add(frame.target);
    }
    this.camera.position.copy(frame.position);this.controls.target.copy(frame.target);this.camera.lookAt(frame.target);
    this.controls.minDistance=mode==='customize'?2.7:frame.distance*.65;
    this.controls.maxDistance=mode==='customize'?8.1:frame.distance*2;
    // OrbitControls can advance its turntable with input listeners disabled.
    this.controls.enabled=mode==='customize'&&!showroom;this.controls.update();
    if(showroom){
      this.camera.zoom=1;
      this.camera.updateProjectionMatrix();
      this.camera.updateMatrixWorld();
      this.showroomZoom=showroomFit(this.models.get(this.selectedId),this.camera,frame.target);
    }
    if(this.presentation==='garage')this.renderer.domElement.setAttribute('aria-label',
      showroom?'Exposición 3D automática.':this.controls.enabled?'Taller 3D. Arrastra para girar y pellizca para acercarte.':
        'Estudio 3D. Desliza a izquierda o derecha para cambiar de coche.');
    this.renderer.domElement.style.touchAction=mode==='customize'?'none':'pan-y';
    for(const [id,display]of this.displays)display.visible=mode==='customize'?id===this.selectedId:this.presentation==='garage'||id===this.selectedId;
  }
  async showView(mode){this.setView(mode);}
  orbit(x,y,dt){
    if(!this.visible||!this.controls.enabled||Math.abs(x)+Math.abs(y)<.01)return;
    this.previewAngle=null;this.pieceView=null;
    const offset=this.camera.position.clone().sub(this.controls.target),spherical=new THREE.Spherical().setFromVector3(offset);
    spherical.theta-=x*dt*1.8;spherical.phi=THREE.MathUtils.clamp(spherical.phi+y*dt*1.3,this.controls.minPolarAngle,this.controls.maxPolarAngle);
    this.camera.position.copy(this.controls.target).add(offset.setFromSpherical(spherical));this.controls.update();
  }
  /** Card images use real customized models and the same renderer, without changing the studio. */
  async thumbnail(id){
    if(this.thumbnails.has(id))return this.thumbnails.get(id);
    if(this.thumbnailPending.has(id))return this.thumbnailPending.get(id);
    const promise=(async()=>{
      const vehicle=VEHICLES.find(v=>v.id===id);await preloadVehicles(vehicle,'race');
      const model=buildVehicle(vehicle,{quality:'race',environment:this.scene.environment}),scene=new THREE.Scene();scene.environment=this.scene.environment;scene.environmentIntensity=.5;
      studioLighting(model);
      for(const light of this.cardLights)scene.add(light.clone());
      scene.add(model.group);model.group.rotation.y=-.22;model.group.updateWorldMatrix(true,true);
      const width=384,height=220,camera=new THREE.PerspectiveCamera(36,width/height,.05,180);
      const frame=garageCameraFrame(coachworkBounds(model.group),width/height,36);
      camera.position.copy(frame.position);camera.lookAt(frame.target);camera.updateMatrixWorld();
      // Fit the visible silhouette, rather than empty corners of a world AABB.
      let extent=0;const projected=new THREE.Vector3();
      model.group.traverseVisible(node=>{
        if(node.material?.isShaderMaterial)return;
        const positions=node.geometry?.attributes.position;if(!positions)return;
        for(let i=0;i<positions.count;i++){
          projected.fromBufferAttribute(positions,i).applyMatrix4(node.matrixWorld).project(camera);
          extent=Math.max(extent,Math.abs(projected.x),Math.abs(projected.y));
        }
      });
      if(extent>0){camera.zoom=.92/extent;camera.updateProjectionMatrix();}
      const target=new THREE.WebGLRenderTarget(width,height),pixels=new Uint8Array(width*height*4),previous=this.renderer.getRenderTarget();
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      try{
        this.renderer.setRenderTarget(target);this.renderer.clear();this.renderer.render(scene,camera);this.renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
        const context=canvas.getContext('2d'),image=context.createImageData(width,height);
        for(let row=0;row<height;row++)image.data.set(pixels.subarray((height-row-1)*width*4,(height-row)*width*4),row*width*4);
        context.putImageData(image,0,0);const url=canvas.toDataURL('image/webp',.9);this.thumbnails.set(id,url);return url;
      }finally{this.renderer.setRenderTarget(previous);target.dispose();disposeVehicle(model);}
    })();
    this.thumbnailPending.set(id,promise);try{return await promise;}finally{this.thumbnailPending.delete(id);}
  }
  update(dt){
    if(!this.visible)return;
    this.updatePieceView(dt);
    if(this.previewAngle!=null&&!this.pieceView&&this.controls.enabled){
      const offset=this.camera.position.clone().sub(this.controls.target);
      const orbit=new THREE.Spherical().setFromVector3(offset);
      const delta=this.previewAngle-orbit.theta;
      const step=this.reducedMotion?1:1-Math.exp(-10*dt);
      orbit.theta+=Math.atan2(Math.sin(delta),Math.cos(delta))*step;
      const pitch=this.service?this.servicePitch:1.28;
      orbit.phi+=(pitch-orbit.phi)*step;
      if(step===1||Math.abs(Math.sin(delta/2))<.001&&Math.abs(orbit.phi-pitch)<.002)this.previewAngle=null;
      this.camera.position.copy(this.controls.target).add(offset.setFromSpherical(orbit));
    }
    const serviceCar=this.modelData.get(this.selectedId)?.serviceCar;
    const lap=serviceCar&&this.film.advance(serviceCar,dt);
    this.modelData.get(this.selectedId)?.power?.update(lap?.input??{dt:this.reducedMotion?0:dt,nitro:this.previewNitro&&this.previewRev>0,rev:this.service?.powerPulse(this.serviceTime)||(this.previewRev>0?.87:0)});
    if(this.service){
      const t=this.serviceTime+=dt*this.serviceRate;
      this.repairFrame?.(t);
      if(this.wash){
        this.wash.step(t);
        // Project the car's lateral axis onto the camera's right vector.
        this.onWashSound?.(t,this.camera.matrixWorld.elements[0]);
        this.washFrame(t);
      }else this.onToolSound?.(this.service,t,this.camera.matrixWorld.elements[0],this.serviceRate);
      if(!this.service.step(t)||this.reducedMotion||document.body.dataset.clubMotion==='off')this.finishService();
    }
    this.previewRev=Math.max(0,(this.previewRev||0)-dt);
    this.lineup.position.lerp(this.slideTarget,this.reducedMotion?1:1-Math.exp(-9*dt));
    if(this.mode!=='customize')for(const [id,model]of this.models){
      const target=id===this.selectedId?-.22:-.42;
      model.rotation.y+=(target-model.rotation.y)*(this.reducedMotion?1:1-Math.exp(-8*dt));
    }
    this.host?.setAttribute('aria-busy',String(this.lineup.position.distanceTo(this.slideTarget)>.005||this.mode!=='customize'&&[...this.models].some(([id,model])=>Math.abs(model.rotation.y-(id===this.selectedId?-.22:-.42))>.005)));
    if(this.mode==='customize'){
      this.controls.autoRotate=this.showroom&&!this.reducedMotion&&document.body.dataset.clubMotion!=='off';
      this.controls.update(dt);
      if(this.showroom){
        // Keep the strip light just behind the silhouette throughout the orbit.
        this.showroomRim.position.set(.36,.5,-1).applyQuaternion(this.camera.quaternion);
      }
    }
    const car=this.service?.displayedCar??serviceCar;
    const view=this.film.active&&car?this.film.update(car,this.camera.aspect):this.camera;
    car?.suspension?.update();
    if(this.section&&!this.service&&!this.film.active&&this.mode==='customize'){
      this.renderer.render(this.section.scene,view);
      return;
    }
    this.inspection.visible=this.mode==='customize'&&!this.film.active&&view.position.y<0;
    if(this.hangar){
      this.workshopTime=(this.workshopTime||0)+(this.reducedMotion?0:dt);
      const enabled=this.mode==='customize'&&!this.showroom&&!this.inspection.visible;
      const dark=enabled&&this.film.dark(this.night);
      const tail=dark||lap?car?.materials.Pilotos:null;
      if(this.nightTail!==tail){
        if(this.nightTail)setStopPower(this.nightTail,this.tailPower);
        this.nightTail=tail;
        if(tail){this.tailPower=tail.emissiveIntensity;setStopPower(tail,.19);}
      }
      if(tail)setStopPower(tail,lap?.state.brake>.08||this.pieceView?.key==='stopLed'?2.94:dark?.19:.055);
      this.illuminate(dark,enabled,245,lap?.state);
      const selected=this.presentation==='garage'&&enabled&&!this.film.active&&car===serviceCar;
      const bay=selected?{dust:100*(this.wash?.floor??this.readDust(this.selectedId))}:this.film.active&&this.film.shot===1?{glow:22,tilt:96}:undefined;
      this.hangar.update(view,enabled,!!this.service,this.workshopTime,dark,car,bay,lap?.state);
    }
    try{
      if(this.showroom){
        if(car&&this.marque&&!this.reducedMotion&&document.body.dataset.clubMotion!=='off'){
          this.wall.update(this.renderer,car,dt,this.host,this.marque);
        }else{
          this.wall.reset();
          this.host.parentElement.style.removeProperty('--reel');
          this.host.parentElement.style.removeProperty('--copy');
          this.host.parentElement.style.removeProperty('--phantom-title');
        }
        this.renderer.render(this.scene,view);
      }else{
        this.drawCar(animeDefaults,car,view);
      }
      this.cinema?.afterFrame();
    }finally{lap?.restore();}
  }
}
