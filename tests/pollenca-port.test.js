import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Circuit} from '../src/circuit.js';
import {SEA} from '../src/rally-water.js';
import {RallyFilm} from '../src/rally-film.js';
import {tramuntanaKit} from '../src/tramuntana-kit.js';
import {formentorCourse,portHouseMetres} from '../src/mallorca-formentor.js';
import {plants} from '../src/formentor-fauna.js';
import {portFront} from '../src/formentor-port.js';

const c=new Circuit(formentorCourse()),root=new T.Group();
const kit=tramuntanaKit(c,root,'formentor');
const u={nightMix:{value:0},skogTime:{value:0},isWind:{value:new T.Vector2()}};
portFront(kit,plants(kit,u),u);
root.updateMatrixWorld();
const house=root.getObjectByName('formentor-pollença-llotja');

test('the harbour house faces the boats and has three actual recessed arches and open railings',()=>{
  assert.equal(house.count,1);
  const ray=new T.Raycaster();
  const hit=(x,y)=>{
    ray.set(new T.Vector3(6,(659-y)*.028+.103,portHouseMetres+(x-216)*.028),new T.Vector3(1,0,0));
    return ray.intersectObject(house,false)[0];
  };
  const lintel=hit(213,442);
  assert.ok(Math.abs(lintel.point.x-9.65)<.04);
  assert.ok(lintel.face.normal.x<-.99);
  for(const x of [97,213,329]){
    assert.ok(hit(x,480).point.x>12);
    assert.ok(hit(x,539).point.x>12);
  }
  for(const x of [155,271])assert.ok(hit(x,532).point.x<10);
  const openings=y=>Array.from({length:370},(_,i)=>!hit(32+i,y)).filter(Boolean).length;
  assert.ok(openings(255)>210);
  assert.ok(openings(237)<5);
});

test('the porch keeps the night glow in its glazing and shares one indexed draw',()=>{
  const {material,geometry}=house;
  assert.equal(house.count,1);
  assert.ok(geometry.index.array instanceof Uint16Array);
  const attrs=Object.values(geometry.attributes);
  const bytes=attrs.reduce((n,a)=>n+a.array.byteLength,geometry.index.array.byteLength);
  assert.ok(bytes<1_200_000,'stay below the original non-indexed buffer size');
  const shader={...T.ShaderLib.lambert,uniforms:{}};
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.nightMix,u.nightMix);
  const {position,lamplight}=geometry.attributes;
  assert.equal(position.count,lamplight.count);
  const matrix=new T.Matrix4(),p=new T.Vector3();
  house.getMatrixAt(0,matrix);
  let lower=0,upper=0;
  for(let i=0;i<position.count;i++){
    if(lamplight.getX(i)<.4)continue;
    p.fromBufferAttribute(position,i).applyMatrix4(matrix);
    assert.ok(p.x>11&&Math.abs(p.z-portHouseMetres)<1,'bright panes stay in the two central openings');
    if(p.y<6)lower++;
    else upper++;
  }
  assert.ok(lower>0&&upper>0);
});

test('the jetty and beach entrances are open and the paired harbour lights have a breakwater below them',()=>{
  const wall=root.getObjectByName('formentor-moll-muret');
  const blocks=root.getObjectByName('formentor-moll-box');
  const bulbs=root.getObjectByName('formentor-moll-glow');
  const m=new T.Matrix4(),p=new T.Vector3(),down=new T.Vector3(0,-1,0);
  const cast=(x,z)=>new T.Raycaster(new T.Vector3(x,6,z),down).intersectObject(wall,false)[0];
  for(const z of [42,43.5,45,55,56.5,58,99.2,100,101.55,111,113.65,116.3,137.5,178.32])assert.equal(cast(-10.98,z),undefined);
  for(const z of [40,50,75,77,78.65,80.8,98,102.2,110,117,142,182])assert.ok(cast(-10.98,z)?.point.y>.58);
  assert.equal(bulbs.count,2);
  for(let i=0;i<bulbs.count;i++){
    bulbs.getMatrixAt(i,m);p.setFromMatrixPosition(m);
    const base=new T.Raycaster(new T.Vector3(p.x,6,p.z),down).intersectObject(blocks,false)[0];
    assert.ok(base?.point.y>.61&&base.point.y<.84);
  }
});

