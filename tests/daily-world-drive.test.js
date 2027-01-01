import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {playerCourses} from '../src/course-roster.js';
import {resolvePlayground} from '../src/playground.js';
import {createDrive,LapTracker} from '../src/rally-drive.js';
import {Circuit} from '../src/circuit.js';
import {TimeAttackSplits} from '../src/time-attack-splits.js';
import {ForegroundLaunchGuard} from '../src/session-lifecycle.js';
import {FIXED_STEP} from '../src/timing.js';
import {League} from '../src/league.js';
import {dailyVehicle} from '../src/garage-shop.js';
import {resolveWorkshopKit} from '../src/workshop-vehicle.js';
import {quotePart,installPart} from '../src/workshop-store.js';
import {selectProfile,useWorkshopStorage} from '../src/test-profile.js';
import {garageClass} from '../src/garage-order.js';
import {VEHICLES} from '../src/game-catalog.js';
import {formatTime} from '../src/physics.js';
import {GhostRecorder} from '../src/ghost.js';

// Exercise the production controllers with the real roster, lap clock and
// checkpoint validation. Feed controlled progress samples after a real start.
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
function controller(name){
  const start=source.search(new RegExp('^(async )?function '+name+'\\(','m'));
  assert.ok(start>=0,name);
  return source.slice(start,source.indexOf('\n}',start)+2);
}
function game(){
  const noop=()=>{},replies=[],data=new Map();
  const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  const league=new League(storage);
  const c=vm.createContext({
    queueMicrotask,playerCourses,VEHICLES,formatTime,garageClass,prlBeta:{store:storage},resolvePlayground,TimeAttackSplits,GhostRecorder,
    foregroundLaunch:new ForegroundLaunchGuard(()=>false),preloadVehicles:async()=>{},
    state:'hub',world:{resetDrivingEffects:noop},vehicleLoadRequest:0,settings:{camera:'chase-high'},storage,
    raceLaunching:false,testingWithAI:false,tour:null,dailyRun:null,setupOpen:false,leagueAttempt:null,
    dailyGarage:null,garageLoading:false,dailyVehicle,useWorkshopStorage,
    developerRun:null,timeAttackEventId:null,practiceSection:null,race:null,ghostLap:{},ghostChallenge:null,
    document:{body:{dataset:{}}},window:{},audio:{finishRace:noop},haptics:{finish:noop,reset:noop},
    environmentPanel:null,pausedGrid:null,resultsSettling:false,competitionRun:null,testPilot:null,
    raceDust:{prepareGrid:noop},readBest:noop,simulationClock:{reset:noop},updateHUD:noop,drawMap:noop,
    raceHUD:{hide:noop,reset:noop},splitHUD:{},timeAttackRestart:{},competition:null,
    competitionResultBinding:null,timeAttackAttempt:null,restorePaint:null,leaguePage:'chrono',
    league,playgroundOptions:{vehicleId:'coda'},activeReport:null,celebration:{close:noop},
    closeGarage:noop,closeKit:noop,closeSetup:noop,stopResultCalculation:noop,refreshPlayground:noop,
    $:()=>({}),toast:noop,setState:next=>{c.state=next;},
    makeSession(){
      c.circuit=new Circuit(c.settings.track);
      c.laps=new LapTracker(0,c.settings.track.pointToPoint);
      c.drive=createDrive(c.circuit,c.settings.vehicle);
      c.resetGhost();
      c.state='ready';
    },
    start(){assert.equal(c.state,'ready');c.state='countdown';}
  });
  vm.runInContext(['openDailyGarage','claimDailyPrizes','launchDailyRun','checkDailyProgress','finish','resetGhost','recordGhost','leaveDrive','showHub','reset','pause','resumeDrive'].map(controller).join('\n'),c);
  const launch=(track='world-sahara',car='fairwind')=>c.launchDailyRun(track,car,result=>{
    assert.equal(c.state,'hub');
    replies.push(result&&{...result,laps:[...result.laps]});
  });
  return {c,launch,replies};
}
function cross(c,ticks=3600,invalid=false){
  c.state='running';
  for(let i=1;i<=ticks;i++){
    const progress=i===ticks?0:i/ticks;
    c.drive.respawned=invalid&&i===10;
    if(c.drive.respawned)c.drive.recoveries++;
    const lap=c.laps.step(FIXED_STEP,progress);
    c.checkDailyProgress(progress,lap);
    c.recordGhost(c.laps.elapsed,lap?c.laps.lapStartedAt:null);
    if(lap)c.finish(lap);
  }
}
test('daily accepts the full catalogue without granting ownership, with stock performance for loans',async()=>{
  for(const car of VEHICLES){
    const {c,launch}=game();
    const owned=[...c.league.state.owned];
    await launch('world-sahara',car.id);
    assert.equal(c.settings.vehicle.id,car.id);
    assert.equal(c.dailyRun.loan,!owned.includes(car.id));
    if(c.dailyRun.loan)assert.equal(c.settings.vehicle,car);
    assert.equal(c.settings.mode,'practice');
    assert.equal(c.settings.raceRules.laps,3);
    assert.equal(c.ghostLap,null);
    c.drive.step(FIXED_STEP,0,c.settings.surface,c.settings.weather,c.settings.pace,0,1);
    assert.ok(c.drive.speed>0);
    c.leaveDrive();
    assert.deepEqual(c.league.state.owned,owned);
  }
});
test('daily pays once and reports the fastest valid lap only after all three crossings',async()=>{
  const {c,launch,replies}=game();
  const before=c.league.state.credits;
  await launch('sweden-mill');
  assert.equal(new League(c.storage).state.credits,before-100);
  await assert.rejects(launch());
  cross(c,3600,true);
  cross(c,4800);
  await Promise.resolve();
  assert.deepEqual(replies,[]);
  assert.equal(c.state,'running');
  cross(c,4200);
  await Promise.resolve();
  assert.deepEqual(replies,[{ms:35000,valid:true,laps:[null,40000,35000]}]);
  assert.equal(c.dailyRun,null);
  assert.equal(c.league.state.credits,before-100);
  assert.equal(c.league.state.ledger.at(-1).credits,-100);
  await launch();
  assert.equal(c.league.state.credits,before-200);
});
test('no valid mark after three invalid laps',async()=>{
  const {c,launch,replies}=game();
  await launch();
  for(let i=0;i<3;i++)cross(c,3600,true);
  await Promise.resolve();
  assert.deepEqual(replies,[{ms:0,valid:false,laps:[null,null,null]}]);
});
test('daily rejects invalid and interrupted launches, failed construction and failed saves without spending',async()=>{
  const {c,launch,replies}=game();
  const before=c.league.state.credits;
  await assert.rejects(launch('unknown'));
  await assert.rejects(launch('world-sahara','unknown'));
  for(const track of playerCourses().filter(t=>t.pointToPoint))await assert.rejects(launch(track.id));
  const load=launch();
  c.foregroundLaunch.interrupt();
  await assert.rejects(load);
  const build=c.makeSession;
  c.makeSession=()=>{throw Error('load failed');};
  await assert.rejects(launch(),/load failed/);
  c.makeSession=build;
  c.storage.setItem=()=>{throw Error('quota');};
  await assert.rejects(launch(),/Compra cancelada/);
  assert.equal(c.state,'hub');
  assert.equal(c.raceLaunching,false);
  assert.equal(c.league.state.credits,before);
  assert.equal(new League(c.storage).state.credits,before);
  assert.deepEqual(replies,[]);
});
test('daily cannot be entered on credit, and stale tabs cannot double charge',async()=>{
  const {c,launch}=game();
  const other=new League(c.storage);
  other.transaction(s=>{s.credits=99;});
  await assert.rejects(launch(),/otra pestaña/);
  c.league=other;
  await assert.rejects(launch(),/100 CR/);
  assert.equal(new League(c.storage).state.credits,99);
});
test('daily pause keeps the clock, reset cannot grant extra laps and exit consumes the entry',async()=>{
  const {c,launch,replies}=game();
  const before=c.league.state.credits;
  await launch('norway-eight');
  cross(c);
  c.laps.step(FIXED_STEP,.001);
  c.checkDailyProgress(.001,null);
  c.pause();
  c.reset();
  assert.equal(c.state,'paused');
  c.resumeDrive();
  c.reset();
  assert.equal(c.state,'running');
  assert.equal(c.laps.lap,2);
  assert.equal(c.dailyRun.splits.previousProgress,.001);
  c.pause();
  c.leaveDrive();
  c.showHub();
  await Promise.resolve();
  assert.deepEqual(replies,[null]);
  assert.equal(c.league.state.credits,before-100);
});

