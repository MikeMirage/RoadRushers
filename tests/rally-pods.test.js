import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,Vector3} from 'three'
import {catalog} from '../studio/p2/cars.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {headlightAir} from '../studio/p2/bay-optics.js'
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js'

test('the four rally pods have full circular UV apertures and a halo for each socket, including the roof bar',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),air=headlightAir(scene)
  const group=scene.getObjectByName('Taller · Luz suspendida')
  const glare=group.children.find(o=>o.renderOrder===6).geometry
  camera.position.set(0,1,7)
  for(const {id} of catalog){
    const car=customCar(id,validateKit(id,{bodykit:2}))
    const pods=car.lights.filter(({o})=>o.name==='Luz de tramo')
    assert.equal(pods.length,4,id)
    air.update(camera,car,0,true)
    assert.ok(glare.index.count>=glare.drawRange.count,id)
    const split=id==='cuneo'||id==='testa'||id==='stinger63'||id==='sakura-na'
    const lit=split?car.lights.filter(({o})=>o.userData.circuit==='low'||pods.some(p=>p.o===o)):car.lights
    if(split)assert.equal(lit.length,2+4,id)
    assert.equal(glare.drawRange.count,lit.length*6,id)
    for(const {o} of pods){
      const {position:p,uv}=o.geometry.attributes
      let centres=0,edges=0
      for(let i=0;i<p.count;i++){
        const u=uv.getX(i)-.5,v=uv.getY(i)-4.5
        assert.ok(Math.abs(v)<.51,id)
        if(p.getY(i)<=0)continue
        const d=Math.hypot(u,v)
        if(d<1e-5)centres++
        else if(d>.46&&d<.51)edges++
      }
      assert.ok(centres>0&&edges>=20,id)
      const centre=o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld)
      assert.ok(new Vector3().fromBufferAttribute(glare.attributes.position,lit.findIndex(l=>l.o===o)*4).distanceTo(centre)<1e-5,id)
    }
    car.materials.Faros.emissiveIntensity=0
    air.update(camera,car,0,true)
    assert.equal(group.visible,false)
    car.root.traverse(o=>o.geometry?.dispose())
    for(const mat of Object.values(car.materials))mat.dispose()
  }
  air.dispose()
})
test('road batching keeps the four rally reflectors on their own UV strip and the rack remains detachable',()=>{
  for(const car of catalog){
    const id=car.id==='raptor'?'coda':car.id
    const model=buildWorkshopVehicle({id},{quality:'race',previewKit:{bodykit:2}})
    try{
      assert.equal(model.group.userData.chassis,car.id)
      const rack=model.damageParts.find(row=>row.name==='Rampa de faros')
      const lamps=rack.spans.filter(s=>s.mesh.material===model.materials.headlights)
      assert.equal(lamps.length,4,id)
      for(const {mesh,start,count} of lamps){
        const {uv}=mesh.geometry.attributes
        for(let i=start;i<start+count;i++)assert.ok(uv.getY(i)>3.5&&uv.getY(i)<5.01,id)
      }
    }finally{model.dispose()}
  }
})
