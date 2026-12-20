import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene, Vector3, Group, PerspectiveCamera, DirectionalLight, HemisphereLight, ShadowMaterial} from 'three';
import {buildCar, catalog} from '../studio/p2/cars.js';
import {buildValley} from '../studio/p2/foothills.js';
import {bayFocus, headlightAir} from '../studio/p2/bay-optics.js';
import {garageLighting} from '../studio/p2/hangar.js';

test('exterior contains a near apron, mid-ground trees and distant ridges in both lighting states',()=>{
  const stage=new Group(),valley=buildValley(stage);
  const land=stage.getObjectByName('Puerto · Bosque y mirador');
  const {position,day,night}=land.geometry.attributes;
  assert.equal(position.count,day.count);
  assert.equal(position.count,night.count);
  const depths=new Set();
  for(let i=0;i<position.count;i++){
    const d=-position.getZ(i);
    if(Math.abs(position.getX(i))<15){
      if(d>10&&d<17)depths.add('yard');
      if(d>20&&d<34)depths.add('village');
      if(d>42)depths.add('ridge');
    }
  }
  assert.equal(depths.size,3);
  assert.ok([position,day,night].every(a=>a.array.every(Number.isFinite)));
  assert.ok(land.geometry.attributes.position.count/3<50000);
  for(const n of [true,false]){
    valley.night(n);
    assert.ok(stage.children.every(o=>o.material.uniforms.dusk.value===Number(n)));
  }
  valley.dispose();stage.children.forEach(o=>o.geometry.dispose());
});

test('the focus pass keeps the camera and depth buffer, caches static frames and restores the render target',()=>{
  const scene=new Scene(),stage=new Group(),camera=new PerspectiveCamera(38,.5,.35,96);
  const old={},size=[780,1688];
  let current=old,passes=0,fail=false;
  const renderer={
    shadowMap:{autoUpdate:true},
    getDrawingBufferSize:v=>v.set(...size), getRenderTarget:()=>current,setRenderTarget:t=>{current=t;},
    render(room,eye){
      assert.equal(eye,camera);
      assert.equal(room,stage.parent);
      assert.ok(current.depthTexture&&current.texture.generateMipmaps);
      assert.ok(current.width*current.height<=2100000);
      if(fail)throw Error('lost');
      passes++;
    }
  };
  const focus=bayFocus(scene,renderer,stage);
  const draw=(night=false,tilt=64)=>focus.update(camera,night,null,1,false,tilt);
  draw();draw();draw(false,0);
  const plate=scene.getObjectByName('Taller · Enfoque de cámara');
  assert.equal(plate.material.uniforms.amount.value,0);
  assert.equal(passes,1);
  camera.position.x=2;draw();draw(true);
  size[0]=4096;draw(true);assert.equal(passes,4);
  assert.equal(current,old);
  focus.hide();assert.equal(plate.visible,false);assert.equal(plate.material.uniforms.frame.value,null);
  fail=true;assert.throws(()=>draw(),/lost/);
  assert.equal(current,old);assert.equal(renderer.shadowMap.autoUpdate,true);
  fail=false;draw();assert.equal(passes,5);
  focus.dispose();assert.equal(scene.children.length,0);
});

test('headlight glare and suspended dust track the four actual lens rigs, power, scale and orbit',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),air=headlightAir(scene);
  const group=scene.getObjectByName('Taller · Luz suspendida');
  const dust=group.children.find(o=>o.isPoints);
  const glare=group.children.find(o=>o.renderOrder===6);
  for(const {id} of catalog){
    const car=buildCar(id);
    car.root.position.set(.3,.11,.02);
    car.root.scale.setScalar(.76);
    car.root.rotation.y=.21;
    camera.position.set(1,2,7);
    air.update(camera,car,0,true);
    assert.ok(group.visible&&dust.visible&&glare.visible);
    const fixed=id==='testa'||id==='stinger63'||id==='sakura-na';
    const dual=id==='cuneo'||fixed;
    assert.equal(glare.geometry.drawRange.count,(dual?2:car.lights.length)*6,id);
    if(dual){
      car.beamModes.value.set(1,0,1);
      air.update(camera,car,1,true);
      assert.equal(glare.geometry.drawRange.count,(id==='sakura-na'?2:4)*6,id);
      car.beamModes.value.y=1;
      air.update(camera,car,1,true);
      assert.equal(glare.geometry.drawRange.count,(id==='cuneo'?6:id==='sakura-na'?2:4)*6,id);
      for(const f of car.flaps)f.rotation.x=f.userData.closedX;
      car.beamModes.value.set(0,0,0);
      air.update(camera,car,1,true);
      assert.equal(glare.geometry.drawRange.count,fixed?2*6:0,id);
      assert.equal(group.visible,fixed,id);
      car.beamModes.value.y=1;
      air.update(camera,car,1,true);
      assert.equal(glare.geometry.drawRange.count,2*6,id);
      for(const f of car.flaps)f.rotation.x=f.userData.openX;
      car.beamModes.value.set(0,0,1);
      air.update(camera,car,1,true);
    }
    for(const {o,s,amplitude} of car.lights){
      if(amplitude!==1)continue;
      const centre=o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      assert.ok(new Vector3().fromBufferAttribute(glare.geometry.attributes.position,s<0?0:4).distanceTo(centre)<1e-5);
    }
    camera.position.set(0,1,-8);
    air.update(camera,car,2,true,58,0);
    assert.ok(!glare.visible&&!dust.visible);
    air.update(camera,car,3,false,0);
    assert.equal(group.visible,false);
    car.materials.Faros.emissiveIntensity=0;
    air.update(camera,car,4,true);
    assert.equal(group.visible,false);
    car.root.traverse(o=>o.geometry?.dispose());
    Object.values(car.materials).forEach(m=>m.dispose());
  }
  air.dispose();assert.equal(scene.children.length,0);
});

test('door lighting, custom sun angle and night tuning round-trip to the untouched studio',()=>{
  const scene=new Scene(),floor=new ShadowMaterial({opacity:.28});
  const lights=[new HemisphereLight(),new DirectionalLight(),new DirectionalLight(),new DirectionalLight()];
  const key=lights[1];key.position.set(-4,7,6);
  const rig=garageLighting(scene,lights,floor);
  const snapshot=()=>[floor.opacity,scene.environmentIntensity,key.position.toArray(),lights.map(l=>[l.intensity,l.color.getHex()])];
  const original=snapshot();
  rig(false,true);
  const day=snapshot();
  assert.ok(key.position.x<0&&key.position.z<0);
  rig(false,true,70);assert.notDeepEqual(snapshot(),day);
  for(let i=0;i<3;i++){
    rig(true,true);assert.notDeepEqual(snapshot(),day);
    rig(false,true);assert.deepEqual(snapshot(),day);
    rig(false);assert.deepEqual(snapshot(),original);
  }
  floor.dispose();
});
