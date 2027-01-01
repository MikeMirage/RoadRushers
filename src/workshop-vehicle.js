import {prepareDriver,driverController,driverGlazing} from '../studio/p2/pilot-study.js';
import {visorSettings} from '../studio/p2/windscreen.js';
import { setStopPower } from '../studio/p2/cars.js';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { customCar, confirmInstallation, palette, readKit, validateKit, wrapCar } from '../studio/p2/fitment.js';
import { withWheelMotion } from '../studio/p2/wheel-motion.js';
import { indexRallyParts } from './rally-car-damage.js';
import { catalogSlot } from './catalog-slot.js';
import { prepareWorkshopShine } from './workshop-shine.js';
import { coatPane,windowFilm } from '../studio/p2/optics.js';
import { applyCarStyle } from '../studio/p2/anime.js';
import { resolveWorkshopSkin, workshopSave } from './workshop-thumbs.js';
import { loadCustomization, prepareVehicleWrap, wrapTexture } from './vehicle-customization.js';

// The save key belongs to the progression slot. The shape and the available
// liveries belong to its chassis. In particular the starter pickup is "coda".
export function resolveWorkshopKit(id) {
  const slot=catalogSlot(id);
  if(slot.id==='apex')return validateKit(slot.model,workshopSave(slot.id)||{},slot.id);
  if(slot.model===slot.id||slot.id==='coda')return readKit(slot.model);
  const saved=workshopSave(slot.id);
  return validateKit(slot.model,{...saved,skin:resolveWorkshopSkin(slot,saved)},slot.id);
}

export function purchaseWorkshopKit(id,previous,values,piece) {
  const slot=catalogSlot(id);
  if(id!==slot.id)return {saved:false};
  if(id==='raptor')readKit('raptor');
  return confirmInstallation(id,slot.model,previous,values,piece);
}
export function saveWorkshopKit(id,values) {
  return purchaseWorkshopKit(id,resolveWorkshopKit(id),values).saved;
}

export function workshopPalette(id) {
  return palette(catalogSlot(id).model,resolveWorkshopKit(id));
}

import {studioSeries as series} from '../studio/p2/series.js'
const scales={apex:.864,stratos:.855,velo:.935,raptor:.735,'c7-sport':.864,s15:.864,c992:.797};
const tails={apex:-2,stratos:-2,velo:-1.895,raptor:-2.305,'c7-sport':-2,s15:-2,c992:-2.251};
for(const o of series){scales[o.id]=o.scale;tails[o.id]=o.back}
const rims={classic:0,sport:1,mesh:2,rally:3,offroad:1};
const tires={road:0,street:0,sport:1,slick:2,'all-terrain':3};

// On the road, remove alternate interior strips of large regular panels.
// Retain every edge station so adjoining panels, decals and arches still meet.
// Ignore irregular pieces and trim, even when packed into the same buffer.
function thinPanelRows(g,minRows=72) {
  const uv=g.attributes.uv,index=g.index;
  if(!index||!uv||uv.count<600)return;
  const result=[];
  let head=0;
  for(let start=0;start<uv.count-2;start++){
    if(uv.getX(start)!==0||uv.getY(start)!==0||uv.getY(start+1)!==0)continue;
    const nx=1+Math.round(1/uv.getX(start+1));
    if(start+nx>=uv.count||uv.getX(start+nx)!==0)continue;
    const ny=1+Math.round(1/uv.getY(start+nx));
    const end=start+nx*ny;
    if(end>uv.count||Math.max(nx,ny)<minRows||Math.min(nx,ny)<7||uv.getX(end-1)!==1||uv.getY(end-1)!==1)continue;
    let pos=head;
    while(pos<index.count&&index.getX(pos)<start)pos++;
    const count=(nx-1)*(ny-1)*6;
    if(pos+count>index.count)continue;
    const reverse=index.getX(pos)===end-2;
    if(index.getX(pos)!==(reverse?end-2:start)||index.getX(pos+count-1)!==(reverse?start:end-2))continue;
    for(;head<pos;head++)result.push(index.getX(head));
    const across=nx<ny?1:nx,along=nx<ny?nx:1,rows=Math.max(nx,ny),cols=Math.min(nx,ny);
    const flip=reverse!==(nx>=ny);
    const face=(a,b,c)=>flip?result.push(c,b,a):result.push(a,b,c);
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;){
      const step=i+2<cols?2:1;
      const a=start+j*along+i*across,b=a+step*across,c=b+along,d=a+along;
      if(j===0&&step===2){
        face(a,a+across,d);face(a+across,b,d);face(b,c,d);
      }else if(j===rows-2&&step===2){
        face(a,b,d);face(b,d+across,d);face(b,c,d+across);
      }else{
        face(a,b,c);face(a,c,d);
      }
      i+=step;
    }
    head=pos+count;
    start=end-1;
  }
  if(!head)return;
  for(;head<index.count;head++)result.push(index.getX(head));
  g.setIndex(result);
}

