import test from 'node:test'
import assert from 'node:assert/strict'
import {driverState,simulate} from './testroad.js'
import {catalog,buildCar} from './cars.js'
import {mechanics} from './dynamics.js'
import {defaultState} from './panel.js'
for(const opt of catalog)test('Prueba dinámica sin desplazar el origen · '+opt.name,()=>{
 const car=buildCar(opt.id),d=driverState(),s=defaultState(car),rig=mechanics(car)
 const frame=dt=>rig.step(s,simulate(d,opt,dt,s),d.t,d)
 rig.apply(s,true)
 let left=false,right=false,dive=false,lean=false
 const original=car.root.position.clone()
 for(let i=0;i<600;i++){
   frame(1/60)
   const steering=car.wheels.filter(w=>w.front).map(w=>w.pivot.rotation.y)
   assert.ok(steering.every(Number.isFinite))
   left||=Math.min(...steering)>.105
   right||=Math.max(...steering)<-.105
   dive||=car.body.rotation.x>.014
   lean||=Math.abs(car.body.rotation.z)>.036
   assert.deepEqual(car.root.position,original)
   assert.ok(d.travel.every(t=>Number.isFinite(t)&&Math.abs(t)<.33))
 }
 assert.ok(left&&right&&dive&&lean)
 const D=d.distance,w=car.wheels.map(w=>w.spin.rotation.x)
 d.paused=true;frame(.02)
 assert.equal(d.distance,D)
 assert.deepEqual(car.wheels.map(w=>w.spin.rotation.x),w)
 d.paused=false;d.mode='manual';d.manualSpeed=23;d.speed=23/3.6
 d.bumpAt=d.distance+opt.front+1.4
 let front=Infinity,rear=Infinity
 for(let i=0;i<120;i++){
   frame(1/120)
   if(d.road[0]>.05)front=Math.min(front,i)
   if(d.road[2]>.05)rear=Math.min(rear,i)
 }
 assert.ok(Number.isFinite(rear)&&rear>front)
 assert.ok(Math.abs((rear-front)/120-(opt.front-opt.rear)/d.speed)<.024)
 d.inputs.set(1,'stop')
 for(let i=0;i<140;i++)frame(1/60)
 assert.equal(d.speed,0)
})
test('La cámara lenta integra a un cuarto de velocidad',()=>{
 const a=driverState(),b=driverState()
 b.slow=true
 for(let i=0;i<240;i++)simulate(b,catalog[0],1/60,{})
 for(let i=0;i<60;i++)simulate(a,catalog[0],1/60,{})
 assert.ok(Math.abs(a.distance-b.distance)<.03&&Math.abs(a.t-b.t)<.001)
})
