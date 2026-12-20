import { chromium } from '../../prototypes/rally-nocturno/preview/node_modules/playwright/index.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})

import fs from 'node:fs/promises'

const base=decodeURIComponent(new URL('./',import.meta.url).pathname)
const p=await browser.newPage({viewport:{width:512,height:900}})
import path from 'node:path'
const pick=process.argv[2]||'carrera'
const coastal=pick==='coastal'||pick==='bandera'
const edition=pick==='coastal'?'carrera':pick
const isFlag=edition==='bandera',isKling=edition==='kling'
if(!['carrera','bandera','kling'].includes(edition))throw Error('Use carrera, bandera or kling')
const file=isFlag?'PRL-Bandera_02':isKling?'PRL-Kling_02':coastal?'PRL-Carrera_02-Coastal':'PRL-Carrera_02'
const frames=isFlag?240:isKling?288:352
const dir=path.join(process.env.PRL_CACHE||decodeURIComponent(new URL('../../artifacts/qa-course/identidad-cache-02/',import.meta.url).pathname),pick)
const videoDir=path.join(process.env.PRL_CACHE||decodeURIComponent(new URL('../../artifacts/qa-course/identidad-cache-02/',import.meta.url).pathname),edition)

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
 const inputs=await Promise.all(
    [...['toma-voz-02.mp3','toma-motor-02.mp3','toma-paso-02.mp3','toma-tela-02.mp3'].map(s=>base+s),
     path.resolve(process.env.PRL_MUSIC||base,coastal?'Coastal Velocity.m4a':'Vroom Swosh Climax.m4a'),
     ...['v8-steady.mp3','tire-scrub-r4.mp3'].map(s=>path.join(repo,'public/audio/magnific-v2',s))].map(async s=>fs.readFile(s,'base64')))
 const result=await p.evaluate(async ({files,frames,isKling,isFlag,coastal})=>{
  const rate=48000,n=frames*960,span=n/rate,ac=new OfflineAudioContext(2,n,rate)
  const [announcer,exhaust,doppler,snap,score,motor,tire]=await Promise.all(files.map(src=>ac.decodeAudioData(Uint8Array.from(atob(src),c=>c.charCodeAt(0)).buffer)))
  const {createRace}=await import('/studio/identity/chicane-3d-02.js')
  const race=createRace()
  const vox=span-(isFlag?3.41:isKling?3.4:3.34)
  const shine=isFlag?3.18:isKling?4.78:6.05
  const offset=isFlag?28.73:coastal?25.985:isKling?4.49:3.04
  const level=new Float32Array(n)
  const stem=()=>[new Float32Array(n),new Float32Array(n)]
  const fx=stem(),voice=stem(),music=stem()
  let seed=312962
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const P=Math.PI
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  const rise=(t,a,b)=>smooth((t-a)/(b-a))
  const bell=(t,m,w)=>Math.exp(-Math.pow((t-m)/w,2))
  function mix(k,v,p,bus=fx){if(k>=n||k<0)return;const a=(1+Math.max(-1,Math.min(1,p)))*P/4;bus[0][k]+=Math.cos(a)*v;bus[1][k]+=Math.sin(a)*v}
  function sample(x,i){const j=Math.floor(i);return j>=0&&j<x.length-1?x[j]+(x[j+1]-x[j])*(i-j):0}
  // Compression and proximity EQ on a single clean take.
  const dry=new Float32Array(n)
  let body=0,sub=0,mid=0,follow=0
  for(let i=0;i<n;i++){
    let t=i/rate,u=t-vox
    let v=sample(announcer.getChannelData(0),u*rate*1.015)
    sub+=.008*(v-sub);v-=sub
    body+=.041*(v-body);mid+=.21*(v-mid)
    let colour=v+.18*body+.18*(v-mid)
    follow+=(Math.abs(v)>follow?.013:.00069)*(Math.abs(v)-follow)
    dry[i]=.538*Math.tanh(2.04*colour/Math.max(1,(follow/.255)**.46))*(1-.046*rise(u,1.53,1.87))
    voice[0][i]=voice[1][i]=dry[i]
  }
  // Early reflections, arena slap and darker, diffuse left / right tails.
  for(const [delay,pan,vol] of [[.031,-.75,.135],[.048,.8,.12],[.129,-.64,.26],[.196,.69,.317],[.276,-.6,.157],[.397,.6,.125],[.488,-.56,.086],[.62,.51,.066]]){
     let lop=0
     for(let i=0,j=Math.round(delay*rate);j<n;j++,i++){
       lop+=.32*(dry[i]-lop)
       mix(j,lop*vol*(.87+.48*rise(i/rate,vox+1.28,vox+1.7)),pan,voice)
     }
  }
  for(let ear=0;ear<2;ear++){
    for(let j=0;j<84;j++){
      const time=.042+random()**1.22*.90,dist=Math.round(time*rate)
      const a=(random()<.5?-1:1)*.071*Math.exp(-time*3.1)
      let damp=0
      for(let i=dist;i<n;i++){damp+=.19*(dry[i-dist]-damp);voice[ear][i]+=a*damp}
    }
  }
  for(let i=0;i<n;i++){
    const t=i/rate
    level[i]=rise(t,vox-.22,vox+.09)*(1-rise(t,vox+2.99,vox+3.25))
    const intro=isFlag?rise(t,0,.16):.45+.55*rise(t,.04,.83)
    const gain=(coastal?(isFlag?.87:.79):.79)*intro*(1-.421*level[i])*(1-rise(t,span-.37,span))
    for(let ear=0;ear<2;ear++)music[ear][i]=gain*sample(score.getChannelData(ear),i+rate*offset)
  }
  function play(buffer,time,speed,vol,pan=0){
    const src=buffer.getChannelData(0)
    for(let k=0;k<buffer.length/speed;k++){
      let i=k+Math.round(time*rate)
      if(i<0||i>=n)continue
      const t=k/rate
      mix(i,sample(src,k*speed)*vol*(1-.66*level[i])*rise(k,0,130),typeof pan==='function'?pan(t):pan)
    }
  }
  if(isFlag){
    play(snap,.015,1,.71,.07)
    play(snap,1.02,.91,.25,-.49)
    play(snap,1.89,1.11,.34,.6)
    play(doppler,.27,.76,.155,u=>Math.tanh((u-.38)*7)*.75)
    let wind=0
    for(let i=0;i<n;i++){
      wind+=.023*(2*random()-1-wind)
      mix(i,.143*wind*(1-.44*level[i]),.6*Math.sin(i/rate*1.31))
    }
  }else{
    const taps=isKling?[.49,1.32,1.83,2.29,2.87,3.16,3.82]:[.335,.712,1.155,1.94,2.7,3.35,4.06,4.56]
    play(exhaust,-.34,1.19,.32,u=>.51*Math.cos(4.43*u))
    play(exhaust,.18,1.58,.15,u=>-.62*Math.cos(4.32*u))
    play(doppler,isKling?.14:.021,1.12,.37,u=>.86*Math.tanh((u-.256)*10))
    play(doppler,isKling?1.36:.47,.88,.30,u=>-.84*Math.tanh((u-.35)*11))
    play(doppler,isKling?1.99:1.72,1.31,.175,u=>.67*Math.tanh((u-.21)*11))
    play(doppler,isKling?2.29:2.97,.92,.138,u=>-.71*Math.tanh((u-.35)*12))
    const end=isKling?2.94:4.69
    for(let side=0;side<2;side++){
      const car=motor.getChannelData(0),rub=tire.getChannelData(0)
      let pos=side*35378,phase=side,wind=0,rpm=.8
      for(let i=0;i<n;i++){
        const t=i/rate,at=t-.065*side
        if(i%120===0){
           const cut=taps.reduce((s,q)=>s+bell(at,q,.062),0)
           const speed=race(Math.max(0,(t-1.2)*1.27),side).speed
           rpm=.61+.45*Math.min(1.1,Math.max(.52,speed/736))+.166*Math.sin(at*6.1-.4)-.124*cut
        }
        const fade=1-rise(t,end-.68,end)
        const transient=.72+.41*bell(t,.42,.21)+.3*bell(t,1.24,.23)
        const gain=fade*transient*(1-.77*level[i])
        pos+=rpm*(side?1.19:1.34);phase+=2*P/rate*rpm*(side?114:122)
        wind+=.22*(random()*2-1-wind)
        const roar=.083*Math.sin(phase)+.046*Math.sin(phase*2)+.032*Math.sin(phase*3+.41)+.019*Math.sin(phase*5)
        const scrub=bell(at,1.84,.171)+bell(at,2.72,.22)+bell(at,3.86,.19)
        mix(i,gain*(roar+.29*sample(car,pos%car.length)+.11*wind+.24*scrub*rub[i%rub.length]),(side?.6:-.6)*Math.cos(4*t))
      }
    }
    // Each change of camera crosses the stereo field in the direction of the passing car.
    for(const [j,t] of taps.entries()){
      let low=0,wind=0,sub=0
      for(let k=-12480;k<16800;k++){
        const u=k/rate,x=random()*2-1;wind+=.39*(x-wind);low+=.061*(x-low);sub+=.01*(x-sub)
        const punch=u<0?0:.22*Math.exp(-u*20)*Math.sin(2*P*(66*u+.55*(1-Math.exp(-186*u))))
        const whoosh=(1.15*low+.45*(wind-low)+.57*sub)*bell(u,-.012,.097)*(j<3?.78:.44)
        mix(Math.round(t*rate)+k,punch+whoosh,(j%2?1:-1)*Math.tanh(u*15)*.81)
      }
    }
    for(let t=isKling?1.64:1.09;t<end+.38;t+=.011+random()*.026){
      const i=Math.round(t*rate),pitch=636+1460*random(),pan=.84*Math.sin(12*t),vel=(.035+.082*random())*(1-rise(t,end-.48,end+.38))
      for(let j=0;j<1760;j++){
       const u=j/rate
       const y=.72*Math.sin(pitch*P*2*u)+.36*Math.sin(pitch*3.7*P*u)+Math.exp(-690*u)*(2*random()-1)
       mix(i+j,vel*y*Math.exp(-137*u),pan)
      }
    }
  }
  // The same three-note response to the ring call on every cut.
  let wash=0
  for(let i=0;i<n;i++){
    const u=i/rate-shine
    wash+=.18*(2*random()-1-wash)
    mix(i,.104*wash*bell(u,-.063,.19),.73*Math.tanh(7*u))
    if(u>0)mix(i,.108*Math.sin(2*P*(62*u+.32*(1-Math.exp(-115*u))))*Math.exp(-u*7.5),0)
    for(const [j,hz] of [880,1318.51,1760].entries()){
      const tt=u-.064*j
      if(tt>=0&&tt<1)mix(i,.038*(1-.18*j)*Math.sin(2*P*hz*tt)*Math.exp(-5.7*tt)*(1-Math.exp(-386*tt)),j*.46-.46)
    }
  }
  const samples=new Float32Array(n*2)
  let peak=0,rms=0
  for(let i=0;i<n;i++)for(let s=0;s<2;s++){
   const envelope=rise(i,0,420)*(1-rise(i,n-8860,n))
   const v=fx[s][i]+music[s][i]+voice[s][i]
   const x=.913*Math.tanh(v*1.54)*envelope
   samples[i+s*n]=x;peak=Math.max(peak,Math.abs(x));rms+=x*x
   for(const bus of [voice,fx,music])bus[s][i]*=envelope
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
  if(errs.length||chunks.length<n/1024)throw Error(errs.join(' ')+chunks.length)
  const pcm=new Int16Array(n*2)
  for(let k=0;k<n;k++){pcm[2*k]=Math.round(32767*leftOrRight(0,k));pcm[2*k+1]=Math.round(32767*leftOrRight(1,k))}
  function leftOrRight(s,i){return samples[n*s+i]}
  const str=blob=>new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(blob)})
  const stems={}
  for(const [name,bus] of Object.entries({Voz:voice,Efectos:fx,Musica:music})){
    const data=new Int16Array(n*2)
    for(let j=0;j<n;j++)for(let s=0;s<2;s++)
       data[2*j+s]=Math.round(32767*Math.max(-1,Math.min(1,bus[s][j]*.68)))
    stems[name]=await str(new Blob([data]))
  }
  return {stems,pcm:await str(new Blob([pcm])),data:await str(new Blob(chunks)),info:{sizes,config:Array.from(config||[17,144]),rms:Math.sqrt(rms/(2*n)),peak,rate}}
 },{files:inputs,frames,isKling,isFlag,coastal})
 await fs.mkdir(dir,{recursive:true})
 const pcm=Buffer.from(result.pcm,'base64'),h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(192000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
 await fs.writeFile(base+file+'.wav',Buffer.concat([h,pcm]))
 for(const [name,data] of Object.entries(result.stems))await fs.writeFile(dir+'/'+name+'.wav',Buffer.concat([h,Buffer.from(data,'base64')]))
 await fs.writeFile(dir+'/aac.bin',Buffer.from(result.data,'base64'))
 await fs.writeFile(dir+'/aac.json',JSON.stringify(result.info))
 const {rms,peak,sizes,config}=result.info;console.log(rms,peak,sizes.length,config.slice(0,12))
}finally{await browser.close()}