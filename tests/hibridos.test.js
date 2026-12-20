import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4,Raycaster} from 'three'
import {buildCar,catalog,studioCatalog} from '../studio/p2/cars.js'
import {mechanics} from '../studio/p2/dynamics.js'
import {defaultState} from '../studio/p2/panel.js'
import {customCar,validateKit} from '../studio/p2/fitment.js'
import {skins} from '../studio/p2/liveries.js'
import {AutoBox} from '../studio/p2/gearbox.js'
import {catalogSlot,slotKeys} from '../src/catalog-slot.js'
import {fitPowertrain,powertrains,studioPowertrains} from '../src/powertrain.js'
import {VEHICLES} from '../src/config.js'
import {createDrive} from '../src/rally-drive.js'
import {provingGround} from '../scripts/starter-vehicle-benchmark.mjs'
import {buildVehicle} from '../src/vehicles.js'
import {inspectVehicle} from '../scripts/vehicle-qa.mjs'

const models=[
  ['tridente',4702,2650,2,18,4,7],
  ['p1',4588,2670,4,6,1,7],
  ['spyder',4643,2730,8,8,2,7],
  ['zen',4472,2630,10,12,4,9],
  ['alsace16',4462,2710,4,6,1,7],
  ['zeta-c',4435,2730,6,6,4,6],
  ['iska',4626,2700,4,8,1,9],
  ['serpe',4943,2700,2,8,2,7]
]
test('P10–11 / modelos de producción con su propia plaza y motor',()=>{
  assert.equal(new Set(studioCatalog.map(o=>o.id)).size,studioCatalog.length)
  for(const [id] of models){
    assert.ok(slotKeys.includes(id)&&catalog.some(o=>o.id===id))
    assert.ok(powertrains[id]&&!studioCatalog.find(o=>o.id===id).candidate)
    assert.equal(catalogSlot(id).model,id)
    assert.equal(skins[id].length,20)
    assert.equal(new Set(skins[id].map(s=>s.id)).size,20)
    assert.equal(skins[id].filter(s=>s.collection==='racing').length,10)
    assert.equal(validateKit(id).skin,'')
    for(const {id:skin} of skins[id])assert.equal(validateKit(id,{skin}).skin,skin)
  }
})

