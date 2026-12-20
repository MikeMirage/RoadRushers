import {test} from 'node:test';
import assert from 'node:assert/strict';
import { CanvasTimeTrial } from '../src/time-attack-canvas.js';
import { workshopThumb } from '../src/workshop-thumbs.js';
import { CanvasGarage } from '../src/club-canvas-garage.js';
import { createTimeAttackSettings,TIME_ATTACK_EVENTS,timeAttackContext } from '../src/time-attack.js';
import { Circuit } from '../src/circuit.js';
import { bronzeGuide } from '../src/bronze-guide.js';
import { DriveModel } from '../src/physics.js';
import { FIXED_STEP } from '../src/timing.js';
import { TRACKS, VEHICLES, SURFACES } from '../src/game-catalog.js';
import { RaceSession, makeRaceTrack } from '../src/race.js';
import { loadCustomization } from '../src/vehicle-customization.js';

function installCanvas(t){
  const count={images:0,depth:0,thumbnails:0,sprites:[]},colors=new Set(),store=new Map();
  const method=(...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));};
  const canvas=tag=>{
    if(tag==='img')return {complete:true,naturalWidth:96,naturalHeight:192,width:96,height:192};
    const node={style:{},setAttribute(){},getContext(){return ctx;},addEventListener(){},remove(){},
      toDataURL(){return 'data:image/png;base64,'+(++count.thumbnails);}};
    const ctx=new Proxy({
      canvas:node,save(){count.depth++;},restore(){count.depth--;},
      createLinearGradient(...args){method(...args);return {addColorStop:method};},
      fill(){colors.add(this.fillStyle);},fillRect(...args){method(...args);colors.add(this.fillStyle);},
      drawImage(image,...args){assert.ok(image.width&&image.height);method(...args);if(image.src)count.sprites.push(image.src);else count.images++;},
    },{get:(target,key)=>target[key]??method});
    return node;
  };
  const globals={document:{createElement:canvas},Path2D:class{moveTo=method;lineTo=method;closePath=method;},
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
    ResizeObserver:class{observe(){} disconnect(){}},
    matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844};
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  return {count,colors,store};
}

test('the canvas fallback draws the six courses and ghosts without changing simulation data',t=>{
  const {count}=installCanvas(t);
  const world=new CanvasTimeTrial({append(){}});
  world.cameraRig.timeAttack=true;
  for(const event of TIME_ATTACK_EVENTS){
    const s=createTimeAttackSettings(event.id),track=new Circuit(s.track),car=new DriveModel(track,s.vehicle);
    const key=timeAttackContext(event.id,s,track).key;
    world.setVehicle(s.vehicle);world.build(track);world.resetDrivingEffects();world.cameraReady=false;
    const pose=Object.freeze({...car.interpolated(1)});
    world.ghost.update(bronzeGuide(event,track,key).ghost,.8,true);
    assert.ok(world.pace);
    world.update(FIXED_STEP,pose,'chase-high');
    world.ghost.update(null,1,false);
    world.update(FIXED_STEP,pose,'topdown');
    assert.equal(world.pace,null);
    assert.equal(timeAttackContext(event.id,s,track).key,key);
    assert.equal(count.depth,0);
  }
  assert.equal(count.images,12);
  assert.equal(count.sprites.length,TIME_ATTACK_EVENTS.length*3,'one ghost and two player views per course');
});

