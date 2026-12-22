import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,ShaderLib} from 'three';
import {VEHICLES} from '../src/game-catalog.js';
import {buildVehicle} from '../src/vehicles.js';
import {serviceDuration,serviceOnModel} from '../src/team-service.js';
import {washCycle} from '../src/wash-effects.js';
import {GarageView} from '../src/garage.js';

function bay(id){
  const vehicle=VEHICLES.find(v=>v.id===id);
  const model=buildVehicle(vehicle,{quality:'garage'});
  const scene=new Scene();
  scene.add(model.group);
  const car=model.serviceCar;
  const shader={...ShaderLib.physical,uniforms:{}};
  model.materials.paint.onBeforeCompile(shader);
  return {model,car,scene,shader};
}

test('wash is local to the four mechanics, follows short and tall bodies and leaves no service geometry behind',()=>{
  for(const id of ['coda','apex','velo','bambino']){
    const {scene,car,model,shader}=bay(id);
    const number=car.body.children.length;
    const service=serviceOnModel(model,'wash');
    const cycle=washCycle(model,.9);
    assert.equal(service.root.userData.crew,4);
    const part=name=>service.root.children.filter(o=>o.name===name);
    assert.equal(part('Lanza de lavado').length,2);
    assert.equal(part('Útil · Lavado').length,2);
    const bubbles=car.body.getObjectByName('Espuma sobre los paneles');
    assert.equal(bubbles.count,0);
    assert.equal(shader.uniforms.uDust.value,.9);
    assert.ok(shader.fragmentShader.includes('material.clearcoat*=1.-.91*wear'));
    assert.equal(shader.uniforms.uWash,car.washTime);
    const frames=[];
    for(const t of [.3,1.51,2.23,3.12,3.78,4.52]){
      cycle.step(t);service.step(t);
      assert.equal(car.washTime.value,t);
      frames.push([shader.uniforms.uDust.value,cycle.floor]);
      const spraying=t>1.4&&t<3.7;
      if(spraying){
        assert.equal(part('Agua a presión').filter(o=>o.visible&&o.scale.y>.04).length,2);
        assert.ok(part('Manguera').every(h=>h.visible&&h.instanceMatrix.array.every(Number.isFinite)));
      }
      if(t===2.23){
        assert.ok(bubbles.visible&&bubbles.count>10);
        assert.ok(bubbles.instanceMatrix.array.every(Number.isFinite));
      }
    }
    for(let i=1;i<frames.length;i++)for(const j of [0,1])assert.ok(frames[i-1][j]>=frames[i][j]);
    assert.ok(frames[2][0]>0&&frames[2][0]<.9);
    assert.ok(frames[4][1]>0&&frames[4][1]<.9);
    assert.deepEqual(frames.at(-1),[0,0]);
    assert.equal(bubbles.visible,false);
    assert.equal(service.step(serviceDuration),false);
    cycle.dispose();service.dispose();
    assert.equal(car.body.children.length,number);
    assert.equal(car.washTime.value,0);
    assert.deepEqual(scene.children.map(o=>o.uuid),[model.group.uuid]);
    model.dispose();
  }
});

test('wash only reveals the existing finish and adds a final glint to glossy or reflective paint',()=>{
  const {model,car,shader}=bay('coda');
  const p=model.materials.paint;
  const finish=()=>[p.roughness,p.metalness,p.clearcoat,p.clearcoatRoughness,p.envMapIntensity,p.color.getHex()];
  for(const [key,roughness,metalness,coat,spark] of [
    ['gloss',.25,.21,1,true],['matte',.84,.04,0,false],
    ['satin',.51,.07,.09,false],[undefined,.32,.92,0,true],[undefined,.8,.03,0,false]
  ]){
    model.customization.finish=key;
    Object.assign(p,{roughness,metalness,clearcoat:coat});
    const expected=finish(),cycle=washCycle(model,.74);
    cycle.step(2.82);assert.equal(shader.uniforms.uFit.value.y,0);
    cycle.step(4.38);assert.equal(shader.uniforms.uFit.value.y>0,spark);
    cycle.dispose();cycle.dispose();
    assert.deepEqual(finish(),expected);
    assert.equal(shader.uniforms.uFit.value.y,0);
    assert.equal(car.washTime.value,0);
    assert.equal(shader.uniforms.uDust.value,0);
  }
  model.dispose();
});

