import test from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {developerRace} from '../src/developer.js';
import {RaceSession,resolveCarContacts} from '../src/race.js';
import {RallyTape} from '../src/rally-tape.js';
import {finishCelebration} from '../src/rally-film.js';
import {FIXED_STEP as dt} from '../src/timing.js';

for(const id of ['world-sahara','sahara-cumbre']){
  test(id+' · rivales clasificados despejan la llegada y no alteran el crono ni el contacto',()=>{
    const {settings}=developerRace(id,'coda',3,false),c=new Circuit(settings.track);
    const race=new RaceSession(c,settings.vehicle,settings.raceRules),tape=new RallyTape();
    assert.equal(c.closed,id==='world-sahara');
    const r=race.rivals[0],car=r.drive;
    car.reset(c,1-.04/c.length,0);
    const p=c.at(1);
    car.vx=28*Math.sin(p.heading);car.vz=28*Math.cos(p.heading);car.speed=28;
    r.tracker.previous=r.tracker.absolute=1-.04/c.length;r.tracker.nextGate=8;
    race.lapCount=1;
    const tick=()=>{race.step(dt,{steer:0,brake:true});tape.record(race.elapsed,race.player.drive,race.rivals);};
    for(let i=0;i<8&&!r.finishTime;i++)tick();
    const end=r.finishTime;
    assert.ok(Number.isFinite(end));
    assert.equal(r.place,1);
    assert.equal(resolveCarContacts([r,{drive:car}],c),0);
    for(let i=0;i<120;i++)tick();
    assert.ok(Math.hypot(r.livePose.x-p.x,r.livePose.z-p.z)>15);
    for(let i=0;i<530;i++)tick();
    assert.equal(r.livePose.offStage,true);
    assert.equal(r.finishTime,end);
    assert.equal(r.tracker.lapTimes.length,1);
    tape.sample(.38,race.rivals);assert.ok(!r.replayPose.offStage);
    tape.sample(tape.duration,race.rivals);assert.ok(r.replayPose.offStage);
    race.reset();assert.ok(!r.livePose&&!r.runout&&!r.replayPose);
  });
}
test('el primer clasificado activa la fiesta una sola vez',()=>{
  assert.equal(finishCelebration(92,90,-1),-1);
  assert.equal(finishCelebration(92,92,0),0);
  assert.equal(finishCelebration(92,93,0),1);
  for(let i=0;i<40;i++){
    const t=finishCelebration(92,95+i,0);
    assert.ok(t>=.76&&t<2.5);
  }
  assert.equal(finishCelebration(null,12,.6),.6);
});
