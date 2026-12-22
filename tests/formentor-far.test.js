import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,PerspectiveCamera,Raycaster,Vector2,Vector3} from 'three';
import {CameraRig} from '../src/camera.js';
import {Circuit} from '../src/circuit.js';
import {formentorCourse} from '../src/mallorca-formentor.js';
import {buildForestGround} from '../src/sweden-ground.js';
import {formentorArt} from '../src/formentor-art.js';
import {rallyFestival} from '../src/rally-festival.js';
import {SEA} from '../src/rally-water.js';

const c=new Circuit(formentorCourse()),root=new Group(),finish=c.at(1);
const u={skogWet:{value:0},skogTime:{value:0},isWind:{value:new Vector2()},
  skogFocus:{value:new Vector3()},bolt:{value:0},nightMix:{value:0}};
buildForestGround(c,root,u);
// Match time-attack-venue, including the generated trees on the last saddle.
let seed=Math.round(c.length*100);
const tick=formentorArt(c,root,u,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
root.updateMatrixWorld(true);
const beam=root.getObjectByName('formentor-haz-giratorio');
const opaque=root.children.filter(m=>m.isMesh&&!m.material.transparent);

function pass(mode,aspect,visit){
  const rig=new CameraRig({reducedMotionQuery:{matches:false}});
  rig.timeAttack=true;
  const camera=new PerspectiveCamera(50,aspect,.1,700);
  for(let d=420;d>=0;d--){
    const progress=1-d/c.length,p=c.at(progress);
    const state=rig.update(1/18,{...p,progress,vx:18*Math.sin(p.heading),vz:18*Math.cos(p.heading)},
      mode,d===420,aspect,c,root.userData.rallyAt);
    if(!visit.includes(d))continue;
    camera.fov=state.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(state.position);
    camera.lookAt(state.look);
    camera.rotateZ(state.bank||0);
    camera.updateMatrixWorld();
    tick(p,9,true);
    const q=beam.position.clone().project(camera);
    assert.ok(beam.visible&&q.z>0&&q.z<1&&Math.abs(q.x)<.935&&Math.abs(q.y)<.91,mode+' at '+d);
    const direction=beam.position.clone().sub(camera.position);
    const ray=new Raycaster(camera.position,direction.clone().normalize(),0,direction.length()-3.5);
    const hit=ray.intersectObjects(opaque.filter(m=>m.visible),false)[0];
    if(d===210)assert.ok(hit,'the intervening ridge should hide the lamp');
    else assert.equal(hit?.object.name,undefined,mode+' at '+d+' m, '+hit?.object.name);
  }
}

test('the first flash clears the saddle and returns after the S bend on both screens',()=>{
  for(const aspect of [9/16,16/9]){
    pass('chase-rally',aspect,[285,270,210,145,112,86,62,40]);
    pass('chase-high',aspect,[148,119,90,64,40,25]);
  }
});

test('the finish stands and LED are already present coming out of the bend',()=>{
  const scene=new Group(),festival=rallyFestival({scene,environment:root},c);
  const [start,end]=scene.getObjectByName('rally-festival').children;
  try{
    for(const d of [260,170,148,95,93,0,290,125]){
      const progress=1-d/c.length;
      festival.update({...c.at(progress),progress,vx:0,vz:18},1/24,-1,0,212);
      assert.equal(start.visible,false);
      assert.equal(end.visible,d<190);
      if(end.visible)assert.equal(end.getObjectByName('PRL LED').parent.userData.message,'META');
    }
    festival.update({...c.at(120/c.length),progress:120/c.length,vx:0,vz:18},1/24,-1);
    assert.equal(start.visible,false);
  }finally{festival.dispose();}
});

test('the optical centre, light and crown align above the terracotta roof',()=>{
  const centre=new Vector3(),matrix=new Matrix4();
  for(const id of ['lens','cap','shaft','gallery']){
    const mesh=root.getObjectByName('formentor-far-'+id);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      centre.setFromMatrixPosition(matrix);
      assert.ok(Math.hypot(centre.x-beam.position.x,centre.z-beam.position.z)<.001);
      if(id==='lens'&&i===0)assert.ok(centre.distanceTo(beam.position)<.001);
    }
  }
  const lamp=root.getObjectByName('formentor-destello');
  assert.ok(lamp.position.equals(beam.position));
  const eye=beam.position.clone().add(new Vector3(5,6,3));
  const ray=new Raycaster(eye,new Vector3(0,-1,0));
  const walls=root.getObjectByName('formentor-far-plaster');
  const top=ray.intersectObject(walls,false)[0];
  const tint=walls.instanceColor;
  assert.ok(top.point.y>finish.y+8&&tint.getX(top.instanceId)>2*tint.getY(top.instanceId));
});

test('the apron wraps around the run-out and the headland closes the cliff to sea level',()=>{
  const g=root.getObjectByName('formentor-esculls-lloses').geometry;
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)-finish.x),z=p.getZ(i)-finish.z;
    assert.ok(z>14&&(z>=48||x>6));
  }
  const nose=root.getObjectByName('formentor-caliza-punta-far');
  nose.geometry.computeBoundingBox();
  const {min,max}=nose.geometry.boundingBox;
  assert.ok(min.y<SEA&&max.y>=finish.y&&max.z>finish.z+70);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(let x=-12;x<=31;x+=2){
    ray.ray.origin.set(finish.x+x,finish.y+10,finish.z+58);
    const hit=ray.intersectObject(nose,false)[0];
    assert.ok(hit&&hit.point.y>finish.y-6,'bare edge at '+x);
  }
});

test('near balusters and distant tower have separate ranges and restore on replay',()=>{
  const rail=root.getObjectByName('formentor-far-spindle');
  const shaft=root.getObjectByName('formentor-far-shaft');
  const pieces=root.children.filter(o=>/^formentor-(far-|esculls-|caliza-punta-far)/.test(o.name));
  const budget=pieces.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.count??1),0);
  assert.ok(budget<35000&&pieces.length<=24,'cape budget '+budget+' in '+pieces.length);
  for(const [d,rails,tower] of [[62,true,true],[276,false,true],[1150,false,false],[40,true,true]]){
    tick(c.at(1-d/c.length),1.6,true);
    assert.equal(rail.visible,rails);
    assert.equal(shaft.visible,tower);
  }
});
