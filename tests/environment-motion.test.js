import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {EnvironmentLook,lookKey} from '../src/environment-look.js';

test('the lens slider is local to the track and weather, bounded and backwards compatible',()=>{
  const scene=new T.Scene();scene.background=new T.Color();
  const world={scene,circuit:{config:{id:'brasil-costa',brasil:'costa'}},weatherId:'clear',
    environment:new T.Group(),sun:new T.DirectionalLight(),sunOffset:new T.Vector3(55,64,50),
    hemisphere:new T.HemisphereLight(),renderer:{toneMappingExposure:1,domElement:{}},
    cameraRig:{mode:'chase-high'},roadMesh:{visible:false},penumbra:.1,
    renderPipeline:{aperture:1.5,setLens(value){this.focus=value;}}};
  const key=lookKey(world.circuit.config,world.weatherId);
  const data=new Map([[key,JSON.stringify({focus:60})]]);
  const look=new EnvironmentLook(world,{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)});
  look.begin();
  assert.equal(world.renderPipeline.motionStrength,1);
  assert.equal(world.renderPipeline.focus,.9);
  look.save({...look.saved,motionBlur:230});
  assert.equal(world.renderPipeline.motionStrength,1.8);
  look.save({...look.saved,motionBlur:0});
  look.begin();
  assert.equal(world.renderPipeline.motionStrength,0);
  assert.equal(world.renderPipeline.focus,.9);
  world.weatherId='rain';look.begin();
  assert.equal(world.renderPipeline.motionStrength,1);
  look.setGlobalBlur(145);
  world.weatherId='clear';look.begin();
  assert.equal(world.renderPipeline.motionStrength,1.45);
  look.setGlobalBlur(0);
  look.apply(look.original);
  assert.equal(world.renderPipeline.motionStrength,0);
  look.setGlobalBlur(null);
  assert.equal(world.renderPipeline.motionStrength,0);
  look.save(look.original);
  assert.equal(world.renderPipeline.motionStrength,1);
  assert.equal(data.has(key),false);
});
