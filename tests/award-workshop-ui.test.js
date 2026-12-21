import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {finishPrize} from '../src/league-ui.js';
import {partPrice} from '../src/garage-price-ui.js';

const offer={car:'fairwind',cost:200,cards:8,label:'Ver motor'};
const receipt={eventId:'quick',position:4,credits:180,xp:40,cards:[{id:'fairwind',count:2}]};
function awarded(){
  const league=new League({getItem(){return null;},setItem(){}});
  league.state.owned.push('fairwind');
  league.state.credits=240;
  league.state.cards.fairwind=12;
  return league;
}

test('an earned workshop preview shows the real stock separately from the price and spends nothing',()=>{
  const league=awarded(),before=structuredClone(league.state);
  const {body,shopInCard,next}=finishPrize(league,receipt,offer);
  assert.equal(shopInCard,true);
  assert.equal(next,offer.car);
  assert.match(body,/<section class="pit-award">[^]*class="prize-model"[^]*Silver S15[^]*class="celebration-card-count">\+2 cartas</);
  assert.match(body,/class="car-meter"[^]*12 acumuladas[^]*<button type="button" data-week-shop="fairwind"[^]*Vista previa[^]*Motor Sport[^]*<\/button>[^]*<\/section>/);
  assert.ok(body.includes(partPrice(8,200)));
  assert.equal(body.match(/<button /g)?.length,1);
  assert.doesNotMatch(body,/8 \/ 8|cartas más para mejoras|data-economy-|data-fit-/);
  assert.deepEqual(league.state,before);
});

test('merged awards prioritise the matching preview and preserve the other car and reserve',()=>{
  const league=awarded();
  league.state.cards.borough=10;
  const cards=[{id:'borough',count:4},{id:'fairwind',count:1},{reserve:'p1',count:2},{id:'fairwind',count:1}];
  const {body,next}=finishPrize(league,{...receipt,cards},offer);
  assert.equal(next,offer.car);
  assert.equal(body.match(/data-week-shop=/g)?.length,1);
  assert.equal(body.match(/class="pit-award"/g)?.length,2);
  assert.match(body,/Silver S15[^]*\+2 cartas[^]*<\/button>[^]*Borough K[^]*\+4 cartas[^]*Listo para desbloquear[^]*\+2 cartas en reserva/);
});

test('no valid matching offer leaves the ordinary reward cards untouched',()=>{
  const league=awarded();
  const ordinary=finishPrize(league,receipt);
  assert.match(ordinary.body,/Motor Sport · 8 cartas \+ 200 CR/);
  assert.doesNotMatch(ordinary.body,/data-week-shop/);
  for(const changes of [{car:'coda'},{cost:199},{cards:7}]){
    assert.deepEqual(finishPrize(league,receipt,{...offer,...changes}),ordinary);
  }
  const other={...receipt,cards:[{id:'borough',count:2}]};
  assert.deepEqual(finishPrize(league,other,offer),finishPrize(league,other));
  league.state.run={eventId:'club',vehicleId:'fairwind'};
  assert.deepEqual(finishPrize(league,receipt,offer),finishPrize(league,receipt));
  league.state.run=null;
  league.state.credits=199;
  assert.deepEqual(finishPrize(league,receipt,offer),finishPrize(league,receipt));
  league.state.credits=240;
  league.state.cards.fairwind=7;
  assert.deepEqual(finishPrize(league,receipt,offer),finishPrize(league,receipt));
  league.state.cards.borough=10;
  assert.deepEqual(finishPrize(league,other,{...offer,car:'borough',cost:0,cards:10}),finishPrize(league,other));
});
