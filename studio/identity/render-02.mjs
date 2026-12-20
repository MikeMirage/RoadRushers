import { chromium } from '../../prototypes/rally-nocturno/preview/node_modules/playwright/index.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})

import fs from 'node:fs/promises'

const base=decodeURIComponent(new URL('./',import.meta.url).pathname)
const p=await browser.newPage({viewport:{width:512,height:900}})
import path from 'node:path'
const edition=process.argv[2]||'carrera'
const isFlag=edition==='bandera',isKling=edition==='kling'
if(!['carrera','bandera','kling'].includes(edition))throw Error('Use carrera, bandera or kling')
const file=isFlag?'PRL-Bandera_02':isKling?'PRL-Kling_02':'PRL-Carrera_02'
const frames=isFlag?240:isKling?288:352
const dir=path.join(process.env.PRL_CACHE||decodeURIComponent(new URL('../../artifacts/qa-course/identidad-cache-02/',import.meta.url).pathname),edition)

let issues=[]
p.on('pageerror',e=>{console.error(String(e).slice(0,300));issues.push(e.message)})
p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text().slice(0,480));issues.push(msg.text())}})
try{
 const repo=path.resolve(process.cwd())
 await p.route('http://localhost/**',async r=>{
  const pathname=new URL(r.request().url()).pathname
  if(pathname==='/')return r.fulfill({contentType:'text/html',body:'<html><head><link rel="icon" href="data:,"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script></head></html>'})
  const file=pathname.startsWith('/studio/identity/')?path.resolve(base,path.basename(pathname)):path.resolve(repo,'.'+pathname)
  if(!(file.startsWith(base)||file.startsWith(repo+'/studio/p2/')||file.startsWith(repo+'/node_modules/three/')))return r.abort()
  await r.fulfill({path:file,contentType:pathname.endsWith('.svg')?'image/svg+xml':pathname.endsWith('.wav')?'audio/wav':'text/javascript'})
 })
 await p.goto('http://localhost/')
const clip=isKling?await fs.readFile(base+'toma-kling-02.mp4','base64'):null
const movie=await p.evaluate(async({frames,isFlag,isKling,clip})=>{
 const {prepare}=isFlag?await import('/studio/identity/bandera-3d-02.js'):await import('/studio/identity/chicane-3d-02.js')
 const fps=50,width=1080,height=1920
 const {draw,canvas,voxelCount}=isKling?{voxelCount:0}:await prepare(width,height)
 const out=document.createElement('canvas');out.width=width;out.height=height
 const ctx=out.getContext('2d',{alpha:false})
 ctx.imageSmoothingQuality='high'
 const print=new Image()
 print.src='/studio/identity/PRL-Azul.svg'
 await print.decode()
// One continuous diagonal specular band. Composite through vector alpha so
 // nothing outside the painted strokes (including the white gaps) can pulse.
 const mask=document.createElement('canvas')
 const mw=mask.width=width,mh=mask.height=Math.round(width*638/1350)
 const logo=mask.getContext('2d')
 function polish(p){
   if(p<=0||p>=1)return
   const progress=.65*p+.35*(.5-.5*Math.cos(Math.PI*p))
   const cx=width*(-.322+1.644*progress)
   // The slash leans farther over than the letterforms. Its bright edge
   // reaches the upper contours first and the baseline a few frames later.
   const slope=.715,reach=width*.168/(1+slope*slope)
   const stripe=logo.createLinearGradient(cx-reach,mh*.5-reach*slope,cx+reach,mh*.5+reach*slope)
   for(const [k,c] of [
     [0,'#82c5ff00'],[.085,'#96dfff09'],[.195,'#ace6ff22'],
     [.244,'#a2ecff21'],[.265,'#dcfbff5b'],[.304,'#e7ffff5a'],[.325,'#bcf0ff29'],
     [.353,'#daffff33'],[.388,'#d8f0ff40'],[.413,'#ebfcff76'],
     [.494,'#f1ffff9b'],[.522,'#ffffffbf'],[.542,'#ffffffc7'],
     [.564,'#e9ffff8a'],[.607,'#bcecff59'],[.677,'#a2e9ff32'],
     [.802,'#a6ccff13'],[1,'#86bcfe00']
   ])stripe.addColorStop(k,c)
   logo.clearRect(0,0,mw,mh)
   logo.globalCompositeOperation='source-over'
   logo.drawImage(print,0,0,mw,mh)
   logo.globalCompositeOperation='source-in'
   logo.fillStyle=stripe;logo.fillRect(0,0,mw,mh)
   ctx.save()
   ctx.globalAlpha=.94*smooth(p/.22)*smooth((1-p)/.22)
   ctx.drawImage(mask,0,(height-mh)*.5)
   ctx.restore()
 }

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
 const marks=isFlag?[0,14,22,31,46,62,81,107,124,153,181,202,218,238]:isKling?[0,17,38,63,90,103,136,150,165,183,195,201,207,211,216,222,227,232,237,242,247,252,257,263,270,280]:[1,10,21,31,42,55,64,76,83,95,108,123,138,166,183,202,215,233,248,263,271,277,282,287,292,297,301,306,311,316,321,326,331,336,345]
 const stills=[]
 let minD=10000
 // Real-time editorial clock. The first two shots cut on the kick of each gear.
 const clock=i=>i<17? -3.115+.61*i/17 : i<36? -2.44+.71*(i-17)/19 : i<60? -.82*(60-i)/24:(i-60)*1.27/fps
 const source=isKling?document.createElement('video'):null
 if(isKling){
    source.muted=true;source.playsInline=true
    await new Promise((ok,bad)=>{source.onloadeddata=ok;source.onerror=bad;source.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(clip),c=>c.charCodeAt(0))],{type:'video/mp4'}))})
 }
 const {createRace}=await import('/studio/identity/chicane-3d-02.js'),race=createRace()
 const sat=q=>Math.min(1,Math.max(0,q)),smooth=q=>sat(q)**2*(3-2*sat(q))
 // Alpha is applied just once to the whole print. A separate fill with the
 // same alpha would make the entire logo dip to white during the hand-off.
 const master=document.createElement('canvas')
 master.width=width;master.height=height
 const art=master.getContext('2d',{alpha:false})
 art.fillStyle='#fff';art.fillRect(0,0,width,height)
 art.drawImage(print,0,(height-width*638/1350)/2,width,width*638/1350)
 function finish(q){
   if(q<=0)return
   ctx.globalAlpha=smooth(q)
   ctx.drawImage(master,0,0)
   ctx.globalAlpha=1
 }
 for(let i=0;i<frames;i++){
    const secs=i/fps
    if(isFlag){
       const steps=i<68?4:2
       for(let j=0;j<steps;j++){
          draw(secs+.010*((j+.5)/steps-.5))
          ctx.globalAlpha=1/(j+1);ctx.drawImage(canvas,0,0)
       }
    }else if(isKling){
       ctx.globalAlpha=1
       if(secs<4.61){
         const sourceTime=Math.max(.001,secs)
         await new Promise((ok,bad)=>{source.onseeked=ok;source.onerror=bad;source.currentTime=sourceTime})
         ctx.drawImage(source,0,0,width,height)
       }
       // Wait for the camera in the generated take to settle, then ease
       // resolution back to the original outlines, without a flash frame.
       finish((secs-4.32)/.28)
       polish((secs-4.19)/1.39)
    }else{
       const mid=clock(i)
       const a=race(mid,0),b=race(mid,1)
       if(mid>=0)minD=Math.min(minD,Math.hypot(a.x-b.x,a.z-b.z))
       let poses
       const steps=i<38?7:i<249?5:1
       for(let j=0;j<steps;j++){
          const t=mid+(steps===7?.00245:.0029)*(j-(steps-1)/2)
          const q=draw(t)
          if(j===Math.floor(steps/2))poses=q
          ctx.globalAlpha=1/(j+1)
          ctx.drawImage(canvas,0,0)
       }
       if(mid>=0&&mid<4.63)bounds.push(poses)
       finish((mid-5.34)/.18)
       polish((secs-5.315)/1.505)
    }
    if(marks.includes(i))stills.push(out.toDataURL('image/jpeg',.94).split(',')[1])
    const frame=new VideoFrame(out,{timestamp:i*20000,duration:20000})
    encoder.encode(frame,{keyFrame:[0,17,36,60,110,160,210,261,277,326].includes(i)});frame.close()
    if(encoder.encodeQueueSize>7)await new Promise(ok=>{encoder.ondequeue=()=>{encoder.ondequeue=null;ok()}})
    if(codecErrors.length)throw Error(codecErrors[0])
 }
 await encoder.flush()
 encoder.close()
 if(times.length!==frames||!times.every((t,i)=>i*20000===t)||minD<62)throw Error('motion check '+times.length+' '+minD)
 const dataURL=blob=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.readAsDataURL(blob)})
 return {data:await dataURL(new Blob(chunks)),stills,info:{sizes:chunks.map(a=>a.length),keys,config:Array.from(description),width,height,fps,minD,voxelCount,extent:Math.max(0,...bounds.flat(2).map(Math.abs))}}
},{frames,isFlag,isKling,clip})
if(issues.length)throw Error(issues[0])

await fs.mkdir(dir,{recursive:true})
await fs.writeFile(dir+'/avc.bin',Buffer.from(movie.data,'base64'))
await fs.writeFile(dir+'/avc.json',JSON.stringify(movie.info))
for(let i=0;i<movie.stills.length;i++)await fs.writeFile(dir+'/shot'+i+'.jpg',Buffer.from(movie.stills[i],'base64'))
console.log(movie.info.minD,movie.info.voxelCount,movie.info.extent,movie.info.keys, movie.data.length)
}finally{await browser.close()}