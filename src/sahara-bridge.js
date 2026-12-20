import * as THREE from 'three';
import {bankHeight,smoothStep} from './rally-stage.js';

// The collision plane runs through the span, the planks rise above it.
export const DECK_TOP=.017;

// One local frame drives the inlet, tyre contact, planks and plume cut-off.
// The deck replaces a straight section. Width follows the grid selection.
export function timberCrossing(circuit){
  if(!circuit.config.saharaRoute&&!circuit.config.nord)return null;
  const span=circuit.layout.sections.find(s=>s.spec.kind==='bridge');
  return span?bridgeSite(circuit,span,true):null;
}
export function bridgeSite(circuit,span,wood){
  const progress=(span.from+span.to)*.5/circuit.length;
  const p=circuit.at(progress),half=(span.to-span.from)*.5;
  const width=circuit.widthAt(progress),edge=width*.5+.9;
  const height=p.y+bankHeight(circuit.config.nord||circuit.config.nordLoop?'snow':'sand',-width*.5,span.from);
  const lateral=(x,z)=>(x-p.x)*p.normal.x+(z-p.z)*p.normal.z;
  const along=(x,z)=>(x-p.x)*p.tangent.x+(z-p.z)*p.tangent.z;
  const onDeck=(x,z)=>Math.abs(along(x,z))<=half&&Math.abs(lateral(x,z))<=edge;
  function channel(x,z){
    const u=lateral(x,z);
    if(Math.abs(u)>62)return 0;
    const drift=smoothStep(edge-1,edge+5,Math.abs(u))*(1.85*Math.sin(.64*u)+.71*Math.cos(u*1.1))+
      smoothStep(8,38,Math.abs(u))*(5*Math.sin(u*.145)+.16*u);
    const d=Math.abs(along(x,z)-drift);
    const tip=smoothStep(edge-.5,edge+6,Math.abs(u))*(2+1.6*Math.sin(u*1.12));
    return (1-smoothStep(half-8+tip,half-1.7+tip,d))*(1-smoothStep(32,62,Math.abs(u)));
  }
  return {p,span,half,width,edge,height,channel,onDeck,wood,frost:!!circuit.config.nord};
}

