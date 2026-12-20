import test from 'node:test';
import assert from 'node:assert/strict';
import '../studio/circuitos-reales/pruebas-web.mjs';
const {FIXED_STEP:dt}=await import('../src/timing.js');
const {lombardiaCourse,LOMBARDIA_ID}=await import('../src/lombardia.js');
const {raceCircuit}=await import('../src/pro-circuit.js');
const {proSurface,proSection,proLimit,proRail,proContact,PRO_CRITICAL,requestPit}=await import('../src/pro-course.js');
const {VEHICLES}=await import('../src/game-catalog.js');
const {createDrive}=await import('../src/rally-drive.js');
const {RaceSession,resolveCarContacts}=await import('../src/race.js');
const {TestPilot}=await import('../src/test-pilot.js');
const {League}=await import('../src/league.js');
const {resolvePlayground,playgroundTracks}=await import('../src/playground.js');
const {playerCourses,currentCourses}=await import('../src/course-roster.js');
const {upgradedVehicle}=await import('../src/economy-config.js');
const {WEATHER}=await import('../src/config.js');

const {developerMenu}=await import('../src/developer.js');
const circuit=raceCircuit(lombardiaCourse());
const {length:L}=circuit, {pit}=circuit.config.pro;
const vehicle=VEHICLES.find(v=>v.id==='apex');
const advance=drive=>drive.step(dt,0,'track','clear','normal',false,0);
const at=(drive,s,offset=0,speed=0,sideways=false)=>{
  const u=(1+s/L)%1;
  drive.reset(circuit,u,offset);
  const a=circuit.at(u),dir=sideways?a.normal:a.tangent;
  drive.speed=speed;
  drive.vx=dir.x*speed;
  drive.vz=dir.z*speed;
  return drive;
};
const hit=(car,normalSpeed=17)=>car.applyImpact({x:car.x+1,z:car.z,normalSpeed,strength:1});

test('Pages has one Pro course and a separate Developer entry for each kind of session',()=>{
  const {league}=setup();
  const view=developerMenu(league,new Set(),'coda',true,'home');
  assert.deepEqual(currentCourses().filter(t=>t.pro).map(t=>t.id),[LOMBARDIA_ID]);
  assert.deepEqual(playgroundTracks().filter(t=>t.pro).map(t=>t.id),[LOMBARDIA_ID]);
  assert.match(view,/data-dev-track="prl-lombardia-v1"/);
  assert.match(view,/data-dev-race="prl-lombardia-v1" data-qualify/);
  assert.equal((view.match(/data-dev-race="prl-lombardia-v1"/g)||[]).length,2);
});

test('Lombardia uses the metric line, continuous grade, physical width and a Developer-only entry',()=>{
  assert.equal(playerCourses(playgroundTracks()).filter(t=>t.id===LOMBARDIA_ID).length,0);
  const {settings,error}=resolvePlayground({trackId:LOMBARDIA_ID,width:16,mode:'race'});
  assert.ok(!error);
  assert.equal(settings.track.width,10);
  assert.equal(circuit.widthAt(0),12);
  assert.equal(circuit.widthAt(625/L),10);
  assert.equal(circuit.widthAt(3100/L),11);
  assert.equal(settings.track.pro.curves.length,11);
  assert.ok(Math.abs(L-5793)<1);
  const ys=circuit.samples.map(p=>p.y);
  assert.ok(Math.max(...ys)-Math.min(...ys)>14);
  for(let i=0;i<=200;i++){
    const u=i/200,offset=(i%3-1)*4.8;
    const p=circuit.at(u,offset),road=circuit.nearest(p.x,p.z,{progress:u});
    assert.ok(Math.abs(road.offset-offset)<.04);
    assert.ok(Math.abs(p.y-road.y)<1e-6);
    assert.ok(Math.abs(road.grade-p.grade)<.001);
  }
  assert.ok(Math.abs(proSection(circuit,.999).u+.001*L)<1e-6);
});

test('barriers follow the road through the chicanes without reversing or crossing the asphalt',()=>{
  for(const side of [-1,1]){
    let last=circuit.at(0,side*proRail(circuit,0,side));
    for(let s=.25;s<L;s+=.25){
      const rail=proRail(circuit,s,side);
      assert.ok(rail>=circuit.widthAt(s/L)/2+.95);
      const next=circuit.at(s/L,side*rail);
      const along=(next.x-last.x)*next.tangent.x+(next.z-last.z)*next.tangent.z;
      assert.ok(along>0,'reversed rail at '+s+' m on side '+side);
      last=next;
    }
  }
});

