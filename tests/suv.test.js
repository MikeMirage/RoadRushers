import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,length,wb,height,motor,pipes,optics] of [
 ['stelva',4702,2818,1681,'V6 TT',4,'Óptica afilada'],
 ['ursa-sv',5112,3003,1638,'V8 TT',4,'Faro en horquilla'],
 ['cayen',4942,2895,1636,'V8 TT',2,'Óptica matricial'],
 ['ranger-sv',4879,2923,1803,'V8 SC',4,'Máscara de faro']
]){
  test(id+' AWD chassis, distinct lighting, wheel design and exhaust in both workshop configurations',()=>{
    const spec=VEHICLES.find(v=>v.id===id).powertrain;
    assert.equal(voicing(id).powertrain,spec);
    assert.deepEqual([spec.drive,spec.gears,spec.engine],['AWD',8,motor]);
    for(const service of [true,false]){
      const {opt:o,root,stops,lights}=buildCar(id,{batch:false,service});
      const count=name=>root.getObjectsByProperty('name',name).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,height]);
      assert.equal(count('Aro de llanta'),id==='stelva'?20:0);
      assert.equal(count('Tirador'),4);
      assert.equal(count('Cola de escape'),pipes);
      assert.equal(count(optics),2);
      assert.equal(count('Lupa de cruce'),id==='cayen'?8:4);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(count('Marco de piloto'),2);
      assert.equal(stops.length,3);
      assert.ok(stops[0][0]===-stops[1][0] && stops[2][0]===0 && stops[2][1]>stops[0][1]);
    }
  });
}
