import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EngineAudio,screenFilm} from '../src/audio.js';
import {WashPlayer,washCuts} from '../src/wash-audio.js';
import {GarageView} from '../src/garage.js';
import {serviceDuration} from '../src/team-service.js';
import {runtimeAudio} from '../scripts/package-mobile-web.mjs';

test('the mobile effects list keeps every wash cut in a single mono WAV',()=>{
  const js=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
  const file='audio/magnific-v2/wash-foley.wav';
  assert.ok(runtimeAudio(js('audio'),js('music-library')).effects.includes(file));
  const data=readFileSync(new URL('../public/'+file,import.meta.url));
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.readUInt16LE(22),1);
  assert.equal(data.readUInt32LE(24),24000);
  assert.equal(data.readUInt16LE(34),16);
  let end=-.025;
  for(const [start,length] of Object.values(washCuts)){
    assert.ok(start-end>.024);
    end=start+length;
    assert.ok(end<=(data.length-44)/48000);
    const pcm=data.subarray(44+Math.round(start*48000),44+Math.round(end*48000));
    assert.ok(pcm.some(byte=>byte!==0));
  }
});

function fixture(){
  const param=()=>({setTargetAtTime(value){this.value=value;}});
  const node=()=>({connect(to){this.to=to;},disconnect(){this.to=null;}});
  const bank={},notes=[];
  const ctx={
    state:'running',currentTime:0,
    createGain:()=>({...node(),gain:param()}),
    createBiquadFilter:()=>({...node(),Q:param(),frequency:param()}),
    createStereoPanner:()=>({...node(),pan:param()}),
    createBufferSource:()=>({...node(),playbackRate:param(),
      start(time,offset,length){
        assert.equal(this.buffer,bank);
        const cut=Object.entries(washCuts).find(([, [at,d]])=>Math.abs(at+d-offset-length)<1e-5);
        assert.ok(cut&&length>0&&length<=cut[1][1]+1e-6);
        this.key=cut[0];this.at=time;this.offset=offset;this.end=time+length/this.playbackRate.value;
        notes.push(this);
      },
      stop(at){this.stopped=at;}
    })
  };
  const bus=ctx.createGain(),player=new WashPlayer(ctx,bus);
  const step=(t,side)=>{
    ctx.currentTime=t;
    for(const v of player.active)if(v.source.end<=t)v.source.onended();
    player.step(bank,t,side);
  };
  return {ctx,bank,bus,player,notes,step};
}

test('the two jets, twelve alternating strokes and last drops stay on the service clock',()=>{
  for(const hz of [24,60,120]){
    const {bus,notes,step,player}=fixture();
    for(let frame=0;frame<=serviceDuration*hz;frame++){
      step(frame/hz);
      assert.ok(player.active.size<=6);
      for(const v of player.active)assert.equal(v.panner.to,bus);
    }
    assert.equal(notes.filter(n=>n.key==='jet').length,2);
    assert.equal(notes.filter(n=>n.key.startsWith('rub')).length,12);
    assert.equal(notes.filter(n=>n.key==='spatter').length,2);
    assert.equal(notes.at(-1).key,'drops');
    assert.ok(notes.every(n=>n.at>.9&&n.end<serviceDuration&&n.to===null));
    assert.equal(player.active.size,0);
  }
});

test('an orbit swaps the two lances, a late decode joins in phase and a skip stops both',()=>{
  const {player,notes,step}=fixture();
  step(2.15,1);
  assert.equal(notes.length,2);
  assert.ok(notes.every(n=>n.key==='jet'&&n.offset>1));
  const [left,right]=[...player.active];
  assert.ok(left.panner.pan.value<0&&right.panner.pan.value>0);
  step(2.15,-1);
  assert.ok(left.panner.pan.value>0&&right.panner.pan.value<0);
  assert.equal(notes.length,2);
  const view=Object.create(GarageView.prototype);
  let stops=0;
  view.wash={dispose(){}};
  view.onWashSound=t=>{assert.equal(t,null);stops++;player.reset();};
  view.finishService();view.finishService();
  assert.equal(stops,1);
  assert.equal(player.active.size,0);
  assert.ok(notes.every(n=>n.stopped<=2.171));
  step(.02);step(.95);
  assert.equal(notes.length,3);
});

test('mute, background, cinema and missing audio never leave a wash playing',()=>{
  const {ctx,bus,bank,notes}=fixture(),audio=new EngineAudio();
  audio.context=ctx;audio.fxBus=bus;
  for(const key of ['master','engineBus','ambientBus','uiBus'])audio[key]=ctx.createGain();
  audio.washStep(1);
  audio.buffers.set('wash-foley',bank);
  try{screenFilm(true);audio.washStep(1);}finally{screenFilm(false);}
  ctx.state='suspended';audio.washStep(1);ctx.state='running';
  assert.equal(notes.length,0);
  for(const key of ['soundEnabled','effectsVolume','masterVolume','hidden']){
    audio.washStep(1.32);
    assert.ok(audio.washPlayer.active.size>0);
    const before=notes.length;
    if(key==='hidden')audio.setHidden(true);else audio.setOptions({[key]:key==='soundEnabled'?false:0});
    audio.washStep(1.92);
    assert.equal(notes.length,before);
    assert.equal(audio.washPlayer.active.size,0);
    if(key==='hidden')audio.setHidden(false);else audio.setOptions({[key]:key==='soundEnabled'?true:1});
  }
  audio.washStep(3.24);audio.washStep(null);
  assert.ok(notes.every(n=>n.stopped!==undefined));
});
