import test from 'node:test';
import assert from 'node:assert/strict';
import {currencyWave,showCurrency} from '../src/reward-shower.js';
import {chipSample} from '../src/chip-audio.js';

test('Payout scales to a bounded burst without adding time for very large rewards',()=>{
  for(const amount of [-50,0,NaN,Infinity])assert.deepEqual(currencyWave(amount),[]);
  assert.ok(currencyWave(350).length>currencyWave(50).length);
  for(const amount of [1,5,15,100,700,100000]){
    const wave=currencyWave(amount);
    assert.ok(wave.length<=Math.min(amount,32));
    assert.ok(currencyWave(amount,true).length<=14);
    assert.ok(wave.every((v,i)=>v.hit<=1030&&v.hit>v.launch&&(!i||wave[i-1].hit<=v.hit)));
  }
});

test('Reduced motion settles both displays from the receipt without sounds, timers or writes to the save',()=>{
  const cr={},gems={},r=Object.freeze({credits:300,balanceAfter:999,gems:5,gemsAfter:30});
  const root={ownerDocument:{defaultView:{}},querySelector:key=>Object.assign(key.includes('gem')?gems:cr,{closest:()=>null})};
  showCurrency(root,{},r,{reduced:true,sound:assert.fail});
  assert.equal(cr.textContent,'999 CR');assert.equal(gems.textContent,'30');
  showCurrency(root,{},Object.freeze({credits:-10,balanceAfter:989}),{reduced:true});
  assert.equal(cr.textContent,'999 CR');
});

test('Chip variants are distinct, transient and bounded at mobile sample rates',()=>{
  for(const rate of [44100,48000]){
    const sample=chipSample(rate,'chip');
    assert.notDeepEqual(sample,chipSample(rate,'chip',1));
    for(const key of ['chip','chip-stack','gem-chip']){
      const pcm=chipSample(rate,key);
      assert.equal(pcm[0],0);
      assert.ok(Math.max(...pcm)>.3&&pcm.every(x=>Math.abs(x)<.85));
      assert.ok(pcm.slice(-rate*.01).every(x=>Math.abs(x)<.01));
    }
  }
});
