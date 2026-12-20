import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Circuit} from '../src/circuit.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {springSections,winterSections,winterSites,winterPracticeSection} from '../src/winter-pass.js';
import {TestPilot} from '../src/test-pilot.js';
import {RaceSession,makeRaceTrack,resolveCarContacts} from '../src/race.js';
import {RallyInteraction} from '../src/rally-interaction.js';
import {createDrive,LapTracker,scoringProgress} from '../src/rally-drive.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {disposeSceneGroup} from '../src/basic-scene.js';
import {EnvironmentLook} from '../src/environment-look.js';
import {DriftEffects} from '../src/drift-effects.js';
import {snowSurface} from '../src/snowpack.js';
import {rallyFestival} from '../src/rally-festival.js';
import {skiParty} from '../src/ski-party.js';
import {RallyTape} from '../src/rally-tape.js';

const dt=1/120;
function venue(t,settings){
  const c=new Circuit(settings.track);
  const root=buildVenueBackdrop(c),fx=new RallyInteraction(new T.Scene(),root,c);
  t.after(()=>{fx.dispose();disposeSceneGroup(root);});
  return {c,root,fx,at:root.userData.rallyAt};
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

test('Primer sol rises on a separate viaduct and lands on the lower ski slope',t=>{
  const {settings}=developerPractice('norway-sunrise',null,'coda');
  const {c,root,at}=venue(t,settings);
  assert.ok(!c.closed&&c.length>6200&&c.length<6300);
  assert.deepEqual(c.layout.errors,[]);
  assert.equal(settings.weather,'clear');
  const s=winterSites(c),{span}=s;
  assert.equal(c.layout.sections.filter(r=>r.from>=s.horquillas&&r.to<=s.tunel&&r.spec.angle>120).length,5);
  for(const key of Object.keys(springSections))assert.equal(winterPracticeSection(c,key).metres,s[key]);
  for(const name of ['sol-viaduct','sol-girders','sol-vault','botany-cabins','botany-spruce'])
    assert.ok(root.getObjectByName(name),name);
  const car=createDrive(c,settings.vehicle);
  for(const [m,packed] of [[700,0],[s.bosque+110,1],[s.tunel+18,0],[s.esqui+30,1]]){
    car.reset(c,m/c.length);
    assert.equal(car.road.packed,packed);
  }
  for(let m=span.start+2;m<span.lip;m+=1.5){
    car.reset(c,m/c.length);
    assert.ok(Math.abs(car.y-at.contactHeight(car.x,car.z,car.y))<.03);
    assert.ok(Math.abs(car.y-span.point(m).y)<.03);
  }
  const p=span.point(span.lip-11);
  assert.ok(p.y-at.contactHeight(p.x,p.z,-Infinity)>10);
  assert.ok(span.point(span.lip).y-span.point(span.land).y>6);
  assert.equal(span.sample(p.x+16*p.tangent.x,p.z+16*p.tangent.z),null);
  const timer=new LapTracker(0,true),pilot=new TestPilot(c);
  car.reset(c);
  let time=null,air=0;
  for(let i=0;i<265/dt&&!time;i++){
    const a=pilot.input(dt,car,{weather:'clear'});
    car.step(dt,a.steer,'track','clear','normal',a.brake,a.throttle??1);
    if(car.activeGap)air=Math.max(air,car.airTime);
    time=timer.step(dt,scoringProgress(car));
  }
  assert.ok(air>.9&&air<1.5);
  assert.equal(car.recoveries,0);
  assert.ok(time>=205&&time<=255);
});

test('live opponents yaw on an offset shunt in either direction and recover on their own tyres',()=>{
  const {settings}=developerRace('norway-sunrise','coda',15);
  const c=new Circuit(settings.track);
  function shunt(interaction,shift){
    const race=new RaceSession(c,settings.vehicle,{count:2,interaction,fieldLevels:'uniform'});
    const a=race.player.drive,b=race.rivals[0].drive;
    for(const [car,m,x,v] of [[b,37,0,14],[a,33.5,shift,26]]){
      car.reset(c,m/c.length,x);
      car.vx=v*Math.sin(car.heading);car.vz=v*Math.cos(car.heading);car.speed=v;
    }
    race.rivals[0].controller.reset(0);
    for(let i=0;i<36;i++)race.step(dt,{steer:0,brake:false});
    const yaw=b.heading,slip=b.contactSlip;
    for(let i=36;i<120;i++)race.step(dt,{steer:0,brake:false});
    const offset=b.road.offset;
    assert.ok(b.contactSlip<=slip);
    race.reset();
    assert.equal(b.contactSlip,0);
    return {yaw,offset};
  }
  const ghost=shunt('ghost',1.12);
  for(const side of [-1,1]){
    const hit=shunt('contact',side*1.12);
    assert.ok((hit.yaw-ghost.yaw)*side>.1);
    assert.ok((hit.offset-ghost.offset)*side>.85);
  }
  assert.ok(Math.abs(shunt('contact',0).yaw)<.01);
});

test('Primer sol slalom gates flex together and the crowd throws confetti on approach',t=>{
  const {settings}=developerPractice('norway-sunrise',null,'coda');
  const {c,root,fx}=venue(t,settings),s=winterSites(c);
  const flags=root.userData.rallyProps.filter(p=>p.kind==='flag'&&p.pieces.length===4)
    .map(p=>({p,r:c.nearest(p.x,p.z)})).sort((a,b)=>a.r.progress-b.r.progress);
  assert.ok(flags.length>=25);
  for(const [i,{r,p}] of flags.entries()){
    const m=r.progress*c.length;
    assert.ok(m>s.esqui&&m<s.fiesta);
    assert.ok(Math.abs(r.offset)+p.radius<c.widthAt(r.progress)/2);
    if(i)assert.ok(r.offset*flags[i-1].r.offset<0);
  }
  const {p,r}=flags[0],drive=createDrive(c,settings.vehicle);
  const matrices=()=>p.pieces.map(({mesh,index})=>{
    const mat=new T.Matrix4();mesh.getMatrixAt(index,mat);return mat;
  });
  const initial=matrices();
  drive.reset(c,r.progress,r.offset);drive.speed=22;
  fx.update(.09,drive);
  assert.equal(drive.speed,22);
  matrices().forEach((mat,i)=>assert.ok(!mat.equals(initial[i])));
  drive.reset(c,(s.esqui+44)/c.length);
  for(let i=0;i<90;i++)fx.update(1/60,drive);
  assert.deepEqual(matrices(),initial);
  assert.equal(drive.interpolated(1).powder,1);
  const rival=createDrive(c,settings.vehicle);
  rival.reset(c,r.progress,r.offset);rival.speed=18;
  const rivals=[{drive:rival}];
  fx.update(.09,drive,null,{interaction:'ghost',rivals});
  assert.deepEqual(matrices(),initial);
  fx.update(.09,drive,null,{interaction:'contact',rivals});
  assert.ok(matrices().every((mat,i)=>!mat.equals(initial[i])));
  fx.reset();
  assert.deepEqual(matrices(),initial);
  const scene=new T.Scene(),festival=rallyFestival({scene,environment:root},c);
  t.after(()=>festival.dispose());
  const end=scene.getObjectByName('Après-ski · directo').parent;
  const fans=end.getObjectsByProperty('name','Afición').reduce((n,b)=>n+b.count,0);
  assert.ok(fans>20&&fans<80);
  drive.reset(c,1-28/c.length);
  festival.update(drive.interpolated(1),dt,-1,0,222);
  const chips=end.getObjectByName('Confeti');
  assert.ok(chips.visible&&chips.count<200);
  festival.update(drive.interpolated(1),dt,.25,0,223);
  assert.equal(chips.count,chips.instanceMatrix.count);
  festival.update(drive.interpolated(1),dt,-1,0,225,true);
  assert.equal(chips.visible,false);
});

test('ski finish only films the approach, hides the screen during capture and restores render state',t=>{
  const scene=new T.Scene(),area=new T.Group(),shadowMap={autoUpdate:false,needsUpdate:true};
  scene.add(area);
  const old={},pose={x:0,y:0,z:-47,heading:0};
  let target=old,captures=0;
  const renderer={getRenderTarget:()=>target,setRenderTarget:v=>target=v,shadowMap,clear(){},
    render(s,camera){
      assert.equal(s,scene);
      assert.ok(camera.isPerspectiveCamera);
      assert.equal(area.getObjectByName('Après-ski · directo').visible,false);
      assert.notEqual(target,old);captures++;
    }};
  const party=skiParty({renderer,scene},area,6);
  t.after(()=>{party.dispose();disposeSceneGroup(scene);});
  party.update(pose,-47,-1,1/60,false,-1);party.broadcast();
  assert.equal(captures,1);
  assert.equal(target,old);assert.equal(shadowMap.needsUpdate,true);
  assert.ok(area.getObjectByName('Après-ski · fuegos').visible);
  party.update(pose,-46,-1,1/60,false,-1);party.broadcast();
  party.update(pose,2,.5,.21,true,.4);party.broadcast();
  assert.equal(captures,1);
  assert.equal(area.getObjectByName('Après-ski · directo').visible,false);
  assert.equal(area.getObjectByName('Après-ski · fuegos').visible,false);
});
