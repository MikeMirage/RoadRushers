import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { VEHICLES } from '../src/game-catalog.js';
import { RivalFleet } from '../src/rival-fleet.js';
import { prepareRivalDetail } from '../src/rival-detail.js';

const cam=new T.PerspectiveCamera(58,.56,.1,180);
cam.updateMatrixWorld();
const pose=(x,z,braking=false)=>({x,z,y:0,heading:0,groundY:0,progress:.5,speed:10,steer:0,braking,brake:1});
const vehicle=VEHICLES.find(v=>v.id==='apex');
const circuit={length:500,at:()=>({y:0,pitch:0,bank:0})};
function setup(t) {
  const rivals=['#ff0000','#0000ff'].map((color,i)=>({drive:{vehicle},livePose:pose(i?0:90,-75,!!i),color}));
  const scene=new T.Scene(),tex=new T.Texture();
  const fleet=new RivalFleet(scene,{circuit,interaction:'contact',vehicle,rivals},tex);
  t.after(()=>{fleet.dispose();tex.dispose();assert.equal(scene.children.length,0);});
  const tick=(camera=cam,margin)=>fleet.update(.016,1,true,camera,840,null,margin);
  return {fleet,rivals,tick};
}
test('Culling compacts per-driver instance data without altering the grid',async t=>{
  await prepareRivalDetail();
  const {fleet,rivals,tick}=setup(t);
  const before=structuredClone(rivals.map(r=>r.livePose));
  tick();
  assert.equal(fleet.drawn,1);
  assert.deepEqual(rivals.map(r=>r.livePose),before);
  assert.equal(fleet.brakes.getX(0),1);
  assert.equal(fleet.glows.count,1);
  assert.ok(fleet.parts.every(p=>p.count===1&&p.visible));
  assert.ok(fleet.painted.length);
  for(const p of fleet.painted)assert.deepEqual([...p.instanceColor.array.slice(0,3)],[0,0,1]);
  rivals[0].livePose.x=1;
  tick();
  assert.equal(fleet.drawn,2);
  for(const p of fleet.painted)assert.deepEqual([...p.instanceColor.array],[1,0,0,0,0,1]);
  assert.deepEqual([...fleet.brakes.array],[0,1]);
  rivals[0].livePose.offStage=true;
  rivals[1].livePose.z=80;
  tick();
  assert.equal(fleet.drawn,0);
  assert.equal(fleet.glows.visible,false);
  assert.ok(fleet.parts.every(p=>!p.visible));
  tick(null);
  assert.equal(fleet.drawn,1);
});
test('Only distant batches simplify. Detail follows the nearest rival with hysteresis',async t=>{
  await prepareRivalDetail();
  const {fleet,rivals,tick}=setup(t);
  const {ranges}=fleet.detail;
  assert.ok(ranges.length);
  tick();
  assert.equal(fleet.distant,1);
  for(const {geometry,high,low} of ranges){
    assert.ok(low<high);
    assert.deepEqual(geometry.drawRange,{start:high,count:low});
    assert.equal(geometry.index.count,high+low);
  }
  rivals[0].livePose=pose(0,-31);
  tick();
  assert.equal(fleet.distant,2);
  rivals[0].livePose.z=-9;
  tick();
  assert.equal(fleet.distant,0);
  for(const {geometry,high} of ranges)assert.deepEqual(geometry.drawRange,{start:0,count:high});
  rivals[0].livePose.z=-31;
  tick();
  assert.equal(fleet.distant,0);
  rivals[0].livePose.z=-75;
  tick();
  assert.equal(fleet.distant,2);
  tick(null);
  assert.equal(fleet.distant,0);
});
test('Secondary finish screen retains nearby rivals beyond the regular frustum',t=>{
  const {fleet,rivals,tick}=setup(t);
  rivals[0].livePose=pose(30,-9);
  tick();
  assert.equal(fleet.drawn,1);
  tick(cam,48);
  assert.equal(fleet.drawn,2);
});
