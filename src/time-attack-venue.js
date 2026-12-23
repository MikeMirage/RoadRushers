import {dressRoadside} from './rally-camp.js';
import {mallorcaScene} from './mallorca-scene.js';
import {icelandScene} from './iceland-scene.js';
import {brasilScene} from './brasil-scene.js';
import {fujiScene} from './fuji-scene.js';
import {swedishForestScene} from './swedish-forest.js';
import * as THREE from 'three';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';
import { bindRallyPiece, exposeRallyProps } from './rally-anchors.js';
import { stageType } from './rally-stage.js';
import { applyBiomeArt } from './biome-art.js';
import { rallyLocation, furnishLandscape } from './rally-landscape.js';

// Official courses only. The ribbon and its surfaces belong to World / Circuit.
// Trackside anchors let the rally simulation address individual batch entries.
const palettes = {
  'ta-oval':    ['#70bc70', '#14a7bc', '#c3fb45', '#1663ac'],
  'ta-esses':   ['#63ba8b', '#167cb4', '#ff6f60', '#174484'],
  'ta-hairpin': ['#b5bf68', '#168899', '#ffba32', '#563783'],
  puerto:       ['#6dac62', '#118fb3', '#ff603b', '#1b4c98'],
  aserradero:   ['#679a64', '#315e53', '#ffab32', '#274550'],
  faro:         ['#aab962', '#3373a6', '#ff6759', '#472889'],
};

const tau = Math.PI * 2;
function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function surface(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas.getContext('2d', {alpha: false});
}

// Palette order matches the official tracks: infield, landscape, signage and team.
const terrainColors = {
  forest:['#669646','#215446','#ffba34','#153d49'],
  jungle:['#589746','#154939','#feb639','#2c4748'],
  desert:['#edb875','#ce8052','#15dfca','#244466'],
  alpine:['#dde8f0','#82aabd','#ff674f','#205399'],
  meadow:['#7dc552','#356f52','#f0ff49','#145095'],
  city:['#50516a','#273954','#38e4ed','#be338c'],
  autumn:['#c8a849','#856847','#ff6b38','#6a2b4a'],
};
// Grid width and the basic playground theme can replace the biome and id.
// Resolve the original venue without modifying the prepared race settings.
const venueBiomes = {
  'ta-oval':'coast','ta-esses':'coast','ta-hairpin':'coast',
  puerto:'coast',aserradero:'forest',faro:'coast',
  'world-sahara':'desert','world-woodland':'forest','world-amalfi':'coast',
  'world-norway':'alpine','world-pyrenees':'alpine','world-reunion':'jungle',
  'world-tokyo':'city','world-bund':'city','world-grandprix':'meadow',
};

