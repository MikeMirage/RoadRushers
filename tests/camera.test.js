import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import { CameraRig, applyCameraProfile } from '../src/camera.js';

const drive = { x: 0, z: 0, vx: 0, vz: 16, speed: 16, heading: 0 };
const overheadModes=['topdown','topdown-1.2','topdown-1.4'];
const project=(rig,point,aspect)=>{
  const camera=new PerspectiveCamera(rig.fov,aspect,.05,1000);
  camera.position.copy(rig.position);camera.lookAt(rig.look);camera.updateMatrixWorld();
  return point.clone().project(camera);
};
const carOnScreen=(rig,pose,aspect)=>project(rig,new Vector3(pose.x,(pose.y||0)+.5,pose.z),aspect);

test('low rally chase leaves road in view, follows a slide and stays behind in reverse',()=>{
  for(const aspect of [440/956,16/9]){
    const rig=new CameraRig({reducedMotionQuery:{matches:false}});
    const mode='chase-rally',frame=d=>rig.update(1/60,d,mode,false,aspect);
    frame(drive);const fov=rig.fov;
    const slide={...drive,vz:35,heading:.8};
    for(let i=0;i<75;i++)frame(slide);
    assert.ok(rig.fov>fov&&rig.position.y<4.5);
    assert.ok(rig.travelHeading>.1&&rig.travelHeading<.38);
    const ndc=carOnScreen(rig,slide,aspect);
    assert.ok(Math.abs(ndc.x)<.01&&ndc.y<-.2&&ndc.y>-.43);
    for(let i=0;i<75;i++)frame({...drive,reversing:true,vz:-6});
    assert.ok(rig.position.z< -5&&Math.abs(rig.travelHeading)<.01);
  }
});

test('the system reduced-motion preference suppresses contact impulses from the first frame without subscriptions',()=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'matchMedia');
  let queries=0;
  const preference={matches:true,addEventListener(){assert.fail('a camera must not retain a media listener');},addListener(){assert.fail('a camera must not retain a legacy media listener');}};
  Object.defineProperty(globalThis,'matchMedia',{configurable:true,value:query=>{assert.equal(query,'(prefers-reduced-motion: reduce)');queries++;return preference;}});
  try{
    const rig=new CameraRig();
    for(let event=1;event<=4;event++){
      rig.updateContact(1/60,{edgeHitId:event,edgeImpact:1,edgeNormalX:1,edgeNormalZ:.5},false);
      assert.equal(rig.contactOffset.length(),0);assert.equal(rig.contactVelocity.length(),0);
    }
    assert.equal(queries,1,'the same live query is reused');
    preference.matches=false;
    rig.updateContact(1/60,{edgeHitId:5,edgeImpact:1,edgeNormalX:1},false);
    assert.ok(rig.contactOffset.length()>0,'a new collision follows the updated system preference');
  }finally{
    if(previous)Object.defineProperty(globalThis,'matchMedia',previous);else delete globalThis.matchMedia;
  }
});

test('enabling reduced motion clears an active impulse and never replays contacts suppressed while enabled',()=>{
  const preference={matches:false},rig=new CameraRig({reducedMotionQuery:preference});
  const hit=id=>({edgeHitId:id,edgeImpact:1,edgeNormalX:1,edgeNormalZ:-.5});
  rig.updateContact(1/60,hit(0),true);rig.updateContact(1/60,hit(1),false);
  assert.ok(rig.contactOffset.length()>0);assert.ok(rig.contactVelocity.length()>0);
  preference.matches=true;rig.updateContact(1/60,hit(1),false);
  assert.equal(rig.contactOffset.length(),0);assert.equal(rig.contactVelocity.length(),0);
  rig.updateContact(1/60,hit(2),false);assert.equal(rig.contactOffset.length(),0);
  preference.matches=false;rig.updateContact(1/60,hit(2),false);
  assert.equal(rig.contactOffset.length(),0);assert.equal(rig.contactVelocity.length(),0);
  rig.updateContact(1/60,hit(3),false);assert.ok(rig.contactOffset.length()>0);
});

