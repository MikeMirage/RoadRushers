import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY,LEAGUES} from '../src/league.js';
import {acquisition} from '../src/economy-config.js';
import {openCardPack} from '../src/season.js';
import {nextDrive} from '../src/driver-journey.js';
import {carGoal,renderLeague,finishPrize} from '../src/league-ui.js';
import {renderDriverHome} from '../src/driver-home.js';
import {availableEligibleVehicles} from '../src/vehicle-regulations.js';
import {VEHICLES} from '../src/game-catalog.js';
import {welcomeAction} from '../src/rally-welcome.js';

function fixture(){
  const rows=new Map(),db={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v)};
  let day=24000;
  const load=()=>new League(db,{welcome:true,today:()=>day});
  const l=load();
  for(const action of ['play','play','gift','play','play','motor','enter','play','play','end']){
    if(action==='gift'||action==='end')welcomeAction(l,'play');
    else if(action==='motor')l.fitComponent('fairwind',0,1);
    else settle(l,l.beginWelcome(action));
  }
  for(let i=0;i<2;i++)settle(l,l.begin('duel-club','fairwind'));
  l.unlock('borough');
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

test('multiple full sets can be redeemed immediately with no credits, races or unlocked source league',()=>{
  const {l,load}=fixture();
  l.transaction(s=>{
    s.validFinishes=0;s.stats.races=0;s.credits=0;s.xp=0;
    s.cards.coda=13;s.cards.kafer=10;s.cards.woking=40;s.focus='coda';
  });
  assert.equal(l.available('woking'),false);
  assert.equal(nextDrive(l).ref,'coda');
  assert.match(renderDriverHome(l,{}),/data-mission="unlock"/);
  const collection=renderLeague({league:l,page:'collection'});
  for(const id of ['coda','kafer','woking']){
    assert.ok(collection.includes('data-economy-unlock="'+id+'"'));
    const detail=renderLeague({league:l,selection:'car:'+id});
    assert.ok(detail.includes('data-economy-unlock="'+id+'"'));
    assert.doesNotMatch(detail,/Carreras con premio|para el siguiente coche|Ver requisitos de liga/);
    assert.ok(carGoal(l,id).actionable);
    const prize=finishPrize(l,{cards:[{id,count:2}],credits:0,position:1});
    assert.equal(prize.next,id);
    assert.equal(l.unlock(id).gift,id);
    assert.throws(()=>l.unlock(id),/ya desbloqueado/);
  }
  const again=load();
  assert.equal(again.state.cards.coda,3);
  assert.equal(again.state.cards.kafer,0);
  assert.equal(again.state.cards.woking,0);
  assert.equal(again.state.owned.length,5);
  assert.equal(again.state.credits,0);
  assert.equal(again.state.validFinishes,0);
  assert.deepEqual(again.state.opened,['club']);
  assert.doesNotMatch(renderDriverHome(again,{}),/Carreras con premio|Carreras completadas/);
});
test('one card short blocks a redemption even with many races, and the last pack enables it immediately',()=>{
  const {l,load}=fixture();
  l.transaction(s=>{s.cards.coda=9;s.focus='coda';s.credits=150;s.validFinishes=9999;});
  assert.equal(carGoal(l,'coda').actionable,false);
  assert.match(renderDriverHome(l,{}),/Falta 1 carta/);
  assert.throws(()=>l.unlock('coda'),/Faltan cartas/);
  assert.equal(l.state.cards.coda,9);
  l.transaction(s=>{
    s.validFinishes=0;
    for(const v of VEHICLES)if(v.id!=='coda'&&l.available(v.id))s.cards[v.id]=500;
  });
  const pack=openCardPack(l,'small',l.state.revision);
  assert.deepEqual(pack.cards,[{id:'coda',count:4}]);
  assert.equal(nextDrive(l).ref,'coda');
  l.unlock('coda');
  assert.equal(load().state.cards.coda,3);
  assert.equal(load().state.credits,0);
});
test('all catalogue models redeem at their own card threshold regardless of garage size and rank',()=>{
  const {l}=fixture();
  const remaining=VEHICLES.filter(c=>!l.owns(c.id));
  l.transaction(s=>{
    s.validFinishes=0;s.xp=0;s.credits=0;
    for(const {id} of remaining)s.cards[id]=acquisition(id).cards;
  });
  for(const {id} of remaining){
    assert.equal(carGoal(l,id).actionable,true,id);
    l.unlock(id);
    assert.equal(l.state.cards[id],0);
    assert.equal(l.level(id),1);
  }
  assert.equal(l.state.owned.length,VEHICLES.length);
  assert.equal(l.state.validFinishes,0);
});
test('calendar, trophies and full cup contracts pay cards without granting extra cars',()=>{
  const {l,advance}=fixture();
  l.setFocus('coda');
  for(let i=0;i<7;i++){
    const r=l.claimDaily(l.today());
    if(i===6)assert.deepEqual(r.cards,[{id:'coda',count:8}]);
    advance();
  }
  for(let i=0;i<2;i++)settle(l,l.begin('duel-club','fairwind'));
  assert.deepEqual(l.state.opened,['club','forest']);
  assert.equal(l.claimTrophy('club').cards[0].count,10);
  assert.throws(()=>l.claimTrophy('club'));
  for(let i=0;i<3;i++)settle(l,l.begin('club','fairwind'));
  assert.ok(l.state.cards.apex>=20);
  assert.equal(l.state.owned.length,2);
  const excess=l.state.cards.apex-acquisition('apex').cards;
  l.unlock('apex');
  assert.equal(l.state.cards.apex,excess);
  assert.equal(l.state.owned.length,3);
  assert.doesNotMatch(finishPrize(l,{cards:[{id:'coda',count:2}],credits:0,position:1}).body,/Faltan -/);
});
test('new surplus cards stay in their rarity, preserving existing cards and total award',()=>{
  const {l}=fixture();
  l.transaction(s=>{
    s.cards.borough=235;
    const awards=[];
    l.addCards(s,'borough',8,awards);
    assert.deepEqual(awards,[{id:'borough',count:1},{id:'coda',count:7}]);
    s.cards.borough=500;
    for(const id of ['coda','fairwind','bambino','kafer'])s.cards[id]=500;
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
  delete old.collectionCredit;delete old.earnedTrophyCars;
  old.cards.coda=10;
  old.cards.bambino=10;
  db.setItem(LEAGUE_KEY,JSON.stringify(old));
  const migrated=load();
  assert.equal(migrated.readOnly,false);
  migrated.unlock('coda');
  load().unlock('bambino');
  const again=load();
  assert.equal(again.state.owned.length,4);
  assert.equal(again.state.collectionCredit,undefined);
  assert.equal(again.state.cards.bambino,0);
});
test('saves with an old race credit keep their card trophy and skip the obsolete race counter',()=>{
  const {l,db,load}=fixture();
  const old=structuredClone(l.state);
  old.collectionCredit=0;delete old.earnedTrophyCars;
  old.mastery.club=40;old.cards.coda=10;
  db.setItem(LEAGUE_KEY,JSON.stringify(old));
  const migrated=load();
  assert.ok(migrated.unlock('coda').gift);
  const after=load();
  assert.equal(after.state.collectionCredit,undefined);
  assert.equal(after.claimTrophy('club').cards[0].count,10);
  assert.throws(()=>load().claimTrophy('club'));
});
test('an outstanding trophy from a pre-curve save keeps its original car once',()=>{
  const {l,db,load}=fixture();
  const old=structuredClone(l.state);
  delete old.collectionCredit;delete old.earnedTrophyCars;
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
  l.transaction(s=>{s.cups.sport={podium:true};s.credits=50000;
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
