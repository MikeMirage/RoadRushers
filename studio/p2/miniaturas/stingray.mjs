import {build} from 'vite'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile} from 'node:fs/promises'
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
  const id=process.argv.includes('--s15')?'s15':'c7-sport'
  for(let i=0;i<=skins[id].length;i++){
    const photos=await p.evaluate(([index,id])=>Mini.photos(index,id),[i,id])
    assert.deepEqual(errors,[])
    assert.equal(Object.keys(photos).length,4)
    for(const [key,data] of Object.entries(photos)){
      assert.ok(data.startsWith('data:image/webp;base64,'))
      await writeFile(new URL(workshopLiveryThumb(id,i,key)),Buffer.from(data.split(',')[1],'base64'))
    }
    console.log(i,skins[id][i-1]?.name||id)
  }
  await p.evaluate(()=>Mini.close())
}finally{await browser.close()}
