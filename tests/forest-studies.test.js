import test from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {playgroundTracks} from '../src/playground.js';
import {currentCourses,forestStudies,playerCourses} from '../src/course-roster.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {RaceSession} from '../src/race.js';
import {resultContext} from '../src/results.js';
import {stageType} from '../src/rally-stage.js';

test('the normal chooser retains only modern courses and player drafts',()=>{
  const saved={...forestStudies()[0].track,id:'saved-custom',savedEditor:true};
  const pool=playgroundTracks(undefined,null);
  assert.deepEqual(playerCourses([...pool,saved]).map(t=>t.id),[...currentCourses().map(t=>t.id),saved.id]);
  assert.ok(pool.some(t=>t.id==='world-reunion'));
});

const key=s=>resultContext(s,new Circuit(s.track)).key;
test('forest lab restores two sets of three art directions and a separate mixed-surface course',()=>{
  const originals=forestStudies(),copy=structuredClone(originals);
  assert.equal(originals.length,3);
  assert.equal(currentCourses().filter(t=>!t.pro).length,16);
  assert.deepEqual(currentCourses().filter(t=>t.pro).map(t=>t.id),['prl-lombardia-v1']);
  for(const {track,looks} of originals){
    const id=track.id,base=new Circuit(track);
    assert.ok(!currentCourses().some(t=>t.id===id));
    const standard=developerPractice(id,null,'coda').settings;
    const restored=developerPractice(id,null,'coda',{width:'original'}).settings;
    assert.notEqual(key(standard),key(restored));
    assert.equal(stageType(standard.track),id==='world-reunion'?'mud':null);
    const wide=new Circuit(standard.track),old=new Circuit(restored.track);
    for(let i=0;i<=512;i++){
      const u=i/512;
      assert.equal(wide.widthAt(u),12);
      assert.equal(old.widthAt(u),base.widthAt(u));
      assert.deepEqual(wide.at(u),base.at(u));
    }
    for(const [i,name] of (looks??[track.name]).entries()){
      const art='abc'[i],p=developerPractice(id,null,'coda',{art});
      assert.equal(p.look,looks?art:null);
      assert.equal(p.settings.track.name,name);
      assert.equal(key(p.settings),key(standard));
      for(const timed of [false,true]){
        const race=developerRace(id,'coda',15,timed,{art});
        assert.equal(race.look,p.look);
        const s=race.settings,grid=new RaceSession(new Circuit(s.track),s.vehicle,s.raceRules);
        assert.equal(grid.racers.length,16);
        assert.equal(grid.lapCount,timed?1:3);
      }
    }
  }
  assert.deepEqual(forestStudies(),copy);
});
