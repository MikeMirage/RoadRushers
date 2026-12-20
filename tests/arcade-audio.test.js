import test from 'node:test';
import assert from 'node:assert/strict';
import {arcadeSample,menuCue} from '../src/arcade-fx.js';
import {finishCall,RaceRadio} from '../src/race-calls.js';
import {lines} from '../src/announcer-lines.js';
import {EngineAudio} from '../src/audio.js';
import {normalizePreferences} from '../src/preferences.js';

test('routing, dismissal, purchase and steering avoid generic click duplication',()=>{
  const cue=(dataset={},blocked=false)=>menuCue({id:'',dataset,closest:()=>blocked,matches:()=>false});
  assert.equal(cue({result:'hub'}),'back');
  assert.equal(cue({openDriver:''}),'open');
  assert.equal(cue({shop:'install'}),'confirm');
  assert.equal(cue({},true),undefined);
  assert.equal(menuCue({disabled:true}),undefined);
});
test('short stereo-safe mono transients have a finite signal and a bounded peak',()=>{
  for(const kind of ['open','back','switch','select','confirm','navigate','lights','horn','finish','victory','confetti','slide']){
    const samples=arcadeSample(48000,kind);
    assert.ok(samples.length<57600&&samples.some(s=>Math.abs(s)>.04),kind);
    assert.ok(samples.every(s=>Number.isFinite(s)&&Math.abs(s)<=1),kind);
  }
});
test('radio only announces a close loss with an actual gap to P1',()=>{
  const race={field:4,position:2,winner:30,elapsed:30.95};
  assert.equal(finishCall(race),'close');
  assert.equal(finishCall({...race,winner:null}),'second');
  assert.equal(finishCall({...race,elapsed:31}),'second');
  assert.equal(finishCall({...race,position:3}),'third');
  assert.equal(finishCall({...race,qualifying:true}),'finish');
  assert.equal(finishCall({...race,position:1,field:2}),'win');
  assert.equal(finishCall(),'finish');
});
test('race calls respond once, with space between a heavy hit, last lap and final approach',()=>{
  const radio=new RaceRadio({}),heard=[];
  radio.say=k=>heard.push(k);
  const player={tracker:{completed:1,absolute:1.02},drive:{wear:{total:0}}};
  const run=elapsed=>radio.update({elapsed,lapCount:2,player});
  run(20);player.drive.wear.total=.3;run(21);run(30);
  player.drive.wear.total=.9;run(31);
  player.tracker.absolute=1.88;run(32);run(40);run(50);
  assert.deepEqual(heard,['last','damage','almost']);
});
test('countdown clips play exactly once each, voice mute is independent of effects and stop cancels playback',()=>{
  const a=new EngineAudio(),heard=[];let stopped=0;
  const voice={connect(){},start(t,o,d){heard.push([o,d]);},stop(){stopped++;}};
  a.context={currentTime:0,createBufferSource:()=>voice};a.voiceBus={};a.radio.buffer={};
  a.options=normalizePreferences({effectsVolume:0});
  for(const step of [3,2,1,0])a.countdown(step);
  a.radio.stop();assert.equal(stopped,4);
  a.options.voiceVolume=0;a.countdown(3);
  a.hidden=true;a.options.voiceVolume=1;a.countdown(2);
  assert.deepEqual(heard,[lines.three,lines.two,lines.one,lines.go]);
});
