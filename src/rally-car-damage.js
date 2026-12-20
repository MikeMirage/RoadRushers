import * as T from 'three';

const V=T.Vector3, finite=(n,d=0)=>Number.isFinite(n)?n:d;
const {clamp}=T.MathUtils;

// Keep the studio's fitted components addressable after the draw-call
// reduction pass. Only the vertex spans survive packing, never a second mesh.
export function indexRallyParts(car){
  const labels=new Map(),parts=[];
  function add(name,nodes){
    const spans=[];
    for(const node of nodes)node?.traverse(mesh=>{
      if(!mesh.isMesh||labels.has(mesh.geometry))return;
      const span={mesh,start:0,count:mesh.geometry.attributes.position.count};
      labels.set(mesh.geometry,span);spans.push(span);
    });
    if(spans.length)parts.push({name,spans});
  }
  for(const node of [...car.loose,...car.flaps])add(node.name,[node]);
  // The left and right lenses are independent on cars without a lamp pod.
  for(const {o} of car.lights)add(o.name,[o]);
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
    const radius=.58+strength*.92,depth=strength*.44,invR2=1/(radius*radius);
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
        const push=depth*weight*(.87+.20*crease);
        q.fromBufferAttribute(dst,i).applyMatrix4(toBody);
        delta.subVectors(q,p).addScaledVector(inward,push);
        delta.y+=push*(.18*wave+.10+.12*crease);
        delta.x+=push*(.086*wave+.038*crease);
        delta.clampLength(0,.53);
        q.copy(p).add(delta).applyMatrix4(fromBody);
        dst.setXYZ(i,q.x,q.y,q.z);

        // Bend existing normals with the displacement gradient. Rebuilding
        // normals on the non-indexed atlas geometry would facet every panel.
        gradient.subVectors(p,center).multiplyScalar(-6*depth*(1-t)*invR2*(.87+.20*crease));
        const dA=depth*weight*.20*Math.cos(a)*Math.cos(b);
        const dB=-depth*weight*.20*Math.sin(a)*Math.sin(b);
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

function throwAssembly(scene,part,shell,body,pose,strength,side){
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
  let elapsed=0,bounces=0;
  function step(dt){
    elapsed+=dt;
    velocity.y-=11.7*dt;
    obj.position.addScaledVector(velocity,dt);
    obj.rotation.x+=angular.x*dt;obj.rotation.y+=angular.y*dt;obj.rotation.z+=angular.z*dt;
    mat.makeRotationFromEuler(obj.rotation);
    const r=mat.elements;
    const landing=floor+Math.abs(r[1])*half.x+Math.abs(r[5])*half.y+Math.abs(r[9])*half.z;
    if(obj.position.y<landing&&velocity.y<0){
      obj.position.y=landing;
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
// One instanced draw covers all shards and spark streaks in a burst.
function splinters(scene){
  const count=28;
  const geometry=new T.TetrahedronGeometry(1);
  const material=new T.MeshBasicMaterial({toneMapped:false});
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.name='Esquirlas de impacto';mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const dummy=new T.Object3D(),colour=new T.Color();
  const bits=Array.from({length:count},()=>({p:new V(),v:new V()}));
  let floor,time;
  function burst(position,pose,inward,strength,paint){
    time=0;
    floor=finite(pose.groundY,finite(pose.y))+.048;
    const yaw=finite(pose.heading),sin=Math.sin(yaw),cos=Math.cos(yaw);
    mesh.count=6+Math.floor(strength*(count-6));
    for(let i=0;i<mesh.count;i++){
      const bit=bits[i],arc=i*2.39996,reach=(1.3+i%6*.77)*(.57+strength);
      bit.p.copy(position);
      bit.v.set(Math.cos(arc)*reach-inward.x*2.4,(1.4+(i*3%7)*.69)*(.7+strength),Math.sin(arc)*reach-inward.z*2.4);
      bit.v.x+=finite(pose.vx,finite(pose.speed)*sin)*.29;
      bit.v.z+=finite(pose.vz,finite(pose.speed)*cos)*.29;
      bit.spark=i%4===0;
      bit.life=bit.spark?.17+i%5*.035:.37+i%8*.057;
      bit.size=(bit.spark?.085:.033+i%3*.018)*(.62+strength*.75);
      colour.set(i%3===0?0x252337:i%3===1?0xaaaab7:paint);
      if(bit.spark)colour.set(0xffd16c);
      mesh.setColorAt(i,colour);
    }
    mesh.instanceColor.needsUpdate=true;
    if(!mesh.parent)scene.add(mesh);
    update(0);
  }
  function update(dt){
    time+=dt;
    let alive=false;
    for(let i=0;i<mesh.count;i++){
      const b=bits[i],age=time/b.life;
      if(age>=1)dummy.scale.setScalar(0);
      else{
        alive=true;
        b.v.y-=dt*13.3;
        b.p.addScaledVector(b.v,dt);
        if(b.p.y<floor&&b.v.y<0){
          b.p.y=floor;b.v.y*=-.34;b.v.x*=.67;b.v.z*=.67;
        }
        dummy.position.copy(b.p);
        const s=b.size*(1-age*age);
        if(b.spark){
          dummy.lookAt(b.p.x+b.v.x,b.p.y+b.v.y,b.p.z+b.v.z);
          dummy.scale.set(.068*s,.068*s,s*1.55);
        }else{
          dummy.rotation.set(i+time*7,i*1.2+time*5,i*.7+time*9);
          dummy.scale.set(s,.28*s,.62*s);
        }
      }
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    }
    if(!alive)mesh.removeFromParent();
    else mesh.instanceMatrix.needsUpdate=true;
    return alive;
  }
  function dispose(){
    mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();
  }
  return {burst,update,dispose};
}

export function createRallyDamage(scene,model){
  const body=model?.bodyRig,car=model?.serviceCar;
  const parts=model?.damageParts??[];
  const flying=[],lost=new Set();
  let shell=null,spray=null,bursting=false,disposed=false;
  function hit({x,z,strength,drive={}}={}){
    const force=clamp(finite(strength),0,1);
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
    const inward=dir.negate();
    const side=Math.sign(point.x)||1;
    shell??=shellDamage(body);

    const inverse=body.matrixWorld.clone().invert(),candidates=[];
    if(force>=.48){
      for(const piece of parts){
        if(lost.has(piece))continue;
        const bounds=breakPosition(piece,inverse);
        if(bounds.isEmpty())continue;
        const d=bounds.distanceToPoint(point)+(piece.name==='Matrícula'?.55:0);
        if(d<.64+force*.92)candidates.push({piece,bounds,d});
      }
      candidates.sort((a,b)=>a.d-b.d);
    }
    shell.dent(point,inward,force);
    const total=force>.91?2:1;
    for(let i=0;i<Math.min(total,candidates.length);i++){
      const {piece,bounds}=candidates[i];
      if(flying.length>=4)flying.shift().dispose();
      const direction=Math.sign(bounds.min.x+bounds.max.x)||side;
      flying.push(throwAssembly(scene,{...piece,bounds},shell,body,drive,force,direction));
      lost.add(piece);
    }
    const worldPoint=point.applyMatrix4(body.matrixWorld);
    const worldNormal=inward.transformDirection(body.matrixWorld);
    spray??=splinters(scene);
    spray.burst(worldPoint,drive,worldNormal,force,model.materials.Esmalte.color);
    bursting=true;
  }
  function update(dt,drive){
    if(disposed||(!bursting&&!flying.length)||!Number.isFinite(dt)||dt<=0)return;
    let remaining=Math.min(dt,2);
    while(remaining>0&&(bursting||flying.length)){
      const h=Math.min(remaining,1/60);remaining-=h;
      if(bursting)bursting=spray.update(h);
      for(let i=flying.length-1;i>=0;i--){
        if(flying[i].step(h))continue;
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

