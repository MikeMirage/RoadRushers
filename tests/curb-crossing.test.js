import test from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { DriveModel } from '../src/physics.js';
import { resolveEdgeContact,edgeRadius } from '../src/edge-contact.js';
import { TRACKS,VEHICLES } from '../src/config.js';
import { kitConfig,PIECE_CATALOG } from '../src/track-pieces.js';
import { onCurb,trackCurbs,CURB } from '../src/road-geometry.js';

test('both tyres can cross the entire painted band without a hit or change of momentum',()=>{
  const circuit=new Circuit(kitConfig(['straight-80']));
  for(const vehicle of VEHICLES.filter(v=>v.handling))for(const side of [-1,1]){
    const car=new DriveModel(circuit,vehicle);
    for(const inset of [CURB.inner,.86,.64,.46,CURB.outer]){
      const x=side*(circuit.widthAt(.5)/2-inset-vehicle.handling.track/2);
      car.reset(circuit,.5,x);
      car.vx=side*2.3;car.vz=17;
      assert.equal(onCurb(car),true,vehicle.id);
      assert.equal(resolveEdgeContact(car,1/120),false);
      assert.deepEqual([car.vx,car.vz,car.edgeHitId,car.edgeScrape,car.impact],[side*2.3,17,0,0,0]);
      car.grounded=false;
      assert.equal(onCurb(car),false);
    }
    car.reset(circuit,.5,side*(circuit.widthAt(.5)/2-.5));
    car.vx=side*4;
    assert.equal(resolveEdgeContact(car,1/120),true);
    assert.equal(car.edgeHitId,1);
    assert.equal(onCurb(car),false);
    assert.ok(Math.abs(Math.abs(car.road.offset)+edgeRadius(car)-circuit.widthAt(.5)/2)<1e-6);
  }
});

test('a car driving along the kerb is as fast as a car on the centreline',()=>{
  const circuit=new Circuit(kitConfig(['straight-80','straight-80']));
  const a=new DriveModel(circuit),b=new DriveModel(circuit);
  b.reset(circuit,0,circuit.widthAt(0)*.5-.65-b.vehicle.handling.track*.5);
  for(let i=0;i<420;i++){
    for(const car of [a,b])car.step(1/120,0,'track','clear');
    assert.equal(onCurb(b),true);
    assert.equal(onCurb(a),false);
    assert.equal(b.edgeHitId,0);
    assert.equal(b.edgeTouching,false);
    assert.equal(a.speed,b.speed);
    assert.equal(a.road.progress,b.road.progress);
  }
});

test('bevels stay inside the physical limit on narrowed bends, jumps and banks',()=>{
  const bank=PIECE_CATALOG.find(x=>x.bank), jump=PIECE_CATALOG.find(x=>x.kind==='gap-jump');
  assert.ok(bank&&jump);
  for(const c of [new Circuit(TRACKS[0]),new Circuit(kitConfig(['straight',bank.id,'straight',jump.id,'straight']))]){
    const m=trackCurbs(c),g=m.geometry,pts=g.getAttribute('position'),routes=g.getAttribute('occlusionRoute');
    assert.equal(m.castShadow,false);
    assert.equal(g.groups.length,0);
    let high=0,low=Infinity;
    for(let i=0;i<pts.count;i++){
      const u=routes.getX(i),p=c.at(u);
      const off=(pts.getX(i)-p.x)*p.normal.x+(pts.getZ(i)-p.z)*p.normal.z;
      const delta=pts.getY(i)-p.y-Math.tan(p.bank)*off-.035;
      assert.ok(c.widthAt(u)/2-Math.abs(off)>=CURB.outer-.0001);
      high=Math.max(high,delta);low=Math.min(low,delta);
    }
    assert.ok(low>=.0049 && high<=.0161 && high-low>.009);
    for(let i=0;i<g.index.count;i+=3){
      const u=[0,1,2].map(k=>routes.getX(g.index.getX(i+k)));
      assert.ok(c.hasRoad((Math.min(...u)+Math.max(...u))/2));
    }
    g.dispose();m.material.dispose();
  }
});
