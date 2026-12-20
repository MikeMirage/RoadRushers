// Remux the approved 7.20-9.60 s of the original PRL film. No 3D render, no re-encode.
// The table layout is specific to mp4-carrera.mjs (constant-rate AVC and AAC).
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const base=new URL('./',import.meta.url)
const movie=await readFile(new URL('PRL-Carrera.mp4',base))
const u32=(...values)=>{
  const b=Buffer.alloc(4*values.length)
  values.forEach((v,i)=>b.writeUInt32BE(v,4*i))
  return b
}
const box=(type,...parts)=>Buffer.concat([u32(8+parts.reduce((n,p)=>n+p.length,0)),Buffer.from(type),...parts])
const table=(type,...values)=>box(type,u32(0,...values))
const fields=(b,n)=>Array.from({length:b.readUInt32BE(n)},(_,i)=>b.readUInt32BE(n+4+i*4))
function children(data){
  const list=[]
  for(let i=8;i<data.length;){
    const size=data.readUInt32BE(i)
    assert(size>=8&&size+i<=data.length)
    list.push(data.subarray(i,i+size))
    i+=size
  }
  return list
}
const tag=b=>b.toString('ascii',4,8)
const get=(b,name)=>children(b).find(x=>tag(x)===name)
const replace=(b,offset,value)=>{
  const copy=Buffer.from(b)
  copy.writeUInt32BE(value,offset)
  return copy
}
const [ftyp,moov,mdat]=children(box('file',movie))
assert.equal(tag(mdat),'mdat')
const [v,a]=children(moov).filter(b=>tag(b)==='trak')
const duration=115200 // 120 frames at 50 fps, 2.40 s on a 48 kHz clock
function extract(track,video){
  const mdia=get(track,'mdia'),minf=get(mdia,'minf'),stbl=get(minf,'stbl')
  const sizes=fields(get(stbl,'stsz'),16),offsets=fields(get(stbl,'stco'),12)
  const perChunk=get(stbl,'stsc').readUInt32BE(20),tick=get(stbl,'stts').readUInt32BE(20)
  const keys=video?fields(get(stbl,'stss'),12):[]
  assert.equal(get(mdia,'mdhd').readUInt32BE(20),48000)
  assert.equal(sizes.length,video?480:450)
  assert.equal(tick,video?960:1024)
  assert.equal(offsets.length*perChunk,sizes.length)
  const start=sizes.length-Math.ceil(duration/tick)
  if(video)assert(keys.includes(start+1),'The edit must start on an IDR')
  const last=sizes.slice(start),payload=[]
  let pos=0
  sizes.forEach((size,i)=>{
    if(i%perChunk===0)pos=offsets[i/perChunk]
    if(i>=start)payload.push(movie.subarray(pos,pos+size))
    pos+=size
  })
  return {data:Buffer.concat(payload),make(offset){
    const mediaDuration=last.length*tick
    const st=box('stbl',get(stbl,'stsd'),table('stts',1,last.length,tick),
      ...(video?[table('stss',keys.filter(k=>k>start).length,...keys.filter(k=>k>start).map(k=>k-start))]:[]),
      table('stsc',1,1,last.length,1),table('stsz',0,last.length,...last),table('stco',1,offset))
    const info=box('minf',get(minf,video?'vmhd':'smhd'),get(minf,'dinf'),st)
    // The edit begins halfway into an AAC packet. Keep the packet and skip 512 samples.
    const edits=video?[]:[box('edts',table('elst',1,duration,mediaDuration-duration,65536))]
    return box('trak',replace(get(track,'tkhd'),28,duration),...edits,
      box('mdia',replace(get(mdia,'mdhd'),24,mediaDuration),get(mdia,'hdlr'),info))
  }}
}
const video=extract(v,true),audio=extract(a,false)
async function save(name,tracks){
  function meta(offset){
    return box('moov',replace(get(moov,'mvhd'),24,duration),...tracks.map(t=>{
      const chunk=t.make(offset)
      offset+=t.data.length
      return chunk
    }))
  }
  const clip=Buffer.concat([ftyp,meta(ftyp.length+meta(0).length+8),box('mdat',...tracks.map(t=>t.data))])
  await writeFile(new URL(name,base),clip)
  console.log(name,clip.length,createHash('sha256').update(clip).digest('hex'))
}
await save('PRL-Cierre.mp4',[video,audio])
await save('PRL-Cierre.m4a',[audio])
