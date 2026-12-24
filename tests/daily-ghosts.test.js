import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Scene} from 'three';
import {createDailyGhosts} from '../src/daily-ghosts.js';
import {sampleGhost} from '../src/ghost.js';

function rival(delta,duration=2,x=10) {
  return {delta,place:5+delta,record:{version:1,duration,frames:[
    [0,x,0,0,3.10,0,0,0,12,0],
    [duration,x+8,1,18,-3.10,.1,.2,0,13,20]
  ]}};
}
const sceneWorld=()=>({scene:new Scene(),car:new Group()});

test('Daily ghosts share one low-poly silhouette and only accept four valid neighbours',()=>{
  const world=sceneWorld();
  const ghosts=createDailyGhosts(world,[null,rival(0),rival(3),{...rival(-1),record:{}},
    {...rival(-2),place:'nickname'},rival(-2),rival(-2),rival(-1),rival(1),rival(2)]);
  const cars=world.scene.children;
  assert.equal(cars.length,4);
  assert.equal(world.car.children.length,0);
  for(const [i,mesh] of cars.entries()){
    assert.equal(mesh.visible,false);
    assert.ok(mesh.isMesh && mesh.geometry===cars[0].geometry);
    assert.ok(mesh.geometry.attributes.position.count/3<300);
    assert.equal(mesh.material.color.getHex(),i<2?0x65faff:0xff69da);
    assert.ok(mesh.material.transparent && !mesh.material.depthWrite && mesh.material.depthTest);
    assert.ok(!mesh.castShadow && !mesh.receiveShadow);
    const label=mesh.children[0];
    assert.ok(label.isSprite && !label.material.depthWrite && label.material.map.isDataTexture);
    assert.ok(label.material.map.image.data.some(value=>value===255));
  }
  ghosts.dispose();
});

test('Pose, shortest heading, finish, pause and lap reset use independent sample times',()=>{
  const world=sceneWorld(), first=rival(-1), second=rival(1,3);
  const ghosts=createDailyGhosts(world,[first,second]);
  const [a,b]=world.scene.children;
  ghosts.update(1,true);
  const expected=sampleGhost(first.record,1);
  assert.deepEqual(a.position.toArray(),[expected.x,expected.y+.075,expected.z]);
  assert.deepEqual(a.rotation.toArray(),[-expected.pitch,expected.heading,expected.roll,'YXZ']);
  assert.ok(Math.abs(a.rotation.y-Math.PI)<1e-8);
  ghosts.update(2,true);
  assert.ok(!a.visible && b.visible);
  ghosts.update(3,true);
  assert.ok(!a.visible && !b.visible);
  ghosts.update(0,true);
  assert.ok(a.visible && b.visible);
  assert.equal(a.position.x,10);
  ghosts.update(.5,false);
  assert.ok(!a.visible && !b.visible);
  for(const time of [-1,NaN,Infinity,undefined]) {
    ghosts.update(time,true);
    assert.ok(!a.visible && !b.visible);
  }
  ghosts.dispose();
});

test('Overlapping the player dims cars and hides labels, nearby rivals share one visible tag',()=>{
  const world=sceneWorld();
  const ghosts=createDailyGhosts(world,[rival(-1),rival(1),rival(2,2,100)]);
  const [a,b,c]=world.scene.children;
  ghosts.update(0,true);
  assert.ok(a.children[0].visible && !b.children[0].visible && !c.children[0].visible);
  const opacity=a.material.opacity;
  world.car.position.copy(a.position);
  ghosts.update(0,true);
  assert.ok(a.visible && a.material.opacity<opacity && !a.children[0].visible);
  ghosts.dispose();
});

test('Cleanup releases each owned resource exactly once without touching other scene nodes',()=>{
  const world=sceneWorld();
  world.scene.add(world.car);
  const ghosts=createDailyGhosts(world,[rival(-1),rival(2)]);
  const disposed=[];
  const resources=new Set();
  for(const mesh of world.scene.children.slice(1)) {
    const label=mesh.children[0];
    for(const obj of [mesh.geometry,mesh.material,label.material,label.material.map])resources.add(obj);
  }
  for(const obj of resources)obj.addEventListener('dispose',()=>disposed.push(obj));
  ghosts.dispose();
  ghosts.update(0,true);
  ghosts.dispose();
  assert.equal(resources.size,7);
  assert.equal(disposed.length,resources.size);
  assert.deepEqual(new Set(disposed),resources);
  assert.deepEqual(world.scene.children,[world.car]);
  const fallback=createDailyGhosts({},[rival(1)]);
  fallback.update(0,true);
  fallback.dispose();
});
