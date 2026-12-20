import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4,Raycaster} from 'three'
import {buildCar} from '../studio/p2/cars.js'
import {mechanics} from '../studio/p2/dynamics.js'
import {defaultState} from '../studio/p2/panel.js'

import {lightsRoad} from '../studio/p2/optics.js'
import {allowsPart} from '../studio/p2/power.js'
import {customCar,installation,validateKit,keyFor} from '../studio/p2/fitment.js'
import {purchaseWorkshopKit,resolveWorkshopKit} from '../src/workshop-vehicle.js'

const cars=[
 ['miura',2504/4390,'Lama de luneta',8],
 ['cuneo',2450/4140,'Conducto NACA',2],
 ['testa',2550/4485,'Lama de puerta',10],
 ['vector',103/172,'Luz inferior',2]
]
// Recover the panel parameter at a vertex. The nose contracts towards the
// corners and the physical Z coordinate differs from the loft station.
function clearance({deckPt,width},p){
 let z=p.z
 for(let i=0;i<8;i++)z+=p.z-deckPt(z,p.x/width(z))[2]
 return deckPt(z,p.x/width(z))[1]-p.y
}
for(const [id,ratio,part,count] of cars)test('P8 / '+id+' / perfil, cierre y bajos',()=>{
 const car=buildCar(id,{batch:false}),{opt,flaps,lights,body,panels}=car
 assert.ok(Math.abs((opt.front-opt.rear)/(opt.nose-opt.back)-ratio)<.003)
 assert.equal(body.getObjectsByProperty('name',part).length,count)
 const m=mechanics(car),state=defaultState(car)
 if(opt.popup){
   assert.equal(flaps.length,2)
   assert.equal(state.popup,id==='cuneo')
   const fixed=lights.filter(l=>l.o.userData.dipped)
   assert.deepEqual(fixed.map(l=>l.s).sort(),[-1,1])
   assert.ok(fixed.every(({o})=>!flaps.includes(o.parent)))
   assert.equal(lights.filter(({o})=>flaps.includes(o.parent)).length,4)
   for(const popup of [false,true,false]){
     state.popup=popup
     m.apply(state,true)
     m.step(state,1/60,0)
     for(const f of flaps)assert.equal(f.rotation.x,popup?f.userData.openX:f.userData.closedX)
   }
 }
 car.root.updateMatrixWorld(true)
 const toBody=body.matrixWorld.clone().invert(),local=new Matrix4(),p=new Vector3()
 let floor=0,lids=0,housings=0
 body.traverse(mesh=>{
   const lid=mesh.name==='Párpado abatible'
   const housing=flaps.includes(mesh.parent)&&['Fondo óptico','Bisel de foco','Aro de retención','Faro de largo alcance'].includes(mesh.name)
   if(!mesh.isMesh||!lid&&!housing&&mesh.material!==car.materials.Bastidor)return
   if(housing)housings++
   local.multiplyMatrices(toBody,mesh.matrixWorld)
   if(lid)lids++
   else if(mesh.name==='Cierre del faldón')floor++
   const vertices=mesh.geometry.attributes.position
   for(let i=0;i<vertices.count;i++){
     p.fromBufferAttribute(vertices,i).applyMatrix4(local)
     const d=clearance(panels,p)
     assert.ok(lid?Math.abs(d+.011)<.0001:d>(housing?.005:.025),mesh.name+' / '+d)
   }
 })
 assert.equal(floor,2)
 assert.equal(lids,opt.popup?2:0)
 assert.equal(housings,opt.popup?14:0)
 car.root.traverse(x=>{x.geometry?.dispose();x.material?.dispose()})
})

