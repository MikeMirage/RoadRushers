import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3,Raycaster} from 'three'
import {buildCar} from '../studio/p2/cars.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {skins} from '../studio/p2/liveries.js'

test('Enduro wide Mk I envelope, axle spacing, tracks and staggered wheels in metres',()=>{
  const {opt,body,wheels}=buildCar('enduro',{batch:false})
  const width=new Box3()
  for(const panel of body.children.filter(m=>m.name==='Aleta envolvente'))width.expandByObject(panel)
  const roof=new Box3().setFromObject(body.getObjectByName('Techo'))
  assert.ok(Math.abs(width.max.x-width.min.x-1.905)<.003)
  assert.deepEqual([opt.nose-opt.back,roof.max.y,opt.front-opt.rear].map(v=>Math.round(v*1000)),[4178,1029,2413])
  for(const {pivot,front,s,width,radius} of wheels){
    assert.equal(pivot.position.x,s*(front?.73:.743))
    assert.equal(pivot.position.y,radius)
    assert.equal(width,front?.256:.355)
  }
})

test('Enduro has four circular reflectors, two covers, low exhausts and three stops',()=>{
  const {body,lights,stops}=buildCar('enduro',{batch:false})
  for(const [name,n] of [['Cúpula de resistencia',2],['Óptica de resistencia',4],['Óptica de freno',4],['Cola de escape',2],['Pintura de dorsal',3]]){
    assert.equal(body.getObjectsByProperty('name',name).length,n,name)
  }
  assert.equal(stops.length,3)
  for(const side of [-1,1]){
    assert.equal(lights.filter(l=>l.s===side).length,2)
  }
  for(const {o} of lights){
    const p=o.geometry.attributes.position
    const centre=new Vector3()
    for(let i=0;i<24;i++)centre.add(new Vector3().fromBufferAttribute(p,i))
    centre.divideScalar(24)
    const radii=Array.from({length:24},(_,i)=>new Vector3().fromBufferAttribute(p,i).distanceTo(centre))
    assert.ok(Math.max(...radii)-Math.min(...radii)<.0001)
  }
})

test('Enduro liveries replace the race number and the wheel and wing upgrades replace stock parts',()=>{
  assert.equal(skins.enduro.length,20)
  for(const [i,skin] of skins.enduro.entries()){
    const n=1+i%3
    const car=customCar('enduro',validateKit('enduro',{skin:skin.id,wing:n,rims:n,exhaust:n,brakes:2,tires:2,accessory:n,bodykit:n,plate:'LM1969'}))
    assert.equal(car.skin.id,skin.id)
    assert.equal(car.kit.plate,'LM1969')
    assert.ok(car.wingMount)
    for(const name of ['Alerón','Pintura de dorsal','Pintura de número','Palomilla','Cola de escape'])assert.equal(car.root.getObjectByName(name),undefined,name)
    car.root.traverse(m=>{
      if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name)
      m.geometry?.dispose()
    })
    for(const m of Object.values(car.materials))m.dispose?.()
  }
})

test('Enduro workshop pipes and flame origins clear each other at every grade',()=>{
  for(const [grade,count] of [2,1,2,4].entries()){
    const car=customCar('enduro',validateKit('enduro',{exhaust:grade}))
    const {outlets}=car.power
    assert.equal(outlets.length,count)
    for(const [i,{position:p,r,direction}] of outlets.entries()){
      assert.equal(direction.z,-1)
      assert.ok(Math.abs(p.y-car.opt.outletY)<.001)
      assert.ok(p.z<car.opt.back-.05)
      assert.ok(Math.abs(p.x)>.36&&Math.abs(p.x)<.57)
      for(const other of outlets.slice(0,i)){
        // Include both rolled rims (7 mm each).
        assert.ok(p.distanceTo(other.position)>r+other.r+.014)
      }
    }
    car.root.traverse(m=>m.geometry?.dispose())
    for(const m of Object.values(car.materials))m.dispose?.()
  }
})

test('Enduro projectors sit inside open fenders under clear shields',()=>{
  const {root,body,lights}=buildCar('enduro',{batch:false})
  root.updateMatrixWorld(true)
  const covers=body.getObjectsByProperty('name','Cúpula de resistencia')
  const hood=body.getObjectByName('Cubierta')
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0))
  for(const {o} of lights){
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      ray.ray.origin.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld)
      assert.equal(ray.intersectObject(hood).length,0,'paint over lens')
      const shield=ray.intersectObjects(covers)[0]
      assert.ok(shield&&shield.distance>.03,'projector must be recessed')
    }
  }
})
