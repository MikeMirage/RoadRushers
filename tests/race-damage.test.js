import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Texture,Vector3} from 'three';
import {Circuit} from '../src/circuit.js';
import {playgroundTracks} from '../src/playground.js';
import {VEHICLES} from '../src/game-catalog.js';
import {createDrive} from '../src/rally-drive.js';
import {resolveCarContacts} from '../src/race.js';
import {steeringShake} from '../src/race-damage.js';
import {RallyTape} from '../src/rally-tape.js';
import {CameraRig} from '../src/camera.js';
import {damageEmitter,emitDamage} from '../src/damage-plume.js';
import {DriftEffects} from '../src/drift-effects.js';

const route=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'));
const car=(model='vier')=>createDrive(route,VEHICLES.find(v=>v.model===model));
const hit=(c,x,z,strength=1,y=.2)=>c.applyImpact({panel:{x,y,z},strength});
function run(c){
  for(let i=0;i<240;i++)c.step(1/120,0,'track','clear');
  return c.speed;
}

test('hard knocks cost power and damping only to that driver, leaving homologated times reproducible',()=>{
  const clean=car(),d=car(),trial=car(),brush=car();
  const original=d.vehicle,originalPower=original.handling.engineForce;
  hit(brush,0,1,.24);
  assert.equal(brush.wear,null);
  hit(d,0,1);hit(trial,0,1);trial.homologated=true;
  const standard=run(clean);
  assert.equal(run(trial),standard);
  assert.equal(run(brush),standard);
  assert.ok(run(d)<standard);
  assert.equal(d.impaired.handling.engineForce,originalPower*.88);
  assert.ok(d.impaired.handling.dampingRatio<original.handling.dampingRatio);
  assert.equal(d.vehicle,original);
  assert.equal(original.handling.engineForce,originalPower);
  assert.equal(clean.wear,null);
});

test('wear is a per-hit snapshot and survives a rescue but not the next run',()=>{
  const d=car(),tape=new RallyTape();
  tape.record(0,d);
  hit(d,-.91,.49,.63);tape.record(.1,d);
  const left=d.wear;
  assert.ok(left.wheelFL>0&&left.severity===0);
  hit(d,0,1);tape.record(.2,d);
  assert.equal(tape.sample(.05).wear,null);
  assert.equal(tape.sample(.1).wear,left);
  assert.equal(left.engine,undefined);
  const worn=d.wear;
  d.rally.rescueHold={elapsed:2};
  d.excursion(1/120);
  assert.ok(d.respawned);
  assert.equal(d.wear,worn);
  assert.ok(d.impaired);
  d.reset(route,0);
  assert.equal(d.wear,null);
  assert.equal(d.impaired,null);
});

test('impact position selects engine, tailpipe or one corner in car coordinates',()=>{
  const d=car();
  d.heading=Math.PI/2;
  d.applyImpact({x:d.x+1.55,z:d.z,strength:1});
  assert.equal(d.wear.engine,1);
  assert.equal(d.wear.exhaust,undefined);
  d.applyImpact({x:d.x-.48,z:d.z-.95,strength:1});
  assert.equal(d.wear.wheelRR,1);
  assert.equal(d.wear.wheelRL,undefined);
  const rear=car('c992'),ev=car('volt'),roof=car();
  hit(rear,0,-1);hit(ev,0,-1);hit(roof,1,1,1,.95);
  assert.equal(rear.wear.engine,1);
  assert.ok(rear.wear.exhaust>0);
  assert.equal(ev.wear.exhaust,undefined);
  assert.equal(roof.wear.wheelFR,undefined);
});

test('car contact attributes opposite ends to the two cars',()=>{
  const a=car(),b=car();
  a.heading=b.heading=0;
  a.x=b.x=a.z=0;b.z=2.8;a.vz=22;
  assert.ok(resolveCarContacts([{drive:a},{drive:b}],route)>0);
  assert.ok(a.wear.engine&&b.wear.exhaust);
});

test('smoke waits for substantial local wear and builds up gradually on both ends',()=>{
  const pose={x:0,y:0,z:0,vx:0,vz:24,heading:0,speed:24,grounded:true,throttle:1};
  for(const z of [1,-1]){
    const d=car(),state=damageEmitter(),fx=new DriftEffects(new Scene(),new Texture());
    const plume=()=>{
      fx.reset();
      emitDamage(fx,state,{...pose,wear:d.wear},1);
      return {count:fx.smokeIndex,opacity:fx.particles[0].opacity};
    };
    for(let i=0;i<3;i++)hit(d,0,z,.52);
    assert.equal(plume().count,0);
    hit(d,0,z,.5);
    const wisps=plume();
    hit(d,0,z,1);
    const dense=plume();
    assert.ok(wisps.count>0&&wisps.count<dense.count);
    assert.ok(wisps.opacity>0&&wisps.opacity<dense.opacity);
    assert.ok(dense.opacity<=.66&&dense.count<=53);
    fx.reset();
  }
});

