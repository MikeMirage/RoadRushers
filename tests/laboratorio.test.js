import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {voicing} from '../studio/p2/film-audio.js';
import {validateKit} from '../studio/p2/fitment.js';
import {vehicleOrigin} from '../src/vehicle-regulations.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,origin,length,wheelbase,height] of [
  ['prisma74','KR',4952,2905,1331],
  ['onix-h','FR',4650,2780,1130]
]){
  test(id+' keeps its scale, lighting and powertrain in the garage, race and film',()=>{
    const v=VEHICLES.find(v=>v.id===id);
    const {signature,powertrain}=voicing(id);
    const electric=id==='prisma74';
    assert.equal(vehicleOrigin(v),origin);
    assert.equal(powertrain,v.powertrain);
    assert.deepEqual([signature.electric,powertrain.drive,powertrain.engine,powertrain.gears],
      electric?[true,'RWD','EV',1]:[false,'RWD','V8 D',6]);
    const kit=validateKit(id,{engine:3,turbo:2,exhaust:2,flame:1});
    assert.deepEqual([kit.engine,kit.turbo,kit.exhaust,kit.flame],[0,0,2,1]);
    for(const service of [false,true]){
      const {root,opt:o,lights,stops}=buildCar(id,{batch:false,service});
      const count=n=>root.getObjectsByProperty('name',n).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(n=>Math.round(n*1000)),[length,wheelbase,height]);
      assert.equal(lights.length,electric?20:4);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(stops.length,3);
      assert.equal(count('Tirador'),2);
      assert.equal(count(electric?'Cajetín de matriz':'Lente en hoja'),2);
      assert.equal(count(electric?'Píxel de posición':'Garra trasera'),electric?14:6);
      assert.equal(count('Chapa de cobre'),electric?0:2);
      assert.equal(count('Cola de escape'),electric?0:2);
      if(service)assert.equal(count('Bandeja de batería'),electric?1:0);
    }
  });
}
