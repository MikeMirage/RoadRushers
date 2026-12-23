import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3,Raycaster,DoubleSide} from 'three'
import {buildCar} from '../studio/p2/cars.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'

test('A80 RZ body stations, height, track envelope and wheelbase in millimetres',()=>{
  const {opt,body,wheels}=buildCar('aichi',{batch:false})
  const width=new Box3()
  for(const panel of body.children.filter(m=>m.name==='Aleta envolvente'))width.expandByObject(panel)
  const roof=new Box3().setFromObject(body.getObjectByName('Techo'))
  const z=wheels.map(w=>w.pivot.position.z)
  assert.deepEqual([opt.nose-opt.back,width.max.x-width.min.x,roof.max.y,Math.max(...z)-Math.min(...z)].map(v=>Math.round(v*1000)),[4520,1810,1275,2550])
})

test('A80 has three individual circular projectors per cover, paired brakes and a hatch stop',()=>{
  const {lights,body,stops,materials}=buildCar('aichi',{batch:false})
  for(const sign of [-1,1]){
    const lenses=lights.filter(l=>l.s===sign)
    assert.equal(lenses.length,3)
    assert.equal(lenses.filter(l=>l.amplitude===1).length,1)
    for(const {o} of lenses)assert.ok(o.userData.roundAperture)
  }
  for(const [name,n] of [['Cubierta de faro',2],['Cubierta de pilotos',2],['Óptica de freno',4],['Tulipa',4],['Cola de escape',1]]){
    assert.equal(body.getObjectsByProperty('name',name).length,n,name)
  }
  assert.equal(stops.length,3)
  assert.equal(body.getObjectByName('Freno elevado').material,materials.FrenoAlto)
  assert.ok(stops[2][2]<-2.25)
})

test('A80 wing roots seat in the actual deck and the whole arch swaps out together',()=>{
  const {body,root,loose}=buildCar('aichi',{batch:false})
  root.updateMatrixWorld(true)
  const wing=loose.find(m=>m.name==='Alerón')
  assert.ok(wing.userData.breakable)
  const deck=body.getObjectByName('Cubierta')
  deck.material.side=DoubleSide
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0))
  assert.equal(wing.children.length,4)
  for(const half of wing.children){
    const p=half.geometry.attributes.position
    for(let i=32;i<p.count;i+=33){
      ray.ray.origin.fromBufferAttribute(p,i).applyMatrix4(half.matrixWorld)
      assert.ok(ray.intersectObject(deck).length,'floating root')
    }
  }
  for(const level of [1,2,3]){
    const car=customCar('aichi',validateKit('aichi',{wing:level}))
    assert.equal(car.body.getObjectByName('Alerón'),undefined)
    assert.ok(car.wingMount)
  }
})
