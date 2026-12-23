import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {rollPack} from '../src/dplus.js';
import {seasonDayMadrid,seasonProgress,leagueSeason,recordFinish,collect,collectSeason} from '../src/season.js';

const start=Date.UTC(2026,11,25)/86400000;
const ends=start+60;
const milestones=[1,3,7,10,20,30,45,60];
function pilot(day=start){
  const map=new Map();
  const storage={
    fail:false,
    getItem:key=>map.get(key)??null,
    setItem(key,value){
      if(this.fail)throw Error('quota');
      map.set(key,value);
    }
  };
  const load=()=>{
    const l=new League(storage,{today:()=>day});
    l.random=()=>.41;
    return l;
  };
  const league=load();
  const finish=n=>league.transaction(s=>{
    for(let i=0;i<n;i++)recordFinish(s,day);
  });
  return {league,load,storage,finish,move:value=>{day=value;}};
}

test('PocketPass switches at Madrid civil midnight, including the exclusive closing instant',()=>{
  const boundaries=['2026-12-24','2027-01-13','2027-02-02','2027-02-22'];
  const themes=['norway','fuji','brasil'];
  const ids=new Set();
  for(const [i,date] of boundaries.entries()){
    const midnight=new Date(date+'T23:00:00.000Z');
    const before=seasonDayMadrid(new Date(+midnight-1));
    const day=seasonDayMadrid(midnight);
    assert.equal(day,start+i*20);
    assert.equal(before,day-1);
    const prev=seasonProgress({},before),pass=seasonProgress({},day);
    assert.equal(prev.status,i?'live':'legacy');
    assert.equal(prev.number,i);
    assert.equal(prev.theme,i?themes[i-1]:'legacy');
    assert.equal(pass.status,i===3?'ended':'live');
    if(i===3)continue;
    assert.equal(pass.number,i+1);
    assert.equal(pass.theme,themes[i]);
    assert.ok(pass.title.trim().length);
    assert.ok(Number.isInteger(pass.id));
    ids.add(pass.id);
    assert.equal(pass.startDay,day);
    assert.equal(pass.endDay,day+20);
    assert.equal(pass.days,20);
    assert.equal(seasonProgress({},day+19).days,1);
    assert.deepEqual(pass.rewards.map(r=>r.races),milestones);
    assert.equal(pass.max,60);
  }
  assert.equal(ids.size,3);
  assert.equal(seasonDayMadrid(new Date('2027-07-01T22:00:00Z')),Date.UTC(2027,6,2)/86400000);
});

test('Only the last legacy season carries over to T1 and claimed milestones cannot pay twice',()=>{
  const {league:l,load,move,finish}=pilot(start-1);
  finish(12);
  const old=leagueSeason(l);
  collect(l,0,old.id);
  l.transaction(s=>{s.name='Piloto';s.xp=1234;s.cards.coda=17;});
  const snapshot=structuredClone(l.state);
  move(start);
  const migrated=leagueSeason(l);
  assert.equal(migrated.number,1);
  assert.equal(migrated.races,12);
  assert.ok(migrated.claimed.includes(0));
  assert.ok(!migrated.due.includes(0));
  assert.deepEqual(l.state,snapshot);
  assert.throws(()=>collect(l,0,migrated.id));
  assert.throws(()=>collectSeason(l,old.id));
  finish(1);
  const saved=load();
  assert.equal(leagueSeason(saved).races,13);
  assert.ok(leagueSeason(saved).claimed.includes(0));
  for(const key of ['name','xp','credits','gems','owned','levels','ledger'])
    assert.deepEqual(saved.state[key],snapshot[key],key);
  assert.equal(saved.state.cards.coda,17);
  const older=pilot(start-29);
  older.finish(12);
  older.move(start);
  assert.equal(leagueSeason(older.league).races,0);
  assert.deepEqual(leagueSeason(older.league).due,[]);
});

test('A real finish crossing a boundary belongs only to the new season and cannot be replayed',()=>{
  const {league:l,finish,move,load}=pilot(start+19);
  finish(10);
  const old=leagueSeason(l);
  const a=l.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,mode:'race'});
  move(start+20);
  assert.deepEqual(leagueSeason(l).due,[]);
  const result={complete:true,position:1,lapTimes:[26]};
  assert.ok(l.settle(a.id,result));
  assert.equal(l.settle(a.id,result),null);
  const pass=leagueSeason(load());
  assert.equal(pass.number,2);
  assert.equal(pass.races,1);
  assert.deepEqual(pass.due,[0]);
  assert.throws(()=>collect(l,0,old.id));
  assert.throws(()=>collectSeason(l,old.id));
  collect(l,0,pass.id);
  assert.deepEqual(leagueSeason(load()).due,[]);
});

test('T3 ends without a fourth season or redeemable stale buttons',()=>{
  const {league:l,finish,move}=pilot(ends-1);
  finish(60);
  const last=leagueSeason(l);
  assert.equal(last.number,3);
  assert.equal(last.due.length,8);
  move(ends);
  const before=structuredClone(l.state);
  assert.deepEqual(leagueSeason(l).due,[]);
  assert.throws(()=>collect(l,0,last.id));
  assert.throws(()=>collectSeason(l,last.id));
  assert.deepEqual(l.state,before);
  finish(1);
  move(ends+20);
  assert.equal(leagueSeason(l).status,'ended');
  assert.deepEqual(leagueSeason(l).due,[]);
});

