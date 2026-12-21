import test from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {fujiCourses} from '../src/fuji-stage.js';
import {swedishForest} from '../src/sweden-stage.js';
import {mapAxes,mapView,previewRoute} from '../src/driving-map.js';

const pass=new Circuit(fujiCourses().find(c=>c.id==='fuji-pass'));
const rally=previewRoute(pass);
const at=(c,m)=>({...c.at(m/c.length),progress:m/c.length});

test('Fuji shows the first S and its exit rather than the whole stage',()=>{
  const {ahead,path}=mapView(rally,at(pass,0),[-1,0]);
  assert.ok(ahead>196 && ahead<265);
  assert.ok(path.some(p=>p.x< -10));
  assert.ok(Math.abs(path.at(-1).x)>10);
  assert.ok(path.at(-1).y<0);
});

test('the stage ends at the finish, closed courses preview across the line',()=>{
  const finish=mapView(rally,at(pass,pass.length-2),[1,0]);
  assert.ok(Math.abs(finish.ahead-2)<.01);
  assert.ok(finish.path.at(-1).d<=2.01);
  const c=new Circuit(swedishForest()),loop=previewRoute(c);
  assert.equal(loop.forks.length,3);
  assert.ok(Math.abs(loop.range(c.length-.01)-loop.range(0))<.1);
  const view=mapView(loop,at(c,c.length-2),[1,0]);
  assert.ok(view.ahead>150);
  assert.ok(view.path.every(p=>Number.isFinite(p.x+p.y)));
});

test('the player, route and markers share the camera basis and perspective',()=>{
  const car=at(pass,100);
  const right=mapAxes({camera:{matrixWorld:{elements:[0,0,.8]}}});
  assert.deepEqual(right,[0,1]);
  const view=mapView(rally,{...car,heading:Math.PI/2},right);
  assert.ok(Math.abs(view.angle)<1e-6);
  const [x,y]=view.screen(car);
  assert.equal(x,view.cx);assert.equal(y,view.cy);
  const [nearX,nearY]=view.screen({x:car.x+10,z:car.z+10});
  const [farX,farY]=view.screen({x:car.x+80,z:car.z+10});
  assert.ok(farY<nearY&&nearY<y&&nearX>farX&&farX>x);
  assert.ok(Math.abs(mapAxes({mapRotation:Math.PI/2})[1]+1)<1e-6);
});

test('hairpins, free camera and the last metres stay inside the soft edges',()=>{
  for(let m=0;m<=pass.length;m+=9){
    for(const axes of [[1,0],[.6,.8],[0,-1]]){
      const {cx,cy,path,scale}=mapView(rally,at(pass,m),axes);
      assert.ok(path.every(p=>Math.abs(cx+p.x*scale-90)<76&&Math.abs(cy+p.y*scale-62.5)<51));
    }
  }
});
