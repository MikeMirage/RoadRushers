import { stageType,venueId } from './rally-stage.js';
import { pineKerb } from './rally-road.js';
import * as THREE from 'three';
import { markPlayerOccluder } from './local-occlusion.js';

/** The same banked, elevated surface is used in the workbench and in the game. */
export function roadRibbon(circuit,from,to,height,material,range=[0,1]) {
  const positions=[],uvs=[],indices=[],progress=[],routes=[];
  for(const span of circuit.roadRanges(range)){
    const count=Math.max(2,Math.ceil(circuit.count*(span[1]-span[0]))),base=positions.length/3;
    for(let i=0;i<=count;i++){
      const u=span[0]+(span[1]-span[0])*i/count;
      for(const edge of [from,to]){
        const offset=typeof edge==='function'?edge(u):edge,p=circuit.at(u,offset);
        positions.push(p.x,p.y+height,p.z);uvs.push(offset/8,u*circuit.length/8);routes.push(u);
      }
      if(i<count){const n=base+i*2;indices.push(n,n+2,n+1,n+1,n+2,n+3);progress.push(span[0]+(span[1]-span[0])*(i+.5)/count);}
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  geometry.userData.roadProgress=progress;
  const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;return markPlayerOccluder(mesh,routes);
}

export function trackStructures(circuit) {
  const group=new THREE.Group();if(!circuit.layout||stageType(circuit.config))return group;
  const deck=new THREE.MeshStandardMaterial({color:'#728a86',roughness:.85,side:THREE.DoubleSide});
  const positions=[],indices=[],routes=[];
  for(const side of [-1,1])for(const span of circuit.roadRanges()){
    const count=Math.max(2,Math.ceil(circuit.count*(span[1]-span[0])));
    for(let i=0;i<=count;i++){
      const u=span[0]+(span[1]-span[0])*i/count,p=circuit.at(u,side*(circuit.widthAt(u)/2+1));
      const n=positions.length/3;positions.push(p.x,p.y-.02,p.z,p.x,p.y-.65,p.z);routes.push(u,u);
      if(i<count)indices.push(n,n+2,n+1,n+1,n+2,n+3);
    }
  }
  const walls=new THREE.BufferGeometry();walls.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));walls.setIndex(indices);walls.computeVertexNormals();
  const edges=markPlayerOccluder(new THREE.Mesh(walls,deck),routes);edges.castShadow=edges.receiveShadow=true;group.add(edges);
  const bottom=roadRibbon(circuit,u=>-circuit.widthAt(u)/2-1,u=>circuit.widthAt(u)/2+1,-.65,deck);bottom.castShadow=true;group.add(bottom);
  const supports=[],beam=new THREE.Object3D();
  for(let distance=7;distance<circuit.length;distance+=12){
    const u=distance/circuit.length;if(!circuit.hasRoad(u))continue;const center=circuit.at(u);
    if(center.y<2.8)continue;
    for(const side of [-1,1]){
      const p=circuit.at(u,side*(circuit.widthAt(u)/2-.8));
      const lower=circuit.nearest(p.x,p.z,{exclude:u,window:.06});
      // Never place a pier in the lower carriageway.
      if(lower.distance<circuit.config.width/2+1.3&&p.y-lower.y>3)continue;
      const height=p.y-.65;beam.position.set(p.x,height/2-.04,p.z);beam.scale.set(.85,height,.85);beam.rotation.set(0,p.heading,0);beam.updateMatrix();supports.push(beam.matrix.clone());
    }
  }
  if(supports.length){const piers=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:'#c4c9b5',roughness:1}),supports.length);supports.forEach((m,i)=>piers.setMatrixAt(i,m));piers.castShadow=piers.receiveShadow=true;group.add(piers);}
  // Mark both solid lips without leaving a deck, rail, or support across the void.
  if(circuit.gaps.length){
    const markers=new THREE.Group();markers.name='jump-markers';
    const material=new THREE.MeshStandardMaterial({color:'#ffd85a',roughness:.8});
    for(const gap of circuit.gaps)for(const [u,sign] of [[gap.from,-1],[gap.to,1]]){
      const at=u+sign*.22/circuit.length,p=circuit.at(at),width=circuit.widthAt(at);
      const lip=new THREE.Mesh(new THREE.BoxGeometry(width,.06,.35),material);
      lip.name=sign<0?'takeoff-lip':'landing-lip';lip.position.set(p.x,p.y+.055,p.z);lip.rotation.set(-p.pitch,p.heading,0,'YXZ');markers.add(markPlayerOccluder(lip,at));
    }
    group.add(markers);
  }
  const tunnelMaterial=new THREE.MeshStandardMaterial({color:'#7a827e',roughness:.95}),portalMaterial=new THREE.MeshStandardMaterial({color:'#bdc3b1',roughness:.9});
  let tunnelCount=0;
  const tunnelSpans=[];
  for(const section of circuit.layout.sections){
    if(section.spec.kind!=='tunnel'&&!section.spec.tunnel)continue;
    const previous=tunnelSpans.at(-1);
    if(previous&&Math.abs(previous.to-section.from)<1e-6)previous.to=section.to;
    else tunnelSpans.push({from:section.from,to:section.to});
  }
  for(const span of tunnelSpans){
    const shell=new THREE.Group();shell.name='tunnel';
    const positions=[],indices=[],steps=Math.max(2,Math.ceil((span.to-span.from)/1.5));
    // Extrude an open-bottom concrete shell along the actual road, including bends.
    for(let i=0;i<=steps;i++){
      const u=(span.from+(span.to-span.from)*i/steps)/circuit.length,half=circuit.widthAt(u)/2;
      for(const [offset,height]of [[-half-1.55,0],[-half-1.55,5.4],[half+1.55,5.4],[half+1.55,0],[half+1,0],[half+1,4.8],[-half-1,4.8],[-half-1,0]]){
        const point=circuit.at(u,offset);positions.push(point.x,point.y+height,point.z);
      }
      if(i<steps)for(let j=0;j<8;j++){const a=i*8+j,b=i*8+(j+1)%8;indices.push(a,a+8,b,b,a+8,b+8);}
    }
    for(const ring of [0,steps*8])for(const [a,b,c,d]of [[0,1,6,7],[1,2,5,6],[2,3,4,5]]){
      const cap=[a,b,c,a,c,d].map(index=>ring+index);if(ring)cap.reverse();indices.push(...cap);
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const roof=markPlayerOccluder(new THREE.Mesh(geometry,tunnelMaterial));roof.castShadow=roof.receiveShadow=true;shell.add(roof);
    for(const distance of [span.from,span.to]){
      const u=distance/circuit.length,p=circuit.at(u),width=circuit.widthAt(u),portal=new THREE.Mesh(new THREE.BoxGeometry(width+3.2,.45,.5),portalMaterial);
      portal.position.set(p.x,p.y+4.9,p.z);portal.rotation.y=p.heading;portal.castShadow=true;shell.add(markPlayerOccluder(portal));
    }
    group.add(shell);tunnelCount++;
  }
  if(!tunnelCount){tunnelMaterial.dispose();portalMaterial.dispose();}
  return group;
}

