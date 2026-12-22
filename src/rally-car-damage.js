import {impactMarks} from './impact-marks.js';
import {performanceParts} from './car-progression.js';
import * as T from 'three';
import {debrisSound,partMaterial} from './crash-audio.js';
import {bodyImpact} from './race-damage.js';

const V=T.Vector3, finite=(n,d=0)=>Number.isFinite(n)?n:d;
const {clamp}=T.MathUtils;
const maxDent=.14;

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
function shellDamage(body,materials,model){
  const {base,h}=model.serviceCar.opt;
  const protection=performanceParts.cage[model.kit?.cage]?.protection??0;
  const scale=clamp(model.vehicle?.damageScale??(1-protection/100),.7,1);
  const ceiling=maxDent*scale;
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
  function dent(center,inward,strength,probeGlass=false,paintOnly=false){
    const inv=body.matrixWorld.clone().invert();
    const radius=.50+strength*.70,depth=strength*.132,invR2=1/(radius*radius);
    // Find actual glass in the same pass, even after the body has been
    // batched by material. A secondary fold must not start another burst.
    let nearest=(.16+.32*strength)**2*invR2,pane,point;
    area.set(center,radius);
    body.traverse(mesh=>{
      if(!mesh.isMesh||mesh.material.isShaderMaterial||mesh.userData.impactMark)return;
      if(paintOnly&&mesh.material!==materials.Esmalte&&mesh.material!==materials.paint)return;
      for(let node=mesh;node&&node!==body;node=node.parent)if(node.userData.driverInterior)return;
      const rest=edits.get(mesh)??mesh.geometry;
      if(!rest.attributes.normal)return;
      toBody.multiplyMatrices(inv,mesh.matrixWorld);
      if(!rest.boundingBox)rest.computeBoundingBox();
      if(!bounds.copy(rest.boundingBox).applyMatrix4(toBody).intersectsSphere(area))return;
      fromBody.copy(toBody).invert();
      toNormal.getNormalMatrix(toBody);fromNormal.getNormalMatrix(fromBody);
      const glass=probeGlass&&(mesh.material===materials.Cristal||mesh.material===model.driverGlass||
        mesh.material===materials.Faros||mesh.material===materials.Pilotos);
      const pos=rest.attributes.position;
      let work;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(toBody);
        const f=p.distanceToSquared(center)*invR2;
        if(f>=1)continue;
        if(glass&&f<nearest){
          nearest=f;pane=mesh.material;
          point??=new V();point.copy(p);
        }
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
        // Preserve the safety cell even after repeated roof landings.
        const cabin=1-T.MathUtils.smoothstep((p.y-base)/(h-base),.51,.64);
        const travel=depth*scale*cabin*Math.max(0,1-delta.length()/ceiling);
        const push=travel*weight*(.87+.029*crease);
        delta.addScaledVector(inward,push);
        delta.y+=push*(.018*wave+.05+.011*crease);
        delta.x+=push*(.009*wave+.006*crease);
        delta.clampLength(0,ceiling*cabin);
        q.copy(p).add(delta).applyMatrix4(fromBody);
        dst.setXYZ(i,q.x,q.y,q.z);

        // Bend existing normals with the displacement gradient. Rebuilding
        // normals on the non-indexed atlas geometry would facet every panel.
        gradient.subVectors(p,center).multiplyScalar(-6*travel*(1-t)*invR2*(.87+.029*crease));
        const dA=travel*weight*.029*Math.cos(a)*Math.cos(b);
        const dB=-travel*weight*.029*Math.sin(a)*Math.sin(b);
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
    if(point)return {pane,point};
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

// Folded, asymmetric flakes. A single instanced draw covers two overlapping
// heavy impacts, including the thin glass facets and short streaks of sparks.
function splinters(scene,ground,model){
  const count=240;
  const geometry=new T.BufferGeometry();
  const edge=[[-.54,0,-.17],[.04,0,-.5],[.46,0,.32],[-.29,0,.5]];
  const vertices=[],shades=[];
  for(const [i,tone] of [.55,1,.76,1.18].entries()){
    vertices.push(...edge[i],...edge[(i+1)%4],0,.22,-.08);
    for(let k=0;k<9;k++)shades.push(tone);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  const material=new T.MeshBasicMaterial({toneMapped:false,vertexColors:true,side:T.DoubleSide});
  const mesh=new T.InstancedMesh(geometry,material,count);
  mesh.name='Esquirlas de impacto';mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const dummy=new T.Object3D(),colour=new T.Color();
  const bits=Array.from({length:count},()=>({p:new V(),v:new V(),tint:new T.Color(),life:0}));
  let cursor=0,seed=1729;
  // A local sequence keeps replays stable without changing race randomness.
  function next(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function burst(position,pose,inward,strength,paint,glass,impact){
    const scrape=!inward;
    const chips=scrape?6:5+Math.round(37*strength**1.45);
    const shards=glass?Math.round(29*strength):0;
    const yaw=finite(pose.heading),speed=finite(pose.speed)*(pose.reversing?-1:1);
    const vx=finite(pose.vx,speed*Math.sin(yaw)),vz=finite(pose.vz,speed*Math.cos(yaw));
    // The car may have already bounced back. Separate its residual motion
    // from the normal impulse, with a fan spreading out of the struck panel.
    const nx=finite(impact?.nx,-(inward?.x??0)),nz=finite(impact?.nz,-(inward?.z??0));
    const axis=Math.atan2(nx,nz),spread=nx*nx+nz*nz>.04?1.46:Math.PI;
    const kick=clamp(finite(impact?.normalSpeed,20*strength),0,24);
    const carry=Math.min(.44,12/Math.max(1,Math.hypot(vx,vz)));
    const floor=finite(pose.groundY,finite(pose.y))+.015;
    const lift=clamp(finite(pose.vy)*.18,-.6,1);
    for(let i=0;i<chips+shards;i++){
      const b=bits[cursor++%count];
      b.glass=i>=chips;
      b.spark=!b.glass&&i%(scrape?2:8)===0;
      const arc=axis+(next()*2-1)*spread,reach=(.46+next()*1.45)*(.55+kick*.145);
      const drift=carry*(.72+next()*.56);
      b.p.copy(b.glass?glass:position);b.floor=floor;
      b.v.set(vx*drift+Math.sin(arc)*reach,
        (.45+next()*3.2)*(.42+strength)+lift,
        vz*drift+Math.cos(arc)*reach);
      b.life=b.spark ? .08+next()*.11 : 1.55+next()*.44;
      b.spin=(next()<.5?1:-1)*(9+next()*19);b.angle=next()*Math.PI*2;
      b.bounces=0;b.rest=false;b.clearance=0;
      b.size=(b.glass ? .053+next()*.093 : .048+next()*.089)*(.66+.34*strength);
      b.width=.36+next()*.57;
      if(b.spark)b.tint.set(0xffcd6a);
      else if(b.glass)b.tint.set(i%3===0?0x9addee:0xdcf8ff);
      else b.tint.set(i%4===1?0x1e2631:i%4===2?0xa2abb4:paint);
    }
    if(!mesh.parent)scene.add(mesh);
    update(0);
  }
  function advance(b,dt,drag){
    b.v.x*=drag;b.v.z*=drag;
    b.v.y-=12.7*dt;b.p.addScaledVector(b.v,dt);
    b.angle+=dt*b.spin;
    // Avoid sampling the terrain on every substep of each high arc.
    // Allow a metre of rising ground per horizontal metre travelled.
    if(b.v.y>=0)return;
    b.clearance+=dt*(b.v.y-Math.abs(b.v.x)-Math.abs(b.v.z));
    if(b.clearance>0)return;
    const floor=finite(ground?.(b.p,b.floor),b.floor);
    b.clearance=b.p.y-floor;
    if(b.clearance>0)return;
    b.p.y=floor;
    if(b.bounces>=2||b.v.y>-.95){b.rest=true;return;}
    b.bounces++;
    b.v.y*=b.glass ? -.46 : -.34;
    b.v.x*=.68;b.v.z*=.68;b.spin*=-.61;
  }
  function update(dt,draw=true){
    let n=0;
    // Resolve short rebounds at the same rate on 30, 60 and 120 Hz
    // displays. The parent caps the interval at 1/60 s.
    const steps=dt>1/120?2:1,h=dt/steps,drag=Math.exp(-.59*h);
    for(const b of bits){
      if(b.life<=0)continue;
      b.life-=dt;
      if(b.life<=0)continue;
      if(dt>0)for(let k=0;k<steps&&!b.rest;k++)advance(b,h,drag);
      if(!draw)continue;
      dummy.position.copy(b.p);
      const size=b.size*(model.impactCamera==='helicopter'&&!b.spark?1.18:1)*Math.min(1,b.life/(b.spark ? .08 : .36));
      colour.copy(b.tint);
      if(b.spark){
        dummy.lookAt(b.p.x+b.v.x,b.p.y+b.v.y,b.p.z+b.v.z);
        dummy.scale.set(.18*size,.19*size,size*2.35);
      }else{
        if(b.rest)dummy.rotation.set(0,b.angle,0);
        else dummy.rotation.set(b.angle,b.angle*.64,b.angle*.22);
        const glint=b.glass&&!b.rest?1+.66*Math.sin(b.angle)**20:1;dummy.scale.set(size*glint,(b.glass ? .13 : .54)*size,b.width*size*glint);
        // Brief, cold flashes as a facet turns over, then a dull edge at rest.
        if(b.glass)colour.multiplyScalar(b.rest ? .52 : .64+2.55*Math.sin(b.angle)**12);
      }
      dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);mesh.setColorAt(n++,colour);
    }
    if(!draw)return true;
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
  const flying=[],lost=new Set(),shattered=new Set(),marks=impactMarks(scene,model??{});
  let shell=null,spray=null,bursting=false,disposed=false;
  function hit(impact={},parked=false){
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
    if(parked){
      shell??=shellDamage(body,model.materials,model);
      // Carry scuffs and shallow paint dents only, even for an old severe hit.
      // Keep below the glass threshold and leave lamps, trim and running gear intact.
      const surface=Math.min(force,.44);
      shell.dent(point,inward,surface*surface,false,true);
      marks.hit(point,inward,surface,Math.abs(point.x)/width>Math.abs(point.z)/length,width,length,true);
      return;
    }
    if(force>=.3&&model.onPanelHit)model.onPanelHit({x:point.x/width,y:(point.y-opt.base)/(opt.h-opt.base),z:point.z/length,force});
    const side=Math.sign(point.x)||1;
    shell??=shellDamage(body,model.materials,model);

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
    const contact=shell.dent(point,inward,bend,force>=.64);
    if(crush>.15){
      // A high-energy landing folds the neighbouring panel as well.
      const folded=point.clone();
      folded.x*=.45;folded.z*=.72;
      folded.y=Math.max(folded.y,opt.base+(opt.h-opt.base)*.36);
      shell.dent(folded,inward,bend*crush*.38);
    }
    const total=crush>.55?3:force>.96?2:1;
    for(let i=0;i<Math.min(total,candidates.length);i++){
      const {piece,bounds}=candidates[i];
      if(flying.length>=4)flying.shift().dispose();
      const direction=Math.sign(bounds.min.x+bounds.max.x)||side;
      flying.push(throwAssembly(scene,{...piece,bounds},shell,body,drive,force,direction,ground,model.onDamageSound));
      lost.add(piece);
    }
    const lateral=Math.abs(point.x)/width>Math.abs(point.z)/length;
    let glass=marks.hit(point,inward,force,lateral,width,length);
    // Lamp lenses can break immediately when the housing comes off.
    if(contact&&force>=.75&&contact.pane!==model.materials.Cristal&&contact.pane!==model.driverGlass){
      const p=contact.point,zone=contact.pane.id+':'+Math.sign(p.x)+':'+Math.sign(p.z);
      if(!shattered.has(zone)){
        shattered.add(zone);
        glass??=p.applyMatrix4(body.matrixWorld);
      }
    }
    const worldPoint=point.applyMatrix4(body.matrixWorld);
    const worldNormal=inward.transformDirection(body.matrixWorld);
    spray??=splinters(scene,ground,model);
    spray.burst(worldPoint,drive,worldNormal,force,model.materials.Esmalte.color,glass,impact);
    bursting=true;
  }
  let scrapeTime=0;
  function update(dt,drive){
    const spin=drive?.rollover;
    if(!disposed&&spin&&spin.gap<.08&&(spin.up??Math.cos(spin.angle))<.65&&drive.speed+(spin.spinRate??Math.abs(spin.omega))>2.8&&dt>0){
      scrapeTime+=dt;
      if(scrapeTime>=.155){
        scrapeTime%=.155;
        spray??=splinters(scene,ground,model);
        const point=new V(drive.x,(drive.groundY??drive.y)+.25,drive.z);
        spray.burst(point,drive,null,.35,model.materials.Esmalte.color);
        bursting=true;
      }
    }else scrapeTime=0;
    if(disposed||(!bursting&&!flying.length)||!Number.isFinite(dt)||dt<=0)return;
    marks.update(dt);
    let remaining=Math.min(dt,2);
    while(remaining>0&&(bursting||flying.length)){
      const h=Math.min(remaining,1/60);remaining-=h;
      if(bursting)bursting=spray.update(h,remaining<=1e-9);
      for(let i=flying.length-1;i>=0;i--){
        if(flying[i].step(h,drive))continue;
        flying[i].dispose();flying.splice(i,1);
      }
    }
  }
  function reset(){
    marks.reset();shell?.reset();lost.clear();shattered.clear();scrapeTime=0;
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
  const api={hit,update,reset,dispose,showPanel:panel=>hit({x:0,z:0,panel,strength:panel.force},true)};
  if(model){
    model.rallyDamage?.dispose();
    model.rallyDamage=api;
  }
  return api;
}
