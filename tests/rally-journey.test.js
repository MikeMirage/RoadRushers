import test from 'node:test';
import assert from 'node:assert/strict';
import {LEAGUES} from '../src/league.js';
import {collectionMilestone} from '../src/economy-config.js';
import {simulateJourney,schedules,collectionPlan} from '../docs/economy/rally-journey.mjs';

test('the proposed milestones count scheduled race volume independently of campaign rewards',()=>{
  const {finishes,milestones}=collectionPlan(schedules[1]);
  assert.deepEqual(finishes.slice(0,2),[2,9]);
  assert.equal(finishes[9],720);
  assert.equal(finishes[21],2920);
  assert.deepEqual(finishes.slice(2),finishes.slice(2).map((_,i)=>collectionMilestone(i+3)));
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
  assert.equal(leagues[2].cars,2);
  assert.equal(garage[2].races,38);
  assert.equal(garage[3].races,93);
  assert.ok(end.loans>0);
  assert.ok(end.recovery>0);
  assert.equal(end.visits,0);
  assert.equal(end.cars,1+end.trophyCars+end.cardCars);
  assert.equal(end.races,7+end.paid+end.recovery+end.licenseHeats);
  assert.deepEqual(checkpoints.map(s=>s.cars),[1,3,5]);
  assert.equal(checkpoints.at(-1).races,8*30);
});

test('racing continues after mastery and the calendar cannot bypass garage progression',async()=>{
  const {garage,checkpoints,end}=await simulateJourney({starter:'borough',schedule:schedules[1],days:90});
  assert.equal(garage[0].model,'borough');
  assert.equal(garage[1].model,'fairwind');
  const day90=checkpoints.at(-1);
  assert.deepEqual(checkpoints.map(s=>s.cars),[1,3,5,10]);
  assert.equal(day90.races,720);
  assert.equal(day90.dailyCars+day90.trophyCars,0);
  assert.equal(day90.cardCars,9);
  assert.ok(day90.cars>end.cars);
  assert.equal(new Set(garage.map(c=>c.model)).size,garage.length);
});
