import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {voicing} from '../studio/p2/film-audio.js';
import {validateKit} from '../studio/p2/fitment.js';
import {vehicleOrigin} from '../src/vehicle-regulations.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,length,wheelbase,height,nLights,part] of [
  ['jade-y',4999,3000,1600,8,'Óptica esculpida'],
  ['zeta-7x',4787,2900,1650,6,'Bandeja de faros'],
  ['neyo-el',5099,3070,1750,8,'Cortina vertical'],
  ['avatar-11',4880,2975,1601,6,'Óptica de gancho']
]){
  test(id+' uses the same electric running gear in the garage, race and film',()=>{
    const v=VEHICLES.find(v=>v.id===id);
    const {signature,powertrain}=voicing(id);
    assert.equal(vehicleOrigin(v),'CN');
    assert.equal(powertrain,v.powertrain);
    assert.deepEqual([signature.electric,powertrain.drive,powertrain.gears],[true,'AWD',1]);
    const kit=validateKit(id,{engine:3,turbo:2,exhaust:2,flame:1});
    assert.deepEqual([kit.engine,kit.turbo,kit.exhaust,kit.flame],[0,0,2,1]);
    for(const service of [false,true]){
      const {root,opt:o,lights,stops}=buildCar(id,{batch:false,service});
      const count=n=>root.getObjectsByProperty('name',n).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(n=>Math.round(n*1000)),[length,wheelbase,height]);
      assert.equal(lights.length,nLights);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(stops.length,3);
      assert.equal(count('Tirador'),4);
      assert.equal(count('Tulipa de piloto'),2);
      assert.equal(count(part),2);
      assert.equal(count('Cola de escape'),0);
      assert.equal(count('Árbol longitudinal'),0);
      if(service)assert.equal(count('Bandeja de batería'),1);
    }
  });
}
