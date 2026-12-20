import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {EngineAudio} from '../src/audio.js';
import {ContactAudioEvents,bodyScrape} from '../src/contact-audio.js';
import {CrashPlayer,debrisSound} from '../src/crash-audio.js';
import {cuts} from '../src/crash-cuts.js';
import {createRallyDamage} from '../src/rally-car-damage.js';
import {buildVehicle} from '../src/vehicles.js';
import {VEHICLES} from '../src/game-catalog.js';
import {validateKit} from '../studio/p2/fitment.js';
import {RallyTape} from '../src/rally-tape.js';

function fixture(){
  const notes=[],bus={},sprite={};
  const node=()=>({connect(dest){this.dest=dest;},disconnect(){}});
  const ctx={currentTime:0,createGain:()=>({...node(),gain:{setTargetAtTime(){}}}),
    createBiquadFilter:()=>({...node(),frequency:{},Q:{}}),
    createStereoPanner:()=>({...node(),pan:{}}),
    createBufferSource:()=>({...node(),playbackRate:{},stop(){this.stopped=true;},
      start(time,offset,duration){
        const amp=this.dest.dest;
        assert.equal(amp.dest.dest,bus);
        const key=Object.keys(cuts).find(k=>cuts[k][0]===offset);
        assert.equal(cuts[key][1],duration);
        notes.push({key,amp:amp.gain.value,pan:amp.dest.pan.value,time});
      }})};
  return {ctx,bus,sprite,notes,player:new CrashPlayer(ctx,bus)};
}

test('all cuts fit the bank, including their silence guards',()=>{
  const wav=fs.readFileSync(new URL('../public/audio/magnific-v2/accident-foley.wav',import.meta.url));
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.readUInt32LE(24),24000);
  let last=-.1;
  for(const [at,duration] of Object.values(cuts)){
    assert.ok(at>last+.025);last=at+duration;
  }
  assert.ok(last<=(wav.length-44)/48000);
});

test('one impact per physical onset, even when an edge triggers damage and rollover together',()=>{
  const e=new ContactAudioEvents(),rollover={hit:{strength:.68},gap:.02,up:.12};
  const s={edgeHitId:2,edgeImpact:.6,edgeTouching:true,rockStrike:{strength:.56,panel:{x:-1}},rollover};
  assert.deepEqual(e.update(s,true,1),{strength:.68,pan:-.65,kind:'roll'});
  assert.equal(e.update(s,true,1.3),null);
  rollover.hit={strength:.51};
  assert.equal(e.update(s,false,1.6),null);
  assert.equal(e.update(s,true,1.8),null);
  assert.ok(bodyScrape({...s,speed:12})>0);
  assert.equal(bodyScrape({speed:12,rollover:{...rollover,gap:.6}}),0);
  assert.equal(bodyScrape({speed:12,rollover:{...rollover,up:.9}}),0);
  assert.equal(e.update({impact:.72,heading:0,contactPulse:{nx:-1,nz:0}},true,2).pan,-.65);
});

test('real Evo lamp, mirror, plate and wing release, touch the ground, rebound and then rest',()=>{
  for(const hz of [30,120]){
    const model=buildVehicle(VEHICLES.find(v=>v.model==='apex'),{previewKit:validateKit('apex',{wing:3})});
    const scene=new T.Scene(),events=[];
    scene.add(model.group);model.group.position.y=.075;scene.updateMatrixWorld(true);
    const damage=createRallyDamage(scene,model);
    let t=0;
    model.onDamageSound=e=>events.push({...e,t});
    const drive={x:0,y:0,z:0,heading:0,speed:9,vx:0,vz:9};
    for(const [x,z,parts] of [[0,-2,['panel','plate']],[.85,2,['lens','plastic']]]){
      drive.z=t=0;events.length=0;
      damage.hit({x,z,strength:.32,drive});
      assert.equal(events.length,0);
      damage.reset();
      damage.hit({x,z,strength:.99,drive});
      assert.deepEqual(events.map(e=>e.part).sort(),parts);
      for(let i=1;i<=hz*3;i++){
        t=i/hz;drive.z=9*t;damage.update(1/hz,drive);
      }
      for(const part of parts){
        const hits=events.filter(e=>e.kind==='drop'&&e.part===part);
        assert.ok(hits.length>=2&&hits.length<=3);
        assert.ok(hits[0].t>.73&&hits[0].t<1.09);
        assert.ok(hits[0].strength>hits[1].strength);
        assert.ok(hits.every(e=>e.t<1.9));
      }
      damage.reset();
    }
    damage.dispose();model.dispose();
  }
});

test('impact layers remain bounded and expire on the audio clock even before onended',()=>{
  const {player,notes,ctx,sprite}=fixture();
  for(let i=0;i<12;i++){
    ctx.currentTime=i*.25;
    player.play(sprite,{kind:'car',strength:.91,pan:-.5});
    assert.ok(player.playing.size<=10);
  }
  assert.ok(!notes.some(n=>n.key==='lens'||n.key==='chips'));
  ctx.currentTime=5;
  player.play(sprite,{kind:'detach',part:'lens',strength:.95});
  player.play(sprite,{kind:'detach',part:'lens',strength:.95});
  assert.equal(notes.filter(n=>n.key==='lens').length,1);
  ctx.currentTime=6;
  const hit=debrisSound('plate',{x:2,z:0},5,0,{x:0,z:0,heading:0});
  player.play(sprite,hit);
  const last=notes.at(-1);
  assert.equal(last.key,'plate');assert.ok(last.pan>0);
  player.play(sprite,{...hit,surface:'sand'});
  assert.ok(notes.at(-1).amp<last.amp);
  const before=notes.length;
  player.play(sprite,{...hit,bounce:3});
  assert.equal(notes.length,before);
  player.reset();
  assert.equal(player.playing.size,0);
});

test('muted, paused and hidden FX do not play or queue debris and replay keeps wall pan',()=>{
  const {ctx,bus,sprite,notes}=fixture(),a=new EngineAudio();
  a.context=ctx;a.fxBus=bus;a.buffers.set('accident-foley',sprite);
  const event={kind:'drop',part:'plate',bounce:0,strength:.69};
  a.lastScene={running:false};a.damageSound(event);
  a.lastScene.running=true;a.hidden=true;a.damageSound(event);
  a.hidden=false;a.options.effectsVolume=0;a.damageSound(event);
  assert.equal(notes.length,0);
  a.options.effectsVolume=.8;a.damageSound(event);assert.equal(notes.length,1);
  const tape=new RallyTape(),drive={edgePan:-.52,edgeScrape:.45,edgeImpact:.7,edgeTouching:true,
    interpolated:()=>({x:0,z:0,transmission:{gear:1},edgeHitId:1})};
  tape.record(0,drive);
  drive.edgePan=.4;drive.edgeScrape=.05;
  assert.equal(tape.sample(0).edgePan,-.52);
  assert.equal(tape.sample(0).edgeScrape,.45);
});
