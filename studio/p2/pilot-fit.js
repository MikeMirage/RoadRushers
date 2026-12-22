import {teamUniform} from '../../src/team-liveries.js';
// Standalone fitting study. Body-local metres, +Z towards the pedals.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {cockpitGeometry} from '../../src/garage-cutaway.js'
import {createCharacter} from '../../src/team-character.js'

const lean=.31,thigh=1.47,shin=.759,sole=.98,scale=.594
const v=(...args)=>new T.Vector3(...args)
export function seatedPilot(c,simple=false,uniform=teamUniform()){
  const pilot=createCharacter({...uniform,simple,trophy:false})
  const {root,joints:j,skeleton}=pilot,k=c.scale
  skeleton.pose()
  root.scale.setScalar(scale*k)
  root.position.fromArray(c.driverSeat).addScaledVector(v(0,.055-.754*scale,.151),k)
  j.Hips.rotation.x=-lean
  j.Neck.rotation.x=lean+.045
  const hands=[],axis=v(0,0,1),tiltAxis=v(1,0,0)
  for(const [side,s] of [['L',1],['R',-1]]){
    const bone=name=>j[name+'_'+side]
    // Open the knees slightly so the brake fits between the boots.
    bone('Thigh').quaternion.setFromEuler(new T.Euler(-thigh,s*.205,0,'YXZ'))
      .premultiply(j.Hips.quaternion.clone().invert())
    bone('Shin').rotation.x=thigh-shin
    bone('Foot').quaternion.setFromEuler(new T.Euler(shin,-s*.205,0,'XYZ'))
      .multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),-sole))
    for(const finger of ['Index','Middle','Ring','Pinky']){
      for(let n=1;n<=3;n++)bone(finger+n).rotation.z=-s*[0,1.02,1.15,.85][n]
    }
    bone('Thumb1').rotation.set(-.45,0,-s*1.54,'ZXY')
    bone('Thumb2').rotation.x=1
    const wheel=v(...c.steeringWheel),point=v(),offset=v(),turn=new T.Quaternion(),local=new T.Quaternion(),orientation=new T.Euler()
    const wrist=bone('Hand'),upper=bone('UpperArm'),elbow=bone('Forearm')
    function grip(t,angle=0,lever=c.shifter){
      upper.quaternion.identity()
      elbow.quaternion.identity()
      turn.setFromAxisAngle(axis,angle*(1-t))
      upper.parent.getWorldQuaternion(wrist.quaternion).invert()
      if(root.parent)wrist.quaternion.multiply(root.parent.getWorldQuaternion(local))
      wrist.quaternion.multiply(turn).multiply(local.setFromEuler(orientation.set(-Math.PI/2+.22*t,-.42*t,0,'YXZ')))
      const target=point.set(s*(c.grip??.134*k),0,0).applyQuaternion(turn)
      if(c.tilt)target.applyAxisAngle(tiltAxis,c.tilt)
      target.add(wheel).lerp(offset.fromArray(lever),t)
      target.z-=.09*k*Math.sin(Math.PI*t)
      target.y+=.045*k*Math.sin(Math.PI*t)
      pilot.reach(root.parent?root.parent.localToWorld(target):target,1,side)
    }
    hands.push(grip)
    grip(0)
    if(side===(c.rightHand?'L':'R'))pilot.shift=grip
  }
  pilot.driveHands=(angle,t,lever)=>{
    hands[0](c.rightHand?t:0,angle,lever)
    hands[1](c.rightHand?0:t,angle,lever)
  }
  root.updateMatrixWorld(true)
  return pilot
}

// Separate insert for the study, shaped against the reclined lower back.
export function seatInsert(c){
  const mesh=new T.Mesh(new RoundedBoxGeometry(.265,.325,.123,3,.047),
    new T.MeshStandardMaterial({color:0x38435a,roughness:.88}))
  mesh.scale.setScalar(c.scale)
  mesh.rotation.x=-lean
  mesh.position.fromArray(c.driverSeat).addScaledVector(v(0,.162,-.028),c.scale)
  return mesh
}

