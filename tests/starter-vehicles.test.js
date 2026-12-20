import {productionCount} from './roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3,Box3 } from 'three';
import { ORIGINAL_VEHICLES,SURFACES } from '../src/config.js';
import { VEHICLES as WORKSHOP } from '../src/game-catalog.js';
import { DriveModel } from '../src/physics.js';
import { buildVehicle,setBrakeLights } from '../src/vehicles.js';
import { animateVehicle } from '../src/vehicle-pose.js';
import { inspectVehicle } from '../scripts/vehicle-qa.mjs';
import { disposeVehicle } from '../src/vehicle-modeler.js';
import { provingGround,runFor,measureVehicle,measureLap,FAST_TEST_TRACK } from '../scripts/starter-vehicle-benchmark.mjs';

const metrics=ORIGINAL_VEHICLES.map(measureVehicle);

test('starter cars retain legacy cruise ceilings and controllable steering',()=>{
  assert.deepEqual(Object.values(SURFACES).map(s=>s.speed),[21,18,19,16,16.5]);
  for(const vehicle of ORIGINAL_VEHICLES.slice(0,3)){
    const car=new DriveModel(provingGround,vehicle);runFor(car,30);
    assert.ok(Math.abs(car.speed-21*vehicle.speed)<.1,`${vehicle.id}: ${car.speed*3.6} km/h`);
    const z=car.z;runFor(car,1);assert.ok(car.z-z>=20,'cruise must move the simulation, not only the speedometer');
    runFor(car,.5,{steer:1});assert.ok(Math.abs(car.angularSpeed)>1,'full steering must still turn at cruise');
    runFor(car,.35,{steer:-1});assert.ok(car.angularSpeed>0,'countersteering must remain available');
  }
});

test('base cars have close straight-line performance and different measurable advantages',()=>{
  const [truck,rally,roadster]=metrics;
  assert.ok(roadster.topSpeed>rally.topSpeed&&rally.topSpeed>truck.topSpeed);
  assert.ok(roadster.topSpeed/truck.topSpeed<1.10,'the roadster must not run away on every straight');
  assert.ok(rally.secondsTo15<roadster.secondsTo15&&rally.secondsTo15<truck.secondsTo15);
  assert.ok(truck.secondsTo15/rally.secondsTo15<1.16,'launch gap is too large for base cars');
  assert.ok(truck.stopFrom18<rally.stopFrom18&&rally.stopFrom18<roadster.stopFrom18);
  assert.ok(rally.cornerRetention>truck.cornerRetention&&rally.cornerRetention>roadster.cornerRetention);
  assert.ok(roadster.slideAngleDegrees>truck.slideAngleDegrees&&truck.slideAngleDegrees>rally.slideAngleDegrees);
  assert.ok(rally.gravelSlideDegrees<truck.gravelSlideDegrees&&truck.gravelSlideDegrees<roadster.gravelSlideDegrees);
  for(const result of metrics){assert.ok(result.wetStopFrom18>result.stopFrom18*1.3);assert.ok(result.cornerRetention>.75&&result.cornerRetention<.96);assert.ok(result.recoverySeconds<1);}
});

test('the roadster converts top speed into the quickest lap on an actual fast course',()=>{
  const laps=ORIGINAL_VEHICLES.map(v=>measureLap(v,FAST_TEST_TRACK));
  for(const lap of laps){assert.ok(lap.seconds>20&&lap.seconds<60);assert.equal(lap.wallContactSeconds,0);}
  assert.ok(laps[2].seconds<laps[0].seconds&&laps[2].seconds<laps[1].seconds);
  assert.ok(laps[0].seconds/laps[2].seconds<1.10);
});

test('acceleration and braking transfer load between axles and pitch the sprung mass in opposite directions',()=>{
  for(const v of ORIGINAL_VEHICLES){
    const car=new DriveModel(provingGround,v);runFor(car,.7);
    assert.ok(car.frontLoad<v.handling.frontWeight);assert.ok(car.bodyPitch>0);
    assert.ok(Math.abs(car.frontLoad+car.rearLoad-1)<1e-12);
    car.vz=car.speed=18;runFor(car,.7,{brake:true});
    assert.ok(car.frontLoad>v.handling.frontWeight);assert.ok(car.bodyPitch<0);
  }
});

