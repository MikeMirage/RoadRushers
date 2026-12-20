import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Color} from 'three';
import {Circuit} from '../src/circuit.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {icelandCourses,icelandPracticeSection,icelandSections,icelandSites,
  icelandSection,icelandGround,icelandWeather,icelandWind,swash,crosswindStep} from '../src/iceland-stage.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {createDrive,scoringProgress,LapTracker} from '../src/rally-drive.js';
import {startAtlasSection} from '../src/sahara-stages.js';
import {registerBoulders} from '../src/rally-boulders.js';
import {registerWater,SEA} from '../src/rally-water.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP as dt} from '../src/timing.js';

const routes=icelandCourses();

test('each Iceland route breaks fast stretches with linked hard turns and uphill hairpins',()=>{
  for(const route of routes){
    const {sections}=new Circuit(route).layout;
    let reversals=0,climbs=0;
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1].spec,b=sections[i].spec;
      if(b.kind!=='curve')continue;
      if(a.kind==='ramp'&&a.rise>=6&&b.angle>=120&&b.radius<40)climbs++;
      if(a.kind==='curve'&&a.direction!==b.direction&&Math.min(a.angle,b.angle)>=48&&
        Math.max(a.radius,b.radius)<50)reversals++;
    }
    assert.ok(climbs>=3,route.id+' uphill hairpins');
    assert.ok(reversals>=7,route.id+' linked changes of direction');
    assert.ok(sections.some(({spec:p})=>p.kind==='straight'&&p.length>=110));
  }
});

test('Iceland offers three stages, 22 sector starts and a three-lap loop for up to sixteen cars',()=>{
  assert.deepEqual(routes.map(t=>t.id),['iceland-arenas','iceland-valle','iceland-lava','iceland-aurora']);
  let starts=0;
  for(const route of routes){
    const c=new Circuit(route),loop=route.iceland==='lava';
    assert.deepEqual(c.layout.errors,[]);
    assert.equal(c.closed,loop);
    assert.equal(route.pointToPoint,!loop);
    assert.ok(Math.abs(c.length-({arenas:3024,valle:2891,lava:2771,aurora:4196})[route.iceland])<2);
    assert.ok(Math.abs(c.at(1).y)<.01);
    const turns=c.layout.sections.map(p=>p.spec).filter(p=>p.kind==='curve');
    assert.ok(turns.length>=25);
    assert.ok(turns.filter(p=>p.angle>=145&&p.radius<=40).length>=2);
    assert.ok(c.layout.maxHeight>=45);
    assert.ok(c.layout.points.some(p=>p.grade<-.18));
    for(const key of Object.keys(icelandSections[route.iceland]??{})){
      const start=icelandPracticeSection(c,key);
      assert.equal(developerPractice(route.id,key,'coda').sector,key);
      assert.ok(start.progress>0&&start.progress<1);
      assert.equal(start.metres,icelandSites(c)[key]);
      starts++;
    }
    assert.equal(developerPractice(route.id,'orilla','coda'),null);
    for(const qualify of [true,false]){
      const {raceRules:r}=developerRace(route.id,'coda',15,qualify).settings;
      assert.equal(r.count,16);
      assert.equal(r.laps,!qualify&&loop?3:1);
      assert.equal(r.interaction,qualify?'ghost':'contact');
    }
  }
  assert.equal(starts,22);
});

test('gusts repeat from the rally clock, abate in cuttings and peak on the bridge',()=>{
  for(const route of routes){
    const c=new Circuit(route),s=icelandSites(c);
    const [open,cut]=({arenas:[s.agujas,s.corte],valle:[s.pozas,s.azufre],
      lava:[s.puente+55,80],aurora:[s.cima,s.glaciar]})[route.iceland];
    const first=icelandWind(c,open,1);
    assert.ok(first.speed>icelandWind(c,cut,1).speed*2.5);
    assert.ok(first.speed>icelandWind(c,open,4).speed*2);
    assert.deepEqual(first,icelandWind(c,open,1));
    const car={circuit:{route:c},road:{progress:open/c.length},rally:{forestTime:1},
      heading:0,grounded:true,speed:0,vx:0,vz:0};
    crosswindStep(car,dt);
    assert.equal(Math.hypot(car.vx,car.vz),0);
    car.speed=car.vz=28;
    crosswindStep(car,dt);
    assert.equal(car.heading,0);
    assert.equal(car.vz,28);
    assert.equal(Math.sign(car.vx),Math.sign(first.x));
  }
});

test('a strong gust moves the pickup sideways without steering it, with no change to homologated driving',()=>{
  const s=developerPractice('iceland-arenas',null,'coda').settings,c=new Circuit(s.track);
  function drift(time,homologated){
    const car=createDrive(c,s.vehicle);
    startAtlasSection(c,car,new LapTracker(0,true),{offset:0,progress:(icelandSites(c).agujas+36)/c.length,speed:28,turn:0});
    car.rally.forestTime=time;car.homologated=homologated;
    for(let i=0;i<2/dt;i++)car.step(dt,0,s.surface,s.weather,s.pace,false);
    return Math.abs(car.road.offset);
  }
  const gust=drift(7,false);
  assert.ok(gust>.7&&gust<2);
  assert.ok(gust>drift(3,false)*2);
  assert.ok(drift(7,true)<.001);
});

