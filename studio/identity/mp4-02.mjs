import fs from 'node:fs/promises'
const base=decodeURIComponent(new URL('./',import.meta.url).pathname)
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

const {width,height,fps,sizes:vsz,config:avc,keys}=JSON.parse(await fs.readFile(videoDir+'/avc.json'))
const {sizes,config:aac,rate}=JSON.parse(await fs.readFile(dir+'/aac.json'))
const video=await fs.readFile(videoDir+'/avc.bin')
const audioData=await fs.readFile(dir+'/aac.bin')
// Frame counts divisible by 16 at 50 fps have an integral number of AAC access units.
// Apple AAC includes two priming blocks and a padded tail.
const duration=rate*vsz.length/fps,samples=duration/1024,drop=Math.min(2,sizes.length-samples)
if(vsz.length!==frames||!Number.isInteger(samples)||drop<0||keys[0]!==1)throw Error("Invalid sample timeline")
const asz=sizes.slice(drop,drop+samples),sum=a=>a.reduce((s,v)=>s+v,0)
const skip=sum(sizes.slice(0,drop)),audio=audioData.subarray(skip,skip+sum(asz))
if(sum(vsz)!==video.length||audio.length!==sum(asz))throw Error('Truncated stream')
const zero=n=>Buffer.alloc(n)
const u32=(...a)=>{const b=zero(4*a.length);a.forEach((v,i)=>b.writeUInt32BE(v,i*4));return b}
const u16=(...a)=>{const b=zero(2*a.length);a.forEach((v,i)=>b.writeUInt16BE(v,i*2));return b}
const raw=(...a)=>Buffer.from(a)
const ascii=s=>Buffer.from(s,'ascii')
const cat=(...a)=>Buffer.concat(a)
const box=(name,...chunks)=>{const data=cat(...chunks);return cat(u32(data.length+8),ascii(name),data)}
const full=(name,verFlags,...chunks)=>box(name,u32(verFlags),...chunks)
const unit=u32(65536,0,0,0,65536,0,0,0,1073741824)
const ftyp=box('ftyp',ascii('isom'),u32(512),ascii('isomiso2avc1mp41'))
const mvhd=full('mvhd',0,u32(0,0,rate,duration,65536),u16(256),zero(10),unit,zero(24),u32(3))
const desc=(tag,...data)=>{const bytes=cat(...data);return cat(raw(tag,bytes.length),bytes)}
const videoEntry=box('avc1',zero(6),u16(1),zero(16),u16(width,height),u32(0x480000,0x480000,0),u16(1),zero(32),u16(24,65535),box('avcC',Buffer.from(avc)))
const esds=full('esds',0,desc(3,u16(2),raw(0),desc(4,raw(64,21,0,32,0),u32(256000,192000),desc(5,Buffer.from(aac))),desc(6,raw(2))))
const audioEntry=box('mp4a',zero(6),u16(1),zero(8),u16(2,16,0,0),u32(rate*65536),esds)
const dataInfo=box('dinf',full('dref',0,u32(1),full('url ',1)))
const chunks=[],vo=[],ao=[]
let vp=0,ap=0
// Interleave sound and picture every 320 ms. Index goes in front of mdat.
for(let i=0;i<vsz.length/16;i++){
 vo.push(vp+ap);const vl=sum(vsz.slice(i*16,i*16+16))
 chunks.push(video.subarray(vp,vp+vl));vp+=vl
 ao.push(vp+ap);const al=sum(asz.slice(i*15,i*15+15))
 chunks.push(audio.subarray(ap,ap+al));ap+=al
}
if(vp!==video.length||ap!==audio.length)throw Error("Incomplete movie")
function track(v,offset){
 const lengths=v?vsz:asz,ticks=v?rate/fps:1024,table=v?vo:ao
 const head=full('tkhd',7,u32(0,0,v?1:2,0,duration),zero(8),u16(0,0,v?0:256,0),unit,u32(v?width*65536:0,v?height*65536:0))
 const header=full('mdhd',0,u32(0,0,rate,duration),u16(0x55c4,0))
 const handler=full('hdlr',0,u32(0),ascii(v?'vide':'soun'),zero(12),ascii(v?'PRL Cine':'PRL Stereo'),raw(0))
 const codec=v?full('vmhd',1,zero(8)):full('smhd',0,u32(0))
 const index=box('stbl',full('stsd',0,u32(1),v?videoEntry:audioEntry),full('stts',0,u32(1,lengths.length,ticks)),
    v?full('stss',0,u32(keys.length,...keys)):zero(0),full('stsc',0,u32(1,1,v?16:15,1)),
    full('stsz',0,u32(0,lengths.length,...lengths)),full('stco',0,u32(table.length,...table.map(x=>x+offset))))
 return box('trak',head,box('mdia',header,handler,box('minf',codec,dataInfo,index)))
}
const meta=n=>box('moov',mvhd,track(true,n),track(false,n))
const movie=cat(ftyp,meta(ftyp.length+meta(0).length+8),box('mdat',...chunks))
await fs.writeFile(base+file+'.mp4',movie)
console.log({bytes:movie.length,seconds:duration/rate,frames:vsz.length,packets:samples})
