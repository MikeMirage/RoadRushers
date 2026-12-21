import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../studio/circuitos-reales/pruebas-web.mjs';

const {pocketTracks,pocketCourse}=await import('../src/pocket-gp.js');
const {raceCircuit}=await import('../src/pro-circuit.js');
const {proRail,requestPit}=await import('../src/pro-course.js');
const {RaceSession,trialFields}=await import('../src/race.js');
const {developerPractice,developerRace}=await import('../src/developer.js');
const {currentCourses,playerCourses}=await import('../src/course-roster.js');
const {playgroundTracks}=await import('../src/playground.js');
const {TestPilot}=await import('../src/test-pilot.js');
const {FIXED_STEP:dt}=await import('../src/timing.js');

// Published lap distances in the source inventory, by variant. These are
// sizing checks only. The shipping game has no source maps or control points.
const reference={
  sakura:5807,caleta:3337,bruma:7004,freccia:5793,cascada:4309,flecha:5891,
  vulkan:5148,lobo:20832,outback:6213,coyote:3602,etoile:13626,molino:4909,
  vespa:5245,marea:4259,garza:5278,ambar:5412,trencadis:4657,faro:4684,
  bleu:4180,blitz:3629,wald:4638,sol:3543
};
const tracks=pocketTracks();
test('each GP Pocket has one selectable loop, one in-game cover and no paid rally slot',()=>{
  const ids=tracks.map(t=>t.id);
  assert.deepEqual(ids.sort(),Object.keys(reference).map(key=>'gp-pocket-'+key).sort());
  assert.equal(new Set(tracks.map(t=>JSON.stringify(t.points))).size,22);
  for(const list of [currentCourses(),playgroundTracks()]){
    assert.deepEqual(list.filter(t=>t.pro?.pocket).map(t=>t.id).sort(),ids);
    assert.ok(playerCourses(list).every(t=>!t.pro));
  }
  for(const t of tracks){
    assert.equal(pocketCourse(t.id),t);
    const img=readFileSync(new URL('../public/assets/prl/pocket/'+t.pro.pocket.slug+'.webp',import.meta.url));
    assert.equal(img.toString('ascii',8,12),'WEBP');
  }
});

test('Pocket lengths use the 3D racing line, with no self-crossings and flat pit straights',()=>{
  for(const track of tracks){
    const c=raceCircuit(track),{pocket:g,curves,pit,widths}=track.pro,L=c.length;
    const actual=L/reference[g.slug];
    assert.ok(c.closed&&actual>=1/5&&actual<=1/3,track.name+' '+actual);
    assert.ok(Math.abs(g.length-L)<1,track.name);
    assert.ok(curves[0][0]>pit.exit&&curves.at(-1)[1]<L+pit.entry,track.name);
    assert.ok(widths.every(([s,w],i)=>w>=12&&w<=17&&(!i||s>widths[i-1][0])));
    assert.ok(Math.max(...widths.map(([,w])=>w))>=15);
    assert.ok(g.turns.every(t=>t.r>23&&t.r>proRail(c,t.s,t.side)));
    const high=Math.max(...c.samples.map(p=>p.y));
    assert.ok(Math.abs(high-g.relief)<.6&&high>8,track.name);
    for(let s=pit.entry;s<=pit.exit;s+=4){
      const p=c.at(s/L,pit.lane);
      assert.ok(Math.abs(p.x-pit.lane)<.01&&Math.abs(p.z-s)<.02&&Math.abs(p.y)<.01,track.name);
    }
    for(let i=0;i<c.count;i+=4){
      const a=c.samples[i],u=i/c.count,mid=c.at(u);
      assert.ok(Math.abs(mid.grade)<.16&&Math.abs(mid.bank)<.17,track.name);
      const projection=c.nearest(a.x,a.z,{progress:u});
      assert.ok(projection.distance<.01&&Math.abs(projection.y-mid.y)<.005);
      // Sample at 5 m intervals, excluding the local 65 m of the same road.
      for(let j=i+52;j<c.count&&j<c.count+i-52;j+=4){
        const b=c.samples[j];
        assert.ok((a.x-b.x)**2+(a.z-b.z)**2>40**2,track.name);
      }
    }
  }
});

