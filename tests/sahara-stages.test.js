import * as THREE from 'three'
import {saharaStages} from '../src/sahara-stages.js'
import {makeRaceTrack,resolveCarContacts} from '../src/race.js'
import {timberCrossing} from '../src/sahara-bridge.js'
import {buildVenueBackdrop} from '../src/time-attack-venue.js'
import {RallyInteraction} from '../src/rally-interaction.js'
import {VEHICLES} from '../src/config.js'
import {createDrive} from '../src/rally-drive.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Circuit} from '../src/circuit.js'
import {CameraRig} from '../src/camera.js'
import {stageType} from '../src/rally-stage.js'
import {playgroundTracks} from '../src/playground.js'
import {DriftEffects} from '../src/drift-effects.js'
import {TestPilot} from '../src/test-pilot.js'
import {disposeSceneGroup} from '../src/basic-scene.js'
import {SEA} from '../src/rally-water.js'

const vehicle=VEHICLES.find(c=>c.id==='raptor'),dt=1/120

const base=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'))

for(const stage of saharaStages().filter(s=>!s.pointToPoint)){
  const short=stage.saharaRoute==='palmeral'
  test(stage.name+' keeps the correct distance and usable timber deck at every grid width',()=>{
    for(const width of [12,14,16]){
      const {circuit,error}=makeRaceTrack(stage,width)
      assert.ok(!error,error)
      assert.ok(circuit.closed)
      assert.equal(stageType(circuit.config),'sand')
      assert.ok(Math.abs(circuit.length-base.length*(short?1.5:2.5))<.01)
      const {span,edge,height,p,onDeck}=timberCrossing(circuit)
      assert.ok(Math.abs(span.to-span.from-(short?42:62))<.01)
      assert.ok(height>5)
      assert.ok(edge>width*.5)
      const atOffset=d=>onDeck(p.x+p.normal.x*d,p.z+p.normal.z*d)
      assert.ok(atOffset(width*.5)&&!atOffset(edge+.1))
    }
  })

  test(stage.name+' can be driven over the jumps and bumps without a forced recovery',()=>{
    const {circuit}=makeRaceTrack(stage)
    const pilot=new TestPilot(circuit),car=createDrive(circuit,vehicle)
    car.reset(circuit,0)
    let high=false,lap=false,airTime=0,jumps=0,crossed=false
    for(let i=0;i<110/dt;i++){
      const input=pilot.input(dt,car,{weather:'clear'})
      car.step(dt,input.steer,'track','clear','normal',input.brake)
      if(car.road.wood)crossed=true
      if(!car.grounded)airTime+=dt
      else{
        if(airTime>.3)jumps++
        airTime=0
      }
      if(car.road.progress>.96)high=true
      if(high&&car.road.progress<.1){lap=true;break}
    }
    assert.ok(lap&&crossed)
    assert.equal(car.recoveries,0)
    assert.equal(car.rally.penaltyTotal,0)
    assert.equal(jumps,short?1:2)
  })

  test(stage.name+' ground, tyre tint, water entry and rescue share the deck geometry',()=>{
    const {circuit}=makeRaceTrack(stage)
    const root=buildVenueBackdrop(circuit),at=root.userData.rallyAt
    const interaction=new RallyInteraction(new THREE.Scene(),root,circuit)
    try{
      const pt=circuit.at(.02),bed=new THREE.Color(),bank=new THREE.Color()
      at(pt.x,pt.z,bed)
      at(pt.x+9*pt.normal.x,pt.z+9*pt.normal.z,bank)
      assert.notEqual(bed.getHex(),bank.getHex())
      const {p,edge,span,height}=timberCrossing(circuit)
      const deck=at(p.x,p.z)
      assert.ok(deck.wood)
      assert.equal(deck.height,height)
      assert.ok(at(p.x+p.normal.x*(edge+1),p.z+p.normal.z*(edge+1)).height<SEA)
      const car=createDrive(circuit,vehicle)
      car.reset(circuit,(span.from+span.to)*.5/circuit.length)
      assert.equal(car.road.wood,true)
      assert.ok(Math.abs(car.y-height)<.01)
      car.heading+=Math.PI/2
      car.speed=18
      car.vx=18*Math.sin(car.heading)
      car.vz=18*Math.cos(car.heading)
      let fell=false,splashTick
      for(let i=0;i<6/dt&&!car.respawned;i++){
        car.step(dt,0,'track','clear','normal',false,0)
        if(car.rally.sink?.falling){
          assert.ok(car.y>SEA&&splashTick==null)
          assert.equal(car.rally.sink.age,0)
          fell=true
        }else if(car.rally.sink){
          assert.ok(fell)
          splashTick??=i
          assert.ok(Math.abs(car.rally.sink.age-(i-splashTick)*dt)<1e-8)
        }
        if(car.respawned)assert.equal((i-splashTick)*dt,3)
      }
      assert.ok(splashTick>0)
      assert.ok(car.respawned)
      assert.equal(car.rally.penaltyLeft,0)
      assert.equal(car.recoveries,1)
      assert.equal(car.rally.penaltyTotal,3)
      assert.ok(car.road.wood&&!car.rally.sink)
    }finally{interaction.dispose();disposeSceneGroup(root)}
  })
}