test('daily flying laps start at the interpolated sub-tick crossing',async()=>{
  const {c,launch,replies}=game();
  await launch('brasil-lama');
  c.state='running';
  const ticks=3600.375;
  for(let i=1;i<=Math.ceil(3*ticks);i++){
    const progress=(i/ticks)%1;
    const lap=c.laps.step(FIXED_STEP,progress);
    c.checkDailyProgress(progress,lap);
    if(lap)c.finish(lap);
  }
  await Promise.resolve();
  assert.deepEqual(replies,[{ms:30003,valid:true,laps:[30003,30003,30003]}]);
});

const winner={day:'2026-12-24',category:'Sports',ms:23456,car:'fairwind'};
test('daily podium pays at most once per day, with general taking precedence over class',async()=>{
  const {c}=game(),{credits,gems}=c.league.state;
  const general={...winner,category:'all'};
  const rows=[winner,general,winner,{...winner,day:'2026-12-25'}];
  const paid=await c.claimDailyPrizes(rows);
  assert.equal(paid.length,2);
  assert.equal(paid[0].category,'all');
  assert.equal(paid[0].credits,25000);
  assert.equal(paid[0].gems,100);
  assert.equal(paid[1].credits,10000);
  assert.equal(paid[1].gems,40);
  assert.equal(c.league.state.credits,credits+35000);
  assert.equal(c.league.state.gems,gems+140);
  c.league.transaction(s=>{s.ledger=[];});
  c.league=new League(c.storage);
  const revision=c.league.state.revision;
  assert.equal((await c.claimDailyPrizes(rows)).length,0);
  assert.equal(c.league.state.revision,revision);
  assert.equal(c.league.state.credits,credits+35000);
  assert.equal(c.league.state.gems,gems+140);
});
test('daily podium ignores guests, other profiles, demo, test and malformed receipts',async()=>{
  const {c}=game(),before=c.league.state.revision;
  for(const store of [undefined,{}]){
    c.prlBeta.store=store;
    assert.equal((await c.claimDailyPrizes([winner])).length,0);
  }
  c.prlBeta.store=c.storage;
  for(const key of ['testingWithAI','tour']){
    c[key]=true;
    assert.equal((await c.claimDailyPrizes([winner])).length,0);
    c[key]=false;
  }
  c.storage.testMode=true;
  assert.equal((await c.claimDailyPrizes([winner])).length,0);
  c.storage.testMode=false;
  const bad=[{day:'2026-02-31'},{day:'2026-13-03'},{category:'invalid'},{category:'Standard'},{ms:0},{car:'unknown'}];
  assert.equal((await c.claimDailyPrizes([null,...bad.map(r=>({...winner,...r}))])).length,0);
  assert.equal(c.league.state.revision,before);
});
test('daily prize storage failure rolls back the claim and concurrent retries settle only once',async()=>{
  const {c}=game(),{credits,gems}=c.league.state;
  const write=c.storage.setItem;
  c.storage.setItem=()=>{throw Error('quota');};
  await assert.rejects(c.claimDailyPrizes([winner]),/Compra cancelada/);
  assert.equal(c.league.state.credits,credits);
  assert.equal(c.league.state.gems,gems);
  c.storage.setItem=write;
  const batches=await Promise.all([c.claimDailyPrizes([winner]),c.claimDailyPrizes([winner])]);
  assert.equal(batches.flat().length,1);
  assert.equal(c.league.state.credits,credits+10000);
  assert.equal(c.league.state.gems,gems+40);
});

