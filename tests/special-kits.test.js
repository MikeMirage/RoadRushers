import test from 'node:test'
import assert from 'node:assert/strict'
import {VEHICLES} from '../src/game-catalog.js'
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js'
import {disposeVehicle} from '../src/vehicle-modeler.js'
import {validateKit} from '../studio/p2/fitment.js'
import {specials} from '../studio/p2/special-kits.js'

for(const id of ['s15','apex','julia','raptor']){
  test(id+' special kit keeps wheel contact and directs nitro through the fitted pipes',()=>{
    const vehicle=VEHICLES.find(v=>v.model===id)
    assert.equal(validateKit(id,{bodykit:2,aeroPrint:2}).aeroPrint,0)
    for(const n of [1,2,3]){
      const aeroPrint=n%2+1
      const previewKit={bodykit:3,aeroPrint,pipeStyle:n,accessory:n,wing:n,rims:n,nitro:2,nitroFx:n,exhaust:n,brakes:3}
      const m=buildWorkshopVehicle(vehicle,{quality:'race',previewKit})
      try{
        assert.equal(m.skin.name,specials[id].prints[aeroPrint])
        assert.equal(m.kit.accessory,n)
        assert.equal(m.wheelSlots.length,4)
        for(const {steer,radius} of m.wheelSlots)assert.ok(Math.abs(steer.position.y-radius)<1e-6)
        const front=m.wheelSlots.find(w=>w.front)
        assert.ok(m.wheelSlots.find(w=>!w.front).radius>front.radius)
        if(id==='raptor')assert.ok(m.restBodyY>0)
        const tips=m.serviceCar.power.outlets
        assert.equal(tips.length,2)
        for(const {position,direction} of tips){
          assert.ok(position.toArray().every(Number.isFinite))
          assert.ok(n===1?direction.x*position.x>0:n===2?direction.y>.9:direction.z<-.9)
        }
        m.power.update({nitro:true,dt:.05})
        const jet=m.bodyRig.getObjectByName('Llamaradas')
        assert.ok(jet.visible&&jet.material.uniforms.uTrail.value>0)
        m.power.update({nitro:false,dt:.05})
        assert.equal(jet.material.uniforms.uTrail.value,0)
      }finally{disposeVehicle(m)}
    }
  })
}
test('unsupported models ignore special body hardware',()=>{
  const kit=validateKit('stratos',{bodykit:3,aeroPrint:2,pipeStyle:3,accessory:2})
  assert.equal(kit.aeroPrint,undefined)
  assert.equal(kit.pipeStyle,0)
  assert.equal(kit.accessory,0)
})
