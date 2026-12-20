import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {VEHICLES} from '../src/game-catalog.js';
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js';
import {animateVehicle} from '../src/vehicle-pose.js';
import {VehicleContacts} from '../src/tyre-contact.js';
import {RivalFleet} from '../src/rival-fleet.js';
import {Circuit} from '../src/circuit.js';
import {developerPractice} from '../src/developer.js';
import {createDrive} from '../src/rally-drive.js';
import {accumulateDamage} from '../src/race-damage.js';
import {damageEmitter,emitDamage} from '../src/damage-plume.js';
import {DriftEffects} from '../src/drift-effects.js';
import {roadFrame,Suspension} from '../src/road-audio.js';
import {crewCount,pitService} from '../src/team-service.js';
import {customCar,validateKit} from '../studio/p2/fitment.js';
import {mechanics} from '../studio/p2/dynamics.js';
import {defaultState} from '../studio/p2/panel.js';
import {FlyingLap} from '../studio/p2/film-lap.js';
import {footprint} from '../studio/p2/floor-dirt.js';

const vehicle=VEHICLES.find(v=>v.model==='sabai');
const pose={x:0,y:0,z:0,heading:0,speed:11,steeringAngle:-.26,grounded:true};
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);

test('Sabai has one physical fork and two rear wheels through kits, simulation, cinema and pose restoration',()=>{
  for(const service of [false,true])for(const level of [0,1,2,3]){
    const car=customCar('sabai',validateKit('sabai',{bodykit:level,rims:level,tires:level,brakes:level}),{service});
    const {wheels,suspension,opt}=car;
    assert.deepEqual(wheels.filter(w=>w.front).map(w=>w.pivot.position.x),[0]);
    const front=wheels.find(w=>w.front);
    assert.equal(suspension.links.filter(l=>l.pivot===front.pivot).length,2);
    const rig=mechanics(car),s=defaultState(car);
    rig.apply(s,true);
    for(const dt of [1/30,1/120])for(let j=0;j<12;j++){
      const k=j/11,steer=.64*(k-.5),travel=[0,0,0,0],road=[.05*k,.03*k,-.035*k,.039*k];
      rig.step(s,dt,j*dt,{steer,travel,road,lateral:.25,accel:-.41,advance:dt*18});
      suspension.update();
      close(travel[0],travel[1]);
      close(front.pivot.rotation.y,steer);
      close(front.pivot.position.y,opt.radius+.04*k);
    }
    const before=wheels.map(w=>[w.pivot.rotation.y,w.spin.rotation.x]);
    const lap=new FlyingLap().pose(car,2.3,13,1/60);
    close(front.pivot.rotation.y,Math.atan((opt.front-opt.rear)*lap.state.curvature));
    close(front.spin.rotation.x,lap.state.distance/opt.radius);
    const rear=wheels.filter(w=>!w.front);
    close((rear[0].spin.rotation.x+rear[1].spin.rotation.x)/2,lap.state.distance/opt.rearRadius);
    lap.restore();
    assert.deepEqual(wheels.map(w=>[w.pivot.rotation.y,w.spin.rotation.x]),before);
  }
});

test('three contact patches track a bank without a phantom wheel or a singular roll correction',t=>{
  const model=buildWorkshopVehicle(vehicle),pads=new VehicleContacts(new T.Scene());
  t.after(()=>{model.dispose();pads.dispose();});
  new T.Group().add(model.group);
  assert.deepEqual(model.wheelSlots.map(w=>w.side).sort(),[-1,0,1]);
  const road=(x,z)=>.18*x+.057*z;
  const at=Object.assign((x,z)=>({height:road(x,z)}),{contactHeight:road});
  animateVehicle(model,pose,1/60);
  close(model.frontWheels[0].rotation.y,pose.steeringAngle);
  pads.begin(at);
  pads.fit(model,pose);
  pads.end();
  assert.equal(pads.count,3);
  assert.ok(model.bodyRig.rotation.z>0);
  model.group.updateMatrixWorld(true);
  assert.ok(model.bodyRig.matrixWorld.elements.every(Number.isFinite));
  for(const {steer,radius} of model.wheelSlots){
    const {x,y,z}=steer.position;
    close(y-radius,road(x,z)-.02*radius);
  }
  const points=Array.from({length:4},()=>new T.Vector3()),mesh=new T.Group();
  assert.ok(footprint(model.serviceCar,mesh,points));
  close(mesh.scale.x,vehicle.handling.track*2.65);
  close(mesh.scale.z,vehicle.handling.wheelbase*2.42);
});

test('the Saharan relief samples the centred fork once and keeps both saved front channels in sync',()=>{
  const c=new Circuit(developerPractice('world-sahara',null,vehicle.id).settings.track);
  const d=createDrive(c,vehicle);
  const probes=[];
  d.circuit.sandProfile=(s,x)=>{probes.push([s,x]);return .011*s+.021*x;};
  d.grounded=true;d.heading=0;
  Object.assign(d.road,{edgeDistance:-6,offset:0,progress:0,wood:false,supported:true,tx:0,tz:1,nx:1,nz:0});
  d.stepSuspension(1/120);
  assert.equal(probes.length,3);
  close(probes[0][1],0);
  close(probes[1][1],-vehicle.handling.track/2);
  close(probes[2][1], vehicle.handling.track/2);
  const [f,other]=d.rally.contacts;
  assert.equal(f,other);
  assert.notEqual(f,0);
  const frame=roadFrame(d,'sand','track',{tricycle:true,travel:.08});
  const sound=new Suspension();
  sound.step({...frame,speed:11,wheelFL:0,wheelFR:0,wheelRL:0,wheelRR:0},1);
  const hit=sound.step({...frame,speed:11,wheelFL:.07,wheelFR:.07,wheelRL:0,wheelRR:0},1+1/60);
  assert.equal(hit.name,'compression');
  assert.equal(hit.pan,0);
});

