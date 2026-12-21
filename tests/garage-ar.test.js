import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {miniature,tableScale} from '../src/pollenca-table.js';
import {planeMotion,tableHit,trackTable,tableFollower,tableQuality} from '../src/table-tracking.js';

test('tabletop has independent scenery layers around the red SUV',()=>{
  const {root,car,parts}=miniature();
  const bounds=new T.Box3().setFromObject(root);
  assert.deepEqual(parts.map(o=>o.name),['Passeig','Platja','Porxo','Palmeres']);
  assert.ok(Math.abs(bounds.getSize(new T.Vector3()).x*tableScale-.48)<.001);
  assert.ok(Math.abs(new T.Box3().setFromObject(car).min.y)<.001);
  assert.ok(car.children[0].name.includes('Stelva'));
  for(const id of ['pollenca','stelva']){
    const data=readFileSync(new URL('../public/ar/'+id+'.usdz',import.meta.url));
    assert.equal(data.readUInt32LE(0),0x04034b50);
    const start=30+data.readUInt16LE(26)+data.readUInt16LE(28);
    assert.equal(start%64,0);
    assert.equal(data.toString('ascii',start,start+8),'PXR-USDC');
    assert.ok(data.length<4_000_000);
  }
});

test('screen rays meet a horizontal surface only below the horizon',()=>{
  const frame={w:180,h:220,pitch:Math.PI/4,roll:0,f:200};
  const [x,z]=tableHit(90,110,frame);
  assert.ok(!x&&Math.abs(z+1)<1e-6);
  assert.equal(tableHit(90,0,{...frame,pitch:.22}),null);
});

test('ground fit rejects moving hands and recovers changes of distance and yaw',()=>{
  const matches=[];
  for(let i=0;i<20;i++){
    const x=(i%5)/5,z=-1-Math.floor(i/5)*.2;
    matches.push([x,z,.96*x-.13*z+.12,.13*x+.96*z-.07]);
  }
  matches.push([0,0,8,3],[1,-1,5,2],[-1,0,0,0]);
  const m=planeMotion(matches);
  for(const [key,value] of Object.entries({a:.96,b:.13,x:.12,y:-.07}))assert.ok(Math.abs(m[key]-value)<1e-6);
  assert.equal(planeMotion(matches.slice(0,3)),null);
});

test('a textured surface moves the workshop, a featureless surface loses tracking',()=>{
  const a={w:176,h:220,f:175,pitch:Math.PI/2,roll:0,data:new Uint8Array(176*220)};
  assert.equal(trackTable(a,a),null);
  let seed=221;
  for(let i=0;i<a.data.length;i++)a.data[i]=(seed=seed*16807%2147483647)%256;
  const b={...a,data:new Uint8Array(a.data.length)};
  b.data.set(a.data.subarray(0,-5),5);
  const m=trackTable(a,b);
  assert.ok(Math.abs(m.x-5/a.f)<.002&&Math.abs(m.y)<.002);
});

test('table quality separates dim light and missing surface texture',()=>{
  const frame={w:176,h:220,data:new Uint8Array(176*220)};
  assert.equal(tableQuality(frame),'Poca luz');
  frame.data.fill(165);
  assert.equal(tableQuality(frame),'Poca textura');
});

test('tracking holds tilt across darkness, missing detail and frame gaps, then ramps up',()=>{
  const tilt={pitch:1.1,roll:0};
  const frame={w:176,h:220,f:175,...tilt,data:new Uint8Array(176*220)};
  let seed=221;
  for(let i=0;i<frame.data.length;i++)frame.data[i]=(seed=seed*16807%2147483647)%256;
  const follower=tableFollower();
  let time=0;
  const step=input=>follower.step(input,tilt,time+=60);
  const acquire=()=>{
    for(let i=0;i<4;i++)assert.equal(step(frame).motion,undefined);
    const first=step(frame);
    assert.equal(first.gain,.2);
    assert.deepEqual(first.tilt,tilt);
    assert.equal(first.motion.x,0);
    for(let i=0;i<4;i++)step(frame);
    assert.equal(step(frame).gain,1);
  };
  acquire();
  for(const value of [12,135]){
    const lost=step({...frame,roll:1,pitch:.32,data:new Uint8Array(frame.data.length).fill(value)});
    assert.equal(lost.motion,undefined);
    assert.equal(lost.tilt,undefined);
    acquire();
  }
  time+=500;
  acquire();
});
