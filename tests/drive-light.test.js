import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {DrivingLights} from '../src/drive-light.js';
import {BrakeEffects} from '../src/brake-effects.js';
import {VEHICLES} from '../src/game-catalog.js';
import {buildVehicle} from '../src/vehicles.js';
import {animateVehicle} from '../src/vehicle-pose.js';

test('race lamps anchor to the fitted lenses and follow both suspension and road pitch across the grid',()=>{
  const scene=new T.Scene(),car=new T.Group(),lights=new DrivingLights(scene);
  scene.add(car);
  car.position.set(122,17,67);car.rotation.y=1.23;
  const pose={speed:19,pitch:.13,roll:.16,bodyPitch:.075,bodyRoll:-.07,heave:.045};
  const wet=[new T.Vector4(),new T.Vector4()];
  for(const vehicle of VEHICLES){
    const model=buildVehicle(vehicle,{previewKit:{}});
    car.add(model.group);
    lights.bind(model);
    animateVehicle(model,pose);
    lights.update(pose,1/60,1,'snow',true,.7,0,wet);
    scene.updateMatrixWorld();
    for(const [i,light] of lights.front.entries()){
      const stop=model.serviceCar?.stops?.find(q=>(i?1:-1)*q[0]>.16);
      const tail=new T.Vector3().copy(wet[i]);
      assert.ok(Number.isFinite(tail.length())&&wet[i].w>.5,vehicle.id);
      if(stop)assert.ok(tail.distanceTo(model.bodyRig.localToWorld(new T.Vector3(...stop)))<1e-5,vehicle.id);
      const p=light.position;
      assert.ok(p.x*(i?1:-1)>.18&&p.y>.12&&p.y<1.12&&p.z>1,vehicle.id);
      const expect=p.clone().divide(model.bodyRig.getWorldScale(new T.Vector3()));
      assert.ok(model.bodyRig.localToWorld(expect).distanceTo(light.getWorldPosition(new T.Vector3()))<1e-5,vehicle.id);
      const aim=light.target.getWorldPosition(new T.Vector3()).sub(light.getWorldPosition(new T.Vector3())).normalize();
      assert.ok(aim.y>.09&&aim.x>.8,vehicle.id);
      assert.ok(light.isSpotLight&&!light.castShadow&&light.intensity>1);
    }
    const braking=wet[0].w;
    lights.update(pose,1/60,1,'snow',true,0,0,wet);
    assert.ok(wet.every(v=>v.w>0&&v.w<=.13&&v.w<braking/5),vehicle.id);
    assert.equal(scene.getObjectsByProperty('name','headlight-air').length,1);
    car.remove(model.group);model.dispose();
  }
});

test('headlight scatter is additive, depth tested, pausable and optional without losing scene lights',()=>{
  const scene=new T.Scene(),lights=new DrivingLights(scene),model=buildVehicle(VEHICLES[0]);
  lights.bind(model);
  const drive={speed:27},tick=(dt,dark,effects,depth)=>lights.update(drive,dt,dark,'clear',effects,0,depth);
  tick(.01,0,true);
  const day=lights.front[0].intensity;
  assert.equal(lights.dust.visible,false);
  tick(.02,1,true);
  const travel=lights.uniforms.travel.value;
  assert.ok(lights.front[0].intensity>day*4);
  for(const o of [lights.air,lights.dust]){
    assert.ok(o.visible&&o.material.depthTest&&!o.material.depthWrite);
    assert.equal(o.material.blending,T.AdditiveBlending);
  }
  tick(0,1,false);
  assert.equal(lights.uniforms.travel.value,travel);
  assert.ok(!lights.air.visible&&!lights.dust.visible&&lights.front[0].intensity>day);
  tick(.02,1,true,1.65);
  assert.ok(!lights.air.visible&&lights.front.every(l=>l.intensity===0));
  model.materials.headlights.emissiveIntensity=0;
  tick(.02,1,true,0);
  assert.ok(!lights.air.visible&&lights.front.every(l=>l.intensity===0));
  model.dispose();
});

test('stop lamps, exhaust pulse and optional underglow light the scene without stacking floor decals',()=>{
  const scene=new T.Scene(),lights=new DrivingLights(scene),brakes=new BrakeEffects(scene,new T.Texture());
  const model=buildVehicle(VEHICLES.find(v=>v.id==='coda'),{previewKit:{neon:1,flame:3}});
  lights.bind(model);brakes.bind(model);
  const drive={speed:23,braking:true,brake:1};
  lights.update(drive,.02,1,'snow',true,brakes.update(drive,null,true,false));
  assert.ok(!brakes.glow.visible&&lights.tail.every(l=>l.light.intensity>0));
  model.power.update({dt:.02,speed:83,transmission:{flash:1,rpm:4800,load:1},lightSpill:lights.spill});
  lights.update(drive,.02,1,'snow',true,0);
  assert.ok(lights.neon.visible&&lights.neon.intensity>0);
  assert.ok(!model.group.getObjectByName('Luz bajo el chasis')?.visible);
  const flash=lights.tail.filter(l=>l.light.intensity>0);
  assert.equal(flash.length,1);
  assert.ok(flash[0].light.position.z<model.brakeRearZ);
  assert.ok(flash[0].light.color.equals(lights.spill.color));
  lights.reset();
  assert.ok(lights.tail.every(l=>l.light.intensity===0));
  const stock=buildVehicle(VEHICLES[1],{previewKit:{}});
  lights.bind(stock);lights.update(drive,.01,1,'snow',true,0);
  assert.ok(!lights.neon.visible&&lights.tail.every(l=>l.light.intensity===0));
  stock.dispose();model.dispose();
});
