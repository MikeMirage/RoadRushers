import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Raycaster,DoubleSide} from 'three'
import {buildCar} from '../studio/p2/cars.js'
import {studyIds,studyLayout,openControls} from '../studio/p2/pilot-study.js'
import {seatedPilot,pedalBox,drivingCabin} from '../studio/p2/pilot-fit.js'

test('Silver study fits both grips, boot soles, knees and helmet to the actual cabin',()=>{
  const {root,body,cockpit:c}=buildCar('s15',{batch:false})
  const pilot=seatedPilot(c),v=new Vector3()
  root.updateMatrixWorld()
  const roof=body.getObjectByName('Techo')
  roof.material.side=DoubleSide
  const ray=new Raycaster()
  ray.ray.direction.set(0,1,0)
  for(const [side,s] of [['L',1],['R',-1]]){
    const grip=pilot.joints['Grip_'+side].getWorldPosition(v)
    const target=new Vector3(...c.steeringWheel)
    target.x+=s*.134*c.scale
    assert.ok(grip.distanceTo(target)<.001)
  }
  let gap=Infinity,knees=Infinity
  const soles=[Infinity,Infinity]
  pilot.root.traverse(m=>{
    if(!m.isSkinnedMesh)return
    for(let i=0;i<m.geometry.attributes.position.count;i++){
      m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld)
      if(m.name==='Shell'&&v.y>1.28){
        ray.ray.origin.set(v.x,1,v.z)
        const hit=ray.intersectObject(roof)[0]
        if(hit)gap=Math.min(gap,hit.point.y-v.y)
      }
      if(m.name==='Nomex'){
        const side=Number(v.x>c.driverSeat[0])
        soles[side]=Math.min(soles[side],v.y)
        const bone=pilot.skeleton.bones[m.geometry.attributes.skinIndex.getX(i)].name
        if(/^(Shin|Thigh)/.test(bone)){
          const [x,y,z]=c.steeringWheel
          knees=Math.min(knees,Math.hypot(Math.hypot(v.x-x,v.y-y)-.134*c.scale,v.z-z)-.016*c.scale)
        }
      }
    }
  })
  const boots=soles.map(y=>y-(c.driverSeat[1]-.1925*c.scale))
  console.log({gap,knees,boots})
  assert.ok(gap>.02&&gap<.05)
  assert.ok(knees>.01&&Number.isFinite(knees))
  assert.ok(boots.every(h=>h>=0&&h<.003))
  pilot.dispose()
  root.traverse(o=>o.geometry?.dispose())
})

test('Silver driver touches pedals and reaches the lever without moving the left grip or hips',()=>{
  const {root,body,cockpit:c}=buildCar('s15',{batch:false,service:false})
  const p=seatedPilot(c),pedals=pedalBox(p,c)
  body.add(pedals,p.root)
  body.rotation.y=.35
  body.scale.setScalar(.85)
  root.updateMatrixWorld(true)
  const at=o=>body.worldToLocal(o.getWorldPosition(new Vector3()))
  const joint=name=>at(p.joints[name])
  for(const [side,label] of [['L','Embrague'],['R','Acelerador']]){
    const sole=body.worldToLocal(p.joints['Foot_'+side].localToWorld(new Vector3(0,-.128,.13)))
    assert.ok(sole.distanceTo(at(pedals.getObjectByName(label)))<.002)
    assert.ok(sole.z>c.steeringWheel[2])
  }
  assert.ok(Math.abs(at(pedals.getObjectByName('Freno')).x-c.driverSeat[0])<.001)
  const hips=joint('Hips'),left=joint('Grip_L'),right=joint('Grip_R')
  assert.ok(hips.z-joint('Neck').z>.08)
  for(const t of [0,.25,.5,.75,1,.75,.5,.25,0]){
    p.shift(t)
    assert.ok(joint('Hips').distanceTo(hips)<.001)
    assert.ok(joint('Grip_L').distanceTo(left)<.001)
    if(t===1)assert.ok(joint('Grip_R').distanceTo(new Vector3(...c.shifter))<.001)
    if(t===0)assert.ok(joint('Grip_R').distanceTo(right)<.001)
  }
  p.dispose()
  root.traverse(o=>o.geometry?.dispose())
})

