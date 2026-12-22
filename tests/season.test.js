import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {season,seasonProgress,collect,collectSeason,buyPack,recordFinish,cardPacks,openCardPack,packPool,packQuote} from '../src/season.js';
import {paddock} from '../src/paddock-ui.js';
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};};
const result={complete:true,position:1,lapTimes:[26]};
const race=(l,mode='race')=>l.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,mode});
test('Only eligible finishes advance the free track, once per settlement and claim',()=>{
  const db=storage(),today=()=>2801,l=new League(db,{today});
  assert.throws(()=>collect(l,0,100));
  l.settle(race(l,'practice').id,result);
  assert.equal(season(l.state,today()).races,0);
  const a=race(l);
  l.settle(a.id,result);
  l.settle(a.id,result);
  assert.equal(season(l.state,today()).races,1);
  const balance=l.state.credits;
  const stale=new League(db,{today});
  collect(l,0,100);
  assert.equal(l.state.credits,balance+50);
  assert.throws(()=>collect(stale,0,100));
  assert.throws(()=>collect(new League(db,{today}),0,100));
  l.settle(race(l).id,result);
  const cards=l.state.cards.coda||0;
  collect(l,1,100);
  assert.equal(l.state.cards.coda,cards+2);
  assert.throws(()=>collect(l,8,100));
});
test('The next season starts clean and old buttons cannot collect its prizes',()=>{
  let day=2827;
  const l=new League(storage(),{today:()=>day});
  recordFinish(l.state,day);
  assert.equal(season(l.state,day).days,1);
  day++;
  assert.equal(season(l.state,day).races,0);
  recordFinish(l.state,day);
  assert.throws(()=>collect(l,0,100));
  collect(l,0,101);
  assert.equal(season(l.state,day).days,28);
  recordFinish(l.state,day-1);
  assert.deepEqual(season(l.state,day).claimed,[0]);
});
test('Daily pack debits only game credits, honours limits, and rejects stale offers',()=>{
  let day=2801;
  const l=new League(storage(),{today:()=>day});
  const before=l.state.credits;
  buyPack(l,day);
  assert.equal(l.state.credits,before-120);
  assert.equal(l.state.cards.coda,4);
  assert.throws(()=>buyPack(l,day));
  day++;
  assert.throws(()=>buyPack(l,day-1));
  l.state.credits=119;
  assert.throws(()=>buyPack(l,day));
  assert.equal(l.state.cards.coda,4);
  l.state.credits=120;
  buyPack(l,day);
  assert.equal(l.state.credits,0);
});
test('Turbo and paid credits have no purchase controls',()=>{
  const l=new League(storage());
  const pass=paddock(l,'pass'),store=paddock(l,'store');
  assert.match(pass,/Turbo Pass<\/strong>[^]*Próximamente/);
  assert.match(pass,/data-pass-preview/);
  assert.doesNotMatch(pass,/data-(?:buy|checkout|upgrade)/);
  assert.equal(pass.match(/data-pass-claim=/g).length,8);
  assert.doesNotMatch(store.split('Próximamente')[1],/<button|<a /);
  assert.match(paddock(l,'daily'),/data-daily-race/);
});

test('Free pass climbs from the start, keeps claim IDs and awards gems once',()=>{
  const db=storage(),today=()=>2801,l=new League(db,{today});
  for(const races of [0,1,4,5,29,30,31]){
    l.state.season={races,id:100,claimed:[]};
    const html=paddock(l,'pass');
    const entries=[...html.matchAll(/data-pass-claim="(\d+)"|class="pass-here"/g)].map(m=>m[1]??'here');
    const expected=[7,6,5,4,3,2,1,0].map(String);
    expected.splice([30,21,15,10,7,4,2,1].filter(r=>r>races).length,0,'here');
    assert.deepEqual(entries,expected);
    assert.equal(html.match(/class="pass-gift premium"/g).length,8);
    assert.equal(html.match(/<b>Bloqueado<\/b>/g)?.length||0,expected.indexOf('here'));
  }
  const gems=l.state.gems;
  collect(l,2,100);
  assert.throws(()=>collect(l,2,100));
  assert.equal(new League(db,{today}).state.gems,gems+5);
});

test('Random packs pay in credits, draw distinct useful stacks and persist once',()=>{
  for(const offer of cardPacks.filter(p=>!p.theme)){
    const db=storage(),l=new League(db);
    l.transaction(s=>{s.opened.push('forest');s.credits=offer.cost;s.levels.coda=5;s.cards.coda=132;});
    const {revision,gems}=l.state;
    const r=openCardPack(l,offer.id,revision);
    const restored=new League(db);
    assert.equal(restored.state.credits,0);
    assert.equal(restored.state.gems,gems);
    assert.equal(new Set(r.cards.map(c=>c.id)).size,offer.models);
    for(const c of r.cards){
      assert(l.available(c.id)&&c.id!=='coda');
      assert.equal(c.count,offer.each);
      assert.equal(restored.state.cards[c.id],offer.each);
    }
    assert.throws(()=>openCardPack(l,offer.id,revision),/oferta/);
    assert.throws(()=>openCardPack(l,offer.id,l.state.revision),/Faltan/);
  }
});
test('Packs never charge when a full roll is impossible or persistence fails',()=>{
  const db=storage(),l=new League(db),p=cardPacks[0];
  const prior=l.state;
  db.setItem=()=>{throw Error('quota');};
  assert.throws(()=>openCardPack(l,p.id,prior.revision),/guardar/);
  assert.equal(l.state,prior);
  for(const id of packPool(l,p))l.state.cards[id]=500;
  assert.throws(()=>openCardPack(l,p.id,prior.revision),/coches compatibles/);
  assert.equal(l.state.credits,600);
});

