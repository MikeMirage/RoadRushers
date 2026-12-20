import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {RallyInteraction} from '../src/rally-interaction.js'
import {CameraRig} from '../src/camera.js'
import {createDrive} from '../src/rally-drive.js'
import {VEHICLES} from '../src/game-catalog.js'
import {registerBoulders,resolveBoulders} from '../src/rally-boulders.js'
import {buildVenueBackdrop} from '../src/time-attack-venue.js'
import {Circuit} from '../src/circuit.js'
import {playgroundTracks} from '../src/playground.js'
import {disposeSceneGroup} from '../src/basic-scene.js'
import {shotAt,loopSeconds,CarFilm} from '../studio/p2/cinema.js'

function stand(){
 const scene=new T.Scene(),root=new T.Group(),circuit={}
 scene.add(root)
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3)
 root.add(mesh)
 root.userData.rallyAt=(x,z)=>({height:.1*x,d:z})
 root.userData.rallyProps=['plant','palm','rock'].map((kind,index)=>{
   mesh.setMatrixAt(index,new T.Matrix4().makeTranslation(0,0,index))
   return {kind,radius:.24,height:kind==='palm'?5:.6,x:0,z:index,y:0,pieces:[{mesh,index}]}
 })
 return {scene,mesh,fx:new RallyInteraction(scene,root,circuit)}
}
const pose={x:0,y:0,z:1,speed:18,vx:0,vz:18,heading:0}
test('plants break, palm falls from its pivot, a loose rock rolls and restart restores the exact batches',()=>{
 const {mesh,fx}=stand(),start=mesh.instanceMatrix.array.slice()
 fx.update(.033,pose)
 assert.equal(fx.moved.size,3)
 const rock=[...fx.moved.keys()].find(i=>i.prop.kind==='rock')
 assert.ok(rock.y>0)
 for(let i=0;i<150;i++)fx.update(.02,{...pose,z:20})
 const m=new T.Matrix4()
 mesh.getMatrixAt(0,m)
 assert.equal(m.determinant(),0)
 mesh.getMatrixAt(1,m)
 assert.ok(Math.abs(m.elements[5])<.48)
 assert.equal(m.elements[14],1)
 assert.ok(rock.z>4)
 assert.equal(fx.active.size,0)
 fx.reset()
 assert.deepEqual(mesh.instanceMatrix.array,start)
 assert.equal(fx.moved.size,0)
 fx.dispose()
})

test('pause, jumping and recovery cannot hit props and an off-road render pose never modifies the simulation',()=>{
 const {fx}=stand()
 for(const extra of [{grounded:false},{recovering:true},{roadSupported:false}])fx.update(.03,{...pose,...extra})
 fx.update(0,pose)
 assert.equal(fx.moved.size,0)
 const input={...pose,z:10,x:-16},out=fx.align(input)
 assert.ok(out.inWater&&out.groundY===-1.02)
 assert.equal(input.y,0)
 fx.dispose()
})

test('a solid rock deflects only off track, the vehicle can escape with automatic throttle',()=>{
 const route={},rock={kind:'rock',x:0,z:2.1,radius:1.1}
 const release=registerBoulders(route,[rock])
 const car={...pose,z:0,vz:15,speed:15,angularSpeed:0,steer:0,rollVelocity:0,pitchVelocity:0,edgeHitId:0,
  vehicle:{bodyWidth:1.6,bodyLength:3.2},grounded:true,rally:{},impact:0,edgeCooldown:0,
  road:{edgeDistance:-.1,tx:1,tz:0,y:0},circuit:{route,nearest:()=>car.road}}
 resolveBoulders(car,1/120)
 assert.equal(car.z,0)
 car.road.edgeDistance=2
 resolveBoulders(car,1/120)
 assert.ok(car.z<0&&car.vz<0&&car.vx>0&&car.rally.strike.strength>.7)
 assert.ok(car.speed<=15&&car.heading>0)
 assert.equal(car.edgeHitId,1)
 assert.equal(car.rally.strike.normalSpeed,15)
 // Same rock, much higher speed, almost tangential contact.
 Object.assign(car,{x:0,z:0,vx:33,vz:5,speed:Math.hypot(33,5),edgeCooldown:0,heading:0})
 resolveBoulders(car,1/120)
 assert.ok(car.rally.strike.strength>.75)
 assert.equal(car.rally.strike.normalSpeed,5)
 release()
 car.vz=15;car.z=0
 resolveBoulders(car,1/120)
 assert.equal(car.z,0)
})

test('trunks slow a grazing car even over a bump and give one damped camera rattle',()=>{
 for(const kind of ['palm','tree']){
  const c=new Circuit(playgroundTracks().find(t=>t.id==='world-norway'))
  const drive=createDrive(c,VEHICLES.find(v=>v.id==='coda'))
  const tree={kind,x:.88,z:1.46,y:0,radius:.21,height:2.3}
  const release=registerBoulders(c,[tree])
  const cam=new CameraRig(),quiet=new CameraRig({reducedMotionQuery:{matches:true}})
  Object.assign(drive,{x:0,z:0,y:3,heading:0,vx:0,vz:24,speed:24,grounded:false})
  drive.road.edgeDistance=-.1
  resolveBoulders(drive,1/120)
  assert.equal(drive.speed,24)
  drive.y=.24
  resolveBoulders(drive,1/120)
  const pose=drive.interpolated(1),speed=drive.speed
  assert.ok(speed<21&&speed>9&&pose.contactPulse.trunk)
  resolveBoulders(drive,1/120)
  assert.equal(drive.speed,speed)
  cam.updateContact(0,pose,false);quiet.updateContact(0,pose,false)
  assert.equal(quiet.contactOffset.length(),0)
  const kick=cam.contactOffset.clone()
  assert.ok(kick.length()>.08)
  cam.updateContact(.06,pose,false)
  assert.ok(kick.dot(cam.contactOffset)<0)
  for(let i=0;i<60;i++)cam.updateContact(1/60,pose,false)
  assert.ok(cam.contactOffset.length()<.001)
  release()
 }
})

test('the three playable rally biomes expose real scene instances and terrain heights',()=>{
 for(const name of ['sahara','reunion','norway']){
  const c=new Circuit(playgroundTracks().find(t=>t.id==='world-'+name))
  const root=buildVenueBackdrop(c)
  assert.ok(root.userData.rallyProps.length>0,name)
  assert.ok(root.userData.rallyProps.every(p=>p.pieces.length&&p.pieces.every(({mesh,index})=>index<mesh.count)))
  const a=c.at(.3)
  assert.ok(Number.isFinite(root.userData.rallyAt(a.x,a.z).height))
  disposeSceneGroup(root)
 }
})

test('film cycles seven lenses at 22.8 seconds and wraps the manual next control',()=>{
 const film=new CarFilm()
 assert.equal(shotAt(loopSeconds).shot,0)
 assert.ok(Math.abs(loopSeconds-22.8)<.001)
 for(let i=0;i<7;i++){assert.equal(film.shot,i);film.next()}
 assert.equal(film.shot,0)
})
