import test from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { DriveModel, LapTracker } from '../src/physics.js';
import { RaceGuide, RivalDriver } from '../src/race-driver.js';
import { FIXED_STEP } from '../src/timing.js';
import { ORIGINAL_VEHICLES, TRACKS } from '../src/config.js';
import { TimeAttackSplits } from '../src/time-attack-splits.js';
import { TIME_ATTACK_TRAINING_TRACKS as tracks, TIME_ATTACK_TRAINING_EVENTS as events } from '../src/time-attack-training-tracks.js';

const vehicle = ORIGINAL_VEHICLES.find(item => item.id === 'coda');
const circuits = new Map(tracks.map(track => [track.id, new Circuit(track)]));
const distance = (a,b) => Math.hypot(b.x-a.x,b.z-a.z);
const turn = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));
const cross = (a,b,c) => (b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const intersects = (a,b,c,d) => cross(a,b,c)*cross(a,b,d)<-1e-9 && cross(c,d,a)*cross(c,d,b)<-1e-9;

test('training events add three independent, immutable routes without replacing existing tracks', () => {
  assert.equal(tracks.length,3); assert.equal(events.length,3);
  assert.equal(new Set([...TRACKS,...tracks].map(track => track.id)).size,TRACKS.length+tracks.length);
  assert.equal(new Set(events.map(event => event.id)).size,events.length);
  for (const event of events) {
    assert.ok(tracks.some(track => track.id===event.trackId));
    assert.equal(event.vehicleId,'coda'); assert.equal(event.revision,1); assert.equal(event.medalsStatus,'provisional');
    assert.ok(event.medals.gold>0 && event.medals.silver>event.medals.gold && event.medals.bronze>event.medals.silver);
    assert.equal(Object.isFrozen(event.medals),true);
    assert.equal(Object.isFrozen(tracks.find(track => track.id===event.trackId).points[0]),true);
  }
});

for (const track of tracks) {
  test(`${track.name}: a flat, closed and separated road ribbon with safe inner radii`, () => {
    const circuit=circuits.get(track.id), count=720;
    const samples=Array.from({length:count},(_,i)=>circuit.at(i/count));
    assert.equal(circuit.closed,true); assert.ok(circuit.length>=300&&circuit.length<=600);
    assert.ok(track.width>=12&&track.width<=14); assert.deepEqual(track.zones,[]);
    assert.equal(track.surface,'asphalt'); assert.equal(track.weather,'clear');
    assert.ok(distance(circuit.at(0),circuit.at(1))<1e-8);
    let maximumCurvature=0,nonAdjacentClearance=Infinity;
    for(let i=0;i<count;i++) {
      const a=samples[i],b=samples[(i+1)%count];
      assert.ok([a.x,a.y,a.z,a.heading].every(Number.isFinite)); assert.equal(a.y,0);
      maximumCurvature=Math.max(maximumCurvature,Math.abs(turn(a.heading,b.heading))/distance(a,b));
      for(let j=i+2;j<count;j++) {
        if(i===0&&j===count-1)continue;
        const c=samples[j],d=samples[(j+1)%count];
        assert.equal(intersects(a,b,c,d),false,`centreline crossing at ${i}/${j}`);
        const arcDistance=Math.min(j-i,count-(j-i))/count*circuit.length;
        if(arcDistance>=track.width*3)nonAdjacentClearance=Math.min(nonAdjacentClearance,distance(a,c));
      }
    }
    // Half road width plus 2 m prevents a folding inner curb at the tightest point.
    assert.ok(1/maximumCurvature>track.width/2+2,`inner-radius margin: ${1/maximumCurvature}`);
    assert.ok(nonAdjacentClearance>track.width+4,`distant-road separation: ${nonAdjacentClearance}`);
  });

  for(const level of ['novice','club','expert']) {
    test(`${track.name}: ${level} pilot completes all eight controls from rest without wall contact or recovery`, () => {
      const circuit=circuits.get(track.id), racer={id:'training-fixture',drive:new DriveModel(circuit,vehicle)};
      const driver=new RivalDriver(()=>.5,0,level,new RaceGuide(circuit)), tracker=new LapTracker();
      const splits=new TimeAttackSplits({contextKey:`training-fixture:${track.id}`});
      assert.equal(racer.drive.speed,0);
      let time=null,brakeTicks=0;
      for(let tick=0;tick<120*60;tick++) {
        const input=driver.decide(FIXED_STEP,racer,[racer],circuit,'ghost','track','clear','normal');
        racer.drive.step(FIXED_STEP,input.steer,'track','clear','normal',input.brake,input.throttle??1);
        time=tracker.step(FIXED_STEP,racer.drive.road.progress);
        splits.step(tracker.elapsed,racer.drive.road.progress,{completedTime:time,respawned:racer.drive.respawned});
        if(input.brake>0)brakeTicks++;
        assert.equal(racer.drive.recoveries,0); assert.equal(racer.drive.edgeHitId,0);
        assert.equal(splits.valid,true);
        if(time!==null)break;
      }
      assert.ok(time!==null&&time>=15&&time<=40,`technical lap duration: ${time}`);
      assert.equal(tracker.lapTimes.length,1); assert.equal(splits.finished,true);
      assert.equal(splits.snapshot().times.length,8); assert.equal(splits.snapshot().duration,time);
      const targets=events.find(event=>event.trackId===track.id).medals;
      assert.ok(time<targets.bronze,'the provisional bronze must allow a complete reference lap');
      if(level==='expert')assert.ok(time<targets.gold,'the provisional gold must be technically attainable');
      if(track.id==='ta-hairpin')assert.ok(brakeTicks>0,'the hairpin must provoke actual braking at every reference skill level');
      if(track.id==='ta-oval'&&level==='club')assert.equal(brakeTicks,0,'the first route isolates steering before braking');
    });
  }
}
