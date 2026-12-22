import test from 'node:test';
import assert from 'node:assert/strict';
import {LEAGUES} from '../src/league.js';
import {simulateJourney,schedules,collectionPlan} from '../docs/economy/rally-journey.mjs';

test('the proposed milestones count scheduled race volume independently of campaign rewards',()=>{
  const {finishes,milestones}=collectionPlan(schedules[1]);
  assert.deepEqual(finishes.slice(0,2),[2,9]);
  assert.equal(finishes[9],720);
  assert.equal(finishes[21],2920);
  assert.ok(finishes.every((n,i)=>!i||n>finishes[i-1]));
  assert.equal(milestones.find(m=>m.day===90).cars,10);
  assert.equal(milestones.at(-1).cars,22);
  assert.equal(collectionPlan(schedules[0]).milestones[1].races,9);
});

// Pin the pack draws so that the same campaign can be replayed after a balance change.
function fixedDraws(t){
  let seed=42;
  t.mock.method(Math,'random',()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
}

test('D+ without calendar rewards reaches Montaña by D30 without exhausting the nine leagues',async t=>{
  fixedDraws(t);
  const {garage,leagues,checkpoints,end}=await simulateJourney({schedule:schedules[1],daily:false,days:30});
  assert.equal(end,null);
  assert.deepEqual(garage.slice(0,2).map(c=>[c.model,c.races]),[['fairwind',2],['speed56',135]]);
  assert.deepEqual(leagues.map(s=>s.league),LEAGUES.slice(0,6).map(l=>l.id));
  const last=checkpoints.at(-1);
  assert.ok(last.recovery>0);
  assert.equal(last.visits,0);
  assert.equal(last.cars,1+last.trophyCars+last.cardCars);
  assert.equal(last.races,7+last.paid+last.recovery+last.licenseHeats);
  assert.deepEqual(checkpoints.map(s=>s.cars),[1,1,3]);
  assert.equal(last.races,8*30);
});

test('D+ calendar campaign buys distinct cars, uses loans and retains later leagues at D90',async t=>{
  fixedDraws(t);
  const {garage,checkpoints,end}=await simulateJourney({starter:'borough',schedule:schedules[1],days:90});
  assert.equal(garage[0].model,'borough');
  assert.equal(garage[1].model,'kafer');
  const day90=checkpoints.at(-1);
  assert.deepEqual(checkpoints.map(s=>s.cars),[1,2,4,7]);
  assert.equal(day90.races,720);
  assert.equal(day90.visits,90);
  assert.equal(day90.league,'reunion');
  assert.ok(day90.loans>0);
  assert.equal(day90.dailyCars+day90.trophyCars,0);
  assert.equal(day90.cardCars,day90.cars-1);
  assert.equal(end,null);
  assert.equal(new Set(garage.map(c=>c.model)).size,garage.length);
});
