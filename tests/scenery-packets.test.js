import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Color,Group,InstancedMesh,Matrix4,MeshBasicMaterial,PerspectiveCamera} from 'three';
import {SceneryPackets,supportsPackets} from '../src/scenery-packets.js';

test('scenery batches are scoped to measured venues and their race layouts',()=>{
  for(const id of ['mallorca-formentor','mallorca-tramuntana','fuji-lake','fuji-train','iceland-lava','brasil-costa','sweden-mill']){
    assert.ok(supportsPackets({id}));
    assert.ok(supportsPackets({id:id+'.grid-w12',raceBaseId:id}));
  }
  for(const id of ['world-norway','world-sahara','mallorca-palma'])assert.equal(supportsPackets({id}),false);
});

test('visible instances preserve depth order, colour updates, culling and cleanup',()=>{
  const root=new Group(),camera=new PerspectiveCamera(65,1,.1,80);
  const geo=new BoxGeometry(),mat=new MeshBasicMaterial();
  function add(z){
    const o=new InstancedMesh(geo,mat,1);
    o.setMatrixAt(0,new Matrix4().makeTranslation(0,0,z));
    o.setColorAt(0,new Color(0xffffff));
    root.add(o);
    return o;
  }
  const far=add(-10),near=add(-4),behind=add(5),hidden=add(-7),bridge=add(-8);
  hidden.visible=false;
  root.updateMatrixWorld(true);
  const batch=new SceneryPackets(root,{records:[{mesh:bridge}]});
  batch.begin(camera);
  const {mesh}=batch.packets[0];
  assert.equal(mesh.count,2);
  assert.equal(mesh.instanceMatrix.array[14],-4);
  assert.equal(batch.saved,1);
  assert.deepEqual(root.children.map(o=>o.visible),[false,false,true,false,true,true]);
  batch.end();
  near.setColorAt(0,new Color(0xff0000));near.instanceColor.needsUpdate=true;
  batch.begin(camera);
  assert.deepEqual(Array.from(mesh.instanceColor.array.slice(0,3)),[1,0,0]);
  batch.end();
  far.visible=false;
  batch.begin(camera);
  assert.equal(batch.saved,0);
  batch.dispose();
  assert.deepEqual(root.children,[far,near,behind,hidden,bridge]);
  assert.deepEqual(root.children.map(o=>o.visible),[false,true,true,false,true]);
});
