import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {originalModels,promoted,productionCount} from './roster.js';
import {VEHICLES,collectionPage} from '../src/game-catalog.js';
import {VEHICLES as historical} from '../src/config.js';
import {catalogSlot,migrateCollection,retiredSlots,slotKeys} from '../src/catalog-slot.js';
import {additions} from '../src/collection-expansion.js';
import {catalog} from '../studio/p2/cars.js';
import {skins} from '../studio/p2/liveries.js';
import {workshopLiveryThumb} from '../src/workshop-thumbs.js';
import {garageClass,garageClasses} from '../src/garage-order.js';
import {vehicleOrigin,vehiclePowerClass,eligibleVehicles,ORIGINS,garageScore,scoreRanges,fitsRange} from '../src/vehicle-regulations.js';
import {resolvePlayground} from '../src/playground.js';
import {buildVehicle} from '../src/vehicles.js';
import {band,groups} from '../src/economy-catalog.js';

test('stable garage identities, one card per production chassis and no alias resurrection',()=>{
  const ids=VEHICLES.map(v=>v.id);
  assert.equal(ids.length,productionCount);
  assert.deepEqual(ids,[...Object.keys(originalModels),...promoted]);
  assert.deepEqual(new Set(slotKeys),new Set(ids));
  assert.equal(new Set(VEHICLES.map(v=>v.model)).size,productionCount);
  assert.equal(new Set(VEHICLES.map(v=>v.name)).size,productionCount);
  assert.deepEqual(additions.map(v=>v.id),promoted);
  for(const [key,model] of Object.entries(originalModels))assert.equal(catalogSlot(key).model,model);
  for(const id of promoted)assert.ok(!Object.hasOwn(retiredSlots,id)&&!historical.some(v=>v.id===id));
  const before={owned:ids,levels:Object.fromEntries(ids.map((id,i)=>[id,i%5+1])),focus:ids.at(-1)};
  assert.deepEqual(migrateCollection(structuredClone(before)),before);
});
for(const id of promoted)test(id+' is obtainable, selectable, drivable and has all 84 workshop images',()=>{
  const v=VEHICLES.find(v=>v.id===id),spec=catalog.find(c=>c.id===id),card=additions.find(c=>c.id===id);
  assert.equal(v.model,id);
  assert.equal(v.placeholder,false);
  assert.equal(v.color,spec.paint);
  assert.equal(v.name,spec.name);
  assert.ok(v.batchIndex>=0);
  assert.equal(collectionPage(id),v.batch);
  assert.ok(garageClasses.includes(garageClass(v)));
  assert.ok(ORIGINS[vehicleOrigin(v)]);
  assert.equal(vehiclePowerClass(v),card.category);
  assert.equal(band(id),card.rarity);
  assert.ok(groups[card.league].includes(id));
  assert.equal(Object.values(groups).flat().filter(x=>x===id).length,1);
  const score=garageScore(null,v);
  assert.ok(Number.isFinite(score));
  const categories=Object.keys(scoreRanges).filter(key=>fitsRange(key,score));
  assert.ok(categories.length>0);
  for(const key of Object.keys(scoreRanges)){
    assert.equal(eligibleVehicles(VEHICLES,key).includes(v),categories.includes(key));
  }
  const {settings}=resolvePlayground({vehicleId:id,carCategory:categories[0]});
  assert.equal(settings.vehicle.id,id);
  assert.ok(settings.raceRules.vehiclePool.some(o=>o.model===id));
  const rig=buildVehicle(settings.vehicle);
  try{
    assert.equal(rig.group.userData.chassis,id);
    assert.equal(rig.group.userData.wheelbase,v.handling.wheelbase);
    assert.ok(v.bodyWidth>1&&v.bodyLength>v.bodyWidth);
    assert.equal(rig.serviceCar.wheels.length,spec.tricycle?3:4);
    assert.ok(rig.damageParts.length>0);
  }finally{rig.dispose();}
  assert.equal(skins[id].length,20);
  assert.equal(new Set(skins[id].map(s=>s.id)).size,20);
  for(let n=0;n<=20;n++)for(const view of ['garage','top','mask','meta']){
    const url=new URL(workshopLiveryThumb(id,n,view)),b=readFileSync(url);
    assert.equal(b.toString('ascii',0,4),'RIFF',url.href);
    assert.equal(b.toString('ascii',8,12),'WEBP',url.href);
    assert.equal(b.readUInt32LE(4)+8,b.length);
  }
});
