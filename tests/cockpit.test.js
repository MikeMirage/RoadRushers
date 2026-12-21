import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,buildCar} from '../studio/p2/cars.js'

test('all bodies expose finite occupant points before batching, including open cars',()=>{
  let bespoke=0
  for(const {id} of catalog){
    const {cockpit:c,opt,root}=buildCar(id,{batch:false,service:false})
    const {driverSeat:d,steeringWheel:w,passengerSeat:p,head:h}=c
    for(const a of [d,w,p,h,c.eyes,c.dashboard,c.shifter,...Object.values(c.windows??{})]){
      if(a!==null)assert.ok(a.length===3&&a.every(Number.isFinite),id)
    }
    assert.ok(w[2]>d[2]&&w[1]>d[1]&&h[1]>w[1],id)
    assert.equal(w[0],d[0],id)
    if(p)assert.equal(p[0],-d[0],id)
    else assert.ok(opt.formula,id)
    if(c.bespoke)bespoke++
    else{
      assert.ok(c.scale>.55&&h[1]<opt.h-.09,id)
      assert.ok(c.windows.front[2]>c.dashboard[2]&&c.windows.rear[2]<d[2],id)
      assert.ok(c.windows.right[0]<p[0]&&c.windows.left[0]>d[0],id)
    }
    root.traverse(o=>o.geometry?.dispose())
  }
  assert.equal(bespoke,10)
})
