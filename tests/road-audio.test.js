import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roadFrame,tyreBed,Suspension,RoadPlayer} from '../src/road-audio.js';
import {roadCuts} from '../src/road-cuts.js';
import {drivingMix} from '../src/driving-audio-mix.js';
import {runtimeAudio} from '../scripts/package-mobile-web.mjs';

test('all tyre cuts fit the delivered WAV and the runtime keeps it',()=>{
  const source=file=>readFileSync(new URL('../src/'+file+'.js',import.meta.url),'utf8');
  assert.ok(runtimeAudio(source('audio'),source('music-library')).effects.includes('audio/magnific-v2/road-foley.wav'));
  const buf=readFileSync(new URL('../public/audio/magnific-v2/road-foley.wav',import.meta.url));
  const rate=buf.readUInt32LE(24);
  let end=-.03;
  for(const [start,length] of Object.values(roadCuts)){
    assert.ok(start-end>.025);
    end=start+length;
    assert.ok(end<=(buf.length-44)/(2*rate));
  }
});
test('sand, snow, wood and surface override agree in the live run and filmed pass',()=>{
  const car={rally:{contacts:[.1,.2,.3,.4]},road:{wood:false}};
  const surface=(base,stage,force=false)=>roadFrame(car,stage,base,{},force).surface;
  assert.equal(surface('dirt','sand'),'sand');
  assert.equal(surface('ice','snow'),'snow');
  assert.equal(surface('gravel','sand',true),'gravel');
  car.road.wood=true;
  const f=roadFrame(car,'sand','dirt',{});
  assert.equal(f.surface,'wood');
  assert.equal(f.wheelRR,.4);
  assert.equal(roadFrame({wood:true},'sand','dirt').surface,'wood');
  for(const state of [{rally:{roll:{}}},{rally:{sink:{}}},{recovering:true},{rollover:{}},{grounded:false}])
    assert.equal(roadFrame(state,'sand','dirt').grounded,false);
});
test('airborne and stationary tyres go silent on all surfaces',()=>{
  const keys=new Set();
  for(const surface of ['wood','snow','sand','ice','mud','dirt','gravel','asphalt','wet']){
    const s={surface,speed:23,slip:.8};
    keys.add(tyreBed(s).name);
    assert.equal(tyreBed({...s,speed:0}).level,0);
    assert.equal(tyreBed({...s,grounded:false}).level,0);
    if(surface!=='asphalt'&&surface!=='wet')assert.equal(drivingMix(s).tire,0);
  }
  assert.equal(keys.size,9);
  assert.equal(tyreBed({speed:17,surface:'asphalt',weather:'rain'}).name,'wet');
});
test('compression needs motion, never a held offset, and a landing plays once',()=>{
  for(const hz of [30,60,120]){
    const rack=new Suspension(),s={speed:23,grounded:true};
    assert.equal(rack.step(s,0),null);
    s.wheelFL=.064;
    assert.ok(rack.step(s,1/hz).pan<0);
    for(let i=2;i<=hz;i++)assert.equal(rack.step(s,i/hz),null);
    s.wheelRR=.09;
    assert.ok(rack.step(s,1+1/hz).pan>0);
    rack.step({grounded:false},1.2);
    s.landing=.61;
    assert.equal(rack.step(s,1.3).name,'compression');
    assert.equal(rack.step(s,1.4),null);
    assert.equal(rack.step({...s,landing:0,wheelFL:0},4),null);
  }
});
test('one steady loop changes surfaces, adds a kerb, then stops on a jump and resets on mute',()=>{
  const param=()=>({setTargetAtTime(v){this.value=v;}});
  const node=()=>({connect(){},disconnect(){}});
  const ctx={currentTime:0,createGain:()=>({...node(),gain:param()}),
    createBufferSource:()=>({...node(),playbackRate:param(),start(){},stop(){this.stopped=true;}}),
    createBiquadFilter:()=>({...node(),frequency:param(),Q:param()})};
  const player=new RoadPlayer(ctx,{}),s={speed:21,surface:'sand'};
  player.update({},s,true);
  const sand=player.voices.get('tyres');
  player.update({},s,true);
  assert.equal(player.voices.get('tyres'),sand);
  player.update({},{...s,surface:'wood',kerb:true},true);
  assert.ok(sand.source.stopped);
  assert.equal(player.voices.size,2);
  player.update({},{...s,grounded:false},true);
  assert.equal(player.voices.size,0);
  player.update({},{...s,grounded:false,splash:{age:.08,speed:16}},true);
  player.update({},{...s,grounded:false,splash:{age:.1,speed:16}},true);
  assert.equal(player.ones.size,1);
  player.update({},s,false);
  assert.equal(player.voices.size+player.ones.size,0);
});