test('mass affects real acceleration and stopping distance rather than only a garage statistic',()=>{
  const v=ORIGINAL_VEHICLES[0],heavy={...v,handling:{...v.handling,mass:v.handling.mass*1.5}};
  const lightCar=new DriveModel(provingGround,v),heavyCar=new DriveModel(provingGround,heavy);
  runFor(lightCar,1);runFor(heavyCar,1);assert.ok(lightCar.speed>heavyCar.speed*1.1);
  for(const car of [lightCar,heavyCar]){car.reset(provingGround);car.vz=car.speed=18;runFor(car,1,{brake:true});}
  assert.ok(heavyCar.speed>lightCar.speed+2);
});

test('corner loads lean the body toward the loaded outside wheels and settle without idle vibration',()=>{
  for(const v of ORIGINAL_VEHICLES){
    const car=new DriveModel(provingGround,v);runFor(car,3);runFor(car,.8,{steer:.6});
    assert.ok(Math.abs(car.bodyRoll)>.005);assert.ok(car.leftLoad!==car.rightLoad);
    assert.equal(Math.sign(car.bodyRoll),Math.sign(car.lateralAcceleration));
    assert.equal(Math.sign(car.leftLoad-car.rightLoad),Math.sign(car.lateralAcceleration));
    runFor(car,5,{brake:true});
    assert.ok(Math.abs(car.bodyRoll)<.0001);assert.ok(Math.abs(car.bodyPitch)<.0001);
    assert.ok(Math.abs(car.heave)<.0001);
    car.reset(provingGround);runFor(car,2,{brake:true});
    assert.equal(car.bodyRoll,0);assert.equal(car.bodyPitch,0);assert.equal(car.heave,0);
  }
});

test('springs, load transfer and driving remain comparable at 60 and 120 Hz during a maneuver',()=>{
  for(const v of ORIGINAL_VEHICLES){
    const cars=[60,120].map(hz=>{const c=new DriveModel(provingGround,v);runFor(c,2,{hz});runFor(c,.7,{hz,steer:.55});runFor(c,.5,{hz,brake:true});return c;});
    assert.ok(Math.abs(cars[0].speed-cars[1].speed)<.15);
    assert.ok(Math.abs(cars[0].bodyRoll-cars[1].bodyRoll)<.012);
    assert.ok(Math.abs(cars[0].bodyPitch-cars[1].bodyPitch)<.012);
  }
});

