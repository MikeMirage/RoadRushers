import test from 'node:test'
import assert from 'node:assert/strict'
import {powertrains} from '../src/powertrain.js'
import {engineSignature,motorLoops} from '../src/engine-voice.js'

function voice(id,sampleRate=44100){
  const ctx={sampleRate,createBuffer(c,n){
    const pcm=new Float32Array(n)
    return {getChannelData:()=>pcm}
  }}
  return motorLoops(ctx,engineSignature(powertrains[id])).map(b=>b.getChannelData(0))
}

test('inlet and exhaust loops are bounded, repeatable and free of DC on mobile and desktop',()=>{
  for(const rate of [44100,48000])for(const id of Object.keys(powertrains)){
    for(const data of voice(id,rate)){
      let sum=0,power=0,peak=0
      for(const x of data){sum+=x;power+=x*x;peak=Math.max(peak,Math.abs(x))}
      assert.ok(peak<=1&&power/data.length>.004,id)
      assert.ok(Math.abs(sum/data.length)<.004,id)
    }
  }
  assert.deepEqual(voice('apex'),voice('apex'))
})

test('3600 rpm retains combustion lines and distinguishes the two exhaust collectors',()=>{
  function line(data,hz){
    let re=0,im=0
    for(let i=0;i<data.length;i++){
      const a=2*Math.PI*i*hz/44100
      re+=data[i]*Math.cos(a)
      im+=data[i]*Math.sin(a)
    }
    return Math.hypot(re,im)/data.length
  }
  for(const [id,hz] of [['apex',120],['rotor',120],['julia',180],['c992',180],
      ['velo',240],['viper',300],['woking',360],['testa',360]]){
    const [pipe]=voice(id)
    assert.ok(line(pipe,hz)>.015,id)
  }
  const [cross]=voice('velo'),[flat]=voice('rosso')
  assert.ok(line(cross,90)>line(flat,90)*3)
  assert.ok(line(cross,150)>line(flat,150)*3)
})
