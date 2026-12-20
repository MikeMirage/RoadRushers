import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Circuit} from '../src/circuit.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {winterSections,winterSites,winterPracticeSection} from '../src/winter-pass.js';
import {TestPilot} from '../src/test-pilot.js';
import {RaceSession,makeRaceTrack,resolveCarContacts} from '../src/race.js';
import {RallyInteraction} from '../src/rally-interaction.js';
import {createDrive,LapTracker,scoringProgress} from '../src/rally-drive.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {disposeSceneGroup} from '../src/basic-scene.js';
import {EnvironmentLook} from '../src/environment-look.js';
import {DriftEffects} from '../src/drift-effects.js';
import {snowSurface} from '../src/snowpack.js';
import {RallyTape} from '../src/rally-tape.js';

const dt=1/120;
function venue(t,settings){
  const c=new Circuit(settings.track);
  const root=buildVenueBackdrop(c),fx=new RallyInteraction(new T.Scene(),root,c);
  t.after(()=>{fx.dispose();disposeSceneGroup(root);});
  return {c,root,at:root.userData.rallyAt};
}

test('the long Norwegian stage has a frozen crossing, nine flying starts and a single timed finish',t=>{
  const {settings}=developerPractice('norway-cascade',null,'coda');
  const {c,root,at}=venue(t,settings);
  assert.equal(c.closed,false);
  assert.ok(c.length>5000&&c.length<5100);
  assert.ok(c.layout.maxHeight>110);
  assert.deepEqual(c.layout.errors,[]);
  for(const key of Object.keys(winterSections)){
    const a=winterPracticeSection(c,key);
    assert.ok(a.progress>0&&a.progress<1&&a.metres===winterSites(c)[key]);
  }
  for(const name of ['fjord-trestle','fjord-viaduct','fjord-icefall','fjord-icicles','botany-cabins','botany-spruce'])
    assert.ok(root.getObjectByName(name),name);
  const player=createDrive(c,settings.vehicle),timer=new LapTracker(0,true);
  const bridges=c.layout.sections.filter(s=>s.spec.kind==='bridge');
  assert.equal(bridges.length,2);
  for(const [i,span] of bridges.entries()){
    player.reset(c,(span.from+span.to)/2/c.length);
    assert.equal(at(player.x,player.z).wood,i===0);
    assert.equal(player.road.wood,i===0);
    if(i===0){
      const base={grip:8};
      snowSurface(player,base);
      assert.ok(player.rally.snow.ice>=.7);
    }
  }
  player.reset(c);
  const pilot=new TestPilot(c);
  let time=null;
  for(let i=0;i<240/dt&&!time;i++){
    const a=pilot.input(dt,player,{weather:'snow'});
    player.step(dt,a.steer,'track','snow','normal',a.brake,a.throttle??1);
    time=timer.step(dt,scoringProgress(player));
  }
  assert.ok(time>=180&&time<=240);
  assert.equal(player.recoveries,0);
  assert.equal(timer.step(dt,1),null);
});

test('moonlight reaches the wheel plume, night squalls remain adjustable and daylight returns on rewind',t=>{
  const scene=new T.Scene(),environment=new T.Group(),sky=new T.HemisphereLight(0x99c9ff,0x8c97c4,2.38);
  const sun=new T.DirectionalLight(0xffefdb,3.35),car=new T.Group();
  const c=new Circuit(developerPractice('norway-cascade',null,'apex').settings.track);
  scene.background=new T.Color(0xc6daef);
  const fx=new DriftEffects(scene,new T.Texture());
  const world={scene,environment,sun,hemisphere:sky,car,circuit:c,weatherId:'snow',driftEffects:fx,
    sunOffset:new T.Vector3(-85,72,44),renderer:{toneMappingExposure:1,domElement:{}},penumbra:.1,
    renderPipeline:{setLens(){}},cameraRig:{reducedMotionQuery:{matches:false}},roadMesh:{visible:false}};
  const look=new EnvironmentLook(world);
  look.begin();
  t.after(()=>{disposeSceneGroup(environment);look.uniforms.prlField.value.dispose();});
  const sample=progress=>{
    const p=c.at(progress);
    look.tick(dt,{...p,progress});fx.lightSnow(sun,sky);
    return {count:look.flakes.geometry.drawRange.count,light:fx.snowTint.value.clone(),wind:look.uniforms.prlWeather.value.w};
  };
  const day=sample(.025),night=sample(.98);
  assert.ok(night.count>2*day.count&&night.wind>day.wind);
  assert.ok(night.light.r<day.light.r*.25&&night.light.b>night.light.r);
  assert.deepEqual(sample(.025),day);
  look.apply({...look.saved,flurry:0});
  assert.equal(sample(.98).count,0);
  assert.equal(look.flakes.visible,false);
});

