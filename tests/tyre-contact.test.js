import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Circuit} from '../src/circuit.js';
import {developerPractice} from '../src/developer.js';
import {VEHICLES} from '../src/game-catalog.js';
import {createDrive} from '../src/rally-drive.js';
import {buildWorkshopVehicle} from '../src/workshop-vehicle.js';
import {animateVehicle} from '../src/vehicle-pose.js';
import {footprint} from '../src/vehicle-footprint.js';
import {VehicleContacts} from '../src/tyre-contact.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {TestPilot} from '../src/test-pilot.js';
import {disposeSceneGroup} from '../src/basic-scene.js';
import {timberCrossing,DECK_TOP} from '../src/sahara-bridge.js';

const vier=VEHICLES.find(v=>v.model==='vier');
const flat=Object.assign(()=>({height:0}),{contactHeight:()=>0});
const rest={x:0,y:0,z:0,heading:0,grounded:true,speed:0,steer:0};
function place(model,p){
  const carrier=model.group.parent;
  carrier.position.set(p.x,p.y,p.z);
  carrier.rotation.y=p.heading;
  animateVehicle(model,p,0,false);
}
function bottom(model,wheel){
  const p=wheel.steer.position.clone();
  p.y-=wheel.radius;
  return p.applyMatrix4(model.group.matrixWorld);
}

test('the sand bed accepts one percent of each fitted diameter for every chassis',()=>{
  const pads=new VehicleContacts(new T.Scene()),carrier=new T.Group();
  for(const vehicle of VEHICLES){
    const car=buildWorkshopVehicle(vehicle);
    carrier.add(car.group);pads.atlas.bind(car);
    const shape=footprint(car);
    assert.ok(shape.mask.some(x=>x===255));
    assert.equal(shape.mask[0],0);
    const p=Object.freeze({...rest,steeringAngle:-.23});
    place(car,p);
    pads.begin(flat,1,false);pads.fit(car,p);pads.end();
    assert.equal(pads.count,vehicle.handling.tricycle?4:5);
    assert.equal(pads.mesh.visible,true);
    for(const wheel of car.wheelSlots){
      const foot=bottom(car,wheel);
      assert.ok(Math.abs(foot.y+.02*wheel.radius)<1e-7,vehicle.name);
      assert.equal(wheel.steer.userData.restY,wheel.radius);
      assert.equal(wheel.roll.userData.treadWidth,wheel.width);
    }
    assert.ok(pads.mesh.geometry.attributes.position.array.every(Number.isFinite));
    place(car,rest);
    for(const w of car.wheelSlots)assert.equal(w.steer.position.y,w.steer.userData.restY);
    carrier.remove(car.group);car.dispose();
  }
  pads.dispose();
});

test('occlusion follows the axle, fades on droop and clears on a jump, rollover or lake',()=>{
  const scene=new T.Scene(),pads=new VehicleContacts(scene),model=buildWorkshopVehicle(vier);
  new T.Group().add(model.group);pads.atlas.bind(model);
  const w=model.wheels[0].parent.position,diagonal=Math.sign(w.x*w.z);
  let twist=0;
  const height=(x,z)=>diagonal*Math.sign(x*z)>0?-twist:Math.min(twist,model.group.userData.travel);
  const at=Object.assign((x,z)=>({height:height(x,z)}),{contactHeight:height});
  function draw(p){
    place(model,p);pads.begin(at);pads.fit(model,p);pads.end();
    return pads.mesh.geometry.attributes.contact.getZ(0);
  }
  const full=draw(rest);
  // Two diagonal tyres stay on the ridge, the other pair run out of droop.
  twist=model.group.userData.travel+.04;
  const light=draw(rest);
  assert.ok(light>0&&light<full);
  for(const lost of [{grounded:false},{roadSupported:false},{sink:{}},{inWater:true},{rollover:{}}]){
    draw({...rest,...lost});
    assert.equal(pads.mesh.visible,false);
    assert.equal(pads.mesh.geometry.drawRange.count,0);
  }
  twist=0;
  place(model,rest);pads.begin(at,4);
  for(let i=0;i<4;i++)pads.fit(model,rest);
  pads.end();
  assert.equal(scene.children.length,1);
  assert.equal(pads.count,20);
  assert.equal(pads.mesh.geometry.drawRange.count,pads.mesh.geometry.index.count);
  pads.dispose();model.dispose();assert.equal(scene.children.length,0);
});

test('the atlas preserves individual outlines and the planar road pass turns only the front tread',()=>{
  const a=buildWorkshopVehicle(vier),b=buildWorkshopVehicle(VEHICLES.find(v=>v.model==='raptor'));
  const pads=new VehicleContacts(new T.Scene());
  new T.Group().add(a.group,b.group);
  pads.atlas.bind(a,{source:b});
  assert.equal(pads.atlas.shapes.size,2);
  const sa=footprint(a),sb=footprint(b);
  assert.equal(footprint(a),sa);
  assert.notDeepEqual(sa.mask,sb.mask);
  const pose={...rest,steeringAngle:.4};
  pads.begin(null,2,true,false);
  for(const model of [a,b]){
    place(model,pose);
    pads.fit(model,pose);
  }
  pads.end();
  const {position,contact}=pads.mesh.geometry.attributes;
  const n=position.count/10;
  assert.equal(pads.count,10);
  for(let i=0;i<4;i++){
    const w=a.wheelSlots[i],start=i*n,end=start+Math.sqrt(n)-1;
    const slope=position.getZ(end)-position.getZ(start);
    assert.equal(Math.abs(slope)>1e-4,w.front);
  }
  assert.equal(contact.getX(9*n)-contact.getX(4*n),2);
  assert.ok(contact.getZ(4*n)<0&&contact.getZ(0)>0);
  pads.dispose();a.dispose();b.dispose();
});

test('Atlas climbs use the rendered terrain and the wooden bridge has hard contact',()=>{
  const c=new Circuit(developerPractice('sahara-cumbre',null,vier.id).settings.track);
  const root=buildVenueBackdrop(c),at=root.userData.rallyAt;
  const pads=new VehicleContacts(new T.Scene()),car=createDrive(c,vier),pilot=new TestPilot(c);
  const model=buildWorkshopVehicle(vier);
  new T.Group().add(model.group);pads.atlas.bind(model);
  const dt=1/120;
  let total=0;
  for(const metres of [0,1320,1460,2340]){
    car.reset(c,metres/c.length);
    for(let i=0;i<1000;i++){
      const u=pilot.input(dt,car);
      car.step(dt,u.steer,'track','clear','normal',u.brake);
      const p=car.interpolated(1);
      if(!p.grounded||p.rollover||p.offRoad)continue;
      place(model,p);pads.begin(at);pads.fit(model,p);pads.end();
      for(const w of model.wheelSlots){
        const q=bottom(model,w),s=at(q.x,q.z);
        const error=q.y-s.height+.02*w.radius;
        assert.ok(Math.abs(error)<.001,'vertical error in metres '+error);
        total++;
      }
    }
  }
  assert.ok(total>15000);
  const span=timberCrossing(c);
  const p={...rest,x:span.p.x,y:span.height,z:span.p.z,heading:span.p.heading};
  place(model,p);pads.begin(at);pads.fit(model,p);pads.end();
  for(const w of model.wheelSlots){
    const q=bottom(model,w);
    assert.ok(at(q.x,q.z).wood);
    assert.ok(Math.abs(q.y-span.height-DECK_TOP)<1e-6);
  }
  pads.dispose();model.dispose();disposeSceneGroup(root);
});