test('two wheels on gravel preserve some tarmac grip and an inside tyre feels the kerb',()=>{
  const car=createDrive(circuit,vehicle);
  assert.equal(proContact(at(car,610,0)),null);
  const partial=proContact(at(car,610,4.9));
  const full=proContact(at(car,610,6.5));
  assert.ok(full.grip<partial.grip&&partial.grip<1);
  assert.ok(full.drag>partial.drag);
  assert.ok(proContact(at(car,610,-4.9)).kerb);
});

test('tyre compounds follow the wheels from dry or wet asphalt onto the gravel',()=>{
  function grip(tires,offset,weather='clear'){
    const spec=upgradedVehicle(vehicle,1,5,[],{tires});
    const car=at(createDrive(circuit,spec),610,offset);
    return car.contactSurface({grip:1},dt,'asphalt',WEATHER[weather]).grip;
  }
  const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6);
  close(grip(2,0),1.08);
  close(grip(1,0,'rain'),1.10);
  close(grip(3,6.5),.42*1.12);
  close(grip(2,4.9),(1.08+.42*.86)/2);
  close(grip(1,4.9,'rain'),(1.10+.42*.97)/2);
});

test('PRO distinguishes a kerb, gravel, grass, solid pit wall and a real tyre impact',()=>{
  const road=(s,offset)=>({progress:(s+L)%L/L,offset});
  assert.equal(proSurface(circuit,road(610,-5.6)),'kerb');
  assert.equal(proSurface(circuit,road(610,5.6)),'gravel');
  assert.equal(proSurface(circuit,road(320,6.2)),'grass');
  assert.equal(proSurface(circuit,road(-25,-12)),'asphalt');
  assert.ok(proLimit(circuit,road(-25,-5))<proLimit(circuit,road(-25,5)));
  const car=createDrive(circuit,vehicle);
  for(const [s,offset,tyres] of [[-387,6.9,true],[-500,7.5,false]]){
    at(car,s,offset+circuit.widthAt(s/L)/2-5,18,true);
    for(let i=0;i<10;i++)advance(car);
    assert.equal(car.edgeHitId,1);
    assert.equal(car.pit.impact.tyres,tyres);
    assert.ok(car.vx*car.road.nx+car.vz*car.road.nz<0);
    assert.ok(car.wear.total>0&&car.wear.total<PRO_CRITICAL);
    assert.ok(car.impaired.grip<vehicle.grip);
    assert.ok(car.impaired.speed<vehicle.speed);
    assert.ok(car.impaired.acceleration<vehicle.acceleration);
    assert.equal(car.vehicle,vehicle);
  }
});

test('damage affects acceleration on the actual solver and a reset clears it',()=>{
  const clean=at(createDrive(circuit,vehicle),65),damaged=at(createDrive(circuit,vehicle),65);
  hit(damaged);
  for(let i=0;i<300;i++)for(const car of [clean,damaged])car.step(dt,0,'track','clear','normal',false,1);
  assert.ok(damaged.speed<clean.speed*.9);
  damaged.reset(circuit);
  assert.equal(damaged.wear,null);
  assert.equal(damaged.impaired,null);
  assert.equal(damaged.pit.stops,0);
});

test('critical car must commit before the entry, can cancel, and cannot repair by crossing backwards',()=>{
  const race=new RaceSession(circuit,vehicle,{count:4,laps:3});
  const car=at(race.player.drive,pit.entry-.02,0,14);
  hit(car);
  assert.ok(requestPit(car)&&requestPit(car));
  assert.equal(race.step(dt,{steer:0}),true);
  assert.equal(car.pit.phase,'out');
  assert.equal(race.player.finishTime,null);
  assert.equal(requestPit(car),false);
  race.reset();
  assert.equal(race.finished,false);
  assert.equal(car.pit.phase,'track');
  at(car,pit.entry+.02,0,-7);
  hit(car);
  requestPit(car);
  advance(car);
  assert.equal(car.pit.phase,'track');
  assert.equal(car.pit.stops,0);
  at(car,pit.entry-.02,0,12);
  hit(car,12);
  advance(car);
  assert.equal(car.pit.phase,'track');
});

