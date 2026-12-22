import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {RaceDust,dustDose,dustLevel,snowLevel,fineLevel,washCar,WASH_PRICE} from '../src/car-wash.js';
import {VEHICLES} from '../src/game-catalog.js';
import {buildVehicle} from '../src/vehicles.js';

const start=()=>{
  const items=new Map();
  const storage={getItem:k=>items.get(k),setItem(k,v){if(this.full)throw Error('Quota');items.set(k,v);}};
  const league=new League(storage);
  const track=new RaceDust(league);
  const vehicle={grounded:true,road:{progress:0},speed:20,slip:.1,rally:{type:'mud'}};
  const run=(id='coda',sec=30)=>{
    track.attach(id);
    for(let i=0;i<120*sec;i++)track.step(vehicle,1/120,{surface:'track',weather:'clear'});
    assert.ok(track.flush());
  };
  return {storage,league,track,run};
};

test('unmodified saves are clean, parked, jumping, sinking and recovering cars accumulate nothing',()=>{
  const {league}=start();
  assert.equal(dustLevel(league.state,'coda'),0);
  const car={speed:21,grounded:true};
  for(const state of [{speed:0},{grounded:false},{respawned:true},{rally:{roll:{}}},{rally:{sink:{}}}])
    assert.equal(dustDose({...car,...state},1,'mud','rain'),0);
  const dose=(surface,weather='clear',slip=0)=>dustDose({...car,slip},1,surface,weather);
  assert.ok(dose('mud')>dose('sand')&&dose('sand')>dose('asphalt'));
  assert.ok(dose('asphalt','rain')>dose('asphalt'));
  assert.ok(dose('gravel','clear',1)>dose('gravel'));
});

test('each garage slot retains its own dirt including over a second run, one wash costs 5 CR exactly once',async()=>{
  const {league,storage,run,track}=start();
  const initial=league.state.credits;
  run();
  const once=dustLevel(league.state,'coda'),rev=league.state.revision;
  track.flush();assert.equal(league.state.revision,rev);
  run('coda',1);
  assert.ok(dustLevel(league.state,'coda')>once);
  run('bambino',2);
  const other=dustLevel(league.state,'bambino');
  const restored=new League(storage);
  assert.equal(restored.state.credits,initial);
  assert.equal(dustLevel(restored.state,'coda'),dustLevel(league.state,'coda'));
  const quote=restored.state.revision;
  const actions=await Promise.allSettled([washCar(restored,'coda',quote),washCar(restored,'coda',quote)]);
  assert.equal(actions.filter(x=>x.status==='fulfilled').length,1);
  const clean=new League(storage);
  assert.equal(clean.state.credits,initial-5);
  assert.equal(clean.state.ledger.at(-1).credits,-5);
  assert.equal(clean.state.ledger.at(-1).part,'wash');
  assert.equal(clean.state.ledger.at(-1).vehicleId,'coda');
  assert.equal(dustLevel(clean.state,'coda'),0);
  assert.equal(dustLevel(clean.state,'bambino'),other);
  await assert.rejects(washCar(clean,'coda',clean.state.revision));
  assert.equal(clean.state.credits,initial-5);
});

test('snow packs the rolling band and floor, survives a reload and rinses with the same paid wash',async t=>{
  const {league,storage,track}=start();
  const car=buildVehicle(VEHICLES.find(v=>v.id==='coda'));
  t.after(()=>car.dispose());
  const drive={speed:20,grounded:true,road:{},rally:{type:'snow',snow:{ice:0}}};
  const tick=()=>track.step(drive,1/120,{surface:'track',weather:'snow'});
  track.attach('coda',car,false);
  for(let i=0;i<600;i++)tick();
  assert.ok(track.snow>.1&&track.flush());
  assert.equal(dustLevel(league.state,'coda'),0);
  track.attach('coda',car);
  assert.equal(track.snow,0);
  const initial=league.state.credits;
  for(let i=0;i<600;i++)tick();
  const snow=track.snow;
  drive.rally.snow.ice=1;
  for(let i=0;i<600;i++)tick();
  assert.ok(track.snow>snow&&track.snow<1.3*snow);
  for(const wheel of car.wheelSlots){
    const bands=wheel.tire.geometry.getAttribute('snowBand');
    assert.ok(bands.array.some(v=>v>120)&&bands.array.some(v=>v===0));
  }
  for(const mat of [car.materials.rubber,car.materials.Bastidor,car.materials.paint]){
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.uSnow.value,track.snow);
  }
  assert.ok(track.flush());
  const restored=new League(storage);
  assert.ok(snowLevel(restored.state,'coda')>snow);
  assert.equal(snowLevel(restored.state,'bambino'),0);
  await washCar(restored,'coda',restored.state.revision);
  assert.equal(restored.state.credits,initial-5);
  assert.equal(restored.state.carSnow.coda,undefined);
  assert.equal(dustLevel(restored.state,'coda'),0);
});

test('insufficient funds, unowned car, stale tabs and storage failures cannot charge or clean',async()=>{
  const {league,storage,run}=start();
  run('coda',4);
  const stale=new League(storage);
  league.transaction(s=>{s.credits=WASH_PRICE-1;});
  for(const [l,id] of [[stale,'coda'],[league,'coda'],[league,'unknown']])
    await assert.rejects(washCar(l,id,l.state.revision));
  league.transaction(s=>{s.credits=WASH_PRICE;});
  const prior=storage.getItem(LEAGUE_KEY);
  storage.full=true;
  await assert.rejects(washCar(league,'coda',league.state.revision));
  assert.equal(JSON.stringify(league.state),prior);
  assert.equal(storage.getItem(LEAGUE_KEY),prior);
  storage.full=false;
  await washCar(league,'coda',league.state.revision);
  assert.equal(league.state.credits,0);
});

