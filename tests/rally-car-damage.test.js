import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { buildVehicle } from '../src/vehicles.js';
import { VEHICLES } from '../src/game-catalog.js';
import { createRallyDamage } from '../src/rally-car-damage.js';
import { useStudioCar } from '../studio/tramos/vehiculo.js';
import { validateKit } from '../studio/p2/fitment.js';
import { carreraTrial } from '../studio/p2/carrera.js';
import { silviaTrial } from '../studio/p2/silvia.js';
import { skins } from '../studio/p2/liveries.js';

function setup(id,variant='race',yaw=0){
  const scene=new T.Scene(),car=new T.Group();
  const world={car,brakeEffects:{bind(){}}};
  const chassis=id==='coda'?'raptor':id;
  const kit=validateKit(chassis,{wing:3,skin:skins[chassis][7].id,lettering:1});
  const spec=id==='s15'||id==='c992'?(id==='s15'?silviaTrial:carreraTrial)(VEHICLES.find(v=>v.id==='c7-sport')):VEHICLES.find(v=>v.id===id);
  const model=variant==='race'?buildVehicle(spec,{previewKit:kit}):
    useStudioCar(world,chassis,.81,variant==='atlas'?kit:null);
  const drive=Object.freeze({x:9,y:1.25,z:-24,heading:yaw,speed:16.4});
  car.position.set(drive.x,drive.y+.075,drive.z);car.rotation.y=yaw;
  if(variant==='race')car.add(model.group);
  scene.add(car);scene.updateMatrixWorld(true);
  const damage=createRallyDamage(scene,model);
  function hit(x,z,strength){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    damage.hit({x:drive.x+x*c+z*s,z:drive.z+z*c-x*s,strength,drive});
  }
  const panels=[];
  model.bodyRig.traverse(mesh=>{if(mesh.isMesh)panels.push({mesh,g:mesh.geometry,m:mesh.material});});
  const debris=()=>scene.children.filter(o=>o.userData.rallyDebris);
  function restored(){
    for(const {mesh,g,m} of panels){assert.equal(mesh.geometry,g);assert.equal(mesh.material,m);}
    assert.deepEqual(scene.children.map(o=>o.id),[car.id]);
  }
  return {model,car,damage,drive,panels,debris,hit,restored};
}

test('yaw transforms impacts to the struck side and cold collisions do not allocate effects',()=>{
  for(const yaw of [0,Math.PI/2,-Math.PI*.7]){
    const {model,damage,panels,drive,hit,restored}=setup('apex','race',yaw);
    for(let i=0;i<30;i++)damage.update(1/60,drive);
    hit(1,0,0);hit(NaN,2,1);hit(2,0,-1);restored();
    const ghost=model.group.clone(true);
    const panel=panels.find(({m})=>m===model.materials.paint);
    const rest=panel.g.attributes.position.array.slice();
    const replay=ghost.getObjectByProperty('material',panel.m);
    hit(3,0,.39);
    assert.notEqual(panel.mesh.geometry,panel.g);
    assert.equal(replay.geometry,panel.g);
    assert.deepEqual(replay.geometry.attributes.position.array,rest);
    const points=panel.mesh.geometry.attributes.position;
    let changed=0;
    for(let i=0;i<points.count;i++){
      const dx=points.getX(i)-rest[i*3];
      if(Math.abs(dx)<1e-6)continue;
      assert.ok(rest[i*3]>0,'strike crossed the centre line');
      assert.ok(dx<0,'panel moved away from the body');
      changed++;
    }
    assert.ok(changed>15);
    damage.reset();restored();model.dispose();
  }
});

