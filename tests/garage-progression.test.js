import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY,LEAGUES} from '../src/league.js';
import {garageProgress} from '../src/economy-config.js';
import {nextDrive,freeGrid} from '../src/driver-journey.js';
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

test('a full deck is retained until the next garage milestone and one arrival consumes one slot',()=>{
  const {l,load}=fixture();
  l.transaction(s=>{s.cards.coda=10;s.cards.kafer=10;});
  assert.equal(garageProgress(l.state).count,9);
  assert.equal(garageProgress(l.state).remaining,29);
  assert.equal(carGoal(l,'coda').actionable,false);
  assert.throws(()=>l.unlock('coda'),/29 carreras/);
  assert.equal(l.state.cards.coda,10);
  assert.match(renderLeague({league:l,selection:'car:coda'}),/29 carreras/);
  assert.match(renderDriverHome(l,{}),/Carreras con premio/);
  assert.doesNotMatch(renderLeague({league:l,selection:'car:coda'}),/data-economy-unlock/);
  for(const mode of ['practice','race']){
    const a=l.begin('quick','fairwind',{...freeGrid('fairwind'),mode,laps:2});
    settle(l,a);
  }
  assert.equal(garageProgress(l.state).count,9);
  for(let i=0;i<28;i++)settle(l,l.begin('quick','fairwind',freeGrid('fairwind')));
  assert.throws(()=>l.unlock('coda'),/1 carrera/);
  const a=l.begin('quick','fairwind',freeGrid('fairwind'));
  settle(l,a);
  assert.equal(l.settle(a.id,{complete:true,lapTimes:[28]}),null);
  const again=load();
  assert.equal(carGoal(again,'coda').actionable,true);
  assert.equal(nextDrive(again).kind,'unlock');
  const before=again.state.credits;
  again.unlock('coda');
  assert.equal(again.state.credits,before);
  assert.equal(garageProgress(again.state).remaining,55);
  assert.throws(()=>again.unlock('kafer'),/55 carreras/);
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
  assert.throws(()=>l.unlock('apex'),/carreras/);
  assert.equal(l.state.owned.length,2);
  assert.equal(garageProgress(l.state).count,14);
  assert.doesNotMatch(finishPrize(l,{cards:[{id:'coda',count:2}],credits:0,position:1}).body,/Faltan -/);
});
test('new surplus cards stay in their rarity, preserving existing cards and total award',()=>{
  const {l}=fixture();
  l.transaction(s=>{
    s.cards.borough=103;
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
  delete old.collectionCredit;
  old.cards.coda=10;
  old.cards.bambino=10;
  db.setItem(LEAGUE_KEY,JSON.stringify(old));
  const migrated=load();
  assert.equal(migrated.readOnly,false);
  migrated.unlock('coda');
  load().unlock('bambino');
  const again=load();
  assert.equal(again.state.owned.length,4);
  assert.equal(garageProgress(again.state).count,9);
  assert.equal(garageProgress(again.state).remaining,73);
});
test('an outstanding trophy from a pre-curve save keeps its original car once',()=>{
  const {l,db,load}=fixture();
  const old=structuredClone(l.state);
  delete old.collectionCredit;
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
