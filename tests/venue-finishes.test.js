import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { World } from '../src/world.js';
import { VEHICLES } from '../src/config.js';
import { Circuit } from '../src/circuit.js';
import { playgroundTracks } from '../src/playground.js';
import { buildTimeAttackVenue } from '../src/time-attack-venue.js';
import { disposeSceneGroup } from '../src/basic-scene.js';
import { VehicleShadow, fitVenueShadow } from '../src/vehicle-shadow.js';
import { DriftEffects } from '../src/drift-effects.js';
import { GameplayRenderer } from '../src/gameplay-renderer.js';

function venue(id){
  const w=Object.assign(Object.create(World.prototype),{
    scene:new T.Scene(),sun:new T.DirectionalLight(),hemisphere:new T.HemisphereLight(),
    renderer:{shadowMap:{enabled:true}},resetDrivingEffects(){}
  });
  const config=playgroundTracks().find(t=>t.id==='world-'+id);
  const c=new Circuit(config);
  w.build(c,'track',config.weather);
  buildTimeAttackVenue(w,c);
  return w;
}
function compile(mat){
  const shader={...T.ShaderLib.lambert,uniforms:{}};
  mat.onBeforeCompile(shader);
  return shader.uniforms;
}

test('seasoned kerb paint, asphalt detail and puddle stamps are filtered and released',()=>{
  const wood=venue('woodland'),wet=venue('reunion');
  const curb=wood.environment.getObjectByName('track-curbs');
  assert.equal(curb.geometry.attributes.uv.count,curb.geometry.attributes.position.count);
  const paint=compile(curb.material).pigment.value;
  const ground=wet.environment.getObjectByName('rally-terrain');
  const {pools,poolTime}=compile(ground.material);
  assert.equal(poolTime,wet.environment.getObjectByName('time-attack-venue').userData.clock);
  const atlas=pools.value;
  assert.equal(atlas.image.width,512);
  assert.equal(atlas.image.height,512);
  for(let c=0;c<4;c++){
    const levels=new Set();
    for(let i=c;i<atlas.image.data.length;i+=4)levels.add(atlas.image.data[i]);
    assert.ok(levels.size>8,'normal, canopy and mask data');
  }
  let count=0;
  for(const tex of [paint,wood.roadMaterials[0].normalMap,atlas]){
    assert.equal(tex.anisotropy,4);
    assert.equal(tex.generateMipmaps,true);
    tex.addEventListener('dispose',()=>count++);
  }
  disposeSceneGroup(wood.environment);
  disposeSceneGroup(wet.environment);
  assert.equal(count,3);
});

test('the lens only allocates depth on the sampled path and can be switched per course',()=>{
  const p=new GameplayRenderer({capabilities:{maxSamples:4},getPixelRatio:()=>1},new T.Scene(),new T.PerspectiveCamera());
  p.setLens(1.86);
  p.setGraphics({samples:0});
  assert.ok(!p.composer);
  p.setGraphics({samples:2});
  const target=p.composer.readBuffer;
  assert.equal(p.output.uniforms.sceneDepth.value,target.depthTexture);
  assert.equal(p.output.needsSwap,false);
  p.setLens(1.16);
  assert.equal(p.composer.readBuffer,target);
  p.setLens(0);
  assert.equal(target.depthTexture,null);
  p.setGraphics({samples:0});
  assert.ok(!p.composer);
});

