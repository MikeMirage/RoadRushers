import {productionCount} from './roster.js';
import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Matrix4,Raycaster,Vector3} from 'three'
import {cotas} from '../studio/p2/referencias/perfil-992.mjs'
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
  assert.equal(slotKeys.length,productionCount)
  assert.equal(catalogSlot('neun').model,id)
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

test('992 Coupé envelope, hard points and sampled silhouette follow Porsche drawings at 1:1',()=>{
  const car=buildCar(id,{batch:false})
  const report=cotas(car),box=new Box3().setFromObject(car.root,true)
  const {largo,ancho,alto,batalla,viaDelantera,viaTrasera}=report.medidas
  assert.deepEqual([largo,Math.round(ancho),alto,batalla,viaDelantera,viaTrasera],[4519,1852,1298,2450,1591,1557])
  assert.ok(Math.abs(box.max.x-box.min.x-2.024)<.001)
  const [side,plan]=report.desviacionMedia
  assert.ok(side<8&&plan<10,JSON.stringify({side,plan}))
  for(const [z,y,x] of report.datos){
    if(Math.abs(z)<=1550)assert.ok(Math.abs(y)<16&&Math.abs(x)<19,JSON.stringify({z,y,x}))
    else assert.ok(Math.abs(y)<45&&Math.abs(x)<42,JSON.stringify({z,y,x}))
  }
})

test('staggered tyres stay under the correct arches at both steering locks and full lowering',()=>{
  const c=buildCar(id,{batch:false})
  const {body,wheels,opt}=c
  assert.ok(opt.rearAxle<opt.axle&&opt.rearWidth>opt.width)
  assert.ok(Math.abs(opt.arch-opt.radius-.034)<1e-6)
  assert.ok(Math.abs(opt.rearArch-opt.rearRadius-.034)<1e-6)
  const probe=new Vector3(),matrix=new Matrix4()
  for(const steer of [-.506,0,.506]){
    body.position.y=-.05
    for(const {pivot,s,front} of wheels){
      const curve=Math.tan(steer)/(opt.front-opt.rear)
      pivot.rotation.y=front?Math.atan(Math.tan(steer)/(1-s*opt.axle*curve)):0
    }
    c.suspension.update();c.root.updateMatrixWorld(true)
    assert.ok(body.position.y<0)
    for(const {pivot,spin,front,radius,width} of wheels){
      assert.equal(radius,front?.3353:.35725)
      assert.equal(width,front?.235:.295)
      assert.equal(pivot.position.y,radius)
      const tyre=spin.getObjectByName('Neumático')
      const p=tyre.geometry.attributes.position
      matrix.copy(body.matrixWorld).invert().multiply(tyre.matrixWorld)
      for(let i=0;i<p.count;i++){
        probe.fromBufferAttribute(p,i).applyMatrix4(matrix)
        if(probe.y<radius)continue
        const arc=Math.hypot(probe.y-radius,probe.z-pivot.position.z)
        const arch=front?opt.arch:opt.rearArch
        assert.ok(arc<arch,arc+' >= '+arch)
      }
    }
  }
  const kit=customCar(id,validateKit(id,{rims:2,brakes:3,bodykit:2,wing:3}))
  assert.equal(kit.root.getObjectsByProperty('name','Pinza de serie').length,0)
  assert.equal(kit.root.getObjectsByProperty('name','Pinza fija').length,4)
  assert.equal(kit.lights.length,6)
})

import {installParts} from '../studio/p2/parts.js'
test('992 kits hug the curved rear outlets, front lip and two rocker panels',()=>{
  for(const i of [1,2,3]){
    const kit=validateKit(id,{bodykit:i,wing:i,exhaust:i})
    const car=customCar(id,kit)
    assert.equal(car.exhaustMounts.length,[0,1,2,4][i])
    for(const {position:{x,y,z}} of car.exhaustMounts){
      assert.ok(Math.abs(z-car.panels.rearPt(x,y,0)[2]+.071)<.0001)
    }
    const bare=buildCar(id,{batch:false,prepare:c=>installParts(c,kit)})
    const {body,panels}=bare
    if(i>1){
      const seats=[]
      body.traverse(o=>{if(o.name==='Zapata')seats.push(o)})
      assert.equal(seats.length,2)
      for(const foot of seats){
        const bb=new Box3().setFromObject(foot,true)
        assert.ok(bb.max.y>.84&&bb.max.y<.99)
      }
    }
    if(i===2){
      const pod=body.getObjectByName('Rampa de faros')
      assert.equal(pod.children.filter(c=>c.name==='Luz de tramo').length,4)
      for(const bar of pod.children.filter(c=>c.name==='Soporte'||c.name==='Tirante')){
        const box=new Box3().setFromObject(bar,true)
        assert.ok(box.min.z<2.17&&box.max.z>2.29)
      }
    }else{
      const split=body.getObjectByName(i===1?'Faldón deportivo':'Divisor de competición')
      const b=new Box3().setFromObject(split,true)
      assert.ok(b.max.z<2.31&&b.min.z>1.61)
      const sills=body.children.filter(o=>o.name==='Talonera')
      assert.equal(sills.length,4)
      for(const sill of sills){
        const p=sill.geometry.attributes.position
        for(let k=0;k<p.count;k++){
          const x=p.getX(k),z=p.getZ(k),shell=panels.sidePt(z,.155,1)[0]
          assert.ok(Math.abs(Math.abs(x)-shell)<.08)
          assert.ok(z>-.8&&z<.84)
        }
      }
    }
  }
})
