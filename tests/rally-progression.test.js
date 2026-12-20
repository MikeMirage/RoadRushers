import test from 'node:test';
import assert from 'node:assert/strict';
import {playerCourses,rallyIds,isRallyCourse} from '../src/course-roster.js';
import {stageType} from '../src/rally-stage.js';
import {FREE_TRACKS,LEAGUES,usefulCardsLeft} from '../src/economy-config.js';
import {EVENTS,League} from '../src/league.js';
import {welcomeRounds} from '../src/rally-welcome.js';
import {calendarFor} from '../src/club-calendar.js';
import {renderLeague} from '../src/league-ui.js';
import {resolvePlayground} from '../src/playground.js';
import {VEHICLES} from '../src/game-catalog.js';

function driver(){
 const db=new Map();
 const l=new League({getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)});
 l.transaction(s=>{
  s.xp=1000;s.cups.sport={podium:true};s.credits=100000;
  s.opened=LEAGUES.map(row=>row.id);s.owned=VEHICLES.map(v=>v.id);
 });
 return l;
}
const calendar=['world-sahara','sahara-palmeral','sahara-macizo','sahara-cumbre',
 'world-norway','norway-cascade','norway-eight','norway-sunrise','sweden-skog','sweden-mill',
 'fuji-lake','fuji-pass','fuji-train','brasil-costa','brasil-quedas','brasil-lama'];

const approved=[...calendar,'iceland-arenas','iceland-valle','iceland-lava','iceland-aurora',
 'mallorca-palma','mallorca-tramuntana','mallorca-formentor'];

test('free play adds four Iceland and three Mallorca rallies while the sixteen existing calendar routes stay intact',()=>{
 const l=driver();
 assert.deepEqual(rallyIds,approved);
 assert.deepEqual(FREE_TRACKS,approved);
 const routes=playerCourses();
 for(const t of routes){
  assert.ok(['sand','forest','snow'].includes(stageType(t)),t.id);
  assert.ok(!t.savedEditor&&!t.pro&&!t.editorDocument);
  const race=resolvePlayground({trackId:t.id,mode:'race',width:'original'},routes);
  assert.equal(race.settings.track.id,t.id);
  assert.ok(!race.error);
 }
 const stages=EVENTS.flatMap(e=>[...e.tracks,...(e.qualifiers||[])]);
 assert.deepEqual(new Set(stages),new Set(calendar));
 for(const e of LEAGUES)assert.ok(e.tracks.every(isRallyCourse));
 for(const round of Object.values(welcomeRounds))assert.ok(isRallyCourse(round.trackId));
 for(let day=1;day<=31;day++)assert.ok(isRallyCourse(calendarFor(l.state,day).invitation.trackId));
 const draft={id:'world-sahara',savedEditor:true,name:'Editor'};
 assert.equal(playerCourses([draft]).length,0);
 assert.notEqual(playerCourses([...routes,draft])[0].name,draft.name);
 const snapshot=structuredClone(l.state);
 for(const trackId of ['puerto','gp-monza-compact-v1','prl-lombardia-v1','world-woodland','saved-custom','custom']){
  assert.throws(()=>l.begin('quick','coda',{trackId}),/rally/);
 }
 assert.deepEqual(l.state,snapshot);
});

test('play every heat, qualifier and league draw using the game transaction path',()=>{
 for(const e of EVENTS){
  const l=driver();
  const id=e.loaner||({p1:'coda',p2:'apex',p3:'woking'})[e.category]||'coda';
  let fees=0;
  for(const trackId of [...(e.qualifiers||[]),...e.tracks]){
   const a=l.begin(e.id,id);
   assert.equal(a.trackId,trackId,e.id);
   assert.equal(a.laps,1);
   if(e.chrono){assert.equal(a.loan,true);assert.equal(a.level,1);assert.equal(a.components,undefined);}
   fees+=a.debit;
   const racers=Array.from({length:a.count},(_,i)=>({id:i?'rival-'+(i-1):'player',isPlayer:!i,finishTime:20+i}));
   const r=l.settle(a.id,{complete:true,lapTimes:[20],racers,position:1});
   assert.ok(r,e.id);
   if(a.qualifying)assert.equal(r.qualified,true);
   if(e.kind==='challenge')assert.equal(l.state.medals[e.id],3);
  }
  assert.equal(fees,e.fee*(e.kind==='duel'?e.tracks.length:1),e.id);
  assert.equal(l.state.run,null,e.id);
 }
});

test('stock rally clock lists medal times, keeps old records private and excludes historic rounds',()=>{
 const league=driver(),tracks=playerCourses();
 const list=renderLeague({league,tracks,page:'chrono'});
 assert.equal((list.match(/data-league-event="crono-/g)||[]).length,3);
 assert.equal((list.match(/data-league-event=/g)||[]).length,5);
 for(const challenge of EVENTS.filter(e=>e.kind==='challenge'))assert.ok(list.includes('data-league-event="'+challenge.id+'"'));
 assert.doesNotMatch(list,/Suzuka|Puerto|Lombardia|data-league-event="club"/);
 const detail=renderLeague({league,tracks,page:'chrono',selection:'crono-oasis'});
 assert.match(detail,/Bronce.*38 s.*Plata.*30 s.*Oro.*25 s/);
 assert.match(detail,/Préstamo de serie/);
 league.state.recordDetails.old={trackId:'puerto',time:10,vehicleId:'coda'};
 assert.doesNotMatch(renderLeague({league,tracks,page:'rankings',rankingMetric:'times'}),/puerto/i);
 assert.equal(league.state.recordDetails.old.time,10);
 const first=league.begin('crono-oasis','coda');
 league.settle(first.id,{complete:true,lapTimes:[24.12]});
 assert.match(renderLeague({league,tracks,page:'chrono'}),/Oro · Marca 24.12 s/);
});

test('after opening the last family, model cards still fund the remaining parts',()=>{
 const l=driver();
 l.transaction(s=>{s.levels.coda=4;s.cards.coda=55;});
 l.fitComponent('coda',3,1);
 assert.equal(l.state.cards.coda,5);
 assert.equal(usefulCardsLeft(l.state,'coda'),127);
 l.setFocus('coda');
 l.transaction(s=>l.addCards(s,'coda',2,[]));
 assert.equal(l.state.cards.coda,7);
 l.fitComponent('coda',3,2);
 assert.equal(l.state.cards.coda,3);
 assert.equal(usefulCardsLeft(l.state,'coda'),125);
});
