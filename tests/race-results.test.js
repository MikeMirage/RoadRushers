import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceRecords,continueRivalClocks} from '../src/race-results.js';
import {ResultRecords,resultContext} from '../src/results.js';
import {rallySummary,renderSessionResult} from '../src/results-ui.js';
import {pilotLeague} from '../src/driver-journey.js';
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

test('the results grid keeps the pilot’s league even when the AI is set to Club',()=>{
  const {context}=setup(),state={opened:['club']};
  const racers=[{name:'Mika',level:'club',finishTime:24},{name:'TÚ',isPlayer:true,finishTime:25}];
  for(const p of racers)p.leagueName=pilotLeague(state,p).name;
  const report=new RaceRecords(memory()).report({context,racers,totalTime:25,lapTimes:[25],position:2});
  state.opened.push('forest');
  const html=renderSessionResult({...report,tab:'field'});
  assert.match(html,/>Mika<\/strong><small>IA · Liga Bosque<\/small>/);
  assert.match(html,/>TÚ<\/strong><small>Liga Club<\/small>/);
  assert.equal(pilotLeague(state,{name:'Anonymous'}),null);
});

test('the first results screen identifies the actual opponent and avoids claiming a win after a tie or withdrawal',()=>{
  const {context}=setup();
  const player={name:'Tú',isPlayer:true,finishTime:25};
  const rival={name:'<Nova>',finishTime:null};
  const report=new RaceRecords(memory()).report({context,racers:[player,rival],totalTime:25,lapTimes:[25],position:1});
  assert.match(renderSessionResult(report),/Ganas a &lt;Nova&gt;/);
  assert.match(renderSessionResult({...report,complete:false}),/Carrera interrumpida/);
  assert.match(renderSessionResult({...report,racers:[player,{...rival,finishTime:25}]}),/Empate con &lt;Nova&gt;/);
  assert.match(renderSessionResult({...report,position:2,racers:[{...rival,finishTime:24},player]}),/Gana &lt;Nova&gt;/);
  assert.match(renderSessionResult({...report,position:3,racers:[{name:'Mika',finishTime:22},rival,player]}),/Gana Mika/);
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

test('midfield result shows the two actual neighbors, separate cup scores and nearby AI benchmarks',()=>{
  const {context}=setup();
  context.laps=3;context.count=4;
  const racers=['Winner','Ahead','Tú','Behind'].map((name,i)=>({
    id:'car'+i,name,isPlayer:i===2,finishTime:[60,71.5,72,null][i]
  }));
  const r=new RaceRecords(memory()).report({context,lapTimes:[25,24,23],totalTime:72,position:3,racers});
  r.scores={car0:21,car1:14,car2:19,car3:17};
  const html=rallySummary(r);
  assert.match(html,/P2 · Ahead.*−0.50 s/);
  assert.match(html,/P4 · Behind.*En pista/);
  assert.match(html,/General.*21 pts.*19 pts.*17 pts/);
  assert.doesNotMatch(html,/P1 · Winner/);
  r.tab='ranking';
  r.leaderboard={status:'ready',entries:[{name:'Ada',bestLap:22.88},{name:'Tim',bestLap:24}]};
  assert.match(renderSessionResult(r),/near-ai.*Ada.*−0.12 s.*Tu marca.*Tim.*\+1.00 s/);
});

test('the red goal advances to the next attainable threshold and resets on the next lap',async()=>{
  const {lapTarget}=await import('../src/race-results.js');
  const cuts=[{time:29,label:'P1'},{time:33,label:'P2'}];
  assert.equal(lapTarget(29,cuts,null,[]).label,'P1');
  assert.equal(lapTarget(29.01,cuts,null,[]).label,'P2');
  assert.equal(lapTarget(33.1,cuts,null,[]),null);
  const medals=[{time:19,label:'Oro',medal:true},{time:21,label:'Plata',medal:true}];
  assert.equal(lapTarget(19.009,medals,null,[]).label,'Oro');
  assert.equal(lapTarget(19.01,medals,null,[]).label,'Plata');
  const track={track:18,car:20};
  assert.equal(lapTarget(18,[],track,[22]).time,20);
  assert.equal(lapTarget(20,[],track,[22]).time,22);
  assert.equal(lapTarget(0,[],track,[22]).time,18);
  assert.equal(lapTarget(0,[],{},[]),null);
});

test('race clocks use the next attainable medal, then the total without a duplicate first lap',async()=>{
  const {lapReadout}=await import('../src/race-results.js');
  const medals=[{label:'Oro',time:25,medal:true},{label:'Plata',time:28,medal:true}];
  const clock=t=>lapReadout(t,{lapTimes:[],lapStartedAt:0},medals);
  assert.equal(clock(24).goal,'Oro 0:25.00');
  assert.equal(clock(24).current,'V1 · 0:24.00');
  assert.equal(clock(26).goal,'Plata 0:28.00');
  assert.deepEqual(clock(29),{total:'0:29.00',current:'',goal:'',last:'',older:''});
});

test('lap history follows crossings, preserves two previous times and stops at the finish',async()=>{
  const {lapReadout}=await import('../src/race-results.js');
  const tracker={lapTimes:[54,51,53],lapStartedAt:158};
  const clock=lapReadout(168,tracker,[],{track:48});
  assert.deepEqual(clock,{total:'2:48.00',goal:'Récord 0:48.00',current:'V4 · 0:10.00',last:'V3 · 0:53.00',older:'V2 · 0:51.00'});
  const final=lapReadout(158,{...tracker,finishTime:158},[],{track:48});
  assert.equal(final.current,'');assert.equal(final.goal,'');assert.equal(final.last,clock.last);
});
