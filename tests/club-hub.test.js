import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUES} from '../src/league.js';
import {clubOverview,renderLeague,finishPrize,freeRaceCards} from '../src/league-ui.js';
import {performanceBands,carBand} from '../src/car-progression.js';
import {VEHICLES} from '../src/game-catalog.js';

const fresh=()=>new League({getItem(){return null;},setItem(){}});
const copy=html=>html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('insufficient credit leads to a free race and never offers the paid start',()=>{
  const league=fresh();
  league.transaction(s=>{s.credits=15;});
  for(const selection of [null,'duel-club']){
    const html=renderLeague({league,selection});
    assert.match(html,/Faltan 85 CR/);
    assert.match(html,/data-league-quick/);
    assert.doesNotMatch(html,/data-league-launch=/);
  }
  assert.equal(league.state.credits,15);
});
test('duel rotation is one race, and a paid return never quotes another entry',()=>{
  const league=fresh();
  league.transaction(s=>{s.stats.races=1;});
  const attempt=league.begin('duel-club','coda');
  const before=JSON.stringify(league.state), html=copy(renderLeague({league}));
  assert.ok(html.includes(attempt.trackId));
  assert.match(html,/En curso · Duelo · 1 contra 1/);
  assert.match(html,/Entrada Pagada/);
  assert.equal(clubOverview(league).fee,0);
  assert.match(html,/Continuar competición/);
  assert.doesNotMatch(renderLeague({league,selection:'sport'}),/data-league-launch=/);
  assert.equal(JSON.stringify(league.state),before);
});
test('garage shows all models once in collapsible sections without filter tabs',()=>{
  const league=fresh(), page='collection';
  const collection=renderLeague({league,page});
  const ids=Array.from(collection.matchAll(/data-league-car="([^"]+)"/g),m=>m[1]);
  assert.deepEqual(ids.slice(0,league.state.owned.length).sort(),[...league.state.owned].sort());
  assert.match(collection,/data-pit-fold="Mis coches"/);
  assert.deepEqual(ids.sort(),VEHICLES.map(v=>v.id).sort());
  assert.doesNotMatch(collection,/data-pit-filter|Filtrar coches|Por ganar/);
  assert.match(collection,/data-pit-fold="Standard"/);
  assert.match(collection,/Primera carrera gratis · \+6 cartas/);
  const html=renderLeague({league,page,selection:'car:coda'});
  assert.match(html,/data-league-inspect="coda"/);
  assert.match(html,/data-pit-drive="coda"/);
  assert.match(html,/data-league-quick data-earn-cards="coda" data-pit-drive="coda"/);
  assert.doesNotMatch(html,/Elegir como objetivo|data-economy-focus/);
  league.transaction(s=>{s.cards.borough=10;});
  assert.ok(clubOverview(league).available.some(v=>v.id==='borough'));
  league.unlock('borough');
  assert.ok(!clubOverview(league).available.some(v=>v.id==='borough'));
});
test('licence and cup distinguish progress from the one-time card award',()=>{
  const league=fresh();
  league.state.name='<img onerror=alert()>';
  const route=renderLeague({league,page:'profile'});
  assert.match(route,/data-league-page="license"/);
  const ladder=renderLeague({league,page:'license'});
  assert.match(ladder,/0 \/ 100 XP/);
  assert.doesNotMatch(ladder,/Sube al podio|Ruta de ligas/);
  assert.equal((ladder.match(/data-lic-id="duel-/g)||[]).length,LEAGUES.length);
  assert.match(route,/&lt;img/);
  assert.doesNotMatch(route,/<img onerror/);
  const cup=()=>copy(renderLeague({league,selection:'club'}));
  assert.match(cup(),/Primer podio · Cartas para/);
  assert.doesNotMatch(cup(),/te entrega|abre Sport/);
  league.state.claims['contract-'+league.event('club').gift]=true;
  assert.doesNotMatch(cup(),/Primer podio/);
});

test('first race merges welcome and target cards, then routes to the unlocked car with no debit',()=>{
  const league=fresh();
  const race=()=>{
    const a=league.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,mode:'race'});
    const r=league.settle(a.id,{complete:true,lapTimes:[28],position:1,racers:[]});
    return finishPrize(league,r);
  };
  const one=race();
  assert.match(one.body,/\+6 cartas/);
  assert.match(one.body,/6 \/ 10/);
  assert.match(one.body,/Faltan 4 cartas/);
  assert.equal(one.action,'Otra carrera gratis');
  assert.equal(one.next,null);
  assert.match(race().body,/8 \/ 10/);
  const three=race();
  assert.equal(three.next,'borough');
  assert.equal(three.action,'Ver desbloqueo');
  assert.equal(league.state.credits,600+3*140);
  assert.equal(league.owns('borough'),false);
});
test('a tied duel shows a refund and a new quoted entry instead of claiming victory',()=>{
  const league=fresh();
  const p=finishPrize(league,{eventId:'duel-club',net:0,credits:100,entry:100,position:1,finished:true,rank:null});
  assert.equal(p.title,'Empate');
  assert.match(p.action,/100 CR/);
  assert.match(p.body,/Entrada −100 CR/);
});

test('the grid previews the total including the welcome bonus or the fifth finish box',()=>{
  const league=fresh();
  for(const total of [6,2,2,2,6,2]){
    assert.equal(freeRaceCards(league.state),total);
    assert.equal(clubOverview(league).cards,total);
    const a=league.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,mode:'race'});
    const r=league.settle(a.id,{complete:true,lapTimes:[28],position:2,racers:[]});
    assert.equal(r.cards.reduce((n,c)=>n+c.count,0),total);
  }
});

