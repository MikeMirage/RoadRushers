import test from 'node:test';
import assert from 'node:assert/strict';
import {Color,Texture,Scene} from 'three';
import {DriftEffects} from '../src/drift-effects.js';
import {Circuit} from '../src/circuit.js';
import {SURFACES,TRACKS} from '../src/config.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {stageType} from '../src/rally-stage.js';
import {createDrive,LapTracker,scoringProgress} from '../src/rally-drive.js';
import {RallyTape} from '../src/rally-tape.js';
import {roadFrame} from '../src/road-audio.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP as dt} from '../src/timing.js';
import {forestSites,forkOffset,forestSection,forestGround,forestWeather,basin,swedishForest,millLoop} from '../src/sweden-stage.js';

const skog=new Circuit(swedishForest()),mill=new Circuit(millLoop());
const sites=forestSites(skog);
const practice=developerPractice('sweden-skog',null,'coda').settings;

test('Sweden has two closed rally courses with open shoulders and separate lap rules',()=>{
  const original=new Circuit(TRACKS.find(t=>t.id==='aserradero'));
  assert.ok(Math.abs(mill.length-original.length*2)<1);
  assert.ok(skog.length>4300&&skog.length<4400);
  assert.ok(Math.max(...skog.samples.map(p=>p.y))>=49);
  assert.ok(skog.layout.sections.filter(s=>s.spec.angle>=160).length>=2);
  assert.ok(sites.galleries.length>=2);
  for(const c of [skog,mill]){
    const id=c.config.id;
    assert.ok(c.closed);
    assert.equal(stageType(c.config),'forest');
    const widths=Array.from({length:150},(_,i)=>c.widthAt(i/150));
    assert.ok(Math.min(...widths)>=9.5&&Math.max(...widths)<=13);
    assert.ok(Math.max(...widths)-Math.min(...widths)>1);
    assert.equal(createDrive(c,practice.vehicle).circuit.widthAt(.2),Infinity);
    for(const qualifying of [false,true]){
      const {raceRules}=developerRace(id,'coda',15,qualifying).settings;
      assert.equal(raceRules.laps,qualifying||c===skog?1:3);
      assert.equal(raceRules.count,16);
      assert.equal(raceRules.interaction,qualifying?'ghost':'contact');
    }
  }
});

test('both lines of each split stay on course, rejoin at grade and leave an off-road island',()=>{
  const car=createDrive(skog,practice.vehicle);
  assert.equal(sites.forks.length,3);
  for(const f of sites.forks){
    for(const m of [f.from,f.to])assert.equal(forkOffset(f,m),0);
    for(let i=0;i<=60;i++){
      const m=f.from+(f.to-f.from)*i/60,u=m/skog.length;
      for(const x of [0,forkOffset(f,m)]){
        const p=skog.at(u,x),r=car.circuit.nearest(p.x,p.z,{progress:u});
        assert.ok(r.edgeDistance< -4);
        assert.ok(Math.abs(r.progress-u)*skog.length<.08);
        assert.ok(Math.abs(r.y-p.y)<.08);
      }
    }
    const m=(f.from+f.to)/2,sec=forestSection(skog,m);
    assert.ok(forestGround(sec,f.swing/2).edge>2);
    assert.notEqual(forestGround(sec,0).surface,forestGround(sec,f.swing).surface);
    assert.equal(forestGround(sec,f.swing).surface,f.surface);
    car.reset(skog,m/skog.length,f.swing);
    car.step(dt,0,'track','clear','normal');
    assert.equal(car.rally.offTime,0);
    assert.equal(car.interpolated(1).forestSurface,f.surface);
    assert.ok(Math.abs(scoringProgress(car)*skog.length-m)<.15);
  }
});

test('rain comes after a minute, pools spread and a roof only protects its covered lane',()=>{
  assert.deepEqual(forestWeather(60),{water:0,rain:0});
  assert.ok(forestWeather(68).rain>0&&forestWeather(68).rain<1);
  assert.deepEqual(forestWeather(118),{water:1,rain:1});
  for(const mud of [false,true]){
    const width=water=>Array.from({length:90},(_,i)=>basin(6.5,i*.1-4.5,mud,water)).filter(x=>x>0).length;
    assert.ok(width(0)<width(.4)&&width(.4)<width(1));
  }
  const car=createDrive(skog,practice.vehicle),g=sites.galleries[0],m=(g.from+g.to)*.5;
  car.reset(skog,m/skog.length,g.side*4);
  car.rally.forestTime=120;
  assert.ok(car.road.sheltered);
  assert.equal(car.contactSurface(SURFACES.asphalt,dt).grip,SURFACES.asphalt.grip);
  car.reset(skog,m/skog.length,-g.side*4);
  car.rally.forestTime=120;
  assert.equal(car.road.sheltered,false);
  assert.ok(car.contactSurface(SURFACES.asphalt,dt).grip<SURFACES.asphalt.grip);
  const tape=new RallyTape();
  tape.record(0,car);car.rally.forestTime=121;tape.record(1,car);
  assert.equal(tape.sample(.5).forestTime,120.5);
  car.reset(skog,0,0);
  assert.equal(car.interpolated(1).forestTime,0);
});

