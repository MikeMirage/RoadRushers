import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES} from '../src/game-catalog.js';
import {carBand,carLevel,scoreLabel,scoreMax,performanceParts} from '../src/car-progression.js';
import {eligibleScore,fitsRange,garageScore,rangeLabel} from '../src/vehicle-regulations.js';
import {renderEligibleCards} from '../src/race-setup-ui.js';
import {resolvePlayground} from '../src/playground.js';
import {League} from '../src/league.js';

test('five distinct bands and inclusive overlapping entry windows',()=>{
  assert.deepEqual([274,275,324,325,374,375,424,425].map(n=>carBand(n).name),
    ['C','B','B','A','A','S','S','S+']);
  assert.equal(rangeLabel('sprint'),'300–350 pts');
  assert.deepEqual([299,300,324,325,350,351].map(n=>fitsRange('sprint',n)),[false,true,true,true,true,false]);
  const highest=Object.fromEntries(Object.keys(performanceParts).map(k=>[k,3]));
  for(const v of VEHICLES){
    const base=carLevel({},v);
    assert.ok(Number.isInteger(base)&&base>=200);
    assert.ok(carLevel({},v,highest,[3,3,3,3])<=scoreMax);
    assert.equal(base,carLevel({carStyle:{[v.id]:{color:true,skin:true}}},v,{tires:3}));
    for(const key of Object.keys(highest))assert.ok(carLevel({},v,{[key]:1})>base,key);
  }
});

test('a fitted engine can move B to A and A to S and stock refits undo the gain',()=>{
  for(const [id,from,to] of [['superbird','B 320','A 326'],['sovereign','A 371','S 377']]){
    const v=VEHICLES.find(v=>v.id===id);
    const fitted={levels:{[id]:2},components:{[id]:{engine:{owned:2,grade:2}}}};
    assert.equal(scoreLabel(carLevel({},v)),from);
    assert.equal(scoreLabel(carLevel(fitted,v)),to);
    fitted.components[id].engine.grade=0;
    assert.equal(scoreLabel(carLevel(fitted,v)),from);
  }
});

test('a 300–350 grid includes the same upgraded car in the selector, at registration and on track',()=>{
  const db=new Map(),league=new League({getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)});
  const id='apex',v=VEHICLES.find(v=>v.id===id);
  league.transaction(s=>{s.owned.push(id);s.levels[id]=1;});
  const options={mode:'race',carCategory:'sprint',vehicleId:id,ownedVehicleIds:[id]};
  assert.equal(renderEligibleCards(options,league.state),'');
  const balance=league.state.credits;
  assert.throws(()=>league.begin('quick',id,options),/300–350/);
  assert.equal(league.state.credits,balance);
  league.transaction(s=>{s.levels[id]=5;});
  assert.equal(garageScore(league.state,v),300);
  assert.match(renderEligibleCards(options,league.state),/B 300/);
  assert.equal(league.begin('quick',id,options).vehicleId,id);
  const {settings}=resolvePlayground(options,undefined,league.state);
  assert.equal(settings.vehicle.id,id);
  assert.ok(settings.raceRules.vehiclePool.every(other=>eligibleScore(null,other,'sprint')));
});
