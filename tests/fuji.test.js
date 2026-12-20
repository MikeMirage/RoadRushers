import test from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {fujiCourses,fujiPracticeSection,fujiSections,fujiSites} from '../src/fuji-stage.js';
import {trainOffset} from '../src/fuji-town.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {createDrive,scoringProgress,LapTracker} from '../src/rally-drive.js';
import {stageType} from '../src/rally-stage.js';
import {forestWeather,forestSection,forestGround} from '../src/sweden-stage.js';
import {roadFrame} from '../src/road-audio.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP as dt} from '../src/timing.js';

const tracks=fujiCourses();
test('two Japanese stages and one three-lap circuit are available from Developer',()=>{
  assert.deepEqual(tracks.map(t=>t.id),['fuji-lake','fuji-pass','fuji-train']);
  let sectors=0;
  for(const route of tracks){
    const loop=route.japan==='train';
    const c=new Circuit(route),start=c.at(0),end=c.at(1);
    assert.equal(stageType(route),'forest');
    assert.equal(c.closed,loop);
    assert.equal(route.pointToPoint,!loop);
    assert.ok(Math.abs(c.length-({lake:2921,pass:4080,train:1365})[route.japan])<10);
    if(loop)assert.ok(Math.hypot(end.x-start.x,end.z-start.z)<.01);
    if(route.japan==='pass')assert.ok(Math.max(...c.samples.map(p=>p.y))>120);
    assert.ok(developerPractice(route.id,null,'coda'));
    assert.equal(developerPractice(route.id,'cascada','coda'),null);
    for(const key of Object.keys(fujiSections[route.japan]??{})){
      const trial=developerPractice(route.id,key,'coda'),sector=fujiPracticeSection(c,key);
      assert.equal(trial.sector,key);
      assert.ok(sector.progress>0&&sector.progress<1);
      assert.ok(Number.isFinite(c.at(sector.progress).y));sectors++;
    }
    for(const qualifying of [false,true]){
      const {raceRules}=developerRace(route.id,'coda',15,qualifying).settings;
      assert.equal(raceRules.laps,loop&&!qualifying?3:1);
      assert.equal(raceRules.count,16);
      assert.equal(raceRules.interaction,qualifying?'ghost':'contact');
    }
  }
  assert.equal(sectors,9);
});

test('the lake stays dry on the racing line and the pass is already wet at the start',()=>{
  for(const route of tracks){
    const c=new Circuit(route),rain=route.japan==='pass';
    for(const seconds of [0,121]){
      assert.equal(forestWeather(seconds,route.japan).water>0,rain);
      assert.equal(roadFrame({forestTime:seconds},'forest','asphalt',{},false,route.japan).wetness,rain?1:0);
    }
    const root=buildVenueBackdrop(c),at=root.userData.rallyAt;
    assert.ok(root.getObjectByName('fuji-cedar'));
    assert.equal(!!root.getObjectByName('skog-rain'),rain);
    assert.equal(!!root.getObjectByName('skog-spray'),rain);
    const s=fujiSites(c);
    if(route.japan==='lake'){
      assert.ok(root.getObjectByName('fuji-mirror'));
      const shore=(s.orilla+62)/c.length;
      const land=c.at(shore),water=c.at(shore,14);
      assert.equal(at.overChannel(land.x,land.z),false);
      assert.equal(at.overChannel(water.x,water.z),true);
    }else if(rain){
      const road=forestSection(c,s.arces);
      assert.equal(forestGround(road,0).leaves,0);
      assert.ok(forestGround(road,road.half-.09).leaves>0);
    }else{
      assert.ok(root.getObjectByName('fuji-express'));
      assert.ok(root.getObjectByName('fuji-lanterns'));
      assert.ok(Math.abs(trainOffset(6.6))<.01);
      assert.ok(Math.abs(trainOffset(6.6)-trainOffset(21.8))<.001);
    }
  }
});

test('a stock car completes all three Fuji layouts through the live driving model',()=>{
  for(const route of tracks){
    const s=developerPractice(route.id,null,'coda').settings;
    const c=new Circuit(s.track),car=createDrive(c,s.vehicle),pilot=new TestPilot(c);
    const timer=new LapTracker(0,route.pointToPoint);
    for(let i=0;i<220/dt&&timer.last==null;i++){
      const a=pilot.input(dt,car,s);
      car.step(dt,a.steer,s.surface,s.weather,s.pace,a.brake);
      timer.step(dt,scoringProgress(car));
    }
    assert.equal(car.recoveries,0,route.id);
    assert.ok(timer.last>35&&timer.last<220,route.id);
  }
});