// P2 separates pieces for the damage editor. In a race these share one
// rigid transform, except for the lamps, active powertrain and wheel pivots.
function packFrame(frame,omit,solid,trim,damage) {
  const buckets=new Map();
  const inverse=frame.matrixWorld.clone().invert();
  function take(node) {
    for(const child of [...node.children]){
      if(omit.has(child))continue;
      if(child.isGroup){take(child);if(!child.children.length)child.removeFromParent();continue;}
      if(!child.isMesh)continue;
      const mat=child.material,g=child.geometry;
      const target=solid.has(mat)?trim:mat;
      if(target===trim){
        const count=g.attributes.position.count,colors=new Float32Array(count*3);
        for(let i=0;i<count;i++)mat.color.toArray(colors,i*3);
        g.setAttribute('color',new T.BufferAttribute(colors,3));
      }
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,child.matrixWorld));
      if(!buckets.has(target))buckets.set(target,[]);
      buckets.get(target).push(g);
      child.removeFromParent();
    }
  }
  take(frame);
  for(const [material,geometries] of buckets){
    const geometry=geometries.length===1?geometries[0]:mergeGeometries(geometries);
    if(geometries.length>1)geometries.forEach(g=>g.dispose());
    const node=new T.Mesh(geometry,material);
    if(material.name==='Parasol'||material.name==='Lámina solar')node.renderOrder=1;
    damage?.merged(node,geometries);
    node.name=material.name;node.castShadow=!material.transparent;node.receiveShadow=true;
    frame.add(node);
  }
}

function roadBatches(car,damage) {
  const {root,body,wheels,materials:m}=car;
  root.updateMatrixWorld(true);
  const rigid=new Set([...car.power.anchors,...car.flaps,...(car.driverAnchors??[])]);
  const spare=body.getObjectByName('Repuesto');
  if(spare)rigid.add(spare);
  const solid=new Set([m.Caucho,m.Grafito,m.Interior,m.Cerco,m.Asientos,m.Discos,m.Aluminio,m.Marfil,m.Contraste,m.Visera,m.Bermellon]);
  const trim=m.RoadTrim=new T.MeshStandardMaterial({name:'rubber',vertexColors:true,side:T.DoubleSide,roughness:.72});
  if(car.opt.shell)solid.add(m['Decoración']);
  packFrame(body,rigid,solid,trim,damage);
  if(car.opt.shell&&car.opt.popup){
    // Batch each rotating housing around its own hinge. Keep the lenses
    // separate for the projector and the damage index.
    const lenses=new Set(car.lights.map(({o})=>o));
    for(const flap of car.flaps)packFrame(flap,lenses,solid,trim,damage);
  }
  // Only wheel centre caps share this material with the turn signals.
  // Body lamps have already been collected and keep their original shader.
  if(car.opt.shell)solid.add(m.Intermitente);
  for(const {spin} of wheels)packFrame(spin,rigid,solid,trim);
  // The two colours on the 16-cylinder coupe split the body at one rail.
  // Apply the same reduction to both halves and retain their boundary rows.
  const twoTone=car.opt.id==='alsace16';
  body.traverse(o=>{
    const masked=o.material?.alphaMap&&o.material.name==='Esmalte';
    if(o.material===m.Esmalte||masked||(twoTone&&o.material===m.Franjas))thinPanelRows(o.geometry,twoTone?44:72);
  });
}

