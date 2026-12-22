import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {League} from '../src/league.js';
import {RaceDust,washCar} from '../src/car-wash.js';
import {dents,repairCar,showDents} from '../src/garage-repair.js';
import {createRallyDamage} from '../src/rally-car-damage.js';
import {buildVehicle} from '../src/vehicles.js';
import {VEHICLES} from '../src/game-catalog.js';

function setup(){
  const data=new Map();
  const storage={getItem:k=>data.get(k),setItem(k,v){if(this.full)throw Error('Quota');data.set(k,v);}};
  const league=new League(storage);
  league.transaction(s=>{s.credits=50;s.carDust={bambino:.31};});
  return {storage,league,track:new RaceDust(league)};
}
test('race strike survives reload and washing, parked shell resets without loose debris',async t=>{
  const {league,track,storage}=setup();
  const id='bambino',spec=VEHICLES.find(v=>v.id===id);
  const scene=new Scene(),race=buildVehicle(spec),bay=buildVehicle(spec,{quality:'garage'});
  t.after(()=>{race.dispose();bay.dispose();});
  track.attach(id,race);
  const damage=createRallyDamage(scene,race,()=>0);
  damage.hit({x:3,z:0,strength:.72,drive:{x:0,z:0,heading:0,speed:14}});
  assert.ok(track.flush());
  damage.dispose();
  const reloaded=new League(storage);
  await washCar(reloaded,id,reloaded.state.revision);
  const list=dents(reloaded.state,id);
  assert.equal(list.length,1);
  assert.equal(list[0].force,.72);
  const original=new Map();
  bay.bodyRig.traverse(m=>{if(m.isMesh)original.set(m,m.geometry);});
  showDents(scene,bay,list);
  assert.ok([...original].some(([m,g])=>m.geometry!==g));
  assert.equal(scene.children.length,0);
  await repairCar(reloaded,id,reloaded.state.revision);
  showDents(scene,bay,dents(reloaded.state,id));
  for(const [m,g] of original)assert.equal(m.geometry,g);
  assert.equal(new League(storage).state.credits,40);
});
test('no charge for loaners or duplicate repairs, dust stays separate',async()=>{
  const {league,track,storage}=setup(),model={},id='bambino';
  track.attach(id,model,false);
  assert.equal(model.onPanelHit,undefined);
  track.attach(id,model);
  for(const force of [.65,.8,.4])model.onPanelHit({x:.9,y:.4,z:.1,force});
  assert.ok(track.flush());
  assert.equal(dents(league.state,id)[0].force,.8);
  const rev=league.state.revision;
  storage.full=true;
  await assert.rejects(repairCar(league,id,rev));
  assert.equal(league.state.credits,50);
  storage.full=false;
  await repairCar(league,id,rev);
  await assert.rejects(repairCar(league,id,rev));
  assert.equal(league.state.credits,45);
  assert.equal(league.state.carDust[id],.31);
});

import {World} from '../src/world.js';
import {RallyInteraction} from '../src/rally-interaction.js';
for(const rally of [false,true])test('only shallow paint damage survives on the next grid, '+(rally?'rally':'circuit'),async t=>{
  const {league,track,storage}=setup(),id='bambino';
  const car=buildVehicle(VEHICLES.find(v=>v.id===id),{quality:'race',showPilot:true});
  const scene=new Scene(),reset=()=>{};
  const world=Object.assign(Object.create(World.prototype),{scene,vehicleModel:car,
    drivingLights:{reset},brakeEffects:{reset},circuit:{nearest:()=>({y:0})}});
  if(rally)world.rally=new RallyInteraction(scene,scene,world.circuit);
  t.after(()=>{world.rally?.dispose();car.dispose();});
  const original=new Map();
  car.bodyRig.traverse(m=>{if(m.isMesh)original.set(m,m.geometry);});
  const changed=()=>[...original].filter(([m,g])=>m.geometry!==g);
  track.attach(id,car);
  const damage=rally?world.rally.bindDamage(car):world.trackDamage();
  damage.hit({x:3,z:0,strength:1,drive:{x:0,z:0,heading:0,speed:25}});
  assert.equal(car.gridPanels.length,0,'replays retain their starting state');
  assert.ok(track.flush());
  const restored=new League(storage);
  const next=new RaceDust(restored);
  next.attach(id,car);
  world.resetDrivingEffects();
  assert.ok(changed().length);
  for(const [m,g] of changed()){
    assert.ok(m.material===car.materials.paint||m.material===car.materials.Esmalte);
    const a=m.geometry.attributes.position.array,b=g.attributes.position.array;
    for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<.03);
  }
  assert.equal(scene.children.length,0);
  const pos=changed()[0][0].geometry.attributes.position.array.slice();
  world.resetDrivingEffects(true);
  world.resetDrivingEffects();
  assert.deepEqual(changed()[0][0].geometry.attributes.position.array,pos);
  assert.equal(next.panels,next.initialPanels);
  next.attach(id,car,false);
  world.resetDrivingEffects();
  assert.equal(changed().length,0);
  await repairCar(restored,id,restored.state.revision);
  next.attach(id,car);world.resetDrivingEffects();
  assert.equal(changed().length,0);
});
