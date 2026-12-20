import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GameplayMotion,maskVehicle} from '../src/gameplay-motion.js';
import {GameplayRenderer} from '../src/gameplay-renderer.js';
import {World} from '../src/world.js';
import {VEHICLES} from '../src/game-catalog.js';

function rig(){
  const camera=new T.PerspectiveCamera(52,440/956,.1,700);
  camera.position.set(1200,9,-710);
  const motion=new GameplayMotion();
  const uniforms={oldClip:{value:new T.Matrix4()},shutter:{value:new T.Vector2()}};
  function sample({speed=35,dt=1/60,mode='chase-high',width=880,strength}={}){
    camera.updateMatrixWorld();
    motion.update(camera,dt,speed,mode,width,1912,uniforms,strength);
    return uniforms.shutter.value.y;
  }
  return {camera,motion,sample,uniforms};
}

test('screen travel reprojects the road in perspective and keeps exposure at 30, 60 and 120 Hz',()=>{
  const lengths=[];
  for(const fps of [30,60,120]){
    const {camera,sample,uniforms}=rig(),dt=1/fps;
    assert.equal(sample({dt}),0);
    const near=new T.Vector3(1202,9,-720),far=new T.Vector3(1202,9,-755);
    const prior=near.clone().project(camera);
    camera.position.x+=23*dt;
    assert.ok(sample({dt})>0);
    const current=near.project(camera),previous=current.clone().applyMatrix4(uniforms.oldClip.value);
    assert.ok(previous.distanceTo(prior)<1e-10);
    const travel=previous.x-current.x;
    far.project(camera);
    assert.ok(travel>4*(far.clone().applyMatrix4(uniforms.oldClip.value).x-far.x));
    lengths.push(travel*uniforms.shutter.value.x);
  }
  assert.ok(Math.max(...lengths)-Math.min(...lengths)<1e-10);
});

test('standstill, pauses, cuts, resizes and rescues invalidate the previous camera',()=>{
  const {sample,motion,camera}=rig();
  assert.equal(sample(),0);
  assert.ok(sample()>0);
  for(const stop of [{speed:0},{speed:7},{dt:0},{dt:.15},{mode:'helicopter'},{width:660}]){
    assert.equal(sample(stop),0);
    assert.equal(sample(),0);
    assert.ok(sample()>0);
  }
  camera.position.x+=85;
  assert.equal(sample(),0);
  camera.rotation.y+=.4;
  assert.equal(sample(),0);
  camera.fov+=7;
  camera.updateProjectionMatrix();
  assert.equal(sample(),0);
  motion.reset();
  assert.equal(sample(),0);
});

test('scenery builds from city speeds to a visible, bounded streak at racing speed',()=>{
  for(const width of [440,660,880,1260]){
    const {sample}=rig();
    const at=kmh=>sample({speed:kmh/3.6,width})/width;
    assert.equal(at(25),0);
    assert.equal(at(40),0); // first exposure after a stop
    const low=at(40),mid=at(70),fast=at(110);
    assert.ok(low>.002&&low<.005);
    assert.ok(mid>.021&&mid<.026);
    assert.ok(fast>.044&&fast<.047);
    assert.ok(at(160)>=fast&&at(160)<.047);
    assert.ok(sample({width,strength:1.8})<=72);
  }
});

test('lens slider scales both shutter time and distance, clamps maximum blur and clears motion at zero',()=>{
  const {sample,uniforms}=rig();
  sample();
  const normal=sample(),exposure=uniforms.shutter.value.x;
  assert.equal(sample({strength:.5}),normal/2);
  assert.equal(uniforms.shutter.value.x,exposure/2);
  assert.equal(sample({strength:1.8}),72);
  assert.equal(sample({strength:3}),72);
  assert.equal(uniforms.shutter.value.x,exposure*1.8);
  assert.equal(sample({strength:0}),0);
  assert.equal(uniforms.shutter.value.x,0);
  assert.equal(sample(),0);
  assert.equal(sample(),normal);
});

test('turning moves terrain in camera space even with a fixed camera origin',()=>{
  const {sample,camera,uniforms}=rig();
  sample();
  const road=new T.Vector3(1200,8,-750),before=road.clone().project(camera);
  camera.rotateY(.04);
  sample();
  const after=road.project(camera);
  assert.ok(Math.abs(after.x-before.x)>.1);
  assert.ok(after.applyMatrix4(uniforms.oldClip.value).distanceTo(before)<1e-10);
});

test('the sharp vehicle mask follows a model replacement and the personal ghost',()=>{
  const world=Object.assign(Object.create(World.prototype),{
    scene:new T.Scene(),car:new T.Group(),renderPipeline:{motion:new GameplayMotion()},brakeEffects:{bind(){}}
  });
  for(const id of ['coda','apex']){
    world.setVehicle(VEHICLES.find(v=>v.id===id));
    world.setGhost(true);
    let protectedParts=0;
    world.body.traverse(n=>{
      if(!n.isMesh||n.material.transparent||n.material.isShaderMaterial)return;
      assert.equal(n.material.blendDstAlpha,T.ZeroFactor);
      protectedParts++;
    });
    assert.ok(protectedParts>0);
    assert.equal(world.ghost.material.blendDstAlpha,T.ZeroFactor);
    world.setGhost(false);
  }
  world.vehicleModel.dispose();
});

test('vehicle coverage preserves opaque and ghost RGB, excludes glare and restores original blending',()=>{
  const root=new T.Group();
  const body=new T.MeshBasicMaterial(),ghost=new T.MeshBasicMaterial({transparent:true,opacity:.24});
  const glare=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending});
  const geometry=new T.BoxGeometry();
  root.add(new T.InstancedMesh(geometry,body,8),new T.Mesh(geometry,[ghost,glare]));
  const states=()=>[body,ghost,glare].map(m=>[m.blending,m.blendSrc,m.blendDst,m.blendSrcAlpha,m.blendDstAlpha]);
  const normal=states();
  maskVehicle(root,true);
  maskVehicle(root,true);
  assert.deepEqual(states(),[
    [T.CustomBlending,T.OneFactor,T.ZeroFactor,T.ZeroFactor,T.ZeroFactor],
    [T.CustomBlending,T.SrcAlphaFactor,T.OneMinusSrcAlphaFactor,T.ZeroFactor,T.ZeroFactor],
    normal[2]
  ]);
  maskVehicle(root,false);
  assert.deepEqual(states(),normal);
});

test('motion shares one scene depth and output pass, and leaves the direct path buffer-free',()=>{
  const p=new GameplayRenderer({capabilities:{maxSamples:4},getPixelRatio:()=>1},new T.Scene(),new T.PerspectiveCamera());
  p.setGraphics({samples:0},true);
  assert.ok(!p.motion&&!p.composer);
  p.setGraphics({samples:2},true);
  assert.ok(p.motion);
  assert.equal(p.composer.passes.length,2);
  const {output}=p,depth=output.uniforms.sceneDepth.value;
  assert.equal(depth,p.composer.readBuffer.depthTexture);
  assert.ok(output.material.fragmentShader.includes('oldClip*vec4'));
  p.setLens(1.86);
  p.setLens(0);
  assert.equal(output,p.output);
  assert.equal(output.uniforms.sceneDepth.value,depth);
  p.setGraphics({samples:2},false);
  assert.ok(!p.motion&&!p.composer.readBuffer.depthTexture);
  p.setGraphics({samples:0},false);
  assert.ok(!p.composer);
});
