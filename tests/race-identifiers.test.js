import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {RivalNameTags,rivalLabelPlacement} from '../src/race-identifiers.js';

test('race HUD keeps visible rival labels and hides off-stage rivals',()=>{
  const camera=new PerspectiveCamera(50,.5,.1,700);
  camera.position.set(0,12,18);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const racer={name:'Mika',drive:{vehicle:{}},livePose:{x:0,y:0,z:0}};
  const element={hidden:true,style:{}};
  const tags=Object.create(RivalNameTags.prototype);
  tags.labels=[{racer,element}];
  tags.update(camera,390,780,1);
  assert.equal(element.hidden,false);
  racer.livePose.offStage=true;
  tags.update(camera,390,780,1);
  assert.equal(element.hidden,true);
});
test('rival names project above visible cars and disappear behind or far from the camera',()=>{
  const camera=new PerspectiveCamera(50,.5,.1,700);camera.position.set(0,12,18);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const vehicle={},point=rivalLabelPlacement({x:0,y:0,z:0},vehicle,camera,390,780);
  assert.ok(point&&point.x>180&&point.x<210);
  const ground=new Vector3().project(camera);assert.ok(point.y<(1-ground.y)*780/2);
  assert.equal(rivalLabelPlacement({x:0,y:0,z:100},vehicle,camera,390,780),null);
  assert.equal(rivalLabelPlacement({x:1000,y:0,z:0},vehicle,camera,390,780),null);
});
