import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Circuit} from '../src/circuit.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {disposeSceneGroup} from '../src/basic-scene.js';
import {fujiCourses,fujiSites} from '../src/fuji-stage.js';
import {swedishForest} from '../src/sweden-stage.js';
import {SEA} from '../src/rally-water.js';
import {waterDetail,shoreMaterial} from '../src/rally-water-shader.js';

function uniforms(material){
  if(material.isShaderMaterial)return material.uniforms;
  const shader={...T.ShaderLib.lambert,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader.uniforms;
}

test('a venue shares one filtered slope/ice map until its last material is released',()=>{
  const clock={value:4},water=shoreMaterial({kind:'fjord',water:0x226688},clock);
  const ice=new T.MeshLambertMaterial(),second=new T.MeshLambertMaterial();
  const map=uniforms(water).waterDetail.value;
  assert.equal(uniforms(water).waveTime,clock);
  assert.equal(waterDetail(ice,clock).value,map);
  const other=waterDetail(second,{value:4}).value;
  assert.notEqual(other,map);
  assert.equal(other.image.data,map.image.data);
  assert.equal(map.image.data.byteLength,256*256*4);
  assert.ok(map.generateMipmaps);
  assert.equal(map.minFilter,T.LinearMipmapLinearFilter);
  let count=0;
  map.addEventListener('dispose',()=>count++);
  water.dispose();water.dispose();second.dispose();
  assert.equal(count,0);
  ice.dispose();
  assert.equal(count,1);
});

for(const [route,name,amount] of [[fujiCourses()[0],'fuji-mirror',2],[swedishForest(),'skog-thaw',1]]){
  test(route.id+' water stays at SEA and follows the stage clock including reduced motion',t=>{
    const c=new Circuit(route),root=buildVenueBackdrop(c);
    t.after(()=>disposeSceneGroup(root));
    const lakes=root.children.filter(o=>o.name===name);
    assert.equal(lakes.length,amount);
    const {forest,clock}=root.userData;
    const sheets=lakes.map(o=>uniforms(o.material));
    for(const [index,lake] of lakes.entries()){
      assert.equal(sheets[index].skogTime,clock);
      assert.equal(sheets[index].waterDetail.value,sheets[0].waterDetail.value);
      const p=lake.geometry.attributes.position;
      assert.equal(lake.material.transparent,false);
      for(let i=0;i<p.count;i++)assert.ok(Math.abs(lake.position.y+p.getY(i)-SEA)<1e-6);
      if(route.japan){
        const s=fujiSites(c),point=c.at(((index?s.muelle:s.orilla)+87)/c.length,13.8);
        const frame=sheets[index].shrineFrame.value;
        assert.ok(Math.hypot(point.x-frame.x,point.z-frame.y)<1e-5);
      }else assert.equal(sheets[index].skTrees,forest.u.skTrees);
    }
    const w={effectsEnabled:true,scene:{background:new T.Color()},sun:{color:new T.Color()},
      hemisphere:{color:new T.Color()},cameraRig:{reducedMotionQuery:{matches:false}}};
    const settings={data:{sun:100,ambient:100,haze:100},key:new T.Color(),sky:new T.Color(),mist:new T.Color()};
    const look={prlHorizon:{value:new T.Color()},prlNight:{}};
    const pose={...c.at(.05),progress:.05,speed:15,forestTime:21.5};
    forest.update(pose,w,{sun:1,ambient:1},settings,look);
    assert.equal(sheets[0].skogTime.value,21.5);
    w.cameraRig.reducedMotionQuery.matches=true;
    forest.update({...pose,forestTime:87},w,{sun:1,ambient:1},settings,look);
    assert.equal(sheets[0].skogTime.value,0);
  });
}