function setupMaterials(car,quality,environment) {
  const {root,materials:m}=car;
  if(quality!=='rival'){
    const base=m.Esmalte,paint=new T.MeshPhysicalMaterial();
    T.MeshStandardMaterial.prototype.copy.call(paint,base);
    paint.defines.PHYSICAL='';paint.clearcoat=1;paint.clearcoatRoughness=.21;
    if(environment)paint.envMap=environment;
    root.traverse(o=>{if(o.material===base)o.material=paint;});
    base.dispose();m.Esmalte=paint;
  }
  const aliases={
    paint:m.Esmalte,secondary:m.Franjas,glass:m.Cristal,rubber:m.RoadTrim||m.Caucho,
    rims:m.Llantas,trim:m.Grafito,chrome:m.Aluminio,interior:m.Interior,
    brakes:m.Pilotos,headlights:m.Faros,calipers:m.Pinzas||m.Discos,discs:m.Discos
  };
  aliases.paint.name='exterior-paint';aliases.secondary.name='secondary-paint';
  aliases.glass.name='windows';aliases.rims.name='rims';aliases.rubber.name='rubber';
  aliases.brakes.name='taillights';setStopPower(aliases.brakes,0);
  aliases.headlights.name='headlights';
  aliases.paint.userData.workshopWrap=!!car.skin;
  return Object.assign(m,aliases);
}

function anchors(root,opt,scale) {
  const out={};
  for(const side of [-1,1])for(const prefix of ['trail-rear','exhaust']){
    const o=new T.Object3D(),trail=prefix==='trail-rear';
    o.name=prefix+(side<0?'-left':'-right');o.userData.socket=prefix;
    o.position.set(side*(trail?opt.rearAxle??opt.axle:.47),trail?.035:.24,trail?opt.rear:tails[opt.id]).multiplyScalar(scale);
    root.add(o);out[o.name]=o;
  }
  return out;
}

function wheelData(wheels,opt,materials,scale) {
  return wheels.map(({pivot,spin,s,front,width,radius})=>{
    pivot.userData.side=s;spin.userData.radius=radius*scale;spin.userData.treadWidth=width*scale;
    // Carried through cloned rival rigs as well as the player model.
    pivot.userData.restY??=pivot.position.y;
    pivot.userData.roadField=front?(s<0?'wheelFL':'wheelFR'):(s<0?'wheelRL':'wheelRR');
    return {
      steer:pivot,roll:spin,side:s,front,width:width*scale,radius:radius*scale,
      tire:spin.children.find(o=>o.material===materials.Rotulo||o.material===materials.rubber),
      rim:spin.children.find(o=>o.material===materials.rims)
    };
  });
}