test('GP practice, qualifying and the mixed contact grids keep the selected car and course',()=>{
  for(const t of tracks){
    const practice=developerPractice(t.id,null,'bambino');
    assert.equal(practice.settings.track.id,t.id);
    assert.equal(practice.settings.vehicle.model,'julia');
    const q=developerRace(t.id,'bambino',3,true).settings.raceRules;
    assert.ok(q.qualifying&&q.laps===1&&q.interaction==='ghost');
    for(const n of trialFields){
      const {settings:s}=developerRace(t.id,'bambino',n);
      const r=s.raceRules;
      assert.equal(s.track.id,t.id);
      assert.deepEqual(r.vehiclePool.map(v=>v.model),['julia']);
      assert.equal(r.count,n+1);
      assert.ok(r.startPosition>1&&r.startPosition<r.count);
      assert.ok(!r.qualifying&&r.laps===3&&r.interaction==='contact');
    }
  }
});

test('Étoile Express rejoin stays out of the way of cars passing at racing speed',()=>{
  const {settings:s}=developerRace('gp-pocket-etoile','bambino',7);
  // From P2 we meet a rival skipping the first stop at the merge.
  const c=raceCircuit(s.track),race=new RaceSession(c,s.vehicle,{...s.raceRules,startPosition:2});
  const car=race.player.drive,driver=new TestPilot(c);
  assert.equal(car.proEngine.powertrain.top,307);
  assert.equal(car.vehicle.model,'julia');
  assert.ok(requestPit(car));
  let released=null,passed=false;
  while(!race.finished&&race.elapsed<150){
    race.step(dt,driver.input(dt,car,{race}),'track','clear','normal');
    if(!car.pit.stops||car.pit.phase!=='track')continue;
    released??=car.distance;
    const d=car.distance-released;
    if(d>45)break;
    passed||=race.rivals.some(r=>Math.abs(r.drive.z-car.z)<2&&r.drive.speed>50);
    if(d<30)assert.ok(car.road.offset< -3,car.road.offset);
  }
  assert.ok(released&&passed);
  assert.ok(car.distance-released>=45);
  assert.equal(car.pit.stops,1);
  assert.equal(car.wear?.total??0,0);
});

test('rain at Bosque del Lobo keeps timing the back of the grid after the player finishes',async()=>{
  const {continueRivalClocks}=await import('../src/race-results.js');
  const {settings:s}=developerRace('gp-pocket-lobo','bambino',11);
  const c=raceCircuit(s.track),race=new RaceSession(c,s.vehicle,s.raceRules);
  const pilot=new TestPilot(c),weather='rain';
  const team=race.racers.filter(r=>r.isPlayer||[4,7,8].includes(r.slot));
  for(const r of team)assert.ok(requestPit(r.drive));
  while(!race.finished&&race.elapsed<900){
    race.step(dt,pilot.input(dt,race.player.drive,{race,weather}),'track',weather,'normal');
  }
  const {elapsed}=race, {finishTime,place}=race.player;
  assert.ok(finishTime&&place);
  const report={complete:true,racers:race.standings().map(({id,finishTime})=>({id,finishTime}))};
  assert.ok(report.racers.some(r=>r.finishTime==null));
  await new Promise(resolve=>continueRivalClocks(race,report,{weather},()=>true,()=>{
    if(report.clocksClosed)resolve();
  }));
  assert.equal(race.elapsed,elapsed);
  assert.equal(race.player.finishTime,finishTime);
  assert.equal(race.player.place,place);
  assert.ok(race.racers.every(r=>r.drive.pit.stops>=1));
  for(const r of race.racers){
    const row=report.racers.find(entry=>entry.id===r.id);
    assert.ok(Number.isFinite(row.finishTime),r.name+' has no finish time');
    assert.equal(row.finishTime,r.finishTime);
    assert.equal(r.tracker.lapTimes.length,3);
    assert.ok(Math.abs(row.finishTime-r.tracker.lapTimes.reduce((a,b)=>a+b,0))<1e-6);
  }
});

