import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {Circuit} from '../src/circuit.js'
import {VEHICLES} from '../src/config.js'
import {createDrive,scoringProgress} from '../src/rally-drive.js'
import {rollPose,trip} from '../src/rally-roll.js'
import {registerBoulders,resolveBoulders,LOOSE_RADIUS} from '../src/rally-boulders.js'
import {RallyInteraction} from '../src/rally-interaction.js'
import {playgroundTracks} from '../src/playground.js'
import {buildVenueBackdrop} from '../src/time-attack-venue.js'
import {disposeSceneGroup} from '../src/basic-scene.js'

test('the normal impulse needs enough lateral leverage, speed and time to roll',()=>{
  const car={rally:{offTime:.2},speed:28}
  for(const [speed,closing,side] of [[28,28,0],[28,27,.2],[28,4,.98],[15,14,.7],[24,14,.38]]){
    car.speed=speed
    trip(car,closing,side,1)
    assert.equal(car.rally.roll,undefined)
  }
  car.rally.offTime=2
  trip(car,22,-.48,1)
  assert.equal(car.rally.roll,undefined)
  car.rally.offTime=.4
  trip(car,22,-.48,1)
  const r=car.rally.roll
  assert.equal(r.sign,-1)
  assert.equal(rollPose(r).lift,0)
  r.age=r.duration/2
  assert.ok(Math.abs(rollPose(r).roll+Math.PI)<1e-6)
  assert.ok(rollPose(r).lift>1.45)
  r.age=r.duration
  assert.ok(rollPose(r).lift<1e-6)
})

test('a movable rock cannot roll the car and a solid rock cannot launch it on the road',()=>{
  const route={},rock={kind:'rock',x:1,z:1.92,radius:LOOSE_RADIUS-.01}
  const car={vehicle:{},rally:{offTime:0},road:{edgeDistance:1},circuit:{route},
    x:0,z:0,vx:0,vz:29,heading:0,grounded:true,edgeCooldown:0,speed:29}
  for(const solid of [false,true]){
    if(solid){rock.radius=1.2;car.road.edgeDistance=-.1}
    const clear=registerBoulders(route,[rock])
    resolveBoulders(car,1/120)
    assert.ok(!car.rally.roll&&!car.rally.strike)
    clear()
  }
})

for(const hz of [60,120])test('Sahara shoulder hit at '+hz+' Hz rolls once, freezes timing gates and lands on wheels',()=>{
  const c=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'))
  const root=buildVenueBackdrop(c),fx=new RallyInteraction(new T.Scene(),root,c)
  try{
    const car=createDrive(c,VEHICLES.find(v=>v.id==='raptor'))
    car.reset(c,.2809135)
    car.previousPose.heading=car.heading=.4872049
    car.speed=27;car.vx=27*Math.sin(car.heading);car.vz=27*Math.cos(car.heading)
    const tick=(steer=0)=>car.step(1/hz,steer,'track','clear','normal')
    for(let i=0;i<hz&&!car.rally.roll;i++)tick()
    assert.ok(car.rally.roll)
    const heading=car.heading,progress=scoringProgress(car),v=car.speed
    for(let i=0;i<hz*2&&car.rally.roll;i++){
      assert.equal(car.interpolated(.5).rollover,car.rally.roll)
      tick(1)
      assert.equal(car.heading,heading)
      assert.equal(scoringProgress(car),progress)
      assert.ok(car.speed<=v)
    }
    assert.ok(car.landing>.65)
    assert.equal(car.interpolated(1).rollover,null)
    assert.equal(car.rally.penaltyTotal,0)
    for(let i=0;i<3*hz&&!car.respawned;i++)tick()
    assert.equal(car.rally.penaltyTotal,3)
    assert.equal(car.recoveries,1)
    assert.ok(!car.interpolated(.5).rollover)
  }finally{fx.dispose();disposeSceneGroup(root)}
})
