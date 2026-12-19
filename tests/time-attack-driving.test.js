import test from 'node:test';
import assert from 'node:assert/strict';
import { Color, PerspectiveCamera, Vector3 } from 'three';
import { CameraRig } from '../src/camera.js';
import { Circuit } from '../src/circuit.js';
import { DriveModel, LapTracker } from '../src/physics.js';
import { FIXED_STEP as dt } from '../src/timing.js';
import { readDrivingInput } from '../src/input.js';
import { TIME_ATTACK_EVENTS as events, createTimeAttackSettings, timeAttackContext } from '../src/time-attack.js';
import { TimeAttackSplits } from '../src/time-attack-splits.js';
import { TimeAttackAttempt } from '../src/time-attack-attempt.js';
import { TapSteering, raceReference, cornerHint, wallHint } from '../src/time-attack-driving.js';
import { deriveTimeAttackJourney } from '../src/time-attack-journey.js';
import { selectedPaint, newPaints, applyRacingPaint, loadPaint, savePaint } from '../src/time-attack-paint.js';
import { verifyTimeAttackReplay } from '../server/time-attack-verifier.mjs';

test('short taps, sustained steering, release, reversal, brake and analog values',()=>{
  const controls=new TapSteering();
  const left={steer:-1,brake:false},right={steer:1,brake:false};
  const first=controls.step(left,dt,true);
  assert.ok(first.steer<-.42 && first.steer>-.43);
  assert.equal(left.steer,-1);
  for(let i=0;i<60;i++)controls.step(left,dt,true);
  assert.equal(controls.step(left,dt,true).steer,-1);
  assert.equal(controls.step(right,dt,true).steer,-first.steer);
  const both=readDrivingInput(new Set(),new Map([[1,-1],[2,1]]));
  assert.deepEqual(controls.step(both,dt,true),{steer:0,brake:true});
  assert.deepEqual(controls.step(left,dt,true),first);
  assert.equal(controls.step(right,dt,false),right);
  const analog={steer:-.713,brake:0,throttle:.55};
  assert.equal(controls.step(analog,dt,true),analog);
  assert.equal(controls.step({steer:0},dt,true).steer,0);
});

test('the guide never replaces a genuine rival, a PB or missing personal ghost data',()=>{
  const event=events[0],s=createTimeAttackSettings(event.id),circuit=new Circuit(s.track);
  const contextKey=timeAttackContext(event.id,s,circuit).key;
  const base={event,circuit,contextKey};
  assert.equal(raceReference(base).kind,'bronze');
  const record={bestTime:31,splits:{times:[2]}};
  const personal=raceReference({...base,record,personalGhost:null});
  assert.equal(personal.ghost,null);assert.equal(personal.splits,record.splits);
  const rival={ghost:{duration:21},time:21};
  const remote=raceReference({...base,record,rival});
  assert.equal(remote.kind,'rival');assert.equal(remote.ghost,rival.ghost);assert.equal(remote.splits,null);
});

test('cosmetics follow checked records, can be equipped offline and restore the exact car',()=>{
  const journey=(n,time=50)=>deriveTimeAttackJourney({events,records:Object.fromEntries(events.slice(0,n).map(e=>[e.id,{bestTime:time}]))});
  const start=journey(0),first=journey(1),school=journey(3),all=journey(6,20);
  assert.deepEqual(newPaints(start,first),['coral']);
  assert.deepEqual(newPaints(first,school),['turquoise']);
  assert.deepEqual(newPaints(school,all),['lime','lilac','ice','sun']);
  assert.deepEqual(newPaints(all,all),[]);
  assert.equal(selectedPaint(start,'sun').id,'stock');
  assert.equal(selectedPaint(first,'bad').id,'stock');
  const saved=new Map(),storage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};
  assert.ok(savePaint(storage,'coral'));assert.equal(loadPaint(storage),'coral');
  assert.equal(savePaint({setItem(){throw Error('full');}},'sun'),false);
  const original=new Color('#fff21a'),model={materials:{paint:{color:original.clone()}}};
  const restore=applyRacingPaint(model,selectedPaint(first,'coral'));
  assert.equal(model.materials.paint.color.getHexString(),'ff403c');
  restore();assert.deepEqual(model.materials.paint.color,original);
});

