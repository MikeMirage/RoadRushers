import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {VEHICLES} from '../src/game-catalog.js';
import {parts,loadout} from '../src/car-progression.js';
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js';
import {disposeVehicle} from '../src/vehicle-modeler.js';
import {GarageView} from '../src/garage.js';
import {sectionLayout,sectionGeometry,createSection} from '../src/garage-cutaway.js';
import {catalog} from '../studio/p2/cars.js';
import {allowsPart} from '../studio/p2/power.js';

const build=(id,kit={})=>buildWorkshopVehicle(VEHICLES.find(v=>v.model===id),{quality:'garage',previewKit:kit});
const signature=g=>createHash('sha256').update(g.attributes.position.array).digest('hex');

test('each catalogue slot uses the engine location and driven axle of its own body',()=>{
  for(const v of VEHICLES){
    const o=catalog.find(c=>c.id===v.model);
    const l=sectionLayout(o,v.powertrain);
    assert.ok([l.z,l.y,l.dz,l.boxZ,l.scale].every(Number.isFinite),o.id);
    assert.equal(l.dz,v.powertrain.drive==='FWD'?o.front:o.rear);
    assert.equal(l.ev,v.powertrain.engine==='EV');
    if(l.ev)assert.ok(!allowsPart(v.model,'turbo',v.id));
    if(['apex','julia','c7-sport','raptor','s15'].includes(o.id))assert.ok(l.z>0);
    if(['p1','stratos','c992','kafer','flecha88'].includes(o.id))assert.ok(l.z<0);
  }
});

test('turbo grades keep the stock exterior in the garage and on the road',()=>{
  function exterior(vehicle,quality,turbo){
    const model=buildWorkshopVehicle(vehicle,{quality,previewKit:{turbo}});
    try{
      assert.equal(model.kit.turbo,turbo);
      model.power?.update({dt:.1,rev:1});
      const meshes=[];
      model.group.traverse(o=>{if(o.isMesh)meshes.push(signature(o.geometry));});
      return meshes;
    }finally{disposeVehicle(model);}
  }
  for(const id of ['apex','s15','c992']){
    const vehicle=VEHICLES.find(v=>v.model===id);
    for(const quality of ['garage','race','rival']){
      const stock=exterior(vehicle,quality,0);
      for(const grade of [1,2,3])
        assert.deepEqual(exterior(vehicle,quality,grade),stock,id+' '+quality+' '+grade);
    }
  }
});

test('each grade changes the internal geometry, while exposed accessories stay outside',()=>{
  const model=build('apex'),car=model.serviceCar;
  const keys=[...parts.map(p=>p.key),'turbo'];
  const versions=new Map(keys.map(key=>[key,new Set()]));
  for(let grade=0;grade<4;grade++){
    const fitted=Object.fromEntries(keys.map(key=>[key,grade]));
    const pieces=sectionGeometry(car,model.vehicle.powertrain,'turbo',grade,model.kit,fitted);
    assert.deepEqual(pieces.map(p=>p.name).sort(),[...keys,'frame'].sort());
    let triangles=0;
    for(const {name,geometry:g} of pieces){
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      assert.ok(g.attributes.normal.array.every(Number.isFinite));
      versions.get(name)?.add(signature(g));
      triangles+=g.attributes.position.count/3;
      g.dispose();
    }
    assert.ok(triangles<50000);
  }
  for(const [name,variants] of versions)assert.equal(variants.size,4,name);
  disposeVehicle(model);
});

test('a rear power unit, an electric drive and a transverse biturbo have distinct framing',()=>{
  for(const [id,key] of [['c992','engine'],['volt','engine'],['apex','turbo'],['borough','differential']]){
    const model=build(id),section=createSection(model,key,2,{},true);
    const target=section.view[3];
    assert.ok(target.every(Number.isFinite));
    if(id==='c992')assert.ok(target[2]<model.serviceCar.opt.rear);
    if(id==='volt')assert.equal(section.scene.getObjectByName('turbo'),undefined);
    if(id==='borough')assert.equal(target[2],model.serviceCar.opt.front);
    if(id==='apex')assert.ok(Math.abs(target[2]-(model.serviceCar.opt.front-.18))<.03);
    section.dispose();
    disposeVehicle(model);
  }
});

test('orbiting the inspection model and cancelling releases only owned buffers',()=>{
  const model=build('s15'),id=model.vehicle.id;
  const garage=Object.assign(Object.create(GarageView.prototype),{
    mode:'customize',selectedId:id,modelData:new Map([[id,model]])
  });
  const state={levels:{[id]:2}},old=JSON.stringify(state);
  const original=model.serviceCar.root;
  const materials=[],geometries=new Set();
  original.traverse(o=>{if(o.isMesh){materials.push(o.material);geometries.add(o.geometry);}});
  let disposed=0;
  for(const g of geometries)g.addEventListener('dispose',()=>disposed++);
  const levels=Object.fromEntries(loadout(state,id).map((s,i)=>[parts[i].key,s.grade]));
  garage.inspectSection('suspension',3,levels,true);
  const s=garage.section;
  s.scene.rotation.y=1.1;
  let released=false;
  s.scene.getObjectByName('suspension').geometry.addEventListener('dispose',()=>released=true);
  garage.cancelPreview();
  assert.ok(released);
  assert.equal(garage.section,null);
  assert.equal(disposed,0);
  original.traverse(o=>{if(o.isMesh)assert.equal(o.material,materials.shift());});
  assert.equal(original.rotation.y,0);
  assert.equal(JSON.stringify(state),old);
  disposeVehicle(model);
});

test('nitro, cage and lightweight panels use separate geometry at each level',()=>{
  const m=build('s15',{art:2,nitro:2,cage:2,lightening:2});
  for(const key of ['nitro','cage','lightening']){
    const versions=new Set();
    for(let i=0;i<=2;i++){
      const cut=createSection(m,key,i,{},true);
      const g=cut.scene.getObjectByName(key).geometry;
      assert.ok(g.attributes.position.array.every(Number.isFinite));
      versions.add(signature(g));
      cut.dispose();
    }
    assert.equal(versions.size,3);
  }
  disposeVehicle(m);
});

test('cabin geometry stays in the cage preview and keeps standard Silver dimensions for paused editions',()=>{
  const front=[];
  for(const art of [0,1,2]){
    const m=build('s15',{art});
    const car=m.serviceCar;
    front.push(car.cockpit.windows.front[2]);
    assert.equal(car.body.getObjectByName('cockpit'),undefined);
    const cut=createSection(m,'cage',2,{},true);
    const g=cut.scene.getObjectByName('cockpit').geometry;
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    g.computeBoundingBox();
    assert.ok(g.boundingBox.max.y<car.opt.h);
    cut.dispose();
    disposeVehicle(m);
  }
  assert.deepEqual(front,[front[0],front[0],front[0]]);
});
