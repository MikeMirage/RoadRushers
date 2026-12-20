import { chromium } from '../../prototypes/rally-nocturno/preview/node_modules/playwright/index.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})

import fs from 'node:fs/promises'

const base=decodeURIComponent(new URL('./',import.meta.url).pathname)
const p=await browser.newPage({viewport:{width:512,height:900}})
import path from 'node:path'
let issues=[]
p.on('pageerror',e=>{console.error(String(e).slice(0,300));issues.push(e.message)})
p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text().slice(0,480));issues.push(msg.text())}})
try{
 const repo=path.resolve(base,'../..')
 await p.route('http://localhost/**',async r=>{
  const pathname=new URL(r.request().url()).pathname
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<html><head><link rel="icon" href="data:,"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script></head></html>'})
  const file=pathname.startsWith('/studio/identity/')?path.resolve(base,path.basename(pathname)):path.resolve(repo,'.'+pathname)
  if(!(file.startsWith(base)||file.startsWith(repo+'/studio/p2/')||file.startsWith(repo+'/node_modules/three/')))return r.abort()
  await r.fulfill({path:file,contentType:pathname.endsWith('.svg')?'image/svg+xml':pathname.endsWith('.wav')?'audio/wav':'text/javascript'})
 })
 await p.goto('http://localhost/')
const movie=await p.evaluate(async()=>{
 const {prepare}=await import('/studio/identity/chicane-3d.js')
 const fps=50,frames=480,width=1080,height=1920
 const {draw,canvas,voxelCount}=await prepare(width,height)
 const out=document.createElement('canvas');out.width=width;out.height=height
 const ctx=out.getContext('2d',{alpha:false})
 ctx.imageSmoothingQuality='high'
 const print=new Image()
 print.src='/studio/identity/PRL-Azul.svg'
 await print.decode()
 const chunks=[],times=[],keys=[],bounds=[],codecErrors=[]
 let description
 const encoder=new VideoEncoder({output(chunk,meta){
    if(meta?.decoderConfig?.description)description=new Uint8Array(meta.decoderConfig.description)
    const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data)
    if(chunk.type==='key')keys.push(chunks.length+1)
    times.push(chunk.timestamp)
    chunks.push(data)
 },error:e=>codecErrors.push(e.message)})
 encoder.configure({codec:'avc1.640033',avc:{format:'avc'},width,height,framerate:fps,bitrate:18500000,latencyMode:'realtime'})
 const marks=[11,39,66,84,108,126,157,169,201,226,266,299,348,379,395,410,434,467]
 const stills=[]
 let minD=10000
 const {createRace}=await import('/studio/identity/chicane-3d.js'),race=createRace()
 for(let i=0;i<frames;i++){
    const mid=(i-160)/fps
    const a=race(mid,0),b=race(mid,1)
    if(mid>=0)minD=Math.min(minD,Math.hypot(a.x-b.x,a.z-b.z))
    let poses
    const steps=i<39?7:i<412?3:1
    for(let j=0;j<steps;j++){
       const t=mid+(steps===7?.0013:.0034)*(j-(steps-1)/2)
       const q=draw(t)
       if(j===Math.floor(steps/2))poses=q
       ctx.globalAlpha=1/(j+1)
       ctx.drawImage(canvas,0,0)
    }
    if(mid>5.5){
       ctx.globalAlpha=Math.min(1,(mid-5.50)/.18)
       ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height)
       ctx.drawImage(print,0,(height-width*638/1350)/2,width,width*638/1350)
    }
    if(mid>=0&&mid<4.63)bounds.push(poses)
    if(marks.includes(i))stills.push(out.toDataURL('image/jpeg',.92).split(',')[1])
    const frame=new VideoFrame(out,{timestamp:i*20000,duration:20000})
    encoder.encode(frame,{keyFrame:[0,38,75,119,160,260,360,430].includes(i)});frame.close()
    if(encoder.encodeQueueSize>7)await new Promise(ok=>{encoder.ondequeue=()=>{encoder.ondequeue=null;ok()}})
    if(codecErrors.length)throw Error(codecErrors[0])
 }
 await encoder.flush()
 encoder.close()
 if(times.length!==frames||!times.every((t,i)=>i*20000===t)||minD<62)throw Error('motion check '+times.length+' '+minD)
 const dataURL=blob=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.readAsDataURL(blob)})
 return {data:await dataURL(new Blob(chunks)),stills,info:{sizes:chunks.map(a=>a.length),keys,config:Array.from(description),width,height,fps,minD,voxelCount,extent:Math.max(...bounds.flat(2).map(Math.abs))}}
})
if(issues.length)throw Error(issues[0])
const dir=process.env.PRL_CACHE||decodeURIComponent(new URL('../../artifacts/qa-course/identidad-cache',import.meta.url).pathname)
await fs.mkdir(dir,{recursive:true})
await fs.writeFile(dir+'/avc.bin',Buffer.from(movie.data,'base64'))
await fs.writeFile(dir+'/avc.json',JSON.stringify(movie.info))
for(let i=0;i<movie.stills.length;i++)await fs.writeFile(dir+'/shot'+i+'.jpg',Buffer.from(movie.stills[i],'base64'))
console.log(movie.info.minD,movie.info.voxelCount,movie.info.extent,movie.info.keys, movie.data.length)
}finally{await browser.close()}