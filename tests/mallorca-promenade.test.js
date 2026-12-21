import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,ShaderLib} from 'three';
import {Circuit} from '../src/circuit.js';
import {palmaCourse} from '../src/mallorca-palma.js';
import {promenade,palmaPromenade} from '../src/mallorca-promenade.js';
import {buildForestGround} from '../src/sweden-ground.js';

function scene(){
  const root=new Group();
  const update=promenade({root});
  const models=root.children.filter(o=>o.name.startsWith('mallorca-promenade-'));
  const shadow=root.getObjectByName('mallorca-footfall');
  return {root,models,shadow,update};
}

function palette(mesh,depth=false){
  const material=depth?mesh.customDepthMaterial:mesh.material;
  const shader={uniforms:{},vertexShader:ShaderLib[depth?'depth':'lambert'].vertexShader};
  material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/texelFetch\(joints,/);
  assert.match(shader.vertexShader,/basis\*position/);
  return shader.uniforms.joints.value;
}

function positions(models){
  const list=[];
  for(const mesh of models){
    const values=mesh.instanceMatrix.array;
    for(let i=0;i<mesh.count;i++){
      const [x,y,z]=values.subarray(16*i+12,16*i+15);
      list.push({x,y,z});
    }
  }
  return list;
}

test('Port de Pollença keeps its shopfronts, arches, palms and lights clear through complete walks',()=>{
  const {root,models,shadow,update}=scene();
  assert.ok(root.children.length<=5&&root.children.every(o=>o.isInstancedMesh));
  for(let j=0;j<380;j++){
    update({x:0,z:100},j*.1,true);
    const people=positions(models);
    assert.ok(people.length>=15&&shadow.count===people.length*2);
    assert.ok(people.some(p=>p.z>69&&p.z<71));
    assert.ok(people.some(p=>p.z>80&&p.z<84));
    for(const [i,{x,y,z}] of people.entries()){
      assert.ok(x>6.76&&x<8.66&&Math.abs(y-.102)<1e-6);
      assert.ok(z>40&&z<166&&(z<73||z>79));
      for(let k=0;k<12;k++){
        const tree=k===3?85.1:37.4+14.23*k,lamp=k===2?68.3:tree+6.76;
        assert.ok(Math.hypot(x-8.19,z-tree)>1.03);
        assert.ok(Math.hypot(x-7.59,z-lamp)>.45);
      }
      for(let k=0;k<i;k++)assert.ok(Math.hypot(x-people[k].x,z-people[k].z)>.8);
    }
  }
});

test('one sole stays planted while the other swings and the cameras follow the car',()=>{
  const {models,update}=scene();
  const walker=models.find(m=>m.name.endsWith('-2'));
  const camera=models.find(m=>m.name.endsWith('-0'));
  const feet=palette(walker).image.data,heads=palette(camera).image.data;
  let lifted=false;
  for(let i=0;i<=80;i++){
    update({x:0,z:51},i/60,true);
    const left=feet[4*12+7],right=feet[7*12+7];
    assert.ok(Math.abs(Math.min(left,right)-.098)<1e-6);
    if(Math.max(left,right)>.208)lifted=true;
  }
  assert.ok(lifted);
  update({x:0,z:66},3.82,true);
  const yaw=heads[12+8];
  update({x:0,z:73},3.82,true);
  assert.ok(Math.abs(yaw-heads[12+8])>.35);
});

test('the same time and pose restore the animation, with no uploads for static or distant guests',()=>{
  const {root,update,models,shadow}=scene();
  const pose={x:0,z:84,heading:0};
  const snapshot=()=>models.map(m=>[m.count,m.instanceMatrix.array.slice(0,16*m.count),
    m.instanceColor.array.slice(0,3*m.count),palette(m).image.data.slice(0,13*12*m.count)]);
  const versions=()=>[shadow.instanceMatrix.version,...models.map(m=>palette(m).version)];
  update(pose,3.82,true);
  const first=snapshot();
  update({x:0,z:161,heading:0},21.16,true);
  assert.notDeepEqual(snapshot(),first);
  update(pose,3.82,true);
  assert.deepEqual(snapshot(),first);
  update(pose,10,false);
  const still=snapshot(),quiet=versions();
  update({x:2,z:90},31.4,false);
  assert.deepEqual(snapshot(),still);
  assert.deepEqual(versions(),quiet);
  update({x:0,z:420},67,true);
  assert.ok(root.children.every(m=>!m.visible));
  assert.deepEqual(versions(),quiet);
  update(pose,3.82,true);
  assert.deepEqual(snapshot(),first);
});

test('the compact shadow pass shares the colour pose, restores the batch and releases the joint texture',()=>{
  const {models,update}=scene();
  // A film camera can already be framing the arches as the player leaves
  // the grid. Do not strip the photographer's face and phone with the LOD.
  update({x:0,z:31,heading:0},3.82,true);
  for(const m of models)assert.equal(m.geometry.drawRange.count,m.geometry.index.count);
  update({x:0,z:74},4.4,true);
  for(const m of models){
    const tex=palette(m),limit=m.count;
    assert.equal(tex,palette(m,true));
    assert.ok(tex.image.data.every(Number.isFinite));
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    assert.ok(m.geometry.index.count/3<2000);
    if(m.castShadow){
      m.onBeforeShadow();
      assert.ok(m.count>0&&m.count<=limit&&m.geometry.drawRange.count<m.geometry.index.count);
      m.onAfterShadow();
      assert.equal(m.count,limit);
      assert.equal(m.geometry.drawRange.count,m.geometry.index.count);
    }
    let released=0;
    tex.addEventListener('dispose',()=>released++);
    m.customDepthMaterial.addEventListener('dispose',()=>released++);
    m.material.dispose();
    assert.equal(released,2);
  }
});

test('Palma uses dry level pavements and leaves the harbour stand open',()=>{
  const root=new Group(),c=new Circuit(palmaCourse());
  buildForestGround(c,root,{skogWet:{value:0}});
  const update=palmaPromenade(c,root);
  const models=root.children.filter(o=>o.name.startsWith('mallorca-promenade-'));
  for(let i=0;i<90;i++){
    update({x:0,z:64},i*.62,true);
    const guests=positions(models);
    assert.ok(guests.length>=6);
    for(const {x,y,z} of guests){
      const ground=root.userData.rallyAt(x,z);
      assert.ok(ground.d>1&&Math.abs(ground.height-y)<1e-6);
      assert.ok(z>5&&z<124&&(x>0||Math.abs(z-105)>6));
    }
  }
});