test('sand inherits each rear tyre tint at birth and old plumes persist over wood',()=>{
  const scene=new THREE.Scene(),fx=new DriftEffects(scene,new THREE.Texture())
  const car={x:0,y:0,z:0,heading:0,speed:20,slip:0,grounded:true}
  let fresh=false
  const at=(x,z,tint)=>{
    if(fresh)tint?.setRGB(.4,.4,.4)
    else tint?.setRGB(x<0?1:.1,.3,x<0?.1:1)
    return {height:0}
  }
  const tick=()=>fx.update(.05,car,true,'track',base.config,null,null,at)
  tick();tick()
  assert.equal(fx.smokeIndex,6)
  const initial=fx.colors.slice(0,18)
  assert.ok(initial[0]>5*initial[2]&&initial[11]>5*initial[9])
  fresh=true
  tick()
  assert.deepEqual(fx.colors.slice(0,18),initial)
  assert.equal(fx.colors[18],fx.colors[20])
  const before=fx.smokeIndex,life=fx.particles[0].life
  at.onDeck=()=>true
  tick()
  assert.equal(fx.smokeIndex,before)
  assert.ok(fx.particles[0].life>0&&fx.particles[0].life<life)
  disposeSceneGroup(scene)
})

test('car contacts displace the camera on the collision frame and separate by closing speed',()=>{
  function magnitude(speed){
    const a=createDrive(base,vehicle),b=createDrive(base,vehicle)
    a.reset(base,.01);b.reset(base,.01+2.8/base.length)
    a.vx=Math.sin(a.heading)*speed;a.vz=Math.cos(a.heading)*speed;a.speed=speed
    const rig=new CameraRig({reducedMotionQuery:{matches:false}})
    rig.updateContact(0,a.interpolated(0),true)
    assert.ok(resolveCarContacts([{drive:a},{drive:b}],base)>0)
    rig.updateContact(0,a.interpolated(0),false)
    const peak=rig.contactOffset.length()
    for(let i=0;i<60;i++)rig.updateContact(1/60,a.interpolated(1),false)
    assert.ok(rig.contactOffset.length()<.0001)
    return peak
  }
  const light=magnitude(2)
  assert.equal(magnitude(.25),0)
  assert.ok(light>0&&magnitude(16)>light*2.5)
})

test('the same rock at the same speed gives a milder first frame on a shallow approach',()=>{
  const root=buildVenueBackdrop(base)
  const world=new RallyInteraction(new THREE.Scene(),root,base)
  try{
    function approach(turn){
      const car=createDrive(base,vehicle)
      const rig=new CameraRig({reducedMotionQuery:{matches:false}})
      car.reset(base,.533)
      car.previousPose.heading=car.heading+=turn
      car.speed=23
      car.vx=car.speed*Math.sin(car.heading)
      car.vz=car.speed*Math.cos(car.heading)
      rig.updateContact(0,car.interpolated(0),true)
      for(let i=0;i<2/dt;i++){
        car.step(dt,0,'track','clear','normal')
        rig.updateContact(dt,car.interpolated(0),false)
        if(car.contactPulse||car.edgeHitId){
          assert.ok(!car.rally.roll)
          return rig.contactOffset.length()
        }
        assert.equal(rig.contactOffset.length(),0)
      }
      assert.fail('Expected a rock impact within two seconds')
    }
    const light=approach(-.27),strong=approach(-.32)
    assert.ok(light>0&&strong>light*2.5&&strong<=.10001)
  }finally{world.dispose();disposeSceneGroup(root)}
})