test('a straight pass through an asphalt puddle sprays only from the submerged tyre',()=>{
  const fx=new DriftEffects(new Scene(),new Texture());
  const drive={x:0,y:0,z:0,groundY:0,heading:0,steer:0,speed:20,slip:0,impact:0,grounded:true,forestSurface:'asphalt'};
  const ground=x=>({height:0,d:-2,pool:x>0});
  for(let i=0;i<6;i++){
    drive.z+=.4;
    fx.update(.02,drive,true,'asphalt',skog.config,null,null,ground);
  }
  const live=fx.particles.filter(p=>p.life>0);
  assert.ok(live.length>0&&live.every(p=>p.water));
  assert.ok(live.some(p=>p.cloud)&&live.some(p=>p.gravity>0));
  assert.equal(fx.lastTires.filter(t=>t.wet).length,1);
  fx.reset();
  assert.equal(fx.activeCount,0);
});

test('the forest backdrop matches the tyre sampler, the mill and the thawing lake',()=>{
  for(const c of [skog,mill]){
    const root=buildVenueBackdrop(c),{rallyAt:at,forest,rallyProps}=root.userData;
    for(const id of ['skog-grass','skog-spruce','skog-birch','skog-mill-rod','skog-rain'])
      assert.ok(root.getObjectByName(id),id);
    for(const p of rallyProps){
      if(p.kind!=='plant')assert.ok(at(p.x,p.z).d>=p.radius-.07,p.kind+' intrudes on the road');
    }
    assert.ok(rallyProps.filter(p=>p.kind==='tree').length>c.length*.65);
    if(c===mill)continue;
    assert.ok(root.getObjectByName('skog-thaw'));
    assert.ok(root.getObjectByName('skog-arcade-box'));
    const deck=(sites.lake.from+sites.lake.to)*.5/c.length;
    for(const x of [0,c.widthAt(deck)*.5-.06]){
      const p=c.at(deck,x);
      assert.ok(at(p.x,p.z).wood);
      assert.ok(Math.abs(at.contactHeight(p.x,p.z)-p.y)<.01);
    }
    for(const f of sites.forks){
      const progress=(f.from+f.to)*.5/c.length;
      const lane=c.at(progress),alternate=c.at(progress,f.swing);
      assert.equal(at(lane.x,lane.z).surface,c.surfaceAt(progress));
      assert.equal(at(alternate.x,alternate.z).surface,f.surface);
    }
    const channel=c.at(deck,9);
    assert.ok(at.overChannel(channel.x,channel.z));
    const car=createDrive(c,practice.vehicle);
    car.reset(c,deck,0);
    assert.equal(roadFrame(car,'forest','asphalt').surface,'wood');
    const w={effectsEnabled:true,scene:{background:new Color()},sun:{color:new Color()},hemisphere:{color:new Color()},cameraRig:{}};
    const look={prlHorizon:{value:new Color()},prlNight:{}};
    const settings={data:{sun:100,ambient:100,haze:100},key:new Color(),sky:new Color(),mist:new Color()};
    const apply=(progress,forestTime)=>forest.update({...c.at(progress),progress,forestTime},w,{sun:1,ambient:1},settings,look);
    apply(.993,0);
    assert.equal(w.alpineDusk,0);
    const probe=c.at(6.5/c.length,1);
    assert.equal(at(probe.x,probe.z).pool,false);
    apply(.6,119);
    assert.ok(root.getObjectByName('skog-rain').visible);
    assert.ok(at(probe.x,probe.z).pool);
    apply(0,0);
    assert.equal(at(probe.x,probe.z).pool,false);
    assert.equal(root.getObjectByName('skog-rain').visible,false);
  }
});

test('a stock Badlands R runs the full Värmland lap in about two and a half minutes',()=>{
  const drive=createDrive(skog,practice.vehicle),pilot=new TestPilot(skog),timer=new LapTracker(0);
  for(let i=0;i<175/dt&&timer.last==null;i++){
    const input=pilot.input(dt,drive,practice);
    drive.step(dt,input.steer,practice.surface,practice.weather,practice.pace,input.brake);
    timer.step(dt,scoringProgress(drive));
  }
  assert.equal(drive.recoveries,0);
  assert.ok(timer.last>135&&timer.last<165,'lap time '+timer.last);
});
