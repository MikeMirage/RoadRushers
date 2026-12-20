import fs from 'node:fs/promises'
import path from 'node:path'
import {buildCar,catalog} from './cars.js'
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
for(const {id,name} of catalog)for(const batch of [true,false]){
 const {root,body,wheels,flaps,loose}=buildCar(id,{batch,prepare:fitPlate})
 root.name=name
 body.name='Body'
 for(const w of wheels){
   const label=(w.front?'F':'R')+(w.s>0?'L':'R')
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
 for(const role of ['Pivot','Wheel'])for(const wheel of ['FL','FR','RL','RR'])assert.ok(scene.getObjectByName(role+'_'+wheel))
 if(id==='stratos')assert.ok(scene.getObjectByName('Headlamp_1'))
 let rearPlate=false
 scene.traverse(o=>{if(o.material?.name==='Matrícula')rearPlate=true})
 assert.ok(rearPlate,'Rear number plate must survive GLB export')
 const suspension=scene.getObjectByName('Suspensión_independiente')||scene.getObjectByName('Suspensión independiente')
 assert.equal(suspension?.children.length,18)
 assert.equal(suspension.children.filter(o=>o.name.startsWith('Amortiguador')).length,4)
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