test('reduced motion preserves the essential tracking, framing and pose across every camera mode',()=>{
  for(const mode of [...overheadModes,'chase','chase-high'])for(const aspect of [390/844,844/390]){
    const plain=new CameraRig({reducedMotionQuery:null}),reduced=new CameraRig({reducedMotionQuery:{matches:true}});
    for(let tick=0;tick<30;tick++){
      const pose={...drive,x:tick*.2,y:Math.sin(tick*.1)*3,z:tick*.3,vx:12,vz:16,heading:tick*.01,
        edgeHitId:tick<3?0:1,edgeImpact:1,edgeNormalX:1,edgeNormalZ:0};
      const original={...pose};
      plain.update(1/60,pose,mode,tick===0,aspect);reduced.update(1/60,pose,mode,tick===0,aspect);
      assert.ok(plain.position.distanceTo(reduced.position)<1e-9);assert.ok(plain.look.distanceTo(reduced.look)<1e-9);
      assert.equal(plain.fov,reduced.fov);assert.equal(reduced.contactOffset.length(),0);assert.deepEqual(pose,original);
    }
  }
});

test('the default view is high above the car with a wide framing', () => {
  const rig = new CameraRig().update(1 / 60, drive);
  const offset = rig.position.clone().sub(rig.look);
  assert.ok(offset.y > Math.hypot(offset.x, offset.z), 'camera is not more top-down than a 45 degree view');
  assert.ok(offset.length() > 50, 'camera is still too close to the car');
});

test('a drift or spin of the car does not rotate the overhead view', () => {
  const a = new CameraRig().update(1 / 60, drive);
  const b = new CameraRig().update(1 / 60, { ...drive, heading: Math.PI * 0.8 });
  assert.ok(a.position.distanceTo(b.position) < 1e-9);
  assert.ok(a.look.distanceTo(b.look) < 1e-9);
  const before = a.position.clone().sub(a.look);
  for (let i = 0; i < 120; i++) a.update(1 / 60, { ...drive, heading: i / 120 * Math.PI * 2 });
  assert.ok(before.distanceTo(a.position.clone().sub(a.look)) < 1e-9);
});

test('the trailing camera follows movement rather than the nose during a slide', () => {
  const a = new CameraRig().update(1 / 60, drive, 'chase');
  const b = new CameraRig().update(1 / 60, { ...drive, heading: 1.1 }, 'chase');
  assert.ok(a.position.distanceTo(b.position) < 1e-9);
  assert.ok(a.position.y > 15, 'third person must also leave more room for drift');
});

test('raised third person stays behind the direction of travel with a steeper view and visible road ahead',()=>{
  for(const aspect of [9/16,16/9]){
    const high=new CameraRig().update(1/60,drive,'chase-high',true,aspect),normal=new CameraRig().update(1/60,drive,'chase',true,aspect);
    const offset=high.position.clone().sub(high.look),regular=normal.position.clone().sub(normal.look);
    assert.ok(offset.y/Math.hypot(offset.x,offset.z)>1.4);
    assert.ok(offset.y>regular.y*1.8);
    assert.ok(offset.z<0&&high.look.z>drive.z);
    const slide=new CameraRig().update(1/60,{...drive,heading:2.4},'chase-high',true,aspect);
    assert.ok(slide.position.distanceTo(high.position)<1e-9);
    const reverse=new CameraRig().update(1/60,{...drive,vz:-16},'chase-high',true,aspect);
    assert.ok(reverse.position.z>reverse.look.z&&reverse.look.z<drive.z);
  }
});

test('raised third person keeps centered framing through turns, jumps, respawns and camera transitions',()=>{
  for(const aspect of [320/844,9/16,16/9,844/390])for(const dt of [1/120,1/30,.25]){
    const rig=new CameraRig().update(dt,drive,'chase'),pose={...drive};
    for(let i=0;i<160;i++){
      const angle=i*.11;
      pose.vx=Math.sin(angle)*55;pose.vz=Math.cos(angle)*55;
      pose.x+=pose.vx*dt;pose.z+=pose.vz*dt;pose.y=8+Math.sin(i*.13)*8;
      if(i===80){pose.x+=300;pose.z-=200;}
      const mode=i%60<40?'chase-high':'topdown-1.4';
      rig.update(dt,pose,mode,false,aspect);
      const point=carOnScreen(rig,pose,aspect);
      assert.ok(Math.abs(point.x)<=.160001&&Math.abs(point.y)<=.160001,`${mode} at ${aspect}: ${point.toArray()}`);
      assert.ok(point.z>-1&&point.z<1);
    }
  }
});