test('shore wash advances over the outer tyres and recedes without flooding the racing line',()=>{
  const c=new Circuit(routes[0]),m=icelandSites(c).agujas+15,sec=icelandSection(c,m);
  const side=icelandGround(sec,sec.half-.05),middle=icelandGround(sec,0);
  const water=Array.from({length:50},(_,i)=>swash(side,m,i*.1));
  assert.equal(Math.min(...water),0);
  assert.ok(Math.max(...water)>.3);
  for(let i=0;i<50;i++)assert.equal(swash(middle,m,i*.1),0);
  assert.ok(icelandWeather('arenas',12).rain>icelandWeather('arenas',36).rain);
  assert.equal(icelandWeather('lava',12).water,0);
});

test('the sky, spray and windsocks follow replay time, retaining a wind cue with reduced motion',()=>{
  const c=new Circuit(routes[3]),root=buildVenueBackdrop(c),{forest}=root.userData;
  const {u}=forest,socks=root.getObjectByName('iceland-windsocks');
  const w={effectsEnabled:true,scene:{background:new Color()},sun:{color:new Color()},driftEffects:{},
    hemisphere:{color:new Color()},cameraRig:{reducedMotionQuery:{matches:false}}};
  const look={prlHorizon:{value:new Color()},prlNight:{}};
  const settings={data:{sun:100,ambient:100,haze:100},key:new Color(),sky:new Color(),mist:new Color()};
  const m=icelandSites(c).laguna+17,progress=m/c.length;
  const update=forestTime=>forest.update({...c.at(progress),progress,forestTime},w,{sun:1,ambient:1},settings,look);
  update(1);
  const dir=icelandWind(c,m,1);
  assert.equal(look.prlNight.value,1);
  assert.equal(w.driftEffects.windX,.42*dir.x);
  assert.ok(socks.count>0);
  assert.equal(root.getObjectByName('iceland-aurora').material.uniforms.skogTime,u.skogTime);
  const matrices=socks.instanceMatrix.array.slice();
  update(4);assert.notDeepEqual(matrices,socks.instanceMatrix.array);
  update(1);assert.deepEqual(matrices,socks.instanceMatrix.array);
  w.cameraRig.reducedMotionQuery.matches=true;
  update(4);
  assert.equal(u.skogTime.value,0);
  assert.equal(u.isWind.value.x,icelandWind(c,m,4).x);
});

test('Iceland scenery has solid ground under the line and the pickup clears the four courses with collisions enabled',()=>{
  for(const route of routes){
    const s=developerPractice(route.id,null,'coda').settings,c=new Circuit(s.track);
    const root=buildVenueBackdrop(c),{rallyAt:at,rallyProps}=root.userData,sites=icelandSites(c);
    registerWater(c,at);
    registerBoulders(c,rallyProps);
    const spot=(m,x)=>{const p=c.at(m/c.length,x);return at(p.x,p.z);};
    for(let m=1;m<c.length;m+=4)assert.ok(spot(m,0).height>SEA,route.id+' '+m);
    assert.ok(root.getObjectByName('iceland-windsocks').isInstancedMesh);
    assert.ok(root.getObjectByName('iceland-water'));
    assert.ok(rallyProps.some(p=>p.kind==='rock'&&p.radius>1));
    if(route.iceland==='arenas'){
      assert.ok(root.getObjectByName('iceland-stack'));
      assert.ok(spot(sites.agujas+24,17).height<SEA);
    }else if(route.iceland==='valle'){
      assert.ok(root.getObjectByName('iceland-geysers'));
      assert.ok(spot(sites.geyser+42,10.81).height<SEA);
      assert.equal(spot(sites.fuente+35,0).surface,'mud');
    }else if(route.iceland==='lava'){
      assert.ok(root.getObjectByName('iceland-steel'));
      assert.ok(root.getObjectByName('iceland-volcano').isMesh);
      assert.ok(root.getObjectByName('iceland-eruption').geometry.instanceCount>300);
      assert.ok(spot(sites.descenso,0).height-spot(sites.salto,0).height>60);
      const spans=rallyProps.filter(p=>p.clearance!=null);
      assert.equal(spans.length,40);
      for(const rail of spans)assert.equal(rail.hull.length,4);
      for(const side of [-10,10])assert.ok(spot(sites.puente+54,side).height<SEA);
    }else{
      assert.ok(root.getObjectByName('iceland-glacier'));
      assert.ok(root.getObjectByName('iceland-serac').isInstancedMesh);
      assert.ok(sites.puerto-sites.glaciar>500);
      assert.ok(icelandSection(c,sites.glaciar+80).seracs>.9);
      assert.equal(spot(sites.escarcha+35,0).surface,'ice');
      assert.ok(spot(sites.cima+23,0).height>90);
    }
    const car=createDrive(c,s.vehicle),pilot=new TestPilot(c),timer=new LapTracker(0,route.pointToPoint);
    let air=0,lastBrakingPoint=0,longestRun=0,brakeGap=1;
    // Group successive brake taps into one manoeuvre, including on loose surfaces.
    for(let i=0;i<210/dt&&timer.last==null;i++){
      const a=pilot.input(dt,car,s);
      car.step(dt,a.steer,s.surface,s.weather,s.pace,a.brake);
      if(!car.grounded)air+=dt;
      const m=car.road.progress*c.length;
      if(a.brake&&brakeGap>.4){
        longestRun=Math.max(longestRun,m-lastBrakingPoint);
        lastBrakingPoint=m;
      }
      brakeGap=a.brake?0:brakeGap+dt;
      timer.step(dt,scoringProgress(car));
    }
    assert.equal(car.recoveries,0,route.id);
    assert.ok(Math.max(longestRun,c.length-lastBrakingPoint)<350,route.id+' has a long run without braking');
    if(route.iceland==='lava')assert.ok(air>.4);
    assert.ok(timer.last>45&&timer.last<210,route.id);
  }
});
