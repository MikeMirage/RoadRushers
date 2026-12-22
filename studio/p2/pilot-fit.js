// Standalone fitting study. Pose in body metres before attaching to the car.
import * as T from 'three'
import {createCharacter} from '../../src/team-character.js'

export function seatedPilot(c){
  const pilot=createCharacter({paint:'#f46519',accent:'#f6ae22',foil:'#fff7ed',trophy:false})
  const {root,joints:j,skeleton}=pilot,k=c.scale
  skeleton.pose()
  root.scale.setScalar(.594*k)
  root.position.fromArray(c.driverSeat).addScaledVector(new T.Vector3(0,.055-.754*.594,.099),k)
  for(const [side,s] of [['L',1],['R',-1]]){
    const bone=name=>j[name+'_'+side]
    bone('Thigh').rotation.x=-1.56
    bone('Shin').rotation.x=1.13
    bone('Foot').rotation.x=.43
    bone('Hand').rotation.x=-Math.PI/2
    for(const finger of ['Index','Middle','Ring','Pinky']){
      for(let n=1;n<=3;n++)bone(finger+n).rotation.z=-s*[0,1.02,1.15,.85][n]
    }
    bone('Thumb1').rotation.set(-.45,0,-s*1.54,'ZXY')
    bone('Thumb2').rotation.x=1
    const target=new T.Vector3(...c.steeringWheel)
    target.x+=s*.134*k
    pilot.reach(target,1,side)
  }
  root.updateMatrixWorld(true)
  return pilot
}
