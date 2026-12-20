import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js';
import {Circuit} from '../src/circuit.js';
import {developerPractice} from '../src/developer.js';
import {createDrive} from '../src/rally-drive.js';
import {TestPilot} from '../src/test-pilot.js';
import {animateVehicle,poseRideOn} from '../src/vehicle-pose.js';
import {GhostView} from '../src/ghost-view.js';
import {footprint} from '../src/vehicle-footprint.js';
import {VehicleContacts} from '../src/tyre-contact.js';
import {RivalFleet} from '../src/rival-fleet.js';
import {mechanics} from '../studio/p2/dynamics.js';
import {defaultState} from '../studio/p2/panel.js';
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

const axol=VEHICLES.find(v=>v.model==='axol');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
const driving={x:0,y:0,z:0,heading:0,speed:12,steeringAngle:.22,grounded:true};

test('Axol has a clear spinning shell, a separately supported pilot and an electric drive',()=>{
  assert.equal(axol.powertrain,voicing('axol').powertrain);
  assert.equal(axol.powertrain.engine,'EV');
  assert.equal(axol.powertrain.gears,1);
  const kit=validateKit('axol',{engine:3,turbo:3,wing:2,bodykit:2,neon:1,visorMode:3});
  assert.deepEqual([kit.engine,kit.turbo],[0,0]);
  for(const service of [false,true]){
    const {body,root,orb,opt}=buildCar('axol',{batch:false,service});
    assert.equal(orb.parent,root);
    assert.equal(orb.getObjectByName('Burbuja transparente').material.transparent,true);
    assert.equal(orb.getObjectsByProperty('name','Testigo de giro').length,20);
    assert.equal(body.getObjectsByProperty('name','Branquia').length,6);
    assert.ok(body.getObjectByName('Cabeza de ajolote'));
    assert.equal(body.getObjectByName('Fondo'),undefined);
    const q=new T.Vector3();
    for(const part of body.children.filter(p=>p.isMesh&&['Pared interior','Tabique','Quilla del aro','Cubierta'].includes(p.name))){
      const positions=part.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        q.fromBufferAttribute(positions,i).applyMatrix4(part.matrixWorld);
        assert.ok(q.distanceTo(orb.position)>opt.orb+.023,part.name);
      }
    }
    const car=customCar('axol',kit,{service});
    assert.equal(car.lights.filter(p=>p.amplitude===.28).length,4);
    assert.ok(car.visorAspect>6&&car.visorAspect<17);
  }
});

test('the orb tracks signed P2 travel at both frame rates and resets after a Cine seek',()=>{
  for(const hz of [30,120]){
    const car=customCar('axol',validateKit('axol'));
    const s=defaultState(car),sim=mechanics(car),dt=1/hz;
    const drive={steer:.09,accel:0,lateral:0,road:[.018,.01,.003,.001],travel:[0,0,0,0],advance:3/hz};
    sim.apply(s,true);
    for(let i=0;i<hz;i++)sim.step(s,dt,i*dt,drive);
    near(car.orb.rotation.x,3/car.opt.orb);
    near(car.orb.position.y,car.opt.orb+.008);
    assert.ok(Math.abs(car.body.rotation.x)<.04);
    const lap=new FlyingLap();
    for(const t of [.41,4.12,1.17]){
      const {distance}=lap.pose(car,t,13,dt).state;
      near(car.orb.rotation.x,distance/car.opt.orb);
      lap.restore();
      near(car.orb.rotation.x,3/car.opt.orb);
    }
    drive.advance*=-1;
    for(let i=0;i<hz;i++)sim.step(s,dt,1+i*dt,drive);
    near(car.orb.rotation.x,0);
    sim.apply(s,true);
    near(car.orb.position.y,car.opt.orb);
  }
});

test('the orb follows distance, reverse, pause and replay scale while the seat remains upright',t=>{
  for(const quality of ['garage','race','rival']){
    const model=buildWorkshopVehicle(axol,{quality,scale:.78});
    t.after(()=>model.dispose());
    const radius=model.serviceCar.opt.orb*.78;
    assert.equal(model.orb.parent,model.group);
    assert.equal(model.orb.children.some(o=>o.material.transparent),true);
    near(model.orb.position.y,radius);
    animateVehicle(model,driving,.25);
    near(model.orb.rotation.x,3/radius);
    animateVehicle(model,driving,.25,false);
    near(model.orb.rotation.x,3/radius);
    animateVehicle(model,{...driving,reversing:true},.25);
    near(model.orb.rotation.x,0);
    model.visualScale=1.32;
    animateVehicle(model,driving,0,false,13.27);
    near(model.orb.rotation.x,13.27/(radius*1.32));
    near(model.bodyRig.rotation.x,0);
  }
});

