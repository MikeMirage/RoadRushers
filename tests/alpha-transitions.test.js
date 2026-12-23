import test from 'node:test';
import assert from 'node:assert/strict';
import {profileChanged,raceEvents} from '../web/beta/game-events.js';
import {seasonProgress,seasonDayMadrid} from '../src/season.js';
import {League} from '../src/league.js';

test('Alpha events only record new awards, progress and claimed milestones',()=>{
  const rows=[],events={enabled:true,track:(...row)=>rows.push(row)};
  const read=s=>seasonProgress(s,seasonDayMadrid(new Date('2026-12-25T10:00:00Z')));
  const base={owned:[]},first={owned:['fairwind'],welcome:{starter:'fairwind',step:'gift'},
    season:{id:read(base).id,races:1,claimed:[]}};
  const claimed={...first,season:{...first.season,claimed:[0]}};
  profileChanged(events,base,first,read);
  profileChanged(events,first,claimed,read);
  profileChanged(events,claimed,claimed,read);
  events.enabled=false;
  profileChanged(events,base,first,read);
  assert.deepEqual(rows,[['welcome_car',{car:'fairwind'}],
    ['pass_progress',{season:1,races:1,tier:0}],['pass_claim',{season:1,races:1,tier:1}]]);
});

test('Interrupted attempts and replays never count as additional finishes',()=>{
  const rows=[],events={enabled:true,track:(...row)=>rows.push(row)},r=raceEvents(events);
  r.start('a','car','free');r.clear();r.finish(60);
  r.start('b','silver','cup');r.finish(40.0124,2);r.finish(40.0124,2);
  assert.deepEqual(rows.map(([kind])=>kind),['race_start','race_start','race_finish']);
  assert.deepEqual(rows[2][1],{track:'b',car:'silver',mode:'cup',ms:40012,position:2});
});
test('Metrics cannot interrupt a saved transaction or emit a failed one',()=>{
  const db=new Map();
  let called=0,fail=false;
  const league=new League({getItem:k=>db.get(k)??null,setItem:(k,v)=>{if(fail)throw Error();db.set(k,v);},
    profileChanged:()=>{called++;throw Error('offline');}});
  called=0;
  league.transaction(s=>s.credits++);
  assert.equal(called,1);
  fail=true;
  assert.throws(()=>league.transaction(s=>s.credits++,{purchase:true}));
  assert.equal(called,1);
});
