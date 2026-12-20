import {productionCount} from './roster.js';
import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {buildCar,setStopPower} from '../studio/p2/cars.js'
import {silvia,silviaTrial} from '../studio/p2/silvia.js'
import {customCar,validateKit,keyFor} from '../studio/p2/fitment.js'
import {skins} from '../studio/p2/liveries.js'
import {defaultState} from '../studio/p2/panel.js'
import {slotKeys,catalogSlot} from '../src/catalog-slot.js'
import {VEHICLES} from '../src/game-catalog.js'
import {buildVehicle} from '../src/vehicles.js'
import {inspectVehicle} from '../scripts/vehicle-qa.mjs'
import {disposeVehicle} from '../src/vehicle-modeler.js'
import {resolveWorkshopKit,purchaseWorkshopKit} from '../src/workshop-vehicle.js'
import {workshopThumb} from '../src/workshop-thumbs.js'

const id=silvia.id
test('S15 retains the Fairwind profile and the trial leaves its handling source intact',()=>{
  assert.equal(slotKeys.length,productionCount)
  assert.equal(catalogSlot('fairwind').model,id)
  assert.equal(VEHICLES.some(v=>v.id===id),false)
  assert.equal(catalogSlot('c7-sport').model,'c7-sport')
  const source=VEHICLES.find(v=>v.id==='c7-sport')
  const preview=silviaTrial(source)
  assert.notEqual(preview.handling,source.handling)
  assert.deepEqual(preview.handling,source.handling)
  const model=buildVehicle(preview)
  try{
    assert.equal(model.group.userData.chassis,id)
    const qa=inspectVehicle(model)
    assert.deepEqual(qa.errors,[])
    assert.ok(qa.triangles<45000&&qa.primitives<38)
    assert.ok(Math.abs(qa.dimensions[2]/qa.dimensions[0]-1.974)<.02)
    assert.equal(qa.degenerateTriangles+qa.collapsedPaintUVs,0)
  }finally{disposeVehicle(model)}
})
test('pearl S15 has bronze six-spoke wheels, unbroken smoked strip and a wing below the roof',()=>{
  const car=buildCar(id,{batch:false})
  const {wheels,body,loose,lights,stops,materials:m}=car
  const s=defaultState(car)
  assert.ok(s.cel&&s.anime&&s.flakes>0&&s.coat>0)
  assert.equal(s.paint,'#f0f8ff')
  assert.equal(s.rim,'#c28a4b')
  assert.equal(lights.length,2)
  for(const w of wheels)assert.equal(w.spin.getObjectsByProperty('name','Radio fundido').length,6)
  const wing=new Box3().setFromObject(loose.find(o=>o.name==='Alerón'))
  assert.ok(wing.min.z<-1.9&&wing.max.y<1.15)
  for(const [name,n] of [['Freno Spec-R',4],['Reversa',2],['Posición Spec-R',8],['Intermitente trasero',2],['Cola de escape',1]])
    assert.equal(body.getObjectsByProperty('name',name).length,n)
  const band=body.getObjectsByProperty('name','Máscara ahumada')
  assert.equal(band.length,4)
  const edges=band.map(mesh=>{
    const {position:p,uv}=mesh.geometry.attributes
    let end=0
    while(end+1<p.count&&uv.getY(end+1)===0)end++
    for(let i=0;i<=end;i++)assert.ok(Math.abs(p.getY(i)-.675)<.006)
    return [0,end].map(i=>[p.getX(i),p.getY(i),p.getZ(i)])
  })
  assert.deepEqual(edges[0][1],edges[1][0])
  assert.deepEqual(edges[2][1],edges[3][0])
  assert.equal(Math.abs(edges[0][0][0])+Math.abs(edges[2][0][0]),0)
  assert.ok(edges[1][1][2]>-1.77&&edges[3][1][2]>-1.77)
  assert.equal(stops.length,3)
  const glow=m['Posición'].emissiveIntensity
  setStopPower(m.Pilotos,2.8)
  assert.equal(m.FrenoAlto.emissiveIntensity,2.8)
  assert.equal(m['Posición'].emissiveIntensity,glow)
})
test('The Golden Buddha and all other finishes round trip under the private S15 key',t=>{
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const db=new Map([[keyFor('c7-sport'),'{"plate":"C7GT07"}']])
  const value={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value})
  t.after(()=>{if(before)Object.defineProperty(globalThis,'localStorage',before);else delete globalThis.localStorage})
  const list=skins[id]
  assert.equal(list.length,20)
  assert.equal(list.filter(v=>v.collection==='racing').length,10)
  assert.equal(list.find(v=>v.id==='s15-golden-buddha').name,'The Golden Buddha')
  assert.equal(resolveWorkshopKit(id).plate,'S15JPN')
  assert.equal(resolveWorkshopKit(id).plateStyle,3)
  for(const [i,finish] of list.entries()){
    const kit=resolveWorkshopKit(id)
    const next={...kit,skin:finish.id,plate:'prl-015',label:'PRL',lettering:1}
    assert.equal(purchaseWorkshopKit(id,kit,next,'skin').piece,'skin')
    const read=resolveWorkshopKit(id)
    assert.equal(read.skin,finish.id)
    assert.equal(read.plate,'PRL015')
    assert.equal(read.label,'PRL')
    for(const key of ['top','mask','meta'])assert.ok(workshopThumb(id,key).endsWith('/s15-'+(i+1)+'-'+key+'.webp'))
    assert.equal(purchaseWorkshopKit(id,read,read,'skin').piece,undefined)
  }
  assert.equal(db.size,2)
  assert.equal(db.get(keyFor('c7-sport')),'{"plate":"C7GT07"}')
  assert.equal(validateKit('c7-sport',{skin:'s15-golden-buddha'}).skin,'')
})
test('Spec-R accepts each kit without stacking two wings or detaching the plate',()=>{
  const styles=['Alerón','Deflector deportivo','Puente GT','Doble plano']
  for(const [i,name] of styles.entries()){
    const car=customCar(id,validateKit(id,{wing:i,rims:i,brakes:i,exhaust:i,engine:i,bodykit:i,turbo:i,skin:'s15-golden-buddha'}))
    assert.deepEqual(car.loose.map(o=>o.name).filter(n=>styles.includes(n)),[name])
    assert.equal(car.wheels.length,4)
    assert.equal(car.suspension.links.length,18)
    assert.equal(car.plateMount.face.material,car.materials.Placa)
    const box=new Box3().setFromObject(car.root)
    assert.ok([...box.min,...box.max].every(Number.isFinite))
  }
})
