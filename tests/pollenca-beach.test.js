import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Raycaster,ShaderLib,Vector3} from 'three';
import {tramuntanaKit} from '../src/tramuntana-kit.js';
import {pollencaBeach} from '../src/pollenca-beach.js';
import {marina} from '../src/pollenca-marina.js';
import {formentorGround,pollencaSand,pollencaWidth,pollencaShores,pollencaQuays,portHouseMetres} from '../src/mallorca-formentor.js';
import {SEA} from '../src/rally-water.js';

// The Cine reconstruction has no physics terrain or circuit queries.
function scene(){
  const root=new Group(),kit=tramuntanaKit({},root,'formentor');
  const skogTime={value:1};
  pollencaBeach(kit,{skogTime});
  root.updateMatrixWorld();
  return {root,kit,skogTime};
}

function surface(mesh,x,z){
  const ray=new Raycaster(new Vector3(x,9,z),new Vector3(0,-1,0));
  return ray.intersectObject(mesh,false)[0]?.point.y;
}

test('the wide beach facing the arches and Els Tamarells meet the sea at the physics shoreline',()=>{
  const {root}=scene(),sand=root.getObjectByName('pollenca-arena');
  const [[south,north]]=pollencaShores;
  assert.ok(south<portHouseMetres-25&&north>portHouseMetres+20&&north-south>50);
  for(const [start,end] of pollencaShores)for(let z=start;z<=end;z+=.5){
    const width=pollencaWidth(z);
    assert.ok(width>12&&width<(start===south?26:23));
    if(Math.abs(z-portHouseMetres)<12)assert.ok(width>22);
    assert.ok(Math.abs(pollencaSand(-11.3-width,z)-SEA)<1e-6);
  }
  const foam=root.getObjectByName('pollenca-orilla');
  for(const z of [pollencaQuays.channel-6,pollencaQuays.fishing-3,pollencaQuays.fishing+4]){
    for(const x of [-12,-18,-24,-30,-34])for(const mesh of [sand,foam])assert.equal(surface(mesh,x,z),undefined);
  }
  for(const z of [48,pollencaQuays.access,65,portHouseMetres,87,96,129,138,163,178.5,202]){
    const section={m:z,half:5.6,elevation:.21};
    let last=Infinity;
    for(const t of [.08,.36,.66,.96,1]){
      const x=-11.3-t*pollencaWidth(z);
      const y=surface(sand,x,z);
      // Sand is lifted a few centimetres clear of the coarse ground mesh.
      const clearance=y-(section.elevation+formentorGround(section,x));
      assert.ok(y<last&&clearance>.012&&clearance<.05,`clearance ${clearance} at ${x}, ${z}`);
      last=y;
    }
  }
});

test('all three beach entrances and the middle of the pier have unobstructed decks',()=>{
  const {root}=scene(),props=root.getObjectByName('pollenca-espigo');
  for(const z of [pollencaQuays.access,138,178.5])for(const dz of [-.93,0,.93]){
    for(let x=-11.56;x>-24.1;x-=.36){
      const height=surface(props,x,z+dz)-pollencaSand(x,z+dz);
      assert.ok(height>.11&&height<.145,`deck at ${x}, ${z+dz}`);
    }
  }
  for(let x=-11.6;x>-36.4;x-=.32){
    const h=surface(props,x,pollencaQuays.cafe);
    assert.ok(h>.22&&h<.3);
  }
});

test('stonework conceals all four beach cuts down to the water',()=>{
  const {root,kit,skogTime}=scene();
  marina(kit,{skogTime});
  root.updateMatrixWorld();
  const ends=['pollenca-espigo','pollenca-moll-vell'].map(name=>root.getObjectByName(name));
  for(const [a,b] of pollencaShores)for(const [side,z] of [[-1,a],[1,b]]){
    const ray=new Raycaster(new Vector3(),new Vector3(0,0,-side),0,5);
    for(let x=-11.47;x>-11.3-pollencaWidth(z);x-=.79){
      const h=pollencaSand(x,z)+.031;
      for(const y of [h,(h+SEA)/2,SEA+.062]){
        if(y>h)continue;
        ray.ray.origin.set(x,y,z+side*5);
        assert.ok(ray.intersectObjects(ends,false).length,`exposed sand at ${x}, ${y}, ${z}`);
      }
    }
  }
});

