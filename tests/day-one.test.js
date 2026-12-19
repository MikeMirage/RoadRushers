import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {freeGrid,nextDrive,nextLesson,starterMotor} from '../src/driver-journey.js';
import {renderDriverHome,motorCard} from '../src/driver-home.js';
import {readDrivingInput} from '../src/input.js';

function profile(){
  const data=new Map();
  return ()=>new League({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)});
}
function last(l,a){
  const result={complete:true,position:a.count,lapTimes:[42],
    racers:Array.from({length:a.count},(_,i)=>({id:String(i),finishTime:42-a.count+1+i,isPlayer:i===a.count-1}))};
  const receipt=l.settle(a.id,result);
  assert.ok(receipt.eligible);
  assert.equal(l.settle(a.id,result),null);
  return receipt;
}
test('touch rehearsal only finishes after turning, braking and releasing',()=>{
  const input=(...zones)=>readDrivingInput(new Set(),new Map(zones.entries()));
  assert.equal(nextLesson('turn',input(-1,1)),'turn');
  assert.equal(nextLesson('turn',input(1)),'brake');
  assert.equal(nextLesson('brake',input(-1)),'brake');
  assert.equal(nextLesson('brake',input(-1,1)),'release');
  assert.equal(nextLesson('release',input(1)),'release');
  assert.equal(nextLesson('release',input()),'done');
});
for(const paid of [false,true])test('day one, last place and reloads, '+(paid?'two duels':'all free'),()=>{
  const load=profile();
  let l=load();
  assert.match(renderDriverHome(l,{}),/Empezar a correr gratis/);
  for(const cards of [6,8,10]){
    const a=l.begin('quick','coda',freeGrid('coda'));
    assert.equal(a.debit,0);
    assert.equal(last(l,a).credits,80);
    l=load();
    assert.equal(l.state.cards.borough,cards);
    assert.equal(nextDrive(l).kind,cards===10?'unlock':'collect');
  }
  l.unlock('borough');
  assert.match(motorCard(l),/data-motor-target/);
  assert.equal(l.state.focus,'borough');
  l.setFocus('coda');
  for(let n=0;n<2;n++){
    const a=paid?l.begin('duel-club','coda'):l.begin('quick','borough',freeGrid('borough'));
    last(l,a);
    l=load();
  }
  assert.equal(starterMotor(l).kind,'upgrade');
  assert.equal(l.state.cards.coda,8);
  l.upgrade('coda');
  l=load();
  assert.equal(l.state.credits,paid?440:800);
  assert.equal(l.level('coda'),2);
  assert.equal(starterMotor(l),null);
  assert.equal(nextDrive(l).ref,'duel-club');
});
test('a saved entry wins over onboarding, and a rematch needs a fresh quote',()=>{
  const load=profile(),l=load(),id='duel-club';
  const original=l.quote(id,'coda');
  l.begin(id,'coda',{quoteRevision:original.revision});
  const resumed=load();
  assert.equal(nextDrive(resumed).kind,'event');
  assert.equal(nextDrive(resumed).fee,0);
  const a=resumed.begin(id,'coda',{quoteRevision:resumed.quote(id,'coda').revision});
  assert.equal(a.debit,0);
  last(resumed,a);
  assert.throws(()=>resumed.begin(id,'coda',{quoteRevision:original.revision}));
  assert.equal(resumed.quote(id,'coda').fee,100);
  assert.equal(load().state.credits,500);
});