test('repeated taps leave shallow dents, a severe hit can still fold the nose and detach fittings',()=>{
  const {model,panels,hit,damage,debris,restored,drive}=setup('apex');
  function dent(){
    let peak=0;
    for(const {mesh,g} of panels){
      if(mesh.geometry===g)continue;
      const dst=mesh.geometry.attributes.position.array,src=g.attributes.position.array;
      for(let i=0;i<src.length;i+=3){
        peak=Math.max(peak,Math.hypot(dst[i]-src[i],dst[i+1]-src[i+1],dst[i+2]-src[i+2]));
      }
    }
    return peak;
  }
  hit(0,3,.52);
  const first=dent();
  hit(0,3,.52);hit(0,3,.52);
  const third=dent();
  assert.ok(first>0&&third>first&&third<3*first&&third<.26);
  assert.equal(debris().length,0);
  damage.reset();
  hit(0,3,.74);
  assert.equal(debris().length,0);
  damage.reset();
  damage.hit({x:drive.x,z:drive.z+3,drive,strength:1,normalSpeed:5});
  assert.ok(dent()<first);
  assert.equal(debris().length,0);
  damage.reset();
  hit(0,3,1);
  assert.ok(dent()>third&&debris().length>0);
  for(let i=0;i<4;i++)hit(0,3,1);
  assert.ok(dent()<.411);
  damage.reset();restored();model.dispose();
});

test('the race and both atlas paths eject actual mounted parts, preserve skins and leave wheel pivots untouched',()=>{
  for(const variant of ['race','atlas','stock-atlas'])for(const id of ['apex','stratos','velo','coda','c7-sport','s15','c992']){
    const {model,damage,drive,panels,debris,hit,restored}=setup(id,variant,.72);
    const wheels=model.wheels.map(w=>w.matrixWorld.clone());
    const paint=panels.filter(({m})=>m===model.materials.Esmalte)
      .sort((a,b)=>b.g.attributes.position.count-a.g.attributes.position.count)[0];
    const uv=paint.g.attributes.position;
    // Stand in for the browser-generated paint projection. It must travel
    // with the crumpled body, with no coordinate changes at the UV seams.
    paint.g.setAttribute('wrapUV',new T.Float32BufferAttribute(new Float32Array(uv.count*4).fill(.73),4));
    hit(.74,2,.38);assert.equal(debris().length,0);
    hit(.74,2,.99);
    assert.ok(debris().length>0&&debris().length<=2,id+' '+variant);
    assert.deepEqual(paint.mesh.geometry.attributes.wrapUV.array,paint.g.attributes.wrapUV.array);
    const fragment=debris()[0],before=fragment.position.clone();
    assert.ok(model.damageParts.some(p=>p.name===fragment.name));
    assert.ok(fragment.children.length);
    for(const item of fragment.children){
      const {index,attributes}=item.geometry;
      assert.ok(index.count>0&&index.count%3===0);
      assert.ok(index.array.every(v=>v<attributes.position.count));
      assert.ok(attributes.position.array.every(Number.isFinite));
    }
    damage.update(0,drive);assert.deepEqual(fragment.position,before);
    damage.update(.08,drive);assert.ok(fragment.position.y>before.y);
    for(const [i,w] of model.wheels.entries())assert.deepEqual(w.matrixWorld,wheels[i]);
    for(const {mesh,m} of panels){
      assert.equal(mesh.material,m);
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(!mesh.geometry.attributes.normal||mesh.geometry.attributes.normal.array.every(Number.isFinite));
    }
    damage.update(2.4,drive);assert.equal(debris().length,0);
    assert.notEqual(paint.mesh.geometry,paint.g);
    damage.reset();restored();
    hit(0,-2,.88);
    assert.ok(debris().length>0);
    damage.reset();restored();
    model.dispose();
  }
});

test('repair and model disposal release temporary surfaces and debris exactly once',()=>{
  const {model,damage,panels,hit,debris,restored}=setup('coda');
  hit(0,-3,.99);
  const changed=panels.find(({mesh,g})=>mesh.geometry!==g);
  let freed=0,detached=0;
  changed.mesh.geometry.addEventListener('dispose',()=>freed++);
  debris()[0].children[0].geometry.addEventListener('dispose',()=>detached++);
  damage.reset();damage.reset();restored();
  assert.equal(freed,1);assert.equal(detached,1);
  for(let i=0;i<9;i++)hit(i%2?2:-2,i%3?1:-1,.96);
  assert.ok(debris().length<=4);
  assert.ok(panels.some(({mesh,g})=>mesh.geometry!==g));
  model.dispose();damage.dispose();
  hit(1,2,.92);restored();
  assert.equal(model.rallyDamage,undefined);
});

