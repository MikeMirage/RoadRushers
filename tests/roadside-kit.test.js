import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Circuit} from '../src/circuit.js'
import {playgroundTracks} from '../src/playground.js'
import {buildVenueBackdrop} from '../src/time-attack-venue.js'
import {RallyInteraction} from '../src/rally-interaction.js'
import {roadsideFans,supporterMaterial} from '../src/rally-fans.js'
import {crowdModel} from '../src/rally-camp.js'
import {disposeSceneGroup} from '../src/basic-scene.js'

test('roadside movement is continuous at 30 and 120 Hz, avoids water and yields to contact rivals',()=>{
  for(const hz of [30,120]){
    const f=roadsideFans((x,z)=>({height:z*.06,d:1}),x=>x<0)
    const a=new T.Object3D(),m=new T.InstancedMesh(crowdModel(5),supporterMaterial(f.clock),1)
    f.add(a,Math.PI,0,m);f.reserve([])
    const player={x:7,z:-3,vx:0,vz:12}
    const other={drive:{x:0,z:-16,y:0,vx:0,vz:20}}
    for(let i=0;i<hz;i++)f.update(player,1/hz)
    assert.equal(m.instanceMatrix.version,0)
    const before=new T.Vector3()
    for(let i=0;i<hz*4;i++){
      before.copy(a.position)
      other.drive.z=-16+i*20/hz
      f.update(player,1/hz,[other])
      assert.ok(a.position.distanceTo(before)<14/hz)
      assert.ok(a.position.x>=0)
      if(Math.abs(other.drive.z)<2)assert.ok(a.position.x>2.1)
    }
    assert.ok(a.position.length()<1e-6)
    assert.ok(m.instanceColor.version>0)
    m.dispose();m.geometry.dispose();m.material.dispose()
  }
})
test('pedestrians stroll along the pavement only when a clear path exists',()=>{
  for(const blocked of [true,false]){
    const f=roadsideFans(()=>({d:1,height:0}),()=>blocked)
    const a=new T.Object3D()
    f.add(a,0,-1,null,true);f.reserve([])
    for(let i=0;i<120;i++)f.update({x:4,z:9,vx:0,vz:0},1/60)
    if(blocked)assert.equal(a.position.length(),0)
    else assert.ok(Math.abs(a.position.x)>1&&Math.abs(a.position.z)<.1)
  }
})
for(const [id,names] of [['world-sahara',['tent','barrier','kiosk']],['world-norway',['sled','barrier','kiosk']],['world-reunion',['kiosk','barrier']]]){
  test(id+' interactive scenery has clearance, settles, and resets exactly',t=>{
    const c=new Circuit(playgroundTracks().find(track=>track.id===id))
    const root=buildVenueBackdrop(c),scene=new T.Scene()
    scene.add(root)
    const fx=new RallyInteraction(scene,root,c)
    t.after(()=>{fx.dispose();disposeSceneGroup(root)})
    if(id==='world-sahara'){
      assert.ok(root.getObjectByName('dromedary').count>0)
      assert.ok(root.getObjectsByProperty('name','oasis-reeds').reduce((n,m)=>n+m.count,0)>10)
    }
    if(id==='world-norway')assert.ok(root.getObjectsByProperty('name','winter-2').length>1)
    for(const kind of names){
      const prop=root.userData.rallyProps.find(p=>p.kind===kind)
      assert.ok(prop,kind)
      const {x,y,z,radius}=prop
      assert.ok(root.userData.rallyAt(x,z).d>radius+.5)
      const mesh=prop.pieces[0].mesh
      const start=mesh.instanceMatrix.array.slice()
      const pose={x,y,z,speed:14,heading:1.2,vx:13,vz:5}
      fx.update(.025,pose)
      assert.ok([...fx.moved.keys()].some(i=>i.felled&&i.prop===prop))
      for(let i=0;i<60;i++)fx.update(.025,{...pose,speed:0})
      assert.equal(fx.active.size,0)
      assert.notDeepEqual(mesh.instanceMatrix.array,start)
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
      fx.reset()
      assert.deepEqual(mesh.instanceMatrix.array,start)
    }
  })
}
