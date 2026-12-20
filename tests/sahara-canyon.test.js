import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Circuit } from '../src/circuit.js'
import { playgroundTracks } from '../src/playground.js'
import { buildVenueBackdrop } from '../src/time-attack-venue.js'
import { disposeSceneGroup } from '../src/basic-scene.js'
import { FEATHER_PRINTS, makeFeatherFlags } from '../src/feather-flags.js'
import { exposeRallyProps } from '../src/rally-anchors.js'
import { RallyInteraction } from '../src/rally-interaction.js'
import { registerBoulders, resolveBoulders, stoneFootprint } from '../src/rally-boulders.js'
import { DriftEffects } from '../src/drift-effects.js'

test('Sahara prints share a batch and shadow clock, clear the track and release their custom depth material',()=>{
  const circuit=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'))
  const root=buildVenueBackdrop(circuit)
  const flags=root.getObjectByName('feather-flags')
  const depth=flags.customDepthMaterial
  let disposed=0
  depth.addEventListener('dispose',()=>disposed++)
  try{
    const plates=flags.geometry.getAttribute('plate')
    assert.equal(plates.count,flags.count)
    assert.equal(new Set(plates.array).size,FEATHER_PRINTS.length)
    assert.ok(flags.castShadow&&flags.receiveShadow)
    for(const [mat,program] of [[flags.material,'lambert'],[depth,'depth']]){
      const shader={...T.ShaderLib[program],uniforms:{}}
      mat.onBeforeCompile(shader)
      assert.equal(shader.uniforms.breeze,root.userData.clock)
      assert.match(shader.vertexShader,/transformed=sail\(position\)/)
    }
    const props=root.userData.rallyProps
    for(const p of props.filter(p=>p.kind==='flag')){
      const road=circuit.nearest(p.x,p.z)
      assert.ok(road.distance-circuit.widthAt(road.progress)/2>.68)
    }
    const fixed=props.filter(p=>p.hull)
    assert.equal(fixed.filter(p=>p.pieces[0].mesh.name==='cobbles').length,2*root.userData.features.length)
    assert.ok(fixed.every(p=>p.hull.length>=3&&p.hull.every(v=>Math.abs(Math.hypot(v.nx,v.nz)-1)<1e-5)))
  }finally{disposeSceneGroup(root)}
  assert.equal(disposed,1)
})

test('a pole bends on a drive-by, returns to its exact mount and never damages or slows the car',()=>{
  const root=new T.Group(),scene=new T.Scene()
  const flags=makeFeatherFlags([{brand:'zumvia',x:0,y:0,z:0,heading:0}],{value:0})
  root.add(flags)
  exposeRallyProps(root)
  const fx=new RallyInteraction(scene,root,{})
  const start=flags.instanceMatrix.array.slice()
  const drive={x:0,y:0,z:0,speed:19,vx:0,vz:19,heading:0}
  let damage=0
  fx.onDamage=()=>damage++
  try{
    fx.update(.07,drive)
    assert.notDeepEqual(flags.instanceMatrix.array,start)
    assert.equal(drive.speed,19)
    assert.equal(fx.leaves,undefined)
    for(let i=0;i<92;i++)fx.update(.02,{...drive,z:25})
    assert.equal(fx.active.size,0)
    assert.equal(fx.moved.size,0)
    assert.equal(damage,0)
    assert.deepEqual(flags.instanceMatrix.array,start)
  }finally{fx.dispose();disposeSceneGroup(root)}
})

function cliff(){
  const g=new T.BufferGeometry()
  const courses=[]
  for(const [y,width] of [[-1,3],[0,3],[1.6,3],[3,5]]){
    for(const [x,z] of [[-width,-1],[width,-1],[width,1],[-width,1]])courses.push(x,y,z)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(courses,3))
  return {kind:'rock',x:0,z:0,radius:1,hull:stoneFootprint(g,new T.Matrix4(),4,0)}
}
function driver(x,z,vx,vz){
  const road={edgeDistance:3,y:0,tx:0,tz:1}
  return {vehicle:{bodyWidth:2,bodyLength:4},circuit:{route:{},nearest:()=>road},
    x,z,vx,vz,road,grounded:true,heading:0,speed:Math.hypot(vx,vz),rally:{offTime:0},
    rollVelocity:0,pitchVelocity:0,angularSpeed:0,edgeCooldown:0,edgeHitId:0,steer:0,impact:0}
}

test('the long face glances without a speed boost, its upper overhang and rounded corner leave daylight',()=>{
  const rock=cliff()
  const car=driver(3.92,0,-5,22)
  const clear=registerBoulders(car.circuit.route,[rock])
  try{
    const speed=car.speed
    resolveBoulders(car,1/120)
    assert.equal(car.x,4)
    assert.ok(car.speed<=speed&&car.vz>=21.9&&car.vx>0)
    assert.equal(car.rally.strike.x,3)
    assert.equal(car.edgeHitId,1)
    assert.ok(!car.rally.roll)
    for(const [x,z] of [[3.8,-2.8],[4.1,0]]){
      Object.assign(car,{x,z,vx:-5})
      resolveBoulders(car,1/120)
      assert.equal(car.x,x)
      assert.equal(car.z,z)
    }
    Object.assign(car,{x:3.6,z:-2.6,vx:-4,vz:4,edgeCooldown:0})
    resolveBoulders(car,1/120,true)
    assert.ok(Math.abs(Math.hypot(car.x-3,car.z+2)-1)<1e-6)
    assert.ok(car.speed<1e-6)
    assert.equal(car.edgeHitId,1)
  }finally{clear()}
})

test('the rock, door and roof each emit dust once and the rescue itself stays clean',()=>{
  const r={hit:null}
  const fx=new DriftEffects(new T.Scene(),new T.Texture())
  const drive={x:0,y:0,z:0,speed:0,slip:0,heading:0,grounded:false,rollover:r,
    rockStrike:{x:1,z:0,nx:1,nz:0,strength:1}}
  const update=()=>fx.update(1/60,drive,true,'asphalt',{id:'world-sahara'})
  update()
  const hit=fx.smokeIndex
  assert.ok(hit>0)
  update()
  assert.equal(fx.smokeIndex,hit)
  r.hit={strength:.84}
  update()
  const landed=fx.smokeIndex
  assert.ok(landed>hit)
  update()
  assert.equal(fx.smokeIndex,landed)
  r.hit={strength:.68}
  update()
  const roof=fx.smokeIndex
  assert.ok(roof>landed)
  Object.assign(drive,{grounded:true,rollover:null,rockStrike:null})
  update()
  assert.equal(fx.smokeIndex,roof)
  assert.ok(fx.positions.every(Number.isFinite))
  fx.reset()
})
