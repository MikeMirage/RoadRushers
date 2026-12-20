import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Circuit} from '../src/circuit.js';
import {createDrive} from '../src/rally-drive.js';
import {VEHICLES} from '../src/game-catalog.js';
import {playgroundTracks} from '../src/playground.js';
import {iceAt,snowPatches,snowSurface,PATCH_COUNT} from '../src/snowpack.js';
import {EnvironmentLook} from '../src/environment-look.js';
import {DriftEffects} from '../src/drift-effects.js';
import {disposeSceneGroup} from '../src/basic-scene.js';

const route=id=>new Circuit(playgroundTracks().find(t=>t.id===id));
const circuit=route('world-norway'),pickup=VEHICLES.find(v=>v.id==='coda');

test('the ice field is per route and blends out before the bank',()=>{
  const field=snowPatches(circuit);
  assert.equal(field,snowPatches(circuit));
  assert.equal(field.length,4*PATCH_COUNT);
  for(let i=0;i<field.length;i+=4){
    const x=field[i],z=field[i+1];
    assert.equal(iceAt(field,x,z,-2),1);
    assert.equal(iceAt(field,x,z,-.6),.5);
    assert.equal(iceAt(field,x,z,0),0);
  }
  const car=createDrive(circuit,pickup),other=createDrive(circuit,pickup);
  const base=Object.freeze({grip:9.5,speed:1});
  car.reset(circuit,.266);
  const frozen=snowSurface(car,base),packed=snowSurface(other,base);
  assert.ok(frozen.grip<packed.grip*.45);
  assert.equal(frozen.speed,base.speed);
  assert.equal(snowSurface(car,base),frozen);
  car.homologated=true;
  assert.equal(snowSurface(car,base),base);
  assert.equal(snowSurface(createDrive(route('world-sahara'),pickup),base),base);
});

test('the same steering pulse leaves more lateral momentum on every icy bend',()=>{
  for(const vehicle of [pickup,{...pickup,handling:null}]){
    const steer=u=>{
      const car=createDrive(circuit,vehicle);
      car.reset(circuit,u);
      car.speed=22;car.vx=22*Math.sin(car.heading);car.vz=22*Math.cos(car.heading);
      for(let i=0;i<60;i++)car.step(1/120,i<36?.7:0,'track','snow','normal',false,1);
      assert.equal(car.vehicle,vehicle);
      return car.slip;
    };
    const baseline=steer(.15);
    assert.ok(baseline>.32,'packed snow should still slide after lifting the steering');
    for(const u of [.266,.404,.802,.906])assert.ok(steer(u)>1.13*baseline);
  }
});

test('countersteering catches a snow slide and steering release eventually settles',()=>{
  const drive=input=>{
    const car=createDrive(circuit,pickup);
    car.reset(circuit,.085);
    car.speed=22;car.vx=22*Math.sin(car.heading);car.vz=22*Math.cos(car.heading);
    const tick=steer=>car.step(1/120,steer,'track','snow','normal',false,1);
    for(let i=0;i<38;i++)tick(.7);
    for(let i=0;i<37;i++)tick(input);
    const angle=car.driftAngle;
    for(let i=0;i<220;i++)tick(0);
    return {angle,settled:car.driftAngle};
  };
  const coast=drive(0),correct=drive(-.6);
  assert.ok(Math.abs(coast.angle)>.25);
  assert.ok(Math.abs(correct.angle)<Math.abs(coast.angle)*.58);
  assert.ok(Math.abs(correct.settled)<.04);
});

test('snowfall is reused on restart, respects motion settings and stays out of the desert',()=>{
  const scene=new T.Scene();scene.background=new T.Color();
  const world={scene,circuit,weatherId:'snow',environment:new T.Group(),sun:new T.DirectionalLight(),
    sunOffset:new T.Vector3(55,64,50),hemisphere:new T.HemisphereLight(),penumbra:.1,
    car:new T.Group(),renderer:{toneMappingExposure:1,domElement:{}},renderPipeline:{setLens(){}},
    cameraRig:{reducedMotionQuery:{matches:false}},roadMesh:{visible:false},driftEffects:{}};
  const data=new Map(),look=new EnvironmentLook(world,{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)});
  look.begin();
  const flakes=look.flakes;
  assert.ok(flakes.visible&&flakes.geometry.drawRange.count>0);
  assert.equal(look.uniforms.icePatches.value,snowPatches(circuit));
  look.save({...look.saved,flurry:0,spindrift:88});
  look.begin();
  assert.equal(look.flakes,flakes);
  assert.equal(world.environment.children.length,1);
  assert.equal(flakes.geometry.drawRange.count,0);
  assert.equal(look.uniforms.prlWeather.value.z,.88);
  look.apply(look.original);look.tick(.03);
  world.cameraRig.reducedMotionQuery.matches=true;
  look.tick(.03);
  assert.equal(look.uniforms.prlClock.value,.03);
  assert.equal(flakes.visible,false);
  disposeSceneGroup(world.environment);world.environment=new T.Group();
  world.circuit=route('world-sahara');world.weatherId='clear';look.begin();
  assert.equal(look.flakes,null);
  assert.equal(look.uniforms.prlWeather.value.z,0);
  look.uniforms.prlField.value.dispose();
});

test('rolling through snow prints two tracks and lifts powder without a drift',()=>{
  const fx=new DriftEffects(new T.Scene(),new T.Texture());
  const car={x:0,y:0,z:0,heading:0,speed:24,slip:0,grounded:true};
  const step=()=>{car.z+=.4;fx.update(1/60,car,true,'track',circuit.config);};
  for(let i=0;i<25;i++)step();
  assert.equal(fx.trailIndex,48);
  assert.ok(fx.contactIndex>0);
  assert.ok(fx.pool.some(p=>p.life>0&&p.cloud&&p.jet&&!p.sand));
  const count=fx.contactIndex;
  car.grounded=false;
  for(let i=0;i<20;i++)step();
  assert.equal(fx.trailIndex,48);
  assert.equal(fx.contactIndex,count);
});
