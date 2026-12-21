import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Raycaster,Vector2,Vector3} from 'three';
import {Circuit} from '../src/circuit.js';
import {CameraRig} from '../src/camera.js';
import {formentorCourse} from '../src/mallorca-formentor.js';
import {mallorcaSites} from '../src/mallorca-stage.js';
import {exposeRallyProps} from '../src/rally-anchors.js';
import {buildForestGround} from '../src/sweden-ground.js';
import {formentorArt} from '../src/formentor-art.js';

const c=new Circuit(formentorCourse()),root=new Group();
const mid=mallorcaSites(c).colomer+63,origin=c.at(mid/c.length);
const point=(x,y,z)=>new Vector3(origin.x+x,origin.y+y,origin.z+z);
const u={skogWet:{value:0},skogTime:{value:0},isWind:{value:new Vector2()},
  skogFocus:{value:new Vector3()},bolt:{value:0},nightMix:{value:0}};
buildForestGround(c,root,u);
let seed=231;
const tick=formentorArt(c,root,u,()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
exposeRallyProps(root);
root.updateMatrixWorld(true);
const rock=name=>root.getObjectByName('formentor-caliza-'+name);
const deck=root.getObjectByName('formentor-colomer-passeig');
const walls=root.getObjectByName('formentor-colomer-marges');
const cliffs=root.children.filter(m=>m.name.startsWith('formentor-caliza-'));

test('Es Colomer is detached from the peninsula and the near spur leaves the bay open',()=>{
  const eye=point(40.9,5.08,28.28),ray=new Raycaster();
  function first(degrees,pitch){
    const a=degrees*Math.PI/180;
    ray.set(eye,new Vector3(Math.cos(a),pitch,Math.sin(a)).normalize());
    return ray.intersectObjects(cliffs,false)[0];
  }
  assert.equal(first(23,-.061),undefined);
  assert.equal(first(28,-.061)?.object,rock('colomer'));
  assert.equal(first(30.5,-.061),undefined);
  assert.equal(first(35,-.061)?.object,rock('cap'));
  const close=first(35,-.36);
  assert.equal(close?.object,rock('espero'));
  assert.ok(close.distance<first(35,-.061).distance*.3);
  assert.equal(first(35,-.16),undefined);
  for(const name of ['colomer','cap','llevant','cala']){
    assert.equal(rock(name).frustumCulled,false);
    assert.equal(rock(name).material,rock('nau').material);
  }
});

// Run the actual driving rigs at 16 m/s, including turn lag and optical
// zoom. The distant coast shares the shader's angular projection.
function camera(mode,aspect,offset){
  const rig=new CameraRig({reducedMotionQuery:{matches:false}});
  rig.timeAttack=true;
  const start=mode==='helicopter'?-344:-132;
  let state;
  for(let i=0;i<=Math.round(1.5*(offset-start));i++){
    const progress=(mid+start+i*16/24)/c.length;
    const p=c.at(progress);
    state=rig.update(1/24,{...p,progress,vx:16*Math.sin(p.heading),vz:16*Math.cos(p.heading)},
      mode,i===0,aspect,c,root.userData.rallyAt);
  }
  const lens=new PerspectiveCamera(state.fov,aspect,.1,700);
  lens.position.copy(state.position);
  lens.lookAt(state.look);
  lens.rotateZ(state.bank||0);
  lens.updateMatrixWorld();
  return lens;
}
function peak(mesh){
  const p=mesh.geometry.attributes.position,top=new Vector3(0,-Infinity,0);
  for(let i=0;i<p.count;i++)if(p.getY(i)>top.y)top.fromBufferAttribute(p,i);
  return top;
}
test('the approach reveals both peaks in third person on a phone and in landscape',()=>{
  for(const aspect of [9/16,16/9]){
    const lens=camera('chase-rally',aspect,-100);
    const stack=peak(rock('colomer')).project(lens),cape=peak(rock('cap')).project(lens);
    assert.ok(stack.x>-.98&&stack.x<cape.x-.05&&cape.x<0);
    assert.ok(stack.y>0&&stack.y<cape.y&&cape.y<.85);
  }
});

test('the entrance, high landing and terminal terrace are framed by the race cameras',()=>{
  for(const lens of [camera('helicopter',9/16,-9),camera('chase-high',16/9,-14)]){
    for(const p of [point(10,5.8,-2),point(28,6.1,10),point(37,3.3,29)]){
      const ndc=p.project(lens);
      assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y))<.96);
    }
  }
});

test('the open-air path climbs then descends, with limestone under each landing',()=>{
  const down=new Vector3(0,-1,0),ray=new Raycaster();
  for(const [x,z,height] of [
    [8,.1,.24],[17.31,-4.32,2.11],[18.08,1.19,2.11],[20.16,6.92,3.27],[22.33,6.07,3.27],
    [29.8,9,6.03],[26,13.14,6.03],[30.12,18.48,4.96],[33.3,15.95,4.96],
    [33.09,23.3,3.94],[38.8,22.07,3.94],[34.7,29.3,3.22],[39.7,30.23,3.22]
  ]){
    const origin=point(x,height,z);
    ray.set(origin.clone().add(new Vector3(0,7,0)),down);
    const floor=ray.intersectObject(deck,false)[0];
    assert.ok(floor&&Math.abs(floor.point.y-origin.y)<.022,'tread at '+x+', '+z);
    const bedding=ray.intersectObject(rock('nau'),false)[0];
    if(x>12)assert.ok(bedding&&bedding.point.y<floor.point.y,'rock at '+x+', '+z);
  }
  assert.equal(walls.geometry.attributes.uv.count,walls.geometry.attributes.position.count);
  assert.ok(walls.material.map.generateMipmaps);
});

test('the lookout batches leave the camera range and come back on rewind without new obstacles',()=>{
  const pieces=root.children.filter(m=>m.name.startsWith('formentor-colomer-'));
  assert.ok(pieces.length<=9&&pieces.includes(deck)&&pieces.includes(walls));
  let triangles=0;
  for(const mesh of pieces){
    const g=mesh.geometry;
    triangles+=(g.index?.count??g.attributes.position.count)/3*(mesh.count??1);
    for(const v of Object.values(g.attributes))assert.ok(v.array.every(Number.isFinite));
    if(mesh.isInstancedMesh)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  }
  assert.ok(triangles<21000);
  for(const [p,visible] of [[origin,true],[c.at(0),false],[origin,true]]){
    tick(p,6,false);
    assert.ok([...pieces,rock('nau')].every(m=>m.visible===visible));
  }
  const anchors=root.userData.rallyProps;
  assert.ok(!anchors.some(a=>a.pieces.some(p=>p.mesh===deck||p.mesh===walls||p.mesh===rock('nau'))));
});