test('every GP driver serves a full stop before lap three, even without player input',()=>{
  const {settings:s}=developerRace('gp-pocket-caleta','bambino',15);
  const c=raceCircuit(s.track),race=new RaceSession(c,s.vehicle,s.raceRules);
  const pilot=new TestPilot(c),car=race.player.drive;
  const seen=new Map(),work=new Map();
  assert.equal(new Set(race.racers.map(r=>r.drive.pit.bay)).size,16);
  let locked=false;
  const sample=()=>{
    for(const r of race.racers){
      const {drive:d,tracker}=r,p=d.pit;
      if(p.phase==='track')continue;
      assert.ok(d.speed*3.6<=60.001);
      if(p.phase!=='service')continue;
      assert.equal(d.speed,0);
      assert.ok(Math.abs(d.z-p.bay)<.03&&Math.abs(d.x-c.config.pro.pit.lane)<.03);
      if(!seen.has(r)){
        assert.ok(p.coating>0);
        seen.set(r,tracker.completed+1);
      }
      work.set(r,(work.get(r)||0)+dt);
    }
  };
  while(!race.finished&&race.elapsed<350){
    race.step(dt,pilot.input(dt,car,{race}));sample();
    if(car.pit.locked&&!locked){
      assert.ok(car.pit.requested);
      assert.equal(requestPit(car),false);
      locked=true;
    }
  }
  assert.ok(locked&&race.player.finishTime);
  assert.equal(seen.get(race.player),2);
  assert.deepEqual([...new Set(seen.values())].sort(),[1,2]);
  for(const r of race.racers){
    assert.equal(r.drive.pit.stops,1,r.name);
    assert.ok(work.get(r)>=r.drive.pit.duration-dt,r.name);
  }
  race.reset();
  for(const r of race.racers){
    const p=r.drive.pit;
    assert.ok(p.required&&!p.locked&&!p.requested&&!p.stops&&!p.dirt);
  }
  const ghosts=new RaceSession(c,s.vehicle,{...s.raceRules,laps:5,interaction:'ghost'});
  for(const r of ghosts.racers)r.tracker.completed=3;
  ghosts.step(dt,{steer:0,brake:false});
  assert.ok(ghosts.racers.every(r=>r.drive.pit.locked&&r.drive.pit.requested));
  for(const options of [{laps:1},{qualifying:true,interaction:'ghost'}]){
    const sprint=new RaceSession(c,s.vehicle,{...s.raceRules,...options});
    assert.ok(sprint.racers.every(r=>!r.drive.pit.required));
  }
});