test('instanced Axol opponents roll independently at the speed of each car',t=>{
  const scene=new T.Scene(),tex=new T.Texture();
  const circuit={length:450,at:()=>({y:0,pitch:0,bank:0})};
  const rivals=[7,13].map((speed,i)=>({drive:{vehicle:axol},livePose:{...driving,z:-8-i*4,speed},color:'#f07949'}));
  const fleet=new RivalFleet(scene,{circuit,interaction:'contact',vehicle:axol,rivals},tex);
  t.after(()=>{fleet.dispose();tex.dispose();});
  fleet.update(1/60,1,true);
  assert.equal(fleet.drawn,2);
  for(const [i,a] of fleet.actors.entries()){
    const node=a.animation.orb;
    assert.notEqual(node,fleet.source.orb);
    near(node.rotation.x,rivals[i].livePose.speed/60/node.userData.rollingRadius);
  }
  assert.notEqual(fleet.actors[0].animation.orb,fleet.actors[1].animation.orb);
});

test('Axol seats its centre independently over terrain and the ghost seeks without moving the player',t=>{
  const scene=new T.Scene(),pads=new VehicleContacts(scene);
  const car=buildWorkshopVehicle(axol);
  const ghost=new GhostView(scene,car);
  t.after(()=>{ghost.dispose();pads.dispose();car.dispose();});
  const height=(x,z)=>.128*Math.max(0,1-(x*x+z*z));
  const road=Object.assign((x,z)=>({height:height(x,z)}),{contactHeight:height});
  pads.atlas.bind(car);
  const shape=pads.atlas.shapes.get(car);
  assert.equal(Math.max(...shape.mask),255);
  animateVehicle(car,driving,0,false);
  pads.begin(road);pads.fit(car,driving);pads.end();
  const r=car.orb.userData.rollingRadius;
  near(car.orb.position.y-r,.128);
  for(const slot of car.wheelSlots)near(slot.steer.position.y,.98*slot.radius);
  animateVehicle(car,{...driving,grounded:false},0,false);
  near(car.orb.position.y,r);
  assert.notEqual(ghost.animation.orb,car.orb);
  animateVehicle(ghost.animation,driving,0,true,4.37);
  near(ghost.animation.orb.rotation.x,4.37/r);
  near(car.orb.rotation.x,0);
});

const pipo=VEHICLES.find(v=>v.model==='pipo');
const boneAngles=rig=>rig.frames.flatMap(node=>node.rotation.toArray().slice(0,3));

test('Pipo keeps its actual twin-track width with identical tyres and supports the electric rally kit',()=>{
  assert.equal(voicing('pipo').powertrain,pipo.powertrain);
  assert.equal(pipo.powertrain.engine,'EV');
  const kit=validateKit('pipo',{engine:2,turbo:2,wing:3,bodykit:2,visorMode:2});
  assert.deepEqual([kit.engine,kit.turbo],[0,0]);
  for(const service of [true,false]){
    const car=customCar('pipo',kit,{service});
    const {opt,rider}=car;
    near(pipo.bodyWidth,(opt.axle*2+opt.width)*opt.scale);
    assert.equal(rider.frames.length,7);
    assert.ok(rider.frames.every(j=>j.children.length));
    assert.equal(car.lights.filter(q=>q.amplitude===.28).length,4);
    assert.ok(car.visorAspect>6&&car.visorAspect<17);
    const plate=new T.Box3().setFromObject(car.body.getObjectByName('Matrícula trasera'));
    assert.ok(plate.max.x<.20);
  }
});

