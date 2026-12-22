import test from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {playgroundTracks} from '../src/playground.js';
import {createDrive} from '../src/rally-drive.js';
import {resolveCarContacts} from '../src/race.js';
import {RallyTape} from '../src/rally-tape.js';

const route=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'));
const step=(car,hz=120)=>car.step(1/hz,0,'track','clear','normal',false,0);
const solve=(...cars)=>resolveCarContacts(cars.map(drive=>({drive})),route);
function rescue(hz){
  const car=createDrive(route);
  car.reset(route,.025,route.widthAt(.025)/2+1);
  for(let i=0;i<=3*hz;i++)step(car,hz);
  assert.ok(car.respawned);
  return car;
}
function alongside(a,offset=0){
  const b=createDrive(route,a.vehicle);
  b.reset(route,a.road.progress,offset);
  b.y=a.y;
  return b;
}

for(const hz of [60,120])test('recovery blinks three times over exactly one second of simulation at '+hz+' Hz',()=>{
  const a=rescue(hz),tape=new RallyTape();
  let blinks=0,hidden=false;
  for(let i=0;i<=hz;i++){
    if(i)step(a,hz);
    const p=a.interpolated(.5);
    assert.ok(Math.abs(p.reviveLeft-(1-i/hz))<1e-8);
    if(p.reviveHidden&&!hidden)blinks++;
    hidden=p.reviveHidden;
    if(i===0||i===hz)assert.equal(hidden,false);
    tape.record(i/hz,a,[],true);
  }
  assert.equal(blinks,3);
  assert.equal(tape.sample(.16).reviveHidden,true);
  assert.equal(tape.sample(1).reviveHidden,false);
  assert.equal(tape.sample(.16).reviveHidden,true);
});

test('overlap through recovery never kicks or damages either car, a third car is solid',()=>{
  const a=rescue(120),b=alongside(a,.85);
  b.vx=19*a.road.nx;b.vz=19*a.road.nz;
  const before=[b.x,b.z,b.vx,b.vz];
  for(let i=0;i<155;i++){
    assert.equal(solve(b,a),0);
    step(a);
  }
  assert.equal(a.reviveLeft,0);
  assert.deepEqual([b.x,b.z,b.vx,b.vz],before);
  for(const d of [a,b]){assert.equal(d.contactPulse,null);assert.equal(d.wear,null);}
  const c=alongside(a,-1.45);
  assert.ok(solve(a,c)>0);
  assert.equal(solve(a,b),0);
});

test('a rival entering on the last protected tick remains exempt until the capsules separate',()=>{
  const a=rescue(120);
  for(let i=0;i<120;i++)step(a);
  const b=alongside(a,.8);
  assert.equal(solve(a,b),0);
  step(a);
  assert.equal(solve(a,b),0);
  const {x,z}=b;
  b.x=a.x+3*a.road.nx;b.z=a.z+3*a.road.nz;
  assert.equal(solve(a,b),0);
  Object.assign(b,{x,z});
  assert.ok(solve(b,a)>0);
});

test('exemptions end independently after separation, a bridge crossing or a fresh grid',()=>{
  for(const release of ['far','height','restart']){
    const a=rescue(60),b=alongside(a,1.3),c=alongside(a,-1.3);
    assert.equal(solve(a,b,c),0);
    for(let i=0;i<61;i++)step(a,60);
    assert.equal(solve(c,b,a),0);
    const {x,y}=b;
    if(release==='restart')b.reset(route,a.road.progress,1.3);
    else {
      if(release==='far')b.x+=14;
      else b.y+=5;
      assert.equal(solve(a,b),0);
      Object.assign(b,{x,y});
    }
    assert.ok(solve(b,a)>0,release);
    assert.equal(solve(a,c),0,release);
  }
});

test('a car that cleared before the second ended can make fresh contact immediately afterwards',()=>{
  const a=rescue(60),b=alongside(a,.4);
  assert.equal(solve(a,b),0);
  b.x+=10;
  for(let i=0;i<61;i++){step(a,60);assert.equal(solve(a,b),0);}
  b.x-=10;
  assert.ok(solve(a,b)>0);
});

test('changing reduced motion after recording affects both cars on held and interpolated frames',()=>{
  const setting={matches:false},original=globalThis.matchMedia;
  globalThis.matchMedia=()=>setting;
  try{
    const tape=new RallyTape(),car=rescue(60),rival={drive:car};
    for(let i=0;i<9;i++)step(car,60);
    tape.record(0,car,[rival]);
    for(let i=0;i<3;i++)step(car,60);
    tape.record(.05,car,[rival]);
    for(const reduced of [false,true,false]){
      setting.matches=reduced;
      assert.equal(car.interpolated(1).reviveHidden,!reduced);
      for(const time of [0,.025,.05]){
        assert.equal(tape.sample(time,[rival]).reviveHidden,!reduced);
        assert.equal(rival.replayPose.reviveHidden,!reduced);
      }
    }
  }finally{
    setting.matches=false;
    if(original===undefined)delete globalThis.matchMedia;
    else globalThis.matchMedia=original;
  }
});
