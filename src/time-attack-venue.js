import * as THREE from 'three';
import { TIME_ATTACK_GATES } from './time-attack-splits.js';

// Flat, closed official courses only. The ribbon, its surfaces and all collisions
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
function attachTexture(material, ctx) {
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  material.map = texture;
  material.needsUpdate = true;
  material.addEventListener('dispose', () => texture.dispose());
  return texture;
}

// A single baked surface for the beach, surf, mown infield and runoff.
// World metres -> texture pixels, so the coastline follows the actual layout.
export function venueTerrain(circuit) {
  const palette=palettes[circuit.config.id]||palettes['ta-oval'];
  const random=randomSequence(Math.round(circuit.length*100));
  const forest=circuit.config.biome==='forest';
  const [grass, water, accent, team] = palette;
  const bounds = new THREE.Box3().setFromPoints(circuit.samples);
  const center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
  const span = Math.ceil(Math.max(size.x, size.z)) + 156;
  const ctx = surface(2048), ratio = ctx.canvas.width / span;
  ctx.setTransform(ratio, 0, 0, ratio, 1024 - center.x * ratio, 1024 - center.z * ratio);
  ctx.fillStyle = forest ? '#386a51' : water;
  ctx.fillRect(center.x - span/2, center.z - span/2, span, span);
  for (let i = 0; i < 3600; i++) {
    ctx.fillStyle = random() > .45 ? '#ffffff32' : '#052f5320';
    ctx.fillRect(center.x + (random()-.5)*span, center.z + (random()-.5)*span, .25+random()*2.2, .08+random()*.22);
  }
  const road = new Path2D();
  for (const p of circuit.samples) road.lineTo(p.x, p.z);
  road.closePath();
  ctx.lineJoin = ctx.lineCap = 'round';
  const stroke = (width, color) => {
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(road);
  };
  const width = circuit.config.width;
  if (!forest) {
    stroke(width + 37, '#4dced2'); stroke(width + 32, '#7ae0d9');
    stroke(width + 30, '#dbfff2'); stroke(width + 29, '#f1d29a');
    stroke(width + 24, '#ffe0a9');
  }
  stroke(width + 21, '#427b55'); stroke(width + 20.3, grass);
  // Infield stripes and speckled tufts avoid the look of an infinite grid.
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  const turf = new Path2D();
  for (const side of [1,-1]) {
    for (let i=0;i<=240;i++) {
      const p = circuit.at(i/240, side*(width/2 + 9.9));
      if (i === 0) turf.moveTo(p.x,p.z); else turf.lineTo(p.x,p.z);
    }
    turf.closePath();
  }
  ctx.clip(turf,'evenodd');
  ctx.rotate(.48);
  ctx.fillStyle = '#ffffff17';
  for (let x=-300;x<300;x+=8) ctx.fillRect(x, -320, 4, 640);
  for (let i=0;i<9500;i++) {
    ctx.fillStyle = i%2 ? '#183e3028' : '#ffffe040';
    ctx.fillRect((random()-.5)*380,(random()-.5)*320,.15+random()*.45,.19);
  }
  ctx.restore();
  stroke(width + 5.2,'#22364e42'); stroke(width + 4.6,team);
  stroke(width + 4.1,accent); stroke(width + 3.4,team);
  return {ctx,span,center,palette,random,forest};
}

function landscape({ctx,span,center}) {
  const material = new THREE.MeshLambertMaterial({color:'#bcbcbc'});
  attachTexture(material,ctx);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(span,span),material);
  ground.name = 'venue-island'; ground.rotation.x = -Math.PI/2;
  ground.position.set(center.x,-.045,center.z); ground.receiveShadow = true;
  return ground;
}

function dressRoad(world, random) {
  const ctx = surface(256);
  ctx.fillStyle='#484f5c'; ctx.fillRect(0,0,256,256);
  for (let i=0;i<19000;i++) {
    ctx.fillStyle = i%2 ? '#b4c9e019' : '#10162a22';
    ctx.fillRect(random()*256, random()*256, random()*1.8, random()*2);
  }
  const gradient=ctx.createLinearGradient(0,0,256,0);
  for (const [x,a] of [[0,0],[.18,.18],[.23,.26],[.31,.12],[.5,0],[.69,.12],[.77,.26],[.82,.18],[1,0]]) {
    gradient.addColorStop(x,`rgba(5,14,28,${a})`);
  }
  ctx.fillStyle=gradient; ctx.fillRect(0,0,256,256);
  const asphalt=world.roadMaterials[0];
  asphalt.color.set('#c4c6d1');
  const map=attachTexture(asphalt,ctx);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(.56,1); map.offset.x=.5;
  world.directionArrows.visible=false;
}