for(const [id,length,wheelbase,projectors,lights,tips,gears] of models){
  test('P10–11 / '+id+' / continuidad del capó, bajos y asiento de cada lente',()=>{
    const car=buildCar(id,{batch:false})
    const {body,opt,panels:{deckPt,width}}=car
    assert.ok(Math.abs((opt.nose-opt.back)*1000-length)<.01)
    assert.ok(Math.abs((opt.front-opt.rear)*1000-wheelbase)<.01)
    car.root.updateMatrixWorld(true)
    const local=new Matrix4(),inverse=body.matrixWorld.clone().invert()
    const a=new Vector3(),b=new Vector3(),c=new Vector3()
    let chassis=0,deck=0
    body.traverse(mesh=>{
      if(!mesh.isMesh)return
      const {index,attributes:{position}}=mesh.geometry
      if(mesh.name==='Cubierta'){
        for(let i=0;i<index.count;i+=3){
          a.fromBufferAttribute(position,index.getX(i))
          b.fromBufferAttribute(position,index.getX(i+1))
          c.fromBufferAttribute(position,index.getX(i+2))
          assert.ok(b.sub(a).cross(c.sub(a)).y>0,'Triángulo invertido en cubierta')
          deck++
        }
      }
      if(mesh.material!==car.materials.Bastidor)return
      local.multiplyMatrices(inverse,mesh.matrixWorld)
      for(let i=0;i<position.count;i++){
        a.fromBufferAttribute(position,i).applyMatrix4(local)
        let z=a.z
        // Invert the corner setback to find the shell at the actual wheel tub.
        for(let n=0;n<10;n++)z+=a.z-deckPt(z,a.x/width(z))[2]
        assert.ok(deckPt(z,a.x/width(z))[1]-a.y>.025,mesh.name)
        chassis++
      }
    })
    assert.ok(chassis>100&&deck>1000)
    for(let i=0;i<=32;i++){
      const t=i/32,d=(opt.nose-1)/120
      let h=deckPt(1,t)[1],slope
      for(let j=1;j<=120;j++){
        const next=deckPt(1+d*j,t)[1],s=(next-h)/d
        if(t<.24)assert.ok(s<0,'Hundimiento central')
        if(j>1)assert.ok(Math.abs(s-slope)<.06,'Salto de pendiente')
        slope=s;h=next
      }
    }
    const lenses=car.lights.filter(l=>l.o.userData.projector)
    const cups=body.getObjectsByProperty('name','Cazoleta')
    assert.equal(car.lights.length,lights)
    assert.equal(lenses.length,projectors)
    assert.equal(cups.length,projectors)
    for(const part of ['Lupa','Cazoleta']){
      assert.equal(body.getObjectsByProperty('name','Canto óptico · '+part).length,projectors)
    }
    assert.equal(body.getObjectsByProperty('name','Canto óptico · Tirador').length,2)
    const seen=new Set()
    // All four reflectors are now installed under the wing, including the Mirai.
    const axis=new Vector3(0,-1,0)
    for(const {o} of lenses){
      const pos=o.geometry.attributes.position
      a.fromBufferAttribute(pos,(pos.count-1)/2).applyMatrix4(o.matrixWorld)
      const hit=new Raycaster(a,axis,0,.06).intersectObjects(cups,false)[0]
      assert.ok(hit&&hit.distance>.003,'Proyector sin fondo físico')
      seen.add(hit.object)
    }
    assert.equal(seen.size,cups.length)
  })
  test('P10–11 / '+id+' / capó recortado, juntas y cristales en taller y carrera',()=>{
    const vents={tridente:1,p1:2,spyder:0,zen:2,alsace16:0,'zeta-c':0,iska:1,serpe:2}[id]
    for(const service of [true,false]){
      const {root,body}=buildCar(id,{batch:false,service})
      root.updateMatrixWorld(true)
      const parts=name=>body.getObjectsByProperty('name',name)
      const skin=parts('Cubierta').find(m=>m.geometry.attributes.position.getZ(0)>1)
      const {index,attributes:{position:p}}=skin.geometry
      const edges=new Map(),a=new Vector3(),b=new Vector3(),c=new Vector3()
      for(let i=0;i<index.count;i+=3){
        a.fromBufferAttribute(p,index.getX(i))
        b.fromBufferAttribute(p,index.getX(i+1))
        c.fromBufferAttribute(p,index.getX(i+2))
        assert.ok(b.sub(a).cross(c.sub(a)).y>0,'Pliegue en la chapa')
        for(let j=0;j<3;j++){
          const h=index.getX(i+j),k=index.getX(i+(j+1)%3)
          const key=Math.min(h,k)*p.count+Math.max(h,k)
          edges.set(key,(edges.get(key)??0)+1)
        }
      }
      assert.equal(new Set(index.array).size,p.count)
      assert.ok([...edges.values()].every(uses=>uses<=2))
      // A connected sheet with two lamps and the specified number of vents.
      assert.equal(p.count-edges.size+index.count/3,1-2-vents)
      assert.equal(parts('Labio del extractor').length,vents)
      const covers=parts('Cubierta del faro'),cups=parts('Cazoleta')
      assert.equal(covers.length,2)
      assert.ok(covers.every(f=>f.material.transparent&&!f.material.depthWrite))
      const down=new Vector3(0,-1,0)
      const ray=new Raycaster(a,down,0,.12)
      const eyes=parts('Lupa de cruce')
      assert.equal(eyes.length,projectors)
      for(const eye of eyes){
        const pos=eye.geometry.attributes.position
        a.fromBufferAttribute(pos,(pos.count-1)/2).applyMatrix4(eye.matrixWorld)
        const back=ray.intersectObjects(cups,false)[0]
        assert.ok(back&&back.distance>.003,'Falta la cazoleta')
        a.y+=.06
        assert.ok(ray.intersectObjects(covers,false)[0]?.distance<.06,'Falta el cristal')
        assert.equal(ray.intersectObject(skin,false).length,0,'La chapa atraviesa la óptica')
      }
      for(const seam of parts('Junta del capó')){
        const pos=seam.geometry.attributes.position
        for(let i=0;i<pos.count;i++){
          a.fromBufferAttribute(pos,i).applyMatrix4(seam.matrixWorld)
          a.y+=.035
          assert.ok(ray.intersectObjects(parts('Cubierta'),false).length,'Junta sobre una abertura')
        }
      }
    }
  })
  test('P10–11 / '+id+' / matrícula, piezas, rally, dirección y escapes',()=>{
    for(let i=0;i<4;i++){
      const kit=validateKit(id,{plate:'PRL123',bodykit:i,wing:i,exhaust:i,engine:2,turbo:2,
        rims:i,tires:i,brakes:i,lettering:1,visorMode:3,visorPilot:'Alex',visorTeam:'Bruma'})
      const car=customCar(id,kit)
      assert.equal(kit.engine,0)
      assert.equal(kit.turbo,0)
      assert.equal(kit.exhaust,i)
      assert.equal(kit.plate,'PRL123')
      assert.ok(car.materials.Parasol&&car.visorAspect>1)
      assert.equal(car.wheels.length,4)
      assert.ok(car.loose.length>=2&&car.stops.length>=3)
      if(i===2)assert.equal(car.lights.filter(l=>l.amplitude===.28).length,4)
      if(!i)assert.equal(car.power.outlets.length,tips)
      assert.ok(car.power.outlets.length>0)
      for(const {direction} of car.power.outlets){
        assert.ok(id==='spyder'?direction.y>.8:direction.z<-.8)
      }
      car.root.updateMatrixWorld(true)
      const {w,h,y,z}=car.plateMount,ray=new Raycaster(),p=new Vector3(),forward=new Vector3(0,0,1)
      for(const dy of [-.422,-.26,0,.26,.422])for(let dx=-5;dx<=5;dx++){
        ray.set(p.set(dx*w*.089,y+dy*h,z-.75).applyMatrix4(car.body.matrixWorld),forward)
        const hit=ray.intersectObject(car.body,true)[0]
        assert.ok(hit?.object.material===car.materials.Placa,'Matrícula tapada por '+hit?.object.name)
      }
      const m=mechanics(car),state=defaultState(car)
      for(const steer of [-29,29]){
        Object.assign(state,{steer,height:-5,brakes:true,bumps:true,speed:110})
        m.apply(state,true);m.step(state,1/60,.5);car.root.updateMatrixWorld(true)
        car.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name))
      }
      car.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
    }
  })
  test('P10–11 / '+id+' / caja, salida y presupuesto en pista',()=>{
    const o=studioCatalog.find(c=>c.id===id)
    const v={...VEHICLES.find(c=>c.id==='c7-sport'),id,model:id,name:o.name,color:o.paint}
    fitPowertrain(v)
    v.handling.wheelbase=(o.front-o.rear)*o.scale
    v.handling.track=(o.axle+o.rearAxle)*o.scale
    assert.equal(v.powertrain,studioPowertrains[id])
    assert.equal(new AutoBox(v.powertrain).points.length,gears)
    const drive=createDrive({...provingGround,config:{}},v)
    let t=0
    for(;t<7&&drive.speed*3.6<100;t+=1/120)drive.step(1/120,0,'track','clear','normal')
    assert.ok(Math.abs(t-v.powertrain.zeroTo100)<.035)
    const model=buildVehicle(v)
    try{
      const qa=inspectVehicle(model)
      assert.deepEqual(qa.errors,[])
      assert.ok(qa.triangles<=45000&&qa.primitives<=38)
    }finally{model.dispose?.()}
  })
}