// Bake broad lighting, layered shoreline or banks, and fine surface grain once.
// World metres -> texture pixels, so the coastline follows the actual layout.
export function venueTerrain(circuit,weather=circuit.config.weather) {
  const {width}=circuit.config,place=rallyLocation(circuit.config),id=place?.id||circuit.config.raceBaseId||circuit.config.id;
  const biome=venueBiomes[id]||circuit.config.biome||'meadow';
  const palette=place?[place.top,place.coastal?place.water:place.base,place.accent,place.team]:terrainColors[biome]||palettes['ta-oval'];
  const random=randomSequence(Math.round(circuit.length*100));
  const coast=biome==='coast',forest=biome==='forest'||biome==='jungle';
  const desert=biome==='desert',snow=place?.kind==='fjord'||weather==='snow',city=biome==='city';
  const sunset=weather==='sunset',overcast=weather==='rain'||weather==='fog';
  const [grass,background]=palette;
  const bounds=new THREE.Box3().setFromPoints(circuit.samples);
  const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
  const span=Math.ceil(Math.max(size.x,size.z))+156;
  const ctx=surface(2048),ratio=ctx.canvas.width/span;
  ctx.setTransform(ratio,0,0,ratio,1024-center.x*ratio,1024-center.z*ratio);
  const left=center.x-span/2,top=center.z-span/2;
  ctx.fillStyle=background;
  ctx.fillRect(left,top,span,span);
  const road=new Path2D();
  for(const p of circuit.samples)road.lineTo(p.x,p.z);
  if(circuit.closed)road.closePath();
  ctx.lineJoin=ctx.lineCap='round';
  const band=(extra,color)=>{
    ctx.lineWidth=width+extra;ctx.strokeStyle=color;ctx.stroke(road);
  };
  const stage=stageType(circuit.config);
  if(stage){
    // Several translucent passes give the open ground a soft change of tone.
    const loose=stage==='mud'?'#ac6744':stage==='snow'?'#f4f8ff':'#ffcf80';
    for(let n=22;n>0;n--)band(n*1.6,loose+'24');
  }else if(coast){
    // Deep water, breakers, wet sand, then the dry upper beach.
    band(37,'#2ec2c6');band(32,'#7ce7db');band(30,'#e3fff4');
    band(29.1,'#e7b077');band(27,'#ffdc94');band(24,'#ffe7af');
    band(16.4,'#b47143');band(15.6,'#df9754');
    band(14.8,'#90583e');band(14.1,'#ffc573');
  }else if(desert){
    band(29,'#df9155');band(25,'#ffc578');band(24.2,'#ed9e59');
    band(17.2,'#c87a4a');band(16.1,'#fac086');
  }else{
    band(24,'#112e512b');band(21,snow?'#bdcfdf':city?'#434967':'#375e41');
    band(16,snow?'#a7c2d2':city?'#2d3549':'#304e3c');
  }
  if(!stage)band(13.6,grass);
  if(!stage&&!snow&&!desert&&!city){
    // Cut grass is confined to the banks. The dashed path follows the bend.
    ctx.setLineDash([4.4,4.4]);ctx.lineCap='butt';band(13.4,'#efff9f23');
    ctx.setLineDash([]);ctx.lineCap='round';
  }
  const light=ctx.createLinearGradient(left,top,left+span,top+span*.47);
  const tone=sunset?'#ffb5535c':overcast?'#bfdfff2a':'#fff49930';
  for(let i=0;i<=16;i++)light.addColorStop(i/16,i%2?tone:'#132d551c');
  ctx.fillStyle=light;ctx.fillRect(left,top,span,span);
  for(let i=0;i<6500;i++){
    const x=left+random()*span,z=top+random()*span;
    ctx.fillStyle=i%2?'#fffbd84d':'#0624472b';
    ctx.fillRect(x,z,.18+random()*(coast?1.92:desert?3.1:.58),.11+random()*.16);
  }
  // Small banks of clustered stones throw a consistent, short contact shadow.
  const count=Math.min(1600,Math.ceil(circuit.length*2.3));
  for(let i=0;i<count;i++){
    const u=i/count;
    const p=circuit.at(u,(i%2?1:-1)*(circuit.widthAt(u)/2+1.8+random()*11));
    const radius=.075+random()**3*.38;
    ctx.fillStyle='#15211f44';ctx.fillRect(p.x+.08,p.z+.08,radius*1.6,radius);
    ctx.fillStyle=coast||desert?'#fff0bdac':snow?'#ffffffbf':'#e5ee9566';
    ctx.fillRect(p.x,p.z,radius*1.6,radius);
  }
  return {ctx,span,center,palette,random,forest,coast,desert,snow,city,sunset,overcast,background,id,stage};
}

// Round glacial stones and river boulders. Moss thickens on the upper
// face of the warm basalt. Snow caps remain separate pieces on one pivot.
function riverStone(moss=false){
  const g=new THREE.SphereGeometry(.5,moss?11:8,moss?6:4);
  const p=g.getAttribute('position'),colors=[];
  const shade=new THREE.Color(),base=new THREE.Color('#574745'),lichen=new THREE.Color('#7d9834');
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,x*(1+.124*Math.sin(7*z+4*y)),y+.071*x-.06*z,z*(1+.113*Math.sin(6*x-5*y)));
    if(!moss)continue;
    const crest=y-.115*Math.sin(6*x+4*z);
    shade.copy(base).lerp(lichen,THREE.MathUtils.smoothstep(crest,.11,.37));
    shade.multiplyScalar(.66+.67*(y+.5));
    colors.push(shade.r,shade.g,shade.b);
  }
  if(moss)g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

