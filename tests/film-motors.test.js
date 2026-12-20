import test from 'node:test'
import assert from 'node:assert/strict'
import {powertrains} from '../src/powertrain.js'
import {VEHICLES} from '../src/game-catalog.js'
import {engineSignature} from '../src/engine-voice.js'
import {voicing,cues,musicGain} from '../studio/p2/film-audio.js'
import {drivingAt,transmissionAt,FlyingLap} from '../studio/p2/film-lap.js'
import {AutoBox} from '../studio/p2/gearbox.js'
import {shotAt,loopSeconds as T} from '../studio/p2/cinema.js'
import {Group} from 'three'

test('cinema drives every stock chassis from the same 120 Hz inputs and gearbox as the race',()=>{
  const n=Math.round(T*120)
  for(const {model,powertrain:p} of VEHICLES){
    const v=voicing(model),frames=cues(T,shotAt,p),box=new AutoBox(p)
    assert.equal(v.powertrain,p,model)
    assert.deepEqual(v.signature,engineSignature(p),model)
    let shifts=0
    for(let i=-n;i<n;i++){
      const t=((i+n)%n)*T/n
      const state=drivingAt(t,T)
      box.step(T/n,state.v,Math.min(1,Math.max(0,.46+.23*state.acceleration)),state.brake>.05)
      if(i<0)continue
      const f=frames[i]
      assert.ok(Object.values(f).every(Number.isFinite),model)
      assert.equal(f.gear,box.gear,model)
      assert.equal(f.rpm,box.rpm,model)
      assert.equal(f.kick===1,box.shiftAge===0,model)
      assert.ok(f.rev<=1&&f.rev>=0&&f.gear<=p.gears,model)
      if(f.kick===1)shifts++
      if(p.engine==='EV')assert.equal(f.kick+f.bang+f.release+f.blip+f.charge,0)
    }
    assert.equal(shifts>0,p.gears>1,model)
    assert.equal(frames.at(-1).rpm,frames[0].rpm,model)
    assert.equal(frames.at(-1).gear,frames[0].gear,model)
  }
})

test('switching cars at one timecode invalidates the moving rig, sound and music duck together',()=>{
  const lap=new FlyingLap()
  for(const id of ['julia','volt','titan','julia','woking','volt']){
    const spec=powertrains[id],root=new Group(),body=new Group()
    root.add(body)
    const car={opt:{id},root,body,wheels:[]}
    const frames=cues(T,shotAt,spec)
    const t=Math.max(0,frames.findIndex(f=>f.kick===1))/120
    const box=lap.pose(car,t,T,1/60).input.transmission
    assert.equal(box.limit,spec.limit)
    assert.equal(box,transmissionAt(t,T,spec))
    assert.equal(box.rpm,frames[Math.round(t*120)].rpm)
    assert.equal(box.flash>0,spec.engine!=='EV')
    lap.restore()
  }
  const spec=powertrains.julia
  const i=cues(T,shotAt,spec).findIndex(f=>f.kick===1)
  assert.ok(musicGain(i/120,shotAt,T,spec)<musicGain(i/120,shotAt,T,powertrains.volt))
})

test('original induction survives the kit lock and an EV never inherits exhaust audio',()=>{
  for(const id of ['woking','rosso','volt','nord','vector']){
    assert.deepEqual(voicing(id,{engine:3,turbo:3}),voicing(id))
  }
  assert.equal(voicing('testa').signature.bank,'F12')
  assert.equal(voicing('rotor').signature.rotary,true)
  assert.equal(voicing('titan').signature.diesel,true)
  assert.equal(voicing('volt').signature.bed,0)
  assert.ok(voicing('rosso').signature.boost>0)
  assert.equal(voicing('woking').signature.boost,0)
  assert.equal(voicing('s15',{engine:3}).signature.bank,'V8')
  assert.ok(voicing('cuneo',{exhaust:3}).signature.pipe>voicing('cuneo').signature.pipe)
})
