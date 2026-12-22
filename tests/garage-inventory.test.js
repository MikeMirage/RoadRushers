import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {renderLeague} from '../src/league-ui.js';
import {garageIcon} from '../src/garage-icons.js';
import {partPrice,cardChange,partState} from '../src/garage-price-ui.js';

test('each model keeps a card balance even when the meter is replaced by an purchase action or a missing credit',()=>{
  const league=new League({getItem(){return null;},setItem(){}}),s=league.state;
  s.cards.coda=23;s.levels.coda=2;s.credits=6000;
  s.cards.borough=241;s.cards.woking=7;
  const view=()=>renderLeague({league,page:'collection'});
  const row=id=>view().split('data-league-car="'+id+'"')[1].split('class="pit-star"')[0];
  assert.equal((view().match(/data-card-count/g)||[]).length,4);
  assert.doesNotMatch(view(),/data-league-car="volt"/);
  assert.match(row('coda'),/data-card-count>23 cartas</);
  assert.match(row('coda'),/aria-label="Transmisión Corta · 13 cartas \+ 356 CR"/);
  assert.match(row('borough'),/data-card-count>241 cartas</);
  assert.match(row('borough'),/data-economy-unlock/);
  assert.match(row('woking'),/data-card-count>7\/5600</);
  s.credits=355;
  assert.match(row('coda'),/data-card-count>23 cartas</);
  assert.match(row('coda'),/Falta 1 CR/);
  assert.doesNotMatch(row('coda'),/data-economy-upgrade/);
  s.credits=6000;
  league.fitComponent('coda',1,1);
  assert.match(row('coda'),/data-card-count>10 cartas</);
  assert.equal(league.state.cards.coda,10);
});

test('prices distinguish inventory, cost, missing resources and the balance after fitting',()=>{
  assert.match(partPrice(16,500),/aria-label="16 cartas".*aria-label="500 créditos"/);
  assert.match(cardChange(23,16,0),/Tienes 23 cartas. Quedarán 7 cartas/);
  assert.match(cardChange(2,8,160),/Faltan .*aria-label="6 cartas".*aria-label="160 créditos"/);
  assert.match(partState('installed'),/aria-label="Instalado"/);
  assert.match(partState('owned'),/aria-label="En propiedad"/);
  for(const key of ['card','coin','owned','installed','lock','upgrade','race','arrow','speed','force','grip','steer','braking','dry','rain','loose']){
    const svg=garageIcon(key,16);
    assert.match(svg,/width="16" height="16".*aria-hidden="true"/);
    assert.doesNotMatch(svg,/\sid=|href=|<script/);
  }
});
