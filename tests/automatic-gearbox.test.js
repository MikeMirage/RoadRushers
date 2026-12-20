import test from 'node:test'
import assert from 'node:assert/strict'
import {AutoBox} from '../studio/p2/gearbox.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {drivingMix} from '../src/driving-audio-mix.js'
import {DriveModel} from '../src/physics.js'
import {createDrive} from '../src/rally-drive.js'
import {Circuit} from '../src/circuit.js'
import {playgroundTracks} from '../src/playground.js'

test('six ratios give a short clutch cut and one flash per upshift with no hunting at cruise',()=>{
 for(const hz of [30,60,120]){
  const b=new AutoBox(),gears=[]
  b.step(1/hz,0,0)
  for(let i=1;i<=hz*7;i++){
   const g=b.gear
   b.step(1/hz,i/hz*5)
   if(g!==b.gear){
    assert.ok(b.flash>.9)
    gears.push(b.gear)
   }
  }
  assert.deepEqual(gears,[2,3,4,5,6])
  for(let i=0;i<hz*3;i++)b.step(1/hz,30+.7*Math.sin(i),1)
  assert.equal(b.gear,6)
  assert.equal(b.flash,0)
  assert.equal(b.clutch,0)
  for(let i=0;i<hz*5;i++)b.step(1/hz,30-6*i/hz,0,true)
  assert.equal(b.gear,1)
  assert.equal(b.flash,0)
 }
})

test('a new stab of the pedal relights the exhaust but a rolling start does not',()=>{
 const b=new AutoBox().step(.02,17,1)
 assert.equal(b.gear,3)
 assert.equal(b.flash,0)
 for(let i=0;i<24;i++)b.step(.02,17,0,true)
 b.step(.02,17,1)
 assert.ok(b.flash>.8)
 for(let i=0;i<40;i++)b.step(.02,17,1)
 assert.equal(b.flash,0)
 const state={speed:17,transmission:b}
 const before=drivingMix(state)
 b.step(.02,19.6,1).step(.04,19.6,1)
 const shift=drivingMix(state)
 assert.ok(shift.engine<before.engine&&shift.engineRate<before.engineRate)
 assert.equal(shift.wind,before.wind)
})

test('the automatic gearbox has no effect on acceleration or handling',()=>{
 const track=new Circuit(playgroundTracks().find(t=>t.id==='world-grandprix'))
 const a=createDrive(track),b=new DriveModel(track)
 let highest=1
 for(let i=0;i<470;i++){
  for(const car of [a,b])car.step(1/120,Math.sin(i*.01)*.1,'track','clear','normal',i>340&&i<380)
  highest=Math.max(highest,a.transmission.gear)
  for(const key of ['x','z','vx','vz','heading','distance'])assert.equal(a[key],b[key])
 }
 assert.ok(highest>=3)
 assert.equal(a.interpolated(.5).transmission,a.transmission)
 a.reset(track)
 assert.equal(a.transmission.flash,0)
})

test('all stock and modified outlets burn only during a pulse, with separate tuning colours',()=>{
 for(const id of ['apex','raptor','stratos','velo','c7-sport','s15','c992'])for(const exhaust of [0,1,2,3]){
  const car=customCar(id,validateKit(id,{exhaust,flame:exhaust?2:0}))
  const fx=car.power.mount()
  const box=new AutoBox().step(.016,0,1)
  fx.update({dt:.016,transmission:box})
  let fire
  car.body.traverse(o=>{if(o.material?.uniforms?.uCut)fire=o})
  assert.ok(fire?.geometry.attributes.jet.count>0,id)
  assert.ok(fire.visible)
  if(exhaust)assert.ok(fire.material.uniforms.uTip.value.b>fire.material.uniforms.uTip.value.r)
  for(let k=0;k<65;k++)fx.update({dt:.016,transmission:box.step(.016,3,1)})
  assert.equal(fire.visible,false)
  fx.dispose()
 }
})
