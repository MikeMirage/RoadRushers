import {League,EVENTS} from '../src/league.js';
import {renderLeague} from '../src/league-ui.js';
import {playerCourses} from '../src/course-roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { TIME_ATTACK_EVENTS } from '../src/time-attack.js';
import { renderTimeAttackResult, timeAttackSplitLabel } from '../src/time-attack-ui.js';
import { deriveTimeAttackJourney, journeyTransition } from '../src/time-attack-journey.js';
import { TIME_ATTACK_GATES } from '../src/time-attack-splits.js';

const event=TIME_ATTACK_EVENTS.find(item=>item.id==='ta-puerto-v1');
test('Cronos shows current courses, saved medal, best time and next objective',()=>{
  const league=new League(null);
  league.state.medals['crono-oasis']=2;
  league.state.recordDetails.example={chrono:'crono-oasis',time:39.25};
  const html=renderLeague({league,tracks:playerCourses(),page:'chrono'});
  for(const e of EVENTS.filter(e=>e.chrono))assert.ok(html.includes('data-league-event="'+e.id+'"'));
  assert.match(html,/Plata · Marca 39.25 s[\s\S]*Oro ·/);
  assert.doesNotMatch(html,/undefined|NaN|data-time-attack-select/);
});
test('result explains actual medal, next objective, previous PB and persistence failure',()=>{
  const html=renderTimeAttackResult({event,time:39.25,receipt:{medal:2,newRecord:true,previousBest:40.1,bestTime:39.25,nextMedal:{medal:3,name:'Oro',target:31}},saved:false});
  assert.match(html,/Medalla de plata/);assert.match(html,/Oro · 0:31.00/);
  assert.match(html,/−0.85 s respecto a tu récord anterior/);
  assert.match(html,/No se ha podido guardar/);
  assert.match(html,/data-time-attack-result="retry"/);
  assert.match(html,/data-time-attack-result="tracks"/);
  assert.doesNotMatch(html,/undefined|NaN/);
});
test('invalid attempts show no earned medal and explain why without injecting markup',()=>{
  const html=renderTimeAttackResult({event,time:12,valid:false,reason:'Reglas <alteradas>',receipt:{medal:3,newRecord:true}});
  assert.match(html,/Vuelve a intentarlo/);assert.match(html,/Reglas &lt;alteradas&gt;/);
  assert.doesNotMatch(html,/Medalla de oro|Tu nueva mejor vuelta|<alteradas>/);
});
test('checkpoint delta communicates lead and deficit rather than elapsed time',()=>{
  assert.equal(timeAttackSplitLabel(null),'PRIMERA VUELTA · CREA TU FANTASMA');
  assert.equal(timeAttackSplitLabel(null,{hasReference:true}),'PERSIGUE TU RÉCORD · PARCIAL 1/8');
  assert.equal(timeAttackSplitLabel({index:2,time:10,delta:-.12,finished:false}),'PARCIAL 2/8 · −0.12 s');
  assert.equal(timeAttackSplitLabel({index:8,time:32,delta:.45,finished:true}),'META · +0.45 s');
});

const journeyFor=records=>deriveTimeAttackJourney({events:TIME_ATTACK_EVENTS,records});
test('first valid finish without a medal advances Carrera and puts next course before retry',()=>{
  const first=TIME_ATTACK_EVENTS[0],before=journeyFor({}),time=first.medals.bronze+20;
  const journey=journeyFor({[first.id]:{bestTime:time,medal:0}}),transition=journeyTransition(before,journey);
  const nextEvent=TIME_ATTACK_EVENTS.find(item=>item.id===transition.nextObjective.eventId);
  const html=renderTimeAttackResult({event:first,time,receipt:{newRecord:true,bestTime:time,medal:0},journey,transition,nextEvent});
  assert.match(html,/Objetivo cumplido/);assert.match(html,/1 \/ 6 pistas completadas/);
  assert.match(html,/Primera vuelta válida/);assert.match(html,/0 \/ 18 puntos de medalla/);
  assert.match(html,/data-time-attack-result="next"/);
  assert(html.indexOf('data-time-attack-result="next"')<html.indexOf('data-time-attack-result="retry"'));
  assert.doesNotMatch(html,/Medalla de| CR\b| XP\b|desbloqueado/i);
});

