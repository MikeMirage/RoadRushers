import test from 'node:test';
import assert from 'node:assert/strict';
import {mapView,prepareMap} from '../src/local-minimap.js';

const drive={x:103,z:-12,heading:Math.PI};
const world={cameraReady:true,camera:{aspect:1,matrixWorld:{elements:[-1,0,0]}}};
test('nearby map follows camera right, not the sliding car, with space ahead',()=>{
  const {project,span,y0}=mapView(world,'chase-high',drive);
  assert.ok(span>219&&span<220);
  assert.ok(project({x:103,z:145})[1]>0);
  assert.deepEqual(project(drive),[180,y0]);
  assert.ok(y0>165);
  assert.ok(project({x:103,z:0})[1]<y0);
  assert.ok(project({x:100,z:-12})[0]>180);
  assert.ok(project({x:103,z:200})[1]<0);
  assert.ok(project({x:103,z:-100})[1]>330);
});
test('camera yaw, overhead zoom and planar fallback preserve orientation',()=>{
  const side={...world,camera:{aspect:1,matrixWorld:{elements:[0,0,1]}}};
  const {project,span}=mapView(side,'topdown',drive);
  assert.ok(project({x:120,z:-12})[1]<165);
  assert.ok(project({x:103,z:0})[0]>180);
  assert.equal(mapView(side,'topdown-1.4',drive).span,span/1.4);
  const follow=mapView({flat:true,heading:0},'chase',drive);
  assert.ok(follow.project({x:103,z:0})[1]<follow.y0);
  assert.ok(mapView({flat:true},'topdown',drive).project({x:103,z:0})[1]>165);
});
test('route chunks share endpoints and never close an open rally stage',()=>{
  const samples=Array.from({length:153},(_,x)=>({x,z:0}));
  const map=prepareMap({samples,config:{pointToPoint:true},at:t=>samples[t*152]});
  assert.equal(map.route.length,4);
  assert.equal(map.route[0].part.at(-1),map.route[1].part[0]);
  assert.equal(map.route.at(-1).part.at(-1),map.end);
  assert.notEqual(map.start,map.end);
});