test('One-by-one and collect-all deliver identical rewards, including the T1 car exactly once',()=>{
  const a=pilot(),b=pilot();
  a.finish(60);b.finish(60);
  const l=a.league,other=b.league;
  const {id,due,rewards}=leagueSeason(l);
  assert.deepEqual(due,[0,1,2,3,4,5,6,7]);
  const car=rewards[7].gift;
  assert.ok(car&&!l.owns(car));
  collect(l,0,id);
  const stale=a.load(),revision=l.state.revision;
  collectSeason(l,id);
  assert.equal(l.state.revision,revision+1);
  for(const i of due)collect(other,i,id);
  for(const k of ['credits','gems','cards','owned','levels','season'])
    assert.deepEqual(l.state[k],other.state[k],k);
  assert.equal(a.load().state.owned.filter(v=>v===car).length,1);
  assert.equal(leagueSeason(a.load()).rewards[7].gift,car);
  assert.throws(()=>collectSeason(stale,id));
  assert.throws(()=>collectSeason(l,id));
  assert.throws(()=>collect(a.load(),7,id));
  assert.deepEqual(leagueSeason(a.load()).due,[]);
});

test('A driver who already owns Delta gets exactly 12,000 CR once and keeps the existing upgrade',()=>{
  const {league:l,finish,load}=pilot();
  finish(60);
  l.transaction(s=>{s.owned.push('delta');s.levels.delta=3;});
  const {id,rewards}=leagueSeason(l);
  assert.equal(rewards[7].cr,12000);
  assert.ok(!rewards[7].gift);
  const {credits,gems}=l.state;
  const receipt=collect(l,7,id);
  assert.equal(receipt.credits,12000);
  assert.ok(!receipt.gift);
  const saved=load();
  assert.equal(saved.state.credits,credits+12000);
  assert.equal(saved.state.gems,gems+rewards[7].gems);
  assert.equal(saved.state.owned.filter(v=>v==='delta').length,1);
  assert.equal(saved.state.levels.delta,3);
  assert.throws(()=>collect(saved,7,id));
  assert.equal(load().state.credits,credits+12000);
});

test('Clock rollback after claiming T2 cannot reactivate T1 or replace the saved T2 progress',()=>{
  const {league:l,finish,move,load}=pilot(start+19);
  finish(3);
  const first=leagueSeason(l);
  assert.deepEqual(first.due,[0,1]);
  move(start+20);
  finish(3);
  const second=leagueSeason(l);
  collect(l,0,second.id);
  const {credits,gems,season}=structuredClone(l.state);
  move(start+19);
  assert.deepEqual(leagueSeason(l).due,[]);
  assert.throws(()=>collect(l,0,first.id));
  assert.throws(()=>collectSeason(l,first.id));
  finish(1);
  const restored=load();
  assert.deepEqual(restored.state.season,season);
  assert.equal(restored.state.credits,credits);
  assert.equal(restored.state.gems,gems);
  move(start+20);
  assert.deepEqual(leagueSeason(restored).due,[1]);
  assert.throws(()=>collect(restored,0,second.id));
  collect(restored,1,second.id);
  assert.deepEqual(leagueSeason(load()).due,[]);
});

for(const all of [false,true])test('A failed '+(all?'bulk':'pack')+' claim rolls back all balances and permits one retry',()=>{
  const {league:l,load,storage,finish}=pilot();
  finish(60);
  const {id,rewards}=leagueSeason(l);
  const i=rewards.findIndex(r=>Number.isInteger(r.pack));
  assert.ok(i>=0);
  const claim=()=>all?collectSeason(l,id):collect(l,i,id);
  const prior=structuredClone(l.state),raw=storage.getItem(LEAGUE_KEY);
  storage.fail=true;
  assert.throws(claim);
  assert.deepEqual(l.state,prior);
  assert.equal(storage.getItem(LEAGUE_KEY),raw);
  storage.fail=false;
  claim();
  assert.equal(l.state.revision,prior.revision+1);
  assert.throws(claim);
  const saved=load();
  assert.ok(!leagueSeason(saved).due.includes(i));
  if(!all){
    const reward=rewards[i],expected=structuredClone(prior);
    const drop=rollPack(expected,reward.pack,l.random);
    assert.equal(saved.state.credits,prior.credits+(reward.cr||0)+drop.bonusCR);
    assert.equal(saved.state.gems,prior.gems+(reward.gems||0)+drop.bonusGems);
    for(const {id} of drop.cards)assert.equal(saved.state.cards[id],expected.cards[id]);
  }
});

test('Live milestones become claimable on the exact finish, with no free progress at rollover',()=>{
  const {league:l,finish,move}=pilot();
  for(let season=0;season<3;season++){
    move(start+20*season);
    let pass=leagueSeason(l);
    assert.deepEqual(pass.due,[]);
    assert.equal(pass.races,0);
    for(const [i,target] of milestones.entries()){
      finish(target-pass.races-1);
      assert.deepEqual(leagueSeason(l).due,[]);
      finish(1);
      pass=leagueSeason(l);
      assert.deepEqual(pass.due,[i]);
      collect(l,i,pass.id);
      assert.throws(()=>collect(l,i,pass.id));
    }
    finish(1);
    assert.equal(leagueSeason(l).progress,60);
    assert.deepEqual(leagueSeason(l).due,[]);
  }
});
