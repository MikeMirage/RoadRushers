import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {VEHICLES} from '../src/game-catalog.js';
import {developerCourses,developerMenu,developerPractice,developerRace,developerCollection,developerWorkshop} from '../src/developer.js';

test('Developer offers every real car once without cheats or ownership changes',()=>{
  const league=new League(null);
  const before=JSON.stringify(league.state);
  const borrowed=VEHICLES.find(v=>!league.owns(v.id));
  assert.ok(borrowed);
  const menu=developerMenu(league,new Set([borrowed.id]),borrowed.id,false,'home');
  assert.doesNotMatch(menu,/<select id="dev-car"/);
  assert.ok(menu.includes(`id="dev-car" value="${borrowed.id}"`));
  assert.ok(menu.includes(`data-dev-shop="${borrowed.id}"`));
  const picker=developerCollection(developerWorkshop(null),new Set([borrowed.id]),borrowed.id);
  const ids=[...picker.matchAll(/data-dev-pick="([^"]+)"/g)].map(match=>match[1]);
  const shops=[...picker.matchAll(/data-dev-shop="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(shops,ids);
  assert.deepEqual(ids.sort(),VEHICLES.map(v=>v.id).sort());
  assert.ok(picker.includes(`data-dev-pick="${borrowed.id}" aria-pressed="true"`));
  assert.doesNotMatch(picker,/data-economy-|data-locked/);
  assert.doesNotMatch(menu,/data-dev-cheats/);
  for(const {id:track} of developerCourses()){
    for(const id of ids){
      const {settings}=developerPractice(track,null,id);
      assert.equal(settings.vehicle.id,id);
      assert.equal(settings.mode,'practice');
    }
    assert.equal(developerPractice(track,null,'missing-car'),null);
  }
  assert.equal(JSON.stringify(league.state),before);
});

test('Developer keeps rally races separate from practice, with one finish or three laps and a bounded grid',()=>{
  const menu=developerMenu(new League(null),new Set(),'coda',false,'home');
  assert.match(menu,/id="dev-field"/);
  assert.equal(developerRace('sahara-macizo','coda',4.5),null);
  assert.equal(developerRace('world-sahara','coda',Infinity),null);
  assert.equal(developerRace('unknown','coda'),null);
  for(const {id,track} of developerCourses()){
    assert.ok(menu.includes(`data-dev-race="${id}"`));
    const {settings}=developerRace(id,'coda');
    assert.equal(settings.mode,'race');
    assert.equal(settings.raceRules.laps,track.pointToPoint||track.singleLap?1:3);
    assert.equal(settings.raceRules.count,16);
    assert.equal(settings.raceRules.interaction,'contact');
    assert.equal(developerRace(id,'coda',15).settings.raceRules.count,16);
    assert.equal(developerRace(id,'coda',16),null);
    assert.equal(developerRace(id,'coda',15,true).settings.raceRules.count,16);
    assert.ok(menu.includes(`data-dev-race="${id}" data-qualify`));
  }
});

test('Developer is isolated even with a corrupt save and carries fitted grades to the grid',async t=>{
  const {developerVehicle}=await import('../src/developer.js');
  const {loadout}=await import('../src/car-progression.js');
  const {useWorkshopStorage}=await import('../src/test-profile.js');
  const sandbox=developerWorkshop({getItem(){throw Error('real profile');}});
  useWorkshopStorage(sandbox.storage);
  t.after(()=>useWorkshopStorage(null));
  assert.equal(sandbox.storage.testMode,true);
  assert.ok(sandbox.state.testAccess&&sandbox.state.claims.founders);
  assert.ok(sandbox.state.testBalance!=null);
  for(const car of VEHICLES){
    assert.ok(sandbox.owns(car.id));
    assert.deepEqual(loadout(sandbox.state,car.id).map(slot=>slot.grade),[3,3,3,3]);
    const tuned=developerVehicle(sandbox,car);
    assert.equal(tuned.economyLevel,5);
    assert.ok(tuned.acceleration>car.acceleration);
  }
  const car=VEHICLES.find(v=>v.id==='fairwind');
  const max=developerVehicle(sandbox,car);
  await sandbox.fitComponent(car.id,0,0);
  assert.ok(developerVehicle(sandbox,car).acceleration<max.acceleration);
  assert.equal(developerVehicle(developerWorkshop(),car).acceleration,max.acceleration);
});

test('Developer defaults to an all-Pro grid with identical equipment, preserving other presets',async()=>{
  const {developerGrid}=await import('../src/developer.js');
  const {gridLevels}=await import('../src/race-driver.js');
  const {raceGridVehicles}=await import('../src/race.js');
  const menu=developerMenu(developerWorkshop(),new Set(),'fairwind',true,'home');
  assert.match(menu,/id="dev-level">\s*<option value="expert" selected>Pro/);
  for(const qualifying of [false,true]){
    const {settings}=developerRace('world-sahara','fairwind',15,qualifying);
    const rules=settings.raceRules;
    const before=JSON.stringify(rules);
    developerGrid(settings,'mixed');
    assert.equal(JSON.stringify(rules),before);
    developerGrid(settings,'expert');
    assert.deepEqual(gridLevels(15,rules.difficulty,rules.fieldLevels,()=>.5),Array(15).fill('expert'));
    assert.ok(raceGridVehicles(settings.vehicle,rules).every(v=>v===settings.vehicle));
  }
});
