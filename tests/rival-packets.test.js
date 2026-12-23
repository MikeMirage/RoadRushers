import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {RivalFleet} from '../src/rival-fleet.js';
import {RivalPackets} from '../src/rival-packets.js';
import {prepareRivalDetail} from '../src/rival-detail.js';
import {VehicleContacts} from '../src/tyre-contact.js';
import {RaceSession,makeRaceTrack} from '../src/race.js';
import {TRACKS} from '../src/config.js';
import {VEHICLES} from '../src/game-catalog.js';

const vehicle=VEHICLES.find(v=>v.model==='apex');
const pool=VEHICLES.slice(0,4);
function setup(t,session){
  const scene=new T.Scene(),glow=new T.Texture(),pads=new VehicleContacts(scene);
  const fleet=new RivalFleet(scene,session,glow);
  pads.bindFleet(fleet);
  const packets=new RivalPackets(fleet);
  t.after(()=>{
    packets.dispose();pads.dispose();fleet.dispose();glow.dispose();
    assert.equal(scene.children.length,0);
  });
  return {fleet,packets,pads};
}
function verify(packets){
  const data=packets.table.image.data;
  const originals=new Set();
  let actual=0;
  for(const {mesh,rows} of packets.packets){
    const g=mesh.geometry;
    if(mesh.visible)actual+=g.instanceCount*g.drawRange.count;
    for(const {part,id,family,first,copies} of rows){
      originals.add(part);
      assert.equal(part.parent,null);
      for(let j=0;j<copies&&j+first<part.count;j++){
        const offset=(id+j)*24,i=j+first;
        assert.deepEqual(data.slice(offset,offset+16),part.instanceMatrix.array.slice(i*16,i*16+16));
        assert.equal(data[offset+20],family.brakes.getX(i));
        if(part.instanceColor)assert.deepEqual(data.slice(offset+16,offset+19),part.instanceColor.array.slice(i*3,i*3+3));
      }
    }
  }
  let expected=0;
  for(const p of originals)expected+=p.count*Math.min(p.geometry.drawRange.count,p.geometry.index.count);
  assert.equal(actual,expected);
  assert.ok(originals.size>packets.packets.length);
}

test('mixed and repeated opponents preserve per-slot transformations, stops, LOD and replay culling',async t=>{
  await prepareRivalDetail();
  const camera=new T.PerspectiveCamera(58,.56,.1,180);
  camera.updateMatrixWorld();
  for(const models of [pool,[vehicle],VEHICLES.slice(0,15)]){
    const circuit={length:500,at:()=>({y:0,pitch:0,bank:0})};
    const rivals=Array.from({length:15},(_,i)=>({drive:{vehicle:models[i%models.length]},color:i%2?'#ff0000':'#0066ff'}));
    const {fleet,packets,pads}=setup(t,{vehicle,rivals,circuit,interaction:'contact'});
    assert.ok(packets.packets.length);
    for(const z of [-8,-80,-10]){
      rivals.forEach((r,i)=>{
        r.replayPose={x:i%3===0&&z===-80?100:0,y:0,z:z-i*.1,heading:0,progress:.1,groundY:0,
          speed:15,steer:.3,braking:i%2===1,brake:1};
      });
      pads.begin(null,16,true,false,new T.Vector3(-85,72,44),.9);
      fleet.update(1/60,1,true,camera,840,pads);packets.update();pads.end();
      verify(packets);
      assert.equal(fleet.drawn,z===-80?10:15);
      assert.equal(pads.rivals.count,fleet.drawn);
      if(packets.glows)assert.equal(packets.glows.count,rivals.filter(r=>r.replayPose.braking&&r.replayPose.x===0).length);
    }
  }
});

test('drawing a contact grid cannot change collision impulses or race state',t=>{
  const circuit=makeRaceTrack(TRACKS[0]).circuit;
  const create=()=>new RaceSession(circuit,vehicle,{interaction:'contact',count:8,vehiclePool:pool});
  const a=create(),b=create(),{fleet,packets}=setup(t,b);
  for(const r of [a,b]){
    const p=r.player.drive,d=r.rivals[0].drive;
    d.x=p.x+.2;d.z=p.z+.1;d.heading=p.heading;
  }
  const state=r=>r.racers.map(({drive:d})=>[d.x,d.y,d.z,d.vx,d.vz,d.heading,d.speed,d.progress]);
  for(let i=0;i<120;i++){
    const input={steer:0,brake:false};
    a.step(1/120,input);b.step(1/120,input);
    fleet.update(1/120,1,true);packets.update();
    assert.deepEqual(state(a),state(b));
  }
  assert.ok(a.contacts>0);assert.equal(a.contacts,b.contacts);
});

test('ghost materials keep their original transparency, while glows share a draw',t=>{
  const circuit=makeRaceTrack(TRACKS[0]).circuit;
  const race=new RaceSession(circuit,vehicle,{interaction:'ghost',count:12,vehiclePool:pool});
  const {fleet,packets}=setup(t,race);
  assert.equal(packets.packets.length,0);
  assert.ok(packets.glows);
  race.rivals[1].drive.braking=true;
  race.rivals[1].drive.brake=1;
  fleet.update(1/60,1,true);packets.update();
  assert.equal(packets.glows.count,1);
  for(const f of fleet.fleets)for(const p of f.parts){
    assert.equal(p.parent,f.group);
    assert.ok(p.material.transparent);
    assert.equal(p.material.opacity,.38);
  }
});
