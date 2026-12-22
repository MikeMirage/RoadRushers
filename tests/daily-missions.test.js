import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {missions} from '../src/club-calendar.js';
import {prepareWeekRace} from '../src/first-week.js';
import {paddock} from '../src/paddock-ui.js';
import {renderReward} from '../src/league-ui.js';

function setup(){
  let day=20809;
  const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
  const load=()=>new League(storage,{today:()=>day});
  return {load,next:()=>day++};
}
const board=l=>missions(l.state,l.today());
const start=(l,i)=>l.begin('quick','coda',{mission:board(l).rows[i].key});
const finish=(l,a)=>l.settle(a.id,{lapTimes:[54],complete:true,position:a.count});
test('Three rotating sets, any order, each mission finishes once and each pack pays once',()=>{
  const {load,next}=setup(),seen=new Set();
  let l=load();
  const bonus=l.calendar();
  for(let batch=0;batch<3;batch++){
    assert.throws(()=>l.claimMissions(l.today(),batch));
    for(const i of [2,0,4,3,1]){
      const a=start(l,i),{settings}=prepareWeekRace(a);
      assert.equal(settings.track.id,a.trackId);
      assert.equal(settings.mode,[2,4].includes(i)?'practice':'race');
      assert.equal(settings.raceRules.count,i===0?2:4);
      assert.equal(settings.raceRules.laps,1);
      seen.add(a.trackId);
      const r=finish(l,a);
      assert.equal(r.missionCount,board(l).count);
      assert.match(renderReward(r),/Misiones|Sobre disponible/);
      assert.equal(finish(l,a),null);
      l=load();
      assert.throws(()=>start(l,i));
    }
    assert.match(paddock(l,'daily'),/data-mission-pack/);
    const stale=load(),balance=l.state.credits;
    const pack=l.claimMissions(l.today(),batch);
    assert.equal(pack.pack,'Estándar');
    assert.ok(pack.cards.reduce((n,c)=>n+c.count,0)>0);
    assert.equal(l.state.credits,balance+pack.bonusCR);
    assert.throws(()=>stale.claimMissions(l.today(),batch));
    assert.throws(()=>load().claimMissions(l.today(),batch));
  }
  assert.equal(seen.size,15);
  assert.deepEqual(l.calendar(),bonus);
  assert.equal(board(l).finished,true);
  assert.throws(()=>start(l,0));
  next();
  assert.equal(board(l).count,0);
  assert.equal(board(l).batch,0);
});
test('Abandonment, unrelated races and yesterday’s grid cannot advance a set',()=>{
  const {load,next}=setup(),l=load();
  const a=start(l,0);
  l.settle(a.id,{complete:false});
  assert.equal(board(l).count,0);
  finish(l,l.begin('quick','coda',{trackId:a.trackId}));
  assert.equal(board(l).count,0);
  finish(l,start(l,2));
  const pending=start(l,3);
  next();
  assert.equal(finish(l,pending).missionCount,0);
  assert.equal(board(l).count,0);
  assert.throws(()=>l.begin('quick','coda',{mission:a.mission}));
});
test('An unopened reward survives midnight and does not cost a new set',()=>{
  const {load,next}=setup(),l=load();
  for(let i=0;i<5;i++)finish(l,start(l,i));
  const day=l.today();
  next();
  const fresh=load();
  assert.equal(board(fresh).ready,true);
  fresh.claimMissions(day,0);
  assert.equal(board(fresh).day,day+1);
  assert.equal(board(fresh).batch,0);
});