test('the waterfront replay keeps the player in shot in both lanes, and respects helicopter lock and reduced motion',()=>{
  const film=Object.assign(Object.create(RallyFilm.prototype),{
    world:{},circuit:c,mode:'replay',time:5,eye:new T.Vector3(),target:new T.Vector3(),
    tape:{duration:90,sample:()=>({progress:portHouseMetres/c.length})}
  });
  const camera=new T.PerspectiveCamera(),normal={position:new T.Vector3(),look:new T.Vector3(),fov:47};
  const car={heading:0,x:0,y:0,z:portHouseMetres,progress:portHouseMetres/c.length};
  for(const aspect of [320/694,440/956,1,16/9,844/390]){
    for(const x of [-7,-5,0,5,7]){
      const p={...car,x};
      for(let z=44;z<99;z+=.5){
        p.z=z;p.progress=z/c.length;
        const {position,look,fov}=film.camera(normal,p,aspect);
        assert.ok(position.x< -8&&Math.abs(position.z-portHouseMetres)<5.2);
        if(Math.abs(z-portHouseMetres)<.3){
          assert.ok(position.x< -19&&Math.abs(position.z-portHouseMetres)<.25);
        }
        camera.aspect=aspect;camera.fov=fov;camera.position.copy(position);
        camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();
        const point=new T.Vector3(x,.72,z).project(camera);
        assert.ok(Math.max(Math.abs(point.x),Math.abs(point.y))<.63&&point.z<1);
        if(Math.abs(z-portHouseMetres)<.8){
          const boats=root.getObjectByName('pollenca-caiacs').geometry.attributes.position;
          const v=new T.Vector3();
          for(let i=0;i<boats.count;i++){
            v.fromBufferAttribute(boats,i).project(camera);
            assert.ok(Math.abs(v.x)<.96&&v.z<1,'bow outside phone viewport');
            assert.ok(.5-.5*v.y<(aspect>1.5?.79:.87),'bow behind replay controls');
          }
          const parapet=v.set(9.65,11.9,portHouseMetres).project(camera);
          assert.ok(.5-.5*parapet.y>.1,'parapet hidden under the replay title');
        }
        const ray=new T.Raycaster(position,new T.Vector3(x,.72,z).sub(position).normalize(),.01,position.distanceTo(new T.Vector3(x,.72,z)));
        assert.equal(ray.intersectObject(root.getObjectByName('formentor-port-palm'),false).length,0);
      }
    }
  }
  film.aerial=true;film.flight={update:()=>normal,reset(){}};
  assert.equal(film.camera(normal,car,.55),normal);
  film.aerial=false;film.reduced=true;
  assert.equal(film.camera(normal,car,.55),normal);
  film.reduced=false;
  assert.notEqual(film.camera(normal,{...car,rollover:{}},.55).position.z,78.65);
});

test('outlying hulls intersect the bay at every scale with a contact patch in the existing water pass',()=>{
  const fleet=root.getObjectByName('formentor-moll-llaüt');
  const contact=root.getObjectByName('pollenca-contacte').geometry.attributes;
  const centres=[],m=new T.Matrix4();
  for(let i=0;i<fleet.count;i++){
    fleet.getMatrixAt(i,m);
    const p=new T.Vector3().setFromMatrixPosition(m),size=new T.Vector3().setFromMatrixScale(m);
    if(size.y<.2)continue; // coloured gunwale
    assert.ok(p.y-size.y/2<SEA&&p.y+size.y/2>SEA);
    assert.ok(centres.every(other=>other.distanceTo(p)>6));
    centres.push(p);
  }
  const a=contact.position;
  let hits=0;
  for(let i=0;i<a.count;i+=4){
    if(contact.basis.getZ(i)<2)continue;
    const x=(a.getX(i)+a.getX(i+2))/2,z=(a.getZ(i)+a.getZ(i+2))/2;
    assert.ok(centres.some(p=>Math.hypot(p.x-x,p.z-z)<.001));
    hits++;
  }
  assert.equal(centres.length,48);
  assert.equal(hits,centres.length);
});

test('bathers and buoys share the harbour contact pass above the swash',()=>{
  const water=root.getObjectByName('pollenca-contacte');
  const swash=root.getObjectByName('pollenca-orilla');
  assert.ok(water.renderOrder>swash.renderOrder);
  assert.equal(water.material.uniforms.portClock,u.skogTime);
  const {basis,position,edge}=water.geometry.attributes;
  let contacts=0;
  for(let i=0;i<position.count;i+=4){
    if(basis.getZ(i)>=0)continue;
    const z=(position.getZ(i)+position.getZ(i+2))*.5;
    const x=(position.getX(i)+position.getX(i+2))*.5;
    assert.ok(z>=49&&z<198&&x< -30);
    assert.ok(edge.getZ(i)>.2&&edge.getZ(i)<.7);
    contacts++;
  }
  assert.equal(contacts,11+24);
});

test('the port batches leave the climbing sector and restore their visibility on replay',()=>{
  const names=['pollenca-serra','pollenca-moll-vell','pollenca-llauts','formentor-pollença-llotja'];
  for(const distance of [76,1481,76]){
    kit.cull(c.at(distance/c.length));
    for(const name of names)assert.equal(root.getObjectByName(name)?.visible,distance===76,name);
  }
});
