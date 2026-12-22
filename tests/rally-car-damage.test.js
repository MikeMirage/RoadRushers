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

function setup(id,variant='race',yaw=0,ground){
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
  const damage=createRallyDamage(scene,model,ground);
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
  return {model,car,damage,drive,panels,debris,hit,restored,scene};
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
  assert.ok(dent()<.141);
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


const flakes=scene=>scene.getObjectByName('Esquirlas de impacto');
const lens={x:.84,y:.44,z:.98};

function strike(f,panel=lens,options={}){
  const drive={...f.drive,vx:0,vz:0,...options};
  f.damage.hit({x:drive.x+panel.x,z:drive.z+panel.z,strength:.95,panel,drive});
  return flakes(f.scene);
}

test('lamps break on detachment, windows crack first, both reset on repair',()=>{
  const f=setup('apex');
  for(const panel of [lens,{x:.86,y:.42,z:-.97},{x:.83,y:.77,z:.13}]){
    if(panel.y>.7){
      assert.equal(strike(f,panel).count,39,'first side impact cracks the window');
      f.damage.update(2,f.drive);
    }
    const cloud=strike(f,panel),n=cloud.count;
    assert.ok(n===67,'a lamp or window should produce a dense spray');
    const m=new T.Matrix4(),sizes=new T.Vector3(),a=new T.Vector3(),p=new T.Vector3();
    let glass=0;
    for(let i=0;i<n;i++){
      cloud.getMatrixAt(i,m);
      sizes.setFromMatrixScale(m);
      assert.ok(sizes.x<.25&&sizes.z<.33);
      if(!i)a.setFromMatrixPosition(m);
      if(p.setFromMatrixPosition(m).distanceTo(a)>.002){
        glass++;
        assert.ok(sizes.x>.05&&sizes.x<.25,'medium facets including glints');
        assert.ok(p.distanceTo(a)<.6,'shards should start near the contact');
      }
    }
    assert.ok(glass===28);
    f.damage.update(2,f.drive);
    assert.equal(flakes(f.scene),undefined);
    assert.equal(strike(f,panel),cloud);
    if(panel.y<.7){
      assert.equal(cloud.count,67,'the screen breaks after the lamp');
      f.damage.update(2,f.drive);
      strike(f,panel);
    }
    assert.equal(cloud.count,n-glass,'a broken pane cannot shatter again');
    f.damage.reset();f.restored();
  }
  assert.ok(strike(f).count===67,'repair restores lamps');
  f.damage.reset();
  assert.ok(strike(f,{x:1,y:.14,z:.08}).count===39,'a sill hit should not spray glass');
  f.damage.reset();
  f.damage.hit({x:f.drive.x+.8,z:f.drive.z+1,panel:lens,drive:f.drive,strength:1,normalSpeed:4});
  assert.ok(flakes(f.scene).count<18,'a glancing blow does not shatter a lamp');
  f.model.dispose();f.restored();
});

test('fragments carry lateral car velocity and the normal impulse independently',()=>{
  const f=setup('s15'),m=new T.Matrix4();
  function drift(vx,nz){
    f.damage.reset();
    const drive={...f.drive,vx,vz:0};
    f.damage.hit({x:drive.x+.8,z:drive.z+1,strength:.95,panel:lens,drive,nx:0,nz,normalSpeed:19});
    const mesh=flakes(f.scene),n=mesh.count;
    const mean=()=>{
      const v=new T.Vector3(),p=new T.Vector3();
      for(let i=0;i<n;i++){mesh.getMatrixAt(i,m);v.add(p.setFromMatrixPosition(m));}
      return v.divideScalar(n);
    };
    const start=mean();
    f.damage.update(0,drive);assert.deepEqual(mean(),start);
    f.damage.update(.06,drive);assert.equal(mesh.count,n);
    return mean().sub(start);
  }
  const moving=drift(15,1),still=drift(0,1),back=drift(-15,-1);
  assert.ok(moving.x>.25&&moving.x<.55&&Math.abs(still.x)<.05&&back.x<-.25);
  assert.ok(moving.z>.08&&back.z<-.08);
  f.model.dispose();f.restored();
});

test('chips and glass bounce locally on a bank, then settle and expire at 30 and 120 Hz',()=>{
  const floor=p=>1.23+(p.x-9)*.055;
  const f=setup('s15','race',0,floor);
  const position=new T.Vector3(),m=new T.Matrix4();
  const samples=[];
  for(const hz of [30,120]){
    f.damage.reset();
    const cloud=strike(f),path=[],positions=[];
    for(let i=1;i<=1.5*hz;i++){
      f.damage.update(1/hz,f.drive);
      if(i<hz*.2)continue; // streaks have now expired, so indices remain stable
      for(let j=0;j<cloud.count;j++){
        cloud.getMatrixAt(j,m);position.setFromMatrixPosition(m);
        const gap=position.y-floor(position);
        assert.ok(gap>=-1e-4);
        (path[j]??=[]).push(gap);
        if(i%(hz/30)===0)positions.push(position.clone());
      }
    }
    samples.push(positions);
    assert.ok(path.length===62);
    // At 30 Hz the exact instant of contact can lie between two samples.
    // Look for a near-ground minimum followed by a rise of at least 3 cm.
    const rebounds=path.filter(heights=>heights.some((h,i)=>
      h<.09&&h<heights[i-1]&&h<heights[i+1]&&heights.slice(i+1).some(y=>y>h+.03)));
    assert.ok(rebounds.length>path.length*.9);
    assert.ok(path.filter(heights=>heights.at(-1)<.01).length>path.length*.95);
    f.damage.update(.6,f.drive);
    assert.equal(flakes(f.scene),undefined);
  }
  const [low,high]=samples;
  assert.equal(low.length,high.length);
  assert.ok(low.every((p,i)=>p.distanceTo(high[i])<.001));
  f.model.dispose();f.restored();
});

test('successive crashes share a single bounded mesh and release its buffers on repair',()=>{
  const f=setup('apex','atlas');
  const first=strike(f);
  let freed=0;
  for(const item of [first.geometry,first.material,first])item.addEventListener('dispose',()=>freed++);
  for(let i=0;i<8;i++){
    const cloud=strike(f,{x:i%2?-.84:.84,y:.42,z:i%3?-.97:.97});
    assert.equal(first,cloud);
    assert.ok(cloud.count<=240);
  }
  assert.equal(first.count,first.instanceMatrix.count);
  assert.ok(first.instanceMatrix.array.every(Number.isFinite));
  f.damage.reset();f.restored();f.model.dispose();
  assert.equal(freed,3);
});

test('all player chassis accept a hit and repair their private buffers',()=>{
  const scene=new T.Scene();
  assert.ok(VEHICLES.length>=100);
  for(const vehicle of VEHICLES){
    const model=buildVehicle(vehicle);
    scene.add(model.group);
    const damage=createRallyDamage(scene,model);
    const originals=new Map();
    model.bodyRig.traverse(o=>{if(o.isMesh)originals.set(o,o.geometry);});
    damage.hit({x:.6,z:2,strength:.89,drive:{x:0,z:0,speed:14}});
    assert.ok(flakes(scene)?.count>20,vehicle.id);
    assert.ok([...originals].some(([o,g])=>o.geometry!==g),vehicle.id);
    damage.reset();
    for(const [o,g] of originals)assert.equal(o.geometry,g,vehicle.id);
    model.dispose();
    assert.equal(scene.children.length,0);
  }
});

test('both cage grades limit shell travel, with the upper cabin rigid on repeated landings',()=>{
  const peaks=[];
  for(const grade of [0,1,2]){
    const f=setup('apex');
    f.model.kit.cage=grade;
    for(let i=0;i<5;i++){
      f.hit(0,3,1);
      f.damage.hit({x:9,z:-24,drive:f.drive,strength:1,panel:{x:.5,y:1,z:.1},crush:1});
    }
    const {base,h}=f.model.serviceCar.opt;
    let peak=0,roof=0;
    for(const {mesh,g} of f.panels){
      if(mesh.geometry===g)continue;
      const matrix=f.model.bodyRig.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      const rest=g.attributes.position,live=mesh.geometry.attributes.position;
      const p=new T.Vector3(),q=new T.Vector3();
      for(let j=0;j<rest.count;j++){
        p.fromBufferAttribute(rest,j).applyMatrix4(matrix);
        q.fromBufferAttribute(live,j).applyMatrix4(matrix);
        peak=Math.max(peak,p.distanceTo(q));
        if(p.y>base+.65*(h-base)){roof++;assert.ok(p.distanceTo(q)<1e-5);}
      }
    }
    assert.ok(roof>0&&peak>.05&&peak<=.14001);
    peaks.push(peak);
    f.model.dispose();
  }
  for(const i of [1,2])assert.ok(Math.abs(peaks[i]/peaks[0]-(1-i*.15))<.001);
});

test('helicopter scales the same chip without changing its trajectory',()=>{
  const f=setup('apex'),mesh=strike(f);
  const a=new T.Matrix4(),b=new T.Matrix4();
  mesh.getMatrixAt(1,a);
  f.model.impactCamera='helicopter';
  f.damage.update(1e-8,f.drive);
  mesh.getMatrixAt(1,b);
  const x=new T.Vector3(),y=new T.Vector3();
  assert.ok(x.setFromMatrixPosition(a).distanceTo(y.setFromMatrixPosition(b))<1e-5);
  assert.ok(Math.abs(y.setFromMatrixScale(b).x/x.setFromMatrixScale(a).x-1.18)<1e-5);
  f.model.dispose();
});
