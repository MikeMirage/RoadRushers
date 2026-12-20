import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';
import {motorLoops} from '../src/engine-voice.js';

for(const [id,length,wb,h,motor,gears,pipes,lamp,detail] of [
 ['munich',4784,2830,1437,'V8',6,4,'Óptica de doble aro','Riñón cromado'],
 ['crown',4977,2947,1437,'V8 SC',6,4,'Portaluz lateral','Marco de hoja vertical'],
 ['boxer-s',4415,2540,1440,'F4 T',6,1,'Faro lobulado','Pilar en puente'],
 ['fiera',4713,2835,1436,'V8 SC',8,4,'Máscara en J','Tulipa de gancho'],
]){
  test(id+' wheelbase, doors, characteristic front and rear fittings, stock exhaust',()=>{
    const spec=VEHICLES.find(v=>v.id===id).powertrain;
    assert.equal(voicing(id).powertrain,spec);
    assert.equal(spec.engine,motor);
    assert.equal(spec.gears,gears);
    for(const service of [false,true]){
      const {opt:o,root,lights,stops}=buildCar(id,{batch:false,service});
      const count=n=>root.getObjectsByProperty('name',n).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,h]);
      assert.equal(count('Tirador'),4);
      assert.equal(count(lamp),2);
      assert.equal(count(detail),2);
      assert.equal(count('Cola de escape'),pipes);
      assert.equal(stops.length,3);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(lights.filter(l=>l.amplitude===.28).length,0);
    }
  });
}
test('belt-driven supercharger is in the intake and follows the engine without a turbo release',()=>{
  const ctx={sampleRate:44100,createBuffer(_,n){
    const data=new Float32Array(n);
    return {getChannelData:()=>data};
  }};
  for(const id of ['crown','fiera']){
    const {signature:s}=voicing(id);
    assert.equal(s.blower,true);
    assert.equal(s.boost,0);
    const hot=motorLoops(ctx,s),cold=motorLoops(ctx,{...s,blower:false});
    assert.deepEqual(hot[0].getChannelData(0),cold[0].getChannelData(0));
    const a=hot[1].getChannelData(0),b=cold[1].getChannelData(0);
    assert.ok(a.reduce((e,x,i)=>e+(x-b[i])**2,0)/a.length>.0001);
  }
  assert.equal(voicing('munich').signature.blower,false);
});
