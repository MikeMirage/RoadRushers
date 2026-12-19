import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SURFACES } from '../src/config.js';
import { rallyRoadMaterial } from '../src/rally-road.js';
import { roadRibbon } from '../src/road-geometry.js';
import { LocalOcclusion } from '../src/local-occlusion.js';
import { disposeSceneGroup } from '../src/basic-scene.js';
import { Circuit } from '../src/circuit.js';
import { World } from '../src/world.js';
import { KIT_PRESETS, presetConfig } from '../src/track-pieces.js';
import { makeRaceTrack } from '../src/race.js';

const sahara=()=>presetConfig(KIT_PRESETS.find(p=>p.id==='world-sahara'));
function patchedShader(material){
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}

test('road finishes use opaque repeating relief and colour maps under one shared shader',()=>{
  const shaders=new Set(),images=new Set();
  for(const [id,surface] of Object.entries(SURFACES)){
    const m=rallyRoadMaterial(id,surface);
    assert.ok(m.isMeshStandardMaterial);assert.equal(m.side,THREE.DoubleSide);
    assert.equal(m.roughness,surface.roughness);
    assert.equal(m.color.getHexString(),surface.color.slice(1));
    assert.equal(m.transparent,false);
    assert.equal(m.displacementMap,null);
    for(const texture of [m.map,m.normalMap]){
      assert.ok(texture.isDataTexture);
      assert.equal(texture.wrapS,THREE.RepeatWrapping);assert.equal(texture.wrapT,THREE.RepeatWrapping);
      assert.equal(texture.generateMipmaps,true);
      assert.equal(texture.minFilter,THREE.LinearMipmapLinearFilter);
      assert.equal(texture.image.width,256);assert.equal(texture.image.height,256);
      const {data}=texture.image;
      assert.ok(data.every((v,i)=>i%4!==3||v===255));
      assert.ok(new Set(data.filter((v,i)=>i%4===0)).size>16,id+' needs tonal relief');
    }
    images.add(m.map.image.data);shaders.add(m.customProgramCacheKey());
    const shader=patchedShader(m);
    assert.ok(shader.uniforms.uRallyRoad.value.isVector4);
    assert.match(shader.fragmentShader,/vec2 roadM=vMapUv\*8.0/);
    assert.match(shader.fragmentShader,/tbn\[0\]\*rutNormal/);
    assert.doesNotMatch(shader.fragmentShader,/sandCover/);
    m.dispose();
  }
  assert.equal(images.size,Object.keys(SURFACES).length);
  assert.equal(shaders.size,1);
});

test('Sahara and its widened race grid get windblown banks while the drive remains asphalt',()=>{
  const base=sahara(),grid=makeRaceTrack(base,13);
  for(const circuit of [new Circuit(base),grid.circuit]){
    const config=circuit.config,surface=circuit.surfaceAt(.12);
    assert.equal(surface,'asphalt');
    const world=Object.create(World.prototype);
    world.scene=new THREE.Scene();world.occlusion=new LocalOcclusion();world.resetDrivingEffects=()=>{};
    world.build(circuit,'track','clear');
    const mesh=world.roadMesh;
    const material=mesh.material[mesh.geometry.groups[0].materialIndex];
    assert.equal(material.name,'rally-road-sand');
    assert.equal(config.surface,'asphalt');assert.equal(circuit.surfaceAt(.12),'asphalt');
    assert.notEqual(material.color.getHexString(),SURFACES.asphalt.color.slice(1));
    const shader=patchedShader(material);
    assert.match(shader.vertexShader,/vRoadHalfWidth=abs\(uv.x\)\*8.0/);
    assert.match(shader.fragmentShader,/sandCover/);
    assert.match(shader.fragmentShader,/sandLip/);
    const {uv}=mesh.geometry.attributes;
    assert.equal(uv.getX(0)*8,-config.width/2);assert.equal(uv.getX(1)*8,config.width/2);
    assert.ok(Math.abs(uv.getY(uv.count-1)*8-circuit.length)<.001);
    world.occlusion.clear();disposeSceneGroup(world.environment);
  }
});

test('local occlusion preserves relief and only the owning scene releases textures',()=>{
  const circuit=new Circuit(sahara()),material=rallyRoadMaterial('asphalt',SURFACES.asphalt,circuit.config);
  const other=rallyRoadMaterial('asphalt',SURFACES.asphalt,circuit.config);
  assert.notEqual(material.map,other.map);assert.notEqual(material.normalMap,other.normalMap);
  assert.deepEqual(other.map.image.data,material.map.image.data);
  const root=new THREE.Group(),mesh=roadRibbon(circuit,-5,5,.035,[material]);
  root.add(mesh);
  let releases=0;
  for(const texture of [material.map,material.normalMap,other.map,other.normalMap])texture.addEventListener('dispose',()=>releases++);
  const occlusion=new LocalOcclusion();
  occlusion.bind(root,circuit);
  const {base,reveal,depth}=occlusion.variant(material);
  for(const variant of [base,reveal]){
    const shader=patchedShader(variant);
    assert.equal(variant.map,material.map);assert.equal(variant.normalMap,material.normalMap);
    assert.match(shader.fragmentShader,/isOcclusionOverhead/);
    assert.match(shader.fragmentShader,/sandCover/);
    assert.match(shader.fragmentShader,/rutNormal/);
    assert.ok(shader.uniforms.uOcclusionRoute);assert.ok(shader.uniforms.uRallyRoad);
  }
  assert.equal(depth.map,null);
  occlusion.clear();assert.equal(releases,0);
  disposeSceneGroup(root);assert.equal(releases,2);
  material.dispose();assert.equal(releases,2);
  other.dispose();assert.equal(releases,4);
});
