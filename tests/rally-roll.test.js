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

import {updateStageNotice,SETTLE_SECONDS} from '../src/rally-stage.js'
import {resolveCarContacts} from '../src/race.js'

const truck=VEHICLES.find(v=>v.id==='raptor')

test('the contact impulse depends on closing speed, lever and suspension, without selecting an orientation',()=>{
  const car={rally:{},vehicle:truck,y:2,vy:0,angularSpeed:0,rollVelocity:0,bodyRoll:0}
  for(const [closing,side] of [[29,0],[28,.13],[7,.87],[12,.2]]){
    trip(car,closing,side,1,0,1.6)
    assert.equal(car.rally.roll,undefined)
  }
  trip(car,24,-.94,1,0,1.6)
  const spin=car.rally.roll
  assert.ok(spin.omega>0)
  assert.equal(spin.angle,0)
  assert.equal(spin.downTime,0)
  assert.equal(rollPose(spin).lift,0)
  trip(car,26,.93,1,0,1.6)
  assert.equal(car.rally.roll,spin)
  car.rally.roll=null
  trip(car,24,.94,1,0,1.6)
  assert.equal(car.rally.roll.omega,-spin.omega)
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

for(const hz of [60,120])test('Sahara at '+hz+' Hz settles on the tyres, flank or roof from measured contacts',()=>{
  const c=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'))
  const root=buildVenueBackdrop(c),fx=new RallyInteraction(new T.Scene(),root,c)
  try{
    const car=createDrive(c,truck)
    for(const [start,turn,speed,face] of [[.615,.6,8,0],[.458064516129,1.21,27,90],[.615,.6,27,180]]){
      car.reset(c,start)
      car.heading+=turn;car.speed=speed
      car.vx=speed*Math.sin(car.heading);car.vz=speed*Math.cos(car.heading)
      let spin,hit=false,progress,down=0
      for(let i=0;i<4*hz;i++){
        car.step(1/hz,0,'track','clear','normal')
        hit ||= Boolean(car.rally.strike)
        if(car.respawned||!face&&i>hz*1.3)break
        if(!car.rally.roll)continue
        spin=car.rally.roll
        progress??=scoringProgress(car)
        assert.equal(scoringProgress(car),progress)
        const pose=rollPose(spin)
        assert.ok(Number.isFinite(pose.lift))
        assert.ok(Math.abs(rollPose(spin,.5).roll-(pose.roll+rollPose(spin,0).roll)/2)<1e-8)
        down=car.rally.stillTime
      }
      assert.ok(hit)
      if(!face){assert.ok(!spin);continue}
      assert.ok(Math.abs(Math.abs(spin.angle*180/Math.PI)-face)<17)
      assert.ok(down>=SETTLE_SECONDS-1/hz-1e-8)
      assert.equal(car.recoveries,1)
      assert.equal(car.rally.penaltyTotal,0)
      assert.ok(!car.rally.roll)
    }
  }finally{fx.dispose();disposeSceneGroup(root)}
})

test('the render pivot leaves the roof or shoulder on the ground with no chassis hop',()=>{
  for(const sign of [-1,1])for(const angle of [0,.42,Math.PI/2,2.85,Math.PI]){
    const group=new T.Group()
    const rollover={angle:sign*angle,previousAngle:sign*angle,gap:0,previousGap:0,cg:.68,width:1,height:1.36}
    const pose=placeWreck(group,{rollover,heading:.9,pitch:0,roll:0})
    const corners=[]
    for(const x of [-1,1])for(const y of [0,1.36]){
      corners.push(group.localToWorld(new T.Vector3(x,y,0)).y)
    }
    assert.ok(Math.abs(Math.min(...corners))<.01)
    assert.equal(pose.grounded,false)
  }
})

test('rescue countdown shows the full accident window, and rival contacts cannot move a wreck',()=>{
  const elements={strong:{},small:{},b:{}}
  const node={hidden:true,dataset:{},style:{setProperty(){}},querySelector:key=>elements[key]}
  const car={rally:{offTime:1.25,crashTime:1,roll:{downTime:1}}}
  updateStageNotice(node,car,true)
  assert.equal(elements.b.textContent,'9,0 s')
  assert.equal(elements.strong.textContent,'Accidente')
  assert.equal(elements.small.textContent,'Mantén para volver')
  car.rally.offTime=4.2;car.rally.crashTime=3.95
  updateStageNotice(node,car,true)
  assert.equal(elements.b.textContent,'6,1 s')
  assert.equal(resolveCarContacts([{drive:car},{drive:{}}],{}),0)
  updateStageNotice(node,car,false)
  assert.equal(node.hidden,true)
})
