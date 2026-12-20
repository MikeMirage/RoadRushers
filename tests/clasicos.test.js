import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {catalogSlot} from '../src/catalog-slot.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,length,wb,h,motor,gears,detail,n] of [
 ['silber-300',4520,2400,1300,'I6',4,'Branquia de ala',2],
 ['sovereign-e',4450,2440,1220,'I6',4,'Radio cruzado',160],
 ['speed56',3950,2100,1220,'F4',4,'Respaldo',2],
 ['belle-57',5080,2921,1496,'V8',3,'Banda blanca',4],
]){
  test(id+' period fittings, launch drivetrain and two supported headlamps',()=>{
    const spec=VEHICLES.find(v=>v.id===id).powertrain;
    assert.equal(voicing(id).powertrain,spec);
    assert.deepEqual([spec.engine,spec.gears,spec.drive],[motor,gears,'RWD']);
    for(const service of [true,false]){
      const {opt:o,root,lights,stops}=buildCar(id,{batch:false,service});
      const count=n=>root.getObjectsByProperty('name',n).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,h]);
      assert.equal(count(detail),n);
      assert.equal(count('Tirador'),2);
      assert.equal(count('Cola de escape'),2);
      assert.equal(count('Techo'),id==='speed56'?0:1);
      assert.equal(count('Banda solar'),1);
      assert.equal(count('Carcasa de faro'),2);
      assert.equal(count('Canto óptico · Carcasa de faro'),2);
      assert.equal(count('Cazoleta'),2);
      assert.equal(count('Lupa de cruce'),2);
      assert.equal(stops.length,3);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
    }
  });
}
test('new classic bodies leave veteran awards in place',()=>{
  for(const [key,model] of [['gullwing','vier'],['sovereign','jag']])assert.equal(catalogSlot(key).model,model);
});