test('the spare follows the load deck and the local shadow follows the axle between two scenery updates',()=>{
  const w=Object.assign(Object.create(World.prototype),{car:new T.Group(),brakeEffects:{bind(){}}});
  w.setVehicle(VEHICLES.find(v=>v.id==='coda'));
  const spare=w.body.getObjectByName('Repuesto');
  assert.ok(spare.children.length>=3);
  assert.equal(w.body.getObjectsByProperty('name','Repuesto').length,1);
  assert.equal(w.vehicleModel.wheelSlots.length,4);
  const c=new VehicleShadow(),sun=new T.Vector3(47,69,84);
  let renders=0;
  const renderer={shadowMap:{needsUpdate:true},getRenderTarget:()=>null,setRenderTarget(){},render(){renders++;}};
  c.render(renderer,w.vehicleModel,sun,.94);
  assert.ok(c.pieces.length>0&&c.pieces.length<=6);
  assert.ok(c.casters.every(o=>!o.castShadow));
  const first=w.car.position.clone().applyMatrix4(c.vp);
  const baked=c.pieces[0].mesh.geometry;
  w.car.position.set(28,1,-2);
  c.render(renderer,w.vehicleModel,sun,.94);
  assert.ok(first.distanceTo(w.car.position.clone().applyMatrix4(c.vp))<1e-6);
  assert.equal(renders,2);
  assert.equal(baked,c.pieces[0].mesh.geometry);
  assert.equal(renderer.shadowMap.needsUpdate,true);
  const prior=c.casters.slice();
  c.dispose();
  assert.ok(prior.every(o=>o.castShadow));
  w.setVehicle(VEHICLES.find(v=>v.id==='apex'));
  assert.equal(w.body.getObjectByName('bed-spare'),undefined);
});

test('sun frustum covers the corners of a downhill bend at phone and desktop aspect ratios',()=>{
  const sun=new T.DirectionalLight(),offset=new T.Vector3(47,69,84);
  sun.shadow.mapSize.set(1536,1536);
  for(const aspect of [320/655,390/844,430/932,16/9])for(let a=0;a<6.28;a+=.16){
    const view=new T.PerspectiveCamera(50,aspect,.1,700);
    const d=T.MathUtils.clamp(33*Math.sqrt(.95/aspect),31,52);
    view.position.set(-.793*Math.sin(a)*d,.61*d+.45,-.793*Math.cos(a)*d);
    view.lookAt(0,.45,0);
    view.updateMatrixWorld();
    fitVenueShadow(view,sun,offset,0);
    sun.target.updateMatrixWorld();sun.updateMatrixWorld();
    sun.shadow.updateMatrices(sun);
    for(const x of [-1,1])for(const y of [-1,1]){
      const ray=new T.Vector3(x,y,.1).unproject(view).sub(view.position);
      const point=view.position.clone().addScaledVector(ray,(-3.5-view.position.y)/ray.y);
      point.project(sun.shadow.camera);
      assert.ok(Math.max(...point.toArray().map(Math.abs))<1,'outside the light frustum');
    }
  }
});

test('the Sahara puff atlas is reusable, reacts to drift and drains without stale or airborne marks',()=>{
  const fx=new DriftEffects(new T.Scene(),new T.Texture());
  const sand={id:'world-sahara'};
  const drive={x:0,z:0,heading:0,speed:18,slip:.37};
  const run=()=>{for(let i=0;i<286;i++)fx.update(1/60,{...drive,z:.3*i},true,'asphalt',sand);};
  run();
  const tex=fx.volume.value,ids=fx.smoke.geometry;
  const first=fx.positions.slice();
  assert.ok(tex.generateMipmaps&&tex.image.data.length===128*128*4);
  assert.ok(fx.dust.some((v,i)=>i%2===0&&v>0));
  assert.ok(fx.activeCount>0&&fx.activeCount<fx.particles.length);
  assert.ok(fx.smokeIndex>fx.particles.length);
  assert.equal(ids.index.getX(ids.drawRange.start),fx.smokeIndex%fx.particles.length);
  assert.equal(fx.powder.value,1);
  const marks=fx.trailIndex;
  for(let i=0;i<65;i++)fx.update(1/60,{...drive,grounded:false},true,'asphalt',sand);
  assert.equal(fx.trailIndex,marks);
  assert.ok(fx.activeCount>0,'fine particles remain airborne after one second');
  for(let i=0;i<95;i++)fx.update(1/60,{...drive,grounded:false},true,'asphalt',sand);
  assert.equal(fx.trailIndex,marks);
  assert.equal(fx.activeCount,0);
  fx.reset();run();
  assert.deepEqual(fx.positions,first);
  assert.equal(fx.volume.value,tex);
  fx.reset();
  fx.update(1/60,drive,true,'asphalt');
  assert.equal(fx.powder.value,0);
  assert.equal(fx.trailIndex,0);
});
