import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Circuit } from '../src/circuit.js';
import { World } from '../src/world.js';
import { CameraRig } from '../src/camera.js';
import { disposeSceneGroup } from '../src/basic-scene.js';
import { TIME_ATTACK_TRAINING_TRACKS } from '../src/time-attack-training-tracks.js';
import { playgroundTracks, resolvePlayground } from '../src/playground.js';
import { buildTimeAttackVenue } from '../src/time-attack-venue.js';
import { rallyLocation } from '../src/rally-landscape.js';

const tracks=playgroundTracks();
const getTrack=(trackId,width='original')=>resolvePlayground({trackId,width,theme:'basic'},tracks).settings.track;
function fixture(){
  return Object.assign(Object.create(World.prototype),{
    scene:new T.Scene(),sun:new T.DirectionalLight(),hemisphere:new T.HemisphereLight(),
    renderer:{shadowMap:{enabled:true}},resetDrivingEffects(){},
  });
}
function build(world,track) {
  const circuit=new Circuit(track);
  world.build(circuit,'track',track.weather);
  const update=buildTimeAttackVenue(world,circuit);
  update?.(.27);
  return world.environment.getObjectByName('time-attack-venue');
}

test('three school runs, three club courses and nine worlds have bounded instanced scenery and a clear portrait view',()=>{
  const world=fixture(),rig=new CameraRig(),ray=new T.Raycaster(),roof=new T.Vector3();
  rig.timeAttack=true;
  const ids=['puerto','aserradero','faro',...tracks.map(t=>t.id).filter(id=>id.startsWith('world-'))];
  assert.equal(ids.length,12);
  for(const track of [...TIME_ATTACK_TRAINING_TRACKS,...ids.map(id=>getTrack(id))]){
    const group=build(world,track),c=world.circuit;
    assert.ok(group,track.id);
    assert.equal(world.environment.getObjectByName('basic-grid').visible,false);
    assert.equal(world.roadMesh.receiveShadow,true);
    assert.ok(group.getObjectByName('rally-terrain').geometry.getAttribute('position').array.every(Number.isFinite));
    let triangles=0;
    for(const o of group.children){
      const g=o.geometry;
      if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite),track.id);
      triangles+=(g.index?.count||g.getAttribute('position').count)/3*(o.count||1);
    }
    assert.ok(group.children.length<=11,track.id); // boats and sails share one extra batch
    assert.ok(group.userData.features.length>0,'missing landmark on '+track.id);
    for(const f of group.userData.features){
      const closest=c.nearest(f.x,f.z);
      assert.ok(closest.distance-c.widthAt(closest.progress)/2>f.radius,track.id+' footprint');
    }
    assert.ok(triangles<105000,track.id);
    const props=group.children.filter(o=>o.isInstancedMesh&&o.name!=='venue-driving-line');
    for(let i=0;i<16;i++)for(const side of [-1,0,1]){
      const progress=i/16;
      const pose=c.at(progress,side*(c.widthAt(progress)/2-1));
      rig.update(1/60,{...pose,progress,vx:20*pose.tangent.x,vz:20*pose.tangent.z},'chase-high',true,390/844,c);
      roof.set(pose.x,pose.y+.94,pose.z);
      ray.set(roof,rig.position.clone().sub(roof).normalize());
      ray.far=roof.distanceTo(rig.position);
      assert.equal(ray.intersectObjects(props,false).length,0,track.id+' near '+progress);
    }
  }
  disposeSceneGroup(world.environment);
});

test('Sahara width variants keep dunes, palms and water without changing surface rules, and release the terrain texture',()=>{
  const world=fixture(),track=getTrack('world-sahara',14),before=JSON.stringify(track);
  assert.equal(track.raceBaseId,'world-sahara');
  assert.equal(track.biome,'workshop');
  assert.equal(rallyLocation(track).kind,'desert');
  const root=build(world,track),land=root.getObjectByName('rally-terrain'),water=root.getObjectByName('rally-water');
  assert.ok(root.getObjectByName('venue-leaf'));
  land.geometry.computeBoundingBox();
  assert.ok(land.geometry.boundingBox.max.y>7);
  assert.ok(land.geometry.boundingBox.min.y< -1.1);
  assert.equal(world.circuit.surfaceAt(.5),'asphalt');
  assert.equal(world.roadMaterials[0].name,'rally-road-sand');
  assert.equal(JSON.stringify(track),before);
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};
  water.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/vBay=vec3/);
  assert.match(shader.fragmentShader,/float foam=/);
  assert.equal(shader.uniforms.waveTime,world.waveTime);
  let disposed=0;
  land.material.map.addEventListener('dispose',()=>disposed++);
  build(world,getTrack('world-woodland'));
  assert.equal(disposed,1);
  assert.equal(world.waveTime,undefined);
  disposeSceneGroup(world.environment);
});

test('lighting follows weather and restores the neutral workshop for user layouts',()=>{
  const world=fixture();
  build(world,getTrack('puerto'));
  const sun=world.sun.color.getHex();
  world.setConditions('track','sunset');
  assert.notEqual(world.sun.color.getHex(),sun);
  const depth=world.mistDepth;
  world.setConditions('track','fog');
  assert.ok(world.mistDepth<depth);
  assert.equal(build(world,getTrack('kit-gallery-v2')),undefined);
  assert.equal(world.environment.getObjectByName('basic-grid').visible,true);
  assert.equal(world.scene.fog,null);
  assert.equal(world.scene.background.getHex(),0x8faaa1);
  assert.equal(world.renderer.toneMappingExposure,1.15);
  disposeSceneGroup(world.environment);
});
