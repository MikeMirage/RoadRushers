import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {teamUniform,normalizeTeam,driverUniform,uniformMode,setUniformMode} from '../src/team-liveries.js'
import {skins} from '../studio/p2/liveries.js'
import {buildCar,catalog} from '../studio/p2/cars.js'
import {drivingCabin} from '../studio/p2/pilot-fit.js'
import {pitService} from '../src/team-service.js'

function contains(mesh,hex){
  const rgb=new Color(hex),a=mesh.geometry.attributes.color
  for(let i=0;i<a.count;i++){
    if(Math.abs(a.getX(i)-rgb.r)+Math.abs(a.getY(i)-rgb.g)+Math.abs(a.getZ(i)-rgb.b)<.00001)return true
  }
  return false
}

test('standard suit and helmet use the three team swatches in race and film, including the default team',()=>{
  const car=buildCar('s15',{batch:false,service:false})
  for(const team of [normalizeTeam(null),normalizeTeam({primary:'#38cc83',secondary:'#ad076d',band:'#17384e'})]){
    const uniform=teamUniform(team)
    assert.deepEqual(uniform,{paint:team.primary,accent:team.secondary,foil:team.band})
    for(const simple of [true,false]){
      const rig=drivingCabin(car.cockpit,{simple,exterior:true,uniform})
      for(const name of simple?['Nomex']:['Nomex','Shell']){
        for(const color of Object.values(uniform))assert.ok(contains(rig.pilot.root.getObjectByName(name),color),name+' '+color)
      }
      rig.pilot.dispose()
      rig.cabin.traverse(o=>o.geometry?.dispose())
    }
  }
  car.root.traverse(o=>o.geometry?.dispose())
})

test('service crew and seated driver wear the saved team colours independently of car paint',()=>{
  const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const team={primary:'#c82166',secondary:'#33ea84',band:'#18325c'}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>key==='prl.driver.livery.v1'?JSON.stringify(team):null}})
  try{
    const car=buildCar('apex',{batch:false})
    const rig=drivingCabin(car.cockpit,{simple:true,exterior:true})
    const service=pitService({paint:'#aabbee',accent:'#dd9900'},car.opt,'tool',car)
    for(const mesh of [rig.pilot.root,service.root.getObjectByName('PRL_Crew')]){
      const cloth=mesh.getObjectByName('Nomex')
      for(const color of Object.values(team))assert.ok(contains(cloth,color),color)
      assert.ok(!contains(cloth,'#aabbee'))
    }
    service.dispose()
    rig.pilot.dispose()
    car.root.traverse(o=>o.geometry?.dispose())
  }finally{
    if(saved)Object.defineProperty(globalThis,'localStorage',saved)
    else delete globalThis.localStorage
  }
})

test('reopening Cine refreshes a cached driver only when team colours have changed',async()=>{
  const {driverController,openControls}=await import('../studio/p2/pilot-study.js')
  const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const team={primary:'#ab1251',secondary:'#dddddd',band:'#111111'}
  let reads=0
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(key){reads++;return key==='prl.driver.uniform.v1'?'team':JSON.stringify(team)}}})
  try{
    const car=buildCar('velo',{batch:false,service:false})
    const controls=openControls(car)
    const driver=driverController(car,{controls,panes:[],masks:[],paint:[],originals:new Map()})
    driver.show(true)
    const shell=car.body.getObjectByName('Shell')
    assert.ok(contains(shell,team.primary))
    const initial=reads
    for(let i=0;i<60;i++){
      driver.show(true)
      driver.update({steer:.1},1/60)
    }
    assert.equal(reads,initial)
    driver.show(false)
    driver.show(true)
    assert.equal(car.body.getObjectByName('Shell'),shell)
    driver.show(false)
    team.primary='#20dc84'
    driver.show(true)
    const next=car.body.getObjectByName('Shell')
    assert.notEqual(next,shell)
    assert.ok(contains(next,team.primary))
    assert.ok(!contains(next,'#ab1251'))
    driver.show(false)
    driver.dispose()
    car.root.traverse(o=>o.geometry?.dispose())
  }finally{
    if(saved)Object.defineProperty(globalThis,'localStorage',saved)
    else delete globalThis.localStorage
  }
})

test('default suit tracks factory and vinyl colours across the catalogue',()=>{
  for(const opt of catalog){
    assert.deepEqual(driverUniform({opt},'skin'),{paint:opt.paint,accent:opt.accent,foil:opt.rim},opt.id)
    for(const skin of skins[opt.id]){
      assert.deepEqual(driverUniform({opt,skin},'skin'),{paint:skin.paint,accent:skin.accent,foil:skin.foil},skin.id)
    }
  }
})

test('one profile choice refreshes Cine and leaves the crew and saved team untouched',async()=>{
  const {driverController,openControls}=await import('../studio/p2/pilot-study.js')
  const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const values=new Map([['prl.driver.livery.v1',JSON.stringify({primary:'#dc2a85'})]])
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}})
  try{
    const car=buildCar('velo',{batch:false,service:false})
    car.skin=skins.velo[1]
    const driver=driverController(car,{controls:openControls(car),panes:[],masks:[],paint:[],originals:new Map()})
    assert.equal(uniformMode(),'skin')
    driver.show(true)
    assert.ok(contains(car.body.getObjectByName('Shell'),car.skin.paint))
    assert.equal(teamUniform().paint,'#dc2a85')
    driver.show(false)
    assert.equal(setUniformMode('team'),true)
    assert.equal(setUniformMode('bogus'),false)
    driver.show(true)
    assert.ok(contains(car.body.getObjectByName('Shell'),'#dc2a85'))
    assert.deepEqual(driverUniform({skin:skins.s15[0]}),teamUniform())
    driver.show(false)
    assert.equal(setUniformMode('skin'),true)
    car.skin=skins.velo[2]
    driver.show(true)
    assert.ok(contains(car.body.getObjectByName('Shell'),car.skin.paint))
    assert.equal(teamUniform().paint,'#dc2a85')
    assert.equal(values.size,2)
    driver.dispose()
    car.root.traverse(o=>o.geometry?.dispose())
  }finally{
    if(saved)Object.defineProperty(globalThis,'localStorage',saved)
    else delete globalThis.localStorage
  }
})

test('driver glass respects workshop tint and every opacity, including a return to factory',async()=>{
  const {driverGlazing}=await import('../studio/p2/pilot-study.js')
  const {MeshStandardMaterial}=await import('three')
  const pane=new MeshStandardMaterial()
  for(const open of [false,true]){
    for(const glassOpacity of [.2,.4,.6,.8,1]){
      driverGlazing(pane,open,{glass:'#963bca',glassOpacity})
      assert.equal(pane.color.getHexString(),'963bca')
      assert.equal(pane.opacity,glassOpacity)
      assert.equal(pane.transparent,glassOpacity<1)
      assert.equal(pane.depthWrite,glassOpacity===1)
    }
    driverGlazing(pane,open,{glassOpacity:.85,glass:'#91a0b7'})
    assert.equal(pane.opacity,open?.23:.36)
    assert.equal(pane.color.getHexString(),'6885a6')
    assert.ok(pane.transparent&&!pane.depthWrite)
  }
  pane.dispose()
})
