import test from 'node:test';
import assert from 'node:assert/strict';
import {TimeAttackSplits,TIME_ATTACK_GATES,validSplitReference} from '../src/time-attack-splits.js';
import {LapTracker} from '../src/physics.js';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const contextKey='standing-start:track-A:stock-coda:physics-v1';
const tracker=reference=>new TimeAttackSplits({contextKey,reference});
function complete(run,{duration=40,steps=100,offset=0}={}){
  const events=[];
  for(let tick=1;tick<=steps;tick++){
    const event=run.step(offset+duration*tick/steps,tick===steps?0:tick/steps,{completedTime:tick===steps?duration:null});
    if(event)events.push(event);
  }
  return events;
}
function reference(duration=40){const run=tracker();complete(run,{duration});return run.snapshot();}

test('all eight splits interpolate the exact crossing time, independent of tick grouping',()=>{
  for(const steps of [100,120,400]){
    const run=tracker(),events=complete(run,{duration:40,steps});
    assert.equal(events.length,8);
    for(let index=0;index<8;index++){
      near(events[index].time,5*(index+1));near(events[index].sectorTime,5);
      assert.equal(events[index].index,index+1);assert.equal(events[index].delta,null);
    }
    assert.equal(events.at(-1).finished,true);assert.equal(validSplitReference(run.snapshot(),contextKey),true);
  }
});

test('personal deltas compare cumulative and individual sector times from the same complete attempt',()=>{
  const run=tracker(reference(40)),events=complete(run,{duration:36});
  near(events[0].delta,-.5);near(events[3].delta,-2);near(events[7].delta,-4);
  for(const event of events)near(event.sectorDelta,-.5);
  const slower=complete(tracker(reference(40)),{duration:44});near(slower.at(-1).delta,4);
});

test('missing, corrupt, partial or incompatible references never produce a misleading delta',()=>{
  const good=reference(),badReferences=[null,{}, {...good,contextKey:'other-car'}, {...good,version:2},
    {...good,times:good.times.slice(0,7)}, {...good,times:[5,10,10,20,25,30,35,40]},
    {...good,times:[5,10,15,20,25,30,35,NaN]}, {...good,duration:39},
    {...good,gates:[.125,.25,.375,.5,.625,.75,.9,1]}];
  for(const bad of badReferences){
    assert.equal(validSplitReference(bad,contextKey),false);
    assert.ok(complete(tracker(bad)).every(event=>event.delta===null&&event.sectorDelta===null));
  }
});

test('crossing a gate a second time while backtracking neither duplicates nor replaces a split',()=>{
  const run=tracker();run.step(1,.05);run.step(2,.1);
  const first=run.step(3,.15);near(first.time,2.5);
  run.step(4,.1);assert.equal(run.step(5,.15),null);assert.equal(run.times.length,1);
  run.step(6,.2);const second=run.step(7,.25);near(second.time,7);near(second.sectorTime,4.5);
});

test('a pause uses no wall-clock time and duplicate stationary samples are harmless',()=>{
  const run=tracker();run.step(1,.05);run.step(2,.1);
  for(let ignored=0;ignored<20;ignored++)assert.equal(run.step(2,.1),null);
  const split=run.step(3,.15);near(split.time,2.5);assert.equal(run.valid,true);
});

test('teleports, clock rollback and movement without simulated time invalidate the whole attempt',()=>{
  for(const sample of [[2,.4],[.5,.07],[1,.07],[2,NaN],[Infinity,.06]]){
    const run=tracker();run.step(1,.05);assert.equal(run.step(...sample),null);
    assert.equal(run.valid,false);assert.equal(run.snapshot(),null);assert.equal(run.lastSplit,null);
  }
});

test('recovery clears visible deltas and cannot save a partial or subsequently completed reference',()=>{
  for(const recover of [run=>run.rewind(),run=>run.step(4,.14,{respawned:true})]){
    const run=tracker(reference());run.step(1,.05);run.step(2,.1);run.step(3,.15);
    assert.notEqual(run.lastSplit,null);recover(run);
    assert.equal(run.invalidReason,'recovery');assert.equal(run.lastSplit,null);
    complete(run);assert.equal(run.snapshot(),null);
  }
});

