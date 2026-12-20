import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Color} from 'three';
import {Circuit} from '../src/circuit.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {brasilCourses,brasilPracticeSection,brasilSections,brasilSites,brasilWeather} from '../src/brasil-stage.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {createDrive,scoringProgress,LapTracker} from '../src/rally-drive.js';
import {forestSection,forestGround} from '../src/sweden-stage.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP as dt} from '../src/timing.js';
import {SEA} from '../src/rally-water.js';

const routes=brasilCourses();

test('Brazil has two linear rallies, nine sector starts and a three-lap circuit',()=>{
  assert.deepEqual(routes.map(t=>t.id),['brasil-costa','brasil-quedas','brasil-lama']);
  let starts=0;
  for(const route of routes){
    const c=new Circuit(route),loop=route.brasil==='lama';
    assert.deepEqual(c.layout.errors,[]);
    assert.equal(c.closed,loop);
    assert.equal(route.pointToPoint,!loop);
    assert.ok(Math.abs(c.length-({costa:4195,quedas:2783,lama:1366})[route.brasil])<6);
    assert.ok(Math.abs(c.at(1).y)<.01);
    for(const key of Object.keys(brasilSections[route.brasil]??{})){
      const sector=brasilPracticeSection(c,key);
      assert.equal(developerPractice(route.id,key,'coda').sector,key);
      assert.ok(sector.progress>0&&sector.progress<1);
      starts++;
    }
    assert.equal(developerPractice(route.id,'orilla','coda'),null);
    for(const qualify of [true,false]){
      const {raceRules}=developerRace(route.id,'coda',15,qualify).settings;
      assert.equal(raceRules.count,16);
      assert.equal(raceRules.laps,!qualify&&loop?3:1);
    }
  }
  assert.equal(starts,9);
});

test('the shower clears over the mountain, leaving a dry street and a loose sandy finish',()=>{
  const c=new Circuit(routes[0]),s=brasilSites(c);
  assert.equal(brasilWeather('costa',0).rain,0);
  assert.equal(brasilWeather('costa',42,.24).rain,1);
  assert.equal(brasilWeather('costa',100,.71).water,0);
  assert.equal(brasilWeather('lama',78).rain,0);
  assert.ok(brasilWeather('quedas',105).rain>=.5);
  assert.ok(s.brejo<s.catarata&&s.catarata<s.alto&&s.alto<s.morro&&s.morro<s.praia);
  assert.ok(c.at(s.alto/c.length).y>99);
  assert.equal(c.surfaceAt((s.brejo+27)/c.length),'mud');
  assert.equal(c.surfaceAt((s.morro+44)/c.length),'asphalt');
  const end=forestSection(c,c.length-10);
  assert.equal(forestGround(end,0).beach,1);
  assert.ok(forestGround(end,0).height>SEA);
  assert.ok(forestGround(end,18).height<SEA);
});

test('animated falls, wooden causeway and surf agree with the immersion and collision probes',()=>{
  for(const route of routes){
    const c=new Circuit(route),s=brasilSites(c),root=buildVenueBackdrop(c),at=root.userData.rallyAt;
    const spot=(m,x)=>{const p=c.at(m/c.length,x);return at(p.x,p.z);};
    for(const name of ['mata-cipo','mata-palm','mata-log','mata-stone','mata-canopy'])
      assert.ok(root.getObjectByName(name)?.isInstancedMesh);
    assert.ok(root.userData.rallyProps.some(a=>a.kind==='rock'&&a.radius<.48));
    assert.ok(root.userData.rallyProps.some(a=>a.kind==='rock'&&a.radius>1));
    for(let m=1;m<c.length;m+=4)assert.ok(spot(m,0).height>SEA,route.id+' '+m);
    const count=root.children.filter(o=>o.name==='brasil-catarata').length;
    assert.equal(count,({costa:1,quedas:2,lama:0})[route.brasil]);
    const froth=root.children.filter(o=>o.name==='brasil-espuma');
    const rocks=root.children.filter(o=>o.name==='brasil-pedras');
    assert.equal(froth.length,count);
    for(const [index,water] of froth.entries()){
      const stones=rocks[index].instanceMatrix.array,foam=water.instanceMatrix.array;
      assert.ok(water.count>0&&water.count<=rocks[index].count);
      for(let i=0;i<foam.length;i+=16){
        assert.ok(Math.abs(foam[i+13]-SEA-.023)<1e-5);
        assert.ok(stones.some((v,j)=>j%16===12&&v===foam[i+12]&&stones[j+2]===foam[i+14]));
      }
    }
    if(route.brasil==='quedas'){
      assert.ok(spot(s.velo+72,-12).height<SEA);
      assert.ok(spot(s.rapidos+72,12).height<SEA);
      assert.ok(spot(s.puente+85,0).wood);
      for(const x of [-9,9])assert.ok(spot(s.puente+85,x).height<SEA);
    }else if(route.brasil==='costa'){
      assert.ok(spot(s.catarata+81,13).height<SEA);
      assert.equal(spot(s.praia+51,0).surface,'sand');
      assert.ok(root.getObjectByName('brasil-morro-box'));
      assert.ok(root.getObjectByName('brasil-surf'));
      assert.ok(root.getObjectByName('brasil-sombrinhas'));
    }
  }
});

