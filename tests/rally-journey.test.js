import test from 'node:test';
import assert from 'node:assert/strict';
import {LEAGUES} from '../src/league.js';
import {simulateJourney,schedules,collectionPlan} from '../docs/economy/rally-journey.mjs';

test('the historical race targets remain an independent comparison for the simulator',()=>{
  const {finishes,milestones}=collectionPlan(schedules[1]);
  assert.deepEqual(finishes.slice(0,2),[2,9]);
  assert.equal(finishes[9],720);
  assert.equal(finishes[21],2920);
  assert.ok(finishes.every((n,i)=>!i||n>finishes[i-1]));
  assert.equal(milestones.find(m=>m.day===90).cars,10);
  assert.equal(milestones.at(-1).cars,22);
  assert.equal(collectionPlan(schedules[0]).milestones[1].races,9);
});

test('a rally profile can finish every league without visits, ads, purchases or special grants',async()=>{
  const result=await simulateJourney({schedule:schedules[1],daily:false,days:30});
  const {garage,leagues,checkpoints,end}=result;
  assert.deepEqual(garage.slice(0,2).map(c=>[c.model,c.races]),[['fairwind',2],['borough',9]]);
  assert.deepEqual(leagues.map(s=>s.league),LEAGUES.map(l=>l.id));
  assert.equal(leagues[1].cars,2);
  assert.equal(leagues[2].cars,5);
  assert.deepEqual(garage.slice(2,4).map(c=>c.races),[12,16]);
  assert.ok(garage[2].races<result.formerRaceTargets.finishes[2]);
  assert.equal(end.loans,0);
  assert.ok(end.recovery>0);
  assert.equal(end.visits,0);
  assert.equal(end.cars,1+end.trophyCars+end.cardCars);
  assert.equal(end.races,7+end.paid+end.recovery+end.licenseHeats);
  assert.deepEqual(checkpoints.map(s=>s.cars),[1,13,41]);
  assert.equal(checkpoints.at(-1).races,8*30);
});

test('the collector can redeem consecutive sets and keep racing after mastery',async()=>{
  const {garage,checkpoints,end}=await simulateJourney({starter:'borough',schedule:schedules[1],days:90});
  assert.equal(garage[0].model,'borough');
  assert.equal(garage[1].model,'fairwind');
  const day90=checkpoints.at(-1);
  assert.equal(garage[3].races,garage[2].races+1);
  assert.deepEqual(checkpoints.map(s=>s.cars),[1,16,45,87]);
  assert.equal(day90.races,720);
  assert.equal(day90.dailyCars+day90.trophyCars,0);
  assert.equal(day90.cardCars,day90.cars-1);
  assert.ok(day90.cars>end.cars);
  assert.equal(new Set(garage.map(c=>c.model)).size,garage.length);
});