test('both branches of the closed figure eight share XZ without sharing a road, a shadow or a collision',t=>{
  const {settings}=developerPractice('norway-eight',null,'coda');
  const {c,root,at}=venue(t,settings);
  assert.ok(c.closed&&c.layout.closed&&c.layout.minRadius<=34);
  assert.equal(c.layout.crossings.length,1);
  for(const width of ['original',12,14,16])assert.equal(makeRaceTrack(settings.track,width).error,null);
  const cross=c.layout.crossings[0];
  const pair=[cross.lowerProgress,cross.upperProgress].map(progress=>{
    const drive=createDrive(c,settings.vehicle);
    drive.reset(c,progress);
    assert.ok(Math.abs(drive.road.progress-progress)<.002);
    assert.ok(Math.abs(at.contactHeight(drive.x,drive.z,drive.y)-drive.road.y)<.02);
    return {drive};
  });
  assert.ok(Math.abs(pair[1].drive.y-pair[0].drive.y-9)<.03);
  assert.equal(resolveCarContacts(pair,c),0);
  assert.ok(root.getObjectByName('fjord-viaduct').userData.playerOccluder);
  assert.ok(root.getObjectByName('fjord-truss').userData.playerOccluder);
  assert.ok(root.userData.rallyProps.some(p=>p.clearance>8));
});

test('Ocho boreal starts 15 named AI plus the player, counts three laps and retains the full replay field',t=>{
  assert.equal(developerRace('unknown','coda'),null);
  assert.equal(developerRace('norway-eight','missing-car'),null);
  const {settings}=developerRace('norway-eight','coda');
  const {c}=venue(t,settings),race=new RaceSession(c,settings.vehicle,settings.raceRules);
  assert.equal(settings.mode,'race');
  assert.equal(race.interaction,'contact');
  assert.equal(race.lapCount,3);
  assert.equal(race.rivals.length,15);
  assert.equal(race.position,16);
  assert.equal(resolveCarContacts(race.racers,c),0);
  assert.equal(new Set(race.rivals.map(r=>r.name)).size,15);
  assert.ok(race.rivals.every(r=>r.controller&&r.color&&r.name));
  const pilot=new TestPilot(c),tape=new RallyTape();
  for(let i=0;i<420/dt&&!race.finished;i++){
    const input=pilot.input(dt,race.player.drive,{race,weather:'snow'});
    race.step(dt,input,'track','snow','normal');
    if(i%120===0)tape.record(race.elapsed,race.player.drive,race.rivals);
  }
  assert.ok(race.finished);
  assert.equal(race.player.tracker.lapTimes.length,3);
  assert.ok(race.rivals.every(r=>r.tracker.completed>=1));
  tape.sample(race.elapsed/2,race.rivals);
  assert.ok(race.rivals.every(r=>Number.isFinite(r.replayPose.x)));
  race.reset();
  assert.equal(race.position,16);
  assert.equal(race.player.tracker.completed,0);
});

test('Paso de la Cascada ranks a single downhill finish against fifteen rivals',t=>{
  const {settings}=developerRace('norway-cascade','coda');
  const {c}=venue(t,settings),race=new RaceSession(c,settings.vehicle,settings.raceRules);
  assert.equal(settings.raceRules.laps,1);
  assert.equal(race.lapCount,1);
  assert.equal(race.rivals.length,15);
  assert.equal(resolveCarContacts(race.racers,c),0);
  assert.equal(race.position,16);
  const pilot=new TestPilot(c);
  for(let i=0;i<350/dt&&!race.finished;i++){
    const input=pilot.input(dt,race.player.drive,{race,weather:'snow'});
    race.step(dt,input,'track','snow','normal');
  }
  assert.ok(race.finished);
  assert.equal(race.player.tracker.completed,1);
  assert.equal(race.standings()[race.position-1],race.player);
  assert.ok(race.rivals.every(r=>r.tracker.absolute>.48));
});
