import {build} from 'vite'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {studioSeries as series} from '../series.js'
import {skins} from '../liveries.js'
import {workshopLiveryThumb} from '../../../src/workshop-thumbs.js'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const preview=resolve(process.argv[2]||resolve(root,'prototypes/rally-nocturno/preview'))
const {chromium}=createRequire(resolve(preview,'package.json'))('playwright')
const result=await build({root,configFile:false,logLevel:'error',
  build:{write:false,target:'es2022',lib:{entry:resolve(root,'studio/p2/miniaturas/render.js'),name:'Mini',formats:['iife']}}})
const code=[result].flat().flatMap(b=>b.output).find(x=>x.type==='chunk').code
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-webgl',...(process.platform==='darwin'?['--use-angle=metal']:[])
]})
const errors=[]
try{
  const p=await browser.newPage({offline:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  await p.addScriptTag({content:code})
  assert.deepEqual(errors,[])
  await mkdir(resolve(root,'src/workshop-thumbs'),{recursive:true})
  const record=process.argv.includes('--control'), fingerprint=[]
  const idDefault=process.argv.includes('--992')?'c992':process.argv.includes('--s15')?'s15':'c7-sport'
  const ids=process.argv.includes('--serie')?series.map(o=>o.id):process.argv.includes('--coches')?process.argv.slice(process.argv.indexOf('--coches')+1):[idDefault]
  for(const id of ids)for(let i=0;i<=(process.argv.includes('--base')?0:skins[id].length);i++){
    console.log(id,i)
    const photos=await p.evaluate(async ([index,id])=>{
      const frames=Mini.photos(index,id)
      const sizes={garage:[416,250],meta:[1080,810],top:[96,192],mask:[304,192]}
      for(const [key,url] of Object.entries(frames)){
        const img=new Image()
        img.src=url
        await img.decode()
        if(img.naturalWidth!==sizes[key][0]||img.naturalHeight!==sizes[key][1])throw Error(id+' '+index+' '+key)
      }
      return frames
    },[i,id])
    assert.deepEqual(errors,[])
    assert.equal(Object.keys(photos).length,4)
    for(const [key,data] of Object.entries(photos)){
      assert.ok(data.startsWith('data:image/webp;base64,'))
      const file=new URL(workshopLiveryThumb(id,i,key))
      const bytes=Buffer.from(data.split(',')[1],'base64')
      if(record)fingerprint.push([fileURLToPath(file).split('/').at(-1),bytes.length,createHash('sha256').update(bytes).digest('hex')])
      await writeFile(file,bytes)
    }
    if(process.argv.includes("--base"))console.log("OK",id)
  }
  if(record){
    assert.equal(new Set(fingerprint.map(f=>f[0])).size,ids.length*21*4)
    await writeFile(resolve(root,'artifacts/parrilla/miniaturas.json'),JSON.stringify(fingerprint,null,1)+'\n')
  }
  await p.evaluate(()=>Mini.close())
}finally{await browser.close()}
