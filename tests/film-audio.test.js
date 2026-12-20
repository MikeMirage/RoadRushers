import test from 'node:test'
import assert from 'node:assert/strict'
import {shotAt,loopSeconds} from '../studio/p2/cinema.js'
import {cues,voicing,trackSound,theme,musicGain} from '../studio/p2/film-audio.js'
import {transmissionAt,gantries} from '../studio/p2/film-lap.js'
import {movieFormat} from '../studio/p2/film-export.js'

test('the four factory engines and hardware use independent audio profiles',()=>{
  const voices=['velo','apex','stratos','raptor'].map(id=>voicing(id))
  assert.equal(new Set(voices.map(v=>v.pitch)).size,4)
  assert.equal(voices[1].boost,0)
  for(const key of ['engine','turbo','exhaust','brakes','tires']){
    const specs=new Set([0,1,2,3].map(i=>JSON.stringify(voicing('apex',{[key]:i}))))
    assert.equal(specs.size,4)
  }
  assert.equal(voicing('apex',{engine:3}).cylinders,8)
})

test('fixed shifts, pressure releases, clutch pops and the music edit share cinema time',()=>{
  const frames=cues(loopSeconds,shotAt)
  assert.ok(frames.every(f=>Object.values(f).every(Number.isFinite)))
  assert.ok(frames.some(f=>f.charge>.5)&&frames.some(f=>f.release>.1))
  assert.ok(frames.some(f=>f.bang>.48&&f.kick>.6))
  assert.equal(theme.title,'Golden Apex')
  assert.equal(musicGain(0,shotAt,loopSeconds),0)
  assert.equal(musicGain(loopSeconds,shotAt,loopSeconds),0)
  for(const t of [0,4,11,13,18,22]){
    const frame=frames[Math.round(t*120)]
    assert.equal(frame.rpm,transmissionAt(t,loopSeconds).rpm)
    if(t>0)assert.ok(musicGain(t,shotAt,loopSeconds)>0)
  }
})

test('trackside rush follows both gantries, distance to the rail, speed and the crowd',()=>{
  for(const d of gantries){
    const peak=trackSound(d,1)
    assert.ok(peak.left>.5&&peak.right>.5)
    assert.ok(trackSound(d-2,1).approach>trackSound(d+2,1).approach)
    assert.equal(trackSound(d,0).left,0)
  }
  assert.ok(trackSound(0,1).crowd>trackSound(123,1).crowd)
  assert.ok(trackSound(0,1).left>trackSound(0,1).right)
})

test('a sound recording requests an audio codec, falling back to WebM with Opus',()=>{
  const before=[globalThis.MediaRecorder,globalThis.HTMLCanvasElement]
  try{
    globalThis.HTMLCanvasElement=class {captureStream(){}}
    globalThis.MediaRecorder={isTypeSupported:type=>type.includes('opus')||type.endsWith('42E028')}
    assert.ok(movieFormat(true).endsWith('opus'))
    assert.ok(movieFormat(false).endsWith('42E028'))
  }finally{[globalThis.MediaRecorder,globalThis.HTMLCanvasElement]=before}
})
