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
import {animateVehicle} from '../src/vehicle-pose.js'
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js'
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

test('Silver bodywork preserves wheelbase, rally lights, removable aero and skin selection',()=>{
  const base=customCar(id,validateKit(id))
  for(const bodykit of [1,2,3]){
    const kit=validateKit(id,{bodykit,aeroPrint:2,skin:'s15-golden-buddha',exhaust:3,brakes:2,wing:2,rims:3})
    const car=customCar(id,kit)
    assert.equal(car.skin.id,bodykit===3?'s15-aero-2':'s15-golden-buddha')
    assert.equal(car.lights.length,bodykit===2?6:2)
    for(const [i,w] of car.wheels.entries()){
      const p=w.pivot.position,stock=base.wheels[i].pivot.position
      assert.equal(p.z,stock.z)
      assert.ok(Math.abs(p.x)>Math.abs(stock.x))
      assert.equal(p.y,w.radius)
      assert.ok(w.front?w.radius===silvia.radius:w.radius>silvia.radius)
    }
    assert.ok(car.loose.some(o=>o.userData.breakable&&o.name===['','Faldón deportivo','Protector de tramo','Divisor de competición'][bodykit]))
    assert.equal(car.plateMount.face.material,car.materials.Placa)
    assert.equal(kit.skin,'s15-golden-buddha')
  }
  assert.equal(validateKit(id,{bodykit:3,aeroPrint:9}).aeroPrint,0)
  assert.equal(validateKit('apex',{bodykit:3,aeroPrint:1}).aeroPrint,undefined)
})

test('staggered Silver tyres roll by their own circumference without changing the stock car',()=>{
  const vehicle=VEHICLES.find(v=>v.model===id)
  let previous=silvia.radius
  for(const bodykit of [1,2,3,0]){
    const model=buildWorkshopVehicle(vehicle,{quality:'race',previewKit:{bodykit}})
    try{
      const qa=inspectVehicle(model)
      assert.deepEqual(qa.errors,[])
      assert.equal(qa.degenerateTriangles+qa.collapsedPaintUVs,0)
      assert.ok(qa.triangles<45000&&qa.primitives<38)
      const rear=model.serviceCar.wheels.find(w=>!w.front)
      if(bodykit)assert.ok(rear.radius>previous)
      else assert.equal(rear.radius,silvia.radius)
      previous=rear.radius
      animateVehicle(model,{steer:.8,speed:14},1/60,true,7)
      for(const {steer,roll,radius,front} of model.wheelSlots){
        assert.ok(Math.abs(roll.rotation.x*radius-7)<1e-6)
        assert.ok(Math.abs(steer.position.y-radius)<1e-6)
        assert.equal(steer.rotation.y!==0,front)
      }
    }finally{disposeVehicle(model)}
  }
})

// A 64-row pairwise design instead of enumerating 4^8 assemblies.
// Each pair of the eight four-level options occurs at all 16 settings.
test('Silver kits accept every pair of running gear and body options in race LOD',()=>{
  const vehicle=VEHICLES.find(v=>v.model===id)
  const rows=Array.from({length:64},(_,i)=>{
    const a=i%4,b=(i>>2)%4,c=i>>4
    return {rims:a,brakes:b,tires:c,engine:a^b,turbo:a^c,wing:b^c,exhaust:a^b^c,plateStyle:a^[0,2,3,1][b]}
  })
  for(const key of Object.keys(rows[0]))for(const other of Object.keys(rows[0])){
    if(key<other)assert.equal(new Set(rows.map(r=>4*r[key]+r[other])).size,16)
  }
  rows.push({rims:0,brakes:2,tires:2,engine:3,turbo:2,wing:3,exhaust:3,plateStyle:3})
  for(const bodykit of [1,2,3])for(const [i,row] of rows.entries()){
    const kit={...row,bodykit,skin:skins.s15[i%21]?.id||'',aeroPrint:i<21?0:i%3,
      label:'SILVER',plate:'SKY015',lettering:i%6,flame:i%8,neon:i%7}
    const model=buildWorkshopVehicle(vehicle,{quality:'race',previewKit:kit})
    try{
      const car=model.serviceCar
      const qa=inspectVehicle(model)
      assert.deepEqual(qa.errors,[],JSON.stringify(kit)+' '+qa.errors)
      assert.equal(car.kit.skin,kit.skin)
      assert.equal(car.lights.length,bodykit===2?6:2)
      const outlets=car.power.outlets
      assert.equal(outlets.length,[1,1,2,4][kit.exhaust])
      for(const {position,r} of outlets){
        assert.ok(Math.abs(position.x)-r>.36 && Math.abs(position.x)+r<.79)
      }
      assert.equal(car.kit.turbo,kit.turbo)
      assert.equal(car.body.getObjectByName('Halo del turbo'),undefined)
      assert.ok(!car.power.anchors.some(o=>o.name==='Rotor'))
      model.power.update({dt:1/60,rev:.9})
      for(const steer of [-1,1]){
        animateVehicle(model,{steer,speed:30,bodyRoll:.04*steer,heave:-.036},.016)
        car.suspension.update()
        model.group.updateMatrixWorld(true)
        model.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
      }
    }finally{disposeVehicle(model)}
  }
})

test('PRL-ART keeps the mechanical Silver and replaces only the visible assembly',()=>{
  const vehicle=VEHICLES.find(v=>v.model===id)
  const base=validateKit(id,{engine:3,turbo:2,exhaust:3,bodykit:3,aeroPrint:2,wing:1,skin:skins.s15[2].id})
  for(const art of [1,2]){
    const model=buildWorkshopVehicle(vehicle,{quality:'race',previewKit:{...base,art}})
    try{
      const car=model.serviceCar
      assert.deepEqual(validateKit(id,{...model.kit,art:0}),base)
      assert.equal(car.art,art)
      assert.equal(car.power.outlets.length,art===1?2:1)
      if(art===1)assert.ok(car.power.outlets.every(o=>o.direction.y>.98))
      else assert.equal(car.skin.name,'Killa33')
      assert.deepEqual(inspectVehicle(model).errors,[])
      const paint=model.materials.paint.color.getHex()
      model.setCustomization({color:'#fff000'})
      assert.equal(model.materials.paint.color.getHex(),paint)
    }finally{model.dispose()}
  }
  assert.equal(validateKit(id,{art:9}).art,0)
  assert.equal(validateKit('apex',{art:1}).art,undefined)
})

test('wheel effects retain tyre radius, steering, independent spinner inertia and brake lamp',()=>{
  const vehicle=VEHICLES.find(v=>v.model===id)
  for(const wheelArt of [1,2,3]){
    const model=buildWorkshopVehicle(vehicle,{quality:'race',previewKit:{wheelArt,stopLed:1,lensTint:2,rims:2,brakes:3,bodykit:3,sticker:wheelArt,lacquer:wheelArt}})
    try{
      const car=model.serviceCar
      assert.equal(car.materials.Faros.emissive.getHex(),0xff950a)
      assert.equal(car.materials.FrenoAlto.emissive.getHex(),0xff1802)
      const qa=inspectVehicle(model)
      assert.deepEqual(qa.errors,[])
      for(const w of car.wheels){
        assert.equal(w.radius,w.front?.373:.472)
        assert.equal(!!w.spinner,wheelArt===3)
        if(w.spinner){
          assert.equal(w.spinner.parent,w.pivot)
          model.power.update({dt:.05,speed:80})
          const angle=w.spinner.rotation.x
          model.power.update({dt:.05,speed:0})
          assert.ok(w.spinner.rotation.x>angle)
        }
      }
    }finally{model.dispose()}
  }
})