// Assemble the entire trestle in one static indexed draw. UVs follow the
// fibres of each plank, independent of the compass bearing of the crossing.
export function addTrestle(root,site){
  const {p,edge,half,height}=site;
  const box=new THREE.BoxGeometry(),v=new THREE.Vector3(),q=new THREE.Quaternion();
  const pos=[],indices=[],col=[],wood=[],c=new THREE.Color(),e=new THREE.Euler();
  const unit=box.attributes.position;
  function beam(x,y,z,w,h,l,tint,rx=0,rz=0,board=-1){
    q.setFromEuler(e.set(rx,0,rz));
    const start=pos.length/3;
    c.setHex(tint);
    for(let k=0;k<unit.count;k++){
      v.fromBufferAttribute(unit,k);
      wood.push(v.x*w,v.z,board);
      v.set(v.x*w,v.y*h,v.z*l).applyQuaternion(q);
      pos.push(x+v.x,y+v.y,z+v.z);col.push(c.r,c.g,c.b);
    }
    for(const k of box.index.array)indices.push(start+k);
  }
  const timber=[0xc28351,0xb57446,0xba7747,0xcc915d,0xd59457,0xc5844a,0xb97946];
  const dark=0x623523,iron=0x433331;
  const count=Math.round(2*half/.59),step=2*half/count;
  beam(0,-.22,0,2*edge-.3,.24,2*half,dark);
  for(const side of [-1,1]){
    // Sills frame both approach joints above the sculpted sand lip.
    beam(0,.007,side*(half-1.32),edge*2,.087,.34,0x885332);
    for(const col of [-1,1]){
      beam(col*(edge-.51),.08,side*(half-1.32),.34,.09,.38,iron);
      beam(col*(edge-.1),.12,side*(half-1.32),.53,.92,.58,dark);
      beam(col*(edge-.1),.55,side*(half-1.32),.57,.17,.63,0xdb963e);
    }
  }
  for(let i=0;i<count;i++){
    const z=-half+(i+.5)*step;
    beam(0,DECK_TOP-.09,z,2*edge+.14+.1*Math.sin(i*41),.18,step-.019,
      timber[(i*13+Math.floor(i*.41))%timber.length],0,0,i);
  }
  const bays=Math.ceil(half/3.5),gap=2*half/bays;
  for(const side of [-1,1]){
    const x=(edge-.06)*side;
    beam(x*.79,-.52,0,.5,.59,2*half,dark);
    // Narrow timber capping, iron straps and little ochre bindings.
    beam(x,.045,0,.2,.16,2*half,0x8c5035);
    for(let b=0;b<=bays;b++){
      const z=-half+gap*b;
      beam(x,.31,z,.27,1.49,.29,0x8f4f30);
      beam(x,.79,z,.295,.13,.315,0xf6b844);
      beam(x,1.044,z,.31,.08,.34,iron);
      if(b%2===0||b===bays){
        beam(x*.79,-(height+3)*.5,z,.62,height+2.4,.72,dark);
        beam(x*.79,-1.26,z,.66,.22,.78,iron);
        beam(x*.53,-2.77,z,.36,Math.hypot(x*.55,4.4),.4,0x95562e,0,-side*Math.atan2(Math.abs(x)*.55,4.4));
        if(side>0)beam(0,-.95,z,edge*2.12,.42,.78,0x87452b);
      }
      if(b===bays)break;
      // Sag between posts instead of a racing barrier.
      for(let j=0;j<6;j++){
        const rope=t=>.85-.29*Math.sin(Math.PI*t);
        const a=rope(j/6),d=rope((j+1)/6);
        beam(x,(a+d)/2,z+gap*(j+.5)/6,.061,.058,Math.hypot(gap/6,d-a)+.019,0xe1b576,-Math.atan2(d-a,gap/6));
      }
    }
  }
  box.dispose();
  const g=new THREE.BufferGeometry();
  for(const [key,values] of [['position',pos],['color',col],['wood',wood]])
    g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
  g.setIndex(indices);g.computeVertexNormals();
  const mat=new THREE.MeshLambertMaterial({vertexColors:true});
  mat.customProgramCacheKey=()=>site.frost?'prl-icy-planks':'prl-dry-planks';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.boltLine={value:edge-.59};
    shader.vertexShader='attribute vec3 wood; varying vec3 vWood;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWood=wood;');
    shader.fragmentShader='varying vec3 vWood; uniform float boltLine;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vWood.z>=0.){
          float u=vWood.x, v=vWood.y, seed=vWood.z*7.918;
          float warp=v+.052*sin(1.9*u+seed)+.03*sin(u*3.13-seed+4.2*v);
          float grain=sin(warp*33.+seed+.8*sin(5.*v+u))+.54*sin(warp*67.+seed);
          float bevel=smoothstep(.35,.5,abs(v));
          float bolts=length(vec2(abs(u)-boltLine,v*.59));
          float worn=1.-smoothstep(.14,.48,abs(abs(u)-.89+.09*sin(seed*.05)));
          diffuseColor.rgb*=1.+.054*grain-.27*bevel-.16*worn+.075*sin(.81*u+seed);
          ${site.frost?`
          float z=(vWood.z+v+.5)*${step.toFixed(6)}-${half.toFixed(2)};
          float wave=.19*sin(1.8*u+.72*z)+.08*sin(3.21*z+u)+grain*.018;
          float rim=smoothstep(.59,.94,abs(u)/(boltLine+.59)+.08*wave);
          float ice=1.-smoothstep(.44,1.06,length(vec2(u*.15,z*.061))+.24*wave);
          float coat=clamp(.17+.64*ice+.87*rim+.53*wave-.23*worn,0.,1.);
          vec3 frost=mix(vec3(.24,.58,.84),vec3(.86,.96,1.1),rim+.26+.21*wave);
          frost*=.97+.042*grain-.18*bevel+.085*sin(2.4*u+.24*z);
          diffuseColor.rgb=mix(diffuseColor.rgb,frost,coat);
          `:''}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.072,.053,.052),1.-smoothstep(.042,.081,bolts));
        }`);
  };
  const mesh=new THREE.Mesh(g,mat);
  mesh.name=site.name||'sahara-trestle';mesh.castShadow=mesh.receiveShadow=true;
  mesh.position.set(p.x,height,p.z);mesh.rotation.y=p.heading;
  root.add(mesh);
}
