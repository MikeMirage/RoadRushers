import {test} from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {welcomeAction,welcomeView,prepareWelcome,presentWelcomeGift,inWelcome} from '../src/rally-welcome.js';
import {foundersProgress,renderRallyWelcome} from '../src/rally-welcome-ui.js';
import {routeStage} from '../src/first-week.js';
import {useWorkshopStorage} from '../src/test-profile.js';
import {resolveWorkshopKit} from '../src/workshop-vehicle.js';
import {quotePart} from '../src/workshop-store.js';
import {workshopThumb} from '../src/workshop-thumbs.js';
import {renderDriverHome} from '../src/driver-home.js';

for(const win of [true,false])test('Founders Pack · three '+(win?'wins':'last places')+', reloads and retries',async t=>{
  const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  const load=()=>new League(storage,{welcome:true});
  useWorkshopStorage(storage);
  t.after(()=>useWorkshopStorage(null));
  let l=load();
  const gems=l.state.gems;
  assert.throws(()=>welcomeAction(l,'fairwind'));
  assert.throws(()=>quotePart(l,'apex',resolveWorkshopKit('apex'),{},'skin','apex-founders'));
  for(const [i,car] of ['borough','apex','dune'].entries()){
    const html=renderRallyWelcome(welcomeView(l,true));
    assert.match(html,new RegExp('Carrera '+(i+1)+' de 3'));
    assert.equal(html.match(/data-welcome=/g).length,1);
    const a=l.beginWelcome('play'),p=prepareWelcome(a);
    assert.equal(p.settings.vehicle.id,car);
    assert.equal(a.count,i?8:2);
    assert.equal(a.category,'p'+(i+1));
    assert.equal(a.loan,true);
    assert.equal(l.settle(a.id,{complete:false}),null);
    const position=win?1:a.count;
    const racers=Array.from({length:a.count-1},(_,j)=>({id:'rival-'+j,isPlayer:false}));
    racers.splice(position-1,0,{id:'player',isPlayer:true});
    const result={complete:true,position,racers,lapTimes:[44]};
    const r=l.settle(a.id,result);
    assert.equal(r.foundersRace,i+1);
    assert.equal(foundersProgress(r.foundersRace).match(/class="earned"/g).length,i+1);
    assert.equal(l.settle(a.id,result),null);
    l=load();
    assert.deepEqual(l.state.owned,i===2?['apex']:[]);
    assert.equal(l.state.credits,i===2?10000:0);
    assert.equal(l.state.gems,gems+(i===2?50:0));
  }
  assert.equal(l.state.stats.races,3);
  assert.equal(l.state.stats.wins,win?3:0);
  assert.equal(await presentWelcomeGift(l,async()=>false),false);
  l=load();
  assert.equal(await presentWelcomeGift(l,async(v,r)=>v.id==='apex'&&r.gems===50),true);
  l=load();
  assert.equal(inWelcome(l.state),false);
  assert.throws(()=>l.beginWelcome('play'));
  assert.equal(await presentWelcomeGift(l,async()=>true),false);
  assert.equal(l.state.credits,10000);
  assert.equal(l.state.gems,gems+50);
  assert.equal(routeStage(l.state).step,2);
  assert.equal(resolveWorkshopKit('apex').skin,'apex-founders');
  assert.match(workshopThumb('apex'),/founders-meta/);
  const base={...resolveWorkshopKit('apex'),skin:''};
  assert.equal(quotePart(l,'apex',base,{},'skin','apex-founders').price,0);
  assert.ok(renderDriverHome(l,true));
  const club=l.begin('duel-club','apex');
  assert.equal(club.vehicleId,'apex');
  assert.ok(!club.loan);
});

import {RaceSession} from '../src/race.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP} from '../src/timing.js';
import {Circuit} from '../src/circuit.js';
import {scoreLabel,carLevel} from '../src/car-progression.js';

test('race engine can finish all three classes on the real rally circuits',()=>{
  const data=new Map(),l=new League({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},{welcome:true});
  for(const band of ['C','B','S']){
    const a=l.beginWelcome('play'),{settings}=prepareWelcome(a,'chase-high');
    const road=new Circuit(settings.track),pilot=new TestPilot(road);
    const race=new RaceSession(road,settings.vehicle,{...settings.raceRules,startPosition:a.startPosition,seed:a.seed});
    assert.equal(race.count,a.count);
    assert.equal(scoreLabel(carLevel({},settings.vehicle)).split(' ')[0],band);
    pilot.reset();
    while(!race.finished&&race.elapsed<180)race.step(FIXED_STEP,pilot.input(FIXED_STEP,race.player.drive,{race}));
    assert.ok(race.finished&&race.player.finishTime>0,a.trackId);
    assert.ok(l.settle(a.id,{complete:true,position:race.position,lapTimes:race.player.tracker.lapTimes,racers:race.standings()}));
  }
  assert.deepEqual(l.state.owned,['apex']);
});