// Instance each shape once per venue. No per-tree meshes or per-frame work.
function batcher(root,place) {
  const batches=new Map(), o=new THREE.Object3D();
  const shapes={
    box:()=>new THREE.BoxGeometry(),
    light:()=>new THREE.BoxGeometry(),
    trunk:()=>new THREE.CylinderGeometry(.36,.5,1,7),
    pine:firTier,
    crown:()=>place.kind==='fjord'?riverStone():new THREE.IcosahedronGeometry(.5,0),
    basalt:()=>riverStone(true),
    disc:()=>new THREE.CylinderGeometry(.5,.5,1,12),
    leaf:()=>palmLeaf(),
    falls:()=>new THREE.BoxGeometry(),
    sail:()=>{
      const sail=new THREE.BufferGeometry();
      sail.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,.02,1,0,1,.03],3));
      sail.computeVertexNormals();return sail;
    },
  };
  function add(kind,x,y,z,w,h,d,color,angle=0,tilt=0,roll=0,anchor) {
    if (!batches.has(kind)) batches.set(kind,[]);
    o.position.set(x,y,z); o.scale.set(w,h,d); o.rotation.set(tilt,angle,roll,'YXZ'); o.updateMatrix();
    batches.get(kind).push([o.matrix.clone(),color,anchor]);
  }
  function finish() {
    const material=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,flatShading:true});
    for (const [kind,items] of batches) {
      const lit=kind!=='light';
      const shader=kind==='falls'?cascadeMaterial(root.userData.clock):
        lit?material:new THREE.MeshBasicMaterial({toneMapped:false});
      const mesh=new THREE.InstancedMesh(shapes[kind](),kind==='pine'||kind==='basalt'?
        new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}):shader,items.length);
      const color=new THREE.Color();
      items.forEach(([matrix,tint,anchor],i)=>{
        mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint));
        bindRallyPiece(mesh,i,anchor);
      });
      // The final jungle pass retires the prototype 'venue-' plant batches.
      mesh.name=kind==='basalt'?'rally-basalt':'venue-'+kind;
      mesh.castShadow=mesh.receiveShadow=lit;mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }
  return {add,finish};
}