test('overhead tracking does not accumulate translation or elevation lag', () => {
  const rig = new CameraRig().update(1 / 60, { ...drive, vx: 0, vz: 0 });
  const pose={...drive,x:120,y:18,z:-80,vx:0,vz:0};
  rig.update(1/60,pose);
  const point=carOnScreen(rig,pose,16/9);
  assert.ok(Math.abs(point.x)<1e-9&&Math.abs(point.y)<1e-9,'the car must stay centered after moving or respawning');
});

test('portrait framing leaves additional space around the car', () => {
  const landscape = new CameraRig().update(1 / 60, drive, 'topdown', false, 16 / 9);
  const portrait = new CameraRig().update(1 / 60, drive, 'topdown', false, 9 / 16);
  assert.ok(portrait.position.distanceTo(portrait.look) > landscape.position.distanceTo(landscape.look) * 1.2);
});

test('overhead zooms magnify the existing view exactly without changing its angle or target',()=>{
  for(const aspect of [16/9,9/16]){
    const base=new CameraRig().update(1/120,drive,'topdown',true,aspect),offset=base.position.clone().sub(base.look);
    for(const [mode,zoom]of [['topdown-1.2',1.2],['topdown-1.4',1.4]]){
      const view=new CameraRig().update(1/120,drive,mode,true,aspect),closer=view.position.clone().sub(view.look);
      assert.ok(Math.abs(offset.length()/closer.length()-zoom)<1e-9);
      assert.ok(offset.clone().normalize().distanceTo(closer.clone().normalize())<1e-9);
      assert.ok(base.look.distanceTo(view.look)<1e-9);assert.equal(view.fov,base.fov);
    }
  }
});

test('switching zoom uses the existing smooth follow rather than snapping to the new view',()=>{
  const rig=new CameraRig().update(1/120,drive),before=rig.position.clone(),target=new CameraRig().update(1/120,drive,'topdown-1.4');
  rig.update(1/120,drive,'topdown-1.4');
  assert.ok(rig.position.distanceTo(before)>0);assert.ok(rig.position.distanceTo(before)<1);
  assert.ok(rig.position.distanceTo(target.position)>1);
  for(let i=0;i<240;i++)rig.update(1/120,drive,'topdown-1.4');
  assert.ok(rig.position.distanceTo(target.position)<.02);
  rig.update(1/120,drive,'chase');assert.ok(rig.position.toArray().every(Number.isFinite));
});

test('all overhead zooms keep the car in the central 16 percent of the screen through fast turns, jumps and frame drops',()=>{
  for(const mode of overheadModes)for(const aspect of [320/844,9/16,16/9,844/390,3.5])for(const dt of [1/120,1/30,.25]){
    const rig=new CameraRig(),pose={...drive,y:0};
    for(let i=0;i<160;i++){
      const heading=Math.sin(i*.09)*Math.PI,speed=15+i%90;
      pose.vx=Math.sin(heading)*speed;pose.vz=Math.cos(heading)*speed;
      pose.x+=pose.vx*dt;pose.z+=pose.vz*dt;pose.y=8+Math.sin(i*.13)*8;pose.heading=i*.47;
      if(i===80){pose.x+=300;pose.z-=200;}
      rig.update(dt,pose,mode,false,aspect);
      const point=carOnScreen(rig,pose,aspect);
      assert.ok(Math.abs(point.x)<=.160001&&Math.abs(point.y)<=.160001,`${mode}, aspect ${aspect}, dt ${dt}: car left center (${point.x},${point.y})`);
      assert.ok(point.z>-1&&point.z<1);
    }
  }
});

test('overhead anticipation points along actual motion and eases back to center when stopped',()=>{
  for(const mode of overheadModes){
    const pose={...drive,vx:20,vz:-12},rig=new CameraRig().update(1/60,pose,mode);
    const anticipation=rig.look.clone().sub(new Vector3(pose.x,.5,pose.z));
    assert.ok(anticipation.dot(new Vector3(pose.vx,0,pose.vz))>0);
    assert.ok(anticipation.length()>1);
    const before=rig.look.clone();rig.update(1/120,{...pose,vx:0,vz:0},mode);
    assert.ok(rig.look.distanceTo(before)<.5,'stopping must not snap the anticipation');
    for(let i=0;i<240;i++)rig.update(1/120,{...pose,vx:0,vz:0},mode);
    assert.ok(rig.look.distanceTo(new Vector3(pose.x,.5,pose.z))<.03);
  }
});