test('a dirt update cannot change race settlement, unlocks or the cost of parts',()=>{
  const {league,run}=start();
  const a=league.begin('quick','coda',{mode:'race',trackId:'world-sahara',count:4,laps:1});
  const prior=structuredClone(league.state);
  run('coda',12);
  assert.deepEqual(league.state.pending,prior.pending);
  for(const k of ['ledger','credits','levels','owned','carStyle','finishes'])assert.deepEqual(league.state[k],prior[k]);
  const receipt=league.settle(a.id,{complete:true,lapTimes:[42],position:2,racers:[]});
  assert.ok(receipt);assert.ok(dustLevel(league.state,'coda')>0);
});

test('actual body paint accepts a persistent dust uniform for race and garage, never a shared rival',()=>{
  const car=VEHICLES.find(v=>v.id==='coda');
  for(const quality of ['race','garage','rival']){
    const model=buildVehicle(car,{quality});
    const fake={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
    model.materials.paint.onBeforeCompile(fake);
    assert.equal(fake.uniforms.uDust.value,0);
    model.setDust(.76);
    assert.equal(fake.uniforms.uDust.value,quality==='rival'?0:.76);
    model.setDust(0);assert.equal(fake.uniforms.uDust.value,0);
    model.dispose();
  }
});

import * as T from 'three';
import {floorDirt,footprint} from '../studio/p2/floor-dirt.js';

test('garage decal follows all four real wheel pivots, is gone on a different clean slot, and clears after washing',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'document');
  const mock=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>({getContext:()=>mock})}});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'document',original);else delete globalThis.document;});
  const stage=new T.Group(),root=new T.Group();
  const wheels=[];
  for(const s of [-1,1])for(const front of [false,true]){
    const pivot=new T.Group();pivot.position.set(s*.8,.3,front?1.3:-1.1);
    root.add(pivot);wheels.push({pivot,s,front});
  }
  const car={root,wheels,opt:{id:'apex'}};
  const dirt=floorDirt(stage);
  assert.equal(dirt.update(car,0,false),false);
  assert.equal(stage.children.length,0);
  assert.equal(dirt.update(car,.9,false),true);
  const [mesh]=stage.children;
  assert.ok(mesh.visible);
  const version=mesh.material.map.version;
  assert.ok(Math.abs(mesh.position.z-.1)<1e-6);
  assert.equal(dirt.update(car,.9,false),false);
  root.rotation.y=Math.PI/2;root.position.x=4;
  assert.ok(dirt.update(car,.9,true));
  assert.ok(Math.abs(mesh.position.x-4.1)<1e-6);
  assert.equal(mesh.material.map.version,version);
  assert.ok(dirt.update({...car,opt:{id:'julia'}},0,false));
  assert.equal(mesh.visible,false);
  assert.ok(dirt.update(car,.9,false));assert.equal(mesh.material.map.version,version);
  assert.ok(dirt.update(null,.9,true));assert.equal(mesh.visible,false);
  assert.ok(dirt.update(car,.9,false));assert.ok(dirt.update(car,0,false));
  assert.equal(mesh.visible,false);assert.equal(stage.children.length,1);
  dirt.dispose();assert.equal(stage.children.length,0);
});

test('the garage footprint fits every catalogue vehicle without altering its geometry',()=>{
  const points=Array.from({length:4},()=>new T.Vector3()),mesh=new T.Group();
  for(const vehicle of VEHICLES){
    const car=buildVehicle(vehicle,{quality:'garage'});
    assert.ok(footprint(car.serviceCar,mesh,points),vehicle.id);
    assert.ok(mesh.scale.x>1&&mesh.scale.z>2,vehicle.id);
    car.dispose();
  }
});

test('dry roads dull the paint without mud, persist per car and rinse in one wash',async t=>{
  const {league,storage,track}=start();
  const vehicle={grounded:true,road:{progress:0},speed:20,circuit:{surfaceAt:(_,surface)=>surface}};
  const model=buildVehicle(VEHICLES.find(v=>v.id==='coda'));
  t.after(()=>model.dispose());
  track.attach('coda',model);
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  model.materials.paint.onBeforeCompile(shader);
  for(let i=0;i<600;i++)track.step(vehicle,1/60,{surface:'asphalt',weather:'clear'});
  assert.ok(track.fine>0);
  assert.equal(shader.uniforms.uFineDust.value,track.level);
  assert.equal(shader.uniforms.uDust.value,0);
  assert.ok(track.flush());
  const restored=new League(storage);
  assert.equal(fineLevel(restored.state,'coda'),dustLevel(restored.state,'coda'));
  assert.equal(fineLevel(restored.state,'bambino'),0);
  const mixed=new RaceDust(restored);
  mixed.attach('coda',model);
  mixed.step(vehicle,1/60,{surface:'mud',weather:'rain'});
  assert.ok(shader.uniforms.uDust.value>0&&mixed.fine>0);
  assert.ok(mixed.flush());
  const balance=restored.state.credits;
  await washCar(restored,'coda',restored.state.revision);
  assert.equal(restored.state.credits,balance-WASH_PRICE);
  assert.equal(restored.state.carFineDust.coda,undefined);
  mixed.step(vehicle,1/60,{surface:'mud',weather:'rain'});
  assert.equal(mixed.flush(),false);
  assert.equal(dustLevel(restored.state,'coda'),0);
});