// The existing colour picker also accepts custom uploaded textures. Keep
// those owned by this model and restore the parametric print on removal.
function finishes(model,car,colors,basePaint) {
  const {vehicle,materials:m}=model;
  const cfg=loadCustomization(vehicle);
  if(cfg.color===vehicle.color)cfg.color=colors.paint;
  if(!cfg.secondary||['#222b32','#e8e3cf'].includes(cfg.secondary))cfg.secondary=colors.accent;
  if(!cfg.rimColor||['#b8c1c6','#bc9a54'].includes(cfg.rimColor))cfg.rimColor=colors.rim;
  if(cfg.glass==='#567681')cfg.glass='#91a0b7';
  cfg.rim=['classic','sport','mesh','rally'][car.kit.rims];
  cfg.tire=['road','road','slick','all-terrain'][car.kit.tires];
  const caliper=m.Pinzas,originalCaliper=caliper?.color.clone();
  if(caliper)cfg.caliperColor??='auto';
  model.customization=cfg;
  const shader=m.paint.onBeforeCompile,cache=m.paint.customProgramCacheKey;
  let upload;
  model.setCustomization=patch=>{
    const {texture,...values}=patch;
    Object.assign(cfg,values);
    car.windowFilm.value=cfg.glass&&cfg.glass!=='#567681'&&cfg.glass!=='#91a0b7'?1:0;
    driverGlazing(model.driverGlass,car.cockpit?.bespoke,cfg);
    if(car.art){
      Object.assign(model.group.userData.customization,cfg);
      return;
    }
    if(caliper)caliper.color.set(cfg.caliperColor==='auto'?originalCaliper:cfg.caliperColor);
    const paint=m.paint;
    paint.color.set(cfg.color);m.secondary.color.set(cfg.secondary);
    for(const panel of car.driverPaint??[])panel.color.copy(paint.color);
    m.rims.color.set(cfg.rimColor);m.glass.color.set(cfg.glass);
    m.glass.opacity=cfg.glassOpacity??1;
    if(m.glass.transparent!==(m.glass.opacity<1))m.glass.needsUpdate=true;
    m.glass.transparent=m.glass.opacity<1;m.glass.depthWrite=!m.glass.transparent;
    m.glass.forceSinglePass=true;
    if('texture' in patch||'wrap' in patch){
      const previous=paint.map;
      if(texture!==undefined)upload=texture?.clone();
      paint.map=upload||wrapTexture(cfg.wrap);
      if(previous!==paint.map)previous?.dispose();
      if(paint.map){
        paint.map.colorSpace=T.SRGBColorSpace;paint.map.flipY=false;paint.map.needsUpdate=true;
        paint.onBeforeCompile=basePaint.onBeforeCompile;
        paint.customProgramCacheKey=basePaint.customProgramCacheKey;
      }else{
        paint.onBeforeCompile=shader;
        paint.customProgramCacheKey=cache;
      }
      paint.needsUpdate=true;
    }
    if(patch.rim||patch.tire){
      const kit={...car.kit};
      if(patch.rim)kit.rims=rims[patch.rim]??0;
      if(patch.tire)kit.tires=tires[patch.tire]??0;
      if(kit.rims!==car.kit.rims||kit.tires!==car.kit.tires){
        refitWheels(model,car,kit);
        saveWorkshopKit(vehicle.id,kit);
      }
    }
    Object.assign(model.group.userData.customization,cfg);
  };
  prepareVehicleWrap(model);
}

// A garage wheel edit must not invalidate the steering and suspension
// references already held by the scene and by its animation controller.
function refitWheels(model,car,kit) {
  const fresh=customCar(car.opt.id,kit,{service:model.quality==='garage'});
  model.power?.resetWheels();
  if(model.quality!=='garage')roadBatches(fresh);
  const targets=new Map();
  for(const [name,material] of Object.entries(fresh.materials)){
    targets.set(material,car.materials[name]??(car.materials[name]=material));
  }
  fresh.wheels.forEach(({spin},i)=>{
    const current=car.wheels[i].spin;
    car.wheels[i].hub=fresh.wheels[i].hub;
    current.traverse(o=>o.geometry?.dispose());current.clear();
    for(const item of [...spin.children]){
      item.traverse(o=>{if(o.isMesh)o.material=targets.get(o.material);});
      current.add(item);
    }
  });
  fresh.root.traverse(o=>o.geometry?.dispose());
  for(const [source,target] of targets)if(source!==target)source.dispose();
  Object.assign(car.kit,kit);
  car.markSnowTyres?.();
  model.wheelSlots=wheelData(car.wheels,car.opt,car.materials,model.wheelRadius/car.opt.radius);
  car.printTires?.();
}