test('all scenery stays on the beach side, fits mobile batches and disappears inland',()=>{
  const {root,kit}=scene(),point=new Vector3();
  kit.cull({x:0,z:portHouseMetres});
  let triangles=0;
  for(const mesh of root.children){
    assert.ok(mesh.visible);
    const pos=mesh.geometry.attributes.position;
    const count=mesh.isInstancedMesh?mesh.count:1;
    const nTris=(mesh.geometry.index?.count??pos.count)*count/3;
    const boats=mesh.name==='pollenca-caiacs',swimmers=mesh.name==='pollenca-banyistes';
    if(boats)assert.ok(nTris<2400);
    else if(swimmers)assert.ok(nTris<8000);
    else triangles+=nTris;
    const matrix=new Matrix4();
    for(let i=0;i<count;i++){
      if(mesh.isInstancedMesh)mesh.getMatrixAt(i,matrix);
      for(let n=0;n<pos.count;n++){
        point.fromBufferAttribute(pos,n).applyMatrix4(matrix);
        assert.ok(Number.isFinite(point.y)&&point.x>=-49&&point.x<=(boats?-10.7:-11.299)
          &&point.z>=44.8&&point.z<=204.01,mesh.name);
        if(boats)assert.ok(point.z>74&&point.z<78&&point.x>=-16.1);
        if(swimmers)assert.ok(point.z>49&&point.z<95&&point.x< -11.3-pollencaWidth(point.z));
      }
    }
  }
  assert.ok(triangles>0&&triangles<19000&&root.children.length<=11);
  kit.cull({x:0,z:670});
  assert.ok(root.children.every(m=>!m.visible));
  kit.cull({x:0,z:portHouseMetres});
  assert.ok(root.children.every(m=>m.visible));
});

test('the eleven bathers, their wakes and both ends of the ball throw share the replay clock',()=>{
  const {root,skogTime}=scene();
  const group=root.children.filter(m=>m.name==='pollenca-banyistes');
  assert.equal(group.length,1);
  const [{material,geometry}]=group;
  const {position,joint,tide}=geometry.attributes;
  const swimmers=new Set(),states=new Set();
  assert.equal(joint.count,position.count);
  assert.equal(tide.count,position.count);
  for(let i=0;i<tide.count;i++){
    swimmers.add(tide.getX(i));
    states.add(tide.getY(i));
  }
  assert.equal(swimmers.size,11);
  assert.deepEqual(states,new Set([-1,0,1,2,3,4]));
  const shader={vertexShader:ShaderLib.lambert.vertexShader,uniforms:{}};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.skogTime,skogTime);
  const pass=shader.uniforms.ballPath.value;
  assert.ok(pass.length()>2&&pass.length()<4&&Math.abs(pass.y)<.5);
});

test('the wet sand, foam and buoys share the replay clock and release their stamp atlas',()=>{
  const {root,skogTime}=scene();
  const foam=root.getObjectByName('pollenca-orilla').material;
  assert.equal(foam.uniforms.skogTime,skogTime);
  assert.ok(foam.transparent&&!foam.depthWrite&&foam.forceSinglePass);
  for(const name of ['pollenca-arena','pollenca-balises']){
    const mat=root.getObjectByName(name).material;
    const shader={...ShaderLib.lambert,uniforms:{}};
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.skogTime,skogTime);
    if(name==='pollenca-arena'){
      const atlas=shader.uniforms.marks.value;
      assert.ok(atlas.image.data.byteLength<=600*1024);
      let disposed=false;
      atlas.addEventListener('dispose',()=>{disposed=true;});
      mat.dispose();
      assert.ok(disposed);
    }
  }
});