// Place each face on the ball of the foot, not the ankle joint.
export function pedalBox(pilot,c){
  const box=new T.Group(),k=c.scale
  box.name='Pedalera'
  const metal=new T.MeshStandardMaterial({color:0xb8c3d6,metalness:.63,roughness:.36})
  const rubber=new T.MeshStandardMaterial({color:0x191d29,roughness:.84})
  const contact=side=>pilot.joints['Foot_'+side].localToWorld(v(0,-.128,.13))
  const left=contact('L'),right=contact('R')
  box.position.lerpVectors(left,right,.5)
  box.scale.setScalar(k)
  function block(parent,mat,x,y,z,w,h,d){
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,.005),mat)
    mesh.position.set(x,y,z)
    parent.add(mesh)
  }
  const rail=c.dashboard[1]-.09*k
  block(box,rubber,0,(rail-box.position.y)/k,.113,.39,.032,.038)
  const actuators=[]
  for(const [name,point,width,height] of [
    ['Embrague',left,.088,.104],['Freno',box.position,.091,.105],['Acelerador',right,.068,.142]
  ]){
    const plate=new T.Group()
    plate.name=name
    plate.position.subVectors(point,box.position).divideScalar(k)
    plate.rotation.x=Math.PI/2-sole
    box.add(plate)
    block(plate,rubber,0,0,.014,width,height,.018)
    block(plate,metal,0,0,.005,width-.006,height-.006,.007)
    for(let i=-2;i<=2;i++)block(plate,rubber,0,i*height*.16,.001,width-.021,.008,.003)
    block(plate,metal,0,0,.025,.039,.037,.014)
    const a=plate.position.clone().add(v(0,0,.032).applyQuaternion(plate.quaternion))
    const b=v(a.x,(rail-box.position.y)/k,.113)
    const rod=new T.Mesh(new T.CylinderGeometry(.012,.012,a.distanceTo(b),10),metal)
    rod.position.lerpVectors(a,b,.5)
    rod.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize())
    box.add(rod)
    const rest=plate.position.clone(),top=v(rest.x,(rail-box.position.y)/k,.113)
    const base=v(0,-.128,.13).multiplyScalar(scale)
    const ankle=rest.clone().sub(base.clone().applyAxisAngle(v(1,0,0),-sole))
    const up=v(0,1,0),axis=v(1,0,0),end=v(),dir=v()
    actuators.push(pressure=>{
      const pitch=-sole+pressure*.21
      plate.rotation.x=Math.PI/2+pitch
      plate.position.copy(base).applyAxisAngle(axis,pitch).add(ankle)
      end.set(0,0,.032).applyQuaternion(plate.quaternion).add(plate.position)
      rod.position.lerpVectors(end,top,.5)
      rod.scale.y=end.distanceTo(top)/rod.geometry.parameters.height
      rod.quaternion.setFromUnitVectors(up,dir.subVectors(top,end).normalize())
    })
  }
  const move=footMotion(pilot)
  box.press=(clutch,brake,gas,transfer)=>{
    actuators[0](clutch);actuators[1](brake);actuators[2](gas)
    move(clutch,brake,gas,transfer)
  }
  return box
}

function footMotion(pilot){
  const lift=new T.Quaternion().setFromAxisAngle(v(1,0,0),lean)
  const q=new T.Quaternion(),angles=new T.Euler(),x=v(1,0,0)
  function foot(side,yaw,pressure){
    const j=pilot.joints
    j['Thigh_'+side].quaternion.copy(lift).multiply(q.setFromEuler(angles.set(-thigh,yaw,0,'YXZ')))
    j['Foot_'+side].quaternion.setFromEuler(angles.set(shin,-yaw,0,'XYZ'))
      .multiply(q.setFromAxisAngle(x,-sole+.21*pressure))
  }
  return (clutch,brake,gas,transfer)=>{
    foot('L',.205,clutch)
    foot('R',-.205+.422*transfer,gas+brake)
  }
}

// A single visual consumer for the race pose and the fitting viewer.
// Angles refer to the unscaled body. The simulation owns shift timing.
export function drivingCabin(layout,{simple=false,controls,exterior=false,uniform}={}){
  const k=layout.scale,c={...layout,steeringWheel:[...layout.steeringWheel]}
  if(!c.bespoke)c.steeringWheel[2]-=.045*k
  const pilot=seatedPilot(c,simple,uniform),cabin=new T.Group()
  const pedals=exterior||controls?{press:footMotion(pilot)}:pedalBox(pilot,c)
  // The footwell is opaque in exterior cameras. Its actuators still drive the feet.
  if(!exterior&&!controls)cabin.add(pedals)
  cabin.add(pilot.root)
  let wheel,lever
  if(controls){
    wheel=controls.wheel
    lever=controls.lever
  }else{
    const moving={simple},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56})
    const fixed=new T.Mesh(cockpitGeometry(c,moving),mat)
    wheel=new T.Mesh(moving.wheel,mat)
    lever=new T.Mesh(moving.lever,mat)
    wheel.position.fromArray(c.steeringWheel)
    lever.position.fromArray(c.shifter);lever.position.y-=.122*k
    if(!simple)cabin.add(seatInsert(c))
    cabin.add(fixed,wheel,lever)
  }
  const limit=x=>T.MathUtils.clamp(x,0,1)
  const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  const knob=v(),target=[]
  let transfer=0
  function update(pose,dt,manual){
    const box=pose.transmission
    const age=box?.shiftId&&!box.electric&&!c.paddles?box.shiftAge/(box.cut||.198):2
    const hand=c.paddles?0:manual??ramp(age,0,.38)*(1-ramp(age,.87,1.55))
    const throwAngle=(box?.up?-1:1)*.29*ramp(age,.35,.64)*(1-ramp(age,.68,.94))
    lever.rotation.x=throwAngle
    knob.set(0,c.stick??.122*k,0).applyQuaternion(lever.quaternion).add(lever.position).toArray(target)
    const steer=pose.steeringAngle??-(pose.steer||0)*.35
    wheel.rotation.z=T.MathUtils.clamp(-steer*1.95,-.74,.74)
    pilot.driveHands(wheel.rotation.z,hand,target)
    const brake=limit(pose.brake??(pose.braking?1:0))
    const step=Math.max(0,dt)*12
    transfer+=T.MathUtils.clamp((brake>0?1:0)-transfer,-step,step)
    const gas=limit(pose.throttle??box?.pedal??0)*(1-limit(box?.clutch||0))
    pedals.press(limit(box?.clutch||0),brake*ramp(transfer,.72,1),gas*(1-ramp(transfer,0,.28)),transfer)
    return hand
  }
  return {cabin,wheel,lever,pilot,pedals,update}
}
