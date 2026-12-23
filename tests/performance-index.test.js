import test from 'node:test';
import assert from 'node:assert/strict';
import {VEHICLES} from '../src/game-catalog.js';
import {carBand,carLevel,scoreLabel,scoreMax,performanceParts} from '../src/car-progression.js';
import {eligibleScore,fitsRange,garageScore,rangeLabel} from '../src/vehicle-regulations.js';
import {renderEligibleCards,previewRacers} from '../src/race-setup-ui.js';
import {playerGridSpec,gridScore} from '../src/race-grid.js';
import {entryProgress} from '../src/league-ui.js';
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

test('Lagos shows the effective Silver S15 rating from car choice to the actual paid race',()=>{
  const db=new Map(),l=new League({getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)});
  const id='fairwind',v=VEHICLES.find(v=>v.id===id);
  l.transaction(s=>{
    s.owned.push(id);s.levels[id]=4;s.opened.push('forest','mediterranean');
    s.cups.club={podium:true,completions:1,bestRank:2};s.xp=900;s.credits=1760;
  });
  const e=l.event('duel-mediterranean'),before=structuredClone(l.state);
  const options={mode:'race',count:2,trackId:e.tracks[0],carCategory:e.category,vehicleId:id,ownedVehicleIds:[id]};
  const rules={cap:e.cap,duel:true};
  assert.equal(garageScore(l.state,v),293);
  assert.ok(entryProgress(l,e).includes(rangeLabel(e.category)));
  assert.doesNotMatch(entryProgress(l,l.event('duel-tokyo')),/máx/);
  const cards=renderEligibleCards(options,l.state,rules);
  assert.match(cards,/aria-label="Elegir Silver S15, B 290"/);
  assert.match(cards,/>B 290<\/b>/);
  assert.doesNotMatch(cards,/B 293|B 286/);
  const pilot=previewRacers(options,undefined,1,l.state,rules).find(p=>p.isPlayer);
  assert.equal(pilot.score,290);
  assert.deepEqual(l.state,before);
  const started=l.begin(e.id,id);
  assert.equal(started.debit,400);
  assert.equal(l.state.credits,1360);
  assert.equal(l.state.levels[id],4);
  assert.equal(started.level,3);
  assert.equal(pilot.score,gridScore(v,started.level,started.cap,started.components));
});

test('an entry can lock the level, loan a stock model or exclude personal parts during qualifying',()=>{
  const id='fairwind',v=VEHICLES.find(v=>v.id===id);
  const s={owned:[id],levels:{[id]:4},components:{[id]:{engine:{owned:3,grade:3}}}};
  const opts={vehicleId:id,ownedVehicleIds:[id],mode:'race'};
  assert.equal(playerGridSpec(v,s,{level:2,cap:3}).score,292);
  assert.equal(playerGridSpec(v,s,{cap:3},'practice').score,290);
  assert.equal(playerGridSpec(v,s,{cap:3,quick:true},'practice').score,293);
  assert.equal(playerGridSpec(v,s).score,garageScore(s,v));
  for(const rules of [{loaner:id},{stock:id},{loan:true}]){
    assert.deepEqual(playerGridSpec(v,s,rules),{score:286,borrowed:true,level:1,cap:5});
    assert.match(renderEligibleCards(opts,s,rules),/Elegir Silver S15, B 286, Préstamo de serie/);
  }
  assert.equal(renderEligibleCards({...opts,carCategory:'sprint'},s,{cap:3}),'');
});
