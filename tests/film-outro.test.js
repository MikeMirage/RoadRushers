import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {captureFilm} from '../studio/p2/film-export.js'
import {outroSeconds,outroBox} from '../studio/p2/film-outro.js'
import {loopSeconds} from '../studio/p2/cinema.js'

test('Cine uses the original 120-frame edit and its matching stereo mix',async()=>{
  assert.equal(Math.round(loopSeconds*50),1140)
  assert.equal(outroSeconds*50,120)
  for(const [ext,hash] of [
    ['mp4','ccb3739c904074625f11d5f90c0c61ea2153af5b9d0987331ab44bc23fe0e9b0'],
    ['m4a','5728b252f26d8d4308d858fa6ccd12371128f2b566eb841543bf7776b441a525']
  ]){
    const clip=await readFile(new URL('../studio/identity/PRL-Cierre.'+ext,import.meta.url))
    assert.equal(createHash('sha256').update(clip).digest('hex'),hash)
    const head=clip.indexOf('mvhd')
    assert.equal(clip.readUInt32BE(head+20)/clip.readUInt32BE(head+16),outroSeconds)
  }
})

test('the full width of the signature fits phone, square and landscape exports',()=>{
  for(const [w,h] of [[780,1688],[1080,1920],[1080,1080],[1920,1080]]){
    const box=outroBox(w,h)
    assert.ok(Math.abs(box.width/box.height-9/16)<.001)
    assert.ok(box.x>=0&&box.x+box.width<=w&&Math.abs(2*box.y+box.height-h)<=1)
    assert.ok(box.y+box.height*.315>0&&box.y+box.height*.685<h)
  }
})

test('video title holds until the midpoint including credits, disappears before the last shot and stays in photos',t=>{
  const layers=[],events=[]
  const track={readyState:'live',stop(){this.readyState='ended'}}
  const stream={addTrack(x){assert.equal(x,track)},getTracks:()=>[track],getAudioTracks:()=>[track]}
  const canvas={width:780,height:1688},card={width:900,height:252}
  const drawing={drawImage(src){layers.push(src)}}
  class Surface{
    getContext(){return drawing}
    captureStream(){return stream}
    toBlob(f,type){f(new Blob(['photo'],{type}))}
  }
  class Recorder{
    static isTypeSupported(){return true}
    start(){this.state='recording';events.push('start')}
    stop(){this.state='inactive';events.push('stop');this.ondataavailable({data:new Blob(['clip'])});this.onstop()}
  }
  for(const [k,v] of Object.entries({document:{createElement:()=>new Surface()},HTMLCanvasElement:Surface,MediaRecorder:Recorder})){
    const before=Object.getOwnPropertyDescriptor(globalThis,k)
    Object.defineProperty(globalThis,k,{value:v,configurable:true})
    t.after(()=>{if(before)Object.defineProperty(globalThis,k,before);else delete globalThis[k]})
  }
  let now=0,progress
  const audio={time:()=>now,ready:true,play:()=>track,begin(){},stop(){}}
  const outro={ready:true,cue(a,s){assert.equal(a,audio);assert.equal(s,loopSeconds)},paint(){layers.push('prl')},dispose(){events.push('dispose')}}
  const options={canvas,card,seconds:loopSeconds,complete(blob){events.push(blob.type)},error:assert.fail,progress(v){progress=v}}
  const take=captureFilm({...options,video:true,audio,outro})
  take.frame()
  assert.deepEqual(layers,[canvas])
  now=.9;take.frame()
  now=(loopSeconds+outroSeconds)/2;take.frame()
  assert.deepEqual(layers,[canvas,canvas,card,canvas,card])
  layers.length=0
  now=13.05;take.frame()
  now=loopSeconds-.01;take.frame()
  now=loopSeconds+.1;take.frame()
  assert.ok(take.time()<loopSeconds&&progress<1)
  assert.deepEqual(events,['start'])
  now=loopSeconds+outroSeconds+.01;take.frame();take.frame()
  assert.equal(progress,1)
  assert.deepEqual(layers,[canvas,canvas,'prl','prl'])
  assert.deepEqual(events,['start','stop','dispose','video/mp4'])
  layers.length=0
  captureFilm({...options,video:false}).frame()
  assert.deepEqual(layers,[canvas,card])
  assert.equal(events.at(-1),'image/jpeg')

  // Warmup frames never reach the recorder. A loop-only export stops
  // on the cycle boundary without requesting the PRL clip.
  layers.length=events.length=0
  now=0;track.readyState='live'
  const loop=captureFilm({...options,seconds:60,video:true,audio,warmup:[20,54]})
  assert.equal(loop.time(),20)
  loop.frame()
  assert.equal(loop.time(),54)
  loop.frame()
  assert.deepEqual(events,[])
  assert.deepEqual(layers,[])
  assert.equal(loop.time(),0)
  loop.frame()
  now=59.9;loop.frame()
  assert.ok(progress<1)
  now=60;loop.frame()
  assert.equal(progress,1)
  assert.deepEqual(events,['start','stop','video/mp4'])
  assert.deepEqual(layers,[canvas,canvas])
})
