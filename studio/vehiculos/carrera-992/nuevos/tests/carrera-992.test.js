import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Raycaster,Vector3} from 'three'
import {carrera,carreraTrial} from '../studio/p2/carrera.js'
import {buildCar} from '../studio/p2/cars.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {defaultState} from '../studio/p2/panel.js'
import {skins} from '../studio/p2/liveries.js'
import {slotKeys,catalogSlot} from '../src/catalog-slot.js'
import {VEHICLES} from '../src/game-catalog.js'
import {buildVehicle} from '../src/vehicles.js'
import {inspectVehicle} from '../scripts/vehicle-qa.mjs'

const id=carrera.id
test('the blue 992 trial owns its plate and 20 wraps and never takes an existing award or modifies the trial source',()=>{
  assert.equal(slotKeys.length,54)
  assert.ok(!slotKeys.includes(id)&&!VEHICLES.some(car=>car.id===id))
  assert.equal(catalogSlot(id).model,id)
  assert.equal(catalogSlot('s15').model,'s15')
  const fr=VEHICLES.find(v=>v.id==='c7-sport')
  const trial=carreraTrial(fr)
  assert.notEqual(fr.handling,trial.handling)
  assert.deepEqual(fr.handling,trial.handling)
  assert.equal(validateKit(id).plate,'PRL992')
  assert.equal(validateKit(id,{plate:'EU1234'}).plate,'EU1234')
  const options=skins[id]
  assert.equal(new Set(options.map(o=>o.id)).size,20)
  assert.equal(options.filter(o=>o.collection==='racing').length,10)
  for(const s of options)assert.equal(validateKit(id,{skin:s.id}).skin,s.id)
  const model=buildVehicle(trial)
  try{
    const qa=inspectVehicle(model)
    assert.deepEqual(qa.errors,[])
    assert.ok(qa.triangles<45000&&qa.primitives<38)
    assert.equal(qa.collapsedPaintUVs+qa.degenerateTriangles,0)
  }finally{model.dispose()}
})

test('both lens seats enter the sheet metal and the perimeter gaskets sit within 1 cm of the actual tessellated wing',()=>{
  const car=buildCar(id,{batch:false}),state=defaultState(car)
  assert.ok(state.anime&&state.cel)
  const shell=car.body.getObjectByName('Cubierta')
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
  for(const name of ['Asiento de faro','Cerco de faro']){
    const both=car.body.getObjectsByProperty('name',name)
    assert.equal(both.length,2)
    for(const {geometry} of both){
      const {position,uv}=geometry.attributes
      for(let i=0;i<position.count;i++){
        ray.ray.origin.set(position.getX(i),2,position.getZ(i))
        const [hit]=ray.intersectObject(shell)
        assert.ok(hit)
        const delta=position.getY(i)-hit.point.y
        if(name==='Asiento de faro'&&uv.getY(i)===0)assert.ok(delta<0&&delta>-.006)
        else assert.ok(delta>.002&&delta<.01)
      }
    }
  }
  assert.equal(car.body.getObjectsByProperty('name','Ensanche').length,0)
  assert.equal(car.body.getObjectsByProperty('name','Arco de posición').length,4)
  assert.equal(car.body.getObjectsByProperty('name','Freno elevado').length,2)
  assert.equal(car.body.getObjectsByProperty('name','Cola de escape').length,2)
})

test('the rear track is wider and each tyre stays under its arch at both steering locks and full lowering',()=>{
  const c=buildCar(id,{batch:false})
  const {body,wheels,opt}=c
  assert.ok(opt.rearAxle>opt.axle)
  assert.ok(Math.abs((opt.arch-opt.radius)-.031)<1e-6)
  const probe=new Vector3(),matrix=new Matrix4()
  for(const steer of [-.506,0,.506]){
    body.position.y=-.05
    for(const {pivot,s,front} of wheels){
      const curve=Math.tan(steer)/(opt.front-opt.rear)
      pivot.rotation.y=front?Math.atan(Math.tan(steer)/(1-s*opt.axle*curve)):0
    }
    c.suspension.update();c.root.updateMatrixWorld(true)
    assert.ok(body.position.y<0)
    for(const {pivot,spin} of wheels){
      assert.equal(pivot.position.y,opt.radius)
      const tyre=spin.getObjectByName('Neumático')
      const p=tyre.geometry.attributes.position
      matrix.copy(body.matrixWorld).invert().multiply(tyre.matrixWorld)
      for(let i=0;i<p.count;i++){
        probe.fromBufferAttribute(p,i).applyMatrix4(matrix)
        if(probe.y<opt.radius)continue
        const arc=Math.hypot(probe.y-opt.radius,probe.z-pivot.position.z)
        assert.ok(arc<opt.arch,arc+' >= '+opt.arch)
      }
    }
  }
  const kit=customCar(id,validateKit(id,{rims:2,brakes:3,bodykit:2,wing:3}))
  assert.equal(kit.root.getObjectsByProperty('name','Pinza de serie').length,0)
  assert.equal(kit.root.getObjectsByProperty('name','Pinza fija').length,4)
  assert.equal(kit.lights.length,6)
})
