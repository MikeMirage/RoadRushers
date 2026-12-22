// Prueba de movimiento en P2. Vídeo mudo. Cada cuadro se renderiza en WebGL a su tiempo exacto.
import {build} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_ROOT||'.','package.json'))('playwright')
const code=readFileSync('lab/director.js','utf8')
writeFileSync('lab/film-k.js',code)
const smoke='data:image/png;base64,'+readFileSync('public/sprites/smoke.png','base64')
const result=await build({configFile:false,plugins:[{name:'smoke',enforce:'pre',transform(code,id){
 if(id.endsWith('/drift-effects.js'))return code.replace(/\x60\$\{import.meta.env.BASE_URL\}sprites\/smoke\.png\x60/,JSON.stringify(smoke))
}}],logLevel:'error',build:{write:false,target:'es2022',lib:{entry:resolve('lab/film-k.js'),name:'Mini',formats:['iife']}}})
const bundle=[result].flat().flatMap(b=>b.output).find(x=>x.type==='chunk').code
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--use-angle=metal']})
const id=process.argv[2]||'lince'
try{
 const page=await browser.newPage({offline:true})
 page.on('pageerror',e=>console.error(e.message))
 await page.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<html></html>'}))
 await page.goto('http://localhost/rodaje')
 await page.addScriptTag({content:bundle})
 const movie=await page.evaluate(id=>Mini.photos(0,id),id)
 const {w,h,fps,count,spin,samples,config,data}=movie
 writeFileSync('output/timing.json',JSON.stringify(movie.keys))
 const floats=Buffer.from(movie.audio,'base64')
 const samplesPCM=new Float32Array(floats.buffer,floats.byteOffset,floats.length/4)
 const audio=Buffer.alloc(44+samplesPCM.length*2)
 let peak=0,rms=0
 for(const v of samplesPCM){peak=Math.max(peak,Math.abs(v));rms+=v*v}
 assert.ok(peak>.01&&Number.isFinite(rms))
 audio.write('RIFF',0);audio.writeUInt32LE(audio.length-8,4);audio.write('WAVEfmt ',8)
 for(const [offset,v] of [[16,16],[24,48000],[28,96000],[40,audio.length-44]])audio.writeUInt32LE(v,offset)
 for(const [offset,v] of [[20,1],[22,1],[32,2],[34,16]])audio.writeUInt16LE(v,offset)
 audio.write('data',36)
 for(let i=0;i<samplesPCM.length;i++)audio.writeInt16LE(Math.round(samplesPCM[i]*29680/peak),44+2*i)
 writeFileSync('output/lince.wav',audio)
 console.log({peak,rms:Math.sqrt(rms/samplesPCM.length),gears:[...new Set(movie.keys.map(k=>k.gear))]})
 assert.ok(spin>.999999);assert.equal(samples.length,count)
 samples.forEach(({ts},i)=>assert.equal(ts,Math.round(i*1e6/fps)))
 // ISO base media file with a single AVC track in decoding order, constant frame rate.
 const cat=(...arr)=>Buffer.concat(arr),buf=s=>Buffer.from(s,'latin1'),zero=n=>Buffer.alloc(n)
 const n32=(...values)=>cat(...values.map(v=>{const b=zero(4);b.writeUInt32BE(v);return b}))
 const n16=(...values)=>cat(...values.map(v=>{const b=zero(2);b.writeUInt16BE(v);return b}))
 const box=(name,...arr)=>{const b=cat(...arr);return cat(n32(8+b.length),buf(name),b)}
 const full=(name,...arr)=>box(name,n32(0),...arr)
 const ftyp=box('ftyp',buf('isom'),n32(512),buf('isomiso2avc1mp41'))
 const mdat=box('mdat',Buffer.from(data,'base64'))
 const matrix=n32(65536,0,0,0,65536,0,0,0,1073741824)
 const mvhd=full('mvhd',n32(0,0,fps,count,65536,16777216),zero(8),matrix,zero(24),n32(2))
 const tkhd=box('tkhd',n32(7,0,0,1,0,count),zero(16),matrix,n32(w*65536,h*65536))
 const mdhd=full('mdhd',n32(0,0,fps,count),n16(0x55c4,0))
 const hdlr=full('hdlr',zero(4),buf('vide'),zero(12),buf('P2\0'))
 const vmhd=box('vmhd',n32(1),zero(8))
 const dinf=box('dinf',full('dref',n32(1),box('url ',n32(1))))
 const avc1=box('avc1',zero(6),n16(1),zero(16),n16(w,h),n32(72*65536,72*65536,0),n16(1),zero(32),n16(24,65535),box('avcC',Buffer.from(config)))
 const keys=samples.flatMap((x,i)=>x.key?[i+1]:[])
 const stbl=box('stbl',full('stsd',n32(1),avc1),full('stts',n32(1,count,1)),full('stss',n32(keys.length,...keys)),full('stsc',n32(1,1,count,1)),full('stsz',n32(0,count,...samples.map(x=>x.size))),full('stco',n32(1,ftyp.length+8)))
 const moov=box('moov',mvhd,box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',vmhd,dinf,stbl))))
 const bytes=cat(ftyp,mdat,moov)
 const checks=await page.evaluate(async(data)=>{
   const v=document.createElement('video')
   v.muted=true
   v.src=URL.createObjectURL(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'video/mp4'}))
   v.load()
   await new Promise((ok,fail)=>{v.onloadeddata=ok;v.onerror=()=>fail(v.error.message)})
   const out=document.createElement('canvas');out.width=3*384;out.height=240
   const c=out.getContext('2d')
   for(const [i,t] of [1.67,4.46,7.92].entries()){
      await new Promise((ok,fail)=>{v.onseeked=ok;v.onerror=fail;v.currentTime=t})
      c.drawImage(v,i*384,0,384,240)
   }
   return {seconds:v.duration,width:v.videoWidth,height:v.videoHeight,strip:out.toDataURL('image/jpeg',.94).split(',')[1]}
 },bytes.toString('base64'))
 assert.equal(checks.seconds,count/fps);assert.equal(checks.width,w);assert.equal(checks.height,h)
 writeFileSync('output/'+id+'-rodadura.mp4',bytes)
 writeFileSync('output/'+id+'-rodadura.jpg',Buffer.from(checks.strip,'base64'))
 console.log(JSON.stringify({id,w,h,fps,count,seconds:checks.seconds,bytes:bytes.length,spin}))
}finally{await browser.close()}
