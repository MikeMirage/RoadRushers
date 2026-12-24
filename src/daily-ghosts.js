import {BufferGeometry, DataTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial,
  NearestFilter, Sprite, SpriteMaterial} from 'three';
import {sampleGhost, validGhost} from './ghost.js';

// A single faceted shell for all four cars. +Z is the nose, Y is road height.
// Vertex brightness separates glass, roof, tyres and shoulders without lights.
function silhouette() {
  const vertices = [], colors = [];
  function face(light, ...points) {
    for (let i=2;i<points.length;i++) {
      vertices.push(...points[0],...points[i-1],...points[i]);
      for(let j=0;j<3;j++) colors.push(light,light,light);
    }
  }
  function ring(y, width, back, front, cut) {
    const w=width, a=w-cut;
    return [[-a,y,back],[a,y,back],[w,y,back+cut],[w,y,front-cut],
      [a,y,front],[-a,y,front],[-w,y,front-cut],[-w,y,back+cut]];
  }
  const rings=[
    ring(.18,.75,-1.62,1.66,.14),
    ring(.45,.84,-1.72,1.76,.14),
    ring(.56,.84,-1.72,1.76,.14),
    ring(.69,.78,-1.66,1.48,.13),
    ring(.72,.72,-1.26,.94,.13),
    ring(1.17,.57,-.77,.35,.11),
    ring(1.21,.50,-.69,.29,.09)
  ];
  for (let k=1;k<rings.length;k++) {
    const a=rings[k-1], b=rings[k];
    for (let i=0;i<8;i++) {
      const j=(i+1)%8;
      const light=[.26,1,.53,.9,.16,.68][k-1];
      face(i%2 ? light*.72 : light,a[i],b[i],b[j],a[j]);
    }
  }
  face(1,...rings.at(-1).slice().reverse());
  for (const side of [-1,1]) for (const z of [-1.12,1.15]) {
    const disc=[];
    for (let i=0;i<10;i++) {
      const a=i*side*Math.PI/5;
      disc.push([side*.85,.31+Math.cos(a)*.31,z+Math.sin(a)*.31]);
    }
    for (let i=0;i<disc.length;i++) {
      const a=disc[i],b=disc[(i+1)%disc.length];
      face(.10,b,a,[side*.63,a[1],a[2]],[side*.63,b[1],b[2]]);
    }
    face(.07,...disc);
    face(.82,...disc.map(([x,y,d])=>[x, .31+(y-.31)*.54,z+(d-z)*.54]));
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.computeBoundingSphere();
  return geometry;
}

// Three-bit scanlines for #0–9. No DOM, font load or canvas per frame.
const glyphs = {
  '#':[10,31,10,31,10],0:[7,5,5,5,7],1:[2,6,2,2,7],2:[7,1,7,4,7],3:[7,1,7,1,7],
  4:[5,5,7,1,1],5:[7,4,7,1,7],6:[7,4,7,5,7],7:[7,1,2,2,2],8:[7,5,7,5,7],9:[7,5,7,1,7]
};
function badge(place, color) {
  const text='#'+place, width=5+4*text.length, height=9;
  const pixels=new Uint8Array(width*height*4);
  for (let i=0;i<pixels.length;i+=4) pixels.set([3,8,21,202],i);
  let left=2;
  for (const symbol of text) {
    const n=symbol==='#'?5:3;
    glyphs[symbol].forEach((bits,y)=>{
      for(let x=0;x<n;x++) if(bits & (1 << (n-x-1)))
        pixels.set([255,255,255,255],((6-y)*width+left+x)*4);
    });
    left+=n+1;
  }
  const map=new DataTexture(pixels,width,height);
  map.minFilter=map.magFilter=NearestFilter;
  map.needsUpdate=true;
  const label=new Sprite(new SpriteMaterial({map,color,depthWrite:false,toneMapped:false}));
  label.scale.set(width*.055,height*.055,1);
  label.position.y=1.72;
  label.renderOrder=3;
  return label;
}

/** Lap-relative time can seek in either direction. No physics or race registrations. */
export function createDailyGhosts(world, rivals) {
  const entries=[];
  let geometry;
  for(const rival of Array.isArray(rivals)?rivals:[]) {
    const {delta,place,record}=rival||{};
    if(!world?.scene || ![-2,-1,1,2].includes(delta) || entries.some(e=>e.delta===delta)
        || !Number.isSafeInteger(place) || place<1 || !validGhost(record)) continue;
    const color=delta<0?0x65faff:0xff69da;
    geometry??=silhouette();
    const mesh=new Mesh(geometry,new MeshBasicMaterial({
      color,vertexColors:true,transparent:true,opacity:.32,depthWrite:false,toneMapped:false
    }));
    mesh.name='daily-ghost-'+delta;
    mesh.visible=false;
    mesh.renderOrder=2;
    const label=badge(place,color);
    mesh.add(label);
    world.scene.add(mesh);
    entries.push({delta,mesh,label,record,pose:{}});
    if(entries.length===4)break;
  }
  function update(timeSeconds,visible=true) {
    const active=visible && Number.isFinite(timeSeconds) && timeSeconds>=0;
    const player=world?.car?.position;
    for(const entry of entries) {
      const {mesh,label,record,pose}=entry;
      mesh.visible=Boolean(active && timeSeconds<record.duration && sampleGhost(record,timeSeconds,pose));
      if(!mesh.visible)continue;
      mesh.position.set(pose.x,pose.y+.075,pose.z);
      mesh.rotation.set(-pose.pitch,pose.heading,pose.roll,'YXZ');
      const distance=player?mesh.position.distanceTo(player):Infinity;
      mesh.material.opacity=.06+.26*Math.min(1,distance/3.5);
      label.visible=!player || (distance>2.6 && distance<65);
      // At the start and in close packs, leave only one number per cluster.
      if(label.visible)for(const other of entries) {
        if(entry===other)break;
        if(other.mesh.visible && other.label.visible && mesh.position.distanceToSquared(other.mesh.position)<2.25) {
          label.visible=false;
          break;
        }
      }
    }
  }
  function dispose() {
    for(const {mesh,label} of entries) {
      mesh.removeFromParent();
      mesh.material.dispose();
      label.material.map.dispose();
      label.material.dispose();
    }
    entries.length=0;
    geometry?.dispose();
    geometry=null;
  }
  return {update,dispose};
}
