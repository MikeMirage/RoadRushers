import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY,EVENTS,LEAGUES} from '../src/league.js';
import {requiredRank,canEnterEvent} from '../src/pilot-license.js';
import {renderLeague} from '../src/league-ui.js';
import {trophyDesign} from '../src/league-art.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}};
const vehicle={p1:'coda',p2:'apex',p3:'woking'};
const cups=EVENTS.filter(e=>e.territoryId);
const thresholds={
 'duel-club':0,'duel-forest':400,'duel-mediterranean':850,'duel-desert':1350,'duel-winter':2150,
 'duel-pyrenees':3050,'duel-reunion':4400,'duel-tokyo':6050,'duel-bund':9050,
 club:0,sport:240,pro:2450,'club-open':100,'sport-open':1100,'masters-open':5200,
 'cup-club':600,'cup-forest':1600,'cup-mediterranean':1850,'cup-desert':2750,
 'cup-winter':3350,'cup-pyrenees':4050,'cup-reunion':4800,'cup-tokyo':6950,'cup-bund':10250
};
test('all competition banners and starts use the same XP threshold, without a podium or mastery',()=>{
 const events=EVENTS.filter(e=>e.kind!=='challenge');
 assert.equal(events.length,Object.keys(thresholds).length);
 for(const e of events){
  const xp=thresholds[e.id],id=vehicle[e.category],l=new League(store());
  assert.equal(requiredRank(e.id).xp,xp,e.id);
  l.transaction(s=>{s.xp=Math.max(0,xp-1);s.credits=50000;s.owned=[id];});
  const html=()=>renderLeague({league:l,page:'license'});
  if(xp){
   assert.throws(()=>l.begin(e.id,id),/bloqueada/,e.id);
   assert.ok(html().includes('data-lic-id="'+e.id+'" disabled'),e.id);
  }
  l.transaction(s=>{s.xp=xp;});
  assert.ok(html().includes('data-lic-id="'+e.id+'" data-league-event='),e.id);
  assert.equal(l.begin(e.id,id).eventId,e.id);
 }
});
test('existing entitlements survive migration without granting the new cups',()=>{
 const db=store(),s=new League(db).state;
 delete s.legacyEvents;s.xp=850;s.cups.sport={podium:true};s.opened.push('tokyo');
 db.setItem(LEAGUE_KEY,JSON.stringify(s));
 const l=new League(db);l.rename('Saved');
 const restored=new League(db);
 for(const id of ['pro','masters-open','duel-tokyo'])assert.ok(canEnterEvent(restored.state,l.event(id)));
 assert.equal(canEnterEvent(restored.state,l.event('cup-tokyo')),false);
 assert.equal(canEnterEvent({xp:0,welcome:{step:'invite'}},l.event('club-open')),true);
});
test('each territorial cup resumes, pays once on the final, preserves mastery and uses the territory crest',()=>{
 assert.deepEqual(cups.map(e=>e.territoryId),LEAGUES.map(l=>l.id));
 for(const e of cups){
  const db=store(),id=vehicle[e.category];
  const l=new League(db);
  l.transaction(s=>{s.xp=10250;s.owned=[id];});
  const {credits,xp,mastery}=l.state;
  assert.equal(new Set(e.tracks).size,3);
  assert.equal(trophyDesign(e).key,'league-'+e.territoryId);
  for(const [i,track] of e.tracks.entries()){
   const game=new League(db),a=game.begin(e.id,id);
   assert.equal(a.trackId,track);assert.equal(a.debit,0);assert.equal(a.count,4);
   const report={complete:true,position:1,lapTimes:[30],racers:[0,1,2,3].map(n=>({id:'c'+n,isPlayer:n===0,finishTime:30+n}))};
   const r=game.settle(a.id,report);
   assert.equal(r.credits,i===2?[300,700,900][e.tier]:0);
   assert.equal(r.xp,60);assert.ok(!r.contract);assert.equal(game.settle(a.id,report),null);
  }
  const done=new League(db).state;
  assert.equal(done.cups[e.id].completions,1);assert.equal(done.run,null);
  assert.equal(done.credits,credits+e.prizes[0]);assert.equal(done.xp,xp+180);
  for(const l of LEAGUES)assert.equal(done.mastery[l.id],mastery[l.id]??0);
 }
});
