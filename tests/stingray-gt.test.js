import {productionCount} from './roster.js';
import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {buildCar} from '../studio/p2/cars.js'
import {keyFor,validateKit,customCar} from '../studio/p2/fitment.js'
import {skins} from '../studio/p2/liveries.js'
import {catalogSlot,slotKeys} from '../src/catalog-slot.js'
import {resolveWorkshopKit,purchaseWorkshopKit} from '../src/workshop-vehicle.js'
import {workshopThumb} from '../src/workshop-thumbs.js'
import {VEHICLES,garageProfiles as profiles} from '../src/game-catalog.js'
import {vehicleOrigin,vehiclePowerClass} from '../src/vehicle-regulations.js'

const id='c7-sport'
test('C7 uses the current US P3 slot without reassigning other slots or altering their unlock conditions',()=>{
  const c7=VEHICLES.find(v=>v.id===id)
  assert.deepEqual(catalogSlot(id),{id,model:id,name:'Stingrai GT',placeholder:false,skin:0})
  assert.equal(vehicleOrigin(c7),'US')
  assert.equal(vehiclePowerClass(c7),'p3')
  assert.equal(c7.color,'#fff01a')
  assert.equal(new Set(slotKeys).size,productionCount)
  assert.equal(catalogSlot('coda').model,'raptor')
  assert.equal(catalogSlot('raptor').model,'stratos')
  assert.equal(catalogSlot('bambino').name,'Júlia QV')
  assert.equal(catalogSlot('seven').name,'Hachiro 86')
  assert.equal(catalogSlot('stingray').model,id)
  for(const v of VEHICLES){
    const original=profiles.find(x=>x.id===v.id)
    for(const key of ['id','unlock','character','factoryTier','design'])
      assert.deepEqual(v[key],original[key],v.id+' / '+key)
    assert.equal(v.grip,v.powertrain.grip)
    assert.ok(v.stats.length===3&&v.stats.every(n=>n>=3&&n<=7.6))
  }
})
test('the former Evo slot keeps its 20 paint positions, purchased parts and lettering on every surface',t=>{
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage})
  t.after(()=>{if(before)Object.defineProperty(globalThis,'localStorage',before);else delete globalThis.localStorage})
  const list=skins[id]
  assert.equal(new Set(list.map(row=>row.id)).size,20)
  assert.equal(list.filter(s=>s.collection==='racing').length,10)
  assert.equal(resolveWorkshopKit(id).skin,'')
  assert.ok(workshopThumb(id).endsWith('/c7-sport-0.webp'))
  const acquired=['wing=3','brakes=2',...skins.apex.map(row=>'skin='+row.id)]
  db.set(keyFor('apex'),'{"skin":"apex-koi"}')
  for(const [i,original] of skins.apex.entries()){
    assert.equal(list[i].collection,original.collection)
    const data=JSON.stringify({model:'apex',skin:original.id,acquired,plate:'C7GT22',label:'GP',rims:2,lettering:1,wing:3})
    storage.setItem(keyFor(id),data)
    const kit=resolveWorkshopKit(id)
    assert.equal(kit.skin,list[i].id)
    assert.equal(kit.plate,'C7GT22')
    assert.equal(kit.label,'GP')
    assert.equal(kit.rims,2)
    assert.equal(kit.wing,3)
    assert.ok(workshopThumb(id,'top').endsWith('/c7-sport-'+(i+1)+'-top.webp'))
    assert.equal(db.get(keyFor(id)),data)
    const swap=purchaseWorkshopKit(id,kit,{...kit,brakes:2,skin:list[(i+1)%20].id},'skin')
    assert.deepEqual(swap,{saved:true,piece:undefined})
    const saved=JSON.parse(db.get(keyFor(id)))
    assert.equal(saved.model,id)
    assert.ok(list.every(row=>saved.acquired.includes('skin='+row.id)))
    assert.ok(saved.acquired.includes('wing=3'))
    assert.ok(saved.acquired.includes('brakes=2'))
  }
  assert.equal(db.get(keyFor('apex')),'{"skin":"apex-koi"}')
  assert.equal(db.size,2)
  assert.equal(validateKit(id,{skin:skins.velo[0].id}).skin,'')
})
test('the stock C7 has two projector lenses, four stop cells, a third brake, four centred outlets and a detachable wing',()=>{
  const {body,lights,stops,loose}=buildCar(id,{batch:false})
  assert.equal(lights.filter(l=>l.amplitude===1).length,2)
  // Adjacent tangents must follow one fender, never turn down the bumper.
  for(const {o} of lights){
    const {position:p,uv}=o.geometry.attributes
    let stride=1
    while(stride<p.count&&uv.getY(stride)===0)stride++
    assert.ok(stride>=3&&3*stride<=p.count)
    const at=i=>new Vector3().fromBufferAttribute(p,i)
    for(let i=2*stride;i<p.count;i++){
      const t1=at(i-stride).sub(at(i-2*stride)).normalize()
      const t2=at(i).sub(at(i-stride)).normalize()
      assert.ok(t1.dot(t2)>.98,'kink along the lens')
    }
  }
  for(const [name,count] of [['Marcha atrás',2],['Intermitente GT',2],['Bisel satinado',4],['Lama de salida',6]])
    assert.equal(body.getObjectsByProperty('name',name).length,count)
  assert.equal(stops.length,3)
  assert.equal(body.getObjectsByProperty('name','Freno GT').length,4)
  assert.equal(body.getObjectsByProperty('name','Guía de posición GT').length,4)
  const outlets=body.getObjectsByProperty('name','Cola de escape')
  assert.equal(outlets.length,4)
  const xs=outlets.map(o=>o.position.x)
  assert.deepEqual(xs,[-.24,-.08,.08,.24])
  assert.equal(loose.filter(o=>o.name==='Alerón').length,1)
  assert.equal(loose.filter(o=>o.name==='Retrovisor').length,2)
  const wing=new Box3().setFromObject(loose.find(o=>o.name==='Alerón'))
  assert.ok(wing.max.z<-1.5&&wing.min.y>.85&&wing.max.y>1.1)
})
test('C7 swaps its factory wing, retains the requested plate and keeps the chassis finite across kits',()=>{
  for(const tier of [0,1,2,3]){
    const kit=validateKit(id,{wing:tier,engine:tier,bodykit:tier,exhaust:tier,rims:tier,brakes:tier,plate:'prl-007'})
    const car=customCar(id,kit)
    assert.equal(kit.plate,'PRL007')
    assert.equal(car.root.getObjectByName('Matrícula trasera').material,car.materials.Placa)
    const styles=['Alerón','Deflector deportivo','Puente GT','Doble plano']
    assert.deepEqual(car.loose.map(o=>o.name).filter(n=>styles.includes(n)),[styles[tier]])
    assert.equal(car.wheels.length,4)
    assert.equal(car.suspension.links.length,18)
    const box=new Box3().setFromObject(car.root)
    assert.ok([...box.min,...box.max].every(Number.isFinite))
    assert.ok(box.max.z<2.65&&box.min.z>-2.65)
  }
})
