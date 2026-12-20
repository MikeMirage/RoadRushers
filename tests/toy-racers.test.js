import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {customCar,validateKit} from '../studio/p2/fitment.js';
import {FlyingLap} from '../studio/p2/film-lap.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

const landau=VEHICLES.find(v=>v.model==='landau');

test('Landau has an independent raised basket, paired hinges and narrow spoked wheels in both render paths',()=>{
  assert.equal(landau.powertrain,voicing('landau').powertrain);
  assert.equal(landau.powertrain.engine,'F2');
  assert.equal(landau.powertrain.gears,4);
  for(const service of [true,false]){
    const {root,wheels,lights,stops,opt,loose,suspension}=buildCar('landau',{batch:false,service});
    const count=name=>root.getObjectsByProperty('name',name).length;
    assert.equal(count('Cabeza del piloto'),1);
    assert.equal(count('Ballena de capota'),8);
    assert.equal(count('Eje de capota'),2);
    assert.equal(count('Tijera anterior'),2);
    assert.equal(count('Tijera posterior'),2);
    assert.equal(count('Radio de alambre'),64);
    assert.equal(count('Banda de marfil'),4);
    assert.equal(count('Cola de escape'),2);
    assert.equal(count('Intermitente'),4);
    assert.equal(loose.filter(p=>p.name==='Retrovisor').length,2);
    assert.equal(lights.filter(l=>l.amplitude===1).length,2);
    assert.equal(stops.length,3);
    assert.equal(landau.bodyWidth,(2*opt.rearAxle+opt.rearWidth)*opt.scale);
    assert.equal(landau.handling.wheelbase,(opt.front-opt.rear)*opt.scale);
    assert.ok(opt.rearRadius>opt.radius);
    for(const {pivot,radius,width,front} of wheels){
      assert.equal(pivot.position.y,radius);
      assert.equal(radius,front?opt.radius:opt.rearRadius);
      assert.ok(Math.abs(pivot.position.x)-width/2>Math.max(...opt.hull.map(row=>row[1])));
    }
    for(const {mesh,mount,pivot} of suspension.links){
      if(mesh.name.startsWith('Palier')||mesh.name.startsWith('Brazo inferior'))assert.equal(mount.y,pivot.position.y);
    }
  }
});

test('Landau cinema rolls each wheel along its own arc without slipping or changing the parked pose',()=>{
  const car=customCar('landau',validateKit('landau',{tires:2,brakes:2,rims:3}));
  const pose=()=>car.wheels.map(w=>[w.pivot.rotation.y,w.spin.rotation.x]);
  const initial=pose();
  const lap=new FlyingLap();
  for(const time of [.4,2.31,5.98,9.51,12.94]){
    const {distance,yaw}=lap.pose(car,time,13,1/60).state;
    for(const wheel of car.wheels){
      const arc=distance-wheel.pivot.position.x*(yaw<-.1?yaw+2*Math.PI:yaw);
      assert.ok(Math.abs(wheel.spin.rotation.x*wheel.radius-arc)<1e-9);
    }
    lap.restore();
    assert.deepEqual(pose(),initial);
  }
});

test('Landau keeps the driver strip, auxiliary lights and kit mounts clear of the pram handle',()=>{
  for(const tier of [1,2,3]){
    const kit=validateKit('landau',{visorMode:3,bodykit:2,engine:tier,turbo:tier,wing:tier,exhaust:tier,neon:1});
    const car=customCar('landau',kit);
    assert.ok(car.visorAspect>5&&car.visorAspect<13);
    assert.equal(car.lights.filter(l=>l.amplitude===.28).length,4);
    assert.equal(car.power.outlets.length,tier===3?4:tier);
    const pod=car.loose.find(p=>p.name==='Rampa de faros');
    assert.ok(pod.position.y<.72&&pod.position.z>car.opt.nose);
    if(tier>1){
      const spoiler=car.loose.find(p=>p.name===(tier===3?'Doble plano':'Puente GT'));
      assert.ok(spoiler.position.z<car.opt.back);
      assert.ok(spoiler.position.y<1.44);
    }
  }
});
