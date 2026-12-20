import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {installParts} from '../studio/p2/parts.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,length,wb,h,motor,gears,projectors,segments,detail,count] of [
  ['ingol-q',4771,2899,1685,'EV',1,4,12,'Matriz de calandra',24],
  ['sangue',4973,3018,1589,'V12',8,2,2,'Canal de faro inferior',2],
  ['stern-63',4954,2935,1720,'V8 TT',9,4,6,'Lama vertical',13],
  ['levanto',5020,3004,1698,'V8 TT',8,4,2,'Branquia triple',6]
]){
  test(id+' carries the same drivetrain, optics and wheels from the workshop to the race',()=>{
    const {powertrain:p}=voicing(id);
    assert.equal(p,VEHICLES.find(v=>v.id===id).powertrain);
    assert.deepEqual([p.engine,p.gears,p.drive],[motor,gears,'AWD']);
    for(const service of [false,true]){
      const car=buildCar(id,{batch:false,service});
      const {opt:o,root,lights,stops,wheels}=car;
      const n=name=>root.getObjectsByProperty('name',name).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,h]);
      assert.equal(n('Ensanche'),4);
      assert.equal(n('Tirador'),4);
      assert.equal(wheels.length,4);
      assert.equal(n(detail),count);
      assert.equal(n('Cola de escape'),motor==='EV'?0:4);
      if(service)assert.equal(n('Bandeja de batería'),motor==='EV'?1:0);
      assert.equal(n('Lupa de cruce'),projectors);
      assert.equal(n('Guía diurna'),segments);
      assert.equal(lights.length,segments+projectors);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(stops.length,3);
      installParts(car,{bodykit:2});
      assert.equal(lights.filter(l=>l.amplitude===.28).length,4);
    }
  });
}
