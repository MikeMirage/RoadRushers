// Economic progression contract only: race outcomes are synthetic, not driven or played in a UI.
// node scripts/verify-first-session.mjs --source artifacts/android-release-work/source
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const index=process.argv.indexOf('--source');
const source=resolve(index<0?'.':process.argv[index+1]);
const {League,LEAGUES,acquisition}=await import(pathToFileURL(resolve(source,'src/league.js')));
const {UPGRADE_CARDS}=await import(pathToFileURL(resolve(source,'src/economy-config.js')));
const values=new Map();
const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
const steps=[];
let league=new League(storage),finishes=0;
assert.equal(LEAGUES.length,9);
assert(league.owns('coda'));
const startingBalance=league.state.credits;

function finishQuick(){
  assert(finishes<12,'Upgrade/unlock path exceeded the bounded 12-finish probe');
  const before=league.state.credits;
  const attempt=league.begin('quick','coda',{trackId:'puerto',count:4,laps:1,mode:'race'});
  const outcome={complete:true,lapTimes:[30],position:1,racers:[
    {id:'player',isPlayer:true,finishTime:30},
    ...[35,40,45].map((time,i)=>({id:`rival-${i}`,finishTime:time}))
  ]};
  const receipt=league.settle(attempt.id,outcome);
  assert(receipt&&receipt.credits>0,'An eligible completed race must award credits');
  assert.equal(league.state.credits,before+receipt.credits);
  const balance=league.state.credits;
  const snapshot=JSON.stringify(league.state);
  assert.equal(league.settle(attempt.id,outcome),null,'Duplicate settlement must be rejected');
  assert.equal(JSON.stringify(league.state),snapshot,'Duplicate settlement changed progression');
  finishes++;
  steps.push({action:'synthetic_race_settled',finish:finishes,reward:receipt.credits,
    balance,codaCards:league.state.cards.coda||0,boroughCards:league.state.cards.borough||0});
  league=new League(storage);
  assert.equal(league.state.credits,balance,'Earned balance must survive a reload');
}

// Follow the fresh profile's actual default acquisition target first.
assert.equal(league.state.focus,'borough');
while((league.state.cards.borough||0)<acquisition('borough').cards) finishQuick();
const balanceBeforeUnlock=league.state.credits;
league.unlock('borough');
assert(league.owns('borough'));
assert.equal(league.state.credits,balanceBeforeUnlock,'Card unlock must not charge credits');
steps.push({action:'earned_vehicle_unlock',vehicle:'borough',afterFinishes:finishes});

// A player may explicitly redirect earned cards to their starter car.
league.setFocus('coda');
while((league.state.cards.coda||0)<UPGRADE_CARDS[0]) finishQuick();
const beforeUpgrade=league.state.credits;
league.upgrade('coda');
assert.equal(league.level('coda'),2);
assert(league.state.credits<beforeUpgrade,'Upgrade must spend earned wallet balance');
const upgradedBalance=league.state.credits;
league=new League(storage);
assert.equal(league.level('coda'),2,'Upgrade must survive reload');
assert.equal(league.state.credits,upgradedBalance,'Upgrade cost must survive reload');
assert(league.owns('borough'),'Earned ownership must survive reload');
steps.push({action:'earned_upgrade_persisted',vehicle:'coda',level:2,
  afterFinishes:finishes,cost:beforeUpgrade-upgradedBalance,balance:upgradedBalance});
const next=league.begin('duel-club','coda');
assert.equal(next.eventId,'duel-club');
assert.equal(next.level,2,'Next event must use the persisted vehicle upgrade');
steps.push({action:'next_event_entered',event:next.eventId,level:next.level,balance:league.state.credits});
console.log(JSON.stringify({status:'passed',scope:'economic_model_only_synthetic_winning_outcomes',
  source,startingBalance,finishesBeforeUpgrade:finishes,duplicateRewardsRejected:true,
  persistenceVerified:true,leagues:LEAGUES.length,steps,
  notValidated:['Android execution','Driving and braking tutorial','UI discovery of focus and upgrade',
    'Race difficulty or reward balance','Physical controls and performance','Play readiness']},null,2));
