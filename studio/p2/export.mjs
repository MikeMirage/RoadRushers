import fs from 'node:fs/promises'
import path from 'node:path'
import {buildCar,studioCatalog as catalog} from './cars.js'
import {Box3,Vector3} from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import {fitPlate} from './plate.js'

globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(data=>{this.result=data;this.onloadend?.()})}
}
const dir=path.resolve(process.argv[2]||'artifacts/p2')
const parts=path.resolve(process.argv[3]||'artifacts/p2-parts')
await Promise.all([dir,parts].map(p=>fs.mkdir(p,{recursive:true})))
const stats=[]
const selected=process.argv.slice(4)
for(const {id,name,tricycle} of catalog.filter(o=>!selected.length||selected.includes(o.id)))for(const batch of [true,false]){
 const {root,body,wheels,flaps,loose,lights,beamModes,materials}=buildCar(id,{batch,prepare:fitPlate})
 // glTF viewers do not execute the workshop shader. Bake the raised
 // low-beam appearance without changing the live shared lamp material.
 if(beamModes){
   const dark=materials.Faros.clone()
   dark.name='Óptica apagada'
   dark.color.set('#788698')
   dark.emissive.set(0)
   const marker=dark.clone()
   marker.name='Posición'
   marker.color.set('#d8d7c7')
   for(const {o} of lights){
     const circuit=o.userData.circuit
     if(circuit!=='low')o.material=circuit==='marker'?marker:dark
   }
 }
 root.name=name
 body.name='Body'
 for(const w of wheels){
   const label=tricycle&&w.front?'FC':(w.front?'F':'R')+(w.s>0?'L':'R')
   w.pivot.name='Pivot_'+label
   w.spin.name='Wheel_'+label
 }
 flaps.forEach((o,i)=>o.name='Headlamp_'+i)
 loose.forEach((o,i)=>o.name='Break_'+i+'_'+o.name)
 root.updateMatrixWorld(true)
 const box=new Box3().setFromObject(root,true)
 const bytes=await new GLTFExporter().parseAsync(root,{binary:true,trs:true,onlyVisible:false})
 const {scene}=await new GLTFLoader().parseAsync(bytes,'')
 const reloaded=new Box3().setFromObject(scene,true)
 for(const key of ['min','max'])assert.ok(box[key].distanceTo(reloaded[key])<.0001)
 for(const role of ['Pivot','Wheel'])for(const wheel of tricycle?['FC','RL','RR']:['FL','FR','RL','RR'])assert.ok(scene.getObjectByName(role+'_'+wheel))
 if(flaps.length)assert.ok(scene.getObjectByName('Headlamp_1'))
 if(beamModes){
   const bulbs=[]
   scene.traverse(o=>{if(o.material?.name==='Faros')bulbs.push(o.userData.circuit)})
   assert.deepEqual(bulbs,['low','low'])
 }
 let rearPlate=false
 scene.traverse(o=>{if(o.material?.name==='Matrícula')rearPlate=true})
 assert.ok(rearPlate,'Rear number plate must survive GLB export')
 const suspension=scene.getObjectByName('Suspensión_independiente')||scene.getObjectByName('Suspensión independiente')
 assert.equal(wheels.length,tricycle?3:4)
 assert.equal(suspension?.children.length,tricycle?10:18)
 assert.equal(suspension.children.filter(o=>o.name.startsWith('Amortiguador')).length,tricycle?2:4)
 if(tricycle)assert.equal(suspension.children.filter(o=>o.name.startsWith('Horquilla')).length,2)
 let tris=0,meshes=0
 const mats=new Set()
 scene.traverse(o=>{
   if(!o.isMesh)return
   meshes++;mats.add(o.material.name)
   const g=o.geometry
   assert.ok(g.attributes.position.array.every(Number.isFinite))
   tris+=(g.index?.count??g.attributes.position.count)/3
 })
 const dims=box.getSize(new Vector3()).toArray().map(x=>+x.toFixed(3))
 const info={id,name,batch,dims,tris,meshes,materials:[...mats].sort(),breakables:loose.length,bytes:bytes.byteLength}
 stats.push(info)
 console.log(id,batch,dims,tris,meshes,mats.size)
 await fs.writeFile(path.join(batch?dir:parts,id+'.glb'),new Uint8Array(bytes))
}
await fs.writeFile(path.join(dir,'inventario.json'),JSON.stringify(stats,null,2))
