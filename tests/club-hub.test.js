import {fundDeck} from './economy-fixtures.js';
import {partOffer} from '../src/car-progression.js';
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
test('garage shows only known models once in collapsible sections without filter tabs',()=>{
  const league=fresh(), page='collection';
  assert.doesNotMatch(renderLeague({league,page}),/data-league-car="borough"/);
  league.transaction(s=>{s.cards.borough=1;});
  const collection=renderLeague({league,page});
  const ids=Array.from(collection.matchAll(/data-league-car="([^"]+)"/g),m=>m[1]);
  assert.equal(ids[0],'borough');
  assert.match(collection,/data-pit-fold="Offroad"/);
  assert.deepEqual(ids.sort(),[...league.state.owned,'borough'].sort());
  assert.doesNotMatch(collection,/data-pit-filter|Filtrar coches|Por ganar/);
  assert.match(collection,/data-pit-fold="En descubrimiento"/);
  assert.doesNotMatch(collection,/Primera carrera gratis · \+6 cartas/);
  const html=renderLeague({league,page,selection:'car:coda'});
  assert.match(html,/data-league-inspect="coda"/);
  assert.match(html,/data-league-quick/);
  assert.doesNotMatch(html,/data-earn-cards=/);
  assert.doesNotMatch(html,/Elegir como objetivo|data-economy-focus/);
  fundDeck(league);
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

test('finish card tracks actual progress, then routes to an affordable car without debiting',()=>{
  const league=fresh();
  const reveal=count=>{
    league.transaction(s=>{s.cards.borough=count;});
    return finishPrize(league,{position:1,credits:140,cards:[{id:'borough',count:2}]});
  };
  const one=reveal(2);
  assert.match(one.body,/\+2 cartas/);
  assert.match(one.body,/2 \/ 240/);
  assert.match(one.body,/238 cartas/);
  assert.equal(one.action,'Otra carrera gratis');
  assert.equal(one.next,null);
  assert.match(reveal(238).body,/238 \/ 240/);
  assert.equal(reveal(240).next,null);
  league.transaction(s=>{s.credits=6000;});
  const ready=reveal(240);
  assert.equal(ready.next,'borough');
  assert.equal(ready.action,'Ver desbloqueo');
  assert.equal(league.state.credits,6000);
  assert.equal(league.owns('borough'),false);
});
test('a tied duel shows a refund and a new quoted entry instead of claiming victory',()=>{
  const league=fresh();
  const p=finishPrize(league,{eventId:'duel-club',net:0,credits:100,entry:100,position:1,finished:true,rank:null});
  assert.equal(p.title,'Empate');
  assert.match(p.action,/100 CR/);
  assert.match(p.body,/Entrada −100 CR/);
});

test('the grid previews base cards and every fifth finish adds a standard pack',()=>{
  const league=fresh();
  for(let i=1;i<=11;i++){
    const total=2,before=league.state.credits,gems=league.state.gems;
    assert.equal(freeRaceCards(league.state),total);
    assert.equal(clubOverview(league).cards,total);
    const a=league.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,mode:'race'});
    const r=league.settle(a.id,{complete:true,lapTimes:[28],position:2,racers:[]});
    const received=r.cards.reduce((n,c)=>n+c.count,0);
    assert.equal(r.pack,i%5===0?'Estándar':undefined);
    if(r.pack)assert.ok(received>total);else assert.equal(received,total);
    assert.equal(league.state.credits,before+r.credits);
    assert.equal(league.state.gems,gems+r.bonusGems);
  }
});

test('the garage shares a distinct ink palette per performance band, including locked cars',()=>{
  const league=fresh();
  league.transaction(s=>{for(const {id} of VEHICLES)s.cards[id]=1;});
  const html=renderLeague({league,page:'collection'});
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
  league.transaction(s=>{s.cards.borough=1;});
  const thumb=id=>view().split('data-league-car="'+id+'"')[1].split('</button>')[0];
  assert.doesNotMatch(thumb('coda'),/data-locked/);
  assert.match(thumb('coda'),/data-foil="pearl"/);
  assert.match(thumb('coda'),/<prl-car-foil /);
  assert.match(thumb('coda'),/class="car-class"[^>]*><text[^>]*>C<\/text><\/svg><svg class="car-rating"[^>]*><text[^>]*>256<\/text>/);
  assert.match(thumb('coda'),/class="card-progress"><svg[\s\S]*data-card-count>0\/15</);
  assert.match(thumb('borough'),/data-locked><prl-car-foil /);
  assert.match(thumb('borough'),/class="pit-car-art" data-locked/);
  assert.match(thumb('borough'),/Bloqueado[\s\S]*class="card-progress">.*garage-icon-lock/);
  assert.doesNotMatch(thumb('coda'),/garage-icon-lock/);
  assert.match(view('car:borough'),/class="pit-car-view" data-locked/);
  fundDeck(league);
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
  const {cards,cost}=partOffer(league.state,'coda',0,1);
  league.transaction(s=>{s.cards.coda=cards;s.credits=cost-1;});
  assert.doesNotMatch(view(),/data-economy-upgrade="coda"/);
  league.transaction(s=>{s.credits=cost;});
  const html=view();
  assert.ok(html.includes(`aria-label="Motor Sport · ${cards} cartas + ${cost} CR" data-economy-upgrade="coda"`));
  assert.equal(league.state.credits,cost);
  league.upgrade('coda');
  assert.doesNotMatch(view(),/data-economy-upgrade="coda"/);
  assert.equal(league.state.credits,0);
});
