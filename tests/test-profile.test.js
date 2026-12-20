import {productionCount} from './roster.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY,licenseTier,LEAGUES} from '../src/league.js';
import {catalogSlot,slotKeys,retiredSlots} from '../src/catalog-slot.js';
import {VEHICLES} from '../src/game-catalog.js';
import {groups} from '../src/economy-catalog.js';
import {testStorage,selectProfile,beginTest,endTest} from '../src/test-profile.js';
import {applyCheat} from '../src/cheats.js';
import {workshopThumb} from '../src/workshop-thumbs.js';
import {resolveWorkshopKit,saveWorkshopKit} from '../src/workshop-vehicle.js';
import {skins} from '../studio/p2/liveries.js';

function memory(){
  const db=new Map();
  return {getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k),
    key:i=>[...db.keys()][i],get length(){return db.size;}};
}
test('each factory car has exactly one path to unlock and no preinstalled racing livery',()=>{
  assert.deepEqual(Object.values(groups).flat().sort(),[...slotKeys].sort());
  assert.equal(VEHICLES.length,new Set(VEHICLES.map(v=>v.model)).size);
  for(const v of VEHICLES){
    const slot=catalogSlot(v.id);
    assert.equal(slot.skin,0);
    assert.equal(resolveWorkshopKit(v.id).skin,'');
    assert.ok(workshopThumb(v.id,'meta').endsWith('/'+v.model+'-0-meta.webp'));
  }
});
test('existing duplicate cards, component grades and race entries migrate once',()=>{
  const db=memory(),l=new League(db);
  l.transaction(s=>{
    s.owned.push('parisienne','borough','deesse');
    Object.assign(s.cards,{parisienne:5,borough:6,deesse:3});
    Object.assign(s.levels,{parisienne:3,borough:1});
    s.components={parisienne:{engine:{grade:2,owned:2}}};
    s.focus='deesse';s.run={eventId:'club',vehicleId:'parisienne',stage:1};
  });
  const migrated=new League(db);
  assert.deepEqual(migrated.state.owned,['coda','bambino','borough']);
  assert.equal(migrated.state.focus,'borough');
  assert.equal(migrated.state.run.vehicleId,'borough');
  assert.equal(migrated.level('borough'),3);
  assert.equal(migrated.state.components.borough.engine.grade,2);
  assert.equal(migrated.state.cards.borough,14);
  migrated.rename('Test');
  assert.equal(new League(db).state.cards.borough,14);
  for(const target of Object.values(retiredSlots))assert.ok(slotKeys.includes(target));
});
test('test profile scopes currency, unlocks and tuning to one tab, leaving the actual player intact',t=>{
  const source=memory(),session=memory(),real=new League(source);
  const before=source.getItem(LEAGUE_KEY);
  session.setItem('another-save','kept');
  beginTest(source,session,LEAGUE_KEY,real.state);
  const db=selectProfile(source,session);
  t.after(()=>selectProfile(source,memory()));
  const league=new League(db);
  const use=action=>league.transaction(s=>applyCheat(s,action));
  use('cars');assert.equal(league.state.owned.length,productionCount);
  assert.equal(league.level('borough'),1);
  use('level');assert.equal(league.state.xp,100);
  use('funds');const unlimited=league.state.credits;
  league.transaction(s=>{s.credits-=5000;});assert.equal(league.state.credits,unlimited);
  use('funds');assert.equal(league.state.credits,real.state.credits);
  use('cash');use('cards');assert.equal(league.state.cards.borough,150);
  use('all');assert.equal(league.state.opened.length,LEAGUES.length);
  assert.equal(licenseTier(league.state),2);
  assert.equal(league.level('coda'),5);
  assert.ok(saveWorkshopKit('fairwind',{skin:skins.s15[4].id}));
  assert.equal(resolveWorkshopKit('fairwind').skin,skins.s15[4].id);
  assert.equal(source.getItem('prl.p2.garage.1.fairwind'),null);
  assert.equal(new League(testStorage(source,session)).level('neun'),5);
  endTest(session);
  assert.equal(selectProfile(source,session),source);
  assert.equal(session.length,1);
  assert.equal(source.getItem(LEAGUE_KEY),before);
});