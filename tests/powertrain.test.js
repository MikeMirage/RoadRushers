import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES} from '../src/game-catalog.js';
import {VEHICLES as stock} from '../src/config.js';
import {powertrains} from '../src/powertrain.js';
import {createDrive,LapTracker,scoringProgress} from '../src/rally-drive.js';
import {provingGround} from '../scripts/starter-vehicle-benchmark.mjs';
import {TestPilot} from '../src/test-pilot.js';
import {developerPractice} from '../src/developer.js';
import {Circuit} from '../src/circuit.js';
import {AutoBox} from '../studio/p2/gearbox.js';
import {upgradedVehicle} from '../src/economy-config.js';
import {engineSignature,motorLoops} from '../src/engine-voice.js';

const dt=1/120;
const straight={...provingGround,config:{}};
const qv=VEHICLES.find(v=>v.model==='julia');
const oasis=new Circuit(developerPractice('world-sahara',null,qv.id).settings.track);

function launch(car){
  for(let i=1;i<=15/dt;i++){
    car.step(dt,0,'track','clear','normal');
    if(Math.hypot(car.vx,car.vz)*3.6>=100)return i*dt;
  }
  throw Error('Did not reach 100 km/h in '+car.vehicle.name);
}

test('all production powertrains reproduce their flat 0–100, top speed and braking on the same solver',()=>{
  assert.deepEqual(Object.keys(powertrains).sort(),VEHICLES.map(v=>v.model).sort());
  for(const v of VEHICLES){
    const car=createDrive(straight,v),time=launch(car);
    assert.ok(Math.abs(time-v.powertrain.zeroTo100)<.035,v.name+' '+time);
    assert.equal(car.speed,Math.hypot(car.vx,car.vz));
    assert.ok(car.z>25&&car.z<260);
    for(let i=0;i<24/dt;i++)car.step(dt,0,'track','clear');
    assert.ok(Math.abs(car.speed*3.6-v.powertrain.top)<.24,v.name);
    for(let i=0;car.speed>0&&i<6/dt;i++)car.step(dt,0,'track','clear','normal',true);
    assert.equal(car.speed,0,v.name);
  }
});

test('QV accelerates in four seconds on real sand, earned upgrades still work, stock cars stay independent',()=>{
  const car=createDrive(oasis,qv),time=launch(car);
  assert.ok(Math.abs(time-4)<.03&&car.distance>61&&car.distance<65);
  assert.equal(car.transmission.gear,4);
  assert.equal(car.rally.type,'sand');
  assert.ok(launch(createDrive(oasis,upgradedVehicle(qv,3)))<time);
  assert.equal(stock.find(v=>v.id===qv.id).speed,.88);
  assert.equal(stock.find(v=>v.id==='coda').powertrain,undefined);
});

test('all factory models can clear 100 km/h and finish the oasis on normal pace',()=>{
  for(const v of VEHICLES){
    const car=createDrive(oasis,v),pilot=new TestPilot(oasis),timer=new LapTracker();
    let top=0;
    for(let i=0;i<45/dt;i++){
      const input=pilot.input(dt,car);
      car.step(dt,input.steer,'track','clear','normal',input.brake);
      top=Math.max(top,car.speed);
      if(timer.step(dt,scoringProgress(car))!=null)break;
    }
    assert.ok(top*3.6>100,v.name);
    assert.equal(timer.lap,2,v.name);
    assert.equal(car.rally.penaltyTotal,0,v.name);
  }
});

test('ratios are sequential in both directions and the electric drive never shifts or backfires',()=>{
  for(const spec of Object.values(powertrains)){
    const box=new AutoBox(spec);
    let changes=0;
    for(let i=0;i<=2400;i++){
      const up=i<=1200,prior=box.gear;
      box.step(dt,Math.min(i,2400-i)/1200*spec.top*1.18/3.6,up?1:0,!up);
      assert.ok(box.rpm>=0&&box.rpm<=spec.limit);
      if(box.gear!==prior){
        assert.equal(box.gear-prior,up?1:-1);
        changes++;
      }
      if(spec.engine==='EV')assert.equal(box.flash+box.clutch,0);
      assert.equal(box.shiftId,changes);
    }
    assert.equal(box.gear,1);
    assert.equal(changes,2*(spec.gears-1),spec.engine);
  }
});

test('engine voicing follows actual equipment, the EV and firing patterns remain distinct',()=>{
  const bank=engineSignature(powertrains.julia);
  assert.equal(bank.bank,'V6');
  assert.ok(bank.boost>0);
  assert.equal(engineSignature(powertrains.julia,{engine:3}).bank,'V8');
  assert.ok(engineSignature(powertrains.julia,{exhaust:3}).pipe>bank.pipe);
  const electric=engineSignature(powertrains.volt,{engine:3,turbo:3});
  assert.equal(electric.bed+electric.boost,0);
  const ctx={sampleRate:44100,createBuffer(_,n){const data=new Float32Array(n);return {getChannelData:()=>data};}};
  const measured=new Map();
  for(const spec of Object.values(powertrains)){
    const s=engineSignature(spec);
    if(measured.has(s.bank))continue;
    const [pipe,intake]=motorLoops(ctx,s).map(b=>b.getChannelData(0));
    for(const data of [pipe,intake]){
      assert.ok(data.every(Number.isFinite));
      assert.ok(data.some(x=>Math.abs(x)>.05));
    }
    measured.set(s.bank,Array.from(pipe.filter((_,i)=>i%47===0)).join(','));
  }
  assert.equal(new Set(measured.values()).size,measured.size);
});