test('Pipo plants alternate feet without sliding on the floor or touching an axle, then tucks both away',()=>{
  const car=buildCar('pipo',{batch:false});
  const {rider,body,opt}=car,foot=new T.Vector3();
  const zMax=opt.front-opt.radius,zMin=opt.rear+opt.radius;
  let high=0;
  const prev=[null,null];
  for(let j=0;j<=120;j++){
    const distance=1.04*j/120;
    poseRideOn(rider,distance,1.04,0);
    body.updateMatrixWorld(true);
    for(const [i,{shoe}] of rider.legs.entries()){
      shoe.getWorldPosition(foot);
      const box=new T.Box3().setFromObject(shoe,true);
      assert.ok(box.min.y>0&&box.min.z>zMin&&box.max.z<zMax,'free shoe stroke '+j);
      high=Math.max(high,box.min.y);
      const phase=(j/120+i*.5)%1;
      if(phase<.42){
        near(foot.y,.12);
        if(prev[i]!=null)near(distance+foot.z,prev[i]);
        prev[i]=distance+foot.z;
      }else prev[i]=null;
    }
  }
  assert.ok(high>.12);
  poseRideOn(rider,1.2,12,-.22);
  body.updateMatrixWorld(true);
  assert.ok(rider.legs.every(l=>new T.Box3().setFromObject(l.shoe,true).min.y>.119));
  assert.ok(rider.head.rotation.y<0);
  const fast=boneAngles(rider);
  poseRideOn(rider,4.38,12,-.22);
  assert.deepEqual(boneAngles(rider),fast);
});

test('Pipo uses signed P2 distance at 30 and 120 Hz and restores all joints after a Cine cut',()=>{
  let reference;
  for(const hz of [30,120]){
    const car=customCar('pipo',validateKit('pipo'));
    const state=defaultState(car),sim=mechanics(car),dt=1/hz;
    const drive={steer:0,accel:0,lateral:0,road:[0,0,0,0],travel:[0,0,0,0],advance:1.16*dt};
    sim.apply(state,true);
    for(let j=0;j<hz;j++)sim.step(state,dt,j*dt,drive);
    near(car.rider.distance,1.16);
    const initial=boneAngles(car.rider);
    if(reference)reference.forEach((a,i)=>near(a,initial[i]));
    reference=initial;
    const lap=new FlyingLap();
    for(const time of [1.72,4.98,.2]){
      const frame=lap.pose(car,time,17,dt);
      near(car.rider.distance,frame.state.distance);
      assert.notDeepEqual(boneAngles(car.rider),initial);
      lap.restore();
      assert.deepEqual(boneAngles(car.rider),initial);
    }
    drive.advance*=-1;
    for(let j=0;j<hz;j++)sim.step(state,dt,j*dt,drive);
    near(car.rider.distance,0);
  }
});

test('Pipo keeps its centre shadow and independent poses in the race, a scaled replay and instanced opponents',t=>{
  const scene=new T.Scene(),tex=new T.Texture(),slow={...driving,speed:1.23};
  const model=buildWorkshopVehicle(pipo,{scale:.81}),ghost=new GhostView(scene,model);
  const circuit={length:450,at:()=>({y:0,pitch:0,bank:0})};
  const rivals=[1,2].map((speed,i)=>({drive:{vehicle:pipo},livePose:{...slow,z:-8-4*i,speed},color:'#f07949'}));
  const fleet=new RivalFleet(scene,{circuit,interaction:'contact',vehicle:pipo,rivals},tex);
  t.after(()=>{fleet.dispose();tex.dispose();ghost.dispose();model.dispose();});
  animateVehicle(model,slow,.2);
  const shadow=footprint(model);
  assert.equal(shadow.mask.some(x=>x===255),true);
  assert.equal(shadow.mask[0],0);
  const initial=boneAngles(model.rider);
  near(model.rider.distance,slow.speed*.2/.81);
  animateVehicle(model,slow,.2,false);
  assert.deepEqual(boneAngles(model.rider),initial);
  ghost.animation.visualScale=1.32;
  animateVehicle(ghost.animation,slow,0,true,4.37);
  near(ghost.animation.rider.distance,4.37/(.81*1.32));
  fleet.update(.1,1,true);
  const [first,second]=fleet.actors.map(a=>a.animation.rider);
  assert.equal(fleet.drawn,2);
  assert.notEqual(first.head,second.head);
  assert.notDeepEqual(boneAngles(first),boneAngles(second));
  assert.notEqual(model.rider.head,ghost.animation.rider.head);
  assert.deepEqual(boneAngles(model.rider),initial);
  animateVehicle(model,{...slow,reversing:true},.2);
  near(model.rider.distance,0);
});

test('a single-width exposed axle keeps automated steering finite on Atlas',()=>{
  const circuit=new Circuit(developerPractice('sahara-cumbre',null,pipo.id).settings.track);
  const pilot=new TestPilot(circuit),drive=createDrive(circuit,pipo);
  const dt=1/120;
  for(let i=0;i<320;i++){
    const u=pilot.input(dt,drive);
    assert.ok(Number.isFinite(u.steer)&&Math.abs(u.steer)<=1);
    drive.step(dt,u.steer,'track','clear','normal',u.brake);
  }
  assert.ok(drive.speed>5);
});
