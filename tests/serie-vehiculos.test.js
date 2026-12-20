import {productionCount} from './roster.js';
import test from 'node:test'
import assert from 'node:assert/strict'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {series} from '../studio/p2/series.js'
import {skins,priorBody} from '../studio/p2/liveries.js'
import {catalogSlot,slotKeys} from '../src/catalog-slot.js'
import {buildVehicle} from '../src/vehicles.js'
import {inspectVehicle} from '../scripts/vehicle-qa.mjs'
import {defaultState} from '../studio/p2/panel.js'
import {Raycaster,Vector3} from 'three'
import {mechanics} from '../studio/p2/dynamics.js'

test('Original positions remain stable',()=>{
 assert.equal(slotKeys.length,productionCount)
 assert.equal(catalogSlot('coda').model,'raptor')
 assert.ok(!slotKeys.includes('classic'))
 assert.ok(!slotKeys.includes('vector'))
 assert.equal(series.length,productionCount-7)
 assert.equal(new Set(series.map(c=>JSON.stringify(c.hull))).size,productionCount-7)
})
for(const o of series)test(o.name,()=>{
 const {id}=o
 assert.equal(catalogSlot(id).model,id)
 const finishes=skins[id]
 if(priorBody[id])for(const [k,f] of skins[priorBody[id]].entries()){
   assert.equal(validateKit(id,{skin:f.id}).skin,finishes[k].id)
 }
 assert.equal(finishes.length,20)
 assert.equal(finishes.filter(s=>s.collection==='racing').length,10)
 assert.equal(new Set(finishes.map(s=>s.id)).size,20)
 for(const {id:skin} of finishes)assert.equal(validateKit(id,{skin}).skin,skin)
 assert.equal(validateKit(id).plate.length,6)
 const model=buildVehicle({id,name:o.name,color:o.paint})
 try{
   const qa=inspectVehicle(model)
   console.log(id,qa.triangles,qa.primitives,qa.errors.slice(0,1))
   assert.deepEqual(qa.errors,[])
 }finally{model.dispose?.()}
 for(const i of [0,1,2,3]){
   const kit=validateKit(id,{plate:'PRL123',wing:i,bodykit:i,exhaust:i,rims:i,tires:i,brakes:i,engine:i,lettering:i?1:0})
   const car=customCar(id,kit)
   assert.equal(kit.plate,'PRL123')
   if(!i){
     const {w,h,y,z}=car.plateMount
     car.root.updateMatrixWorld(true)
     const point=new Vector3(),ray=new Raycaster(),fwd=new Vector3(0,0,1)
     for(const dy of [-.422,-.26,0,.26,.422])for(let dx=-5;dx<=5;dx++){
       point.set(dx*w*.089,y+dy*h,z-.75).applyMatrix4(car.body.matrixWorld)
       ray.set(point,fwd)
       const hit=ray.intersectObject(car.body,true)[0]
       assert.ok(hit?.object.material===car.materials.Placa,id+' / '+hit?.object.name)
     }
   }
   assert.equal(car.wheels.length,o.tricycle?3:4)
   assert.ok(car.lights.length>=2&&car.stops.length>=3)
   assert.ok(car.loose.length>=2)
   if(i===2)assert.equal(car.lights.filter(l=>l.amplitude===.28).length,4)
   if(o.popup)assert.equal(car.flaps.length,2)
   const m=mechanics(car), state=defaultState(car)
   for(const steer of [-29,29]){
     Object.assign(state,{steer,height:-5,brakes:true,bumps:true,speed:110})
     m.apply(state,true);m.step(state,1/60,.5);car.root.updateMatrixWorld(true)
   }
   car.root.traverse(x=>{
     assert.ok(x.matrixWorld.elements.every(Number.isFinite),id+' '+x.name)
     if(x.isMesh)for(const a of Object.values(x.geometry.attributes))assert.ok(a.array.every(Number.isFinite),id+' '+x.name)
     x.geometry?.dispose();x.material?.dispose()
   })
 }
})
