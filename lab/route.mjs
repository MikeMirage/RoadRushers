import {build} from 'vite'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_ROOT,'package.json'))('playwright')
const smoke='data:image/png;base64,'+readFileSync('public/sprites/smoke.png','base64')
const compiled=await build({configFile:false,plugins:[{name:'inline-smoke',enforce:'pre',transform(code,id){
 if(id.endsWith('/drift-effects.js'))return code.replace(/\x60\$\{import.meta.env.BASE_URL\}sprites\/smoke\.png\x60/,JSON.stringify(smoke))
}}],logLevel:'error',build:{write:false,target:'es2022',lib:{entry:resolve('lab/route.js'),name:'K',formats:['iife']}}})
const js=[compiled].flat().flatMap(z=>z.output).find(x=>x.type==='chunk').code
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--use-angle=metal']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:956,height:600}})
 p.on('pageerror',e=>console.error(e.message))
 p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,412))})
 await p.addScriptTag({content:js})
 await p.evaluate(id=>K.test(id),process.argv[2]||'amalfi')
 for(let i=0;i<3;i++){
  if(i===2)await p.setViewportSize({width:390,height:844})
  await p.evaluate(i=>{R.resize();R.setLens(i%2);R.step(1/60)},i)
  await p.screenshot({path:'output/r'+i+'.jpg',quality:94})
 }
}finally{await browser.close()}
