import assert from 'node:assert/strict';
import test from 'node:test';
import {Circuit} from '../src/circuit.js';
import {developerCourses,developerPractice,developerRace} from '../src/developer.js';
import {RaceSession,resolveCarContacts,trialFields} from '../src/race.js';
import {RallyTape} from '../src/rally-tape.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP as dt} from '../src/timing.js';

test('all twenty-three rally layouts expose practice, timed runs and a maximum field of 16 including the player',()=>{
  assert.equal(developerCourses().length,23);
  assert.deepEqual(trialFields,[3,7,11,15]);
  for(const {id,track} of developerCourses()){
    const practice=developerPractice(id,null,'coda').settings;
    assert.equal(practice.mode,'practice');
    for(const timed of [false,true]){
      assert.equal(developerRace(id,'coda',16,timed),null);
      const {settings}=developerRace(id,'coda',15,timed);
      assert.equal(settings.raceRules.laps,timed||track.pointToPoint||track.singleLap?1:3);
      assert.equal(settings.raceRules.count,16);
      assert.equal(settings.raceRules.interaction,timed?'ghost':'contact');
      assert.equal(settings.raceRules.qualifying,timed);
    }
  }
});

test('contact starts stay clear, seeded and named on every desert layout',()=>{
  for(const track of ['world-sahara','sahara-palmeral','sahara-macizo','sahara-cumbre']){
    const {settings}=developerRace(track,'coda'),c=new Circuit(settings.track);
    for(const n of trialFields){
      const race=new RaceSession(c,settings.vehicle,developerRace(track,'coda',n).settings.raceRules);
      assert.equal(race.position,n+1);
      assert.equal(resolveCarContacts(race.racers,c),0);
      assert.equal(new Set(race.rivals.map(r=>r.name)).size,n);
      assert.ok(race.rivals.every(r=>r.name&&r.color&&r.drive.road.supported!==false));
    }
  }
});

test('qualifying starts 15 s apart, records only on-stage rivals and ranks on net time',()=>{
  const {settings}=developerRace('world-sahara','coda',15,true);
  const c=new Circuit(settings.track),race=new RaceSession(c,settings.vehicle,settings.raceRules);
  const pilot=new TestPilot(c),tape=new RallyTape();
  assert.equal(race.lapCount,1);
  assert.equal(race.interaction,'ghost');
  assert.deepEqual(race.racers.map(r=>r.startAt).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>(i-2)*15));
  assert.equal(race.elapsed,0);
  assert.ok(race.rivals[1].livePose.progress>0);
  for(let i=0;i<90/dt&&!race.finished;i++){
    const input=pilot.input(dt,race.player.drive,{race,weather:settings.weather});
    race.step(dt,input,'track',settings.weather,'normal');
    tape.record(race.elapsed,race.player.drive,race.rivals);
    if(i===1798)assert.ok(race.rivals[2].livePose.offStage);
    if(i===1800)assert.ok(!race.rivals[2].livePose.offStage&&race.rivals[2].livePose.progress<.01);
  }
  assert.ok(race.finished);
  assert.equal(race.contacts,0);
  assert.equal(race.finishers.length,race.count);
  assert.equal(race.position,1+race.rivals.filter(r=>r.finishTime<race.player.finishTime).length);
  const order=race.standings().map(r=>r.finishTime);
  assert.deepEqual(order,order.slice().sort((a,b)=>a-b));
  tape.sample(4,race.rivals);assert.ok(race.rivals[2].replayPose.offStage);
  tape.sample(18,race.rivals);assert.ok(!race.rivals[2].replayPose.offStage);
  race.reset();
  assert.equal(race.elapsed,0);
  assert.ok(race.rivals[2].livePose.offStage);
});
