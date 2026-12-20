import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rallyAnchor} from './rally-anchors.js';

const up=new T.Vector3(0,1,0);

// A plant or goat is a single vertex-coloured instance. Articulation is
// baked as a per-vertex weight, so replay needs no skeletons or timers.
function model(){
  const parts=[];
  function paint(g,hex,weight=0){
    const c=new T.Color(hex),v=g.attributes.position;
    const colors=[],motion=[];
    for(let i=0;i<v.count;i++){
      colors.push(c.r,c.g,c.b);
      motion.push(weight);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('flex',new T.Float32BufferAttribute(motion,1));
    g.deleteAttribute('uv');
    parts.push(g.index?g.toNonIndexed():g);
  }
  function oval(tint,x,y,z,w,h,d,roll=0,yaw=0,weight=0){
    const g=new T.IcosahedronGeometry(.5,0);
    g.scale(w,h,d).rotateZ(roll).rotateY(yaw).translate(x,y,z);
    paint(g,tint,weight);
  }
  function limb(tint,a,b,r1,r2,weight=0){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const length=v.length(),g=new T.CylinderGeometry(r2,r1,length,5,1,true);
    g.translate(0,length*.5,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,v.normalize())).translate(...a);
    paint(g,tint,weight);
  }
  return {paint,oval,limb,done(){return mergeGeometries(parts);}};
}

// Mallorcan wild goats have a short ochre coat, a dark dorsal stripe,
// swept horns and very dark limbs. The legs meet the rock at y=0.
function goat(){
  const {oval,limb,done}=model();
  const pelt=0xd79b64,ink=0x372c2e,sock=0x694334,horn=0xe7c28b,bib=0xf2d3a1;
  oval(pelt,0,.68,0,1.13,.61,.49,.03);
  oval(pelt,-.36,.7,0,.48,.54,.47);
  oval(ink,0,.93,0,.89,.073,.097,.019);
  oval(bib,-.57,.78,0,.13,.28,.32,.15);
  limb(ink,[-.48,.84,0],[-.66,1,0],.075,.033);
  for(const side of [-1,1]){
    const z=.147*side;
    // The rear hock points back, the carpal joint of the foreleg forward.
    oval(sock,-.31,.55,z,.29,.43,.198,-.19);
    limb(sock,[-.29,.51,z],[-.43,.28,z],.093,.052);
    limb(ink,[-.43,.28,z],[-.383,.067,z],.052,.03);
    limb(pelt,[.34,.68,z],[.302,.34,z],.104,.052);
    limb(ink,[.302,.34,z],[.313,.06,z],.055,.03);
    for(const x of [-.36,.338])oval(ink,x,.047,z,.147,.111,.09,-.15);
  }
  oval(pelt,.384,.805,0,.46,.59,.386,-.52);
  limb(pelt,[.394,.935,0],[.577,1.196,0],.193,.121,1);
  limb(bib,[.535,.821,0],[.695,1.12,0],.096,.062,1);
  oval(pelt,.656,1.219,0,.378,.312,.31,-.63,0,1);
  oval(sock,.78,1.129,0,.279,.213,.207,-.62,0,1);
  oval(ink,.868,1.069,0,.11,.119,.163,-.56,0,1);
  limb(ink,[.749,1.08,0],[.681,.86,0],.068,.007,1);
  for(const side of [-1,1]){
    oval(ink,.707,1.249,side*.119,.082,.077,.047,0,0,1);
    oval(bib,.528,1.249,side*.188,.261,.099,.075,-.23,side*.71,1);
    const z=side*.071;
    const sweep=[[.59,1.318,z],[.538,1.52,z*1.53],[.379,1.65,z*2.26],[.187,1.686,z*2.81],[.023,1.61,z*3.06]];
    for(let j=0;j<4;j++)limb(j===0?sock:horn,sweep[j],sweep[j+1],.065-.015*j,.049-.015*j,1);
  }
  return done();
}

function pine(){
  const {oval,limb,done}=model();
  const trunk=0x754d3d;
  limb(trunk,[0,-.6,0],[.27,2.35,.08],.214,.137);
  limb(trunk,[.27,2.35,.08],[-.26,4.04,.25],.139,.071);
  for(let i=0;i<5;i++){
    const r=i===4?.47:1.44+.186*Math.sin(i*16);
    const x=r*Math.sin(i*2.47),z=r*Math.cos(i*2.47);
    const y=3.81+.23*i+.36*Math.cos(i*2.11);
    limb(trunk,[.20,2.51,.112],[x*.76,y-.27,z*.76],.089,.029);
    oval(0x24503a,x,y-.16,z,2.96,1.17,2.28,.17*Math.sin(i),i,1);
    oval(i%2?0x678941:0x497b37,x+.18,y+.22,z,2.74,1.51,2.17,-.18*Math.sin(i),i+.12,1);
  }
  return done();
}

