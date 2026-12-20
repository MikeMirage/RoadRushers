import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES} from '../src/game-catalog.js';
import {catalogSlot} from '../src/catalog-slot.js';
import {revealEngine} from '../src/reveal-engine.js';

const beats={lightsOn:.42,traceStart:1.75,closeUp:5.56,slideStart:6.42,parked:8.42};
function fixture(){
  const sources=[];
  const param=()=>({
    set value(v){assert.ok(Number.isFinite(v),'Invalid Web Audio value '+v);},
    setValueAtTime(v){this.value=v;this.initial=v;},
    linearRampToValueAtTime(v){this.value=v;},cancelScheduledValues(){},setTargetAtTime(v){this.value=v;}
  });
  function source(){
    const node={connect(){},frequency:param(),playbackRate:param(),stops:[],
      setPeriodicWave(w){this.wave=w;},start(t){this.startTime=t;},stop(t){this.stops.push(t);}};
    sources.push(node);
    return node;
  }
  return {enabled:true,options:{engineVolume:1,masterVolume:1,uiVolume:0},engineBus:{},
    buffers:new Map([['v8-steady',{}]]),sources,
    context:{currentTime:0,createGain:()=>({gain:param(),connect(){}}),
      createBiquadFilter:()=>({frequency:param(),connect(){}}),
      createPeriodicWave:(_,partials)=>partials,createBufferSource:source,createOscillator:source}};
}

test('reveal uses chassis, engine swap and turbo even when UI sounds are muted',()=>{
  function play(model,kit){
    const audio=fixture();
    revealEngine(audio,{slot:{model},kit},beats);
    return audio.sources;
  }
  const four=play('apex',{}),eight=play('velo',{}),swap=play('apex',{engine:3,turbo:1});
  assert.ok(four[0].playbackRate.initial>eight[0].playbackRate.initial);
  assert.notDeepEqual(four[1].wave,eight[1].wave);
  assert.deepEqual(swap[1].wave,eight[1].wave);
  assert.equal(swap.length,four.length+1);
});

test('reveal engine works before sample load and fades all sources once on skip',()=>{
  const audio=fixture();
  audio.buffers.clear();
  const stop=revealEngine(audio,{slot:{model:'velo'},kit:{}},beats);
  assert.equal(audio.sources.length,2);
  audio.context.currentTime=2;
  stop();stop();
  for(const source of audio.sources){
    assert.ok(source.startTime>=beats.lightsOn);
    assert.ok(source.stops[0]>beats.parked);
    assert.equal(source.stops.length,2);
    assert.ok(source.stops[1]>=2&&source.stops[1]<2.1);
  }
});

test('muted or hidden game does not start a reveal engine',()=>{
  for(const option of ['engineVolume','masterVolume','hidden']){
    const audio=fixture();
    if(option==='hidden')audio.hidden=true;
    else audio.options[option]=0;
    revealEngine(audio,{slot:{model:'velo'},kit:{}},beats);
    assert.equal(audio.sources.length,0);
  }
});

test('every unlock schedules finite Web Audio parameters with warm and cold caches',()=>{
  for(const {id} of VEHICLES){
    const slot=catalogSlot(id);
    for(const cached of [true,false]){
      const audio=fixture();
      if(!cached)audio.buffers.clear();
      const stop=revealEngine(audio,{slot,kit:{}},beats);
      assert.ok(audio.sources.length>0,slot.model);
      if(slot.model==='volt')assert.ok(audio.sources.every(source=>!source.buffer));
      stop();
    }
  }
});
