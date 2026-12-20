import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {validateKit} from '../studio/p2/fitment.js';
import {VEHICLES} from '../src/game-catalog.js';
import {engineSignature} from '../src/engine-voice.js';

// Independent dimensions in mm. Check the actual workshop geometry and the
// running model, not just the presence of a selection card.
for(const [id,length,wb,doors,spokes,gears,pipes,eyes,detail] of [
  ['stern-a',4445,2729,4,14,8,4,4,'Aleta de calandra'],
  ['gulf-gt',4268,2637,2,5,6,2,4,'Pala pulida'],
  ['b95',3660,2300,2,12,5,2,4,'Isla de esmalte'],
  ['suzuka',4557,2699,4,10,6,3,16,'Cola en C'],
]){
  test(id+' retains proportions, its lighting circuits and mechanical options',()=>{
    const car=buildCar(id,{batch:false}),{opt:o,body,root,lights}=car;
    const count=name=>root.getObjectsByProperty('name',name).length;
    assert.equal(Math.round((o.nose-o.back)*1000),length);
    assert.equal(Math.round((o.front-o.rear)*1000),wb);
    assert.equal(o.doors,doors);
    assert.equal(o.spokes,spokes);
    assert.equal(count('Tirador'),doors);
    assert.equal(count('Cola de escape'),pipes);
    assert.equal(count('Retrovisor'),2);
    assert.equal(lights.filter(({o})=>o.userData.projector).length,eyes);
    for(const sign of [-1,1]){
      const bank=lights.filter(({s})=>sign===s);
      assert.equal(bank.filter(({amplitude})=>amplitude===1).length,1);
      assert.ok(bank.some(({o})=>o.userData.runningStrip));
    }
    assert.ok((detail==='Pala pulida'?root:body).getObjectByName(detail));
    if(id==='suzuka')assert.equal(count('Celdilla LED'),14);
    assert.equal(car.stops.length,3);
    const spec=VEHICLES.find(v=>v.id===id).powertrain;
    assert.equal(spec.gears,gears);
    assert.equal(spec.drive,id==='stern-a'?'AWD':'FWD');
    assert.equal(engineSignature(spec).bank,'I4');
    const kit=validateKit(id,{engine:2,turbo:1});
    assert.deepEqual([kit.engine,kit.turbo],[2,1]);
  });
}
