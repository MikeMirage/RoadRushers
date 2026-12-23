import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {installParts} from '../studio/p2/parts.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,length,wb,height,handles,bank,lenses] of [
  ['paris-2',3830,2400,1600,4,'F2',2],
  ['burbuja',2970,1840,1325,2,'I2',2],
  ['montane-110',3850,2100,1130,2,'I4',4],
  ['d21',4874,3125,1470,4,'I4',4]
]){
  test(id+' period track, wheel covers, headlamps, service wheels, wing seats and light bar',()=>{
    const {powertrain,signature}=voicing(id);
    assert.equal(powertrain,VEHICLES.find(v=>v.id===id).powertrain);
    assert.equal(signature.bank,bank);
    const car=buildCar(id,{batch:false});
    const {opt:o,root,lights,wheels}=car;
    const count=name=>root.getObjectsByProperty('name',name).length;
    assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,height]);
    assert.equal(count('Tirador'),handles);
    assert.equal(count('Lupa de cruce'),lenses);
    assert.equal(count('Tapacubos'),id==='burbuja'?8:4); // Dome and raised centre on each Bubble wheel.
    assert.equal(count('Carenado trasero'),id==='paris-2'||id==='d21'?2:0);
    if(id==='burbuja'){
      assert.equal(count('Lona de techo'),1);
      assert.equal(count('Marco de deflector'),2);
      assert.equal(count('Rejilla de refrigeración'),18);
      assert.equal(o.rearAxle??o.axle,o.axle);
      assert.equal(Math.round((o.nose-o.front)*1000),495);
      assert.equal(Math.round((o.rear-o.back)*1000),635);
    }
    for(const {pivot,front} of wheels)assert.equal(Math.abs(pivot.position.x),front?o.axle:o.rearAxle??o.axle);
    installParts(car,{bodykit:2,wing:3,tires:2,rims:1});
    assert.equal(count('Tapacubos'),0);
    assert.equal(count('Plato de acero'),0);
    assert.equal(count('Buje central'),4);
    const spots=lights.filter(l=>l.amplitude===.28);
    assert.equal(spots.length,4);
    for(const l of spots)assert.ok(Math.abs(l.o.position.x)<o.axle);
    const wing=root.getObjectByName('Doble plano');
    assert.ok(wing&&Math.abs(wing.position.z-o.back)<.16);
  });
}
for(const id of ['sovereign-e','belle-57']){
  test(id+' unmounts all factory wheel parts',()=>{
    const car=buildCar(id,{batch:false});
    installParts(car,{tires:3,rims:2});
    for(const key of ['Tapacubos','Plato de acero','Radio cruzado','Palomilla','Copa de buje','Banda blanca'])
      assert.equal(car.root.getObjectByName(key),undefined,key);
  });
}
