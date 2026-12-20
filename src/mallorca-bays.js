import * as T from 'three';
import {crowdModel} from './rally-camp.js';
import {roadsideFans,supporterMaterial} from './rally-fans.js';
import {sites} from './mallorca-route.js';

// Small groups on the pavements, not a continuous stand along a mountain.
// One instanced draw per group. The existing spectator rig keeps the edge
// open if someone leaves the road, even beside the stream.
export function islandSpectators(c,root){
  const s=sites(c),id=c.config.mallorca,at=root.userData.rallyAt;
  const anchors=id==='palma'?[
    [105,-1,7],[s.marina+55,1,5],[s.seu+36,1,7],[s.seu+111,-1,6],[s.seu+150,1,5],
    [s.portella+142,-1,5],[s.cort+56,1,8],[s.cort+99,-1,4],[s.born+90,1,8],
    [s.riera+114,-1,6],[s.riera+189,1,5],[s.baluard+109,-1,8]
  ]:id==='tramuntana'?[
    [98,-1,6],[s.cartoixa+70,1,5],[s.soller+16,-1,7],[s.soller+51,1,6],
    [s.soller+177,-1,5],[s.port+79,-1,5],[s.port+209,1,6],[s.port+270,-1,9]
  ]:[[93,1,6],[143,-1,5],[s.platja+65,1,4],[s.platja+101,-1,6]];
  const material=supporterMaterial(root.userData.clock),groups=[],models=new Map();
  const props=root.userData.rallyProps;
  for(const [i,[m,sign,n]] of anchors.entries()){
    const center=c.at(m/c.length),fans=roadsideFans(at,at.overChannel);
    const solids=props.filter(o=>(o.x-center.x)**2+(o.z-center.z)**2<(o.radius+22)**2);
    const seats=[];
    for(let j=0;j<n;j++){
      const d=m+(j-n*.5)*1.48;
      const side=sign*(.5*c.widthAt(d/c.length)+1.38+.33*Math.sin(d*.97));
      const p=c.at(d/c.length,side),ground=at(p.x,p.z);
      if(ground.d<.95||Math.abs(p.y-ground.height)>.28||solids.some(o=>
        (p.x-o.x)**2+(p.z-o.z)**2<(o.radius+.38)**2))continue;
      const actor=new T.Object3D(),yaw=p.heading-sign*Math.PI*.5;
      actor.position.set(p.x,ground.height,p.z);
      actor.rotation.y=yaw+.23*Math.sin(d);
      actor.scale.setScalar(.91+.073*Math.sin(d*2));actor.updateMatrix();
      seats.push({actor,yaw});
      solids.push({x:p.x,z:p.z,radius:.38});
    }
    if(!seats.length)continue;
    const v=[0,2,1,3,4,1][i%6];
    if(!models.has(v))models.set(v,crowdModel(v));
    const mesh=new T.InstancedMesh(models.get(v),material,seats.length);
    mesh.name='mallorca-public';mesh.castShadow=mesh.receiveShadow=true;
    seats.forEach(({actor,yaw},j)=>{
      mesh.setMatrixAt(j,actor.matrix);fans.add(actor,yaw,j,mesh);
    });
    fans.reserve(solids);
    mesh.computeBoundingSphere();mesh.boundingSphere.radius+=3.5;
    groups.push({mesh,fans,center});root.add(mesh);
  }
  let prev=0;
  return (pose,time)=>{
    const dt=time-prev;prev=time;
    for(const {mesh,fans,center} of groups){
      mesh.visible=(pose.x-center.x)**2+(pose.z-center.z)**2<117**2;
      if(mesh.visible)fans.update(pose,dt);
    }
  };
}

// Three gliding arcs over the water. The wing hinge is in local space.
// Bird flight uses recorded scene time, so it also works on a replay seek.
export function gulls(c,root,u){
  const s=sites(c),id=c.config.mallorca;
  const coves=id==='palma'?[[122,-1],[s.seu+14,-1],[s.baluard+149,-1]]:
    id==='tramuntana'?[[s.foradada+109,1],[s.port+113,1]]:
    [[118,-1],[s.colomer+61,1],[s.baixada+188,-1],[s.platja+133,-1]];
  const xyz=[],colors=[],instances=[];
  function triangle(a,b,c,value){
    xyz.push(...a,...b,...c);colors.push(value,value,value);
  }
  for(const sign of [-1,1]){
    const a=[0,0,.19],b=[0,-.052,-.17],d=[.44*sign,.128,.10],e=[.39*sign,.108,-.14];
    triangle(a,b,d,.93);triangle(d,b,e,.77);
    triangle(d,e,[.83*sign,.011,-.28],.35);
    triangle([0,.028,.34],[.105*sign,-.072,.001],[0,.031,-.38],.89);
  }
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('paint',new T.Float32BufferAttribute(colors,1));
  for(const [m,side] of coves){
    const p=c.at(m/c.length,side*17);
    for(let i=0;i<5;i++)instances.push(p.x,p.y+8+1.16*i,p.z,m*.03+i*.63);
  }
  g.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(instances),4));
  g.instanceCount=instances.length/4;
  const material=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:`
    attribute float paint;
    attribute vec4 origin;
    uniform float skogTime,cloud,sunset;
    varying vec3 tint;
    void main(){
      float t=skogTime,angle=.317*t+origin.w;
      vec2 forward=vec2(cos(angle),-sin(angle));
      vec2 side=vec2(-forward.y,forward.x);
      float drift=.5+.5*sin(.6*t+origin.w*5.);
      vec3 p=origin.xyz;
      p.xz+=forward*position.z+side*(18.+position.x+3.*drift);
      p.y+=position.y+1.61*sin(angle*2.)-.27*position.x+
        .52*position.x*position.x*drift*sin(18.*t+origin.w);
      vec3 warm=mix(vec3(1.,.946,.81),vec3(.29,.15,.16),sunset);
      tint=warm*paint*(1.-.48*cloud);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec3 tint;
    void main(){
      gl_FragColor=vec4(tint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const birds=new T.Mesh(g,material);
  birds.name='mallorca-gaviotas';birds.frustumCulled=false;
  root.add(birds);
  return (pose,fx)=>{
    birds.visible=fx&&coves.some(([m])=>Math.abs(m-pose.progress*c.length)<185);
  };
}
