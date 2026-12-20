import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EngineAudio,screenFilm} from '../src/audio.js';
import {toolCuts} from '../src/tool-cuts.js';
import {toolCues,ToolPlayer} from '../src/tool-audio.js';
import {GarageView} from '../src/garage.js';
import {jobs,pitService,serviceDuration,serviceFor} from '../src/team-service.js';
import {buildVehicle} from '../src/vehicles.js';
import {VEHICLES} from '../src/game-catalog.js';
import {revMotor} from '../src/upgrade-show.js';
import {powertrains} from '../src/powertrain.js';
import {runtimeAudio} from '../scripts/package-mobile-web.mjs';

function fixture(){
  const notes=[],bus={},bank={};
  const param=()=>({
    set value(v){assert.ok(Number.isFinite(v));this.last=v;},
    setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},
    linearRampToValueAtTime(v){this.value=v;},cancelScheduledValues(){}
  });
  const node=()=>({connect(to){this.to=to;},disconnect(){this.to=null;}});
  const ctx={state:'running',currentTime:0,sampleRate:24000,
    createBuffer(ch,n){const data=new Float32Array(n);return {getChannelData:()=>data};},
    createGain:()=>({...node(),gain:param()}),
    createStereoPanner:()=>({...node(),pan:param()}),
    createBufferSource:()=>({...node(),playbackRate:param(),
      start(time,offset,length){
        if(this.buffer===bank){
          const cut=Object.entries(toolCuts).find(([, [at,d]])=>Math.abs(at+d-offset-length)<1e-5);
          assert.ok(cut&&offset>=cut[1][0]&&length>0);
          this.key=cut[0];this.offset=offset;this.end=time+length/this.playbackRate.last;
        }
        this.at=time;notes.push(this);
      },
      stop(t){this.stopped=t;}
    })
  };
  bus.gain=param();
  return {notes,ctx,bus,bank};
}

test('mobile keeps one guarded PCM tool bank with a non-silent region per cut',()=>{
  const js=name=>readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
  const path='audio/magnific-v2/tool-foley.wav';
  assert.ok(runtimeAudio(js('audio'),js('music-library')).effects.includes(path));
  const data=readFileSync(new URL('../public/'+path,import.meta.url));
  assert.deepEqual([data.readUInt16LE(22),data.readUInt32LE(24),data.readUInt16LE(34)],[1,24000,16]);
  let end=-.025;
  for(const [at,d] of Object.values(toolCuts)){
    assert.ok(at-end>.024);
    end=at+d;
    assert.ok(end<=(data.length-44)/48000);
    assert.ok(data.subarray(44+Math.round(48000*at),44+Math.round(48000*end)).some(b=>b));
  }
});

test('all workshops use the visual clock at 24, 60 and 120 Hz, including double-speed upgrades',()=>{
  const model=buildVehicle(VEHICLES.find(v=>v.id==='coda'),{quality:'garage'});
  const car=model.serviceCar;
  const used=new Set();
  try{
    for(const job of [...Object.keys(jobs),'gears','suspension']){
      const service=pitService({paint:'#ed3547',accent:'#274052',foil:'#ffffff'},car.opt,job,car);
      try{
        for(const speed of ['engine','gears','tool','suspension'].includes(job)?[1,2]:[1]){
          const cues=toolCues(service,speed===2);
          if(job==='wash'){assert.equal(cues.length,0);continue;}
          assert.ok(cues.length>=4,job);
          for(const hz of [24,60,120]){
            const {ctx,bank,bus,notes}=fixture(),player=new ToolPlayer(ctx,bus);
            for(let frame=0;frame<=Math.ceil(hz*serviceDuration/speed);frame++){
              ctx.currentTime=frame/hz;
              for(const v of player.active)if(v.source.end<=ctx.currentTime)v.source.onended();
              player.step(bank,service,ctx.currentTime*speed,1,speed);
              assert.ok(player.active.size<=6,job);
              for(const v of player.active)assert.equal(v.panner.to,bus);
            }
            assert.equal(notes.length,cues.length,job);
            notes.forEach((n,index)=>{
              const [at,name]=cues[index];
              used.add(name);assert.equal(n.key,name);
              assert.ok(Math.abs(n.at-at/speed)<1/hz+1e-6,job);
              assert.ok(n.playbackRate.last<1.3&&n.end<serviceDuration/speed,job);
              assert.equal(n.to,null);
            });
            assert.equal(player.active.size,0);
          }
        }
      }finally{service.dispose();}
    }
    assert.deepEqual([...used].sort(),Object.keys(toolCuts).sort());
  }finally{model.dispose();}
});

