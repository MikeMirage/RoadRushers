import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelDynamics, withWheelMotion } from '../studio/p2/wheel-motion.js';
import { customCar, validateKit } from '../studio/p2/fitment.js';
import { VEHICLES } from '../src/game-catalog.js';
import { buildVehicle } from '../src/vehicles.js';

function advance(controller,count,speed,brake=false,benchStop=false){
  for(let i=0;i<count;i++)controller.step({dt:1/60,speed,brake,benchStop});
  return {...controller.state};
}

test('shutter follows angular speed in both directions and never heats stationary brakes',()=>{
  const m=wheelDynamics(.4);
  assert.deepEqual(advance(m,120,0,true),{exposure:0,front:0,rear:0});
  const slow=advance(m,60,30),fast=advance(m,60,120),reverse=advance(m,60,-120);
  assert.ok(slow.exposure>0&&slow.exposure<fast.exposure);
  assert.ok(Math.abs(fast.exposure-reverse.exposure)<1e-6);
  assert.equal(reverse.front,0);
  assert.equal(advance(m,90,0).exposure,0);
  assert.ok(advance(wheelDynamics(.35),60,120).exposure>fast.exposure);
});

test('brake heat has inertia, stronger front bias, cooling at rest and frozen time when paused',()=>{
  const m=wheelDynamics(.33);
  advance(m,90,120);
  const initial=advance(m,1,115,true),hot=advance(m,50,86,true);
  assert.ok(initial.front>0&&initial.front<hot.front);
  assert.ok(hot.front>.55&&hot.front>hot.rear&&hot.rear>0);
  m.step({dt:0,speed:0,brake:true});
  assert.deepEqual(m.state,hot);
  const parked=advance(m,30,0,true);
  assert.ok(parked.front>0&&parked.exposure===0);
  const cooling=advance(m,120,0,true);
  assert.ok(cooling.front>0&&cooling.front<parked.front);
  assert.deepEqual(advance(m,1100,0),{front:0,rear:0,exposure:0});
});

test('P2 hard stop releases rolling blur while the speed slider stays at its selected speed',()=>{
  const m=wheelDynamics(.4);
  advance(m,60,128);
  const paused=advance(m,50,128,true,true);
  assert.ok(paused.front>.45&&paused.exposure===0);
  const released=advance(m,60,128);
  assert.ok(released.front<paused.front&&released.exposure>0);
});

test('all chassis share the exposure mesh per car, leave the spare alone and release all effects',()=>{
  for(const [index,id] of ['apex','stratos','velo','raptor','c7-sport','s15','c992'].entries()){
    const i=index%4;
    const car=customCar(id,validateKit(id,{tires:i,rims:i,brakes:i,lettering:1}));
    const motion=withWheelMotion(car,car.power.mount());
    const find=()=>car.root.getObjectsByProperty('name','Exposición de rueda');
    assert.equal(find().length,0);
    for(let i=0;i<60;i++)motion.update({dt:1/60,speed:90,brake:true});
    const films=find();
    assert.equal(films.length,4);
    assert.equal(new Set(films.map(o=>o.geometry)).size,1);
    assert.equal(new Set(films.map(o=>o.material)).size,2);
    for(const {spin,front} of car.wheels){
      const layer=spin.getObjectByName('Exposición de rueda');
      assert.equal(layer.material.uniforms.uHeat.value,front?motion.state.front:motion.state.rear);
      assert.ok(layer.geometry.attributes.position.array.every(Number.isFinite));
    }
    assert.ok(!car.body.getObjectByName('Exposición de rueda'));
    let releases=0;
    films[0].geometry.addEventListener('dispose',()=>releases++);
    motion.dispose();motion.dispose();
    assert.equal(releases,1);
    assert.equal(find().length,0);
    car.root.traverse(o=>o.geometry?.dispose());
    Object.values(car.materials).forEach(m=>m.dispose());
  }
});

test('game drive state reaches all four hub pivots without altering handling',()=>{
  for(const id of ['coda','apex','stratos','velo']){
    const model=buildVehicle(VEHICLES.find(v=>v.id===id));
    const rest=model.wheels.map(w=>w.rotation.x);
    model.power.update({dt:.04,speed:81,brake:true});
    assert.equal(model.group.getObjectsByProperty('name','Exposición de rueda').length,4);
    assert.deepEqual(model.wheels.map(w=>w.rotation.x),rest);
    model.dispose();
  }
});

