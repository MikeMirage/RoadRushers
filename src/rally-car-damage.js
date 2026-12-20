import * as T from 'three';
import {debrisSound,partMaterial} from './crash-audio.js';
import {bodyImpact} from './race-damage.js';

const V=T.Vector3, finite=(n,d=0)=>Number.isFinite(n)?n:d;
const {clamp}=T.MathUtils;
const maxDent=.41;

// Keep the studio's fitted components addressable after the draw-call
// reduction pass. Only the vertex spans survive packing, never a second mesh.
export function indexRallyParts(car){
  const labels=new Map(),parts=[];
  function add(name,nodes,sound=partMaterial(name)){
    const spans=[];
    for(const node of nodes)node?.traverse(mesh=>{
      if(!mesh.isMesh||labels.has(mesh.geometry))return;
      const span={mesh,start:0,count:mesh.geometry.attributes.position.count};
      labels.set(mesh.geometry,span);spans.push(span);
    });
    if(spans.length)parts.push({name,spans,sound});
  }
  for(const node of [...car.loose,...car.flaps])add(node.name,[node]);
  // The left and right lenses are independent on cars without a lamp pod.
  for(const {o} of car.lights)add(o.name,[o],'lens');
  add('Matrícula',[car.plateMount?.face,car.body.getObjectByName('Portamatrícula')]);
  return {
    parts,
    copied(from,to){
      const span=labels.get(from);
      if(span)labels.set(to,span);
    },
    merged(mesh,sources){
      let start=0;
      for(const g of sources){
        const span=labels.get(g),count=g.attributes.position.count;
        if(span)Object.assign(span,{mesh,start,count});
        start+=count;
      }
    }
  };
}

