import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {developerPractice} from '../src/developer.js';
import {VEHICLES} from '../src/game-catalog.js';
import {createDrive} from '../src/rally-drive.js';
import {RallyTape} from '../src/rally-tape.js';
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js';
import {animateVehicle} from '../src/vehicle-pose.js';
import {roughRoad,sandProfile} from '../src/road-relief.js';
import {driverState,simulate} from '../studio/p2/testroad.js';
import {TestPilot} from '../src/test-pilot.js';

const m4=VEHICLES.find(v=>v.model==='vier');
const route=id=>new Circuit(developerPractice(id,null,m4.id).settings.track);

test('workshop Baches and rally use a spatial profile with front/rear axle delay',()=>{
  const options={front:1,rear:-1},s=driverState();
  s.distance=8.5;s.mode='rough';
  simulate(s,options,0,{});
  assert.equal(s.road[0],roughRoad(9.5,1));
  assert.notEqual(s.road[0],s.road[1]);
  const front=s.road.slice(0,2);
  s.distance+=2;
  simulate(s,options,0,{});
  assert.deepEqual(s.road.slice(2),front);
});

test('mini dunes die away at the start, verge, finish and bridge and grow on gradients',()=>{
  const c=route('sahara-cumbre'),profile=sandProfile(c);
  const bridge=c.layout.sections.find(s=>s.spec.kind==='bridge');
  for(const m of [0,c.length,bridge.from,(bridge.from+bridge.to)/2,bridge.to]){
    assert.equal(Math.abs(profile(m,0,-6,.14,true)),0);
  }
  let flat=0,hill=0;
  for(let m=1320;m<1600;m+=.5){
    flat+=profile(m,0,-6,0)**2;hill+=profile(m,0,-6,.12)**2;
    assert.equal(profile(m,6,0,.12,true),0);
  }
  assert.ok(flat>0&&hill>flat*1.7);
});

test('the M4 responds to sand with four sprung corners and keeps its line, gear changes and replay',()=>{
  const c=route('sahara-cumbre'),car=createDrive(c,m4),flat=createDrive(c,m4);
  flat.circuit.sandProfile=null;
  const pilot=new TestPilot(c),model=buildWorkshopVehicle(m4),tape=new RallyTape();
  let tilt=0,lift=0,flex=0,asymmetry=0;
  const dt=1/120;
  for(const d of [car,flat])d.reset(c,1320/c.length);
  for(let i=1;i<=8/dt;i++){
    const u=pilot.input(dt,car);
    for(const d of [car,flat])d.step(dt,u.steer,'track','clear','normal',u.brake);
    const p=car.interpolated(1);
    animateVehicle(model,p,dt);
    tape.record(i*dt,car);
    tilt=Math.max(tilt,Math.abs(p.bodyPitch-flat.bodyPitch));
    lift=Math.max(lift,Math.abs(p.heave-flat.heave));
    asymmetry=Math.max(asymmetry,Math.abs(p.wheelFR-p.wheelFL));
    for(const w of model.wheels){
      const {userData,position}=w.parent;
      assert.ok(Number.isFinite(p[userData.roadField]));
      const travel=position.y-userData.restY-p.heave-p.bodyPitch*position.z-p.bodyRoll*position.x;
      flex=Math.max(flex,Math.abs(travel));
    }
  }
  assert.ok(tilt>.017&&lift>.046&&asymmetry>.04);
  assert.ok(flex>.02&&flex<=m4.handling.suspensionTravel+1e-6);
  for(const key of ['x','z','speed','distance','grounded'])assert.equal(car[key],flat[key]);
  assert.equal(car.transmission.shiftId,flat.transmission.shiftId);
  const a=tape.frames[6],b=tape.frames[7],mid=tape.sample((a.time+b.time)/2);
  assert.ok(Math.abs(mid.wheelRR-(a.car.wheelRR+b.car.wheelRR)*.5)<1e-6);
  car.reset(c);
  const home=car.interpolated(.5);
  animateVehicle(model,home);
  assert.ok(model.wheels.every(w=>w.parent.position.y===w.parent.userData.restY));
  model.dispose();
});