test('anticipation wraps through ±π, and recovery signs follow the road after a stop',()=>{
  const road={length:100,at:u=>({heading:u<.01?3.05:-2.94,x:2,z:10})};
  assert.ok(cornerHint(road,0,16).left);
  assert.equal(cornerHint(road,.2,16),null);
  const drive={edgeTouching:true,speed:1,road:{progress:.2},heading:0,x:9,z:0};
  assert.equal(wallHint(drive,road),'right');
  assert.equal(wallHint({...drive,x:-5},road),'left');
  assert.equal(wallHint({...drive,speed:12},road),null);
  assert.equal(wallHint({...drive,braking:true},road),null);
});

test('race framing keeps the vehicle and next 12 m visible and honors reduced motion',()=>{
  const settings=createTimeAttackSettings(events[0].id),circuit=new Circuit(settings.track);
  for(const aspect of [390/844,844/390]){
    const rig=new CameraRig({reducedMotionQuery:{matches:false}});rig.timeAttack=true;
    const camera=new PerspectiveCamera(45,aspect,.1,300);
    for(let i=0;i<300;i++){
      const progress=i/300,p=circuit.at(progress);
      const pose={...p,progress,vx:Math.sin(p.heading)*19,vz:Math.cos(p.heading)*19};
      rig.update(.06,pose,'chase-high',i===0,aspect,circuit);
      camera.fov=rig.fov;camera.position.copy(rig.position);camera.lookAt(rig.look);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      const car=new Vector3(p.x,.45,p.z).project(camera);
      assert.ok(Math.abs(car.x)<.05 && car.y<-.12 && car.y>-.43);
      const next=circuit.at(progress+12/circuit.length);
      const track=new Vector3(next.x,0,next.z).project(camera);
      assert.ok(Math.abs(track.x)<1 && track.y<1);
    }
    rig.reducedMotionQuery.matches=true;
    rig.update(.06,{...circuit.at(0),vx:0,vz:0,progress:0},'chase-high',true,aspect,circuit);
    assert.equal(rig.fov,48);
  }
});

// Synthetic steering pulses only. There is no privileged path in the game or submission.
for(const event of events)test('200 ms button decisions finish and reproduce exactly · '+event.name,()=>{
  const s=createTimeAttackSettings(event.id), circuit=new Circuit(s.track);
  const car=new DriveModel(circuit,s.vehicle),controls=new TapSteering(),laps=new LapTracker();
  const context=timeAttackContext(event.id,s,circuit),splits=new TimeAttackSplits({contextKey:context.key});
  const attempt=new TimeAttackAttempt({eventId:event.id,context});
  const held=new Map(),keys=new Set();
  let time=null;
  for(let i=0;i<120*110 && !time;i++){
    if(i%24===0){
      const point=circuit.at(car.road.progress+(6+car.speed*.46)/circuit.length);
      const diff=Math.atan2(point.x-car.x,point.z-car.z)-car.heading-car.angularSpeed*.26;
      const error=Math.atan2(Math.sin(diff),Math.cos(diff));
      held.clear();
      if(Math.abs(error)>.17)held.set('thumb',-Math.sign(error));
    }
    const input=attempt.input(controls.step(readDrivingInput(keys,held),dt,true));
    car.step(dt,input.steer,s.surface,s.weather,s.pace,input.brake,input.throttle);
    time=laps.step(dt,car.road.progress);
    attempt.observe({elapsed:laps.elapsed,respawned:car.respawned,recoveries:car.recoveries});
    splits.step(laps.elapsed,car.road.progress,{completedTime:time,respawned:car.respawned});
  }
  assert.ok(time>0 && time<event.medals.bronze);
  assert.equal(car.recoveries,0);
  assert.equal(attempt.finish({time,valid:splits.valid&&splits.finished,lapCount:laps.lapTimes.length,splits:splits.snapshot()}).available,true);
  const verified=verifyTimeAttackReplay(attempt.serialize());
  assert.equal(verified.time,time);assert.deepEqual(verified.splits,splits.snapshot());
});