export function buildWorkshopVehicle(vehicle,{quality='race',scale,environment,previewKit,showPilot=false}={}) {
  const slot=catalogSlot(vehicle.id),kit=previewKit?validateKit(slot.model,previewKit,slot.id):resolveWorkshopKit(slot.id);
  // Rivals may share a local player's model, never their personal inscription.
  if(quality==='rival')Object.assign(kit,visorSettings());
  const colors=palette(slot.model,kit);
  let glazing;
  const prepareCabin=showPilot&&quality!=='rival'&&typeof document!=='undefined'
    ?car=>{glazing=prepareDriver(car,quality==='garage');}:undefined;
  const car=customCar(slot.model,kit,{service:quality==='garage',prepareCabin});
  const {root,body,opt,wheels}=car;
  const size=Number.isFinite(scale)&&scale>0?scale:scales[slot.model];
  const garage=quality==='garage',rival=quality==='rival';
  const damage=rival?null:indexRallyParts(car);
  if(!garage)roadBatches(car,damage);
  const materials=setupMaterials(car,quality,environment);
  const dust=applyCarStyle(car,{garage,weathering:!rival});
  coatPane(car.materials.Cristal,car);
  windowFilm(car.materials.Cristal,car);
  if(glazing?.glass)windowFilm(glazing.glass,car);
  if(garage)prepareWorkshopShine(car);
  // An uploaded texture replaces the livery only. Preserve workshop lighting.
  const {onBeforeCompile,customProgramCacheKey}=materials.paint;
  const hasCanvas=typeof document!=='undefined'&&typeof document.createElement==='function';
  const release=hasCanvas?wrapCar(car,garage?1:rival?.25:.5):null;
  if(opt.id==="raptor"&&opt.wideKit){body.position.y=.105;car.suspension?.update();}
  const power=rival?null:withWheelMotion(car,car.power.mount(),size);
  // Scale the direct children once. Root and spring translations remain in
  // road metres, matching steering, replay distances and ground projections.
  for(const child of root.children){
    child.position.multiplyScalar(size);child.scale.multiplyScalar(size);
  }
  root.name=slot.id;body.name='sprung-body';
  const wheelRadius=opt.radius*size;
  Object.assign(root.userData,{
    vehicleId:slot.id,chassis:slot.model,skin:kit.skin,studioQuality:quality,
    wheelRadius,wheelbase:(opt.front-opt.rear)*size,track:opt.axle*2*size,
    travel:vehicle.handling?.suspensionTravel??.075,
    axes:'+Y up, +Z forward',customization:{version:2}
  });
  let disposed=false;
  const model={
    vehicle,quality,kit,skin:car.skin,slot,serviceCar:car,group:root,bodyRig:body,materials,power,
    damageParts:damage?.parts,driverGlass:glazing?.glass,
    setDust(value,snow=0,fine=0){
      if(!dust||rival)return;
      const total=T.MathUtils.clamp(value,0,1);
      car.powder.value=T.MathUtils.clamp(snow,0,total);
      car.fineDust.value=T.MathUtils.clamp(fine,0,total-car.powder.value);
      dust.value=total-car.powder.value-car.fineDust.value;
    },
    visualScale:1,restBodyY:body.position.y,wheelRadius,wheels:wheels.map(w=>w.spin),
    frontWheels:wheels.filter(w=>w.front).map(w=>w.pivot),
    wheelSlots:wheelData(wheels,opt,materials,size),
    brakeRearZ:tails[opt.id]*size,
    // Rivals drive each material directly from their per-instance brake attribute.
    brakeMaterials:rival?[materials.brakes,materials.FrenoAlto]:[materials.brakes],
    sockets:anchors(root,opt,size),
    dispose(){
      if(disposed)return;
      disposed=true;
      model.rallyDamage?.dispose();
      model.driverRig?.dispose();
      power?.dispose();release?.();root.removeFromParent();
      root.traverse(node=>node.geometry?.dispose());
      materials.paint.map?.dispose();
      for(const m of new Set(Object.values(materials)))m.dispose();
    }
  };
  if(car.art||kit.pipeStyle){
    if(car.art)model.brakeRearZ=car.stops[0][2]*size;
    for(const [i,key] of ['exhaust-left','exhaust-right'].entries()){
      const outlet=car.power.outlets[i]??car.power.outlets[0];
      model.sockets[key].position.copy(outlet.position).multiplyScalar(size);
    }
  }
  finishes(model,car,colors,{onBeforeCompile,customProgramCacheKey});
  if(glazing)model.driverRig=car.driverRig=driverController(car,glazing,!garage);
  root.updateMatrixWorld(true);
  return model;
}

