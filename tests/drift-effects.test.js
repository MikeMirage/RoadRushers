import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Texture} from 'three';
import {DriftEffects} from '../src/drift-effects.js';

test('a grounded drift emits pooled smoke and persistent ground marks, then clears on reset',()=>{
 const effect=new DriftEffects(new Scene(),new Texture()),drive={x:0,y:0,z:0,groundY:0,heading:0,steer:1,speed:15,slip:.5,impact:0,vx:1,vz:14,grounded:true};
 const positions=effect.positions,marks=effect.trailPositions;
 for(let i=0;i<60;i++){drive.z+=.12;effect.update(1/120,drive,true,'asphalt');}
 assert.ok(effect.activeCount>0);assert.equal(effect.smoke.visible,true);assert.ok(effect.trailGeometry.drawRange.count>0);assert.equal(effect.positions,positions);assert.equal(effect.trailPositions,marks);
 const count=effect.trailGeometry.drawRange.count;
 for(let i=0;i<180;i++)effect.update(1/120,{...drive,slip:0},true,'asphalt');
 assert.ok(effect.smoke.visible,'a soft tail survives the first 1.5 seconds');
 for(let i=0;i<135;i++)effect.update(1/120,{...drive,slip:0},true,'asphalt');
 assert.equal(effect.smoke.visible,false);assert.equal(effect.trailGeometry.drawRange.count,count,'marks should remain after the smoke disperses');
 effect.reset();assert.equal(effect.trailGeometry.drawRange.count,0);assert.equal(effect.smoke.visible,false);assert.equal(effect.activeCount,0);
});

for(const id of ['world-sahara','world-norway','world-reunion']){
 test(id+' prints both tyres on sloping terrain, never draws across water and keeps a settling plume',()=>{
  const fx=new DriftEffects(new Scene(),new Texture())
  const d={x:0,y:0,z:0,heading:0,speed:17,grounded:true,offRoad:true,slip:0}
  const tick=()=>fx.update(1/60,d,true,'track',{id},null,null,x=>({height:x*.15}))
  for(let i=0;i<55;i++){d.z+=.28;tick()}
  assert.equal(fx.trailIndex,108)
  const buf=fx.trailPositions
  for(let k=0;k<36;k+=3)assert.ok(Math.abs(buf[k+1]-(buf[k]*.15+.034))<1e-5)
  d.inWater=true
  for(let i=0;i<5;i++){d.z+=.28;tick()}
  assert.equal(fx.trailIndex,108)
  d.speed=0
  for(let i=0;i<80;i++)tick()
  if(id!=='world-reunion')assert.ok(fx.activeCount>0)
  for(let i=0;i<100;i++)tick()
  assert.equal(fx.activeCount,0)
  fx.reset()
  d.speed=15
  tick()
  assert.equal(fx.trailIndex,0)
 })
}

test('only three nearby solid rivals can add spray to the shared pool and never to the tyre marks',()=>{
 const fx=new DriftEffects(new Scene(),new Texture())
 const pose={x:0,z:0,y:0,heading:0,speed:0,slip:0,grounded:true}
 const session={interaction:'contact',rivals:[60,11,17,6,4,3].map(z=>{
  const drive={...pose,speed:18,z,interpolated(){return this}}
  return {drive}
 })}
 const run=()=>fx.update(1/60,pose,true,'asphalt',{id:'world-norway'})
 fx.bindFleet({session,source:{}})
 run()
 assert.equal(fx.activeCount,6)
 assert.equal(fx.trailIndex,0)
 assert.ok(fx.particles.filter(p=>p.life>0).every(p=>p.cloud&&!p.sand))
 fx.reset()
 session.interaction='ghost'
 fx.bindFleet({session,source:{}})
 run()
 assert.equal(fx.activeCount,0)
})
