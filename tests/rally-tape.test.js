import test from 'node:test';
import assert from 'node:assert/strict';
import {Quaternion,Vector3} from 'three';
import {RallyTape} from '../src/rally-tape.js';
import {RallyFilm} from '../src/rally-film.js';

test('each countdown beat cuts to a separate lens, ending exactly at gameplay framing',()=>{
  const normal={position:new Vector3(0,36,-24),look:new Vector3(0,.5,0),fov:42,contactOffset:new Vector3()};
  const car={x:0,y:0,z:0,heading:0};
  const film=Object.assign(Object.create(RallyFilm.prototype),{eye:new Vector3(),target:new Vector3(),world:{}});
  function shot(grid){
    film.grid=grid;
    const r=film.camera(normal,car,440/956);
    return {position:r.position.clone(),look:r.look.clone(),fov:r.fov};
  }
  for(const beat of [3,2,1]){
    const a=shot(beat),b=shot(beat-.5),c=shot(beat-.999);
    assert.deepEqual(a.position,c.position);
    assert.deepEqual(a.look,c.look);
    if(beat===1){
      assert.ok(a.fov<shot(.82).fov&&shot(.82).fov<b.fov);
      assert.deepEqual(shot(.64),shot(0));
      assert.deepEqual(b,c);
    }else assert.ok(a.fov>b.fov&&b.fov>c.fov);
    if(beat>1)assert.ok(c.position.distanceTo(shot(beat-1).position)>6);
  }
  assert.deepEqual(shot(.001),shot(0));
  film.reduced=true;
  assert.deepEqual(shot(3),shot(0));
});

import {rockFloor,stoneRoof} from '../src/rally-stone.js';
import {registerBoulders} from '../src/rally-boulders.js';

function vehicle(x=0){
  const pose={x,y:0,z:0,heading:3.1,transmission:{gear:1},
    rollover:{prevQ:new Quaternion(),q:new Quaternion(),angle:0,gap:.5}};
  return {pose,interpolated(){return pose;}};
}

test('rally frames snapshot the reusable render pose, shift, roll and grid independently',()=>{
  const t=new RallyTape(),car=vehicle(),field=[{drive:vehicle(6)}];
  t.record(0,car,field);
  const s=car.pose;
  s.x=3;s.heading=-3.1;s.transmission.gear=2;
  s.rollover.q.setFromAxisAngle(new Vector3(0,0,1),Math.PI/2);
  field[0].drive.pose.x=10;
  t.record(.1,car,field);
  assert.equal(t.frames[0].car.transmission.gear,1);
  const mid=t.sample(.05,field);
  assert.equal(mid.x,1.5);
  assert.equal(field[0].replayPose.x,8);
  assert.ok(Math.abs(mid.heading-Math.PI)<1e-5);
  assert.ok(Math.abs(mid.rollover.q.angleTo(new Quaternion())-Math.PI/4)<1e-5);
  mid.x=-200;
  assert.equal(s.x,3);assert.equal(t.sample(.05).x,1.5);
  assert.equal(field[0].drive.pose.x,10);
});

test('the replay cuts at recovery, records the last fractional tick and can be cleared',()=>{
  const t=new RallyTape(),car=vehicle();
  t.record(0,car);car.pose.x=65;
  t.record(.05,car);car.pose.x=66;t.record(.055,car,[],true);
  assert.equal(t.sample(.04).x,0);
  assert.equal(t.sample(.05).x,65);
  assert.equal(t.sample(99).x,66);
  t.record(.04,car,[],true);
  assert.equal(t.duration,.055);t.clear();
  assert.equal(t.duration,0);assert.equal(t.sample(0),null);
});

test('the memory cap decimates a long replay but keeps both ends',()=>{
  const t=new RallyTape(),car=vehicle();
  for(let i=0;i<9900;i++){
    car.pose.x=i;
    t.record(i/20,car,[],i===9899);
  }
  assert.ok(t.frames.length<9600);
  assert.equal(t.sample(0).x,0);
  assert.equal(t.sample(t.duration).x,9899);
});

test('a falling wheel meets the actual sloping cap of a rock and a lower bumper stays below it',()=>{
  const route={};
  const roof=stoneRoof([{x:-2,y:1,z:-2},{x:2,y:1,z:-2},{x:0,y:3,z:2}],[0,1,2]);
  const remove=registerBoulders(route,[{kind:'rock',x:0,y:0,z:0,radius:3,height:3,roof}]);
  assert.equal(rockFloor(route,0,0,4,0),2);
  assert.equal(rockFloor(route,0,1,4,0),2.5);
  assert.equal(rockFloor(route,0,0,1,0),0);
  assert.equal(rockFloor(route,1.9,1.5,4,0),0);
  remove();
  assert.equal(rockFloor(route,0,0,4,0),0);
});
