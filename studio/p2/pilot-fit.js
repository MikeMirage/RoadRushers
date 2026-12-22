// Standalone fitting study. Body-local metres, +Z towards the pedals.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {createCharacter} from '../../src/team-character.js'

const lean=.31,thigh=1.47,shin=.759,sole=.98,scale=.594
const v=(...args)=>new T.Vector3(...args)
export function seatedPilot(c){
  const pilot=createCharacter({paint:'#f46519',accent:'#f6ae22',foil:'#fff7ed',trophy:false})
  const {root,joints:j,skeleton}=pilot,k=c.scale
  skeleton.pose()
  root.scale.setScalar(scale*k)
  root.position.fromArray(c.driverSeat).addScaledVector(v(0,.055-.754*scale,.151),k)
  j.Hips.rotation.x=-lean
  j.Neck.rotation.x=lean+.045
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
    const wheel=v(...c.steeringWheel)
    wheel.x+=s*.134*k
    const wrist=bone('Hand'),upper=bone('UpperArm'),elbow=bone('Forearm')
    function grip(t){
      upper.quaternion.identity()
      elbow.quaternion.identity()
      wrist.quaternion.copy(upper.parent.getWorldQuaternion(new T.Quaternion())).invert()
        .multiply(root.parent?.getWorldQuaternion(new T.Quaternion())??new T.Quaternion())
        .multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2+.22*t,-.42*t,0,'YXZ')))
      const target=wheel.clone().lerp(v(...c.shifter),t)
      target.z-=.09*k*Math.sin(Math.PI*t)
      target.y+=.045*k*Math.sin(Math.PI*t)
      pilot.reach(root.parent?root.parent.localToWorld(target):target,1,side)
      root.updateMatrixWorld(true)
    }
    grip(0)
    if(side==='R')pilot.shift=grip
  }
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
  }
  return box
}