test('daily workshop keeps improvements and paint on owned cars, never lends upgrades or overwrites the next profile',async t=>{
  const {c,launch}=game(),{league,storage}=c;
  selectProfile(storage);
  t.after(()=>{useWorkshopStorage(null);selectProfile(null);});
  league.transaction(s=>{s.credits=50000;s.cards.coda=200;});
  league.fitComponent('coda',0,1);
  for(const [key,value] of [['skin','raptor-mesa'],['turbo',2]]){
    const order=quotePart(league,'coda',resolveWorkshopKit('coda'),{},key,value);
    await installPart(league,order);
  }
  c.league=new League(storage);
  const original=VEHICLES.find(v=>v.id==='coda');
  const prepared=dailyVehicle(c.league,original);
  assert.ok(prepared.acceleration>original.acceleration);
  await launch('world-sahara','coda');
  assert.equal(c.dailyRun.loan,false);
  assert.equal(c.settings.vehicle.acceleration,prepared.acceleration);
  assert.equal(c.settings.vehicle.economyLevel,2);
  assert.equal(resolveWorkshopKit('coda').skin,'raptor-mesa');
  assert.equal(resolveWorkshopKit('coda').turbo,2);
  c.leaveDrive();
  await launch('world-sahara','fairwind');
  assert.equal(c.settings.vehicle,VEHICLES.find(v=>v.id==='fairwind'));
  c.leaveDrive();
  const next=game();
  selectProfile(next.c.storage);
  await next.launch('world-sahara','coda');
  assert.equal(next.c.settings.vehicle.economyLevel,1);
  assert.equal(resolveWorkshopKit('coda').turbo,0);
  assert.notEqual(resolveWorkshopKit('coda').skin,'raptor-mesa');
});

