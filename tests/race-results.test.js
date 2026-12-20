import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceRecords,continueRivalClocks} from '../src/race-results.js';
import {ResultRecords,resultContext} from '../src/results.js';
import {rallySummary,renderSessionResult} from '../src/results-ui.js';
import {Circuit} from '../src/circuit.js';
import {League} from '../src/league.js';
import {prepareWelcome} from '../src/rally-welcome.js';
import {RaceSession} from '../src/race.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP} from '../src/timing.js';

function memory(){
  const db=new Map();
  return {getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
}
function setup(){
  const league=new League(memory(),{welcome:true});
  const {settings}=prepareWelcome(league.beginWelcome('play'),'chase-high');
  const circuit=new Circuit(settings.track);
  return {settings,circuit,context:resultContext(settings,circuit)};
}

test('local track and car laps survive reload and respect conditions, revisions and the original exact key',()=>{
  const {settings,circuit,context}=setup(),db=memory();
  const other=resultContext({...settings,vehicle:settings.raceRules.vehiclePool[0]},circuit);
  new ResultRecords(db).recordLap(context,25);
  const records=new RaceRecords(db);
  assert.deepEqual(records.lapBests(context),{track:25,car:25});
  records.recordLap(context,27);
  records.recordLap(other,23);
  assert.deepEqual(new RaceRecords(db).lapBests(context),{track:23,car:25});
  assert.equal(records.get(context).bestLap,25);
  const upgraded=resultContext({...settings,vehicle:{...settings.vehicle,economyLevel:2}},circuit);
  assert.deepEqual(records.lapBests(upgraded),{track:23,car:25});
  for(const patch of [{weather:'rain'},{pace:'calm'},{surface:'ice'},{mode:'practice'},
    {track:{...settings.track,width:settings.track.width+1}}]){
    assert.deepEqual(records.lapBests(resultContext({...settings,...patch},circuit)),{track:null,car:null});
  }
  assert.deepEqual(records.lapBests({...context,key:'revised',category:{...context.category,stageRevision:3}}),{track:null,car:null});
});

test('the replay compares all laps to the pre-race records, even if the live timer saved the fast lap',()=>{
  const {context}=setup(),records=new RaceRecords(memory());
  context.laps=3;
  records.recordLap(context,24);
  const previousLaps=records.lapBests(context);
  records.recordLap(context,23);
  const racers=[{id:'a',name:'<Nova>',finishTime:71.1},{id:'player',name:'Tú',isPlayer:true,finishTime:72}];
  const r=records.report({context,previousLaps,lapTimes:[25,23,24],totalTime:72,position:2,racers});
  const html=rallySummary(r,'',true,false);
  for(const item of ['0:25.00','0:23.00','0:24.00','1:12.00','1:11.10','V2 · Mejor','Tu récord de pista','Con este coche',
    'Nuevo · −1.00 s','A 0.90 s del líder','P1 · &lt;Nova&gt;'])assert.ok(html.includes(item),item);
  assert.doesNotMatch(html,/<Nova>/);
  assert.match(renderSessionResult(r),/Tu récord de pista/);
  assert.doesNotMatch(rallySummary({...r,developerCourse:'Prueba'}),/récord de pista/);
  const next=records.report({context,lapTimes:[25,23.009,24],totalTime:72.009,position:2,racers});
  assert.match(rallySummary(next),/Igualado/);
  assert.doesNotMatch(rallySummary(next),/Nuevo · −/);
});

test('a rally win keeps the finish immediate, then clocks the actual AI crossing in the same duel',async()=>{
  const {settings,circuit,context}=setup();
  const pilot=new TestPilot(circuit),race=new RaceSession(circuit,settings.vehicle,settings.raceRules);
  pilot.reset();
  while(!race.finished&&race.elapsed<100)race.step(FIXED_STEP,pilot.input(FIXED_STEP,race.player.drive,{race}));
  assert.equal(race.position,1);
  assert.equal(race.rivals[0].finishTime,null);
  const totalTime=race.player.finishTime,elapsed=race.elapsed;
  const racers=race.standings().map(({name,id,isPlayer,finishTime})=>({name,id,isPlayer,finishTime}));
  const report=new RaceRecords(memory()).report({context,racers,totalTime,lapTimes:[totalTime],position:1});
  assert.match(rallySummary(report),/En pista/);
  await new Promise(resolve=>continueRivalClocks(race,report,settings,()=>true,()=>{if(report.clocksClosed)resolve();}));
  assert.equal(race.player.finishTime,totalTime);
  assert.equal(race.elapsed,elapsed);
  assert.ok(racers[1].finishTime>totalTime);
  assert.equal(racers[1].finishTime,race.rivals[0].tracker.lapTimes[0]);
  assert.match(rallySummary(report),/Ventaja de/);
  report.tab='field';
  assert.doesNotMatch(renderSessionResult(report),/En pista/);
  race.reset();
  assert.equal(race.rivals[0].livePose,undefined);
  assert.equal(race.rivals[0].finishTime,null);
});

test('leaving the report cancels background timing and an unfinished rival never receives an invented time',async()=>{
  const {context}=setup();
  const racers=[{name:'Tú',isPlayer:true,finishTime:25},{name:'Rival',finishTime:null}];
  const report=new RaceRecords(memory()).report({context,racers,totalTime:25,lapTimes:[25],position:1});
  const race={finished:true,*finishRivals(){throw Error('A cancelled clock must not run');}};
  continueRivalClocks(race,report,{},()=>false,()=>assert.fail('A previous result was repainted'));
  await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(racers[1].finishTime,null);
  assert.match(rallySummary({...report,clocksClosed:true}),/Sin tiempo/);
});
