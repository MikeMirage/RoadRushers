import { chromium } from '../../prototypes/rally-nocturno/preview/node_modules/playwright/index.mjs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})

import fs from 'node:fs/promises'

const p=await browser.newPage({viewport:{width:540,height:960}})
const base=decodeURIComponent(new URL('./',import.meta.url).pathname)
try{
 const choices=await Promise.all(['PRL-linea.svg','tipos/lectura.woff2','C2-firma.wav'].map(async f=>(await fs.readFile(base+f)).toString('base64')))
 const result=await p.evaluate(async ([symbol,font,wav])=>{
  document.fonts.add(await new FontFace('PRLText','url(data:font/woff2;base64,'+font+')').load())
  const svg=new Image()
  svg.src='data:image/svg+xml;base64,'+symbol;await svg.decode()
  const line=new DOMParser().parseFromString(atob(symbol),'image/svg+xml').getElementById('trazado')
  const length=line.getTotalLength(),route=new Path2D(line.getAttribute('d'))
  const surface=document.createElement('canvas'),matte=document.createElement('canvas')
  for(const c of [matte,surface]){c.width=2076;c.height=1158}
  const cv=document.createElement('canvas');cv.width=1080;cv.height=1920
  const ctx=cv.getContext('2d',{alpha:false})
  const fps=50
  // The white centre line is a single open curve. All animation distances
// reference its arc length, so the highlight never jumps between letters.
function drawBrand(t){
  const clamp=u=>Math.max(0,Math.min(1,u))
  const ease=u=>clamp(u)**2*(3-2*clamp(u))
  const progress=clamp((t-.145)/1.226)
  const travelled=length*(.77*progress+.23*ease(progress))
  const marker=line.getPointAtLength(travelled)
  const settle=ease((t-.12)/1.1)
  const punch=1+.024*Math.exp(-((t-1.19)**2)/.009)
  const zoom=(2.52-1.5*settle)*punch
  ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height)
  ctx.imageSmoothingQuality='high'
  // Expose the artwork progressively along the racing line.
  const c=surface.getContext('2d')
  c.save();c.scale(2,2);c.clearRect(0,0,1038,579)
  if(t>.06)c.drawImage(svg,0,0,1038,579)
  if(t<1.45){
    const m=matte.getContext('2d')
    m.save();m.scale(2,2);m.clearRect(0,0,1038,579)
    m.fillStyle='black';m.strokeStyle='black'
    m.fillRect(0,0,64+122*ease((t-.04)/.19),190)
    if(travelled>0){
      m.lineWidth=132
      m.lineCap=m.lineJoin='round'
      m.setLineDash([travelled,length+1]);m.stroke(route)
    }
    m.restore()
    c.globalCompositeOperation='destination-in'
    c.drawImage(matte,0,0,1038,579)
    c.globalCompositeOperation='source-over'
    c.globalAlpha=ease((t-1.15)/.28);c.drawImage(svg,0,0,1038,579);c.globalAlpha=1
  }
  c.restore()
  ctx.save()
  ctx.translate(540,960-22*settle)
  ctx.scale(zoom,zoom)
  ctx.translate(-(165+354*settle),-(149+140*settle))
  ctx.drawImage(surface,0,0,1038,579)
  if(progress>0&&progress<1){
    ctx.save()
    ctx.lineCap='round';ctx.lineJoin='round'
    ctx.strokeStyle='#fff';ctx.lineWidth=12
    ctx.setLineDash([68,length+1]);ctx.lineDashOffset=68-travelled;ctx.stroke(route)
    ctx.globalAlpha=Math.min(1,progress*12,(1-progress)*10)
    ctx.fillStyle='#17293a';ctx.strokeStyle='#fff';ctx.lineWidth=4
    ctx.beginPath();ctx.arc(marker.x,marker.y,11.5,0,Math.PI*2);ctx.fill();ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
  const sub=ease((t-1.24)/.33)
  ctx.save();ctx.fillStyle='#19293a';ctx.globalAlpha=sub
  ctx.font='38px PRLText';ctx.textAlign='center';ctx.letterSpacing='6px'
  ctx.fillText('POCKET RACING LEAGUE',540,1222-27*sub)
  ctx.restore()
}
  const frame=t=>drawBrand(t)
  const test=document.createElement('canvas');test.width=6*174;test.height=310
  ;[.17,.39,.66,.90,1.17,1.74].forEach((t,i)=>{frame(t);test.getContext('2d').drawImage(cv,174*i,0,174,310)})
  const duration=2.88
  const audio=await new AudioContext({sampleRate:48000}).decodeAudioData(Uint8Array.from(atob(wav),c=>c.charCodeAt(0)).buffer)
   const dataURL=blob=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.readAsDataURL(blob)})

   const a=new AudioContext({sampleRate:48000}),dest=a.createMediaStreamDestination()
 const src=a.createBufferSource()
 src.buffer=audio;src.connect(dest);await a.resume()
 frame(0)
 const stream=cv.captureStream(fps)
 stream.addTrack(dest.stream.getAudioTracks()[0])
 const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4D0033,mp4a.40.2',videoBitsPerSecond:12500000,audioBitsPerSecond:192000})
 const chunks=[]
 const done=new Promise((resolve,reject)=>{rec.onstop=()=>resolve(new Blob(chunks,{type:'video/mp4'}));rec.onerror=reject;rec.ondataavailable=e=>chunks.push(e.data)})
 rec.start()
 const t0=a.currentTime+.034
 src.start(t0)
 let count=0
 await new Promise(res=>{
   function draw(){
     const t=Math.max(0,a.currentTime-t0)
     frame(t);count++
     if(t<duration)requestAnimationFrame(draw)
     else res()
   }
   draw()
 })
 rec.stop()
 const video=await done
 const b=await a.decodeAudioData(await video.arrayBuffer())
 const rms=Math.sqrt(b.getChannelData(0).reduce((s,v)=>s+v*v,0)/b.length)
 for(const track of stream.getTracks())track.stop()
 await a.close()
 if(b.numberOfChannels!==2||rms<.025||Math.abs(b.duration-duration)>.2||count<70)throw Error(JSON.stringify({count,rms,d:b.duration}))

  return {png:test.toDataURL().split(',')[1],v:await dataURL(video),count,rms,seconds:b.duration}
 },choices)
 await fs.writeFile(base+'PRL-intro.mp4',Buffer.from(result.v,'base64'))
 await fs.writeFile(base+'PRL-secuencia.png',Buffer.from(result.png,'base64'))
 console.log(result.count,result.rms,result.seconds)
}finally{await browser.close()}