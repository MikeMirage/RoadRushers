import {productionCount} from './roster.js';
import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../studio/p2/cars.js'
import {catalogSlot,slotKeys} from '../src/catalog-slot.js'
import {VEHICLES,garageProfiles as physics} from '../src/game-catalog.js'
import {powertrains} from '../src/powertrain.js'
import {silviaTrial} from '../studio/p2/silvia.js'

test('garage, catalogue and preview use the same public names and bind performance by model without altering saved keys',()=>{
  const expected={s15:'Silver S15','c7-sport':'Stingrai GT',velo:'Kobra 427',c992:'Karrera 992'}
  for(const spec of catalog){
    const slot=catalogSlot(spec.id==='raptor'?'coda':spec.id)
    assert.equal(slot.name,spec.name)
    if(spec.id in expected)assert.equal(spec.name,expected[spec.id])
  }
  const silver=silviaTrial(VEHICLES.find(v=>v.id==='c7-sport'))
  assert.equal(silver.name,expected.s15)
  assert.ok(!slotKeys.includes(silver.id))
  assert.equal(slotKeys.length,productionCount)
  assert.deepEqual(VEHICLES.map(v=>v.id),physics.filter(v=>slotKeys.includes(v.id)).map(v=>v.id))
  VEHICLES.forEach(car=>{
    assert.equal(car.powertrain,powertrains[catalogSlot(car.id).model])
    assert.equal(car.handling.drive,car.powertrain.drive)
    assert.notEqual(car.handling,physics.find(x=>x.id===car.id).handling)
    assert.doesNotMatch([car.name,car.modelName,car.description,car.inspiration].join(' '),/\b(?:Nissan|Silvia|Cobra|Corvette|Stingray|Porsche|Chevrolet|Lancer Evolution)\b/i)
  })
})
