import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Raycaster,ShaderLib,Vector3} from 'three';
import {tramuntanaKit} from '../src/tramuntana-kit.js';
import {SEA} from '../src/rally-water.js';
import {pollencaQuays,portHouseMetres} from '../src/mallorca-formentor.js';
import {marina} from '../src/pollenca-marina.js';

const {fishing,channel}=pollencaQuays;
const root=new Group(),kit=tramuntanaKit({},root,'formentor');
const u={skogTime:{value:0}};
const update=marina(kit,u);
const dock=root.getObjectByName('pollenca-moll-vell');
const fleet=root.getObjectByName('pollenca-llauts');
const contact=root.getObjectByName('pollenca-contacte');

test('Moll Vell fits the seawall opening and steps down from the promenade to the pier',()=>{
  root.updateMatrixWorld();
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  function top(x,z){
    ray.ray.origin.set(x,4,z);
    return ray.intersectObject(dock,false)[0]?.point.y;
  }
  for(const dz of [-2.13,0,2.12])assert.ok(Math.abs(top(-11.301,fishing+dz)-.102)<.001);
  for(const dz of [-2.75,2.75])assert.equal(top(-11.301,fishing+dz),undefined);
  const step=top(-14.3,fishing),deck=top(-21.05,fishing);
  assert.ok(step<.102&&step>deck&&deck>SEA);
  const p=dock.geometry.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getX(i)>-11.31){
    const z=p.getZ(i);
    assert.ok(Math.abs(z-fishing)<2.75||Math.abs(z-channel)<1.8||Math.abs(z-(channel-12.21))<1.32);
    // Only the two narrow stone edge strips stand 14 mm proud of the landing.
    const rim=Math.abs(Math.abs(z-channel)-1.555)<.073;
    assert.ok(p.getY(i)<=(rim?.1161:.1021));
  }
});

test('from the house the llaüts are on the left, open sand ahead and the canal on the right',()=>{
  assert.ok(channel<portHouseMetres-25&&fishing>portHouseMetres+25);
  root.updateMatrixWorld();
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const x of [-18,-31]){
    for(const [z,h] of [[channel,.102],[channel-12.21,.072],[channel-6.1,undefined]]){
      ray.ray.origin.set(x,6,z);
      const y=ray.intersectObject(dock,false)[0]?.point.y;
      if(h===undefined)assert.equal(y,undefined);
      else assert.ok(Math.abs(y-h)<.001);
    }
  }
  ray.ray.direction.set(-1,0,0);
  for(const z of [60,portHouseMetres,78.65,92]){
    ray.ray.origin.set(-11,SEA+.2,z);
    assert.equal(ray.intersectObjects([dock,fleet],false).length,0);
  }
});

test('four independently phased craft cross the waterline and their moorings have fixed ends',()=>{
  const {position:p,mooring:m}=fleet.geometry.attributes,berths=new Map();
  assert.equal(m.itemSize,4);
  for(let i=0;i<m.count;i++){
    const key=[m.getX(i),m.getY(i)].join(',');
    if(!berths.has(key))berths.set(key,{phase:m.getZ(i),points:new Set(),low:Infinity,high:-Infinity});
    const b=berths.get(key),w=m.getW(i);
    assert.equal(m.getZ(i),b.phase);
    assert.ok(w>=0&&w<=1);
    b.points.add(w);
    if(w===1){
      b.low=Math.min(b.low,p.getY(i));
      b.high=Math.max(b.high,p.getY(i));
    }
  }
  assert.equal(berths.size,4);
  const zs=[...berths.keys()].map(k=>Number(k.split(',')[1])).sort((a,b)=>a-b);
  assert.ok(zs[0]>channel-11&&zs[0]<channel-2);
  assert.ok(zs[1]>fishing-6&&zs[1]<fishing-3&&zs[3]>fishing+3&&zs[3]<fishing+6);
  assert.equal(new Set([...berths.values()].map(b=>b.phase)).size,4);
  for(const b of berths.values()){
    assert.ok(b.low<SEA-.15&&b.high>SEA+.4);
    assert.ok(b.points.has(0)&&b.points.has(1)&&b.points.size>2);
  }
  assert.equal(dock.geometry.attributes.mooring,undefined);
  const water=contact.geometry.attributes.position;
  for(let i=0;i<water.count;i++)assert.ok(water.getY(i)>SEA&&water.getY(i)<SEA+.012);
  assert.equal(contact.material.depthWrite,false);
});

test('boats, shadows and water use the same seekable clock without a CPU tick',()=>{
  assert.equal(update,undefined);
  const passes=[contact.material];
  for(const [material,source] of [[fleet.material,ShaderLib.lambert],[fleet.customDepthMaterial,ShaderLib.depth]]){
    const shader={vertexShader:source.vertexShader,uniforms:{}};
    material.onBeforeCompile(shader);
    assert.ok(shader.vertexShader.includes('mooring'));
    assert.ok(!shader.vertexShader.includes('#include <begin_vertex>'));
    passes.push(shader);
  }
  for(const t of [1.7,8.2,1.7,0]){
    u.skogTime.value=t;
    for(const pass of passes){
      assert.equal(pass.uniforms.portClock,u.skogTime);
      assert.equal(pass.uniforms.portClock.value,t);
    }
  }
});

test('the inshore geometry stays in its allotted zone, batches tightly and culls on the return',()=>{
  assert.equal(root.children.length,3);
  let triangles=0,bytes=0;
  for(const mesh of root.children){
    const g=mesh.geometry,n=g.attributes.position.count;
    assert.ok(mesh.isMesh&&!Array.isArray(mesh.material));
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(min.x>=-45&&max.x<=-11.3+.0001&&min.z>=26&&max.z<=124);
    for(const a of Object.values(g.attributes)){
      assert.equal(a.count,n);
      assert.ok(a.array.every(Number.isFinite));
      bytes+=a.array.byteLength;
    }
    assert.ok(g.index.array.every(i=>i<n));
    bytes+=g.index.array.byteLength;
    triangles+=g.index.count/3;
  }
  assert.ok(triangles<40000&&bytes<1500000);
  for(const [z,visible] of [[77,true],[420,false],[54,true]]){
    kit.cull({x:0,z});
    for(const mesh of root.children)assert.equal(mesh.visible,visible);
  }
  let disposed=false;
  fleet.customDepthMaterial.addEventListener('dispose',()=>{disposed=true;});
  fleet.material.dispose();
  assert.ok(disposed);
});