test('Sabai rival clones turn a single fork and retain their own tyre contact positions',t=>{
  const scene=new T.Scene(),tex=new T.Texture();
  const circuit={length:500,at:()=>({y:0,pitch:0,bank:0})};
  const rivals=[-.3,.17].map((steeringAngle,i)=>({drive:{vehicle},livePose:{...pose,z:-7-2*i,steeringAngle},color:'#77ffff'}));
  const fleet=new RivalFleet(scene,{circuit,interaction:'contact',vehicle,rivals},tex);
  t.after(()=>{fleet.dispose();tex.dispose();});
  fleet.update(1/60,1,true);
  assert.equal(fleet.drawn,2);
  for(const [i,a] of fleet.actors.entries()){
    assert.equal(a.steering.length,1);
    assert.equal(a.wheels.length,3);
    close(a.steering[0].rotation.y,rivals[i].livePose.steeringAngle);
    assert.ok(a.nodes.every(o=>o.matrixWorld.elements.every(Number.isFinite)));
  }
});

test('front hits, rear engine smoke and puddle spray use actual Sabai hardware',t=>{
  const car=buildWorkshopVehicle(vehicle);
  t.after(()=>car.dispose());
  const spark=accumulateDamage({...pose,vehicle},{strength:1,panel:{x:0,z:.83,y:.1}});
  assert.equal(spark.wheelFC,1);
  assert.ok(!spark.engine&&!spark.wheelFR&&!spark.wheelFL);
  const scrape=accumulateDamage({...pose,vehicle},{strength:1,panel:{x:.85,z:.14,y:.1}});
  assert.ok(!scrape.wheelFC&&!scrape.wheelFL&&!scrape.wheelFR);
  const rear=accumulateDamage({...pose,vehicle},{strength:1,panel:{x:0,z:-1,y:.42}});
  assert.equal(rear.engine,1);
  const emitter=damageEmitter(car);
  assert.equal(emitter.wheels.length,3);
  const fx=new DriftEffects(new T.Scene(),new T.Texture());
  emitDamage(fx,emitter,{...pose,wear:spark},.1);
  assert.ok(fx.smokeIndex>0);
  close(emitter.wheels[0].x,0);
  // The chip emitter scatters each particle ±8 cm about its contact.
  for(let i=0;i<fx.smokeIndex;i++)assert.ok(Math.abs(fx.positions[3*i])<=.08);
  assert.ok(fx.positions[2]>0);
  fx.bind(car);
  const ground={height:0,pool:true},wet=[];
  fx.forestProbe=Object.assign(()=>ground,{kick:p=>wet.push(p.x)});
  fx.spraySpeed=12;
  for(const [i,tire] of fx.tires.entries())Object.assign(tire,{x:i?.56:-.56,z:-1,ground});
  fx.splash(.02,pose,0,1,true);
  for(const tire of fx.tires)tire.z+=.23;
  fx.splash(.02,pose,0,1,true);
  assert.deepEqual(wet,[-.56,.56,0]);
});

test('three technicians change three real wheels and restore the fork when interrupted',()=>{
  const profile={paint:'#098079',accent:'#fdb937',foil:'#f3df99'};
  const car=customCar('sabai',validateKit('sabai',{tires:2,rims:3,brakes:1,bodykit:2}));
  const donor=customCar('sabai',validateKit('sabai'));
  const {opt}=car;
  assert.equal(crewCount('wash',opt),4);
  assert.equal(crewCount('suspension',opt),4);
  assert.equal(crewCount('lettering',opt),3);
  for(const job of ['tool','rims','brakes']){
    const stop=pitService(profile,opt,job,car,donor);
    try{
      assert.equal(stop.root.userData.crew,3);
      stop.step(2.08);
      const parts=name=>stop.root.getObjectsByProperty('name',name);
      for(const name of ['Rueda retirada','Rueda nueva','Buje','Gato'])assert.equal(parts(name).length,3);
      const hub=parts('Buje').find(p=>p.position.z>0);
      const replacement=parts('Rueda nueva').find(p=>p.position.z>0);
      assert.ok(replacement.position.x-opt.width/2>Math.max(...opt.hull.map(p=>p[1])));
      close(hub.position.x,0);
      close(hub.position.z,opt.front);
      assert.ok(car.wheels.every(w=>!w.pivot.visible));
      stop.step(4.29);
      assert.ok(car.wheels.every(w=>w.pivot.visible));
      stop.step(1.8);
    }finally{stop.dispose();}
    assert.ok([...car.wheels,...donor.wheels].every(w=>w.pivot.visible));
  }
});
