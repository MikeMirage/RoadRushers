import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix4,Vector3} from 'three';
import {buildCar} from '../studio/p2/cars.js';
import {mechanics} from '../studio/p2/dynamics.js';
import {defaultState} from '../studio/p2/panel.js';
import {installParts} from '../studio/p2/parts.js';
import {lightsRoad} from '../studio/p2/optics.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,length,wb,height,feature,n] of [
  ['rocoso',4724,2743,1298,'Banda de capó',4],
  ['fenix77',4980,2746,1260,'Techo de cristal',2],
  ['stinger63',4453,2490,1265,'Puente de luneta',1],
  ['tempesta',5232,2921,1361,'Marco de faros',2],
]){
  test(id+' V8, proportions, fixed headlights, wheel and auxiliary light fitment',()=>{
    const {powertrain,signature}=voicing(id);
    assert.equal(powertrain,VEHICLES.find(v=>v.id===id).powertrain);
    assert.equal(signature.bank,'V8');
    const car=buildCar(id,{batch:false});
    const {opt:o,root,lights}=car;
    const count=name=>root.getObjectsByProperty('name',name).length;
    assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,height]);
    assert.equal(count(feature),n);
    assert.equal(root.getObjectsByProperty('name','Freno').filter(m=>m.material===car.materials.Pilotos).length,2);
    assert.equal(lights.filter(l=>l.amplitude===1&&lightsRoad(car,l.o)).length,2);
    const stock=root.getObjectsByProperty('name','Radio forjado');
    assert.ok(stock.length>=20);
    installParts(car,{bodykit:2,rims:2,tires:2});
    for(const original of stock)assert.equal(root.getObjectById(original.id),undefined);
    assert.equal(count('Buje central'),4);
    assert.equal(lights.filter(l=>l.amplitude===.28).length,4);
  });
}

test('Stinger rotates both complete headlight pods, stows glass below the wings and selects the right circuits',()=>{
  const car=buildCar('stinger63',{batch:false});
  const {body,flaps,panels:{deckPt,width},lights}=car;
  const m=mechanics(car),state=defaultState(car);
  assert.equal(flaps.length,2);
  function check(popup){
    state.popup=popup;
    m.apply(state,true);
    m.step(state,1/60,0);
    car.root.updateMatrixWorld(true);
    const inverse=body.matrixWorld.clone().invert(),local=new Matrix4(),p=new Vector3();
    for(const f of flaps){
      assert.equal(f.rotation.x,popup?0:Math.PI);
      assert.equal(f.getObjectsByProperty('name','Faro de largo alcance').length,2);
      for(const mesh of f.children){
        const lid=mesh.name==='Párpado rotativo';
        if(!lid&&mesh.name!=='Faro de largo alcance')continue;
        local.multiplyMatrices(inverse,mesh.matrixWorld);
        const vertices=mesh.geometry.attributes.position;
        for(let i=0;i<vertices.count;i++){
          p.fromBufferAttribute(vertices,i).applyMatrix4(local);
          let z=p.z;
          for(let j=0;j<10;j++)z+=p.z-deckPt(z,p.x/width(z))[2];
          const gap=deckPt(z,p.x/width(z))[1]-p.y;
          if(lid)assert.ok(popup?gap>.01:Math.abs(gap+.009)<.0001);
          else assert.ok(popup?gap<-.03:gap>.03);
        }
      }
    }
    for(const high of [0,1]){
      car.beamModes.value.set(high,0,Number(popup));
      const active=lights.filter(l=>lightsRoad(car,l.o)&&(popup||!flaps.includes(l.o.parent)));
      assert.equal(active.length,popup&&high?4:2);
      assert.equal(active.every(l=>!!l.o.userData.dipped),!popup);
    }
  }
  check(false);
  state.popup=true;
  m.apply(state);
  let middle=false;
  for(let i=0;i<120;i++){
    m.step(state,1/120,i/120);
    const angle=flaps[0].rotation.x;
    assert.equal(angle,flaps[1].rotation.x);
    if(Math.abs(angle-Math.PI/2)<.15)middle=true;
  }
  assert.ok(middle);
  check(true);
  check(false);
});