test('Thematic packs respect garage access, vehicle category and item inventory',()=>{
  const db=storage(),l=new League(db);
  const quote=id=>packQuote(l,cardPacks.find(p=>p.id===id));
  const buy=id=>openCardPack(l,id,l.state.revision);
  l.transaction(s=>{s.credits=5000;});
  assert.deepEqual(quote('asphalt').pool,['bambino']);
  assert.deepEqual(quote('rally').pool,['coda','borough']);
  assert.throws(()=>buy('vip'),/coches compatibles/);
  assert.equal(l.state.credits,5000);
  assert.equal(buy('asphalt').cards[0].id,'bambino');
  assert(buy('rally').cards.every(c=>['coda','borough'].includes(c.id)));
  assert.throws(()=>buy('exotic'),/icónico/);
  l.transaction(s=>s.opened.push('mediterranean'));
  assert(buy('exotic').cards.every(c=>['gullwing','velo'].includes(c.id)));
  const tuning=buy('tuning');
  assert(l.owns(tuning.cards[0].id));
  assert.deepEqual(tuning.extras,['wing','turbo']);
  const balance=l.state.credits;
  assert.throws(()=>buy('tuning'),/piezas/);
  assert.equal(l.state.credits,balance);
  const style=buy('cosmetics');
  assert.equal(style.gems,-12);
  assert.deepEqual(style.cards,[]);
  assert.equal(l.state.credits,balance);
  const restored=new League(db);
  assert.equal(restored.state.gems,3);
  assert.deepEqual(restored.state.packItems,{wing:true,turbo:true,neon:true,flame:true});
  restored.transaction(s=>{s.gems=0;s.packItems={};});
  assert.throws(()=>openCardPack(restored,'cosmetics',restored.state.revision),/Faltan 12 gemas/);
});

import {renderLeague} from '../src/league-ui.js';
import {deliveries,packTier} from '../src/pack-opening.js';

test('Pack reveal builds from Small to VIP and reserves the finale for VIP',()=>{
  assert.deepEqual(['small','medium','big','super','vip'].map(packTier),[1,2,3,4,5]);
  assert.deepEqual(cardPacks.filter(p=>packTier(p.id)===5).map(p=>p.id),['vip']);
  assert.deepEqual(['asphalt','rally','exotic','cosmetics','tuning'].map(packTier),[2,3,4,3,2]);
  assert.equal(packTier('unknown'),1);
});

test('Store goes straight to a revision-bound purchase and routes only positive rewards',()=>{
  const league=new League(storage());
  const html=paddock(league,'store');
  assert.doesNotMatch(html,/data-show-pack/);
  for(const p of cardPacks){
    assert.ok(html.includes('data-buy-pack="'+p.id+'" data-revision="'+league.state.revision+'"'));
  }
  const drops=deliveries({cards:[{id:'coda',count:4}],extras:['neon'],credits:-120,gems:3});
  assert.deepEqual(drops.map(d=>d.target),['[data-league-car="coda"]','[data-pack-part="neon"]','.pilot-gems']);
  assert.deepEqual(drops.map(d=>d.count),[4,1,3]);
  assert.deepEqual(deliveries({cards:[],credits:30,gems:-12}).map(d=>d.target),['[data-economy-wallet]']);
});

test('A full garage meter shines only when both card and credit costs can be paid',()=>{
  const league=new League(storage());
  const garage=()=>renderLeague({league,page:'collection',garageFilter:'all'});
  league.state.credits=0;
  league.state.cards.coda=7;
  assert.doesNotMatch(garage(),/data-league-car="coda" data-charge-full/);
  league.state.cards.coda=8;
  league.state.packItems={neon:true,flame:false};
  const html=garage();
  assert.doesNotMatch(html,/data-league-car="coda" data-charge-full/);
  assert.match(html,/Faltan 200 CR/);
  league.state.credits=200;
  assert.match(garage(),/data-league-car="coda" data-charge-full/);
  assert.match(html,/data-pack-part="neon"/);
  assert.doesNotMatch(html,/data-pack-part="flame"/);
});

test('Collect all is atomic and equivalent to the eight separate claims, keeping prior claims and balances',()=>{
  const db=storage(),today=()=>2801,l=new League(db,{today}),other=new League(storage(),{today});
  for(const account of [l,other]){
    for(let i=0;i<30;i++)recordFinish(account.state,today());
    collect(account,1,100);
  }
  const stale=new League(db,{today}),before=structuredClone(l.state);
  const {due}=seasonProgress(before,today());
  assert.deepEqual(due,[0,2,3,4,5,6,7]);
  assert.throws(()=>collectSeason(l,99));
  assert.throws(()=>collect(l,null,100));
  const result=collectSeason(l,100);
  for(const index of due)collect(other,index,100);
  assert.equal(l.state.revision,before.revision+1);
  assert.equal(result.credits,1150);assert.equal(result.gems,30);
  assert.equal(result.cards.reduce((sum,c)=>sum+c.count,0),10);
  for(const key of ['credits','gems','cards','ledger','season','reserve'])assert.deepEqual(l.state[key],other.state[key]);
  assert.throws(()=>collectSeason(stale,100));
  assert.throws(()=>collectSeason(l,100));
  const saved=new League(db,{today});
  assert.deepEqual(seasonProgress(saved.state,today()).due,[]);
  assert.equal(saved.state.credits,l.state.credits);
  assert.equal(saved.state.gems,l.state.gems);
  assert.throws(()=>collect(saved,0,100));
});