// Geometry is shared with the time-trial ghost. A hit allocates a private
// working copy of only the affected buffers. Reset swaps back the originals.
function shellDamage(body){
  const edits=new Map();
  function edit(mesh){
    if(!edits.has(mesh)){
      edits.set(mesh,mesh.geometry);
      mesh.geometry=mesh.geometry.clone();
    }
    return mesh.geometry;
  }
  const p=new V(),q=new V(),n=new V(),delta=new V(),gradient=new V(),bounds=new T.Box3(),area=new T.Sphere();
  const toBody=new T.Matrix4(),fromBody=new T.Matrix4(),toNormal=new T.Matrix3(),fromNormal=new T.Matrix3();
  function dent(center,inward,strength){
    const inv=body.matrixWorld.clone().invert();
    const radius=.58+strength*.92,depth=strength*.35,invR2=1/(radius*radius);
    area.set(center,radius);
    body.traverse(mesh=>{
      if(!mesh.isMesh||mesh.material.isShaderMaterial)return;
      const rest=edits.get(mesh)??mesh.geometry;
      if(!rest.attributes.normal)return;
      toBody.multiplyMatrices(inv,mesh.matrixWorld);
      if(!rest.boundingBox)rest.computeBoundingBox();
      if(!bounds.copy(rest.boundingBox).applyMatrix4(toBody).intersectsSphere(area))return;
      fromBody.copy(toBody).invert();
      toNormal.getNormalMatrix(toBody);fromNormal.getNormalMatrix(fromBody);
      const pos=rest.attributes.position;
      let work;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(toBody);
        const f=p.distanceToSquared(center)*invR2;
        if(f>=1)continue;
        work??=edit(mesh);
        const dst=work.attributes.position,normals=work.attributes.normal;
        const t=Math.sqrt(f),weight=(1-t)*(1-t)*(1+2*t);
        // One field in shell space keeps paint, printed stripes, grilles
        // and panel seams together, including at separate UV islands.
        const a=18*p.z+11*p.x+7*p.y,b=16*p.y-5*p.x;
        const crease=Math.sin(a)*Math.cos(b),wave=Math.sin(10*p.y+13*p.z-7*p.x);
        q.fromBufferAttribute(dst,i).applyMatrix4(toBody);
        delta.subVectors(q,p);
        // A folded panel has less travel left. Attenuate its lighting too,
        // so repeated taps can't keep crumpling the normals in place.
        const travel=depth*Math.max(0,1-delta.length()/maxDent);
        const push=travel*weight*(.87+.20*crease);
        delta.addScaledVector(inward,push);
        delta.y+=push*(.18*wave+.10+.12*crease);
        delta.x+=push*(.086*wave+.038*crease);
        delta.clampLength(0,maxDent);
        q.copy(p).add(delta).applyMatrix4(fromBody);
        dst.setXYZ(i,q.x,q.y,q.z);

        // Bend existing normals with the displacement gradient. Rebuilding
        // normals on the non-indexed atlas geometry would facet every panel.
        gradient.subVectors(p,center).multiplyScalar(-6*travel*(1-t)*invR2*(.87+.20*crease));
        const dA=travel*weight*.20*Math.cos(a)*Math.cos(b);
        const dB=-travel*weight*.20*Math.sin(a)*Math.sin(b);
        gradient.x+=11*dA-5*dB;gradient.y+=7*dA+16*dB;gradient.z+=18*dA;
        n.fromBufferAttribute(normals,i).applyNormalMatrix(toNormal);
        n.addScaledVector(gradient,-n.dot(inward)).normalize().applyNormalMatrix(fromNormal);
        normals.setXYZ(i,n.x,n.y,n.z);
      }
      if(work){
        work.attributes.position.needsUpdate=work.attributes.normal.needsUpdate=true;
        work.computeBoundingBox();work.computeBoundingSphere();
      }
    });
  }

  function cut({mesh,start,count},parent,center){
    // Each studio piece occupied whole triangles before batching. Keep every
    // original channel, including packed colour, wrapUV and wrapBlend.
    const live=edit(mesh),g=new T.BufferGeometry();
    const end=start+count;
    for(const [name,attr] of Object.entries(live.attributes)){
      const size=attr.itemSize;
      g.setAttribute(name,new T.BufferAttribute(attr.array.slice(start*size,end*size),size,attr.normalized));
    }
    if(!live.index){
      const vertices=live.attributes.position.count;
      const Index=vertices>65535?Uint32Array:Uint16Array;
      live.setIndex(new T.BufferAttribute(Index.from({length:vertices},(_,i)=>i),1));
    }
    const ids=[],ix=live.index.array;
    for(let i=0;i<ix.length;i+=3){
      if(ix[i]<start||ix[i]>=end)continue;
      ids.push(ix[i]-start,ix[i+1]-start,ix[i+2]-start);
      // Hide the excised faces without reallocating the live index buffer.
      ix[i+1]=ix[i+2]=ix[i];
    }
    live.index.needsUpdate=true;
    g.setIndex(ids);
    g.applyMatrix4(mesh.matrixWorld).translate(-center.x,-center.y,-center.z);
    const fragment=new T.Mesh(g,mesh.material);
    fragment.name=mesh.name;
    fragment.receiveShadow=true;
    parent.add(fragment);
  }
  function reset(){
    for(const [mesh,original] of edits){
      mesh.geometry.dispose();
      mesh.geometry=original;
    }
    edits.clear();
  }
  return {dent,cut,reset};
}

function breakPosition(part,inverse){
  const p=new V(),bounds=new T.Box3(),matrix=new T.Matrix4();
  for(const {mesh,start,count} of part.spans){
    matrix.multiplyMatrices(inverse,mesh.matrixWorld);
    const attr=mesh.geometry.attributes.position;
    for(let i=start;i<start+count;i++)bounds.expandByPoint(p.fromBufferAttribute(attr,i).applyMatrix4(matrix));
  }
  return bounds;
}