test('new recognition is the actual completed school milestone with no synthetic rewards',()=>{
  const records=Object.fromEntries(TIME_ATTACK_EVENTS.slice(0,2).map(item=>[item.id,{bestTime:item.medals.bronze+20,medal:0}]));
  const before=journeyFor(records),third=TIME_ATTACK_EVENTS[2],time=third.medals.bronze+20;
  records[third.id]={bestTime:time,medal:0};
  const journey=journeyFor(records),transition=journeyTransition(before,journey);
  const html=renderTimeAttackResult({event:third,time,receipt:{bestTime:time,medal:0},journey,transition,nextEvent:TIME_ATTACK_EVENTS[3]});
  assert.match(html,/Crono · Escuela/);assert.match(html,/3 \/ 6 pistas completadas/);
  assert.match(html,/data-time-attack-result="next"/);assert.doesNotMatch(html,/ CR\b| XP\b|coche desbloqueado/i);
});

test('invalid result ignores even supplied fake progress, milestones and next target',()=>{
  const first=TIME_ATTACK_EVENTS[0],before=journeyFor({}),journey=journeyFor({[first.id]:{bestTime:first.medals.gold,medal:3}});
  const transition={...journeyTransition(before,journey),newMilestones:[{name:'Premio falso',description:'Falso'}]};
  const html=renderTimeAttackResult({event:first,time:1,valid:false,receipt:{newRecord:true,medal:3},journey,transition,nextEvent:TIME_ATTACK_EVENTS[1],saved:false});
  assert.doesNotMatch(html,/data-time-attack-result="next"|Premio falso|Objetivo cumplido|pistas completadas|Medalla de oro|No se ha podido guardar/);
  assert.match(html,/Tu progreso de Crono no avanza/);assert.match(html,/data-time-attack-result="retry"/);
});

test('same-course next medal offers one retry action and an explicit target',()=>{
  const records=Object.fromEntries(TIME_ATTACK_EVENTS.map(item=>[item.id,{bestTime:item.medals.gold,medal:3}])),first=TIME_ATTACK_EVENTS[0];
  records[first.id]={bestTime:first.medals.bronze+5,medal:0};const before=journeyFor(records);
  records[first.id]={bestTime:first.medals.bronze,medal:1};const journey=journeyFor(records),transition=journeyTransition(before,journey);
  const html=renderTimeAttackResult({event:first,time:first.medals.bronze,receipt:{bestTime:first.medals.bronze,medal:1},journey,transition,nextEvent:first});
  assert.equal(transition.nextObjective.eventId,first.id);assert.match(html,/Reintentar · busca plata/);
  assert.match(html,/plata · 0:29.00/);assert.doesNotMatch(html,/data-time-attack-result="next"/);
});

test('all gold completion honestly ends the route with optional personal improvement',()=>{
  const records=Object.fromEntries(TIME_ATTACK_EVENTS.map(item=>[item.id,{bestTime:item.medals.gold,medal:3}])),last=TIME_ATTACK_EVENTS.at(-1);
  records[last.id]={bestTime:last.medals.silver,medal:2};const before=journeyFor(records);
  records[last.id]={bestTime:last.medals.gold,medal:3};const journey=journeyFor(records),transition=journeyTransition(before,journey);
  const html=renderTimeAttackResult({event:last,time:last.medals.gold,receipt:{bestTime:last.medals.gold,medal:3},journey,transition,nextEvent:TIME_ATTACK_EVENTS[0]});
  assert.match(html,/Crono · Oro/);assert.match(html,/Mejorar tus marcas es opcional/);
  assert.doesNotMatch(html,/data-time-attack-result="next"/);assert.match(html,/data-time-attack-result="retry"/);
});

test('unfulfilled or mismatching objectives cannot produce a Next button',()=>{
  const first=TIME_ATTACK_EVENTS[0],journey=journeyFor({});
  const base={event:first,time:60,receipt:{bestTime:60},journey,nextEvent:TIME_ATTACK_EVENTS[2]};
  for(const transition of [{objectiveCompleted:false,nextObjective:{eventId:TIME_ATTACK_EVENTS[2].id,kind:'finish'}},{objectiveCompleted:true,nextObjective:{eventId:TIME_ATTACK_EVENTS[1].id,kind:'finish'}}]){
    const html=renderTimeAttackResult({...base,transition});assert.doesNotMatch(html,/data-time-attack-result="next"/);assert.match(html,/data-time-attack-result="retry"/);
  }
});

