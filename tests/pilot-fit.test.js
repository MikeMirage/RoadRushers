import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Raycaster,DoubleSide} from 'three'
import {buildCar} from '../studio/p2/cars.js'
import {seatedPilot} from '../studio/p2/pilot-fit.js'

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
