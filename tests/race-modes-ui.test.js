import test from 'node:test';
import assert from 'node:assert/strict';
import { renderJourneyHub } from '../src/time-attack-journey-ui.js';
import { eventById } from '../src/league.js';
import { entryProgress } from '../src/league-ui.js';

const modes=(club,flat=false)=>renderJourneyHub({view:'modes',journey:{},club,flat});
function choice(html,attr){
  const buttons=html.match(/<button\b[^]*?<\/button>/g).filter(button=>button.includes(attr));
  assert.equal(buttons.length,1,attr);
  return buttons[0].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
}

test('mode choices keep the prize preview, entry risk, stage points and time targets distinct',()=>{
  const html=modes({level:{name:'Mundial'},fee:4500,prizes:[1575,1238,1013,900],cards:6});
  assert.match(choice(html,'data-league-quick'),/Carrera rápida .*1 vuelta gratis .*3 rivales · 900–1575 CR \+ 6 cartas/);
  assert.match(choice(html,'data-league-page="home"'),/Duelo de liga .*Arriesgas 4500 CR .*1 contra 1 · Dominio de Mundial/);
  assert.match(choice(html,'data-league-page="events"'),/Por puntos .*Copa gratis · Torneo con entrada/);
  const chrono=choice(html,'data-journey-nav="trials"');
  assert.match(chrono,/Crono .*Gratis .*Tiempo objetivo · CR por medalla/);
  assert.doesNotMatch(chrono,/prestado|préstamo|de serie/i);
});

test('a timed lap shows the next medal instead of an unfinished race after returning',()=>{
  const e=eventById('crono-oasis');
  for(const [i,target] of ['Bronce · 38 s','Plata · 30 s','Oro · 25 s','Mejora tu marca'].entries()){
    const html=entryProgress({state:{medals:{[e.id]:i}}},e);
    assert.ok(html.includes(target));
    assert.doesNotMatch(html,/Carreras completadas/);
  }
});

test('a saved entry shows its own phase and fee without selling a second league entry',()=>{
  const resume=(id,run,fee=0)=>choice(modes({level:{name:'Club',fee:100},event:eventById(id),run,fee}),'data-league-page="home"');
  assert.match(resume('club-open',{qualifying:true,stage:1}),/Continuar Gratis Club Open · Corte 2\/2/);
  assert.match(resume('club-open',{stage:0},300),/Continuar 300 CR Club Open · Manga 1\/3/);
  assert.match(resume('club-open',{stage:1,paid:true}),/Continuar Entrada pagada Club Open · Manga 2\/3/);
  assert.match(resume('club',{stage:1,paid:true}),/Continuar Gratis Copa de iniciación · Manga 2\/3/);
  assert.match(resume('duel-club',{stage:0,paid:true}),/Continuar Entrada pagada Duelo · Club$/);
});

test('training, custom rules, editor and profile actions still have exactly one destination',()=>{
  const html=modes();
  assert.match(choice(html,'data-league-practice'),/Sin premios/);
  assert.match(choice(html,'data-custom-race'),/Premios según tus reglas/);
  assert.match(choice(html,'data-play-action="kit"'),/Editor de pistas/);
  assert.match(choice(html,'data-league-page="profile"'),/licencias/);
  assert.match(choice(html,'data-league-page="rankings"'),/Marcas/);
  assert.doesNotMatch(modes({},true),/data-play-action="kit"/);
});

test('the current competition name only contributes escaped text',()=>{
  const html=modes({run:{stage:0},event:{kind:'cup',name:'<img src=x onerror="run()">',tracks:['a']},fee:0});
  assert.match(html,/&lt;img src=x onerror=&quot;run\(\)&quot;&gt;/);
  assert.doesNotMatch(html,/<img src=x/);
});
