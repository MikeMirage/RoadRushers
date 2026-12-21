import {productionCount} from './roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {catalog} from '../studio/p2/cars.js';
import {VEHICLES} from '../src/game-catalog.js';
import {groups,acquisition} from '../src/economy-config.js';
import {catalogSlot,retiredSlots} from '../src/catalog-slot.js';
import {modelName} from '../src/driver-journey.js';
import {deliveries} from '../src/pack-opening.js';
import {workshopThumb} from '../src/workshop-thumbs.js';

test('Every league and pack card points to one production body and its own thumbnails',()=>{
  const ids=Object.values(groups).flat();
  assert.equal(Object.keys(groups).length,9);
  assert.equal(catalog.length,productionCount);
  assert.equal(new Set(ids).size,productionCount);
  assert.deepEqual([...ids].sort(),VEHICLES.map(v=>v.id).sort());
  assert.deepEqual(VEHICLES.map(v=>v.model).sort(),catalog.map(c=>c.id).sort());
  assert.equal(new Set(VEHICLES.map(v=>v.name)).size,productionCount);
  const drops=deliveries({cards:ids.map(id=>({id,count:1}))});
  assert.equal(drops.length,ids.length);
  for(const [i,id] of ids.entries()){
    const v=VEHICLES.find(v=>v.id===id),slot=catalogSlot(id);
    const spec=catalog.find(c=>c.id===v.model),drop=drops[i];
    assert.ok(groups[acquisition(id).league].includes(id));
    assert.ok(!Object.hasOwn(retiredSlots,id)&&!v.placeholder&&!slot.placeholder,id);
    assert.deepEqual([slot.id,slot.model,drop.car],[id,spec.id,id]);
    assert.doesNotMatch(spec.name,/placeholder|#\d{3}/i);
    for(const name of [v.name,slot.name,modelName(id),drop.label])assert.equal(name,spec.name,id);
    for(const view of ['garage','meta','top']){
      const url=new URL(workshopThumb(id,view));
      const suffix=view==='garage'?'':'-'+view;
      assert.ok(url.pathname.endsWith('/'+spec.id+'-0'+suffix+'.webp'),id);
      assert.ok(statSync(url).size>0,id);
    }
    const poster='assets/prl/shots/'+spec.id+'/vertice.webp';
    assert.ok(drop.art.includes(poster),id);
    assert.ok(statSync(new URL('../public/'+poster,import.meta.url)).size>0,id);
  }
});