for(const id of ['s15','b95','stelva','cuneo','titan'])test(id+' fits the helmet, turns, shifts and transfers the right foot in a real drive',async()=>{
  const {createDrive}=await import('../src/rally-drive.js')
  const {Circuit}=await import('../src/circuit.js')
  const {playgroundTracks}=await import('../src/playground.js')
  const {VEHICLES}=await import('../src/game-catalog.js')
  const {animateVehicle}=await import('../src/vehicle-pose.js')
  const drive=createDrive(new Circuit(playgroundTracks().find(t=>t.id==='world-sahara')),VEHICLES.find(v=>v.model===id))
  const {root,body,cockpit}=buildCar(id,{batch:false,service:false})
  const c=studyLayout(id,cockpit)
  const rig=drivingCabin(c),{pilot,pedals,wheel,lever}=rig
  body.add(rig.cabin)
  root.updateMatrixWorld(true)
  body.scale.setScalar(.864)
  const model={group:root,bodyRig:body,driverRig:rig}
  const dt=1/120,point=(o,x=0,y=0,z=0)=>o.localToWorld(new Vector3(x,y,z))
  const saw=new Set()
  for(let i=0;i<850;i++){
    drive.step(dt,i>405&&i<465?.8:0,'track','clear','normal',i>=465,1)
    if(i%2)continue
    const pose=drive.interpolated(1),box=pose.transmission
    animateVehicle(model,pose,dt*2,true)
    const grip=side=>point(pilot.joints['Grip_'+side])
    assert.ok(grip('L').distanceTo(point(wheel,.134*c.scale))<.001)
    if(Math.abs(wheel.rotation.z)>.25)saw.add('turn')
    if(Math.abs(lever.rotation.x)>.15){
      assert.ok(grip('R').distanceTo(point(lever,0,.122*c.scale))<.001)
      saw.add(box.up?'up':'down')
    }else if(box.shiftAge>.32)assert.ok(grip('R').distanceTo(point(wheel,-.134*c.scale))<.001)
    for(const [side,label] of [['L','Embrague'],['R','Acelerador'],['R','Freno']]){
      const pad=pedals.getObjectByName(label)
      if(pad.rotation.x<.66)continue
      const sole=point(pilot.joints['Foot_'+side],0,-.128,.13)
      assert.ok(sole.distanceTo(point(pad))<.004,label+' '+i)
      saw.add(label)
    }
  }
  assert.deepEqual([...saw].sort(),['Acelerador','Embrague','Freno','down','turn','up'])
  pilot.dispose()
  root.traverse(o=>o.geometry?.dispose())
})

test('every production cabin clears the helmet and keeps the driver on the controls',()=>{
  const failures=[]
  const point=(o,x=0,y=0,z=0)=>o.localToWorld(new Vector3(x,y,z))
  for(const id of studyIds){
    const car=buildCar(id,{batch:false,service:false})
    const {root,body,cockpit}=car
    const controls=cockpit.bespoke?openControls(car):null
    const c=controls?.layout??studyLayout(id,cockpit)
    const {pilot,wheel,lever,cabin,update}=drivingCabin(c,{controls,exterior:true})
    body.add(cabin)
    root.updateMatrixWorld(true)
    if(!controls){
      const panels=body.children.filter(o=>['Techo','Marco frontal','Montantes'].includes(o.name))
      for(const panel of panels)panel.material.side=DoubleSide
      const ray=new Raycaster(),v=new Vector3()
      ray.ray.direction.set(0,1,0)
      let gap=Infinity
      const shell=pilot.root.getObjectByName('Shell')
      for(let i=0;i<shell.geometry.attributes.position.count;i++){
        shell.getVertexPosition(i,v).applyMatrix4(shell.matrixWorld)
        if(v.y<c.head[1])continue
        ray.ray.origin.set(v.x,0,v.z)
        const hit=ray.intersectObjects(panels,false)[0]
        if(!hit){gap=-Infinity;break}
        gap=Math.min(gap,hit.point.y-v.y)
      }
      if(gap<.035||gap>(id==='titan'?.38:.095))failures.push([id,'headroom',gap])
      if(c.driverSeat[1]-.23*c.scale<car.opt.base)failures.push([id,'seat below floor'])
    }
    for(const steeringAngle of [-.4,0,.4]){
      update({steeringAngle},.1)
      for(const [side,s] of [['L',1],['R',-1]]){
        const error=point(pilot.joints['Grip_'+side]).distanceTo(point(wheel,s*(c.grip??.134*c.scale)))
        if(error>.001)failures.push([id,side,error])
      }
    }
    if(!c.paddles)for(const up of [false,true]){
      update({transmission:{up,shiftAge:.13,shiftId:1,cut:.2}},.1)
      const error=point(pilot.joints.Grip_R).distanceTo(point(lever,0,c.stick??.122*c.scale))
      if(error>.001)failures.push([id,'lever',error])
    }
    pilot.dispose()
    root.traverse(o=>o.geometry?.dispose())
  }
  assert.deepEqual(failures,[])
})
