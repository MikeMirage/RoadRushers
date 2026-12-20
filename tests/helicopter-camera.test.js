import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {CameraRig} from '../src/camera.js';
import {RallyFilm} from '../src/rally-film.js';
import {HelicopterCamera} from '../src/helicopter-camera.js';

const pose=t=>({x:34*(1-Math.cos(.65*t)),z:34*Math.sin(.65*t),y:2*Math.cos(t),heading:.65*t,
  vx:22.1*Math.sin(.65*t),vz:22.1*Math.cos(.65*t),speed:22.1});
const snapshot=c=>[...c.position.toArray(),...c.look.toArray(),c.bank,c.fov];

test('flight tracks velocity through a hairpin without mirroring chassis spin or losing the subject',()=>{
  for(const aspect of [440/956,16/9]){
    const cam=new PerspectiveCamera(50,aspect,.1,200),flight=new HelicopterCamera(),sliding=new HelicopterCamera();
    let min=Infinity,max=0,prev;
    for(let i=0;i<720;i++){
      const p=pose(i/60),view=flight.update(1/60,p,aspect);
      const spin=sliding.update(1/60,{...p,heading:p.heading+Math.PI},aspect);
      assert.deepEqual(snapshot(view),snapshot(spin));
      if(prev)assert.ok(prev.distanceTo(view.position)<1.3);
      prev=view.position.clone();
      assert.ok(Math.abs(view.bank)<.1);
      assert.ok(view.position.y>p.y+22);
      cam.position.copy(view.position);cam.fov=view.fov;cam.lookAt(view.look);cam.rotateZ(view.bank);
      cam.updateProjectionMatrix();cam.updateMatrixWorld();
      const projected=new Vector3(p.x,p.y,p.z).project(cam);
      assert.ok(Math.abs(projected.x)<.65&&Math.abs(projected.y)<.65&&projected.z<1);
      min=Math.min(min,view.fov);max=Math.max(max,view.fov);
    }
    assert.ok(max-min>6);
    const old=snapshot(flight);flight.update(0,pose(12),aspect);assert.deepEqual(snapshot(flight),old);
    flight.update(1/60,{...pose(12),x:950},aspect,()=>({height:67}));
    assert.ok(flight.position.y>=73&&flight.look.x>940);
  }
});

test('replay camera can be pinned, frozen and released independently of the race and the results loop',()=>{
  const p=pose(1),normal={position:new Vector3(0,32,9),look:new Vector3(),fov:42};
  const film=Object.assign(Object.create(RallyFilm.prototype),{
    world:{},mode:'replay',time:2,delta:1/60,eye:new Vector3(),target:new Vector3(),cameraButton:{setAttribute(){}}
  });
  assert.equal(film.camera(normal,p,.5).bank,undefined);
  film.toggleFlight();
  const c=film.camera(normal,p,.5);assert.ok(c instanceof HelicopterCamera);
  const prev=snapshot(c);film.paused=true;
  assert.deepEqual(snapshot(film.camera(normal,p,.5)),prev);
  film.toggleFlight();assert.equal(film.camera(normal,p,.5).bank,undefined);
  film.time=9;assert.equal(film.camera(normal,p,.5),c);
  film.mode='backdrop';assert.equal(film.camera(normal,p,.5).bank,undefined);
  film.reduced=true;assert.equal(film.camera(normal,p,.5),normal);
});

test('driving camera does not carry bank into other modes or add it in reduced motion',()=>{
  const rig=new CameraRig({reducedMotionQuery:{matches:true}});
  for(let i=0;i<200;i++)assert.equal(rig.update(1/60,pose(i/60),'helicopter').bank,0);
  assert.equal(rig.update(1/60,pose(4),'topdown').bank,undefined);
});