test('P10 / p1 / dos módulos frontales visibles por lado y guía de poca curvatura',()=>{
  for(const service of [true,false]){
    const {root,body,lights}=buildCar('p1',{batch:false,service})
    root.updateMatrixWorld(true)
    for(const side of [-1,1]){
      const bank=lights.filter(l=>l.s===side)
      const modules=bank.filter(l=>l.o.userData.projector)
      assert.equal(modules.length,2)
      assert.equal(bank.filter(l=>l.amplitude===1).length,1)
      for(const {o} of modules){
        const pos=o.geometry.attributes.position
        const origin=new Vector3().fromBufferAttribute(pos,(pos.count-1)/2).applyMatrix4(o.matrixWorld)
        origin.z+=1
        // A low head-on view must see through the cover to the actual lens.
        const ray=new Raycaster(origin,new Vector3(0,0,-1),0,1.001)
        const hits=ray.intersectObject(body,true)
        assert.equal(hits[0].object.name,'Cubierta del faro')
        assert.equal(hits.find(h=>h.object!==hits[0].object)?.object,o)
      }
      const strip=bank.find(l=>l.o.userData.runningStrip).o.geometry.attributes.position
      const end=strip.count/2-1
      const span=side*(strip.getX(end)-strip.getX(0)),rise=strip.getY(end)-strip.getY(0)
      assert.ok(span>.35&&Math.abs(rise)<span*.2)
      for(let i=1;i<end;i++){
        assert.ok(side*(strip.getX(i)-strip.getX(i-1))>0)
        const d=strip.getY(i)-strip.getY(0)-rise*i/end
        assert.ok(Math.abs(d)<.021,'La guía vuelve a formar un arco')
      }
    }
  }
})