// Instance each shape once per venue. No per-tree meshes or per-frame work.
function batcher(root) {
  const batches=new Map(), o=new THREE.Object3D();
  const shapes={
    box:()=>new THREE.BoxGeometry(),
    trunk:()=>new THREE.CylinderGeometry(.36,.5,1,7),
    pine:()=>new THREE.ConeGeometry(.5,1,8),
    crown:()=>new THREE.IcosahedronGeometry(.5,0),
    disc:()=>new THREE.CylinderGeometry(.5,.5,1,12),
    leaf:()=>palmLeaf(),
  };
  function add(kind,x,y,z,w,h,d,color,angle=0,tilt=0) {
    if (!batches.has(kind)) batches.set(kind,[]);
    o.position.set(x,y,z); o.scale.set(w,h,d); o.rotation.set(tilt,angle,0,'YXZ'); o.updateMatrix();
    batches.get(kind).push([o.matrix.clone(),color]);
  }
  function finish() {
    const material=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide,flatShading:true});
    for (const [kind,items] of batches) {
      const mesh=new THREE.InstancedMesh(shapes[kind](),material,items.length);
      const color=new THREE.Color();
      items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint));});
      mesh.name='venue-'+kind; mesh.castShadow=mesh.receiveShadow=true; mesh.computeBoundingSphere();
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

function furnish(circuit, root, palette, random, forest) {
  const {add,finish}=batcher(root);
  const [, ,accent,team]=palette, white='#f7f8ea', ink='#13263a';
  const at=(meters,offset=0)=>circuit.at(meters/circuit.length,offset);
  const safe=(p,r)=>{const road=circuit.nearest(p.x,p.z);return road.distance>circuit.widthAt(road.progress)/2+r;};
  function block(p,y,w,h,d,color,tilt=0) {add('box',p.x,y,p.z,w,h,d,color,p.heading,tilt);}
  function seam(p,along,lateral=0) {
    return {...p,x:p.x+Math.sin(p.heading)*along+p.normal.x*lateral,z:p.z+Math.cos(p.heading)*along+p.normal.z*lateral};
  }
  // Keep every barrier aligned with the physical edge, including width changes.
  const count=Math.ceil(circuit.length / 2.35);
  for(const side of [-1,1]){
    const edge=i=>circuit.at(i/count,side*(circuit.widthAt(i/count)/2+.43));
    for(let i=0;i<count;i++){
      const a=edge(i),b=edge(i+1),mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2,heading:Math.atan2(b.x-a.x,b.z-a.z)};
      const length=Math.hypot(b.x-a.x,b.z-a.z);
      block(mid,.26,.37,.58,length+.08,Math.floor(i/3)%2?team:white);
      block(mid,.58,.4,.09,length+.08,i%6<3?accent:white);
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
    if([-8,0,8].every(i=>safe(seam(p,i),3.6))){
      grandstand(p,side);stands.push(p);
    }
  }
  for(let m=0;m<circuit.length;m+=5.3){
    for(const side of [-1,1]){
      const offset=circuit.widthAt(m/circuit.length)/2+4+random()*4.7;
      const p=at(m,offset*side);
      if(!safe(p,3.35)||stands.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<10))continue;
      const scale=.72+random()*.55, heading=random()*tau;
      if(random()<.36) {
        for(let i=0;i<4;i++){
          const b=seam(p,i*.87-1.3),h=.57+random()*.77;
          add('crown',b.x,h*.32,b.z,h*1.7,h,h*1.7,i%2?'#2a8857':'#78ab42',heading);
        }
        continue;
      }
      if(forest || circuit.config.id==='ta-hairpin') {
        add('trunk',p.x,.79,p.z,.62,1.67,.62,'#965b3b');
        for(let i=0;i<3;i++)add('pine',p.x,(1.9+i*1.39)*scale,p.z,(4.35-i*.87)*scale,3.3*scale,(4.35-i*.87)*scale,['#105949','#267950','#4d984e'][i],heading);
      } else {
        const h=scale*4.15;
        add('trunk',p.x,h/2,p.z,.49,h,.49,'#ac7249');
        for(let i=0;i<8;i++){
          const a=heading+i*tau/8, l=scale*(2.35+random()*.82);
          add('leaf',p.x,h,p.z,l,l,l,['#197960','#3e9b4b','#69b545','#2c8e54'][i%4],a,i%2?.14:-.11);
        }
        add('crown',p.x,h,p.z,.7,.67,.64,'#a0c937');
      }
    }
  }
  // Painted channel buoys and tiny moored boats outside the racing island.
  if(!forest)for(let m=0;m<circuit.length;m+=18) {
    const p=at(m,-(circuit.config.width/2+21+random()*6));
    if(!safe(p,19))continue;
    if(random()>.42){
      add('disc',p.x,.23,p.z,.77,.57,.77,'#ff6844');
      add('disc',p.x,.56,p.z,.52,.19,.52,white);
    }else{
      block(p,.31,1.88,.59,4.5,white);block(seam(p,-.31),.7,1.36,.29,2.6,team);
      block(seam(p,.39),1.06,1.16,.56,1.3,'#c8f2f4');block(seam(p,.39),1.40,1.48,.14,1.69,white);
    }
  }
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
    marker.rotation.y=a.heading;marker.position.set(a.x,a.y+.105,a.z);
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
  const palette=palettes[circuit.config.id];
  const grid=world.environment.getObjectByName('basic-grid');
  if(!grid||!palette||circuit.layout)return null;
  const terrain=venueTerrain(circuit);
  const {random,forest}=terrain;
  const root=new THREE.Group();root.name='time-attack-venue';
  root.add(landscape(terrain));
  furnish(circuit,root,palette,random,forest);
  const update=racingLine(circuit,root);
  dressRoad(world,random);
  grid.visible=false;
  world.environment.add(root);
  root.updateMatrixWorld(true);
  root.traverse(node=>{node.matrixAutoUpdate=false;});
  return update;
}
