import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {Circuit} from '../src/circuit.js'
import {VEHICLES} from '../src/config.js'
import {createDrive,scoringProgress} from '../src/rally-drive.js'
import {rollPose,trip,placeWreck} from '../src/rally-roll.js'
import {registerBoulders,resolveBoulders,LOOSE_RADIUS} from '../src/rally-boulders.js'
import {RallyInteraction} from '../src/rally-interaction.js'
import {playgroundTracks} from '../src/playground.js'
import {buildVenueBackdrop} from '../src/time-attack-venue.js'
import {disposeSceneGroup} from '../src/basic-scene.js'

import {updateStageNotice} from '../src/rally-stage.js'
import {resolveCarContacts} from '../src/race.js'

test('only a severe, off-centre impact has enough energy to tip the car',()=>{
  const car={rally:{offTime:.2},speed:28}
  for(const [speed,closing,side] of [[28,28,0],[28,27,.2],[28,4,.98],[15,14,.7],[24,14,.38],
     [20,19,.9],[28,16,.9],[24,21,.44],[24.5,12.9,.85]]){
    car.speed=speed
    trip(car,closing,side,1)
    assert.equal(car.rally.roll,undefined)
  }
  trip(car,22,-.48,1)
  const spin=car.rally.roll
  assert.equal(spin.sign,-1)
  assert.equal(rollPose(spin).lift,0)
  trip(car,23,.68,1)
  assert.equal(car.rally.roll,spin)
  car.rally={sink:{}}
  trip(car,23,.68,1)
  assert.equal(car.rally.roll,undefined)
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

for(const hz of [60,120])test('Sahara at '+hz+' Hz distinguishes a scrape, side strike and roof strike',()=>{
  const c=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'))
  const root=buildVenueBackdrop(c),fx=new RallyInteraction(new T.Scene(),root,c)
  try{
    const car=createDrive(c,VEHICLES.find(v=>v.id==='raptor'))
    const tick=(steer=0)=>car.step(1/hz,steer,'track','clear','normal')
    for(const [heading,expected] of [[.4872049,0],[1.13,-Math.PI/2],[.5,Math.PI]]){
      car.reset(c,.2809135)
      car.previousPose.heading=car.heading=heading
      car.speed=27;car.vx=27*Math.sin(heading);car.vz=27*Math.cos(heading)
      for(let i=0;i<hz&&!car.rally.strike;i++)tick()
      assert.ok(car.rally.strike)
      if(!expected){
        assert.ok(!car.rally.roll)
        assert.ok(car.speed>20)
        continue
      }
      const spin=car.rally.roll,progress=scoringProgress(car)
      assert.ok(spin)
      const contacts=new Set()
      for(let i=1;i<2*hz;i++){
        const speed=car.speed
        tick(i%2===1?1:-1)
        assert.ok(!car.respawned)
        assert.equal(car.interpolated(.5).rollover,spin)
        assert.equal(scoringProgress(car),progress)
        assert.ok(car.speed<=speed+1e-8)
        assert.equal(car.steer,0)
        const pose=rollPose(spin)
        assert.ok(Math.abs(pose.roll)<Math.PI+.2)
        assert.ok(Math.abs(rollPose(spin,.5).roll-(pose.roll+rollPose(spin,0).roll)/2)<1e-8)
        if(spin.hit)contacts.add(spin.hit)
        if(i>=1.5*hz){
          assert.equal(spin.rest,true)
          assert.equal(pose.roll,expected)
          assert.equal(car.speed,0)
        }
      }
      assert.equal(contacts.size,expected===Math.PI?2:1)
      tick()
      assert.ok(car.respawned&&car.rally.respawn)
      assert.equal(car.recoveries,1)
      assert.equal(car.rally.penaltyTotal,0)
      assert.equal(car.rally.offTime,0)
      assert.equal(car.rally.strike,null)
      assert.equal(car.interpolated(.5).rollover,null)
      assert.ok(car.road.distance<.01&&Math.abs(car.road.progress-progress)<.0001)
      assert.equal(car.y,car.road.y)
      assert.equal(car.heading,c.at(progress).heading)
      tick()
      assert.ok(car.speed>0&&!car.respawned)
    }
  }finally{fx.dispose();disposeSceneGroup(root)}
})

test('the render pivot leaves the roof or shoulder on the ground with no chassis hop',()=>{
  for(const sign of [-1,1])for(const angle of [0,.42,Math.PI/2,2.85,Math.PI]){
    const group=new T.Group()
    const rollover={sign,angle,previousAngle:angle,h:.68,halfWidth:1}
    const pose=placeWreck(group,{rollover,heading:.9,pitch:0,roll:0})
    const corners=[]
    for(const x of [-1,1])for(const y of [0,1.36]){
      corners.push(group.localToWorld(new T.Vector3(x,y,0)).y)
    }
    assert.ok(Math.abs(Math.min(...corners))<.01)
    assert.equal(pose.grounded,false)
  }
})

test('rescue countdown uses the earlier deadline, and rival contacts cannot move a wreck',()=>{
  const elements={strong:{},small:{},b:{}}
  const node={hidden:true,dataset:{},style:{setProperty(){}},querySelector:key=>elements[key]}
  const car={rally:{offTime:1.25,roll:{age:1}}}
  updateStageNotice(node,car,true)
  assert.equal(elements.b.textContent,'1,0 s')
  assert.match(elements.small.textContent,/Rescate automático/)
  car.rally.offTime=2.6
  updateStageNotice(node,car,true)
  assert.equal(elements.b.textContent,'0,4 s')
  assert.equal(resolveCarContacts([{drive:car},{drive:{}}],{}),0)
  updateStageNotice(node,car,false)
  assert.equal(node.hidden,true)
})
