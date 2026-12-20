import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {resolveWorkshopKit} from '../src/workshop-vehicle.js';
import {CUSTOMIZATION_KEY} from '../src/vehicle-customization.js';
import {keyFor} from '../studio/p2/fitment.js';
import {quotePart,installPart} from '../src/workshop-store.js';

function profile(t){
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const map=new Map(),storage={
    getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k),
    setItem(k,v){if(k===storage.fail)throw Error('Quota');map.set(k,v);}
  };
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
  const league=new League(storage);
  const quote=(key,value,id='coda')=>quotePart(league,id,resolveWorkshopKit(id),{color:'#123456'},key,value);
  return {storage,map,league,quote};
}

test('trying designs is free, installation is charged once per slot and survives reload',async t=>{
  const {storage,map,league,quote}=profile(t);
  const initial=new Map(map),order=quote('skin','raptor-mesa');
  assert.equal(order.price,120);
  assert.deepEqual(map,initial);
  await installPart(league,order);
  await assert.rejects(installPart(league,order));
  assert.equal(league.state.credits,480);
  assert.equal(league.state.ledger.at(-1).credits,-120);
  const reloaded=new League(storage);
  assert.equal(reloaded.state.credits,480);
  assert.equal(resolveWorkshopKit('coda').skin,'raptor-mesa');
  await installPart(reloaded,quote('skin',''));
  assert.equal(quotePart(reloaded,'coda',resolveWorkshopKit('coda'),{},'skin','raptor-mesa').price,0);
  assert.equal(reloaded.state.credits,480);
});

test('loaners, stale orders and insufficient credits never spend CR',async t=>{
  const {league,quote,map}=profile(t);
  await assert.rejects(installPart(league,quote('rims',2,'borough')),/Desbloquea/);
  const order=quote('wing',2);
  league.transaction(s=>{s.credits=1;});
  const before=new Map(map);
  await assert.rejects(installPart(league,order),/cambiado/);
  await assert.rejects(installPart(league,quote('wing',2)),/insuficientes/);
  assert.deepEqual(map,before);
});

test('failed kit, colour or wallet writes do not leave a free installation or debit',async t=>{
  const {storage,map,league,quote}=profile(t);
  const before=new Map(map);
  for(const target of [keyFor('coda'),CUSTOMIZATION_KEY,LEAGUE_KEY]){
    storage.fail=target;
    await assert.rejects(installPart(league,quote('skin','raptor-mesa')));
    assert.deepEqual(map,before);
    assert.equal(league.state.credits,600);
  }
});

test('legacy equipment and previously paid colours can be reinstalled without charge',async t=>{
  const {storage,league,quote}=profile(t);
  storage.setItem(keyFor('coda'),JSON.stringify({rims:3}));
  await installPart(league,quote('rims',1));
  assert.equal(quote('rims',3).price,0);
  await installPart(league,quote('color','#ffcd20'));
  const reloaded=new League(storage);
  const next=quotePart(reloaded,'coda',resolveWorkshopKit('coda'),{color:'#ffcd20'},'color','#123456');
  assert.equal(next.price,0);
  await installPart(reloaded,next);
  assert.equal(reloaded.state.credits,470);
});

test('aura follows the equipped livery, never its preview or purchase count',async t=>{
  const {league,quote}=profile(t);
  const order=quote('skin','raptor-mesa');
  assert.equal(league.state.carStyle?.coda,undefined);
  await installPart(league,order);
  assert.equal(league.begin('quick','coda').aura,1);
  await installPart(league,quote('skin',''));
  assert.equal(league.begin('quick','coda').aura,0);
  await installPart(league,quote('skin','raptor-mesa'));
  assert.equal(league.begin('quick','coda').aura,1);
  assert.equal(league.state.credits,480);
});

test('Gems survive migration and pay only for exotic finishes, never twice',async t=>{
  const {storage,map,league,quote}=profile(t);
  const old=JSON.parse(map.get(LEAGUE_KEY));
  delete old.gems;
  map.set(LEAGUE_KEY,JSON.stringify(old));
  assert.equal(new League(storage).state.gems,15);
  const order=quote('neon',1);
  assert.equal(order.currency,'gems');
  assert.equal(order.price,10);
  assert.equal(quote('flame',1).currency,'gems');
  assert.equal(quote('rims',1).currency,'credits');
  await assert.rejects(installPart(league,{...order,currency:'credits'}));
  await installPart(league,order);
  assert.equal(league.state.credits,600);
  assert.equal(league.state.gems,5);
  assert.equal(league.state.ledger.at(-1).gems,-10);
  await assert.rejects(installPart(league,quote('neon',2)),/Gemas insuficientes/);
  await installPart(league,quote('neon',0));
  assert.equal(quote('neon',1).price,0);
  league.transaction(s=>{s.gems=0;});
  assert.equal(new League(storage).state.gems,0);
});

test('Pack items apply to one new variant and are preserved on failed writes',async t=>{
  const {league,storage,quote}=profile(t);
  league.transaction(s=>{s.packItems={neon:true};s.gems=0;});
  const gift=quote('neon',2);
  assert.equal(gift.included,true);
  assert.equal(gift.price,0);
  storage.fail=LEAGUE_KEY;
  await assert.rejects(installPart(league,gift));
  assert.equal(league.state.packItems.neon,true);
  storage.fail=null;
  await installPart(league,gift);
  assert.equal(new League(storage).state.packItems.neon,undefined);
  assert.equal(quote('neon',1).price,10);
  assert.equal(league.state.gems,0);
});