test('beach reflections stay registered to posts, flags and fans stay off the line and the scene follows the race clock',()=>{
  const c=new Circuit(routes[0]),root=buildVenueBackdrop(c);
  const {rallyAt,forest}=root.userData;
  const {u}=forest,posts=root.getObjectByName('brasil-orla-box');
  const poles=[];
  for(let i=0;i<posts.count;i++){
    const a=posts.instanceMatrix.array,k=i*16;
    if(Math.abs(a[k+5]-.49)<1e-5)poles.push([a[k+12],a[k+14]]);
  }
  assert.ok(u.markerCentres.value.length>8);
  for(const p of u.markerCentres.value)
    assert.ok(poles.some(([x,z])=>Math.hypot(x-p.x,z-p.y)<.001));
  const crowds=root.children.filter(o=>o.name==='brasil-torcida');
  const flags=root.getObjectByName('feather-flags');
  assert.ok(crowds.length>0&&flags.count>3);
  for(const batch of [...crowds,flags]){
    const a=batch.instanceMatrix.array;
    for(let i=0;i<batch.count;i++){
      const k=i*16,p=rallyAt(a[k+12],a[k+14]);
      assert.ok(p.d>.7&&p.height>SEA);
      assert.ok(Math.abs(a[k+13]-rallyAt.contactHeight(a[k+12],a[k+14]))<.025);
    }
  }
  const w={effectsEnabled:true,scene:{background:new Color()},sun:{color:new Color()},
    hemisphere:{color:new Color()},cameraRig:{reducedMotionQuery:{matches:false}}};
  const look={prlHorizon:{value:new Color()},prlNight:{}};
  const settings={data:{sun:100,ambient:100,haze:100},key:new Color(),sky:new Color(),mist:new Color()};
  const update=(progress,forestTime)=>forest.update({...c.at(progress),progress,forestTime},w,{sun:1,ambient:1},settings,look);
  update(.06,4);
  assert.ok(root.getObjectByName('mata-luz').visible);
  assert.ok(!flags.visible&&crowds.every(b=>!b.visible));
  update(.95,141);
  assert.ok(flags.visible&&crowds.every(b=>b.visible));
  assert.equal(u.skogTime.value,141);
  assert.equal(u.brasilDusk.value,1);
  w.cameraRig.reducedMotionQuery.matches=true;
  w.effectsEnabled=false;
  update(.06,4);
  assert.equal(u.skogTime.value,0);
  assert.equal(u.brasilDusk.value,0);
  assert.equal(root.getObjectByName('mata-luz').visible,false);
});

test('a stock pickup takes the crests, lands and crosses all three timing gates without a rescue',()=>{
  for(const route of routes){
    const s=developerPractice(route.id,null,'coda').settings;
    const c=new Circuit(s.track),car=createDrive(c,s.vehicle),pilot=new TestPilot(c);
    const timer=new LapTracker(0,route.pointToPoint);
    let air=0;
    for(let i=0;i<215/dt&&timer.last==null;i++){
      const a=pilot.input(dt,car,s);
      car.step(dt,a.steer,s.surface,s.weather,s.pace,a.brake);
      if(!car.grounded)air+=dt;
      timer.step(dt,scoringProgress(car));
    }
    assert.equal(car.recoveries,0,route.id);
    assert.ok(air>.25,route.id);
    assert.ok(timer.last>40&&timer.last<215,route.id);
  }
});
