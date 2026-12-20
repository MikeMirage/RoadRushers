import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {mechanics} from '../studio/p2/dynamics.js';
import {defaultState} from '../studio/p2/panel.js';

test('studio Evo plays its mirror at takeoff, first landing and rebound at either render rate',()=>{
  for(const rate of [30,120]){
    const car=buildCar('apex'),rig=mechanics(car),state=defaultState(car);
    const events=[];
    let t=0;
    rig.apply({...state,damage:34,detach:28},false,e=>events.push({...e,t}));
    for(let tick=1;tick<=2*rate;tick++){
      t=tick/rate;
      rig.step(state,1/rate,t);
    }
    assert.deepEqual(events.map(e=>e.kind),['detach','drop','drop']);
    assert.ok(events.every(e=>e.part==='plastic'));
    assert.ok(Math.abs(events[1].t-.79/1.38)<=1/rate);
    assert.ok(Math.abs(events[2].t-1/1.38)<=1/rate);
    assert.ok(events[2].strength<events[1].strength);
  }
});
test('restoration, unarmed sliders and cancelling in flight are silent',()=>{
  const car=buildCar('raptor'),rig=mechanics(car),state=defaultState(car);
  const broken={...state,detach:100,damage:72},events=[];
  const listen=e=>events.push(e);
  const wait=()=>{for(let i=1;i<=60;i++)rig.step(state,1/60,i/60);};
  rig.apply(broken,true,listen);wait();
  rig.apply(state);rig.apply(broken);wait();
  assert.deepEqual(events,[]);
  rig.apply(state);rig.apply(broken,false,listen);
  assert.ok(events.length>0);
  rig.apply(state);wait();
  assert.ok(events.every(e=>e.kind==='detach'));
});
