import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {catalog,buildCar} from '../studio/p2/cars.js'

for(const {id,tricycle} of catalog){
  test(id+' keeps suspension on the steering hub under heave, roll, steering and game scale',()=>{
    const car=customCar(id,validateKit(id,{bodykit:3,brakes:2,tires:2,rims:1}))
    const {body,wheels,suspension,root}=car
    assert.equal(suspension.links.length,tricycle?10:18)
    assert.ok(body.getObjectByName('Bastidor · '+car.opt.name))
    const springs=suspension.links.filter(o=>o.mesh.name.startsWith('Amortiguador'))
    assert.equal(springs.length,tricycle?2:4)
    assert.equal(suspension.links.filter(l=>l.mesh.name.startsWith('Horquilla')).length,tricycle?2:0)
    for(const obj of root.children){
      obj.scale.multiplyScalar(.773);obj.position.multiplyScalar(.773)
    }
    body.rotation.set(-.02,.01,.062)
    body.position.y=.043
    for(const {pivot,front,s,spin} of wheels){
      pivot.position.y+=s*.036
      pivot.rotation.y=front?.27:0
      spin.rotation.x=9
    }
    suspension.update()
    root.updateMatrixWorld(true)
    for(const {mesh,span,mount,pivot,hub} of suspension.links){
      assert.ok(mesh.localToWorld(new T.Vector3()).distanceTo(body.localToWorld(mount.clone()))<1e-6)
      assert.ok(mesh.localToWorld(new T.Vector3(0,span,0)).distanceTo(pivot.localToWorld(hub.clone()))<1e-6)
      assert.ok(Number.isFinite(mesh.scale.y)&&mesh.scale.y>0)
    }
    assert.ok(springs.some(({mesh})=>Math.abs(mesh.scale.y-1)>.03))
    for(const {o} of car.lights){
      const uv=o.geometry.attributes.uv
      assert.ok(uv.array.every(Number.isFinite))
      assert.ok(uv.array.some(x=>x>.9))
    }
    const lod=customCar(id,validateKit(id),{service:false})
    assert.equal(lod.suspension.links.length,4)
    assert.notEqual(car.reflection,lod.reflection)
  })
}

for(const {id,tricycle} of catalog){
  test(id+' keeps the underbody inside the shell and under the open cabin with compressed suspension',()=>{
    const {body,root,materials,suspension,wheels}=buildCar(id,{batch:false})
    const probe=new T.Vector3(),ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
    const covers=body.children.filter(o=>o.name==='Cubierta'||o.name==='Fondo')
    assert.ok(covers.length)
    const tops=[]
    root.traverse(m=>{
      if(!m.isMesh||m.material!==materials.Bastidor)return
      if(tricycle?['Torreta','Cuna del manillar'].includes(m.name):m.name==='Pasarruedas'||m.name==='Torretas'){
        const box=new T.Box3().setFromObject(m)
        for(const x of [box.min.x,box.max.x])for(const z of [box.min.z,box.max.z]){
          ray.ray.origin.set(x,3,z)
          const [surface]=ray.intersectObjects(covers,false)
          assert.ok(surface&&surface.point.y-box.max.y>.024, m.name+' clearance at '+x+', '+z)
          tops.push(surface)
        }
      }
    })
    assert.equal(tops.length,tricycle?16:32)
    for(const turn of [0,1,-1]){
      body.position.y=turn?-.05:0
      body.rotation.set(.05*turn,0,.08*turn)
      for(const {pivot,front} of wheels){
        pivot.position.y+=turn===1?.06:0
        pivot.rotation.y=front?.33*turn:0
      }
      suspension.update();root.updateMatrixWorld(true)
      const local=body.matrixWorld.clone().invert()
      let gap=Infinity
      root.traverse(m=>{
        if(!m.isMesh||m.material!==materials.Bastidor)return
        const p=m.geometry.attributes.position
        for(let i=0;i<p.count;i++){
          probe.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).applyMatrix4(local)
          gap=Math.min(gap,suspension.roof(probe.x,probe.z)-probe.y)
        }
      })
      assert.ok(gap>.028,'minimum internal clearance '+gap)
    }
  })
}
