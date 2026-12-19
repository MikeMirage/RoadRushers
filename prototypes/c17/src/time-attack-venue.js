import * as THREE from 'three';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';
import { rallyLocation, furnishLandscape } from './rally-landscape.js';

// Official courses only. The ribbon, its surfaces and all collisions
// still belong to World / Circuit. Nothing in this module enters the simulation.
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
  const {width}=circuit.config,id=circuit.config.raceBaseId||circuit.config.id;
  const biome=venueBiomes[id]||circuit.config.biome||'meadow';
  const palette=palettes[id]||terrainColors[biome]||palettes['ta-oval'];
  const random=randomSequence(Math.round(circuit.length*100));
  const coast=biome==='coast',forest=biome==='forest'||biome==='jungle';
  const desert=biome==='desert',snow=biome==='alpine',city=biome==='city';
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
  if(coast){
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
  band(13.6,grass);
  if(!snow&&!desert&&!city){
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
  return {ctx,span,center,palette,random,forest,coast,desert,snow,city,sunset,overcast,background,id};
}

// Instance each shape once per venue. No per-tree meshes or per-frame work.
function batcher(root) {
  const batches=new Map(), o=new THREE.Object3D();
  const shapes={
    box:()=>new THREE.BoxGeometry(),
    light:()=>new THREE.BoxGeometry(),
    trunk:()=>new THREE.CylinderGeometry(.36,.5,1,7),
    pine:()=>new THREE.ConeGeometry(.5,1,8),
    crown:()=>new THREE.IcosahedronGeometry(.5,0),
    disc:()=>new THREE.CylinderGeometry(.5,.5,1,12),
    leaf:()=>palmLeaf(),
  };
  function add(kind,x,y,z,w,h,d,color,angle=0,tilt=0,roll=0) {
    if (!batches.has(kind)) batches.set(kind,[]);
    o.position.set(x,y,z); o.scale.set(w,h,d); o.rotation.set(tilt,angle,roll,'YXZ'); o.updateMatrix();
    batches.get(kind).push([o.matrix.clone(),color]);
  }
  function finish() {
    const material=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,flatShading:true});
    for (const [kind,items] of batches) {
      const lit=kind!=='light';
      const shader=lit?material:new THREE.MeshBasicMaterial({toneMapped:false});
      const mesh=new THREE.InstancedMesh(shapes[kind](),shader,items.length);
      const color=new THREE.Color();
      items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint));});
      mesh.name='venue-'+kind; mesh.castShadow=mesh.receiveShadow=lit; mesh.computeBoundingSphere();
      root.add(mesh);
    }
  }
  return {add,finish};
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
  const {add,finish}=batcher(root);
  const {accent,team}=place, white='#f7f8ea', ink='#13263a';
  const at=(meters,offset=0)=>circuit.at(meters/circuit.length,offset);
  const safe=(p,r)=>{const road=circuit.nearest(p.x,p.z);return road.distance>circuit.widthAt(road.progress)/2+r;};
  function block(p,y,w,h,d,color,tilt=0) {add('box',p.x,p.y+y,p.z,w,h,d,color,p.heading,tilt);}
  function seam(p,along,lateral=0) {
    return {...p,x:p.x+Math.sin(p.heading)*along+p.normal.x*lateral,z:p.z+Math.cos(p.heading)*along+p.normal.z*lateral};
  }
  // Keep every barrier aligned with the physical edge, including width changes.
  const count=Math.ceil(circuit.length / 2.35);
  for(const side of [-1,1]){
    const edge=i=>circuit.at(i/count,side*(circuit.widthAt(i/count)/2+.43));
    for(let i=0;i<count;i++){
      const a=edge(i),b=edge(i+1),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,heading:Math.atan2(b.x-a.x,b.z-a.z)};
      const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
      const tilt=-Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z));
      block(mid,.26,.37,.58,length+.08,Math.floor(i/3)%2?team:white,tilt);
      block(mid,.58,.4,.09,length+.08,i%6<3?accent:white,tilt);
    }
  }
  for(let n=0;n<TIME_ATTACK_GATES.length;n++){
    const u=n===0?0:TIME_ATTACK_GATES[n-1], finish=n===0, half=circuit.widthAt(u)/2;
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
  const count=Math.round(circuit.length/4.25);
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

export function buildTimeAttackVenue(world,circuit) {
  const place=rallyLocation(circuit.config);
  const grid=world.environment.getObjectByName('basic-grid');
  if(!grid||!place)return null;
  const random=randomSequence(Math.round(circuit.length*100));
  const root=new THREE.Group();root.name='time-attack-venue';
  furnish(circuit,root,place,random);
  world.waveTime=root.getObjectByName('rally-water')?.material.userData.waveTime;
  const update=racingLine(circuit,root);
  world.directionArrows.visible=false;
  grid.visible=false;
  world.environment.add(root);
  root.updateMatrixWorld(true);
  root.traverse(node=>{node.matrixAutoUpdate=false;});
  return update;
}
