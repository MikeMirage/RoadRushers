import {legacyWelcome} from '../docs/economy/legacy-welcome.mjs';
import {fundDeck} from './economy-fixtures.js';
import {acquisition,usefulCardsLeft} from '../src/economy-config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY,LEAGUES} from '../src/league.js';
import {nextDrive} from '../src/driver-journey.js';
import {carGoal,renderLeague,finishPrize} from '../src/league-ui.js';
import {renderDriverHome} from '../src/driver-home.js';
import {availableEligibleVehicles} from '../src/vehicle-regulations.js';
import {VEHICLES} from '../src/game-catalog.js';
import {welcomeAction} from '../src/rally-welcome.js';

function fixture(){
  const rows=new Map(),db={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v)};
  let day=24000;
  const load=()=>legacyWelcome(db,{welcome:true,today:()=>day});
  const l=load();
  for(const action of ['play','play','gift','play','play','motor','enter','play','play','end']){
    if(action==='gift'||action==='end')welcomeAction(l,'play');
    else if(action==='motor')l.fitComponent('fairwind',0,1);
    else settle(l,l.beginWelcome(action));
  }
  for(let i=0;i<2;i++)settle(l,l.begin('duel-club','fairwind'));
  fundDeck(l);l.unlock('borough');
  return {l,load,db,advance:()=>day++};
}
function settle(l,a,time=31){
  const racers=Array.from({length:a.count},(_,i)=>({
    id:i?'rival-'+(i-1):'player',isPlayer:!i,finishTime:time+i
  }));
  const result=l.settle(a.id,{complete:true,position:1,racers,lapTimes:Array(a.laps).fill(time)});
  assert.ok(result);
  return result;
}
function sport(l){
  l.transaction(s=>{s.mastery.club=40;s.mastery.forest=60;s.credits=4000;
    s.xp=900;s.cups.club={podium:true};});
}

