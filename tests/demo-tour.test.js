import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,build,carId,collection,configure,fresh,jobs,rewards,stages,topics,valid} from '../web/demo/tour.js';
import {developerRace} from '../src/developer.js';
import {VEHICLES} from '../src/game-catalog.js';
import {upgradedVehicle} from '../src/economy-config.js';
import {validateKit} from '../studio/p2/fitment.js';
import {raceGridVehicles} from '../src/race.js';

test('Demo · seis parrillas reales, dos configuraciones de Silver y un taller obligatorio',()=>{
  let s=advance(fresh(),'play');
  assert.deepEqual(collection(s),{owned:[carId],credits:0,gems:0});
  const stock=VEHICLES.find(v=>v.id===carId);
  assert.equal(stock.model,'s15');
  for(const [i,stage] of stages.entries()){
    if(i===3){
      assert.equal(s.screen,'garage');
      assert.throws(()=>advance(s,'play'));
      for(const job of jobs)s=advance(s,'install');
      assert.throws(()=>advance(s,'install'));
      s=advance(s,'play');
    }
    const trial=configure(developerRace(stage.track,carId,Math.max(3,stage.count-1),stage.qualifying),VEHICLES,upgradedVehicle,s);
    const {vehicle,raceRules,track}=trial.settings;
    assert.equal(track.id,stage.track);
    assert.equal(vehicle.model,stock.model);
    assert.equal(vehicle.acceleration>stock.acceleration,i>=3);
    assert.equal(vehicle.grip>stock.grip,i>=3);
    assert.equal(raceGridVehicles(vehicle,raceRules).length,stage.count);
    assert.equal(raceRules.qualifying,stage.qualifying);
    assert.equal(raceRules.interaction,stage.qualifying?'ghost':'contact');
    const resumed=advance(advance(s,'exit'),'play');
    assert.deepEqual(resumed,s);
    s=advance(s,'finish',{seconds:130+i,place:stage.count});
  }
  assert.equal(s.screen,'prizes');
  assert.equal(new Set(rewards).size,5);
  assert.deepEqual(collection(JSON.parse(JSON.stringify(s))),{owned:[carId,...rewards],credits:25000,gems:500});
  for(const id of rewards)assert.ok(VEHICLES.some(v=>v.id===id&&id!==carId));
  assert.throws(()=>advance(s,'play'));
  const survey=advance(s,'replay');
  assert.equal(topics.length,10);
  assert.throws(()=>advance(survey,'restart'));
  const end=advance(survey,'sent');
  assert.equal(end.screen,'thanks');
  assert.notEqual(advance(end,'restart').id,s.id);
});
test('Demo · el taller acepta las tres piezas visuales y mejora tres componentes al máximo',()=>{
  const {grades,kit}=build(6);
  assert.deepEqual(grades,[3,3,3,0]);
  const fitted=validateKit('s15',kit,carId);
  for(const part of ['bodykit','rims','aeroPrint'])assert.equal(fitted[part],kit[part]);
});
test('Demo · no se avanza al abandonar o con una marca inválida',()=>{
  const s=advance(fresh(),'play');
  assert.equal(valid({...s,screen:'survey'}),false);
  assert.equal(valid({...s,installed:6}),false);
  for(const place of [0,3,NaN])assert.throws(()=>advance(s,'finish',{seconds:10,place}));
  assert.throws(()=>advance(s,'finish',{seconds:0,place:1}));
});