test('a local leak fades out in simulation time, even after a replay cut or a rescue',()=>{
  for(const z of [1,-1]){
    const d=car(),tape=new RallyTape();
    const now=()=>d.interpolated(1);
    const sample=pose=>{
      const fx=new DriftEffects(new Scene(),new Texture());
      emitDamage(fx,damageEmitter(),pose,.2);
      return fx.particles.slice(0,fx.smokeIndex);
    };
    const ticks=n=>{for(let i=0;i<n;i++)d.step(1/120,0,'track','clear',undefined,false,0);};
    ticks(360); // The clock starts before the first leak.
    hit(d,0,z);
    const wear=d.wear;
    tape.record(0,d);
    const burst=sample(now());
    assert.ok(burst.length>0&&burst.every(p=>p.fume&&p.duration<(z>0?.75:.58)));
    ticks(120);
    const fading=sample(now());
    assert.ok(fading.length&&fading[0].opacity<burst[0].opacity);
    tape.record(1,d);
    ticks(90);
    assert.equal(sample(now()).length>0,z>0,'exhaust clears before the engine');
    ticks(90);
    assert.equal(sample(now()).length,0);
    assert.equal(d.wear,wear);
    tape.record(2.5,d);
    assert.ok(sample(tape.sample(.5)).length);
    assert.equal(sample(tape.sample(2.4)).length,0);
    d.rally.rescueHold={elapsed:2};
    d.excursion(1/120);
    assert.equal(sample(now()).length,0);
    ticks(1); // The next simulation tick accepts fresh scenery damage.
    hit(d,.9,.2);
    hit(d,0,z,.38);
    assert.equal(sample(now()).length,0,'wheel hits and scrapes leave an old leak alone');
    hit(d,0,z);
    assert.ok(sample(now()).length,'a new hard hit can briefly vent a fully damaged part');
  }
});

test('engine and exhaust bursts have independent clocks and leave no particles behind',()=>{
  const d=car(),fx=new DriftEffects(new Scene(),new Texture());
  const tick=n=>{
    for(let i=0;i<n;i++){
      for(let j=0;j<4;j++)d.step(1/120,0,'track','clear',undefined,false,0);
      fx.update(1/30,d.interpolated(1),true,'asphalt',{});
    }
    return fx.particles.filter(p=>p.life>0&&p.fume);
  };
  hit(d,0,1);
  assert.ok(tick(15).length);
  tick(48);
  hit(d,0,-1);
  assert.ok(d.wear.exhaustAt>d.wear.engineAt);
  assert.ok(tick(6).length);
  const late=tick(26);
  assert.ok(late.length&&late.every(p=>fx.colors[fx.particles.indexOf(p)*3]<.1));
  assert.equal(tick(44).length,0);
  assert.equal(d.wear.engine,1);
  assert.equal(d.wear.exhaust,1);
});

test('a passing contact can kick the car without producing full engine and exhaust smoke',()=>{
  const a=car(),b=car();
  a.heading=b.heading=0;
  a.x=b.x=a.z=0;b.z=2.8;a.vz=30;b.vz=17;
  assert.ok(resolveCarContacts([{drive:a},{drive:b}],route)>0);
  assert.equal(a.wear.total,1);
  assert.equal(b.wear.total,1);
  assert.ok(a.wear.engine>0&&a.wear.engine<.56);
  assert.ok(b.wear.exhaust>0&&b.wear.exhaust<.56);
});

test('damage vibration follows distance and speed, never integrating into the collision kick',()=>{
  const d=car(),rig=new CameraRig({reducedMotionQuery:{matches:false}}),contact=new Vector3(.07,.01,0);
  hit(d,0,1);
  const p={...d.interpolated(1),damageTravel:7,grounded:true,speed:24};
  const before=contact.clone(),a=rig.drivingOffset(p,true,contact).clone();
  assert.ok(a.distanceTo(before)>0&&a.distanceTo(before)<.025);
  assert.deepEqual(contact,before);
  for(const change of [{speed:0},{grounded:false},{rollover:{}},{sink:{}},{wear:null}]){
    assert.equal(rig.drivingOffset({...p,...change},true,contact),contact);
  }
  assert.equal(rig.drivingOffset(p,false,contact),contact);
  rig.reducedMotionQuery.matches=true;
  assert.equal(rig.drivingOffset(p,true,contact),contact);
  d.speed=0;assert.equal(steeringShake(d),0);
  d.speed=20;d.distance=6;d.grounded=true;
  assert.ok(Math.abs(steeringShake(d))>0);
});

