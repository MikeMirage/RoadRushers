import test from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {VEHICLES} from '../src/config.js';
import {RaceSession} from '../src/race.js';
import {createDrive,scoringProgress} from '../src/rally-drive.js';
import {bankHeight,stageType,updateStageNotice} from '../src/rally-stage.js';
import {trackCurbs,onCurb,trackStructures} from '../src/road-geometry.js';
import {activeCircuitDressing} from '../src/circuit-dressing.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {disposeSceneGroup} from '../src/basic-scene.js';
import {playgroundTracks,resolvePlayground} from '../src/playground.js';
import {readDrivingInput} from '../src/input.js';
import {TapSteering} from '../src/time-attack-driving.js';
import {FIXED_STEP} from '../src/timing.js';

const tracks=playgroundTracks();
const circuit=(trackId,width='original')=>new Circuit(resolvePlayground({trackId,width,theme:'grass'},tracks).settings.track);
const stationary=car=>car.step(1/120,0,'track','clear','normal',false,0);
function put(car,c,u,lateral){
  const p=c.at(u,lateral);
  Object.assign(car,{x:p.x,y:p.y,z:p.z,heading:p.heading,vx:0,vz:0,speed:0});
}
const surfaces=[['world-sahara','sand'],['world-norway','snow'],['world-reunion','mud']];
for(const [id,type] of surfaces){
  test(id+' uses continuous terrain on original and wider layouts, irrespective of circuit dressing',()=>{
    for(const width of ['original',14]){
      const c=circuit(id,width);
      assert.equal(stageType(c.config),type);
      assert.equal(activeCircuitDressing(c),null);
      assert.equal(trackCurbs(c).children.length,0);
      assert.equal(trackStructures(c).children.length,0);
      const scenery=buildVenueBackdrop(c);
      assert.ok(!scenery.getObjectByName('venue-driving-line'));
      const land=scenery.getObjectByName('rally-terrain');
      assert.equal(land.material.name,'open-'+type);
      const trail=land.geometry.getAttribute('aTrail');
      assert.equal(trail.count,land.geometry.getAttribute('position').count);
      assert.ok(trail.array.every(Number.isFinite));
      assert.ok(trail.array.some((v,i)=>i%3===2&&v< -2));
      assert.ok(trail.array.some((v,i)=>i%3===2&&v>4));
      disposeSceneGroup(scenery);
    }
  });
  test(id+' has no wall and grants three uninterrupted seconds on either side',()=>{
    const c=circuit(id,14),u=.025,half=c.widthAt(u)/2;
    for(const sign of [-1,1]){
      const car=createDrive(c,VEHICLES[0]);
      car.reset(c,u,sign*(half-.32));
      const {normal}=c.at(u);
      car.vx=sign*normal.x*13;car.vz=sign*normal.z*13;
      for(let i=0;i<12;i++)stationary(car);
      assert.ok(car.road.distance>half);
      assert.equal(car.edgeHitId,0);
      assert.equal(onCurb(car),false);
      const last=scoringProgress(car);
      assert.ok(car.rally.offTime>0);
      put(car,c,u+.006,sign*(half+.8));
      for(let i=0;i<158;i++)stationary(car);
      assert.equal(scoringProgress(car),last);
      put(car,c,u+.006,sign*(half-1));
      stationary(car);
      assert.equal(car.rally.offTime,0);
      assert.equal(car.rally.penaltyTotal,0);
      const saved=scoringProgress(car);
      put(car,c,u+.009,sign*(half+1));
      for(let i=0;i<360;i++)stationary(car);
      assert.equal(car.recoveries,0);
      assert.ok(Math.abs(car.rally.offTime-3)<1e-8);
      stationary(car);
      assert.equal(car.rally.respawn,true);
      assert.equal(car.recoveries,1);
      assert.ok(Math.abs(car.road.progress-saved)<.0001);
      assert.ok(car.road.distance<.01);
      assert.equal(car.rally.penaltyLeft,3);
      assert.equal(car.interpolated(.5).y,car.road.y,'reset at bed height');
      assert.ok(car.road.y<c.at(saved).y-.07);
      for(let i=0;i<360;i++)car.step(1/120,1,'track','clear','normal');
      assert.equal(car.speed,0);
      assert.equal(car.rally.penaltyLeft,0);
      assert.equal(car.rally.penaltyTotal,3);
      assert.equal(car.rally.respawn,false);
      car.step(1/120,0,'track','clear','normal');
      assert.ok(car.speed>0);
      car.reset(c);
      assert.equal(car.rally.penaltyTotal,0);
    }
  });
}

test('rally rules are selected by venue, never by a painted surface or weather',()=>{
  assert.equal(stageType({id:'world-grandprix',weather:'snow',surface:'mud'}),null);
  assert.equal(stageType({id:'custom',editorEnvironment:{theme:'sahara'}}),'sand');
  assert.equal(stageType({raceBaseConfig:{editorEnvironment:{theme:'norway'}}}),'snow');
  const c=circuit('puerto'),car=createDrive(c,VEHICLES[0]);
  assert.equal(car.rally,undefined);
  car.reset(c,.03,c.widthAt(.03)*.5+1);stationary(car);
  assert.ok(car.road.distance<c.widthAt(.03)*.5);
});