test('reset starts a new eligible attempt with no stale progress, times or visible result',()=>{
  const run=tracker(reference());complete(run,{duration:45});assert.equal(run.finished,true);
  run.reset();assert.equal(run.finished,false);assert.equal(run.lastSplit,null);assert.deepEqual(run.times,[]);
  assert.equal(run.snapshot(),null);near(complete(run,{duration:35})[7].delta,-5);
  run.reset({reference:null});assert.equal(run.reference,null);assert.ok(complete(run).every(event=>event.delta===null));
});

test('an incomplete attempt and repeated start-line crossings never create a reference',()=>{
  const run=tracker();
  for(let index=1;index<10;index++)assert.equal(run.step(index,index%2?.99:.01),null);
  assert.equal(run.snapshot(),null);assert.deepEqual(run.times,[]);
});

test('the final checkpoint needs the exact validated LapTracker finish time',()=>{
  const run=tracker();
  for(let tick=1;tick<100;tick++)run.step(tick*.4,tick/100);
  assert.equal(run.step(40,0),null);assert.equal(run.invalidReason,'unconfirmed-finish');
  assert.equal(run.snapshot(),null);
  const wrong=tracker();for(let tick=1;tick<100;tick++)wrong.step(tick*.4,tick/100);
  wrong.step(40,0,{completedTime:39});assert.equal(wrong.valid,false);
});

test('a claimed completion without all ordered checkpoints is rejected',()=>{
  const run=tracker();run.step(1,.99);run.step(2,.01,{completedTime:1.5});
  assert.equal(run.invalidReason,'unexpected-finish');assert.equal(run.snapshot(),null);
});

test('a sub-tick finish matches LapTracker interpolation and does not include the remainder',()=>{
  const run=tracker();
  for(let tick=1;tick<=99;tick++)run.step(tick/10,tick/100);
  const event=run.step(10.1,.01,{completedTime:10});
  assert.equal(run.finished,true);near(event.time,10);near(run.snapshot().duration,10);
});

test('integration with the existing LapTracker uses its validated crossing and identical duration',()=>{
  const lapTracker=new LapTracker(),run=tracker(),events=[];
  for(let tick=1;tick<=100;tick++){
    const progress=tick===100?.01:tick/100,dt=tick===100?.2:.1;
    const lap=lapTracker.step(dt,progress);
    const event=run.step(lapTracker.elapsed,progress,{completedTime:lap});
    if(event)events.push(event);
  }
  assert.equal(events.length,8);assert.equal(run.finished,true);
  near(run.snapshot().duration,lapTracker.last);near(run.snapshot().duration,10);
  assert.ok(lapTracker.time>0,'the finishing tick retains time after crossing, excluded from the result');
});

test('a nonzero elapsed origin is subtracted from every split',()=>{
  const run=tracker();run.reset({elapsed:150});
  const events=complete(run,{offset:150});near(events[0].time,5);near(events[7].time,40);
});

test('external mutations of reference and returned snapshots cannot change a live run',()=>{
  const stored=reference(),run=tracker(stored);stored.times[0]=99;stored.gates[0]=.1;
  const events=complete(run);near(events[0].delta,0);
  const saved=run.snapshot();saved.times[0]=88;assert.notEqual(run.snapshot().times[0],88);
  const last={...run.lastSplit};assert.equal(run.step(100,.05),null);assert.deepEqual(run.lastSplit,last);
});

test('a reset in the middle of the track cannot shorten an official standing-start attempt',()=>{
  for(const progress of [.05,.5,.99,-.1,1,NaN]){
    const run=tracker();run.reset({progress});assert.equal(run.invalidReason,'invalid-start');assert.equal(run.snapshot(),null);
  }
  assert.throws(()=>new TimeAttackSplits(),TypeError);
  assert.deepEqual(TIME_ATTACK_GATES,[.125,.25,.375,.5,.625,.75,.875,1]);
});
