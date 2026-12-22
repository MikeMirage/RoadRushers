import * as T from 'three';
import {fittingShine} from './workshop-shine.js';

const {smoothstep:ramp,lerp}=T.MathUtils;
const v=(...a)=>new T.Vector3(...a);

// A wash is paid before the crew enter. Only the presentation keeps the
// pre-wash dirt. Never write intermediate values into the garage or wallet.
export function washCycle(model,dirt){
  const car=model.serviceCar,paint=model.materials.paint;
  const snow=car.powder?.value??0;
  const fine=car.fineDust.value;
  const finish=model.customization?.finish;
  const glossy=car.kit.lacquer!==4&&finish!=='matte'&&finish!=='satin'&&(
    finish==='gloss'||paint.clearcoat>.2||paint.metalness>.32||paint.roughness<.36);
  const foam=soapBubbles(car);
  const sheen=glossy?fittingShine(car,true):null;
  const time=car.washTime;
  car.body.updateWorldMatrix(true,false);
  car.washBasis.value.copy(car.body.matrixWorld).invert();
  let closed=false;
  const cycle={
    floor:dirt,
    step(t){
      if(closed)return;
      time.value=t;foam.step(t);
      // The shader also removes dirt behind the moving rinse front.
      const remaining=1-ramp(t,1.45,3.95);
      model.setDust(dirt*remaining,snow*remaining,fine*remaining);
      // The final soft reflection fades before the mechanics leave.
      car.fresh.value=glossy?ramp(t,3.98,4.35)*(1-ramp(t,4.64,5.22)):0;
      cycle.floor=dirt*(1-ramp(t,2.75,4.45));
      sheen?.step(t-4.12);
    },
    dispose(){
      if(closed)return;
      closed=true;
      foam.dispose();sheen?.dispose();time.value=0;car.fresh.value=0;cycle.floor=0;model.setDust(0);
    }
  };
  cycle.step(0);
  return cycle;
}

// One transient draw call for small heaps of bubbles seated on the actual
// body surfaces. The service clock drives both their rise and their collapse.
function soapBubbles(car){
  const {body,opt,shine}=car;
  body.updateWorldMatrix(true,true);
  const meshes=[];
  body.traverseVisible(o=>{
    if(o.isMesh&&(shine?.surfaces.has(o.material)||o.material===car.materials.Cristal))meshes.push(o);
  });
  const local=body.matrixWorld.clone().invert(),ray=new T.Raycaster(),dots=[];
  ray.ray.direction.set(0,-1,0).transformDirection(body.matrixWorld);
  let seed=562;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<44;i++){
    const x=(random()*2-1)*opt.axle,z=lerp(opt.rear-.31,opt.front+.36,random());
    ray.ray.origin.set(x,opt.h+1,z).applyMatrix4(body.matrixWorld);
    const hit=ray.intersectObjects(meshes,false)[0];
    if(!hit)continue;
    const p=hit.point.applyMatrix4(local);
    const top=T.MathUtils.clamp(p.y/opt.h,0,1);
    const on=1.14+.31*Math.abs(z-.25)+.41*top;
    const off=2.42+.27*(z+1.34)+.49*(1-top);
    const size=.027+.079*random();
    for(let j=0;j<5;j++){
      const r=size*(1-.17*j),a=j*2.44+i;
      dots.push({x:p.x+Math.sin(a)*(size-r)*2,y:p.y+.18*r,z:z+Math.cos(a)*(size-r)*2,
        r,on:on+.09*random(),off:off+.13*random()});
    }
  }
  const soap=new T.InstancedMesh(new T.SphereGeometry(1,10,7),
    new T.MeshStandardMaterial({color:0xe3faff,roughness:.18,emissive:0x618e9b,emissiveIntensity:.62}),dots.length);
  soap.name='Espuma sobre los paneles';soap.frustumCulled=false;soap.count=0;
  body.add(soap);
  const pose=new T.Object3D();
  return {
    step(t){
      let n=0;
      for(const p of dots){
        const r=p.r*ramp(t,p.on-.19,p.on+.21)*(1-ramp(t,p.off,p.off+.3));
        if(r<=.002)continue;
        pose.position.set(p.x,p.y,p.z);pose.scale.set(r,.8*r,r);
        pose.updateMatrix();soap.setMatrixAt(n++,pose.matrix);
      }
      soap.count=n;soap.visible=!!n;soap.instanceMatrix.needsUpdate=true;
    },
    dispose(){soap.removeFromParent();soap.geometry.dispose();soap.material.dispose();soap.dispose();}
  };
}

