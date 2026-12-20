import { chromium } from '../../prototypes/rally-nocturno/preview/node_modules/playwright/index.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})

import fs from 'node:fs/promises'

const base=decodeURIComponent(new URL('./',import.meta.url).pathname)
const page=await browser.newPage({viewport:{width:390,height:844}})
const movie="PRL-Carrera.mp4"
try{
 await page.setContent('<video muted playsinline></video>')
 await page.evaluate(s=>{document.querySelector('video').src=URL.createObjectURL(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type:'video/mp4'}))},await fs.readFile(base+movie,'base64'))
 const r=await page.evaluate(async()=>{
   const video=document.querySelector('video');if(!video)throw Error('Missing video')
   video.pause()
   if(video.readyState<2)await new Promise((ok,fail)=>{video.addEventListener('loadeddata',ok,{once:true});video.onerror=fail})
   let w=195,h=347
   const cv=document.createElement('canvas');cv.width=5*w;cv.height=2*h
   const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='high'
   let index=0
   for(const t of [.23,.94,1.66,2.23,3,3.5,4.23,6.62,7.8,9.4]){
     await new Promise((ok,fail)=>{video.onseeked=ok;video.onerror=fail;video.currentTime=t})
     ctx.drawImage(video,w*(index%5),h*Math.floor(index/5),w,h)
     index++
   }
   return {duration:video.duration,size:[video.videoWidth,video.videoHeight],bytes:video.webkitVideoDecodedByteCount,url:cv.toDataURL('image/jpeg',.93).split(',')[1]}
 })
 await fs.writeFile(base+'PRL-secuencia-cine.jpg',Buffer.from(r.url,'base64'))
 delete r.url;console.log(r)
 const audio=await page.evaluate(async str=>{
  const ctx=new OfflineAudioContext(2,460800,48000)
  const buf=await ctx.decodeAudioData(Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer)
  const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)
  const l=buf.getChannelData(0),r=buf.getChannelData(1)
  return {time:buf.duration,channels:buf.numberOfChannels,rms:rms(l),peak:l.reduce((s,v)=>Math.max(s,Math.abs(v)),0),stereo:rms(l.map((v,i)=>v-r[i])),segments:[0,1,2,3,4,5,6,7,8,9].map(i=>+rms(l.subarray(i*48000,(i+1)*48000)).toFixed(3))}
 },await fs.readFile(base+movie,'base64'))
 console.log(audio)
 if(Math.abs(audio.time-9.6)>.04||audio.peak>.99||audio.rms<.02||r.size[0]!==1080||r.size[1]!==1920)throw Error('Bad export')
}finally{await browser.close()}