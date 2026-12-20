import { chromium } from '../../prototypes/rally-nocturno/preview/node_modules/playwright/index.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})

import fs from 'node:fs/promises'

const base=decodeURIComponent(new URL('./',import.meta.url).pathname)
const page=await browser.newPage({viewport:{width:390,height:844}})
const movies=['PRL-Carrera_02','PRL-Carrera_02-Coastal','PRL-Kling_02','PRL-Bandera_02']
try{for(const [idx,stem] of movies.entries()){
 const movie=stem+'.mp4',durations=[7.04,7.04,5.76,4.8],duration=durations[idx]
 await page.setContent('<video muted playsinline></video>')
 await page.evaluate(s=>{document.querySelector('video').src=URL.createObjectURL(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type:'video/mp4'}))},await fs.readFile(base+movie,'base64'))
 const r=await page.evaluate(async idx=>{
   const video=document.querySelector('video');if(!video)throw Error('Missing video')
   video.pause()
   if(video.readyState<2)await new Promise((ok,fail)=>{video.addEventListener('loadeddata',ok,{once:true});video.onerror=fail})
   let w=195,h=347
   const cv=document.createElement('canvas');cv.width=5*w;cv.height=2*h
   const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high'
   let index=0
   const cues=idx===2?[.18,.62,1.25,1.9,2.28,2.84,3.23,4.48,4.9,5.7]:idx===3?[.06,.41,.95,1.42,1.83,2.15,2.72,3.27,3.97,4.74]:[.05,.63,1.28,1.82,2.36,3.25,4.27,5.02,6.08,6.93]
   let poster
   for(const t of cues){
     await new Promise((ok,fail)=>{video.onseeked=ok;video.onerror=fail;video.currentTime=t})
     ctx.drawImage(video,w*(index%5),h*Math.floor(index/5),w,h)
     if(index===(idx===2?4:idx===3?8:1)){
       const pc=document.createElement('canvas');pc.width=720;pc.height=1280
       const p=pc.getContext('2d');p.imageSmoothingQuality='high';p.drawImage(video,0,0,720,1280)
       poster=pc.toDataURL('image/jpeg',.945).split(',')[1]
     }
     index++
   }
   return {poster,duration:video.duration,size:[video.videoWidth,video.videoHeight],bytes:video.webkitVideoDecodedByteCount,url:cv.toDataURL('image/jpeg',.93).split(',')[1]}
 },idx)
 if(Math.abs(r.duration-duration)>.022)throw Error('Unexpected movie length')
 if(idx!==1){
   await fs.writeFile(base+stem+'-secuencia.jpg',Buffer.from(r.url,'base64'))
   await fs.writeFile(base+stem+'-portada.jpg',Buffer.from(r.poster,'base64'))
 }
 delete r.poster
 delete r.url;console.log(r)
 const audio=await page.evaluate(async str=>{
  const ctx=new OfflineAudioContext(2,460800,48000)
  const buf=await ctx.decodeAudioData(Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer)
  const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)
  const l=buf.getChannelData(0),r=buf.getChannelData(1)
  return {time:buf.duration,channels:buf.numberOfChannels,rms:rms(l),peak:l.reduce((s,v)=>Math.max(s,Math.abs(v)),0),stereo:rms(l.map((v,i)=>v-r[i])),segments:Array.from({length:Math.ceil(buf.duration)},(_,i)=>i).map(i=>+rms(l.subarray(i*48000,(i+1)*48000)).toFixed(3))}
 },await fs.readFile(base+movie,'base64'))
 console.log(audio)
 if(Math.abs(audio.time-duration)>.04||audio.peak>.99||audio.rms<.02||r.size[0]!==1080||r.size[1]!==1920)throw Error('Bad export')
}}finally{await browser.close()}