// Sample the real roof, bonnet and bed at rest. This includes lower roadsters,
// pickup beds and wings. No ray tests or new geometries during the wash.
function sweepPath(car,opt,s){
  const body=car?.body;
  const surfaces=[];
  if(body){
    body.updateWorldMatrix(true,true);
    const {Esmalte,Franjas,Cristal,Contraste,Marfil,Bermellon}=car.materials;
    const panels=new Set([Esmalte,Franjas,Cristal,Contraste,Marfil,Bermellon]);
    body.traverseVisible(o=>{if(o.isMesh&&panels.has(o.material))surfaces.push(o);});
  }
  const ray=new T.Raycaster(),toLocal=body?.matrixWorld.clone().invert();
  if(body)ray.ray.direction.set(0,-1,0).transformDirection(body.matrixWorld);
  const path=[];
  for(let i=0;i<=12;i++){
    const z=lerp(opt.rear-.12,opt.front+.23,i/12);
    const x=s*opt.axle*(.5+.17*Math.cos(i*.48));
    const p=v(x,opt.h*.76,z);
    if(surfaces.length){
      ray.ray.origin.set(x,opt.h+1,z).applyMatrix4(body.matrixWorld);
      const hit=ray.intersectObjects(surfaces,false)[0];
      if(hit)p.copy(hit.point).applyMatrix4(toLocal);
    }
    if(surfaces.length){
      const origin=v(s*(opt.axle+opt.width*.5+.7),1.09,opt.rear*.63);
      ray.ray.origin.copy(origin).applyMatrix4(body.matrixWorld);
      ray.ray.direction.copy(p).sub(origin).transformDirection(body.matrixWorld);
      const contact=ray.intersectObjects(surfaces,false)[0];
      if(contact)p.copy(contact.point).applyMatrix4(toLocal);
      ray.ray.direction.set(0,-1,0).transformDirection(body.matrixWorld);
    }
    path.push(p);
  }
  return path;
}

// The pressure gun takes the rear pair of stations. The other two mechanics
// use the existing sponge pose with both hands on the panel.
export function waterLance(root,gun,opt,car,s){
  const path=sweepPath(car,opt,s);
  const nozzle=v(),dir=v(),up=v(0,1,0);
  const stream=new T.Group();stream.name='Agua a presión';root.add(stream);
  const clock={value:0};
  for(const [radius,color,opacity] of [[.17,0x89ddff,.47],[.056,0xf4ffff,.95]]){
    const cone=new T.CylinderGeometry(radius,.009,1,9,1,true).translate(0,.5,0);
    const line=new T.Mesh(cone,new T.MeshBasicMaterial({color,opacity,transparent:true,
      depthWrite:false,side:T.DoubleSide,toneMapped:false}));
    line.material.onBeforeCompile=shader=>{
      shader.uniforms.uJetTime=clock;
      shader.vertexShader='varying vec2 vJet;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n vJet=uv;');
      shader.fragmentShader='uniform float uJetTime; varying vec2 vJet;\n'+shader.fragmentShader.replace(
        '#include <map_fragment>',`
          float streak=.5+.5*sin(69.115*vJet.x+sin(31.416*vJet.x+uJetTime*12.));
          float pulse=.5+.5*cos(vJet.y*37.-uJetTime*46.+11.*streak);
          diffuseColor.a*=(.13+.87*streak)*(.94+.39*pulse-.35*vJet.y);
        `);
    };
    line.material.forceSinglePass=true;line.renderOrder=2;stream.add(line);
  }
  // The flexible rubber supply trails from the grip to the workshop floor.
  const hose=new T.InstancedMesh(new T.CylinderGeometry(.021,.021,1,6),
    new T.MeshStandardMaterial({color:0x17374b,roughness:.6}),18);
  hose.name='Manguera';hose.frustumCulled=false;root.add(hose);
  const joint=new T.Object3D(),a=v(),p=v(),grip=v();
  function feed(){
    grip.set(0,-.14,0).applyMatrix4(gun.matrix);
    a.copy(grip);
    for(let i=1;i<=18;i++){
      const u=i/18;
      p.set(grip.x+s*(.33*Math.sin(Math.PI*u)*ramp(u,.18,.53)+1.24*u*u),
        .019+(grip.y-.019)*Math.max(0,1-u*1.99)**2,grip.z-.8*ramp(u,0,.33)-3.7*u*u);
      joint.position.lerpVectors(a,p,.5);
      joint.scale.y=dir.subVectors(p,a).length()+.012;
      joint.quaternion.setFromUnitVectors(up,dir.normalize());
      joint.updateMatrix();hose.setMatrixAt(i-1,joint.matrix);a.copy(p);
    }
    hose.instanceMatrix.needsUpdate=true;
  }
  return {
    aim(target,t){
      clock.value=t;
      stream.visible=hose.visible=false;
      const pass=ramp(t,.91,1.63)*(1-ramp(t,1.63,2.28))+ramp(t,2.3,3.85);
      const u=Math.min(11.999,pass*12),i=Math.floor(u);
      target.lerpVectors(path[i],path[i+1],u-i);
    },
    spray(target,strength){
      gun.updateMatrix();feed();hose.visible=true;
      nozzle.set(0,0,.43).applyMatrix4(gun.matrix);
      stream.position.copy(nozzle);
      stream.scale.y=dir.subVectors(target,nozzle).length();
      stream.scale.x=stream.scale.z=strength;
      stream.quaternion.setFromUnitVectors(up,dir.normalize());
      stream.visible=strength>.1;
      return nozzle;
    }
  };
}
