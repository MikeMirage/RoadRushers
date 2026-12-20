import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Matrix4} from 'three';
import {buildCar} from '../studio/p2/cars.js';
import {mechanics} from '../studio/p2/dynamics.js';
import {defaultState} from '../studio/p2/panel.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,len,wb,height,limit] of [
  ['kaze240',4115,2305,1290,7000],
  ['sakura-na',3970,2265,1235,7200],
  ['hako71',4330,2570,1370,7500],
  ['sen-2',4135,2400,1285,9000]
]){
  test(id+' wheelbase, seating, mirrors and powertrain',()=>{
    const {powertrain}=voicing(id);
    assert.equal(powertrain,VEHICLES.find(v=>v.id===id).powertrain);
    assert.equal(powertrain.limit,limit);
    const car=buildCar(id,{batch:false}),{opt:o,root,loose}=car;
    const count=name=>root.getObjectsByProperty('name',name).length;
    assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[len,wb,height]);
    const mirrors=loose.filter(x=>x.name==='Retrovisor');
    assert.equal(mirrors.length,2);
    if(id==='sakura-na'||id==='sen-2'){
      assert.ok(o.open);
      for(const key of ['Banqueta','Respaldo','Reposacabezas'])assert.equal(count(key),2);
      for(const key of ['Volante','Cristal interior','Parabrisas','Palanca de cambios'])assert.equal(count(key),1);
      assert.ok(mirrors.every(x=>x.position.z<.5));
    }else{
      assert.ok(mirrors.every(x=>x.position.z>o.front));
      assert.ok(count('Ventanilla')>=4);
    }
  });
}
test('Sakura single dual-filament headlamp per pod, with complete reflector and flush lid',()=>{
  const car=buildCar('sakura-na',{batch:false});
  const {flaps,body,lights,panels:{deckPt,width}}=car;
  assert.equal(flaps.length,2);
  assert.ok(car.opt.dualFilament);
  assert.equal(lights.filter(l=>l.o.userData.circuit==='fixed').length,2);
  const state=defaultState(car),m=mechanics(car);
  for(const popup of [false,true,false]){
    state.popup=popup; m.apply(state,true); m.step(state,1/60,0);
    car.root.updateMatrixWorld(true);
    const inverse=body.matrixWorld.clone().invert(),local=new Matrix4(),p=new Vector3();
    for(const f of flaps){
      assert.equal(f.getObjectsByProperty('name','Faro de largo alcance').length,1);
      assert.equal(f.getObjectsByProperty('name','Costado de faro').length,2);
      for(const key of ['Párpado abatible','Fondo óptico','Faro de largo alcance']){
        if(popup&&key!=='Faro de largo alcance')continue;
        const mesh=f.getObjectByName(key);
        local.multiplyMatrices(inverse,mesh.matrixWorld);
        const pos=mesh.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          p.fromBufferAttribute(pos,i).applyMatrix4(local);
          let z=p.z;
          for(let j=0;j<9;j++)z+=p.z-deckPt(z,p.x/width(z))[2];
          const gap=deckPt(z,p.x/width(z))[1]-p.y;
          if(key==='Párpado abatible')assert.ok(Math.abs(gap+.011)<.0001);
          else assert.ok(popup?gap<-.015:gap>.005);
        }
      }
    }
  }
});