test('a contact race keeps the clock running exactly once during recovery and leaves rivals driving',()=>{
  const c=circuit('world-sahara',14);
  const race=new RaceSession(c,VEHICLES[0],{count:2,laps:1,interaction:'contact'});
  const car=race.player.drive;
  put(car,c,car.road.progress,8.25);
  for(let i=0;i<361;i++)race.step(1/120,{steer:0,brake:false,throttle:0},'track','clear','normal');
  assert.equal(car.rally.penaltyLeft,3);
  const t=race.elapsed,d=race.rivals[0].drive.distance;
  for(let i=0;i<360;i++)race.step(1/120,{steer:0,brake:false},'track','clear','normal');
  assert.ok(Math.abs(race.elapsed-t-3)<1e-8);
  assert.ok(race.rivals[0].drive.distance>d);
  assert.equal(car.rally.penaltyLeft,0);
  assert.equal(car.recoveries,1);
});

test('off-track notice clears on re-entry and pause, then switches to the penalty countdown',()=>{
  const elements={strong:{},small:{},b:{}};
  const node={hidden:true,dataset:{},style:{setProperty(){}},querySelector:key=>elements[key]};
  const drive={rally:{offTime:1.2,penaltyLeft:0}};
  updateStageNotice(node,drive,true);
  assert.equal(node.hidden,false);assert.equal(elements.b.textContent,'1,8 s');
  updateStageNotice(node,drive,false);assert.equal(node.hidden,true);
  drive.rally.offTime=0;updateStageNotice(node,drive,true);assert.equal(node.hidden,true);
  drive.rally.penaltyLeft=3;updateStageNotice(node,drive,true);
  assert.match(elements.strong.textContent,/\+3 s/);
  updateStageNotice(node,{},true);assert.equal(node.hidden,true);
});

test('rally tracks have a compacted bed with gradual and traversable banks',()=>{
  for(const type of ['snow','sand','mud'])for(let m=0;m<600;m+=2.83){
    const y=d=>bankHeight(type,d,m);
    assert.ok(y(-4)<-.08 && y(-4)===y(-2.2));
    assert.ok(y(-4)<y(0) && y(0)<y(1.5));
    for(let i=-22;i<43;i++)assert.ok(Math.abs(y(i/10)-y((i+1)/10))<.043);
  }
});

test('both open dune and snow stages start at twelve metres and accept practice widths',()=>{
  const snow=circuit('world-norway','original');
  for(const u of [0,.25,.53,.92])assert.equal(snow.widthAt(u),12);
  assert.equal(circuit('world-norway',14).widthAt(.35),14);
  const original=circuit('world-sahara','original');
  for(const p of [0,.21,.43,.71,.97])assert.equal(original.widthAt(p),12);
  assert.equal(circuit('world-sahara',14).widthAt(.43),14);
});

// Start from rest, press the right touch zone and release. Use the same tap
// curve, weather, auto-throttle and tick rate as the running game.
function leaveRoad(id,vehicle,dt=FIXED_STEP){
  const c=circuit(id),car=createDrive(c,vehicle),tap=new TapSteering();
  const keys=new Set(),pointers=new Map();
  function tick(side=0){
    if(side)pointers.set(1,side);else pointers.clear();
    const input=tap.step(readDrivingInput(keys,pointers),dt,true);
    car.step(dt,input.steer,'track',c.config.weather,'normal',input.brake);
  }
  let travelled=0,entry=0;
  for(let i=0;i<6/dt&&!car.rally.offTime;i++){
    const {x,z,speed}=car;
    tick(i*dt>=2.4&&i*dt<2.86?1:0);
    entry=speed;travelled=Math.hypot(car.x-x,car.z-z);
  }
  assert.ok(car.rally.offTime>0,id+' must actually cross the verge');
  return {car,tick,entry,travelled};
}

test('touch-driven exits carry momentum through bumps, with no progress earned before recovery',()=>{
  for(const [id] of surfaces)for(const name of ['coda','stratos']){
    const vehicle=VEHICLES.find(v=>v.id===name);
    const {car,tick,entry,travelled}=leaveRoad(id,vehicle);
    const saved=scoringProgress(car);
    let distance=travelled,heave=0,pitch=0,roll=0;
    for(let i=1;i<3/FIXED_STEP;i++){
      const {x,z,speed}=car;
      tick();
      assert.equal(scoringProgress(car),saved);
      assert.ok(speed-car.speed<12*FIXED_STEP,'no sudden loss of momentum');
      if(i+1===.5/FIXED_STEP)assert.ok(car.speed>entry*.8);
      distance+=Math.hypot(car.x-x,car.z-z);
      heave=Math.max(heave,Math.abs(car.heave));
      pitch=Math.max(pitch,Math.abs(car.pitch));
      roll=Math.max(roll,Math.abs(car.roll));
    }
    assert.ok(distance>1.65*entry && distance<2.9*entry);
    assert.ok(car.speed>entry*.25 && car.speed<entry*.8);
    assert.ok(heave>.01 && heave<.08 && pitch>.01 && roll>.01);
    assert.equal(car.recoveries,0);
    tick();
    assert.equal(car.rally.penaltyLeft,3);
    assert.equal(car.heave,0);
    assert.equal(car.speed,0);
    assert.equal(scoringProgress(car),saved);
  }
});

test('opposite touch can recover each stage without a penalty at both simulation rates',()=>{
  for(const [id] of surfaces)for(const dt of [FIXED_STEP,1/60]){
    const {car,tick}=leaveRoad(id,VEHICLES[0],dt);
    for(let i=1;i<3/dt&&car.rally.offTime;i++)tick(i*dt<.9?-1:0);
    assert.equal(car.rally.offTime,0,id+' at '+1/dt+' Hz');
    assert.equal(car.rally.penaltyTotal,0);
    assert.equal(car.recoveries,0);
    assert.ok(car.speed>1);
  }
});
