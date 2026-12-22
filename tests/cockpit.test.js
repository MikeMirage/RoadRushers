import {Mesh,DoubleSide,Raycaster,MeshBasicMaterial} from 'three'
import {dashShell} from '../src/garage-cutaway.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,buildCar} from '../studio/p2/cars.js'

test('all bodies expose finite occupant points before batching, including open cars',()=>{
  let bespoke=0
  for(const {id} of catalog){
    const {cockpit:c,opt,root,body}=buildCar(id,{batch:false,service:false})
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
      // Probe the rendered windshield, independently of the sill used to build the dash.
      const pane=body.getObjectByName('Parabrisas').geometry.attributes.position
      const shell=new Mesh(dashShell(c),new MeshBasicMaterial({side:DoubleSide}))
      const ray=new Raycaster()
      ray.ray.direction.set(0,-1,0)
      let gap=Infinity
      for(let i=0;i<pane.count;i++){
        ray.ray.origin.set(pane.getX(i),4,pane.getZ(i))
        const hit=ray.intersectObject(shell)[0]
        if(hit)gap=Math.min(gap,pane.getY(i)-hit.point.y)
      }
      assert.ok(Number.isFinite(gap)&&gap>.015,id+' windshield gap '+gap)
      assert.ok(c.halfWidth>w[0]+.15*c.scale,id)
      shell.geometry.dispose()
      shell.material.dispose()
      assert.ok(c.scale>.55&&h[1]<opt.h-.09,id)
      assert.ok(c.windows.front[2]>c.dashboard[2]&&c.windows.rear[2]<d[2],id)
      assert.ok(c.windows.right[0]<p[0]&&c.windows.left[0]>d[0],id)
    }
    root.traverse(o=>o.geometry?.dispose())
  }
  assert.equal(bespoke,10)
})
