import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Raycaster,ShaderLib,Vector3} from 'three'
import {catalog} from '../studio/p2/cars.js'
import {customCar,validateKit,readKit,keyFor,confirmInstallation} from '../studio/p2/fitment.js'
import {visorText,visorSettings} from '../studio/p2/windscreen.js'
import {buildVehicle} from '../src/vehicles.js'
import {workshopPanel} from '../src/workshop-panel.js'

function memory(t){
  const values=new Map()
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)
  }})
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage})
  return values
}

test('the profile is a read-only fallback for each line of the windscreen',t=>{
  const values=memory(t)
  const pilot='prl.league.v2',team='prl.driver.livery.v1'
  values.set(pilot,JSON.stringify({name:'Álex',xp:6050}))
  values.set(team,JSON.stringify({name:'Bruma'}))
  const before=[...values]
  assert.deepEqual(visorText(validateKit('s15')),[])
  assert.deepEqual(visorText({visorMode:1}),['ÁLEX'])
  assert.deepEqual(visorText({visorMode:2}),['BRUMA'])
  assert.deepEqual(visorText({visorMode:3,visorPilot:'  Miquel   '}),['MIQUEL','BRUMA'])
  const next=validateKit('s15',{visorMode:3,visorTeam:'  Mar   i  Cel '})
  assert.deepEqual(confirmInstallation('s15','s15',readKit('s15'),next,'visorMode'),{saved:true,piece:undefined})
  assert.deepEqual(visorText(readKit('s15')),['ÁLEX','MAR I CEL'])
  assert.deepEqual(visorText(readKit('apex')),[])
  assert.deepEqual(before,[...values].filter(([k])=>k!==keyFor('s15')))
  assert.deepEqual(JSON.parse(values.get(keyFor('s15'))).acquired,['plateStyle=3']) // factory S15 plate
  assert.equal(readKit('s15').visorPilot,'')
  values.set(pilot,JSON.stringify({name:'Vera'}))
  assert.deepEqual(visorText(readKit('s15')),['VERA','MAR I CEL'])
  const off=confirmInstallation('s15','s15',next,{...next,visorMode:0})
  assert.equal(off.saved,true)
  assert.deepEqual(visorText(readKit('s15')),[])
})

test('user text is bounded and cannot inject markup into the workshop',t=>{
  const values=memory(t)
  for(const mode of ['1',-1,2.3,4,true,NaN,undefined])assert.equal(visorSettings({visorMode:mode}).visorMode,0)
  assert.equal(visorSettings({visorPilot:'Jose\u0301\u202e <>  Puig'}).visorPilot,'José Puig')
  assert.equal([...visorSettings({visorTeam:'車'.repeat(30)}).visorTeam].length,20)
  values.set(keyFor('apex'),JSON.stringify({visorMode:3,visorPilot:'"><img src=a>',visorTeam:'A&B'}))
  const html=workshopPanel({id:'apex',color:'#fff'},{},()=>'')
  assert.match(html,/data-kit="visorMode"/)
  assert.match(html,/value="&quot;img src=a"/)
  assert.match(html,/value="A&amp;B"/)
  assert.doesNotMatch(html,/<img src=a>/)
})

test('garage and race preserve the fitted material and exclude local names from rivals',t=>{
  memory(t)
  const previewKit={visorMode:3,visorPilot:'Vera',visorTeam:'Bruma'}
  for(const quality of ['garage','race','rival']){
    const model=buildVehicle({id:'s15',name:'Silver S15',color:'#fff'},{quality,previewKit})
    try{
      assert.equal(Boolean(model.materials.Parasol),quality!=='rival')
      const shader={...ShaderLib.physical,uniforms:{}}
      model.materials.paint.onBeforeCompile(shader)
      if(quality==='garage')assert.equal(model.serviceCar.skyRim,undefined)
      else assert.equal(model.serviceCar.skyRim,shader.uniforms.uRimWarm)
      assert.equal(model.kit.visorPilot,quality==='rival'?'':'Vera')
      if(quality!=='rival')assert.equal(model.group.getObjectByName(quality==='garage'?'Banda solar':'Parasol').material,model.materials.Parasol)
    }finally{model.dispose?.()}
  }
  assert.equal(previewKit.visorPilot,'Vera')
})