function lap(times) {
  return {version: 1, contextKey: 'same-track', gates: [...TIME_ATTACK_GATES], times, duration: times.at(-1)};
}

test('a PB compares sector durations with the pre-run ghost, not cumulative gaps or the newly saved record', () => {
  const reference = lap([5, 10, 15, 20, 25, 30, 35, 40]);
  const splits = lap([5.3, 10.4, 15.5, 20.25, 25.25, 30.25, 35.25, 39.5]);
  const html = renderTimeAttackResult({event, time: splits.duration, splits, reference, referenceKind: 'personal',
    receipt: {newRecord: true, previousBest: reference.duration, bestTime: splits.duration, medal: 2, splits}});
  assert.match(html, /Nuevo récord personal/);
  assert.match(html, /Tu récord anterior · 0:40.00/);
  assert.match(html, /−0.50 s/);
  assert.match(html, /Perdiste <strong>0.30 s<\/strong> en el <strong>sector 1<\/strong>/);
  assert.match(html, /Sector 8, −0.75 s/);
  assert.equal((html.match(/scope="row"/g) || []).length, 8);
});

test('first marks use an explicit bronze reference and earned cosmetic reward, never a fabricated PB', () => {
  const reference = lap([8, 16, 24, 32, 40, 48, 56, event.medals.bronze]);
  const splits = lap([8, 16, 24, 32, 38, 46, 54, 60]);
  const html = renderTimeAttackResult({event, time: 60, splits, reference, referenceKind: 'bronze',
    receipt: {newRecord: true, medal: 1}, unlockedPaints: ['coral','sun','Azul <hielo>'],
    journey:{completedCount:1,courses:[event],rank:{name:'Debutante'},milestones:[],medalPoints:1,maxMedalPoints:3}});
  assert.match(html, /Guía de bronce · 1:02.00/);
  assert.match(html, /Ganaste <strong>2.00 s<\/strong> en el <strong>sector 5<\/strong>/);
  assert.match(html, /Nueva pintura · Coral/);
  assert.match(html, /data-equip-finish="coral"/);
  assert.doesNotMatch(html, /data-equip-finish="sun"|Azul/);
  assert.doesNotMatch(html, /récord anterior|Rival|<hielo>/);
});

test('rival analysis is separate from PB and rejects invalid, stale or mismatched sector data', () => {
  const splits = lap([5, 10, 15, 20, 25, 30, 35, 40]);
  const reference = lap([5, 10, 15, 20, 25, 30, 35, 39]);
  const base = {event, time: 40, splits, reference, referenceKind: 'rival', receipt: {previousBest: 41, newRecord: true}};
  const html = renderTimeAttackResult(base);
  assert.match(html, /Rival · 0:39.00/);
  assert.match(html, /−1.00 s respecto a tu récord anterior/);
  assert.match(html, /Sector 8, \+1.00 s/);
  for (const patch of [{reference: null}, {time: 35}, {referenceKind: 'personal'}, {referenceKind: 'bronze'},
    {reference: {...reference, contextKey: 'different-track'}}, {splits: lap([5, 4, 12, 20, 25, 30, 35, 40])},
    {valid: false, unlockedPaints: ['coral']}]) {
    assert.doesNotMatch(renderTimeAttackResult({...base, ...patch}), /Ver tiempos por sector|Nueva pintura|Rival ·|NaN/);
  }
});

test('time trial keeps exit next to the main action for both retry and continue',()=>{
  const nextEvent=TIME_ATTACK_EVENTS.find(e=>e.id!==event.id);
  const transition={objectiveCompleted:true,nextObjective:{kind:'finish',eventId:nextEvent.id}};
  for(const [args,exit,action] of [[{valid:false},'home','retry'],[{transition,nextEvent},'home','next']]){
    const html=renderTimeAttackResult({event,time:39.25,receipt:{medal:2},...args});
    const actions=html.split('class="race-actions">')[1].split('</div>')[0];
    assert.deepEqual([...actions.matchAll(/data-time-attack-result="(\w+)"/g)].map(m=>m[1]),[exit,action]);
    assert.doesNotMatch(html,/mi primer coche/);
    assert.equal(html.match(/data-time-attack-result="home" aria-label="Salir a Carrera"/g)?.length,1);
    assert.match(html,/data-time-attack-result="tracks"/);
  }
});
