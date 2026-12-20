import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {validateKit} from '../studio/p2/fitment.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';
import {vehicleOrigin} from '../src/vehicle-regulations.js';

for(const [id,length,wb,h,doors,lens,detail] of [
 ['siete',5115,3000,1465,4,'Óptica en gota','Parteluz de custodia'],
 ['yang',4966,2900,1295,2,'Canal de horquilla','Aleta de techo'],
 ['neyo',4888,2850,1150,2,'Visera de faro','Canto óptico · Posición trasera'],
 ['cyber',4535,2690,1329,2,'Óptica almendrada','Reposacabezas']
]){
  test(id+' drivetrain, full battery tray, lighting and body fit',()=>{
    const v=VEHICLES.find(v=>v.id===id),{signature,powertrain}=voicing(id);
    assert.equal(vehicleOrigin(v),'CN');
    assert.equal(powertrain,v.powertrain);
    assert.deepEqual([signature.electric,signature.boost,powertrain.gears,powertrain.drive],[true,0,1,'AWD']);
    const kit=validateKit(id,{engine:3,turbo:1,plate:'PRL170',exhaust:2,flame:3});
    assert.deepEqual([kit.engine,kit.turbo,kit.exhaust,kit.flame],[0,0,2,3]);
    for(const service of [true,false]){
      const {opt:o,root,lights,stops}=buildCar(id,{batch:false,service});
      const count=n=>root.getObjectsByProperty('name',n).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,h]);
      assert.equal(count('Tirador'),doors);
      assert.equal(count(detail),2);
      assert.equal(count('Cola de escape'),0);
      assert.equal(count('Árbol longitudinal'),0);
      if(service)assert.equal(count('Bandeja de batería'),1);
      assert.equal(count(lens),2);
      assert.equal(count('Tulipa de piloto'),2);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(stops.length,3);
    }
  });
}
