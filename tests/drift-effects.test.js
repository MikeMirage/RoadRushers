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

test('straight running on Brazilian beach sand leaves twin imprints, stopping at the surf and during airtime',()=>{
 const fx=new DriftEffects(new Scene(),new Texture());
 const d={x:0,y:0,z:0,heading:0,speed:19,grounded:true,packed:1,vx:0,vz:19,slip:0,forestSurface:'sand'};
 const floor=x=>({d:-4,height:x*.08});
 const tick=()=>{d.z+=.31;fx.update(1/60,d,true,'dirt',{brasil:'costa'},null,null,floor);};
 for(let i=0;i<5;i++)tick();
 assert.equal(fx.trailIndex,8);
 assert.ok(fx.trailPositions[0]*fx.trailPositions[18]<0);
 for(let i=0;i<36;i+=3)
   assert.ok(Math.abs(fx.trailPositions[i+1]-fx.trailPositions[i]*.08-.034)<1e-5);
 d.inWater=true;tick();tick();
 d.inWater=false;d.grounded=false;tick();tick();
 assert.equal(fx.trailIndex,8);
 fx.reset();d.grounded=true;d.forestSurface='asphalt';tick();tick();
 assert.equal(fx.trailIndex,0);
});

test('powder deepens the wheel cloud and climbing throws more snow at the same speed',()=>{
 const spray=(powder,vy)=>{
  const fx=new DriftEffects(new Scene(),new Texture());
  const pose={x:0,y:0,z:0,vx:0,vz:22,speed:22,vy,heading:0,grounded:true,packed:1,powder,slip:0};
  for(let i=0;i<40;i++){
   pose.z+=pose.speed/60;
   fx.update(1/60,pose,true,'track',{id:'world-norway'});
  }
  return fx.particles.filter(p=>p.life>0&&p.cloud).reduce((sum,p)=>sum+p.size*p.opacity,0);
 };
 const packed=spray(0,0),deep=spray(1,0);
 assert.ok(packed>0&&deep>1.7*packed);
 assert.ok(spray(1,3)>deep*1.1);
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

test('the fast sand spray follows distance at any frame rate without shortening the long plume',()=>{
  const run=(speed,hz)=>{
    const fx=new DriftEffects(new Scene(),new Texture());
    const pose={x:0,z:0,heading:0,speed,grounded:true};
    const at=(x,z,tint)=>{tint?.setRGB(x<0?1:.1,.4,x>0?1:.1);return {height:0};};
    for(let frame=0;frame<=hz;frame++){
      pose.z=frame*speed/hz;
      fx.update(1/hz,pose,true,'sand',{id:'world-sahara'},null,null,at);
    }
    return fx;
  };
  const slow=run(19,60),fast=run(35,60);
  assert.ok(fast.contactIndex/35>slow.contactIndex/19);
  assert.equal(fast.contactIndex,run(35,30).contactIndex);
  assert.equal(fast.contactIndex,run(35,120).contactIndex);
  assert.ok(fast.particles.some(p=>p.sand&&p.duration-p.life>.9));
  let near=0;
  for(const [i,p] of fast.pool.entries())if(p.contact&&p.life>0){
    const k=i*3;
    assert.ok(fast.positions[k+2]<35);
    if(fast.positions[k+2]>32)near++;
    assert.ok(fast.positions[k]<0?fast.colors[k]>fast.colors[k+2]:fast.colors[k]<fast.colors[k+2]);
  }
  assert.ok(near>=10);
  assert.equal(new Set(fast.smoke.geometry.index.array.slice(0,fast.smoke.geometry.drawRange.count)).size,fast.smoke.geometry.drawRange.count);
  const car={x:0,z:35,heading:0,speed:35},births=fast.contactIndex;
  for(const part of [{grounded:false},{inWater:true},{recovering:true},{rollover:{gap:1}}]){
    for(let i=0;i<9;i++)fast.update(1/30,{...car,...part,z:car.z++},true,'sand',{id:'world-sahara'});
    assert.equal(fast.contactIndex,births);
  }
  assert.ok(!fast.pool.some(p=>p.contact&&p.life));
  fast.reset();
  assert.equal(fast.contactIndex,0);
  assert.equal(run(8,60).contactIndex,0);
});

test('old tyre prints keep their sand, snow or asphalt treatment through surface changes',()=>{
  const fx=new DriftEffects(new Scene(),new Texture());
  const d={x:0,y:0,z:0,heading:0,speed:18,grounded:true,slip:.5};
  const move=(surface,config)=>{
    for(let i=0;i<3;i++){
      d.z+=.3;
      fx.update(1/60,d,true,surface,config);
    }
  };
  const prints=fx.trailGeometry.attributes.aPrint;
  move('sand',{brasil:'costa'});
  const sand=prints.array.slice(0,fx.trailIndex*6*prints.itemSize);
  assert.ok(sand.length>0&&prints.getY(0)===1);
  move('asphalt',{brasil:'costa'});
  const road=(fx.trailIndex-1)*6;
  assert.notEqual(prints.getX(road),prints.getX(0));
  assert.ok(prints.getZ(road)<prints.getZ(0));
  move('track',{id:'world-norway'});
  assert.equal(prints.getW((fx.trailIndex-1)*6),1);
  assert.equal(prints.getW(road),0);
  assert.deepEqual(prints.array.slice(0,sand.length),sand);
  assert.equal(prints.array.byteLength,prints.count*4);
});

test('a rollover, rescue or pose discontinuity cannot bridge two tyre paths with smoke or marks',()=>{
  for(const gap of [{respawned:true},{rollover:{gap:1}},{sink:{}},{offStage:true},{z:2.9},{z:80}]){
    const fx=new DriftEffects(new Scene(),new Texture());
    const d={x:0,y:0,z:0,heading:0,speed:17,grounded:true,slip:.41};
    const move=p=>fx.update(.025,{...d,...p},true,'asphalt');
    move({});move({z:.42});
    const marks=fx.trailIndex,puffs=fx.smokeIndex;
    assert.ok(marks===2&&puffs>0);
    move({z:.84,...gap});
    assert.equal(fx.trailIndex,marks);
    assert.equal(fx.smokeIndex,puffs);
    const z=gap.z??.84;
    move({z:z+.42});move({z:z+.84});
    assert.ok(fx.trailIndex>marks&&fx.smokeIndex>puffs);
  }
});

test('engine smoke responds to the crosswind at 30 and 120 Hz, ballistic sparks stay independent',()=>{
  const run=(wind,fps)=>{
    const fx=new DriftEffects(new Scene(),new Texture());
    fx.windX=wind;fx.windZ=0;
    for(const [i,p] of fx.particles.slice(0,2).entries()){
      Object.assign(p,{life:1,duration:1,cloud:!i,fume:!i,gravity:i?17:0,vx:0,vy:1,vz:0,size:1,opacity:1});
    }
    fx.activeCount=2;
    for(let i=0;i<fps*.5;i++)fx.update(1/fps,{x:0,y:0,z:0,speed:0,heading:0},true,'asphalt');
    return fx.positions;
  };
  const a=run(4,30),b=run(4,120),c=run(-4,30);
  assert.ok(a[0]>.4&&Math.abs(a[0]+c[0])<1e-5);
  assert.ok(Math.abs(a[0]-b[0])<1e-5);
  assert.equal(a[3],0);
  assert.equal(c[3],0);
});
