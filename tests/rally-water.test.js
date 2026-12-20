import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Circuit} from '../src/circuit.js'
import {createDrive,scoringProgress} from '../src/rally-drive.js'
import {registerWater,SEA,waterPose,createSplash} from '../src/rally-water.js'
import {RallyInteraction} from '../src/rally-interaction.js'
import {bindRallyRescue,updateStageNotice} from '../src/rally-stage.js'
import {releaseBank} from '../src/rally-roll.js'
import {playgroundTracks} from '../src/playground.js'
import {buildVenueBackdrop} from '../src/time-attack-venue.js'
import {disposeSceneGroup} from '../src/basic-scene.js'

const course=id=>new Circuit(playgroundTracks().find(t=>t.id==='world-'+id))
const step=(car,dt=1/120)=>car.step(dt,0,'track','clear','normal',false,0)
for(const hz of [60,120]){
  test('deep water in the actual Sahara lake sinks the car and charges one recovery at '+hz+' Hz',()=>{
    const c=course('sahara'),world=new T.Scene(),root=buildVenueBackdrop(c)
    const fx=new RallyInteraction(world,root,c)
    const car=createDrive(c)
    car.reset(c,.746)
    car.heading+=Math.PI/2
    car.vx=19*Math.sin(car.heading);car.vz=19*Math.cos(car.heading);car.speed=19
    for(let i=0;i<2*hz&&!car.rally.sink;i++)step(car,1/hz)
    const {sink}=car.rally
    assert.ok(sink)
    const progress=scoringProgress(car),first=fx.align(car.interpolated(1))
    assert.ok(first.inWater&&first.y===SEA)
    for(let i=0;i<hz;i++)step(car,1/hz)
    assert.ok(car.speed<1)
    assert.ok(waterPose(sink).depth>.49)
    assert.equal(progress,scoringProgress(car))
    assert.ok(car.rally.offTime>1)
    for(let i=hz;i<3*hz-1;i++)step(car,1/hz)
    assert.equal(car.recoveries,0)
    step(car,1/hz)
    assert.ok(car.respawned)
    assert.equal(car.rally.penaltyLeft,0)
    assert.equal(car.interpolated(.2).sink,null)
    assert.equal(car.recoveries,1)
    car.step(1/hz,0,'track','clear','normal',false,1)
    assert.ok(car.speed>0)
    assert.equal(car.rally.penaltyTotal,3)
    assert.equal(car.rally.penaltyLeft,0)
    assert.ok(!car.rally.offTime)
    fx.dispose();disposeSceneGroup(root)
  })
}

// Outside the stage, take a fresh finger on either side or on the HUD.
// Holding a driving input into an accident must not consume the gesture.
function rescueInput(car){
  const root=new EventTarget()
  const events=bindRallyRescue(root,()=>car.rally)
  const send=(type,id=1)=>root.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{pointerId:id,button:0}))
  return {...events,send}
}
const notice=()=>{
  const nodes={strong:{},b:{},small:{}}
  return {nodes,hidden:true,dataset:{},style:{setProperty(k,v){this[k]=v}},querySelector:k=>nodes[k]}
}

for(const hz of [60,120])test('a continuous two-second rescue returns control on the last tick at '+hz+' Hz',()=>{
  const c=course('sahara'),car=createDrive(c)
  const pointer=rescueInput(car),hud=notice()
  pointer.send('pointerdown')
  car.rally.sink={age:0,duration:2.2,speed:0,falling:false}
  car.rally.offTime=2.8
  const advance=n=>{for(let i=0;i<n;i++)step(car,1/hz)}
  advance(hz/10)
  assert.ok(!car.rally.rescueHold)
  pointer.send('pointerup')
  updateStageNotice(hud,car,true)
  assert.equal(hud.dataset.mode,'water')
  assert.equal(hud.nodes.b.textContent,'2,9 s')
  for(const end of ['pointercancel','pointerup','lostpointercapture','pause']){
    pointer.send('pointerdown')
    advance(hz/10)
    if(end==='pause')pointer.clear()
    else pointer.send(end)
    assert.ok(!car.rally.rescueHold)
  }
  pointer.send('pointerdown',2)
  advance(hz)
  pointer.send('pointerup',3)
  updateStageNotice(hud,car,true)
  assert.equal(hud.dataset.mode,'hold')
  assert.equal(hud.nodes.b.textContent,'1,0 s')
  assert.ok(Math.abs(+hud.style['--remaining']-.5)<1e-8)
  advance(hz-1)
  assert.equal(car.recoveries,0)
  advance(1)
  assert.ok(car.respawned)
  assert.equal(car.rally.penaltyLeft,0)
  assert.equal(car.rally.sink,null)
  pointer.send('pointerup',2)
  advance(hz)
  assert.equal(car.recoveries,1)
  pointer.dispose()
})