test('paint uses four passes and the wheel gun pauses while the crew carry tyres',()=>{
  for(const key of ['color','secondary','skin'])assert.equal(serviceFor({},{[key]:1},key),'paint');
  assert.equal(serviceFor({},{},'rimColor'),'rims');
  const paint=toolCues({job:'paint',fitAt:2.55});
  assert.deepEqual(paint.map(c=>c[1]).filter(k=>['fan','mist'].includes(k)),['fan','mist','fan','mist']);
  for(const job of ['tool','rims','brakes']){
    const changes=toolCues({job,fitAt:3.51}).filter(c=>['driver','torque','loosen','spin'].includes(c[1]));
    assert.ok(changes.some(c=>c[0]<1.31)&&changes.some(c=>c[0]>3.51));
    assert.ok(changes.every(c=>c[0]<1.31||c[0]>=3.51||job==='brakes'&&c[0]>1.99&&c[0]<2.91));
  }
});

test('late loads, camera changes, skips, cinema and mute leave no stale tool sounds',()=>{
  const {ctx,bank,bus,notes}=fixture(),audio=new EngineAudio(),paint={job:'paint',fitAt:2.55};
  audio.context=ctx;audio.fxBus=bus;
  for(const name of ['master','engineBus','ambientBus','uiBus'])audio[name]=ctx.createGain();
  audio.toolStep(paint,1.22);
  audio.buffers.set('tool-foley',bank);
  try{screenFilm(true);audio.toolStep(paint,1.22);}finally{screenFilm(false);}
  assert.equal(notes.length,0);
  audio.toolStep(paint,1.22,1);
  assert.deepEqual(notes.map(n=>n.key),['fan']);
  const voice=[...audio.toolPlayer.active][0];
  assert.ok(voice.panner.pan.last<0&&voice.source.offset>toolCuts.fan[0]+.2);
  audio.toolStep(paint,1.22,-1);
  assert.ok(voice.panner.pan.last>0);
  assert.equal(notes.length,1);
  const view=Object.create(GarageView.prototype);
  view.service={dispose(){}};
  view.onToolSound=s=>audio.toolStep(s);
  view.finishService();view.finishService();
  assert.ok(notes[0].stopped<=.021);
  for(const key of ['hidden','effectsVolume','masterVolume','soundEnabled']){
    audio.toolStep(paint,1.22);
    const before=notes.length;
    if(key==='hidden')audio.setHidden(true);else audio.setOptions({[key]:key==='soundEnabled'?false:0});
    audio.toolStep(paint,2.49);
    assert.equal(notes.length,before);
    assert.equal(audio.toolPlayer.active.size,0);
    if(key==='hidden')audio.setHidden(false);else audio.setOptions({[key]:key==='soundEnabled'?true:1});
  }
});

test('upgrade rev schedules finite motor parameters for the whole catalogue and stops on skip',()=>{
  const {ctx,notes,bus}=fixture();
  const audio={context:ctx,enabled:true,engineBus:bus,options:{engineVolume:1,masterVolume:1}};
  for(const model of Object.keys(powertrains)){
    const stop=revMotor(audio,{slot:{model},kit:{}});
    const source=notes.at(-1);
    assert.equal(source.to.to,bus);
    assert.equal(source.stopped,.8);
    assert.ok(source.buffer.getChannelData(0).every(Number.isFinite));
    stop();assert.equal(source.stopped,.025);
  }
  audio.options.engineVolume=0;
  assert.equal(revMotor(audio,{slot:{model:'apex'},kit:{}}),undefined);
  assert.equal(notes.length,Object.keys(powertrains).length);
});