function cascadeMaterial(clock){
  const material=new THREE.MeshLambertMaterial();
  material.onBeforeCompile=shader=>{
    shader.uniforms.flowTime=clock;
    shader.vertexShader='varying vec2 chuteUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nchuteUV=uv;');
    shader.fragmentShader='uniform float flowTime; varying vec2 chuteUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      `#include <color_fragment>
      float stream=sin(chuteUV.x*73.+sin(chuteUV.y*4.+flowTime*8.));
      float drops=sin(chuteUV.y*27.+flowTime*19.+stream*4.);
      diffuseColor.rgb+=.27*(.6+.4*stream)*(.65+.35*drops)+.21*(1.-smoothstep(.0,.28,chuteUV.y));`);
  };
  return material;
}

// One overlapping skirt per whorl, with alternating high crotches and
// downturned tips. Dark undersides keep the snowy layers legible at speed.
function firTier(){
  const geo=new THREE.BufferGeometry(),xyz=[0,.47,0],tint=[1,1,1],idx=[];
  const n=12;
  for(let i=0;i<n*2;i++){
    const a=tau*i/(2*n),tip=(i%2===0);
    const r=(tip?.49:.29)*(1+.11*Math.sin(i*5.11));
    const y=(tip?-.46:-.19)+.065*Math.cos(i*2.72);
    xyz.push(Math.cos(a)*r,y,Math.sin(a)*r);
    const shade=tip?.99:.46;
    tint.push(shade*.96,shade,Math.min(1,shade*1.21));
    idx.push(0,1+(i+1)%(n*2),1+i);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

function palmLeaf() {
  // Curved, creased fronds with a pointed tip.
  const geo=new THREE.BufferGeometry(), xyz=[], idx=[];
  for (const [i,[z,w,y]] of [[0,.03,0],[.36,.17,.17],[.74,.13,.12],[1,.006,-.13]].entries()) {
    xyz.push(-w,y-w*.6,z,0,y,z,w,y-w*.6,z);
    const n=i*3;
    if(i)idx.push(n-3,n,n-2,n-2,n,n+1,n-2,n+1,n-1,n-1,n+1,n+2);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

function furnish(circuit, root, place, random) {
  const {add,finish}=batcher(root,place);
  const {accent,team}=place, white='#f7f8ea', ink='#13263a';
  const at=(meters,offset=0)=>circuit.at(meters/circuit.length,offset);
  const safe=(p,r)=>{const road=circuit.nearest(p.x,p.z);return road.distance>circuit.widthAt(road.progress)/2+r;};
  function block(p,y,w,h,d,color,tilt=0) {add('box',p.x,p.y+y,p.z,w,h,d,color,p.heading,tilt);}
  function seam(p,along,lateral=0) {
    return {...p,x:p.x+Math.sin(p.heading)*along+p.normal.x*lateral,z:p.z+Math.cos(p.heading)*along+p.normal.z*lateral};
  }
  if(stageType(circuit.config)){
    furnishLandscape(circuit,root,place,random,add,[]);
    finish();
    return;
  }
  // Keep every barrier aligned with the physical edge, including width changes.
  const count=Math.min(720,Math.ceil(circuit.length / 2.35));
  const wallColor=place.city?'#263554':place.forest?'#536063':place.kind==='desert'?'#915536':'#546176';
  for(const side of [-1,1]){
    const edge=i=>circuit.at(i/count,side*(circuit.widthAt(i/count)/2+.22));
    for(let i=0;i<count;i++){
      if(!circuit.hasRoad((i+.5)/count))continue;
      const a=edge(i),b=edge(i+1),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,heading:Math.atan2(b.x-a.x,b.z-a.z)};
      const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
      const tilt=-Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z));
      const cycle=i%10,low=place.city?.57:place.kind==='speedway'?.46:.32;
      block(mid,low*.42,.39,low*1.16,length+.055,cycle<3?team:wallColor,tilt);
      const pine=place.kind==='forest';
      const cap=pine?(cycle<2?'#e9b653':['#d6cbbb','#d6cbbb','#cdc3b5','#d6cebf'][i%4]):
        cycle<3?accent:cycle===3?white:place.city?'#475379':'#bec1b6';
      if(place.city&&cycle<3)add('light',mid.x,mid.y+low,mid.z,.42,.078,length+.02,cap,mid.heading,tilt);
      else block(mid,low,.42,.074,length+(pine?-.032:.02),cap,tilt);
    }
  }
  for(let n=0;n<TIME_ATTACK_GATES.length;n++){
    const u=n===0?0:TIME_ATTACK_GATES[n-1], finish=n===0, half=circuit.widthAt(u)/2;
    if(!circuit.hasRoad(u))continue;
    const sign=finish?accent:'#31e2fa';
    for(const side of [-1,1]){
      const post=circuit.at(u,side*(half+.9));
      const height=finish?4.2:2.1;
      block(post,height/2,.68,height,.74,ink);
      block(post,height-.33,.74,.64,.8,sign);
      block(post,.85,.74,.16,.8,white);
      if(finish){
        for(let i=0;i<4;i++)block(seam(post,0,side*.68),2.05+i*.48,.68,.49,.42,i%2?white:team);
      }
      if(!finish)block(circuit.at(u,side*(half-.98)),.083,1.92,.022,.31,sign);
    }
    if(!finish)for(let i=-3;i<=3;i++)block(circuit.at(u,i*(half-2.3)/3),.08,.48,.024,.14,'#b9f5ff');
  }
  for(let i=0;i<5;i++)for(const side of [-1,1]){
    const p=at(-4-i*5-(side+1)*1.15,side*2.65);
    block(p,.077,2.64,.018,.13,white);
    for(const s of [-1,1])block(seam(p,-.44,s*1.25),.077,.14,.018,.87,white);
  }

  // Team terraces, canopies, seated fans, and parallel access paths.
  function grandstand(p,side){
    block(p,.10,5.6,.27,15.7,'#a8afae');
    for(let row=0;row<4;row++) {
      const tier=seam(p,0,side*(row-1.5));
      block(tier,.4+row*.23,1,.6+row*.46,15,team);
      block(tier,.74+row*.46,.85,.12,14.9,row%2?white:accent);
      for(let i=0;i<19;i++){
        if(random()<.15)continue;
        const seat=seam(tier,(i-9)*.74);
        const jersey=[team,accent,white,'#e54536','#efb839','#305575'][Math.floor(random()*6)];
        block(seat,1.03+row*.46,.43,.54,.43,jersey);
        add('crown',seat.x,1.46+row*.46,seat.z,.44,.46,.45,random()>.5?'#c9885c':'#ffe0a2');
      }
    }
    for(const i of [-7.2,0,7.2])block(seam(p,i,side*2.32),2,.18,4,.18,ink);
    const awning=seam(p,0,side*1.28);
    block(awning,4.06,3.1,.22,16.1,white);block(seam(awning,0,-side*1.5),3.91,.21,.36,16.1,team);
    for(const m of [-6,-5,-4])block(seam(awning,m),4.19,3.1,.06,.66,accent);
  }
  const stands=[];
  for(const [m,side] of [[9,1],[-11,-1],[circuit.length*.51,1],[circuit.length*.72,-1]]){
    const p=at(m,side*(circuit.config.width/2+6.3));
    if(circuit.layout&&place.kind!=='speedway'&&m>10)continue;
    if(Math.abs(p.y)<.1&&Math.abs(p.pitch)<.01&&[-8,0,8].every(i=>safe(seam(p,i),3.6))){
      grandstand(p,side);stands.push(p);
    }
  }
  furnishLandscape(circuit,root,place,random,add,stands);
  finish();
}

// The next split is visible in world space. Bright arrows follow actual
// tangents and only preview the stretch ahead, including the final straight.
function racingLine(circuit,root) {
  const shape=new THREE.Shape();
  shape.moveTo(-.72,-.42);shape.lineTo(0,.02);shape.lineTo(.72,-.42);
  shape.lineTo(.72,-.07);shape.lineTo(0,.48);shape.lineTo(-.72,-.07);shape.closePath();
  const geometry=new THREE.ShapeGeometry(shape);geometry.rotateX(Math.PI/2);
  const material=new THREE.MeshBasicMaterial({color:'#ebffe0',depthWrite:false,transparent:true,opacity:.76,side:THREE.DoubleSide,toneMapped:false,forceSinglePass:true});
  const arrows=new THREE.InstancedMesh(geometry,material,7);
  arrows.frustumCulled=false; arrows.name='venue-driving-line';arrows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const marker=new THREE.Object3D(),color=new THREE.Color();
  // Bake once. Movement is distance-based, not a per-frame animation.
  const count=Math.max(1,Math.round(circuit.length/4.25));
  const samples=Array.from({length:count},(_,i)=>{
    const u=i/count,a=circuit.at(u),b=circuit.at(u+8/circuit.length);
    const bend=Math.atan2(Math.sin(b.heading-a.heading),Math.cos(b.heading-a.heading));
    marker.rotation.set(-a.pitch,a.heading,a.bank,'YXZ');marker.position.set(a.x,a.y+.105,a.z);
    marker.updateMatrix();
    return {matrix:marker.matrix.clone(),tint:Math.abs(bend)>.48?'#ffb937':'#d8ff5a'};
  });
  let last=-1;
  const update=progress=>{
    const first=Math.floor(progress*count)+1;
    if(first===last)return;
    last=first;
    for(let i=0;i<arrows.count;i++){
      const sample=samples[(first+i)%count];
      arrows.setMatrixAt(i,sample.matrix);
      arrows.setColorAt(i,color.set(sample.tint).multiplyScalar(1-i*.074));
    }
    arrows.instanceMatrix.needsUpdate=true;arrows.instanceColor.needsUpdate=true;
  };
  update(0); root.add(arrows);
  return update;
}

export function buildVenueBackdrop(circuit,place=rallyLocation(circuit.config)) {
  const random=randomSequence(Math.round(circuit.length*100));
  const root=new THREE.Group();root.name='time-attack-venue';
  root.userData.clock={value:0};
  if(circuit.config.mallorca)mallorcaScene(circuit,root,random);
  else if(circuit.config.iceland)icelandScene(circuit,root,random);
  else if(circuit.config.brasil)brasilScene(circuit,root,random);
  else if(circuit.config.japan)fujiScene(circuit,root,random);
  else if(circuit.config.sweden)swedishForestScene(circuit,root,random);
  else furnish(circuit,root,place,random);
  if(root.userData.vergeGround){
    dressRoadside(root,circuit,root.userData.vergeGround,stageType(circuit.config));
    delete root.userData.vergeGround;
  }
  if(stageType(circuit.config))exposeRallyProps(root);
  root.userData.forest?.finishVenue?.();
  return root;
}

export function buildTimeAttackVenue(world,circuit) {
  const place=rallyLocation(circuit.config);
  const grid=world.environment.getObjectByName('basic-grid');
  if(!grid||!place)return null;
  const root=buildVenueBackdrop(circuit,place);
  world.waveTime=root.getObjectByName('rally-water')?.material.userData.waveTime||
    (place.kind==='jungle'&&!circuit.config.brasil?root.userData.clock:undefined);
  const update=stageType(circuit.config)?null:racingLine(circuit,root);
  if(world.directionArrows)world.directionArrows.visible=false;
  grid.visible=false;
  const id=place.id.replace(/^world-/, '');
  if(!circuit.config.nord&&!circuit.config.nordLoop&&['norway','reunion','woodland','grandprix','pyrenees','amalfi'].includes(id))applyBiomeArt(root,circuit,id);
  world.environment.add(root);
  root.updateMatrixWorld(true);
  root.traverse(node=>{node.matrixAutoUpdate=false;});
  if(circuit.config.nordLoop||circuit.config.spring||circuit.config.sweden||circuit.config.japan||circuit.config.brasil||circuit.config.iceland||circuit.config.mallorca)world.occlusion?.bind(root,circuit);
  return update;
}
