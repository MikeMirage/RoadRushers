import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Texture} from 'three';
import {Circuit} from '../src/circuit.js';
import {DriftEffects} from '../src/drift-effects.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {millLoop,basin} from '../src/sweden-stage.js';

const track=millLoop();
function run(speed,extra={}){
  const fx=new DriftEffects(new Scene(),new Texture()),hits=[];
  fx.bind({group:{userData:{wheelbase:2.4}},sockets:{}});
  const drive={x:0,y:0,z:0,heading:0,steer:0,speed,slip:0,grounded:true,forestSurface:'asphalt',...extra};
  // Both endpoints of the front tyres are dry at 10 Hz.
  const ground=(x,z)=>({height:0,d:-2,pool:x>0&&z>2.1&&z<2.51,depth:.71});
  ground.kick=(p,fx,fz,side,power,speed,elapsed)=>hits.push({z:p.z,side,power,speed,elapsed});
  const step=(z,running=true)=>{
    drive.z=z;fx.update(.1,drive,running,'asphalt',track,null,null,ground);
  };
  step(0);
  return {step,hits,fx,drive};
}

test('front and rear tyres displace a narrow puddle at separate instants between frames',()=>{
  const {step,hits,fx}=run(20);
  step(2);
  assert.equal(hits.length,1);
  assert.ok(hits[0].elapsed>0&&hits[0].elapsed<.1);
  assert.ok(fx.particles.some(p=>p.water&&p.gravity&&p.life>0));
  step(4);
  assert.equal(hits.length,2);
  assert.ok(hits.every(h=>h.z>2.1&&h.z<2.51&&h.side===1));
  step(6);assert.equal(hits.length,2);
});
test('depth and speed drive the entry pulse, stationary and unsupported tyres stay quiet',()=>{
  const fast=run(20),slow=run(6);
  fast.step(2);slow.step(.6);
  assert.ok(fast.hits[0].power>slow.hits[0].power);
  assert.ok(fast.fx.smokeIndex>slow.fx.smokeIndex);
  for(const extra of [{speed:0},{recovering:true},{grounded:false},{rollover:true},{roadSupported:false}]){
    const {step,hits}=run(20,extra);
    step(2);step(4);assert.equal(hits.length,0);
  }
  const jump=run(20);
  jump.step(2,false);jump.step(24);jump.step(0);
  assert.equal(jump.hits.length,0);
});
test('the wake is bounded and cleared on a seek or when effects are off',()=>{
  const root=buildVenueBackdrop(new Circuit(track));
  const {rallyAt:at,forest:{u}}=root.userData;
  const mesh=root.getObjectByName('skog-spray');
  assert.ok(u.skTrees.value.image.data.some(v=>v>0));
  assert.equal(mesh.geometry.instanceCount,u.skWake.value.length);
  const hit=()=>at.kick({x:1,y:0,z:2},0,1,1,.9,25,0);
  at.waterFrame(101,true);
  for(let i=0;i<70;i++)hit();
  assert.ok(mesh.visible);
  at.waterFrame(101.44,true);
  assert.equal(mesh.visible,false);assert.equal(u.skMoving.value,1);
  at.waterFrame(102,true);
  assert.equal(u.skMoving.value,0);
  hit();at.waterFrame(21,true);
  assert.ok(u.skWake.value.every(p=>p.z<0));
  at.waterFrame(22,false);hit();assert.equal(mesh.visible,false);
});
test('wet footprints grow without losing water or clipping at the next catchment',()=>{
  for(const mud of [true,false]){
    for(let m=0;m<260;m+=.25){
      for(const x of [-3,-1,.6,2,3.2]){
        const depth=basin(m,x,mud,1);
        assert.ok(depth>=basin(m,x,mud,0));
        if(m%13===0)assert.ok(depth<0);
      }
    }
  }
});
