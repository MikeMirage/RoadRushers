import test from 'node:test';
import assert from 'node:assert/strict';
import {playerCourses} from '../src/course-roster.js';
import {Circuit} from '../src/circuit.js';
import {VEHICLES,SURFACES,WEATHER} from '../src/game-catalog.js';
import {FIXED_STEP as dt} from '../src/timing.js';
import {createDrive} from '../src/rally-drive.js';
import {rallyDrivingSurface,rallyTimingRevision,stageType} from '../src/rally-stage.js';
import {tyreCompounds} from '../src/car-progression.js';

const tracks=playerCourses();
const circuit=id=>new Circuit(tracks.find(t=>t.id===id));
const car=id=>VEHICLES.find(v=>v.id===id);
const oasis=circuit('world-sahara');
const brasil=['brasil-lama','brasil-costa','brasil-quedas'].map(circuit);

function launch(c,v,weather='clear'){
  const drive=createDrive(c,v);
  for(let i=0;i<3/dt;i++)drive.step(dt,0,'track',weather,'normal');
  return drive.speed*3.6;
}

test('Brazil uses the desert launch for FWD, AWD and RWD without changing the course material',()=>{
  for(const id of ['fairwind','borough','apex']){
    const v=car(id),target=launch(oasis,v);
    for(const c of brasil){
      assert.ok(['gravel','dirt'].includes(c.surfaceAt(0)));
      assert.ok(Math.abs(launch(c,v)-target)<.01,id+' '+c.config.id);
    }
  }
  assert.ok(Math.abs(launch(brasil[0],car('fairwind'))-63.73)<.02);
});

test('loose surfaces use Sahara grip, speed and tyre class even in puddles and on alternate roads',()=>{
  const v=car('fairwind'),c=brasil[0];
  for(const tyres of tyreCompounds){
    const d=createDrive(c,{...v,tyres});
    d.road.forest={...d.road.forest,branch:true,wood:false,leaves:.8,beach:1};
    for(const surface of ['dirt','gravel','mud']){
      d.road.forest.surface=surface;
      const road=d.contactSurface(SURFACES.asphalt,dt,'asphalt',WEATHER.clear);
      assert.equal(road.grip,SURFACES.asphalt.grip*(1+tyres.loose/100));
      assert.equal(road.speed,SURFACES.asphalt.speed);
      assert.equal(d.drivingSurface('asphalt'),'asphalt');
    }
    const rain=launch(c,{...v,tyres},'rain');
    assert.ok(Math.abs(rain-launch(oasis,{...v,tyres},'rain'))<.01);
    assert.ok(rain<launch(c,{...v,tyres}));
  }
});

test('snow, ice, asphalt, closed circuits and certified timing retain their own physics',()=>{
  const v=car('fairwind'),snow=circuit('world-norway');
  assert.ok(Math.abs(launch(snow,v)-46.76)<.02);
  const d=createDrive(brasil[0],v);
  assert.equal(d.drivingSurface('ice'),'ice');
  assert.ok(d.contactSurface(SURFACES.asphalt,dt,'asphalt',WEATHER.clear).grip<9.5);
  d.homologated=true;
  assert.equal(d.drivingSurface('dirt'),'dirt');
  assert.ok(d.contactSurface(SURFACES.dirt,dt,'dirt',WEATHER.clear).grip<3.4);
  assert.equal(rallyDrivingSurface('mud','mud'),'mud','legacy Reunion sandbox');
  const regular=createDrive(new Circuit({...oasis.config,saharaRoute:null,id:'closed',editorEnvironment:null}),v);
  assert.equal(regular.rally,undefined);
  assert.equal(regular.drivingSurface('gravel'),'gravel');
});

test('rally lap and ghost revisions change only for routes with affected sectors',()=>{
  for(const track of tracks){
    const c=new Circuit(track),type=stageType(track);
    const changed=['brasil','sweden','iceland'].includes(track.id.split('-')[0]);
    assert.equal(rallyTimingRevision(c,type,'track',false),type==='snow'||changed?2:1,track.id);
    assert.equal(rallyTimingRevision(c,type,'track',true),1,track.id);
  }
  assert.equal(rallyTimingRevision(brasil[0],'forest','asphalt',false),1);
});