for(const id of ['cuneo','testa'])test('Ópticas / '+id+' / cierre del cajón, apoyo de lentes y haces',()=>{
 const car=buildCar(id,{batch:false})
 car.root.updateMatrixWorld(true)
 const panels=['Párpado abatible','Costado de faro','Cejilla','Fondo óptico','Suelo de faro','Cierre de bisagra']
 for(const flap of car.flaps){
   // Coincident edge endpoints across different materials still form a closed shell.
   const edges=new Map()
   const shell=flap.children.filter(m=>panels.includes(m.name))
   assert.equal(shell.length,7)
   for(const mesh of shell){
     const {index,attributes:{position}}=mesh.geometry
     const vertex=i=>new Vector3().fromBufferAttribute(position,index.getX(i))
       .applyMatrix4(mesh.matrix).toArray().map(n=>Math.round(n*1e6)).join(',')
     for(let i=0;i<index.count;i+=3)for(let k=0;k<3;k++){
       const edge=[vertex(i+k),vertex(i+(k+1)%3)].sort().join('/')
       edges.set(edge,1+(edges.get(edge)||0))
     }
   }
   for(const [edge,n] of edges)assert.equal(n,2,edge)
   const back=flap.getObjectByName('Fondo óptico')
   const ray=new Raycaster()
   ray.ray.direction.set(0,0,-1).transformDirection(flap.matrixWorld)
   const lenses=flap.children.filter(o=>o.name==='Faro de largo alcance')
   assert.deepEqual(lenses.map(o=>o.userData.circuit).sort(),['high','low'])
   for(const lens of lenses){
     const vertices=lens.geometry.attributes.position
     for(let i=0;i<vertices.count;i++){
       ray.ray.origin.fromBufferAttribute(vertices,i).applyMatrix4(lens.matrixWorld)
       const hit=ray.intersectObject(back,false)[0]
       assert.ok(hit&&hit.distance<.025,'Falta fondo tras la lente '+lens.userData.circuit+' / '+i)
     }
   }
 }
 const lit=()=>car.lights.filter(({o})=>lightsRoad(car,o)).map(({o})=>o.userData.circuit).sort()
 assert.deepEqual(lit(),['low','low'])
 car.beamModes.value.x=1
 assert.deepEqual(lit(),['high','high','low','low'])
 car.beamModes.value.set(0,1,1)
 assert.deepEqual(lit(),id==='cuneo'?['fog','fog','low','low']:['low','low'])
 car.root.traverse(x=>{x.geometry?.dispose();x.material?.dispose()})
})

test('Supercoches / motor de fábrica, escape y llama configurables',()=>{
 const values={engine:3,turbo:2,exhaust:2,flame:3,bodykit:1,plate:'PRL084'}
 const keys=({engine,turbo,exhaust,flame,bodykit,plate})=>[engine,turbo,exhaust,flame,bodykit,plate]
 const expected=[0,0,2,3,1,'PRL084']
 for(const id of ['miura','cuneo','testa','vector','midori','viper','rosso','enduro','volt','woking','stern','jag','nord']){
   const standard=validateKit(id)
   assert.deepEqual(keys(validateKit(id,values)),expected)
   assert.equal(installation(id,id,standard,{...standard,engine:2,turbo:3},'engine').piece,undefined)
   const car=customCar(id,{...standard,...values})
   assert.deepEqual(keys(car.kit),expected)
   car.root.traverse(x=>{x.geometry?.dispose();x.material?.dispose()})
 }
 for(const id of ['woking','stern','jag','nord','tridente','p1','spyder','zen','molsheim','modena','iska','veneno']){
   assert.deepEqual(keys(validateKit('apex',values,id)),expected)
   assert.equal(allowsPart(id,'exhaust'),true)
 }
 for(const id of ['apex','s15','c992','c7-sport','raptor','dune','julia'])
   assert.deepEqual(keys(validateKit(id,values)),keys(values),id)
})

test('Supercoches / partidas antiguas y plazas provisionales conservan los recibos',t=>{
 const entries=new Map()
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
   getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)
 }})
 t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original)
              else delete globalThis.localStorage})
 for(const id of ['cuneo','testa','vector','woking','modena']){
   const key=keyFor(id),old=JSON.stringify({engine:3,turbo:2,acquired:['engine=1'],exhaust:1,plate:'STK084'})
   entries.set(key,old)
   const kit=resolveWorkshopKit(id)
   assert.deepEqual([kit.engine,kit.turbo,kit.exhaust,kit.plate],[0,0,1,'STK084'])
   assert.equal(entries.get(key),old)
   const purchase=purchaseWorkshopKit(id,kit,{...kit,engine:2,turbo:1,flame:4},'engine')
   assert.deepEqual(purchase,{saved:true,piece:'flame'})
   const saved=JSON.parse(entries.get(key))
   assert.deepEqual([saved.engine,saved.turbo,saved.exhaust,saved.flame],[0,0,1,4])
   for(const k of ['engine=1','engine=3','turbo=2','flame=4'])assert.ok(saved.acquired.includes(k),id+' '+k)
   for(const k of ['engine=2','turbo=1'])assert.ok(!saved.acquired.includes(k))
 }
})