test('the garage shares a distinct ink palette per performance band, including locked cars',()=>{
  const html=renderLeague({league:fresh(),page:'collection'});
  const palettes=new Set();
  for(const {min} of performanceBands){
    const defs=html.split(`id="garage-ink-${min}"`)[1].split('</linearGradient>')[0];
    palettes.add(defs.match(/stop-color="#[a-f0-9]{6}"/g).join());
  }
  assert.equal(palettes.size,performanceBands.length);
  const cards=html.split('class="pit-entry"').slice(1);
  assert.equal(cards.length,VEHICLES.length);
  for(const card of cards){
    const level=Number(card.match(/class="car-rating"[^>]*><text[^>]*>([0-9]+)/)[1]);
    const band=carBand(level);
    assert.ok(card.includes(`--car-tone:${band.color};--car-ink:url(#garage-ink-${band.min})`));
  }
});

test('garage reveals earned cards without granting workshop ownership before unlock',()=>{
  const league=fresh();
  const view=selection=>renderLeague({league,page:'collection',selection});
  const thumb=id=>view().split('data-league-car="'+id+'"')[1].split('</button>')[0];
  assert.doesNotMatch(thumb('coda'),/data-locked/);
  assert.match(thumb('coda'),/data-foil="pearl"/);
  assert.match(thumb('coda'),/<prl-car-foil /);
  assert.match(thumb('coda'),/class="car-class"[^>]*><text[^>]*>C<\/text><\/svg><svg class="car-rating"[^>]*><text[^>]*>256<\/text>/);
  assert.match(thumb('coda'),/class="card-progress"><svg[\s\S]*data-card-count>0\/8</);
  assert.match(thumb('borough'),/data-locked><prl-car-foil /);
  assert.match(thumb('borough'),/class="pit-car-art" data-locked/);
  assert.match(thumb('borough'),/Bloqueado[\s\S]*class="card-progress">.*garage-icon-lock/);
  assert.doesNotMatch(thumb('coda'),/garage-icon-lock/);
  assert.match(view('car:borough'),/class="pit-car-view" data-locked/);
  league.transaction(s=>{s.cards.borough=10;});
  assert.doesNotMatch(thumb('borough'),/data-locked/);
  assert.match(thumb('borough'),/<prl-car-foil /);
  assert.doesNotMatch(thumb('borough'),/garage-icon-lock/);
  assert.match(view(),/data-economy-unlock="borough"/);
  assert.equal(league.owns('borough'),false);
  assert.match(view('car:borough'),/class="pit-car-view" data-locked/);
  league.unlock('borough');
  assert.doesNotMatch(thumb('borough'),/data-locked/);
  assert.doesNotMatch(view('car:borough'),/class="pit-car-view" data-locked/);
});

test('collection exposes a separate upgrade action only for affordable eligible cars',()=>{
  const league=fresh();
  const view=()=>renderLeague({league,page:'collection',garageFilter:'all'});
  league.transaction(s=>{s.cards.coda=8;s.credits=199;});
  assert.doesNotMatch(view(),/data-economy-upgrade="coda"/);
  league.transaction(s=>{s.credits=200;});
  const html=view();
  assert.match(html,/aria-label="Motor Sport · 8 cartas \+ 200 CR" data-economy-upgrade="coda"/);
  assert.equal(league.state.credits,200);
  league.upgrade('coda');
  assert.doesNotMatch(view(),/data-economy-upgrade="coda"/);
  assert.equal(league.state.credits,0);
});