test('a tumbling car touching deep water switches from the crash clock to three seconds in water',()=>{
  const c=course('sahara'),car=createDrive(c)
  const release=registerWater(c,()=>({d:8,height:SEA-2}))
  car.reset(c,.15,c.widthAt(.15)/2+7)
  car.y=SEA+6
  car.grounded=false
  car.roll=.6
  releaseBank(car,.5,1.45,2,{base:2.5,pitch:.3,rate:1})
  car.rally.crashTime=4
  for(let t=0;t<200&&!car.rally.sink;t++)step(car)
  assert.equal(car.rally.sink?.age,0)
  assert.ok(car.rally.roll)
  assert.equal(car.rally.crashTime,0)
  for(let i=1;i<360;i++)step(car)
  assert.equal(car.recoveries,0)
  step(car)
  assert.ok(car.respawned)
  assert.equal(car.rally.roll,null)
  assert.equal(car.rally.sink,null)
  assert.equal(car.recoveries,1)
  release()
})

test('holding during a long fall returns to the last valid progress, without waiting for a landing',()=>{
  const c=course('sahara'),car=createDrive(c)
  const release=registerWater(c,()=>({d:9,height:1}))
  car.reset(c,.18,c.widthAt(.18)/2+8)
  const pointer=rescueInput(car)
  car.rally.offTime=.5
  pointer.send('pointerdown')
  assert.ok(!car.rally.rescueHold)
  car.y=58;car.grounded=false
  releaseBank(car,.6,1.6,2,{base:2.4,pitch:.35,rate:2})
  pointer.send('pointerdown',2)
  for(let i=0;i<239;i++)step(car)
  assert.ok(car.rally.roll&&car.y>20)
  assert.equal(car.recoveries,0)
  step(car)
  assert.equal(car.recoveries,1)
  assert.equal(car.rally.penaltyLeft,0)
  assert.equal(scoringProgress(car),.18)
  assert.ok(!car.rally.roll&&car.grounded)
  pointer.dispose();release()
})

test('on-course puddles, shallow wash, missing terrain and unloaded scene are safe',()=>{
  const c=course('reunion'),car=createDrive(c)
  let sample={d:4,height:SEA-1}
  const release=registerWater(c,()=>sample)
  step(car);assert.ok(!car.rally.sink)
  car.reset(c,.1,c.widthAt(.1)*.5+3)
  sample={d:4,height:SEA-.03};step(car);assert.ok(!car.rally.sink)
  sample={d:-1,height:SEA-1};step(car);assert.ok(!car.rally.sink)
  sample={d:4,height:SEA-1};release()
  step(car);assert.ok(!car.rally.sink)
})

test('waterline particles continue after braking, then disappear and dispose cleanly',()=>{
  const scene=new T.Scene(),fx=createSplash(scene)
  const d={x:0,z:0,heading:1,speed:0,sink:{age:.2,duration:2,speed:22}}
  const foam=scene.children.find(o=>o.isInstancedMesh)
  fx.update(d);assert.ok(foam.count>80)
  d.sink.age=1.3;fx.update(d)
  assert.ok(foam.count>0&&waterPose(d.sink).depth>1)
  d.sink.age=2.1;assert.ok(waterPose(d.sink).depth>2)
  fx.update({});assert.ok(scene.children.every(o=>!o.visible))
  fx.dispose();assert.equal(scene.children.length,0)
})
