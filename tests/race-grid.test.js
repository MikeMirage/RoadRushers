import {legacyWelcome} from '../docs/economy/legacy-welcome.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League,duelTrack,raceSeed} from '../src/league.js';
import {gridPilots,gridScore,rivalLevel} from '../src/race-grid.js';
import {RaceSession} from '../src/race.js';
import {rivalPilots} from '../src/rival-identity.js';
import {leagueById} from '../src/economy-config.js';
import {normalizeTeam} from '../src/team-liveries.js';
import {VEHICLES} from '../src/game-catalog.js';
import {resolvePlayground} from '../src/playground.js';
import {welcomeAction,welcomeField,welcomeView,prepareWelcome} from '../src/rally-welcome.js';

function store(){
  const saved=new Map();
  return {getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
}

test('a paid duel keeps its actual rival, slot, colour and car from the free preview through a reload',()=>{
  const db=store(),league=new League(db),e=league.event('duel-club'),s=league.state;
  const prepared=resolvePlayground({mode:'race',count:2,laps:1,carCategory:e.category,
    vehicleId:'coda',trackId:duelTrack(s,e)},undefined,s);
  const before=structuredClone(s);
  const options={duel:true,seed:raceSeed(s,e),cap:e.cap};
  const roster=gridPilots(prepared,s,options),rival=roster.find(p=>!p.isPlayer);
  assert.deepEqual(league.state,before);
  assert.notEqual(rival.name,'NOVA.7');
  assert.equal(roster.find(p=>p.isPlayer).league,leagueById('club'));
  assert.equal(rival.league,leagueById(rivalPilots.find(p=>p.name===rival.name).leagueId));
  const attempt=league.begin(e.id,'coda');
  assert.equal(attempt.seed,options.seed);
  const {vehicle,raceRules}=prepared.settings;
  const session=new RaceSession(prepared.circuit,vehicle,{...raceRules,seed:attempt.seed,leagueDuel:true});
  const live=session.rivals[0];
  assert.deepEqual([rival.name,rival.id,rival.slot,rival.paint],[live.name,live.drive.vehicle.id,live.slot+1,live.color]);
  const reloaded=new League(db);
  const resume=raceSeed(reloaded.state,e,reloaded.state.run);
  assert.deepEqual(gridPilots(prepared,reloaded.state,{...options,seed:resume}),roster);
  assert.equal(reloaded.begin(e.id,'coda').debit,0);
  assert.equal(reloaded.state.credits,before.credits-e.fee);
});

test('both loan choices and both qualifying results show the same field before and after accepting',()=>{
  for(const [car,place] of [['fairwind',1],['borough',2]]){
    const l=legacyWelcome(store(),{welcome:true});
    welcomeAction(l,car);
    const before=structuredClone(l.state);
    const round=welcomeField(l,'duel');
    const preview=gridPilots(prepareWelcome(round),l.state,round);
    assert.equal(preview[0].id,car);
    assert.equal(preview[0].borrowed,true);
    assert.equal(preview[1].name,'NOVA.7');
    assert.equal(preview[1].score,welcomeView(l,true).rivalScore);
    assert.notEqual(preview[1].id,car);
    assert.deepEqual(l.state,before);
    const a=l.beginWelcome('play');
    assert.deepEqual(gridPilots(prepareWelcome(a),l.state,a),preview);
    const racers=[{id:'rival-0',isPlayer:false,finishTime:30}];
    racers.splice(place-1,0,{id:'player',isPlayer:true,finishTime:place===1?29:31});
    l.settle(a.id,{complete:true,position:place,lapTimes:[racers[place-1].finishTime],racers});
    const warm=welcomeField(l,'grid');
    const field=gridPilots(prepareWelcome(warm),l.state,warm);
    assert.equal(field.length,8);
    assert.equal(field[place===1?2:5].isPlayer,true);
    assert.equal(new Set(field.filter(p=>!p.isPlayer).map(p=>p.paint)).size,7);
    const next=l.beginWelcome('play');
    assert.deepEqual(gridPilots(prepareWelcome(next),l.state,next),field);
  }
});

test('the regulation, loan, fitted parts and stock rematch determine points on the starting grid',()=>{
  const v=VEHICLES.find(v=>v.id==='fairwind'),parts=[3,3,3,3],kit={turbo:3};
  assert.equal(gridScore(v,1,5,parts),286);
  assert.equal(gridScore(v,5,2,parts),289);
  assert.equal(gridScore(v,5,2,parts,kit),293);
  assert.equal(gridScore(v,5,1,parts,kit),286);
  assert.equal(gridScore(v,5,5,parts,kit),324);
  assert.equal(rivalLevel(v,'same-model',5,5,true),1);
});

test('a pilot brings their league to the grid independently of XP and the event',()=>{
  const l=legacyWelcome(store(),{welcome:true});
  welcomeAction(l,'fairwind');
  const round=welcomeField(l,'duel'),prepared=prepareWelcome(round);
  const grid=patch=>gridPilots(prepared,{...l.state,...patch},round);
  const [beginner,original]=grid({xp:100000});
  assert.equal(beginner.league,leagueById('club'));
  const [returning,rematch]=grid({xp:0,opened:['forest','mediterranean','club']});
  assert.equal(returning.league,leagueById('mediterranean'));
  assert.equal(original.league,leagueById('club'));
  assert.deepEqual(rematch,original);
  assert.equal(grid({opened:[]})[0].league,null);
});

test('every local pilot has a distinct name, a real league and a supported emblem',()=>{
  const names=new Set(),symbols=new Set();
  for(const pilot of rivalPilots){
    names.add(pilot.name);
    assert.ok(leagueById(pilot.leagueId),pilot.name);
    const symbol=normalizeTeam(pilot.team).symbol;
    assert.equal(symbol,pilot.team.symbol);
    symbols.add(symbol);
  }
  assert.equal(names.size,16);
  assert.equal(symbols.size,names.size);
});
