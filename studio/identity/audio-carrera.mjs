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
 const inputs=await Promise.all([base+'C2-firma.wav',...['v8-steady.mp3','tire-scrub-r4.mp3'].map(s=>path.join(repo,'public/audio/magnific-v2',s))].map(async s=>fs.readFile(s,'base64')))
 const result=await p.evaluate(async files=>{
  const rate=48000,n=460800,span=n/rate,ac=new OfflineAudioContext(2,n,rate)
  const [sig,motor,tire]=await Promise.all(files.map(src=>ac.decodeAudioData(Uint8Array.from(atob(src),c=>c.charCodeAt(0)).buffer)))
  const {createRace}=await import('/studio/identity/chicane-3d.js')
  const race=createRace()
  let seed=312962
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const P=Math.PI
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  const rise=(t,a,b)=>smooth((t-a)/(b-a))
  const bell=(t,m,w)=>Math.exp(-Math.pow((t-m)/w,2))
  const left=new Float32Array(n),right=new Float32Array(n)
  function mix(k,v,p){if(k>=n||k<0)return;const a=(1+Math.max(-1,Math.min(1,p)))*P/4;left[k]+=Math.cos(a)*v;right[k]+=Math.sin(a)*v}
  const taps=[.74,1.48,2.365,3.28,4.47,5.66,6.31,7.33]
  function loop(b){let samples=b.getChannelData(0),m=samples.length
   const level=Math.sqrt(samples.reduce((acc,v)=>acc+v*v,0)/m)
   const xfade=Math.min(4800,m>>3)
   return p=>{
     const j=Math.floor(p)%(m-xfade),x=j+xfade
     const u=j>m-2*xfade?(j+2*xfade-m)/xfade:0
     return ((1-u)*samples[x]+u*samples[Math.max(0,x-m+xfade)])/Math.max(.004,level)
   }
  }
  const mot=loop(motor),rub=loop(tire)
  for(let side=0;side<2;side++){
    let pos=side*38091,wh=side*4602,phase=side,air=0,bass=0,pulse=0
    for(let sample=0;sample<n;sample++){
     const t=sample/rate,v=t-3.2
     if(sample%144===0){
      const p=race(Math.max(0,Math.min(5.2,v)),side)
      pulse=v<0?.5+.15*Math.sin(5*t+side*2):p.speed/880
     }
     const at=t-.075*side
     const cut=taps.reduce((s,q)=>s+bell(at,q,.058),0)
     const open=rise(t,0,.028)*(1-rise(t,7.48,8.39))
     const rpm=.65+.62*pulse+.103*Math.sin(at*6.73-.2)-.132*cut+.27*rise(t,6.98,7.91)
     const gain=open*(1-.36*cut)*(.72+.27*bell(t,.52,.56)+.41*bell(t,1.83,.47)+.21*bell(t,5.28,.28))
     const pan=side?-1:1,dir=v<0?-.62*Math.cos(3.61*t):.55*Math.cos(v*3.09)
     const speed=(side?1.07:1.228)*rpm
     phase+=2*P/rate*rpm*(side?107.6:120)
     pos+=speed
     wh+=.84+.13*Math.cos(t*6)
     const thrum=mot(pos)
     bass+=.17*(thrum-bass)
     air+=.18*((2*random()-1)-air)
     const rumble=Math.sin(phase)+.47*Math.sin(phase*2+.22)+.24*Math.sin(phase*3-.36)+.15*Math.sin(phase*4)
     const drift=bell(at,3.84,.173)+bell(at,4.64,.18)+bell(at,5.21,.21)+bell(at,6.78,.18)+bell(at,7.12,.107)
     mix(sample,gain*(.054*thrum+.037*bass+.06*rumble+.13*air+.05*drift*rub(wh)),pan*dir)
    }
  }
  // Short hard clacks land slightly after the wheels, alternating in stereo.
  for(let t=3.07;t<8.21;t+=.014+random()*.022){
   const i=Math.round(t*rate),pitch=660+1510*random(),pan=.65*Math.sin(17*t),vel=(.012+.065*random())*(1-rise(t,7.87,8.21))
   for(let j=0;j<2080;j++){
    let u=j/rate
    const sample=.75*Math.sin(pitch*P*2*u)+.38*Math.sin(pitch*3.7*P*u)+Math.exp(-690*u)*(2*random()-1)
    mix(i+j,vel*sample*Math.exp(-138*u),pan)
   }
  }
  for(const [j,t] of [...taps,8.32].entries()){
   let low=0,wind=0
   for(let k=-8000;k<15120;k++){
    const u=k/rate
    const x=random()*2-1;wind+=.28*(x-wind);low+=.10*(x-low)
    const punch=u<0?0:.13*Math.exp(-u*26)*Math.sin(2*P*(65*u+.53*(1-Math.exp(-210*u))))
    const swoosh=(low+.38*(wind-low))*bell(u,-.026,.08)*(j<3?.57:.3)
    mix(Math.round(t*rate)+k,punch+swoosh,(j%2?1:-1)*Math.tanh(u*16)*.7)
   }
  }
  const start=Math.round(7.56*rate)
  for(let j=0;j<Math.min(sig.length,n-start);j++){
    left[start+j]+=.43*sig.getChannelData(0)[j]
    right[start+j]+=.43*sig.getChannelData(1)[j]
  }
  // Let the existing signature resolve as the full name locks under PRL.
  for(const [i,hz] of [293.665,440,587.33,880].entries()){
    const entry=Math.round((8.38+i*.048)*rate)
    for(let j=entry;j<n;j++){
      const u=(j-entry)/rate
      const y=(1-Math.exp(-314*u))*Math.exp(-3.95*u)*(Math.sin(2*P*u*hz)+.09*Math.sin(2*P*u*hz*3))
      mix(j,.065*y*(1-.1*i),(i%2?1:-1)*.33)
    }
  }
  const samples=new Float32Array(n*2)
  let peak=0,rms=0
  for(let i=0;i<n;i++)for(let s=0;s<2;s++){
   const x=.916*Math.tanh((s?right:left)[i]*1.62)*rise(i,0,480)*(1-rise(i,n-2150,n))
   samples[i+s*n]=x;peak=Math.max(peak,Math.abs(x));rms+=x*x
  }
  const sizes=[],chunks=[],errs=[]
  let config
  const enc=new AudioEncoder({output(c,m){
   if(m?.decoderConfig?.description)config=new Uint8Array(m.decoderConfig.description)
   const row=new Uint8Array(c.byteLength);c.copyTo(row);chunks.push(row);sizes.push(row.length)
  },error:e=>errs.push(e.message)})
  enc.configure({codec:'mp4a.40.2',numberOfChannels:2,sampleRate:rate,bitrate:192000})
  const packet=new Float32Array(2048)
  for(let i=0;i<n;i+=1024){
    packet.set(samples.subarray(i,i+1024));packet.set(samples.subarray(n+i,n+i+1024),1024)
    const raw=new AudioData({format:'f32-planar',numberOfFrames:1024,numberOfChannels:2,timestamp:Math.round(i*1e6/48000),sampleRate:rate,data:packet})
    enc.encode(raw);raw.close()
  }
  await enc.flush();enc.close()
  if(errs.length||chunks.length<450)throw Error(errs.join(' ')+chunks.length)
  const pcm=new Int16Array(n*2)
  for(let k=0;k<n;k++){pcm[2*k]=Math.round(32767*leftOrRight(0,k));pcm[2*k+1]=Math.round(32767*leftOrRight(1,k))}
  function leftOrRight(s,i){return samples[n*s+i]}
  const str=blob=>new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})
  return {pcm:await str(new Blob([pcm])),data:await str(new Blob(chunks)),info:{sizes,config:Array.from(config||[17,144]),rms:Math.sqrt(rms/(2*n)),peak,rate}}
 },inputs)
 const dir=process.env.PRL_CACHE||decodeURIComponent(new URL('../../artifacts/qa-course/identidad-cache',import.meta.url).pathname)
 await fs.mkdir(dir,{recursive:true})
 const pcm=Buffer.from(result.pcm,'base64'),h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(192000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
 await fs.writeFile(base+'PRL-Carrera.wav',Buffer.concat([h,pcm]))
 await fs.writeFile(dir+'/aac.bin',Buffer.from(result.data,'base64'))
 await fs.writeFile(dir+'/aac.json',JSON.stringify(result.info))
 const {rms,peak,sizes,config}=result.info;console.log(rms,peak,sizes.length,config.slice(0,12))
}finally{await browser.close()}