test('closing or skipping an active wash restores the paint, removes all foam and settles once',()=>{
  const {model,car,shader}=bay('bambino');
  const view=Object.create(GarageView.prototype);
  let settled=0;
  view.service=serviceOnModel(model,'wash');
  view.wash=washCycle(model,.88);
  view.onFitted=()=>settled++;
  view.wash.step(2.15);view.service.step(2.15);
  assert.ok(car.body.getObjectByName('Espuma sobre los paneles').visible);
  view.finishService();view.finishService();
  assert.equal(settled,1);
  assert.equal(view.wash,null);
  assert.equal(shader.uniforms.uDust.value,0);
  assert.equal(car.body.getObjectByName('Espuma sobre los paneles'),undefined);
  assert.equal(shader.uniforms.uFit.value.y,0);
  model.dispose();
});

test('lacquers keep their purchased properties through dirt, snow and a skipped wash',()=>{
  const vehicle=VEHICLES.find(v=>v.id==='fairwind');
  for(const lacquer of [4,5,6]){
    const model=buildVehicle(vehicle,{quality:'garage',previewKit:{lacquer}});
    try{
      const paint=model.materials.paint;
      const props=()=>[paint.roughness,paint.metalness,paint.clearcoat,paint.clearcoatRoughness];
      const clean=props(),shader={...ShaderLib.physical,uniforms:{}};
      paint.onBeforeCompile(shader);
      assert.equal(model.kit.lacquer,lacquer);
      if(lacquer===4)assert.ok(paint.roughness>.85&&paint.clearcoat<.1);
      if(lacquer===5)assert.ok(paint.roughness<.2&&paint.clearcoatRoughness<.1);
      if(lacquer===6)assert.ok(paint.metalness>.6);
      model.setDust(.8,.3,.25);
      assert.equal(shader.uniforms.uDust.value,.25);
      assert.equal(shader.uniforms.uFineDust.value,.25);
      assert.equal(shader.uniforms.uSnow.value,.3);
      const cycle=washCycle(model,.8);
      cycle.step(2.8);
      assert.ok(shader.uniforms.uDust.value>0&&shader.uniforms.uDust.value<.25);
      assert.ok(shader.uniforms.uFineDust.value>0&&shader.uniforms.uFineDust.value<.25);
      assert.equal(shader.uniforms.uFresh.value,0);
      cycle.step(4.5);
      assert.equal(shader.uniforms.uFresh.value,lacquer===4?0:1);
      cycle.dispose();
      assert.equal(shader.uniforms.uFresh.value+shader.uniforms.uFineDust.value,0);
      assert.equal(shader.uniforms.uDust.value+shader.uniforms.uSnow.value,0);
      assert.deepEqual(props(),clean);
    }finally{model.dispose();}
  }
});

test('changing window tint preserves independent glass opacity and returns to factory colour',()=>{
  const {model,car}=bay('apex');
  try{
    const shader={...ShaderLib.standard,uniforms:{}};
    model.materials.glass.onBeforeCompile(shader);
    assert.equal(shader.uniforms.uWindowFilm,car.windowFilm);
    model.setCustomization({glass:'#f23786',glassOpacity:.4});
    assert.equal(car.windowFilm.value,1);
    assert.equal(model.materials.glass.color.getHex(),0xf23786);
    model.setCustomization({glass:'#91a0b7'});
    assert.equal(car.windowFilm.value,0);
    assert.equal(model.materials.glass.opacity,.4);
  }finally{model.dispose();}
});