test('pit lane limits speed, isolates passing traffic, bills stationary time and restores the car',()=>{
  const car=at(createDrive(circuit,vehicle),pit.entry-.03,0,14);
  hit(car);
  requestPit(car);
  advance(car);
  assert.equal(car.pit.phase,'entry');
  assert.equal(requestPit(car),false);
  const other=at(createDrive(circuit,vehicle),pit.entry,0,14);
  assert.equal(resolveCarContacts([{drive:car},{drive:other}],circuit),0);
  let stationary=0;
  for(let i=0;i<60/dt&&car.pit.phase!=='track';i++){
    if(car.pit.phase==='service'){
      stationary+=dt;
      assert.equal(car.speed,0);
      assert.ok(Math.abs(car.road.offset-pit.lane)<.01);
      assert.ok(car.wear.total>=PRO_CRITICAL);
    }
    advance(car);
    assert.ok(car.speed<=pit.limit/3.6+1e-6);
  }
  assert.ok(stationary>=8&&stationary<8+dt*2);
  assert.equal(car.pit.phase,'track');
  assert.equal(car.pit.stops,1);
  assert.ok(car.road.offset< -3&&car.road.offset> -5);
  assert.ok(Math.abs(car.road.progress*L-pit.exit)<.2);
  assert.equal(car.wear,null);
  assert.equal(car.impaired,null);
});

test('a rear impact across pit entry cannot bypass a requested stop or critical elimination',()=>{
  for(const requested of [false,true]){
    const race=new RaceSession(circuit,vehicle,{count:2,interaction:'contact'});
    const car=at(race.player.drive,pit.entry-.08,0,4);
    at(race.rivals[0].drive,pit.entry-3.18,0,14);
    hit(car);
    if(requested)requestPit(car);
    assert.equal(race.step(dt,{steer:0}),!requested);
    assert.ok(race.contacts>0);
    assert.ok(car.road.progress*L-L>=pit.entry);
    assert.equal(car.pit.phase,requested?'entry':'out');
    assert.equal(car.pit.time,dt);
    assert.equal(race.player.finishTime,null);
    if(!requested)assert.equal(car.speed,0);
  }
});

test('16 cars arriving two abreast at the limiter merge, stop once each and leave without clipping',()=>{
  const race=new RaceSession(circuit,vehicle,{count:16,interaction:'contact'});
  const cars=race.racers.map(({drive,controller},i)=>{
    // Preserve the bay assigned by RaceSession when staging the two rows.
    const bay=drive.pit.bay;
    at(drive,pit.entry-.04-Math.floor(i/2)*5.1-(i%2)*.5,i%2?2.3:-2.3,14);
    drive.pit.bay=bay;
    requestPit(drive);
    if(i%2)hit(drive);
    if(controller){
      const decide=controller.decide.bind(controller);
      controller.decide=(...args)=>drive.pit.stops?decide(...args):{steer:0};
    }
    return drive;
  });
  const complete=car=>car.pit.stops===1&&car.pit.phase==='track';
  for(let tick=0;tick<90/dt&&!cars.every(complete);tick++){
    race.step(dt,{steer:0});
    for(let i=0;i<cars.length;i++){
      const a=cars[i];
      if(a.pit.phase!=='track')assert.ok(a.speed<=pit.limit/3.6+1e-6);
      if(a.pit.phase==='exit')assert.ok(!a.wear&&!a.impaired);
      for(let j=0;j<i;j++){
        const b=cars[j];
        if(a.pit.phase==='track'&&b.pit.phase==='track')continue;
        const ds=Math.abs(a.road.progress-b.road.progress);
        const along=Math.min(ds,1-ds)*L;
        if(along<4.3)assert.ok(Math.abs(a.road.offset-b.road.offset)>=1.96,
          'cars '+i+' and '+j+' overlapped at '+race.elapsed+' s');
      }
    }
  }
  assert.ok(cars.every(complete));
});

test('a crew waits for the transit lane to clear, except during ghost runs',()=>{
  for(const interaction of ['contact','ghost']){
    const race=new RaceSession(circuit,vehicle,{count:6,interaction});
    const car=race.rivals[4].drive,passing=race.player.drive;
    Object.assign(car.pit,{phase:'service',s:car.pit.bay,remaining:0,requested:true});
    Object.assign(passing.pit,{phase:'entry',s:car.pit.bay-4,startX:0,requested:true});
    passing.speed=14;
    race.step(dt,{steer:0});
    assert.equal(car.pit.phase,interaction==='contact'?'service':'exit');
    assert.equal(car.pit.hold,interaction==='contact');
    for(let i=0;i<1/dt;i++)race.step(dt,{steer:0});
    assert.equal(car.pit.phase,'exit');
    assert.equal(car.pit.stops,1);
    assert.equal(car.pit.hold,false);
  }
});

