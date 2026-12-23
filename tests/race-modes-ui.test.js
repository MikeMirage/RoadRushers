import test from 'node:test';
import assert from 'node:assert/strict';
import {League,eventById} from '../src/league.js';
import {renderLeague,entryProgress} from '../src/league-ui.js';
import {playerCourses} from '../src/course-roster.js';
test('a timed lap shows the next medal instead of an unfinished race after returning',()=>{
  const e=eventById('crono-oasis');
  for(const [i,target] of ['Bronce · 38 s','Plata · 30 s','Oro · 25 s','Mejora tu marca'].entries()){
    const html=entryProgress({state:{medals:{[e.id]:i}}},e);
    assert.ok(html.includes(target));
    assert.doesNotMatch(html,/Carreras completadas/);
  }
});

test('Cronos uses the actual circuit, next goal and the result of the run',()=>{
 const league=new League(null),tracks=playerCourses();
 const screen=()=>renderLeague({league,tracks,page:'chrono'});
 assert.match(screen(),/record-scene[^>]+world-sahara[\s\S]*Bronce · 38 s/);
 const a=league.begin('crono-oasis','coda');
 league.settle(a.id,{complete:true,lapTimes:[28]});
 assert.match(screen(),/Plata · Marca 28.00 s[\s\S]*Oro · 25 s/);
 assert.equal(league.state.credits,950);
});
test('event details have one exit and show net only if an entry fee applies',()=>{
 const league=new League(null);
 for(const selection of ['duel-club','club','club-open','crono-oasis']){
  const html=renderLeague({league,selection});
  assert.equal(html.match(/data-league-back/g)?.length,1);
  assert.equal(html.includes('<th>Neto'),!!league.event(selection).fee);
  assert.doesNotMatch(html,/N\d+ máx/);
 }
});
