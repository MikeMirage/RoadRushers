import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {VEHICLES} from '../src/game-catalog.js';
import {developerCourses,developerMenu,developerPractice} from '../src/developer.js';

test('Developer offers every real car once without cheats or ownership changes',()=>{
  const league=new League(null);
  const before=JSON.stringify(league.state);
  const borrowed=VEHICLES.find(v=>!league.owns(v.id));
  assert.ok(borrowed);
  const menu=developerMenu(league,new Set([borrowed.id]),borrowed.id,false,'home');
  const ids=[...menu.matchAll(/<option value="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(ids.sort(),VEHICLES.map(v=>v.id).sort());
  assert.ok(menu.includes(`value="${borrowed.id}" selected>`));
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