test('three P3 laps run with contacts, a timed player stop and AI repairs without skipping gates',()=>{
  const {settings}=resolvePlayground({trackId:LOMBARDIA_ID,vehicleId:'woking',carCategory:'p3',
    count:4,laps:3,mode:'race',difficulty:'expert',interaction:'contact',fieldLevels:'uniform'});
  const track=raceCircuit(settings.track),pilot=new TestPilot(track);
  const race=new RaceSession(track,settings.vehicle,settings.raceRules),car=race.player.drive;
  assert.ok(requestPit(car));
  hit(race.rivals[0].drive,14);
  for(let i=0;i<800/dt&&!race.finished;i++)race.step(dt,pilot.input(dt,car,{race}));
  for(const arrivals of race.finishRivals())assert.ok(Array.isArray(arrivals));
  assert.equal(race.finishers.length,4);
  assert.ok(race.rivals[0].drive.pit.stops>=1);
  assert.equal(car.pit.stops,1);
  for(const r of race.standings()){
    assert.equal(r.tracker.lapTimes.length,3);
    assert.ok(r.tracker.lapTimes.every(lap=>lap>80));
    assert.ok(Math.abs(r.finishTime-r.tracker.lapTimes.reduce((a,b)=>a+b,0))<1e-6);
  }
});

function setup(){
  const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
  const league=new League(storage);
  league.transaction(s=>{
    s.xp=850;
    s.cups.sport={podium:true};
    s.owned.push('woking');
    s.credits=10000;
  });
  return {league,storage};
}
function finish(league,a){
  const racers=Array.from({length:a.count},(_,i)=>({id:i?'rival-'+(i-1):'player',isPlayer:!i,finishTime:a.laps*60+i}));
  return league.settle(a.id,{complete:true,lapTimes:Array(a.laps).fill(60),position:1,racers});
}
test('Pages rejects a Pro race in player modes before charging or writing a result',()=>{
  const {league}=setup();
  const start=mode=>league.begin('quick','coda',{trackId:LOMBARDIA_ID,count:4,laps:1,mode});
  const before=structuredClone(league.state);
  for(const mode of ['race','practice'])assert.throws(()=>start(mode),/rally/);
  assert.deepEqual(league.state,before);
});
test('a stock P3 loan survives a reload, a rally DNF and a retry without entering the garage',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const league=new League(storage,{welcome:true});
  league.transaction(s=>{s.xp=1100;s.cups.sport={podium:true};s.credits=10000;});
  const loaner=league.event('pro').loaner;
  assert.ok(loaner);
  finish(league,league.begin('pro',loaner));
  const reloaded=new League(storage,{welcome:true});
  const attempt=reloaded.begin('pro',loaner);
  assert.equal(attempt.trackId,'brasil-costa');
  assert.equal(attempt.loan,true);
  assert.equal(attempt.level,1);
  assert.equal(reloaded.settle(attempt.id,{eliminated:true}),null);
  const retry=reloaded.begin('pro',loaner);
  assert.equal(retry.debit,0);
  assert.equal(retry.trackId,'brasil-costa');
  assert.ok(finish(reloaded,retry).xp>0);
  assert.equal(reloaded.owns(loaner),false);
});
for(const id of ['pro','masters-open']){
  test(id+' maps both old calendars to rally while preserving payment and completed heats',()=>{
    const {league,storage}=setup();
    for(const _ of league.event(id).qualifiers||[])assert.ok(finish(league,league.begin(id,'woking')).qualified);
    finish(league,league.begin(id,'woking'));
    const next=id==='pro'?'brasil-costa':'fuji-pass';
    league.transaction(s=>{s.run.proCalendar=true;});
    const current=new League(storage);
    const attempt=current.begin(id,'woking');
    assert.equal(attempt.trackId,next);
    assert.equal(attempt.debit,0);
    assert.equal(current.state.run.results.length,1);
    const {credits,xp,validFinishes,run}=current.state;
    assert.equal(current.settle(attempt.id,{eliminated:true}),null);
    assert.equal(finish(current,attempt),null);
    assert.deepEqual(current.state.run,run);
    assert.equal(current.state.pending,null);
    assert.equal(current.state.credits,credits);
    assert.equal(current.state.xp,xp);
    assert.equal(current.state.validFinishes,validFinishes);
    assert.equal(current.state.records[LOMBARDIA_ID],undefined);
    const retry=current.begin(id,'woking');
    assert.equal(retry.debit,0);
    assert.equal(retry.trackId,next);
    assert.ok(finish(current,retry).xp>0);
    assert.equal(current.state.run.stage,2);
    assert.equal(current.state.run.results[1].trackId,next);
    let result;
    for(const _ of current.event(id).tracks.slice(2))result=finish(current,current.begin(id,'woking'));
    assert.equal(result.rank,1);
    assert.equal(current.state.run,null);
    const old=setup();
    for(const _ of old.league.event(id).qualifiers||[])finish(old.league,old.league.begin(id,'woking'));
    finish(old.league,old.league.begin(id,'woking'));
    old.league.transaction(s=>{delete s.run.proCalendar;});
    assert.equal(new League(old.storage).begin(id,'woking').trackId,next);
  });
}