test('club duels, free races and practice use live poses and reuse their baked course',t=>{
  const {colors,count}=installCanvas(t);
  const world=new CanvasTimeTrial({append(){}});
  const {circuit}=makeRaceTrack(TRACKS[0]);
  world.setVehicle(VEHICLES[0]);
  world.build(circuit,'track','clear');
  assert.equal(world.course,null,'does not bake a hidden track at startup');
  for(const size of [2,4]){
    const race=new RaceSession(circuit,VEHICLES[0],{count:size,laps:1});
    race.step(FIXED_STEP,{steer:0,brake:0,throttle:1});
    const before=race.racers.map(r=>[r.drive.x,r.drive.z,r.drive.heading,r.tracker.absolute]);
    world.setRivals(race);world.setGhost(false);
    world.update(FIXED_STEP,race.player.drive.interpolated(.5),'chase-high',true,true,.5);
    for(const rival of race.rivals){
      assert.ok(colors.has(rival.color));
      assert.ok(count.sprites.includes(workshopThumb(rival.drive.vehicle.id,'top')));
    }
    assert.deepEqual(before,race.racers.map(r=>[r.drive.x,r.drive.z,r.drive.heading,r.tracker.absolute]));
    assert.equal(race.elapsed,FIXED_STEP);
    const course=world.course;
    world.update(FIXED_STEP,race.player.drive.interpolated(1),'topdown');
    assert.equal(course,world.course);
  }
  colors.clear();
  world.setRivals(null);world.setConditions('ice','clear');
  world.update(FIXED_STEP,new DriveModel(circuit,VEHICLES[0]).interpolated(1),'topdown');
  assert.ok(colors.has(SURFACES.ice.color));
  assert.equal(count.sprites.at(-1),workshopThumb(VEHICLES[0].id,'top'));
  assert.equal(count.depth,0);
});

test('2D workshop draws every model, restricts selection and shares saved paint with the track',async t=>{
  const {count,colors}=installCanvas(t);
  const garage=new CanvasGarage(()=>{}),host={appendChild(){},clientWidth:390,clientHeight:250};
  const [first,second,third]=[VEHICLES[0],VEHICLES.find(v=>v.id==='bambino'),VEHICLES[1]];
  const original=JSON.stringify(VEHICLES);
  for(const v of VEHICLES){
    colors.clear();
    assert.ok(await garage.thumbnail(v.id));
    assert.equal(await garage.thumbnail(v.id),workshopThumb(v.id));
    assert.equal(count.depth,0);
  }
  const firstImage=await garage.thumbnail(first.id);
  assert.equal(count.thumbnails,0,'cards use the prepared WebP, no synchronous canvas encoding');
  await garage.mount(host,first.id,{allowedIds:[first.id,second.id]});
  assert.equal(garage.neighbor(-1),first.id);
  assert.equal(garage.neighbor(1),second.id);
  await garage.select(third.id);
  assert.equal(garage.selectedId,first.id);
  garage.setView('customize');
  assert.ok(garage.customize({color:'#07ceed',glass:'#1616e0',glassOpacity:.35}));
  assert.ok(colors.has('#07ceed'),'the mask is tinted once');
  assert.equal(loadCustomization(first).color,'#07ceed');
  assert.equal(await garage.thumbnail(first.id),firstImage,'the studio paint leaves the collectible livery intact');
  await garage.select(second.id);
  assert.equal(garage.modelData.get(second.id).customization.color,second.color);
  garage.hide();
  assert.equal(garage.visible,false);
  const world=new CanvasTimeTrial({append(){}});
  world.setVehicle(first);
  assert.equal(world.clubPaint,'#07ceed');
  const {circuit}=makeRaceTrack(TRACKS[0]);
  world.build(circuit);world.update(FIXED_STEP,new DriveModel(circuit,first).interpolated(1),'topdown');
  assert.ok(count.sprites.some(url=>url.endsWith('-mask.webp')));
  world.cameraRig.timeAttack=true;
  world.vehicleModel.materials.paint.color.set('#ed7135');
  world.update(FIXED_STEP,new DriveModel(circuit,first).interpolated(1),'topdown');
  assert.ok(colors.has('#ed7135'));
  world.vehicleModel.materials.paint.color.set(first.color);
  assert.equal('#'+world.vehicleModel.materials.paint.color.getHexString(),first.color);
  assert.equal(JSON.stringify(VEHICLES),original);
  assert.equal(count.depth,0);
});
