import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Circuit} from '../src/circuit.js';
import {developerRace,developerPractice} from '../src/developer.js';
import {createDrive,LapTracker} from '../src/rally-drive.js';
import {startAtlasSection} from '../src/sahara-stages.js';
import {mallorcaCourses,mallorcaSites,mallorcaSections,mallorcaSection,mallorcaGround,
  mallorcaContactHeight,mallorcaPracticeSection,mallorcaWeather,mallorcaWind,mallorcaAmbience,
  lightningPulse} from '../src/mallorca-stage.js';
import {islandCue,IslandPlayer} from '../src/mallorca-audio.js';
import {TestPilot} from '../src/test-pilot.js';
import {registerWater} from '../src/rally-water.js';
import {registerBoulders} from '../src/rally-boulders.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';

const routes=mallorcaCourses().map(t=>new Circuit(t));
const [city,serra,cape]=routes;

test('all 24 Mallorca starts use the same course, clock and weather as a flying lap',()=>{
  let count=0;
  for(const c of routes){
    const {id,mallorca}=c.config;
    const grid=developerRace(id,'coda',15).settings.raceRules;
    assert.equal(grid.count,16);
    assert.equal(grid.interaction,'contact');
    assert.equal(grid.laps,c.closed?3:1);
    const heat=developerRace(id,'coda',15,true).settings.raceRules;
    assert.equal(heat.interaction,'ghost');
    assert.equal(heat.laps,1);
    assert.equal(heat.count,16);
    assert.equal(developerPractice(id,'no-such-place','coda'),null);
    assert.equal(mallorcaPracticeSection(c,'__proto__'),null);
    const photo=readFileSync(new URL('../public/assets/prl/courses/'+id+'.webp',import.meta.url));
    assert.equal(photo.toString('ascii',8,12),'WEBP');
    for(const key of Object.keys(mallorcaSections[mallorca])){
      const s=mallorcaPracticeSection(c,key),trial=developerPractice(id,key,'coda');
      assert.equal(trial.sector,key);
      const d=createDrive(c,trial.settings.vehicle);
      startAtlasSection(c,d,new LapTracker(0,!c.closed),s);
      const p=d.interpolated(1);
      assert.ok(Math.abs(p.progress-s.progress)<.001);
      assert.equal(p.forestTime,s.forestTime);
      const w=mallorcaWeather(mallorca,p.forestTime,p.progress);
      if(key==='far'||key==='meta')assert.ok(w.night>.95&&w.rain>.6);
      if(key==='riera')assert.ok(w.rain>.6&&w.water>.65);
      if(key==='seu')assert.equal(w.rain,0);
      // Even with the automatic throttle, drivers can take two seconds
      // to check their surroundings before making the first input.
      const {surface,weather,pace}=trial.settings;
      for(let i=0;i<240;i++){
        d.step(1/120,0,surface,weather,pace,false);
        assert.ok(Math.abs(d.road.offset)<c.widthAt(d.road.progress)*.5-1,key);
      }
      count++;
    }
  }
  assert.equal(count,24);
});

test('the fast wheel sampler matches road, camber, raised paving, ledges and water',()=>{
  for(const c of routes){
    for(let m=-1;m<c.length+2;m+=7.77){
      const section=mallorcaSection(c,m);
      for(const x of [-15,-7,-4,-.6,0,1,5,7,13]){
        const expected=c.at(m/c.length,x).y+mallorcaGround(section,x).height;
        assert.ok(Math.abs(mallorcaContactHeight(c,m,x)-expected)<1e-7,c.config.id+' '+m+' '+x);
      }
    }
  }
});

test('showers leave wet cobbles, mountain gusts die under the tram and weather follows the tape',()=>{
  const rain=mallorcaAmbience(city,.5,64),wet=mallorcaAmbience(city,.5,122);
  assert.ok(rain.rain>.8&&rain.cobbles>.9);
  assert.ok(wet.rain===0&&wet.water>.4);
  assert.equal(mallorcaAmbience(city,.5,202).water,0);
  const s=mallorcaSites(serra),sea=s.foradada+68;
  const gusts=Array.from({length:120},(_,i)=>mallorcaWind(serra,sea,30+i*.1).speed);
  assert.ok(Math.max(...gusts)-Math.min(...gusts)>10);
  assert.equal(mallorcaWind(serra,s.soller+113,33).speed,0);
  const storm=mallorcaAmbience(cape,.98,2.2);
  assert.ok(storm.thunder>.98&&storm.rain>.8&&storm.wind>0);
  assert.deepEqual(mallorcaAmbience(cape,.98,2.2),storm);
});

test('tram and delayed thunder fire on crossing only, never on pause or seek',()=>{
  const tram=t=>mallorcaAmbience(serra,(mallorcaSites(serra).soller+44+20*t)/serra.length,88+t);
  const sky=t=>mallorcaAmbience(cape,.98,t);
  assert.equal(islandCue(tram(0),tram(.1)),'bell');
  assert.equal(islandCue(tram(.1),tram(.2)),null);
  assert.equal(islandCue(tram(-1),tram(.1)),null);
  assert.equal(islandCue(tram(.1),tram(0)),null);
  assert.ok(lightningPulse(1.46)>.9);
  assert.equal(islandCue(sky(1.35),sky(1.46)),null);
  assert.equal(islandCue(sky(2.01),sky(2.06)),'thunder');
  assert.equal(islandCue(sky(2.06),sky(2.06)),null);
  assert.equal(islandCue(sky(1),sky(2.06)),null);
  assert.equal(islandCue(sky(2.01),mallorcaAmbience(cape,.3,2.06)),null);
  let stopped=0;
  const player=new IslandPlayer({currentTime:0});
  player.previous=sky(2);
  player.sources.add({stop:()=>stopped++});
  player.update(null);player.update(null);
  assert.equal(stopped,1);
  assert.equal(player.sources.size,0);
});

test('the three local scenes expose spectators, seabirds, landmarks and independent weather uniforms',()=>{
  for(const [i,c] of routes.entries()){
    const root=buildVenueBackdrop(c);
    for(const name of ['mallorca-mediterranean','mallorca-public','mallorca-gaviotas',
      ['palma-la-seu-box','tramuntana-tramvia','formentor-haz-giratorio'][i]])
      assert.ok(root.getObjectByName(name),name);
    assert.equal(!!root.getObjectByName('tramuntana-hojarasca'),i===1);
    assert.ok(root.userData.rallyProps.length>30);
    assert.ok(root.userData.forest.u.skogWet);
  }
});

test('powerful rivals keep a steering reserve in both directions at Albercutx',()=>{
  const root=buildVenueBackdrop(cape),dt=1/120;
  registerWater(cape,root.userData.rallyAt);
  for(const id of ['velo','c7-sport']){
    registerBoulders(cape,root.userData.rallyProps);
    const {settings:s}=developerPractice(cape.config.id,null,id);
    const car=createDrive(cape,s.vehicle),pilot=new TestPilot(cape);
    let peak=0;
    for(let i=0;i<150/dt&&car.road.progress*cape.length<2300;i++){
      const a=pilot.input(dt,car,s);
      car.step(dt,a.steer,s.surface,s.weather,s.pace,a.brake);
      peak=Math.max(peak,car.speed);
    }
    assert.ok(car.road.progress*cape.length>=2300,id);
    assert.ok(peak>24,id);
    assert.equal(car.recoveries,0,id);
  }
});
