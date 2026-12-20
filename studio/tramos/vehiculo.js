import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {withWheelMotion} from '../p2/wheel-motion.js';
import {indexRallyParts} from '../../src/rally-car-damage.js';
import {coatPane} from '../p2/optics.js';
import {applyCarStyle} from '../p2/anime.js';
import {markRaceSpare} from '../p2/sidewall.js';
import {customCar,palette,validateKit,wrapCar} from '../p2/fitment.js';

// At the chase distance the spare is just 32 pixels across. Keep the
// studio carrier and its centre, replacing only the pieces fitted to it.
function fitRaceSpare(body,materials){
  const spare=body.getObjectByName('Repuesto');
  if(!spare)return;
  spare.traverse(o=>o.geometry?.dispose());
  spare.clear();
  const alloy=materials.AroAuxiliar=new T.MeshStandardMaterial({
    name:'Aro auxiliar',color:0xeef3fa,metalness:.29,roughness:.36,
    emissive:0xfff4db,emissiveIntensity:.31
  });
  const n=30,step=2*Math.PI/n;
  const turn=(m,profile)=>spare.add(new T.Mesh(
    new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n),m));
  // One continuous shoulder, dished rim and recessed barrel. The lower
  // bead meets the existing post at y=.934 without a second end cap.
  const seat=.934-spare.position.y;
  turn(materials.Cerco,[[.18,seat],[.38,seat],[.447,-.074],[.447,.136],
    [.427,.187],[.369,.219],[.324,.216],[.307,.205],[.274,.203]]);
  markRaceSpare(spare.children[0],materials);
  turn(alloy,[[.274,.203],[.256,.228],[.226,.233],[.211,.212]]);
  turn(materials.Grafito,[[.211,.212],[.211,.15],[.078,.15],[.078,.212]]);
  turn(alloy,[[.078,.212],[.064,.239],[.036,.228]]);
  turn(materials.Interior,[[.036,.228],[.023,.227]]);
  const lock=new T.CircleGeometry(.023,n,-Math.PI/2).rotateX(-Math.PI/2).translate(0,.227,0);
  lock.attributes.position.setY(0,.251);
  lock.computeVertexNormals();
  spare.add(new T.Mesh(lock,alloy));
  // Five spokes share their edges with the two turned lips. Recessed
  // openings let the dark barrel remain visible under the raised star.
  const points=[];
  for(let i=0;i<n;i+=6){
    const at=(j,r)=>[r*Math.sin(j*step),.212,r*Math.cos(j*step)];
    for(const j of [i-1,i]){
      const a=at(j,.078),b=at(j,.211),c=at(j+1,.211),d=at(j+1,.078);
      points.push(...a,...b,...c,...a,...c,...d);
    }
  }
  const spokes=new T.BufferGeometry();
  spokes.setAttribute('position',new T.Float32BufferAttribute(points,3));
  spokes.computeVertexNormals();
  spare.add(new T.Mesh(spokes,alloy));
}

// Bake the presentation model once per part/material. Preserve independent
// wheel and suspension transforms with the gameplay renderer’s native rig.
function pack(group,damage){
  group.updateWorldMatrix(true,true);
  const toLocal=new T.Matrix4().copy(group.matrixWorld).invert();
  const batches=new Map();
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const source=mesh.geometry;
    const g=source.index?source.toNonIndexed():source.clone();
    damage?.copied(source,g);
    if(!mesh.material.map)g.deleteAttribute('uv');
    if(!g.attributes.normal)g.computeVertexNormals();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(toLocal,mesh.matrixWorld));
    if(!batches.has(mesh.material))batches.set(mesh.material,[]);
    batches.get(mesh.material).push(g);
    source.dispose();
  });
  group.clear();
  for(const [material,list] of batches){
    const mesh=new T.Mesh(mergeGeometries(list),material);
    damage?.merged(mesh,list);
    mesh.name=material.name;mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);list.forEach(g=>g.dispose());
  }
}
export function useStudioCar(world,id='raptor',scale=.753,kit=null,style){
  const car=customCar(id,kit||validateKit(id),{service:false});
  const {root,body,wheels,materials,opt}=car;
  if(opt.id==='raptor')fitRaceSpare(body,materials);
  root.scale.setScalar(scale);
  root.userData.wheelbase=opt.front-opt.rear;
  root.userData.track=opt.axle*2;
  // The test run preserves the steering calipers and live turbo shafts.
  applyCarStyle(car,{style});
  coatPane(materials.Cristal,car);
  const releaseWrap=typeof document!=='undefined'?wrapCar(car,.5):null;
  const damage=indexRallyParts(car);
  if(!kit)pack(body,damage);
  else{
    const colors=palette(id,kit);
    materials.Esmalte.color.set(colors.paint);
    materials.Franjas.color.set(colors.accent);
    materials.Llantas.color.set(colors.rim);
  }
  const power=car.power?withWheelMotion(car,car.power.mount()):null;
  for(const w of wheels){
    w.pivot.userData.side=w.s;w.spin.userData.radius=opt.radius;
    pack(w.spin);
  }
  materials.Esmalte.emissive.copy(materials.Esmalte.color);
  materials.Esmalte.emissiveIntensity=car.skin?.062:.33;
  materials.Franjas.emissive.copy(materials.Franjas.color);
  materials.Franjas.emissiveIntensity=.23;
  const model={
    serviceCar:car,damageParts:damage.parts,
    power,skin:car.skin,group:root,bodyRig:body,visualScale:scale,materials,wheelRadius:opt.radius*scale,
    wheels:wheels.map(w=>w.spin),frontWheels:wheels.filter(w=>w.front).map(w=>w.pivot),
    brakeRearZ:car.plateMount.z*scale,brakeMaterials:[materials.Pilotos],
    sockets:{'trail-rear-left':{position:new T.Vector3(-opt.axle*scale,0,opt.rear*scale)}},
    dispose(){model.rallyDamage?.dispose();releaseWrap?.();power?.dispose();root.traverse(o=>o.geometry?.dispose());Object.values(materials).forEach(m=>m.dispose());}
  };
  const previous=world.vehicleModel;
  world.body?.removeFromParent();
  if(previous?.dispose)previous.dispose();
  else if(previous){
    const geometries=new Set(),mats=new Set();
    previous.group.traverse(m=>{if(m.geometry)geometries.add(m.geometry);if(m.material)mats.add(m.material);});
    geometries.forEach(g=>g.dispose());mats.forEach(m=>{m.map?.dispose();m.dispose();});
  }
  world.body=root;world.wheels=model.wheels;world.frontWheels=model.frontWheels;
  world.vehicleModel=model;world.vehicleId=id;
  world.car.add(root);
  world.brakeEffects.bind(model);world.drivingLights?.bind(model);world.driftEffects?.bind(model);
  world.shadowReady=false;
  return model;
}