function throwAssembly(scene,part,shell,body,pose,strength,side,ground,onSound){
  const center=part.bounds.getCenter(new V()).applyMatrix4(body.matrixWorld);
  const obj=new T.Group();
  obj.name=part.name;obj.userData.rallyDebris=true;
  for(const span of part.spans)shell.cut(span,obj,center);
  obj.position.copy(center);
  scene.add(obj);
  const angle=finite(pose.heading),sin=Math.sin(angle),cos=Math.cos(angle),speed=finite(pose.speed);
  const across=side*(1.1+1.7*strength),lift=2+3.1*strength;
  const velocity=new V(finite(pose.vx,speed*sin)*.49+cos*across,
    lift+finite(pose.vy)*.35,finite(pose.vz,speed*cos)*.49-sin*across);
  const outward=center.clone().sub(new V().setFromMatrixPosition(body.matrixWorld)).setY(0).normalize();
  velocity.addScaledVector(outward,1.65+strength*2.3);
  // A wing should clear its uprights before tumbling. Small fragments turn
  // much faster than a wide aerofoil or a long side pipe.
  const span=part.bounds.getSize(new V()).length();
  const angular=new V(2.3*side,4.2,-side*7.7).multiplyScalar(strength/Math.max(1,span));
  const floor=finite(pose.groundY,finite(pose.y))+.044;
  const box=new T.Box3().setFromObject(obj);
  const half=box.getSize(new V()).multiplyScalar(.5),mat=new T.Matrix4();
  let elapsed=0,bounces=0,extent=half.y;
  onSound?.({kind:'detach',part:part.sound,strength,pan:side*.42});
  function step(dt,listener){
    elapsed+=dt;
    velocity.y-=11.7*dt;
    obj.position.addScaledVector(velocity,dt);
    obj.rotation.x+=angular.x*dt;obj.rotation.y+=angular.y*dt;obj.rotation.z+=angular.z*dt;
    mat.makeRotationFromEuler(obj.rotation);
    const r=mat.elements;
    const prior=extent;
    extent=Math.abs(r[1])*half.x+Math.abs(r[5])*half.y+Math.abs(r[9])*half.z;
    const landing=(ground?.(obj.position,floor)??floor)+extent;
    if(obj.position.y<landing&&velocity.y<0){
      obj.position.y=landing;
      // The striking edge of a bent, spinning plate can still be moving
      // quickly even when the centre is near the top of a small rebound.
      const impact=(extent-prior)/Math.max(dt,1e-6)-velocity.y;
      if(bounces<3&&impact>.48)onSound?.(debrisSound(part.sound,obj.position,impact,bounces,listener??pose));
      velocity.y=-velocity.y*(bounces++<2?.32:0);
      velocity.x*=.72;velocity.z*=.72;angular.multiplyScalar(.48);
    }
    // Ease debris out after the initial bounce. Never fade a shared material.
    if(elapsed>1.55)obj.scale.setScalar(Math.max(0,1-(elapsed-1.55)*3));
    return elapsed<1.89;
  }
  function dispose(){
    obj.removeFromParent();
    for(const mesh of obj.children)mesh.geometry.dispose();
  }
  return {step,dispose};
}