test('all workshop production models pass mesh QA and keep braking confined to rear lenses',()=>{
  assert.equal(WORKSHOP.length,productionCount);
  for(const v of WORKSHOP){
    const model=buildVehicle(v),qa=inspectVehicle(model);assert.deepEqual(qa.errors,[],v.id);
    assert.ok(qa.triangles>18000&&qa.triangles<45000);assert.ok(qa.primitives<38);
    const aspect=qa.dimensions[2]/qa.dimensions[0];
    const reference={bambino:2.09,sovereign:2.24,gullwing:2.08,deuce:2.06,fairwind:1.97,boxer:2.23,
      neun:2.23,molsheim:2.09,modena:2.25,willy:1.61,gelande:1.98,apex:1.92,coda:2.03,velo:1.76,stratos:1.89,'c7-sport':1.94,
      borough:1.82,kafer:2,mustang:2.15,charger:2.18,viper:2.06,hakone:2.1,aichi:2.01,rotor:2.02,midori:1.97,
      hachiro:1.94,delta:1.82,turbine:1.73,rosso:1.93,enduro:1.88,volt:2.06,trailmaster:1.95,dune:1.94,superbird:2.25,miura:2.05,cuneo:1.93,testa:2.05,woking:2.05,tridente:2.14,p1:2.12,spyder:2.21,zen:2.09,alsace16:2.16,'zeta-c':2.00,iska:2.20,serpe:2.29,
      'stern-a':2.14,'gulf-gt':2.04,'b95':1.91,'suzuka':2.15,
      'ingol':2.05,'fuji':2.14,'azur':2.09,'vantor':2.18,
      'munich':2.31,'crown':2.37,'boxer-s':2.19,'fiera':2.27,
      'stelva':2.14,'ursa-sv':2.34,'cayen':2.27,'ranger-sv':2.13,
      'silber-300':2.41,'sovereign-e':2.58,'speed56':2.29,'belle-57':2.54,
      'siete':2.43,'yang':2.32,'neyo':2.15,'cyber':2.22,
      'paris-2':2.38,'burbuja':1.6,'montane-110':2.32,'d21':2.58,
      'rocoso':2.26,'fenix77':2.42,'stinger63':2.34,'tempesta':2.44,
      'boreal22':2.2,'selene4':2.24,'ingol-s':2.04,'lago37':2.02,
      'kaze240':2.42,'sakura-na':2.06,'hako71':2.51,'sen-2':2.10,
      'ingol-q':2.12,'sangue':2.26,'stern-63':2.22,'levanto':2.28,
      'jade-y':2.26,'zeta-7x':2.14,'neyo-el':2.2,'avatar-11':2.22,
      'flecha88':2.08,'corsa04':2.55,'kurz17':2,'marano49':2.47,
      'prisma74':2.37,'onix-h':2.09,
      'recreo':2.34,'sorbet':1.97,'metro-v8':2.38,sabai:1.87,landau:1.575,axol:1.239,pipo:1.617}[v.id];
    assert.ok(Math.abs(aspect-reference)<.04,'workshop silhouette including mirrors and side exhausts');
    assert.equal(model.materials.paint.clearcoat,1);
    for(const slot of model.wheelSlots)assert.ok(Math.abs(slot.steer.position.y-slot.radius)<1e-6);
    const lights=new Box3();model.group.traverse(o=>{if(o.isMesh&&model.brakeMaterials.includes(o.material))lights.union(new Box3().setFromObject(o));});
    // The microcar's entire body is only 2.355 m long. Check both
    // extremities against the actual trailing edge in vehicle space.
    if(v.id==='burbuja'||v.id==='landau'||v.id==='axol'||v.id==='pipo'||v.handling.tricycle){
      assert.ok(lights.max.z<-.45*v.bodyLength&&lights.min.z>-.554*v.bodyLength);
    }else assert.ok(lights.max.z<-1.4);
    setBrakeLights(model.brakeMaterials,1);assert.ok(model.materials.brakes.emissiveIntensity>2);
    assert.equal(model.materials.calipers.emissiveIntensity,1);assert.equal(model.materials.calipers.emissive.getHex(),0);
    disposeVehicle(model);
  }
});

test('body suspension never lifts wheel contacts, steering uses separate inner and outer angles, and pause freezes rolling',()=>{
  for(const v of ORIGINAL_VEHICLES){
    const model=buildVehicle(v),before=model.wheelSlots.map(s=>s.steer.getWorldPosition(new Vector3()));
    const pose={pitch:0,roll:0,steer:1,steeringAngle:-.35,speed:18,bodyRoll:.09,bodyPitch:-.04,heave:-.03};
    animateVehicle(model,pose,.1,true);
    model.wheelSlots.forEach((slot,i)=>assert.ok(slot.steer.getWorldPosition(new Vector3()).distanceTo(before[i])<1e-9));
    const inner=model.frontWheels.find(w=>w.userData.side===-1),outer=model.frontWheels.find(w=>w.userData.side===1);
    assert.ok(Math.abs(inner.rotation.y)>Math.abs(outer.rotation.y));
    assert.equal(model.bodyRig.rotation.z,.09);assert.equal(model.bodyRig.position.y,-.03);
    const rotation=model.wheels[0].rotation.x;animateVehicle(model,pose,.1,false);assert.equal(model.wheels[0].rotation.x,rotation);
    assert.ok(Math.abs(rotation-18*.1/model.wheelRadius)<1e-9);disposeVehicle(model);
  }
});
