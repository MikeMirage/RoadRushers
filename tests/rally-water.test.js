import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Circuit} from '../src/circuit.js'
import {createDrive,scoringProgress} from '../src/rally-drive.js'
import {registerWater,SEA,waterPose,createSplash} from '../src/rally-water.js'
import {RallyInteraction} from '../src/rally-interaction.js'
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
    for(let i=0;i<3*hz&&!car.respawned;i++)step(car,1/hz)
    assert.equal(car.rally.penaltyLeft,3)
    assert.equal(car.interpolated(.2).sink,null)
    assert.equal(car.recoveries,1)
    for(let i=0;i<3*hz;i++)step(car,1/hz)
    assert.equal(car.rally.penaltyTotal,3)
    assert.equal(car.rally.penaltyLeft,0)
    assert.ok(!car.rally.offTime)
    fx.dispose();disposeSceneGroup(root)
  })
}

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