// A fixed-size chip pool is allocated only when the first stone connects.
// Keep successive impacts alive together. All sparks, bodywork chips and
// fragments share one bounded pool, with local terrain contact per fragment.
function splinters(scene,ground){
  const count=112;
  const geometry=new T.BoxGeometry(1,1,1);
  const material=new T.MeshBasicMaterial({toneMapped:false});
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.name='Esquirlas de impacto';mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const dummy=new T.Object3D(),colour=new T.Color();
  const bits=Array.from({length:count},()=>({p:new V(),v:new V(),life:0}));
  let cursor=0;
  function burst(position,pose,inward,strength,paint,scrape=false){
    const yaw=finite(pose.heading),sin=Math.sin(yaw),cos=Math.cos(yaw);
    const amount=scrape?4:5+Math.floor(30*strength);
    for(let i=0;i<amount;i++){
      const j=cursor++%count,bit=bits[j],arc=cursor*2.39996;
      const reach=(1.3+cursor%6*.74)*(.52+strength);
      bit.p.copy(position);bit.floor=finite(pose.groundY,finite(pose.y))+.025;
      bit.v.set(Math.cos(arc)*reach-inward.x*2.2,(1.8+(i*3%7)*.65)*(.58+strength),Math.sin(arc)*reach-inward.z*2.2);
      bit.v.x+=finite(pose.vx,finite(pose.speed)*sin)*.36;
      bit.v.z+=finite(pose.vz,finite(pose.speed)*cos)*.36;
      bit.spark=i%5===0;
      bit.life=bit.spark?.16+i%5*.045:2.05+j%8*.18;
      bit.spin=(j%2?1:-1)*(5+j%7);bit.angle=arc;
      bit.size=(bit.spark?.16:.09+j%5*.038)*(.62+strength*.79);
      bit.width=j%3===0?.37:.74;
      colour.set(i%4===0?0x182132:i%4===1?0xd6d8e1:paint);
      if(bit.spark)colour.set(0xffd16c);
      bit.color=colour.getHex();
    }
    if(!mesh.parent)scene.add(mesh);
    update(0);
  }
  function update(dt){
    let n=0;
    for(const b of bits){
      if(b.life<=0)continue;
      b.life-=dt;
      if(b.life<=0)continue;
      b.v.y-=dt*12.7;b.p.addScaledVector(b.v,dt);
      if(b.v.y<0){
        const floor=ground?.(b.p,b.floor)??b.floor;
        if(b.p.y<floor){
          b.p.y=floor;b.v.y*=-.34;b.v.x*=.75;b.v.z*=.75;b.spin*=.57;
        }
      }
      b.angle+=dt*b.spin;
      dummy.position.copy(b.p);
      const size=b.size*Math.min(1,b.life/(b.spark?.14:.42));
      if(b.spark){
        dummy.lookAt(b.p.x+b.v.x,b.p.y+b.v.y,b.p.z+b.v.z);
        dummy.scale.set(.10*size,.10*size,size*1.95);
      }else{
        dummy.rotation.set(b.angle,b.angle*.64,b.angle*.22);
        dummy.scale.set(size,.24*size,b.width*size);
      }
      dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);mesh.setColorAt(n++,colour.setHex(b.color));
    }
    mesh.count=n;
    if(!n)mesh.removeFromParent();
    else mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    return n>0;
  }
  function dispose(){
    mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();
  }
  return {burst,update,dispose};
}
export function createRallyDamage(scene,model,ground){
  const body=model?.bodyRig,car=model?.serviceCar;
  const parts=model?.damageParts??[];
  const flying=[],lost=new Set();
  let shell=null,spray=null,bursting=false,disposed=false;
  function hit(impact={}){
    const {x,z,panel,crush=0,drive={}}=impact;
    const force=clamp(finite(bodyImpact(impact)),0,1);
    if(disposed||!body||!car||!force||!Number.isFinite(x)||!Number.isFinite(z))return;
    body.updateWorldMatrix(true,true);
    const {opt}=car;
    const forward=body.getWorldDirection(new V());
    const yaw=finite(drive.heading,Math.atan2(forward.x,forward.z)),sin=Math.sin(yaw),cos=Math.cos(yaw);
    const origin=new V().setFromMatrixPosition(body.matrixWorld);
    const dx=x-finite(drive.x,origin.x),dz=z-finite(drive.z,origin.z);
    const localX=dx*cos-dz*sin,localZ=dx*sin+dz*cos;
    const dir=new V(localX,0,localZ);
    if(dir.lengthSq()<1e-8)dir.z=1;
    dir.normalize();
    const width=opt.axle+opt.width*.37,length=Math.abs(car.plateMount?.z??opt.front+opt.radius*2);
    const edge=1/Math.max(Math.abs(dir.x)/width,Math.abs(dir.z)/length);
    const point=dir.clone().multiplyScalar(.962*edge);
    point.y=opt.base+(opt.h-opt.base)*.39;
    if(panel){
      // Body-local contacts survive a yawed, inverted or nose-first landing.
      point.set(panel.x*width,opt.base+(opt.h-opt.base)*Math.max(.12,panel.y),panel.z*length);
      dir.set(point.x*.7,(point.y-opt.h*.43)*1.45,point.z*.55).normalize();
    }
    const inward=dir.negate();
    const side=Math.sign(point.x)||1;
    shell??=shellDamage(body);

    const inverse=body.matrixWorld.clone().invert(),candidates=[];
    // Loose stones and felled trees top out below this threshold.
    if(force>=.75){
      for(const piece of parts){
        if(lost.has(piece))continue;
        const bounds=breakPosition(piece,inverse);
        if(bounds.isEmpty())continue;
        const d=bounds.distanceToPoint(point)+(piece.name==='Matrícula'?.55:0);
        if(d<.64+force*.92)candidates.push({piece,bounds,d});
      }
      candidates.sort((a,b)=>a.d-b.d);
    }
    const bend=force*force;
    shell.dent(point,inward,bend);
    if(crush>.15){
      // A high-energy landing folds the neighbouring panel as well.
      const folded=point.clone();
      folded.x*=.45;folded.z*=.72;
      folded.y=Math.max(folded.y,opt.base+(opt.h-opt.base)*.36);
      shell.dent(folded,inward,bend*crush);
    }
    const total=crush>.55?3:force>.96?2:1;
    for(let i=0;i<Math.min(total,candidates.length);i++){
      const {piece,bounds}=candidates[i];
      if(flying.length>=4)flying.shift().dispose();
      const direction=Math.sign(bounds.min.x+bounds.max.x)||side;
      flying.push(throwAssembly(scene,{...piece,bounds},shell,body,drive,force,direction,ground,model.onDamageSound));
      lost.add(piece);
    }
    const worldPoint=point.applyMatrix4(body.matrixWorld);
    const worldNormal=inward.transformDirection(body.matrixWorld);
    spray??=splinters(scene,ground);
    spray.burst(worldPoint,drive,worldNormal,force,model.materials.Esmalte.color);
    bursting=true;
  }
  let scrapeTime=0;
  function update(dt,drive){
    const spin=drive?.rollover;
    if(!disposed&&spin&&spin.gap<.08&&(spin.up??Math.cos(spin.angle))<.65&&drive.speed+(spin.spinRate??Math.abs(spin.omega))>2.8&&dt>0){
      scrapeTime+=dt;
      if(scrapeTime>=.155){
        scrapeTime%=.155;
        spray??=splinters(scene,ground);
        const point=new V(drive.x,(drive.groundY??drive.y)+.25,drive.z);
        spray.burst(point,drive,new V(),.35,model.materials.Esmalte.color,true);
        bursting=true;
      }
    }else scrapeTime=0;
    if(disposed||(!bursting&&!flying.length)||!Number.isFinite(dt)||dt<=0)return;
    let remaining=Math.min(dt,2);
    while(remaining>0&&(bursting||flying.length)){
      const h=Math.min(remaining,1/60);remaining-=h;
      if(bursting)bursting=spray.update(h);
      for(let i=flying.length-1;i>=0;i--){
        if(flying[i].step(h,drive))continue;
        flying[i].dispose();flying.splice(i,1);
      }
    }
  }
  function reset(){
    shell?.reset();lost.clear();
    for(const part of flying)part.dispose();
    flying.length=0;
    spray?.dispose();spray=null;bursting=false;
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    reset();
    if(model?.rallyDamage===api)delete model.rallyDamage;
  }
  const api={hit,update,reset,dispose};
  if(model){
    model.rallyDamage?.dispose();
    model.rallyDamage=api;
  }
  return api;
}