test('same damage costs the same time and a stop actually cleans both kinds of car',async()=>{
  const {serviceTick}=await import('../src/pro-course.js');
  const {RaceDust}=await import('../src/car-wash.js');
  const {settings:s}=developerRace('gp-pocket-sakura','bambino',3);
  const race=new RaceSession(raceCircuit(s.track),s.vehicle,s.raceRules);
  const dust=new RaceDust(null);
  let rendered;
  dust.attach('julia',{setDust(level){rendered=level;}},false);
  const times=[];
  for(const r of [race.player,race.rivals[0]]){
    const d=r.drive,p=d.pit;
    d.applyImpact({x:d.x,z:d.z+2,normalSpeed:13});
    assert.ok(d.wear.total>0&&d.impaired.acceleration<d.vehicle.acceleration);
    Object.assign(p,{phase:'entry',s:p.bay,dirt:.8,requested:true});
    serviceTick(d,dt);
    assert.ok(p.duration>2.5);
    dust.step(d,dt,s);
    assert.equal(rendered,.8);
    serviceTick(d,p.duration/4);
    dust.step(d,dt,s);
    assert.ok(rendered>0&&rendered<.8);
    p.hold=true;
    for(let t=0;t<9&&p.remaining;t+=dt)serviceTick(d,dt);
    assert.equal(p.remaining,0);
    dust.step(d,dt,s);
    assert.equal(rendered,0);
    assert.equal(d.wear,null);assert.equal(d.impaired,null);assert.equal(p.strike,null);
    assert.equal(p.phase,'service');
    p.hold=false;
    for(let t=0;t<20&&p.phase!=='track';t+=dt)serviceTick(d,dt);
    assert.equal(p.phase,'track');
    assert.equal(p.dirt,0);assert.equal(p.stops,1);
    times.push(p.duration);
  }
  assert.equal(times[0],times[1]);
});

test('GP service keeps a road-scale crew, follows the axles and fits a phone screen',async()=>{
  const T=await import('three');
  const {buildVehicle}=await import('../src/vehicles.js');
  const {VEHICLES}=await import('../src/game-catalog.js');
  const {createCharacter}=await import('../src/team-character.js');
  const {PIT_CREW_SCALE,serviceStations,serviceMotion,pocketServiceView}=await import('../src/pocket-paddock.js');
  const actor=createCharacter({mechanic:true,simple:true});
  actor.root.scale.setScalar(PIT_CREW_SCALE);
  actor.pose('idle',1);
  actor.root.updateMatrixWorld(true);
  actor.skeleton.update();
  const height=new T.Box3().setFromObject(actor.root,true).getSize(new T.Vector3()).y;
  actor.dispose();
  const {lane,box}=tracks[0].pro.pit;
  const stop={phase:'service',duration:2.5,remaining:1,bay:box};
  for(const id of ['julia','trailmaster','burbuja','flecha88']){
    const model=buildVehicle(VEHICLES.find(v=>v.model===id));
    try{
      const stations=serviceStations(model);
      const size=new T.Box3().setFromObject(model.group,true).getSize(new T.Vector3());
      if(id==='julia'){
        assert.ok(size.z>2.6*height&&size.z<3.1*height);
        assert.ok(height>size.y&&height<1.25*size.y);
      }
      for(const station of stations){
        const {side,front}=station;
        const wheel=model.wheelSlots.find(w=>w.side===side&&w.front===front);
        const {x,z,work}=serviceMotion(stop,lane,station);
        assert.ok(work&&Math.abs((z-box)-wheel.steer.position.z)<1e-6);
        assert.ok((x-lane)*side>Math.abs(wheel.steer.position.x)+wheel.width/2+.28);
        // A mechanic on the far side must clear the bumpers on both trips.
        for(let i=0;i<=100;i++){
          const pose=serviceMotion({...stop,remaining:stop.duration*i/100},lane,station);
          assert.ok(Math.abs(pose.x-lane)>size.x/2+.15||Math.abs(pose.z-box)>size.z/2+.15,id);
        }
      }
      for(const aspect of [393/852,375/667,844/390]){
        const {position,look,fov}=pocketServiceView({x:lane,y:0,z:box},aspect);
        const camera=new T.PerspectiveCamera(fov,aspect,.1,100);
        camera.position.copy(position);camera.lookAt(look);camera.updateMatrixWorld(true);
        for(const station of stations){
          const {x,z}=serviceMotion(stop,lane,station);
          for(const y of [0,height]){
            const pixel=new T.Vector3(x,y,z).project(camera);
            assert.ok(Math.abs(pixel.x)<.91&&Math.abs(pixel.y)<.85&&pixel.z<1,id);
          }
        }
      }
    }finally{model.dispose();}
  }
});