test('damage uses the fitted outlet and hot wheel, suppresses sparks on water or at rest',()=>{
  const emitter=damageEmitter({serviceCar:{power:{outlets:[{position:new Vector3(-.94,.33,-.61)}]}}});
  const d={x:0,y:0,z:0,vx:0,vz:14,heading:0,speed:14,grounded:true,throttle:1};
  const cloud=wear=>{
    const fx=new DriftEffects(new Scene(),new Texture());
    emitDamage(fx,emitter,{...d,wear},.15);
    return fx;
  };
  const hot=cloud({engine:1}),dark=cloud({exhaust:1}),strike=cloud({wheelRR:1});
  assert.ok(hot.particles[0].fume&&dark.particles[0].fume);
  assert.ok(hot.colors[0]>dark.colors[0]*4);
  assert.ok(dark.positions[0]<-.6&&dark.positions[2]<0);
  assert.ok(strike.dust[0]<-1.5&&strike.positions[0]>.4);
  d.inWater=true;assert.equal(cloud({wheelRR:1}).smokeIndex,0);
  d.inWater=false;d.speed=0;assert.equal(cloud({wheelRR:1}).smokeIndex,0);
});

test('a wet wheel sheds spray instead of sparks while the dry wheel keeps sparking',()=>{
  const fx=new DriftEffects(new Scene(),new Texture()),emitter=damageEmitter();
  const d={x:0,y:0,z:0,heading:0,speed:14,grounded:true,wear:{wheelRR:1,wheelRL:1}};
  fx.forestProbe=x=>({pool:x>0,height:0});
  emitDamage(fx,emitter,d,.15);
  assert.ok(fx.smokeIndex>0);
  for(let n=0;n<fx.smokeIndex;n++)assert.ok(fx.positions[n*3]<0);
  const count=fx.smokeIndex;
  emitDamage(fx,emitter,{...d,respawned:true},.15);
  assert.equal(fx.smokeIndex,count);
});

test('sunward neighbours shade dust without changing the source colour',()=>{
  const fx=new DriftEffects(new Scene(),new Texture());
  fx.sun.set(0,1,0);
  for(const i of [0,1]){fx.pool[i].sand=true;fx.opacities[i]=1;fx.sizes[i]=2;}
  fx.positions[4]=.56;
  fx.plumeLight();
  assert.ok(fx.cover[0]>0&&fx.cover[0]<=1);
  assert.equal(fx.cover[1],0);
  fx.positions[3]=8;fx.plumeLight();
  assert.equal(fx.cover[0],0);
});

test('race upgrades respect caps, soften impacts and boost only after a slide',async()=>{
  const {upgradedVehicle}=await import('../src/economy-config.js');
  const v=VEHICLES.find(v=>v.model==='s15');
  const kit={nitro:2,cage:2,lightening:2};
  const full=upgradedVehicle(v,1,5,[],kit);
  assert.equal(full.handling.mass,v.handling.mass*.96);
  assert.equal(upgradedVehicle(v,1,2,[],kit).damageScale,.85);
  assert.equal(upgradedVehicle(v,1,1,[],kit).nitro,undefined);
  assert.equal(upgradedVehicle(VEHICLES.find(v=>v.model==='p1'),1,5,[],kit).nitro,undefined);
  const c=createDrive(route,full);
  hit(c,0,1);
  assert.equal(c.wear.total,.7);
  assert.equal(c.wear.engine,.7);
  for(const hz of [30,120]){
    c.reset(route);
    Object.assign(c,{drift:.6,slip:.5,speed:14,grounded:true});
    for(let i=0;i<hz/2;i++)c.stepNitro(1/hz,1,0);
    assert.equal(c.burst,0);
    c.drift=c.slip=0;
    c.stepNitro(1/hz,1,0);
    assert.equal(c.burst,1.2);
    c.stepNitro(1/hz,1,1);
    assert.equal(c.burst,0);
    c.homologated=true;
    c.stepNitro(1/hz,1,0);
    assert.equal(c.burst,0);
    c.homologated=false;
  }
});