test('saved cards unlock multiple cars immediately, keeping surplus and charging each listed cost',()=>{
  const {l,load}=fixture();
  l.transaction(s=>{s.cards.coda=acquisition('coda').cards-1;});
  assert.equal(carGoal(l,'coda').actionable,false);
  assert.throws(()=>l.unlock('coda'),/Faltan cartas/);
  l.transaction(s=>{s.cards.coda=acquisition('coda').cards+3;s.cards.kafer=acquisition('kafer').cards;s.credits+=acquisition('coda').cr+acquisition('kafer').cr;s.collectionCredit=0;});
  const again=load();
  const {credits,validFinishes}=again.state;
  assert.equal(carGoal(again,'coda').actionable,true);
  assert.equal(nextDrive(again).kind,'unlock');
  const page=renderLeague({league:again,page:'collection'});
  assert.match(page,/data-economy-unlock="coda"/);
  assert.doesNotMatch(page+renderDriverHome(again,{}),/Carreras con premio|29 carreras/);
  again.unlock('coda');
  assert.throws(()=>again.unlock('coda'),/ya desbloqueado/);
  again.unlock('kafer');
  const saved=load();
  assert.ok(saved.owns('coda')&&saved.owns('kafer'));
  assert.equal(saved.state.cards.coda,3);
  assert.equal(saved.state.cards.kafer,0);
  assert.equal(saved.state.credits,credits-acquisition('coda').cr-acquisition('kafer').cr);
  assert.equal(saved.state.validFinishes,validFinishes);
});
test('calendar, trophies and full cup contracts pay cards without granting extra cars',()=>{
  const {l,advance}=fixture();
  l.transaction(s=>{s.cards.coda=1;});
  for(let i=0;i<7;i++){
    const r=l.claimDaily(l.today());
    if(i===6)assert.equal(r.cards.reduce((n,c)=>n+c.count,0),8);
    advance();
  }
  for(let i=0;i<2;i++)settle(l,l.begin('duel-club','fairwind'));
  assert.deepEqual(l.state.opened,['club','forest']);
  // A nearly complete deck can split the trophy across vehicles.
  l.transaction(s=>{s.cards.fairwind+=usefulCardsLeft(s,'fairwind')-1;});
  const previous=l.random,before={...l.state.cards};
  l.random=()=>0;
  const trophy=l.claimTrophy('club');
  l.random=previous;
  assert.equal(trophy.cards[0].count,1);
  assert.equal(trophy.cards.reduce((total,row)=>total+row.count,0),10);
  for(const {id,count} of trophy.cards)assert.equal(l.state.cards[id]-before[id],count);
  assert.throws(()=>l.claimTrophy('club'));
  for(let i=0;i<3;i++)settle(l,l.begin('club','fairwind'));
  assert.ok(l.state.cards.apex>=20);
  assert.equal(l.state.owned.length,2);
  l.transaction(s=>{s.credits+=acquisition('apex').cr;});l.unlock('apex');
  assert.ok(l.owns('apex'));
  assert.doesNotMatch(finishPrize(l,{cards:[{id:'coda',count:2}],credits:0,position:1}).body,/Faltan -/);
});
test('new surplus cards stay in their rarity, preserving existing cards and total award',()=>{
  const {l}=fixture();
  l.transaction(s=>{
    s.cards.coda=1;s.cards.borough=0;s.cards.borough=usefulCardsLeft(s,'borough')-1;
    const awards=[];
    l.addCards(s,'borough',8,awards);
    assert.deepEqual(awards,[{id:'borough',count:1,discovered:false},{id:'coda',count:7,discovered:false}]);
    s.cards.borough=500;
    for(const v of VEHICLES)if(l.available(v.id,s)&&v.id!=='borough')s.cards[v.id]=100000;
    const extra=[];
    l.addCards(s,'borough',4,extra);
    assert.equal(s.cards.borough,500);
    assert.deepEqual(extra,[{reserve:'series',count:4}]);
    assert.equal(s.reserve.series,4);
  });
});
test('legacy rally saves keep completed decks and migration does not repeat on reload',()=>{
  const {l,db,load}=fixture();
  const old=structuredClone(l.state);
  delete old.collectionCredit;
  delete old.earnedTrophyCars;
  old.balanceVersion='local-2.0';old.credits+=acquisition('coda').cr+acquisition('bambino').cr;
  old.cards.coda=10;
  old.cards.bambino=10;
  db.setItem(LEAGUE_KEY,JSON.stringify(old));
  const migrated=load();
  assert.equal(migrated.readOnly,false);
  migrated.unlock('coda');
  load().unlock('bambino');
  const again=load();
  assert.equal(again.state.owned.length,4);
  assert.ok(again.owns('coda')&&again.owns('bambino'));
});
test('an outstanding trophy from a pre-curve save keeps its original car once',()=>{
  const {l,db,load}=fixture();
  const old=structuredClone(l.state);
  delete old.collectionCredit;
  delete old.earnedTrophyCars;
  old.mastery.club=40;
  db.setItem(LEAGUE_KEY,JSON.stringify(old));
  const migrated=load();
  const receipt=migrated.claimTrophy('club');
  assert.equal(receipt.gift,'coda');
  assert.ok(load().owns('coda'));
  assert.throws(()=>load().claimTrophy('club'));
});
test('loans require sporting access, stay stock, keep local records and resume without a second fee',()=>{
  const {l,load}=fixture();
  l.transaction(s=>{s.mastery.club=40;s.mastery.forest=60;});
  assert.throws(()=>l.begin('duel-mediterranean','sovereign'),/licencia/);
  sport(l);
  assert.equal(l.state.owned.length,2);
  const ref='duel-mediterranean',e=l.event(ref);
  assert.equal(e.stock,'sovereign'); // The starter can now also enter by score.
  assert.match(renderLeague({league:l,selection:ref}),/Préstamo de serie/);
  assert.throws(()=>l.begin(ref,'woking'));
  assert.throws(()=>l.begin('quick','sovereign'));
  assert.throws(()=>l.upgrade('sovereign'));
  const a=l.begin(ref,e.stock);
  assert.equal(a.loan,true);
  assert.equal(a.level,1);
  assert.equal(a.aura,undefined);
  assert.equal(a.components,undefined);
  assert.equal(a.debit,400);
  const reloaded=load();
  assert.equal(reloaded.readOnly,false);
  const b=reloaded.begin(ref,e.stock);
  assert.equal(b.debit,0);
  settle(reloaded,b);
  assert.equal(reloaded.state.credits,4400);
  assert.equal(reloaded.owns('sovereign'),false);
  assert.equal(reloaded.state.mastery.mediterranean,12);
  assert.ok(Object.values(reloaded.state.recordDetails).some(r=>r.vehicleId==='sovereign'&&r.level===1));
});
test('each higher league offers an eligible model and never grants ownership on starting or retiring',()=>{
  const {l}=fixture();
  sport(l);
  l.transaction(s=>{s.xp=96000;s.credits=50000;
    for(const level of LEAGUES)s.mastery[level.id]=level.masteryCap;});
  for(const level of LEAGUES.slice(2)){
    const id='duel-'+level.id,e=l.event(id);
    const loaner=e.stock||e.loaner;
    assert.ok(availableEligibleVehicles(VEHICLES,e.category).some(v=>v.id===loaner));
    const a=l.begin(id,loaner);
    assert.equal(a.level,1);
    assert.ok(a.loan);
    l.retire();
    assert.ok(!l.owns(a.vehicleId));
  }
  assert.equal(l.state.owned.length,2);
});
test('a loan can be chosen beside an owned car, and invalid saved loan IDs fail closed',()=>{
  const {l,load,db}=fixture();
  sport(l);
  l.transaction(s=>{s.owned.push('apex');s.levels.apex=2;});
  const id='duel-mediterranean';
  assert.equal(l.event(id).stock,'sovereign');
  const a=l.begin(id,'apex');
  assert.equal(a.level,2);assert.ok(!a.loan);
  settle(l,a);
  assert.ok(l.begin(id,'sovereign').loan);
  const bad=structuredClone(l.state);
  bad.run.vehicleId='woking';
  db.setItem(LEAGUE_KEY,JSON.stringify(bad));
  assert.equal(load().readOnly,true);
});