// The lateral collision plane is at half the measured road width. Keep the
// entire painted band inside it and leave a visible asphalt apron outside.
export const CURB = Object.freeze({ outer: .36, inner: 1.00, stripe: .14, interval: 2.3, crown: .016 });
const ROAD_Y = .035;

// Test the tyre contact patches rather than the car's centre. This is only
// used by the audio mixer, never as a simulation impulse or a contact event.
export function onCurb(car) {
  const {road,vehicle,circuit}=car;
  if(car.rally || !road || !car.grounded || !road.supported || car.edgeTouching) return false;
  const half=circuit.widthAt(road.progress)/2;
  const track=(vehicle.handling?.track ?? (vehicle.bodyWidth ?? 1.8)*.82)/2;
  const axle=(vehicle.handling?.wheelbase ?? (vehicle.bodyLength ?? 3.35)*.62)/2;
  if(Math.abs(road.offset)+track+axle < half-CURB.inner-.09)return false;
  const sin=Math.sin(car.heading),cos=Math.cos(car.heading);
  const along=(sin*road.nx+cos*road.nz)*axle,across=(cos*road.nx-sin*road.nz)*track;
  for(const a of [-along,along])for(const b of [-across,across]){
    const inset=half-Math.abs(road.offset+a+b);
    if(inset>=CURB.outer-.09 && inset<=CURB.inner+.09)return true;
  }
  return false;
}

/** Two continuous strips, a shallow bevel and white edge paint in one draw.
 * Match roadRibbon's exact samples, including width changes, banks and gaps.
 * Reuse stations except at paint changes, where hard colour edges matter. */
export function trackCurbs(circuit){
  if(stageType(circuit.config))return new THREE.Group();
  const positions=[],colors=[],indices=[],routes=[];
  const paintUv=venueId(circuit.config)==='world-woodland'?[]:null;
  const white=new THREE.Color('#fff9e9'),red=new THREE.Color('#d72c32');
  const panels=Math.max(2,2*Math.round(circuit.length/(2*CURB.interval)));
  const profile=[
    [CURB.outer,.005,.67],[CURB.outer+.095,CURB.crown,.92],
    [CURB.inner-.10,CURB.crown,1],[CURB.inner,.005,.83],
    [CURB.inner+.04,.006,1],[CURB.inner+.04+CURB.stripe,.006,1],
  ];
  for(const [from,to] of circuit.roadRanges()){
    const count=Math.max(2,Math.ceil(circuit.count*(to-from)));
    for(const side of [-1,1]){
      const row=(u,paint)=>{
        const center=circuit.at(u),half=circuit.widthAt(u)*.5,bank=Math.tan(center.bank);
        const base=positions.length/3;
        for(const [inset,y,shade] of profile){
          const off=side*(half-inset),color=inset>CURB.inner?white:paint;
          positions.push(center.x+center.normal.x*off,center.y+bank*off+ROAD_Y+y,center.z+center.normal.z*off);
          colors.push(color.r*shade,color.g*shade,color.b*shade);
          routes.push(u);
          if(paintUv)paintUv.push(inset,side*u*circuit.length);
        }
        return base;
      };
      let lastColor,previous;
      for(let i=0;i<count;i++){
        const u=from+(to-from)*i/count,v=from+(to-from)*(i+1)/count;
        const paint=Math.floor((u+v)*.5*panels)%2?red:white;
        const a=paint===lastColor?previous:row(u,paint),b=row(v,paint);
        for(const k of [0,1,2,4]){
          const l=a+k,r=b+k;
          if(side===1)indices.push(l,l+1,r,r,l+1,r+1);
          else indices.push(l,r,l+1,l+1,r,r+1);
        }
        lastColor=paint;previous=b;
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const curbs=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({
    vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  if(paintUv){
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(paintUv,2));
    pineKerb(curbs.material);
  }
  curbs.name='track-curbs';curbs.receiveShadow=true;
  return markPlayerOccluder(curbs,routes);
}