const homologated=[
  // Length, wheelbase and overhangs in mm. The Stern split is estimated.
  ['woking',4365,2718,1048,599,'Tulipa circular',4,4],
  ['stern',4854,2670,965,1219,'Lama cromada',5,6],
  ['jag',4934,2636,1123,1175,'Disco aerodinámico',24,2],
  ['nord',4710,2500,1125,1085,'Descarga central',3,4]
]
for(const [id,length,wb,front,rear,part,count,emitters] of homologated)
test('P9 / '+id+' / ejes, alerón, ópticas y bajos',()=>{
  const car=buildCar(id,{batch:false}),{root,body,opt,lights,stops,panels}=car
  const mm=n=>Math.round(n*1000)
  assert.deepEqual([opt.nose-opt.back,opt.front-opt.rear,opt.nose-opt.front,opt.rear-opt.back].map(mm),[length,wb,front,rear])
  assert.equal(root.getObjectsByProperty('name',part).length,count)
  assert.deepEqual(['Alerón','Retrovisor'].map(n=>car.loose.filter(o=>o.name===n).length),[1,2])
  assert.equal(lights.length,emitters)
  assert.equal(stops.length,3)
  for(const {o} of lights){
    const uv=o.geometry.attributes.uv
    assert.equal(o.userData.projector,true)
    for(let i=0;i<uv.count;i++)
      assert.ok(Math.hypot(uv.getX(i)-.5,uv.getY(i)%2-.5)<.50001)
  }
  root.updateMatrixWorld(true)
  const inv=body.matrixWorld.clone().invert(),local=new Matrix4(),p=new Vector3()
  let floor=0
  body.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material!==car.materials.Bastidor)return
    if(mesh.name==='Cierre del faldón')floor++
    local.multiplyMatrices(inv,mesh.matrixWorld)
    const vertices=mesh.geometry.attributes.position
    for(let i=0;i<vertices.count;i++){
      p.fromBufferAttribute(vertices,i).applyMatrix4(local)
      assert.ok(clearance(panels,p)>.025,id+' / '+mesh.name)
    }
  })
  assert.equal(floor,2)
  root.traverse(x=>{x.geometry?.dispose();x.material?.dispose()})
})

test('P9 / Fiera / tapas descendentes, parábolas fijas y cuatro luces de tramo independientes',()=>{
  const car=customCar('jag',validateKit('jag',{bodykit:2}))
  const {root,body,panels,lights,flaps}=car
  const m=mechanics(car),s=defaultState(car),v=new Vector3()
  assert.equal(flaps.length,2)
  const lamps=lights.filter(({o})=>o.userData.projector)
  assert.equal(lamps.length,2)
  const transforms=lamps.map(({o})=>o.position.clone())
  for(const popup of [true,false,true]){
    s.popup=popup
    m.apply(s,true)
    m.step(s,1/60,0)
    root.updateMatrixWorld(true)
    assert.equal(lights.filter(({o})=>lightsRoad(car,o)).length,popup?6:4)
    for(const [i,{o}] of lamps.entries()){
      assert.ok(!flaps.includes(o.parent))
      assert.ok(o.position.equals(transforms[i]))
    }
    for(const pivot of flaps){
      const local=body.matrixWorld.clone().invert().multiply(pivot.matrixWorld)
      const lid=pivot.getObjectByName('Tapa elíptica')
      const vertices=lid.geometry.attributes.position
      for(let i=0;i<vertices.count;i++){
        v.fromBufferAttribute(vertices,i).applyMatrix4(local)
        const d=clearance(panels,v)
        assert.ok(v.y>car.opt.base)
        assert.ok(popup?d>0:d<-.008,'cierre '+d)
      }
    }
  }
  root.traverse(x=>{x.geometry?.dispose();x.material?.dispose()})
})
