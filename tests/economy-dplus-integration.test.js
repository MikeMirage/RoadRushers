import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {VEHICLES} from '../src/game-catalog.js';
import {acquisition,carStatus,BALANCE_VERSION} from '../src/economy-config.js';
import {snapshot,pilotStore} from '../web/beta/save.js';

function storage(){
  const data=new Map();
  return {get length(){return data.size;},key:i=>[...data.keys()][i]??null,
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}

test('D+ acquisition works on zero races with a complete stack and CR, including a distant icon',()=>{
  const db=storage(),league=new League(db),id='volt';
  const {cards,cr}=acquisition(id);
  assert.ok(Number.isInteger(cards)&&cards>1&&Number.isInteger(cr)&&cr>0);
  assert.equal(carStatus(league.state,id),'unseen');
  league.transaction(s=>{s.cards[id]=cards-1;s.credits=cr;});
  assert.equal(carStatus(league.state,id),'discovered');
  assert.throws(()=>league.unlock(id));
  league.transaction(s=>{s.cards[id]=cards+3;s.credits=cr-1;});
  assert.equal(carStatus(league.state,id),'ready');
  const before=structuredClone(league.state);
  assert.throws(()=>league.unlock(id));
  assert.deepEqual(league.state,before);
  league.transaction(s=>{s.credits=cr;});
  const stale=new League(db);
  const receipt=league.unlock(id);
  assert.equal(receipt.credits,-cr);
  assert.throws(()=>stale.unlock(id));
  const saved=new League(db);
  assert.equal(saved.state.validFinishes,0);
  assert.equal(saved.state.credits,0);
  assert.equal(saved.state.cards[id],3);
  assert.equal(carStatus(saved.state,id),'owned');
  assert.throws(()=>saved.unlock(id));
});

test('D+ economy table covers every playable model and distinguishes the initial pool',()=>{
  const {state}=new League(storage());
  const states=new Set();
  for(const {id} of VEHICLES){
    const {cards,cr}=acquisition(id);
    assert.ok(Number.isSafeInteger(cards)&&cards>0,id);
    assert.ok(Number.isSafeInteger(cr)&&cr>=0,id);
    states.add(carStatus(state,id));
  }
  assert.deepEqual(states,new Set(['eligible','unseen','owned']));
});

test('A legacy v2 save with a paid race survives D+ migration and a cloud round trip exactly once',()=>{
  const db=storage(),legacy=new League(db);
  legacy.begin('duel-club','coda');
  const raw=JSON.parse(db.getItem(LEAGUE_KEY));
  raw.balanceVersion='local-2.0';
  raw.xp=9050;
  raw.cards={coda:3,borough:5,apex:20,volt:43};
  db.setItem(LEAGUE_KEY,JSON.stringify(raw));
  const local=new League(db);
  assert.equal(local.readOnly,false);
  assert.equal(local.state.xp,96000);
  assert.equal(local.state.cards.coda,3);
  assert.equal(local.state.cards.borough,120);
  assert.equal(local.state.cards.volt,12003);
  assert.equal(local.quote('duel-club','coda').fee,0);
  assert.equal(local.state.credits,raw.credits);
  assert.deepEqual(local.state.owned,raw.owned);
  assert.equal(carStatus(local.state,'apex'),'ready');
  assert.equal(carStatus(local.state,'volt'),'ready');
  assert.equal(carStatus(local.state,'borough'),'discovered');
  local.setAnimations(false);
  assert.equal(local.state.balanceVersion,BALANCE_VERSION);
  const cloud=pilotStore(storage(),'qa',()=>{});
  cloud.restore(snapshot(db),12);
  const remote=new League(cloud);
  assert.equal(remote.readOnly,false);
  assert.deepEqual(remote.state.cards,local.state.cards);
  assert.equal(remote.state.credits,raw.credits);
  assert.equal(remote.state.xp,96000);
  assert.equal(remote.state.run.eventId,'duel-club');
  remote.setAnimations(true);
  assert.equal(cloud.read().dirty,true);
  assert.deepEqual(new League(cloud).state.cards,local.state.cards);
});

test('A failed unlock write does not charge CR or consume cards, including on retry',()=>{
  const db=storage(),league=new League(db),id='volt';
  const {cards,cr}=acquisition(id);
  league.transaction(s=>{s.cards[id]=cards;s.credits=cr;});
  const prior=structuredClone(league.state),write=db.setItem;
  db.setItem=()=>{throw Error('QuotaExceeded');};
  assert.throws(()=>league.unlock(id),/guardar/);
  assert.deepEqual(league.state,prior);
  assert.equal(league.saved,true);
  db.setItem=write;
  league.unlock(id);
  assert.equal(new League(db).state.credits,0);
});

import {supply,rollPack,awardCards} from '../src/dplus.js';
import {discoveryWindow} from '../src/economy-config.js';
import {marketOffers,buyMarket,openCardPack} from '../src/season.js';

test('Ready decks vacate discovery slots without spending and stay out of subsequent drops',()=>{
  const {state:s}=new League(storage()),{ids,limit}=discoveryWindow(s);
  assert.equal(limit,2);
  const [a,b]=ids.filter(id=>!s.owned.includes(id));
  s.cards[a]=acquisition(a).cards-1;
  s.cards[b]=1;
  assert.deepEqual(supply(s).fresh,[]);
  s.cards[a]++;
  const room=supply(s).fresh;
  assert.ok(room.length);
  const pack=rollPack(s,0,()=>0);
  assert.equal(pack.cards.filter(c=>c.discovered).length,1);
  assert.ok(room.includes(pack.cards[0].id));
  assert.equal(pack.cards.some(c=>c.id===a),false);
  assert.deepEqual(supply(s).fresh,[]);
  assert.equal(marketOffers({state:s,today:()=>2000}).some(o=>o.id===a),false);
  assert.equal(carStatus(s,a),'ready');
});

test('Legacy focus does not direct cards or suppress discovery, and packs are repeatable in one day',()=>{
  const db=storage(),league=new League(db,{today:()=>42});
  const first=structuredClone(league.state),second=structuredClone(first),a=[],b=[];
  first.focus='coda';second.focus='volt';
  awardCards(first,2,a,()=>.75);
  awardCards(second,2,b,()=>.75);
  assert.deepEqual(a,b);
  assert.equal(a[0].id,'bambino');
  league.transaction(s=>{s.credits=5000;});
  let paid=0;
  for(let i=0;i<5;i++){
    const r=openCardPack(league,'small',league.state.revision);
    paid+=150-r.bonusCR;
    assert.equal(league.state.credits,5000-paid);
    assert.ok(supply(league.state).active.length<=2);
  }
  assert.equal(new League(db).state.credits,5000-paid);
});

test('Market never exceeds six offers and an unavailable save cannot record a sale',()=>{
  const db=storage(),league=new League(db);
  league.transaction(s=>{
    for(const id of ['kafer','borough','volt','apex','fairwind','willy'])s.cards[id]=1;
    s.credits=5000;
  });
  const offers=marketOffers(league);
  assert.equal(new Set(offers.map(o=>o.id)).size,6);
  assert.equal(offers.length,6);
  const prior=structuredClone(league.state);
  db.setItem=()=>{throw Error('quota');};
  assert.throws(()=>buyMarket(league,offers[0].id,prior.revision),/guardar/);
  assert.deepEqual(league.state,prior);
});