test('overhead prediction follows the upcoming bend and the direction actually being travelled',()=>{
  const radius=18,circuit={length:2*Math.PI*radius,at(progress){const a=progress*2*Math.PI;return {x:radius*(1-Math.cos(a)),y:0,z:radius*Math.sin(a),heading:a};}};
  for(const direction of [-1,1]){
    const pose={...drive,progress:0,vz:20*direction,heading:Math.PI};
    const rig=new CameraRig().update(1/60,pose,'topdown',true,9/16,circuit);
    assert.ok(rig.look.x>.1,'the camera should anticipate the bend rather than aim down the straight tangent');
    assert.ok(rig.look.z*direction>1,'anticipation must follow forward or reverse movement, not the nose');
    const point=carOnScreen(rig,pose,9/16);
    assert.ok(Math.abs(point.x)<=.160001&&Math.abs(point.y)<=.160001);
  }
});

test('screen rotation and changes from chase to any overhead zoom preserve centered framing',()=>{
  const rig=new CameraRig().update(1/60,drive,'chase'),pose={...drive};
  for(let i=0;i<360;i++){
    const aspect=i%120<60?320/844:844/390,mode=overheadModes[Math.floor(i/30)%3];
    pose.x+=.5;pose.z-=.3;pose.vx=Math.sin(i*.04)*35;pose.vz=Math.cos(i*.04)*35;
    rig.update(1/60,pose,mode,false,aspect);
    const point=carOnScreen(rig,pose,aspect);
    assert.ok(Math.abs(point.x)<=.160001&&Math.abs(point.y)<=.160001,`${mode} at ${aspect}: ${point.toArray()}`);
  }
});

test('centered chase projects the car onto the optical axis through turns and elevation changes',()=>{
  const circuit={length:300,config:{},at:t=>({x:t*20,y:0,z:t*50,heading:t})};
  for(const aspect of [440/956,320/694,16/9])for(const matches of [false,true]){
    const rig=new CameraRig({reducedMotionQuery:{matches}});
    const elevated=new CameraRig({reducedMotionQuery:{matches}});
    rig.timeAttack=elevated.timeAttack=true;
    for(let i=0;i<120;i++){
      const a=i/30;
      const pose={...drive,x:10*Math.cos(a),z:10*Math.sin(a),y:2*Math.sin(a),heading:a,progress:i/120};
      const high=elevated.update(1/60,pose,'chase-high',i===0,aspect,circuit);
      const frame=rig.update(1/60,pose,'chase-center',i===0,aspect,circuit);
      assert.ok(high.position.distanceTo(frame.position)<1e-8,'same camera position');
      assert.equal(high.fov,frame.fov);
      const point=carOnScreen(frame,pose,aspect);
      assert.ok(Math.hypot(point.x,point.y)<1e-6&&point.z<1&&point.z>0);
    }
  }
});

test('camera profile adjusts the boom relative to the road and tilts without moving the eye',()=>{
  const camera=new PerspectiveCamera(52,440/956,.05,1000);
  const target=new Vector3(3,40.5,0),pose={x:3,y:40,z:0};
  camera.position.set(3,50,20);
  camera.lookAt(target);
  applyCameraProfile(camera,pose,52,{height:120,distance:85,tilt:0,fov:60,zoom:110});
  assert.deepEqual(camera.position.toArray(),[3,52,17]);
  assert.equal(camera.zoom,1.1);
  assert.equal(camera.fov,60);
  camera.updateMatrixWorld();
  const p=target.clone().project(camera);
  assert.ok(Math.hypot(p.x,p.y)<1e-8);
  applyCameraProfile(camera,pose,52,{height:100,distance:100,tilt:5,fov:null,zoom:100});
  camera.updateMatrixWorld();
  assert.ok(target.clone().project(camera).y>0);
  assert.deepEqual(camera.position.toArray(),[3,52,17]);
  assert.equal(camera.zoom,1);
  assert.equal(camera.fov,52);
});