test('daily workshop returns the selected id or null without changing the prior menu or usual car',async()=>{
  const {c,launch}=game();
  let open=false,actions;
  const noop=()=>{},host={dataset:{},classList:{add:noop,remove:noop},firstElementChild:{},
    insertAdjacentHTML:noop,replaceChildren:noop,toggleAttribute:noop};
  Object.assign(c,{
    garageContext:'hub',garageSurface:null,lastGarageVehicle:'bambino',shop:null,
    document:{querySelectorAll:()=>[]},globalThis:c,fullGarage:()=>open,
    getGarage:async()=>{},garage:{mount:async(_,id)=>{c.garage.selectedId=id;},hide:noop},
    $:id=>id==='garage-content'?host:id==='garage-stage'?{isConnected:true}:{
      classList:{add:()=>{open=false;},remove:()=>{open=true;}}},
    closeStyledSelect:noop,shopShell:()=>'',driverHeader:()=>'',applyGraphics:noop,
    updateInputPrompts:noop,syncNavigation:noop,favorites:{saved:new Set()},
    createShop:(_host,_garage,owner,options)=>{
      assert.equal(owner,c.league);
      actions=options;
      return {dispose:noop};
    }
  });
  vm.runInContext(['openGarage','closeGarage'].map(controller).join('\n'),c);
  for(const pick of ['coda','fairwind',null]){
    const pending=c.openDailyGarage('fairwind');
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(open,true);
    assert.equal(c.garage.selectedId,'fairwind');
    assert.equal(await c.openDailyGarage('coda'),null);
    await assert.rejects(launch());
    if(pick)actions.dailyPick(pick);else actions.done();
    assert.equal(await pending,pick);
    assert.equal(c.dailyGarage,null);
    assert.equal(open,false);
    assert.equal(c.lastGarageVehicle,'bambino');
    assert.equal(c.leaguePage,'chrono');
    assert.equal(c.state,'hub');
  }
  assert.equal(await c.openDailyGarage('missing'),null);
  c.tour={};
  assert.equal(await c.openDailyGarage('coda'),null);
});

test('daily records only the fastest valid lap and removes replay meshes on return',async()=>{
  const {c}=game();
  let disposed=0,result;
  c.createDailyGhosts=(_world,rows)=>{
    assert.equal(rows.length,4);
    return {dispose(){disposed++;}};
  };
  await c.launchDailyRun('world-sahara','fairwind',value=>{result=value;},
    {share:true,rivals:[-2,-1,1,2].map(delta=>({delta}))});
  cross(c,3600,true);
  cross(c,4200);
  cross(c,4800);
  await Promise.resolve();
  assert.equal(result.ms,35000);
  assert.equal(Math.round(result.record.duration*1000),35000);
  assert.equal(result.record.frames[0][0],0);
  assert.equal(disposed,1);
});
