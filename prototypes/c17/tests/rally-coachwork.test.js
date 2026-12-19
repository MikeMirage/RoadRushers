import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { VEHICLES } from '../src/config.js';
import { buildVehicle } from '../src/vehicles.js';
import { applyWrapTexture, customizeVehicle, disposeVehicle } from '../src/vehicle-modeler.js';
import { wrapTexture } from '../src/vehicle-customization.js';
import { RivalFleet } from '../src/rival-fleet.js';
import { inspectVehicle } from '../scripts/vehicle-qa.mjs';

const editions=['coda','bambino','borough','kafer'].map(id=>VEHICLES.find(v=>v.id===id));
const name='rally-accessories';

for(const vehicle of editions)test(vehicle.id+' shares one rally mesh between race, garage and instanced rivals',()=>{
  const model=buildVehicle(vehicle),garage=buildVehicle(vehicle,{quality:'garage'});
  const kit=model.group.getObjectByName(name);
  assert.equal(kit.parent,model.bodyRig||model.group);
  assert.ok(kit.material.vertexColors);
  const attributes=kit.geometry.attributes;
  assert.ok(attributes.color.array.every(Number.isFinite));
  assert.equal(attributes.position.count,attributes.color.count);
  assert.deepEqual(attributes.position.array,garage.group.getObjectByName(name).geometry.attributes.position.array);
  const qa=inspectVehicle(model);
  assert.deepEqual(qa.errors,[]);
  assert.equal(qa.meshes.filter(m=>m.name===name).length,1);
  assert.ok(qa.primitives<=(vehicle.design?18:37));
  assert.ok(attributes.position.count/3<2500);
  const rivals=['#ff0000','#3456ff'].map(color=>({color,drive:{vehicle}}));
  const fleet=new RivalFleet(new Scene(),{vehicle,rivals,interaction:'ghost'},null);
  const kits=fleet.parts.filter(mesh=>mesh.material.name===name);
  assert.equal(kits.length,1);
  assert.equal(kits[0].count,rivals.length);
  assert.deepEqual(kits[0].geometry.attributes.position.array,attributes.position.array);
  assert.equal(kits[0].material.transparent,true);
  fleet.dispose();disposeVehicle(model);disposeVehicle(garage);
});

test('vinyl hides only the factory decals, preserves lamps, and leaves rolling pivots editable',()=>{
  for(const vehicle of editions.filter(v=>v.design)){
    const model=buildVehicle(vehicle),g=model.group.getObjectByName(name).geometry;
    const full=g.drawRange.count,texture=wrapTexture('diagonal');
    applyWrapTexture(model,texture);
    assert.ok(g.drawRange.count>0&&g.drawRange.count<full);
    customizeVehicle(model,{color:'#0a427f',rimColor:'#ade123',rim:'rally',tire:'all-terrain'});
    assert.equal(model.materials.paint.color.getHexString(),'0a427f');
    assert.equal(model.materials.rims.color.getHexString(),'ade123');
    for(const slot of model.wheelSlots){
      assert.equal(slot.tire.parent,slot.roll);
      assert.equal(slot.rim.parent,slot.roll);
    }
    applyWrapTexture(model,null);
    assert.equal(g.drawRange.count,full);
    texture.dispose();disposeVehicle(model);
  }
});
