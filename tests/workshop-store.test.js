import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {resolveWorkshopKit} from '../src/workshop-vehicle.js';
import {CUSTOMIZATION_KEY,loadCustomization,saveCustomization} from '../src/vehicle-customization.js';
import {keyFor} from '../studio/p2/fitment.js';
import {developerWorkshop} from '../src/developer.js';
import {useWorkshopStorage} from '../src/test-profile.js';
import {VEHICLES} from '../src/game-catalog.js';
import {workshopThumb} from '../src/workshop-thumbs.js';
import {quotePart,installPart,gridTyres,refitTyres} from '../src/workshop-store.js';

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

test('offroad is available first, grid refits are free and cannot spend a pack or wallet',async t=>{
  const {league,quote,storage}=profile(t);
  await installPart(league,quote('tires',3));
  const after=league.state.credits;
  assert.equal(after,389);
  assert.deepEqual(gridTyres(league,'coda').map(q=>q.value),[0,3]);
  await refitTyres(league,'coda',0);
  await refitTyres(league,'coda',3);
  await assert.rejects(refitTyres(league,'coda',2));
  await assert.rejects(refitTyres(league,'borough',0));
  league.transaction(s=>{s.packItems={tires:true};});
  await assert.rejects(refitTyres(league,'coda',2));
  assert.equal(league.state.packItems.tires,true);
  assert.equal(new League(storage).state.credits,after);
  assert.equal(resolveWorkshopKit('coda').tires,3);
});
test('legacy slick purchases are credited, flames never fit a performance exhaust',async t=>{
  const {league,quote}=profile(t);
  league.transaction(s=>{s.levels.coda=5;s.components={coda:{tires:{owned:3,grade:3}}};});
  assert.equal(quote('tires',2).price,0);
  await refitTyres(league,'coda',2);
  assert.equal(resolveWorkshopKit('coda').tires,2);
  await installPart(league,quote('flame',2));
  assert.equal(resolveWorkshopKit('coda').exhaust,0);
  assert.equal(league.state.credits,600);
});
test('only tyres can be swapped among performance parts between cup stages',async t=>{
  const {league,quote}=profile(t);
  await installPart(league,quote('tires',1));
  league.begin('club','coda');
  await assert.rejects(installPart(league,quote('turbo',2)),/competición/);
  await refitTyres(league,'coda',0);
  assert.equal(resolveWorkshopKit('coda').tires,0);
});
test('trying designs is free, installation is charged once per slot and survives reload',async t=>{
  const {storage,map,league,quote}=profile(t);
  const initial=new Map(map),order=quote('skin','raptor-mesa');
  assert.equal(order.price,12);
  assert.deepEqual(map,initial);
  await installPart(league,order);
  await assert.rejects(installPart(league,order));
  assert.equal(league.state.credits,600);
  assert.equal(league.state.ledger.at(-1).gems,-12);
  assert.equal(league.state.gems,3);
  const reloaded=new League(storage);
  assert.equal(reloaded.state.credits,600);
  assert.equal(resolveWorkshopKit('coda').skin,'raptor-mesa');
  await installPart(reloaded,quote('skin',''));
  assert.equal(quotePart(reloaded,'coda',resolveWorkshopKit('coda'),{},'skin','raptor-mesa').price,0);
  assert.equal(reloaded.state.credits,600);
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
  league.transaction(s=>{s.cards.coda=2;});
  storage.setItem(keyFor('coda'),JSON.stringify({rims:3}));
  await installPart(league,quote('rims',1));
  assert.equal(quote('rims',3).price,0);
  await installPart(league,quote('color','#ffcd20'));
  const reloaded=new League(storage);
  const next=quotePart(reloaded,'coda',resolveWorkshopKit('coda'),{color:'#ffcd20'},'color','#123456');
  assert.equal(next.price,0);
  await installPart(reloaded,next);
  assert.equal(reloaded.state.credits,560);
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
  assert.equal(league.state.credits,600);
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

test('Developer can fit a borrowed car without spending, saving or unlocking it in the player garage',async t=>{
  const {storage,map,league}=profile(t);
  const id='dune',car=VEHICLES.find(v=>v.id===id);
  const snapshot=new Map(map),original=workshopThumb(id,'meta'),factory=loadCustomization(car);
  const sandbox=developerWorkshop(storage);
  const {credits,gems}=sandbox.state;
  assert.equal(league.owns(id),false);
  assert.equal(sandbox.owns(id),true);
  t.after(()=>useWorkshopStorage(null));
  useWorkshopStorage(sandbox.storage);
  const install=async(key,value)=>{
    const q=quotePart(sandbox,id,resolveWorkshopKit(id),loadCustomization(car),key,value);
    assert.equal(q.price,0);
    await installPart(sandbox,q);
  };
  await install('skin','dune-racing-nord');
  await install('glass','#123456');
  assert.notEqual(workshopThumb(id,'meta'),original);
  assert.equal(loadCustomization(car).glass,'#123456');
  assert.ok(saveCustomization(id,{...loadCustomization(car),color:'#bb4455'}));
  assert.equal(loadCustomization(car).color,'#bb4455');
  assert.equal(sandbox.state.credits,credits);
  assert.equal(sandbox.state.gems,gems);
  useWorkshopStorage(null);
  assert.equal(workshopThumb(id,'meta'),original);
  assert.deepEqual(loadCustomization(car),factory);
  assert.equal(new League(storage).owns(id),false);
  assert.deepEqual(map,snapshot);
});

test('a new performance part consumes car cards and credits atomically, refits never do',async t=>{
  const {league,quote,storage}=profile(t);
  const order=quote('turbo',2);
  assert.equal(order.cards,19);
  assert.equal(order.price,494);
  await assert.rejects(installPart(league,order),/Cartas/);
  assert.equal(league.state.credits,600);
  assert.equal(quote('turbo',2).applied,false);
  league.transaction(s=>{s.cards.coda=19;s.cards.bambino=10;});
  await assert.rejects(installPart(league,{...quote('turbo',2),cards:0}));
  storage.fail=LEAGUE_KEY;
  await assert.rejects(installPart(league,quote('turbo',2)));
  assert.equal(league.state.cards.coda,19);
  assert.equal(quote('turbo',2).applied,false);
  storage.fail=null;
  await installPart(league,quote('turbo',2));
  assert.equal(league.state.cards.coda,0);
  assert.equal(league.state.cards.bambino,10);
  assert.equal(league.state.credits,106);
  assert.equal(league.state.ledger.at(-1).cardsSpent,19);
  await installPart(league,quote('turbo',0));
  assert.equal(quote('turbo',2).cards,0);
  await installPart(league,quote('turbo',2));
  const reloaded=new League(storage);
  assert.deepEqual(reloaded.state.equipment.coda,['turbo=2']);
  assert.equal(reloaded.state.credits,106);
  assert.equal(reloaded.state.cards.coda,0);
});

test('optional hardware, packs and alternative tyres have explicit prices',async t=>{
  const {league,quote}=profile(t);
  for(const key of ['rims','wing','bodykit','engine','exhaust','brakes']){
    assert.deepEqual([0,1,2,3].map(value=>quote(key,value).cards),[0,0,0,0],key);
  }
  for(const key of ['neon','tires','flame'])assert.equal(quote(key,2).cards,0);
  league.transaction(s=>{s.packItems={wing:true};});
  const gift=quote('wing',3);
  assert.equal(gift.cards,0);
  await installPart(league,gift);
  assert.equal(league.state.credits,600);
  assert.equal(quote('wing',2).cards,0);
});

test('Silver S15 wide kit includes both prints, preserves the saved skin and charges once',async t=>{
  const {league,storage}=profile(t),id='fairwind';
  league.transaction(s=>{s.owned.push(id);s.cards[id]=30;});
  storage.setItem(keyFor(id),JSON.stringify({model:'s15',skin:'s15-golden-buddha'}));
  const select=(grade,print)=>quotePart(league,id,resolveWorkshopKit(id),{},'bodykit',grade,print);
  const original=league.state.credits,kit=select(3,1);
  assert.equal(kit.price,418);
  assert.equal(resolveWorkshopKit(id).aeroPrint,0);
  await installPart(league,kit);
  assert.equal(resolveWorkshopKit(id).aeroPrint,1);
  for(const print of [2,0,1]){
    const next=select(3,print);
    assert.equal(next.price+next.cards,0);
    await installPart(league,next);
    assert.equal(resolveWorkshopKit(id).aeroPrint,print);
  }
  await installPart(league,select(0,2));
  assert.equal(resolveWorkshopKit(id).aeroPrint,0);
  assert.equal(resolveWorkshopKit(id).skin,'s15-golden-buddha');
  assert.equal(league.state.credits,original-418);
  assert.equal(league.state.cards[id],30-kit.cards);
});

test('Paused Silver editions leave existing mechanical kits, balance and storage intact',async t=>{
  const {league,storage,quote}=profile(t),id='fairwind';
  league.transaction(s=>{s.owned.push(id);s.cards[id]=30;});
  storage.setItem(keyFor(id),JSON.stringify({model:'s15',skin:'s15-golden-buddha',turbo:2,engine:1,bodykit:3,aeroPrint:2}));
  const base=resolveWorkshopKit(id),credits=league.state.credits;
  for(const art of [1,2]){
    storage.setItem(keyFor(id),JSON.stringify({...base,model:'s15',art}));
    assert.throws(()=>quote('art',art,id),/desconocida/);
    assert.deepEqual(resolveWorkshopKit(id),base);
    assert.equal(JSON.parse(storage.getItem(keyFor(id))).art,art);
    assert.equal(league.state.credits,credits);
  }
  assert.throws(()=>quote('art',1,'coda'));
});

test('personal windscreen is free and isolated from equipment, wallet and art',async t=>{
  const {league,quote}=profile(t),id='fairwind';
  league.transaction(s=>{s.owned.push(id);s.cards[id]=8;});
  assert.throws(()=>quote('art',1,id),/desconocida/);
  const before=resolveWorkshopKit(id),credits=league.state.credits;
  const settings={visorMode:1,visorPilot:'Miquel',visorBadge:'Toro',visorBand:'#101010',visorInk:'#eeeeee',visorAccent:'#ff9933'};
  await installPart(league,quote('visor',{...settings,turbo:3,art:2},id));
  assert.deepEqual(resolveWorkshopKit(id),{...before,...settings});
  assert.equal(league.state.credits,credits);
  assert.equal(league.state.cards[id],8);
  assert.equal(quote('visor',settings,id).applied,true);
});

test('new workshop upgrades use credits or gems and return to installed choices for free',async t=>{
  const {league,quote}=profile(t);
  league.transaction(s=>{s.credits=5000;s.gems=100;});
  for(const key of ['nitro','cage','lightening','lacquer','sticker','wheelArt','lensTint','stopLed']){
    const q=quote(key,1);
    assert.ok(q.price>0);
    assert.equal(q.currency,['nitro','cage','lightening'].includes(key)?'credits':'gems');
    assert.equal(q.cards,0);
    await installPart(league,q);
    await installPart(league,quote(key,0));
    assert.equal(quote(key,1).price,0);
  }
});

test('four workshop areas expose each stored option once, independent of the four Club grades',async()=>{
  const {workshopAreas}=await import('../src/garage-shop.js');
  const {prices}=await import('../src/workshop-store.js');
  const {parts,performanceParts}=await import('../src/car-progression.js');
  assert.deepEqual(workshopAreas.map(a=>a.name),['Mecánica','Ruedas','Carrocería','Estilo']);
  const keys=workshopAreas.flatMap(a=>a.families.flatMap(([key,,,,settings])=>settings?Object.keys(settings):[key]));
  assert.deepEqual(keys.sort(),[...Object.keys(prices),...Object.keys(performanceParts),'tires','uniform'].sort());
  assert.deepEqual(parts.map(p=>p.key),['engine','gears','differential','suspension']);
  assert.deepEqual(workshopAreas[1].families.map(f=>f[0]),['tires','rims','brakes']);
  assert.equal(workshopAreas[2].families.find(f=>f[0]==='engine')[1],'Capó');
});

test('caliper colour is free and independent of the installed brake discs and saved paint',async t=>{
  const {league,storage,quote}=profile(t);
  const {buildWorkshopVehicle}=await import('../src/workshop-vehicle.js');
  const car=VEHICLES.find(v=>v.id==='coda');
  assert.throws(()=>quote('caliperColor','#214bea'));
  league.transaction(s=>{s.cards.coda=10;});
  await installPart(league,quote('brakes',1));
  const balance=league.state.credits,cards=league.state.cards.coda;
  const previous=resolveWorkshopKit('coda');
  const tint={color:'#123456',caliperColor:'auto'};
  await installPart(league,quotePart(league,'coda',previous,tint,'caliperColor','#214bea'));
  assert.equal(league.state.credits,balance);
  assert.equal(league.state.cards.coda,cards);
  assert.deepEqual(resolveWorkshopKit('coda'),previous);
  assert.equal(loadCustomization(car,storage).color,tint.color);
  for(const quality of ['garage','race']){
    const model=buildWorkshopVehicle(car,{quality});
    try{
      assert.equal(model.materials.Pinzas.color.getHexString(),'214bea');
      model.setCustomization({caliperColor:'auto'});
      assert.equal(model.materials.Pinzas.color.getHexString(),'f42030');
    }finally{model.dispose();}
  }
});
