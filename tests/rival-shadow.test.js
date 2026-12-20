import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Circuit} from '../src/circuit.js';
import {developerRace} from '../src/developer.js';
import {VEHICLES} from '../src/game-catalog.js';
import {RaceSession} from '../src/race.js';
import {prepareRivalDetail} from '../src/rival-detail.js';
import {RivalFleet} from '../src/rival-fleet.js';
import {VehicleContacts} from '../src/tyre-contact.js';

const light=new T.Vector3(-85,72,44);
function single(){
  const vehicle=VEHICLES.find(v=>v.id==='apex');
  const livePose={x:1250,y:0,z:-550,heading:.2,groundY:0,speed:8,steer:0};
  return {interaction:'contact',vehicle,rivals:[{drive:{vehicle},livePose,color:'#fee000'}]};
}
function setup(t,session=single()){
  const scene=new T.Scene(),texture=new T.Texture(),initial={};
  const pads=new VehicleContacts(scene),fleet=new RivalFleet(scene,session,texture);
  pads.bindFleet(fleet);
  const shadows=pads.rivals;
  const renderer={
    target:initial,shadowMap:{needsUpdate:true},passes:0,
    getRenderTarget(){return this.target;},
    setRenderTarget(target){this.target=target;},
    render(scene){
      assert.equal(this.target,shadows.target);
      assert.equal(this.shadowMap.needsUpdate,false);
      assert.equal(scene,shadows.scene);
      this.passes++;
    }
  };
  function frame({camera=null,at=null,sun=light,enabled=true}={}){
    pads.begin(at,session.rivals.length+1,enabled,false,sun,.9);
    fleet.update(1/60,1,true,camera,850,pads);
    pads.end();
    pads.rivals?.render(renderer);
    assert.equal(renderer.target,initial);
    assert.equal(renderer.shadowMap.needsUpdate,true);
  }
  t.after(()=>{
    pads.dispose();fleet.dispose();texture.dispose();
    assert.equal(scene.children.length,0);
  });
  return {fleet,pads,shadows,renderer,frame,pose:session.rivals[0].livePose};
}

test('a centimetre of travel moves the receiver without changing coverage across a camera LOD switch',async t=>{
  await prepareRivalDetail();
  const {fleet,pose,frame,shadows,renderer}=setup(t);
  const camera=new T.PerspectiveCamera(58,.56,.1,180);
  camera.position.set(pose.x,2,pose.z+75);
  camera.updateMatrixWorld();
  frame({camera});
  assert.ok(fleet.parts.every(p=>!p.castShadow&&p.receiveShadow));
  const batch=shadows.batches.get(fleet.source);
  const mask=batch.instanceMatrix.array.slice();
  const {position,rivalUv}=shadows.ground.geometry.attributes;
  const x=position.getX(0),uv=rivalUv.array.slice();
  pose.x+=.01;
  camera.position.z=pose.z+9;
  camera.updateMatrixWorld();
  frame({camera});
  assert.equal(fleet.distant,0);
  assert.equal(renderer.passes,1);
  assert.deepEqual(batch.instanceMatrix.array,mask);
  assert.deepEqual(rivalUv.array,uv);
  assert.ok(Math.abs(position.getX(0)-x-.01)<.0002);
  pose.heading+=.1;
  frame({camera});
  assert.equal(renderer.passes,2);
  assert.notDeepEqual(batch.instanceMatrix.array,mask);
  frame({sun:new T.Vector3(0,1,0)});
  assert.equal(renderer.passes,3);
  assert.ok(rivalUv.array.every(Number.isFinite));
});

test('Norway grid uses one R8 pass with isolated tiles across models, including after culling',t=>{
  const {settings}=developerRace('norway-cascade','coda');
  const race=new RaceSession(new Circuit(settings.track),settings.vehicle,settings.raceRules);
  const {fleet,shadows,renderer,frame}=setup(t,race);
  frame();
  assert.equal(renderer.passes,1);
  assert.equal(shadows.count,15);
  assert.equal(shadows.target.width,512);
  assert.equal(shadows.target.texture.format,T.RedFormat);
  assert.equal(shadows.target.depthBuffer,false);
  assert.equal(shadows.batches.size,fleet.fleets.length);
  const slots=new Set(),m=new T.Matrix4(),p=new T.Vector3();
  for(const batch of shadows.batches.values()){
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,m);
      const sphere=batch.geometry.boundingSphere;
      p.copy(sphere.center).applyMatrix4(m);
      const x=(p.x+1)*2,y=(p.y+1)*2;
      assert.ok(Math.abs(x%1-.5)<1e-6&&Math.abs(y%1-.5)<1e-6);
      assert.ok(sphere.radius*m.getMaxScaleOnAxis()<.23);
      slots.add(Math.floor(x)+4*Math.floor(y));
    }
  }
  assert.equal(slots.size,15);
  const full=shadows.ground.geometry.drawRange.count;
  race.rivals[0].livePose={offStage:true};
  frame();
  assert.equal(renderer.passes,2);
  assert.equal(shadows.count,14);
  assert.equal(shadows.ground.geometry.drawRange.count,full*14/15);
});

test('water, deck edges, disabled shadows, ghosts and fleet replacement never leave stale masks',t=>{
  const {frame,pads,shadows,renderer,fleet,pose}=setup(t);
  const at={contactHeight:x=>x<pose.x-1?-3:0};
  frame({at});
  const {position,rivalUv}=shadows.ground.geometry.attributes;
  const strength=Array.from({length:position.count},(_,i)=>rivalUv.getW(i));
  assert.ok(strength.includes(0)&&strength.some(x=>x>0));
  assert.ok(position.array.every(Number.isFinite));
  frame({enabled:false});
  assert.equal(shadows.ground.visible,false);
  frame({at:{contactHeight:()=>-3}});
  pose.inWater=true;
  frame();
  assert.equal(renderer.passes,1);
  assert.equal(shadows.ground.visible,false);
  let disposed=0;
  shadows.target.addEventListener('dispose',()=>disposed++);
  fleet.session.interaction='ghost';
  pads.bindFleet(fleet);
  assert.equal(pads.rivals,null);
  assert.equal(shadows.ground.parent,null);
  assert.equal(disposed,1);
});

test('a failed mask pass restores the previous target and the scenery update flag',t=>{
  const {renderer,frame,shadows}=setup(t);
  const old=renderer.target,render=renderer.render;
  renderer.render=()=>{throw Error('interrupted');};
  assert.throws(()=>frame(),/interrupted/);
  assert.equal(renderer.target,old);
  assert.equal(renderer.shadowMap.needsUpdate,true);
  assert.equal(shadows.ground.visible,false);
  renderer.render=render;
  frame();
  assert.equal(renderer.passes,1);
});