test('every windshield reads left to right from the front and is visible above the glazing',()=>{
  const direction=new Vector3(0,-.305,-1).normalize()
  const ray=new Raycaster(),point=new Vector3()
  for(const {id} of catalog){
    const car=customCar(id,validateKit(id,{visorMode:3,bodykit:2}))
    car.root.updateMatrixWorld(true)
    const mesh=car.body.getObjectByName('Banda solar')
    assert.ok(mesh,id)
    const top=o=>new Box3().setFromBufferAttribute(o.geometry.attributes.position).max.y
    assert.ok(top(car.body.getObjectByName('Parabrisas'))>=top(mesh)-.012,id+' needs glass under the shade')
    assert.equal(mesh.renderOrder,1,id)
    assert.notEqual(mesh.material,car.materials.Visera)
    const {position:p,uv}=mesh.geometry.attributes
    assert.ok(p.getX(0)<0&&p.getX(p.count-1)>0&&uv.getX(0)===0&&uv.getY(p.count-1)===1,id)
    let checks=0
    for(let i=0;i<p.count;i++){
      if(uv.getX(i)<.1||uv.getX(i)>.9||uv.getY(i)<.32||uv.getY(i)>.68)continue
      point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld).addScaledVector(direction,-.8)
      ray.set(point,direction)
      const hit=ray.intersectObject(car.body,true)[0]
      assert.ok(hit?.object===mesh||hit?.distance>=.7999,id+' / '+hit?.object.name)
      checks++
    }
    assert.ok(checks>10,id)
    car.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
})

test('badge alone works on both art cars and private designs never reach rivals',t=>{
  memory(t)
  assert.deepEqual(visorSettings({visorBadge:'<img>',visorInk:'red',visorBand:'#abcd',visorAccent:45}),visorSettings())
  for(const art of [1,2])for(const quality of ['garage','race','rival']){
    const model=buildVehicle({id:'s15',name:'Silver S15',color:'#fff'},{quality,previewKit:{art,visorBadge:'team',visorBand:'#101010'}})
    try{
      assert.equal(Boolean(model.materials.Parasol),quality!=='rival')
      const shader={...ShaderLib.physical,uniforms:{}}
      model.materials.paint.onBeforeCompile(shader)
      if(quality==='garage')assert.equal(model.serviceCar.skyRim,undefined)
      else assert.equal(model.serviceCar.skyRim,shader.uniforms.uRimWarm)
      assert.equal(model.kit.visorBadge,quality==='rival'?'':'team')
    }finally{model.dispose()}
  }
})

test('solar glass follows the active pane without retinting shared trim or allocating a factory decal',()=>{
  for(const [id,mode] of [['s15',0],['s15',3],['velo',1],['c992',0]]){
    const car=customCar(id,validateKit(id,{visorMode:mode}),{prepareCabin(){}})
    const strip=car.body.getObjectByName('Banda solar')
    const m=strip.material
    assert.notEqual(m,car.materials.Visera)
    assert.equal(m.transparent,true)
    assert.equal(m.depthWrite,false)
    assert.equal(Boolean(car.materials.Parasol),!!mode)
    if(!mode)assert.equal(m.map,null)
    const shader={...ShaderLib.basic,uniforms:{}}
    m.onBeforeCompile(shader)
    assert.ok(m.isMeshBasicMaterial)
    assert.equal(m.toneMapped,false)
    assert.match(shader.fragmentShader,/smoothstep\(0\.,\.24,vBand\)/)
    assert.match(shader.fragmentShader,/diffuseColor.a=mix\(dye,1\.,ink\)/)
    assert.ok(!shader.fragmentShader.includes('uPaneTint'))
    car.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  }
})
