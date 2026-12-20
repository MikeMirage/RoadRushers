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
