import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,DoubleSide,Raycaster,Vector3} from 'three'
import {buildCar} from '../studio/p2/cars.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'

test('Käffa 63 dimensions follow the wings, bumpers and hubs before game scaling',()=>{
  const {body,wheels,lights,stops}=buildCar('kafer',{batch:false})
  function bounds(name,count){
    const box=new Box3()
    const panels=body.children.filter(o=>o.name===name)
    assert.equal(panels.length,count,name)
    for(const o of panels)box.expandByObject(o)
    return box
  }
  const span=bounds('Aleta envolvente',4),ends=bounds('Paragolpes cromado',2)
  assert.equal(Math.round((span.max.x-span.min.x)*1000),1540)
  assert.equal(Math.round((ends.max.z-ends.min.z)*1000),4069)
  assert.equal(bounds('Techo',1).max.y,1.5)
  assert.equal(lights.length,2)
  assert.equal(stops.length,3)
  for(const {pivot:{position:p},front,s} of wheels){
    assert.equal(p.x,s*(front?.653:.644))
    assert.equal(p.z,front?1.263:-1.137)
  }
  bounds('Bisel de faro',2)
  bounds('Cerco de piloto',2)
  bounds('Estribo',2)
})

test('All Käffa wing and exhaust levels fit the narrow engine cover',()=>{
  for(const level of [1,2,3]){
    const car=customCar('kafer',validateKit('kafer',{wing:level,exhaust:level}))
    assert.ok(car.wingMount)
    car.root.traverse(m=>{
      if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite),m.name)
    })
  }
})

test('Käffa light housings intersect the wings and emerge above the paint',()=>{
  const {root,body}=buildCar('kafer',{batch:false})
  root.updateMatrixWorld(true)
  const wings=body.children.filter(o=>o.name==='Aleta envolvente')
  for(const wing of wings)wing.material.side=DoubleSide
  const ray=new Raycaster(new Vector3(),new Vector3(0,1,0))
  const housings=body.children.filter(o=>['Cuenco de aleta','Zócalo de piloto','Indicador de aleta'].includes(o.name))
  assert.equal(housings.length,6)
  for(const mesh of housings){
    const p=mesh.geometry.attributes.position
    let seated=false,exposed=false
    for(let i=0;i<p.count&&!(seated&&exposed);i++){
      ray.ray.origin.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
      if(ray.intersectObjects(wings,false).length)seated=true
      else exposed=true
    }
    assert.ok(seated&&exposed,mesh.name)
  }
})