function palm(){
  const {oval,limb,paint,done}=model();
  limb(0x92705a,[0,-.4,0],[.39,6.64,0],.269,.144);
  oval(0x655031,.39,6.58,0,.91,1.09,.91);
  for(let i=0;i<16;i++){
    const a=i*2.4,t=i/16,dx=Math.sin(a),dz=Math.cos(a),v=[];
    const tip=(u,side)=>{
      const r=u*(3.63-2.48*t**3),w=side*.399*Math.sin(u*Math.PI);
      const y=6.67+u*(1.8+1.48*t)-u*u*(3.35-2.77*t);
      return [.39+dx*r-dz*w,y-Math.abs(w)*.48,dz*r+dx*w];
    };
    for(let j=0;j<5;j++){
      const u=j/5,u1=(j+1)/5;
      for(const sign of [-1,1]){
        const a=tip(u,0),b=tip(u,sign),c=tip(u1,0),d=tip(u1,sign);
        v.push(...a,...b,...c,...b,...d,...c);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();
    paint(g,i<4?0x7a822e:i%2?0x719c38:0x427937,1);
  }
  return done();
}

function scrub(){
  const {oval,done}=model();
  for(let i=0;i<4;i++){
    const x=Math.sin(i*2.39)*.44,z=Math.cos(i*2.39)*.4;
    oval(i%2?0x92a54c:0x567239,x,.16+i*.067,z,1.28,.84,.89,.33*x,i,1);
  }
  return done();
}

function animated(u,animal=false){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:animal?T.FrontSide:T.DoubleSide});
  mat.customProgramCacheKey=()=>animal?'formentor-cabra':'formentor-bosc';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.skogTime=u.skogTime;
    shader.uniforms.isWind=u.isWind;
    shader.vertexShader='uniform float skogTime; uniform vec2 isWind; attribute float flex;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=instanceMatrix[3].x*.32+instanceMatrix[3].z*.72;
        ${animal?`
          float graze=.46*smoothstep(.16,.96,sin(.95*skogTime+phase));
          float a=flex*(.075*sin(skogTime*2.8+phase)-graze);
          transformed.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy-vec2(.39,.935))+vec2(.39,.935);
          transformed.z+=flex*(position.x-.394)*.38*cos(skogTime*1.76+phase);
        `:`
          float f=.014*flex*(.71+.29*sin(skogTime*2.31+phase));
          transformed.xz+=f*vec2(dot(instanceMatrix[0].xz,isWind),dot(instanceMatrix[2].xz,isWind));
        `}
      `);
  };
  return mat;
}

export function plants(kit,u){
  const canopy=animated(u);
  Object.assign(kit.types,{
    goat:[goat(),animated(u,true)],pine:[pine(),canopy],scrub:[scrub(),canopy],palm:[palm(),canopy]
  });
  return (b,kind,p,k,tint,rotation,physics=true,spread=1)=>{
    const [radius,height]=kind==='pine'?[.26,5.6]:kind==='palm'?[.28,7.1]:[.47,.68];
    const a=physics?rallyAnchor(kind==='pine'?'tree':kind==='palm'?'palm':'plant',p.x,p.y,p.z,radius*k*spread,height*k):null;
    b.place(kind,p,k*spread,k,k*spread,tint,0,0,rotation,a);
  };
}

// Small limestone ledges keep all four feet planted even on the steeper
// uphill bank. The animals are outside the parapets and the racing line.
export function herds(kit,s){
  const {c,types,terrain}=kit;
  const top=new T.CylinderGeometry(.92,1.38,1,8,1);
  const v=top.attributes.position;
  for(let j=0;j<v.count;j++){
    const x=v.getX(j),z=v.getZ(j),a=Math.atan2(x,z);
    const r=1+.136*Math.sin(3*a)+.086*Math.cos(5*a);
    v.setXYZ(j,x*r,v.getY(j),z*r);
  }
  top.computeVertexNormals();
  types.ledge=[top,types.rock[1]];
  for(const [m,side] of [[s.creueta+58,1],[s.colomer+18,-1],[s.albercutx+27,1],
    [s.pinar+81,1],[s.fumat-35,-1],[s.ferestes+60,-1],[s.far+71,-1]]){
    const b=kit.batch('cabras',{reach:104});
    for(let i=0;i<3;i++){
      const t=(m+i*3.29)/c.length,half=c.widthAt(t)*.5;
      const p=c.at(t,side*(half+2.58+(i===2?.54:0)));
      const h=terrain.contactHeight(p.x,p.z)+.51;
      const base={x:p.x,y:h-1.45,z:p.z};
      const a=rallyAnchor('rock',p.x,h-2.9,p.z,1.21,2.9);
      b.place('ledge',base,1.41,2.9,1.36,i?0xbba18b:0xcbb8a1,0,0,p.heading+i,a);
      for(let j=-1;j<=1;j++){
        const q=c.at((m+i*3.29+j*.93)/c.length,side*(half+1.85+(i===2?.54:0)));
        q.y=terrain.contactHeight(q.x,q.z);
        b.place('rock',q,1.6,1.11+.43*Math.cos(i+j),1.55,j?0xd8c5aa:0xa5997f,.15,.26,m+j);
      }
      const size=[1.27,.84,1.13][i],yaw=1.03+.52*Math.sin(m+i);
      b.place('goat',{x:p.x,y:h,z:p.z},size,size,size,[0xfff7e9,0xd7ad82,0x927058][i],0,0,p.heading+(side>0?Math.PI-yaw:yaw));
    }
    b.done();
  }
}
