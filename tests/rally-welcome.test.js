import {legacyWelcome} from '../docs/economy/legacy-welcome.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {carGoal,progressPrompt,renderLeague} from '../src/league-ui.js';
import {nextDrive,freeGrid} from '../src/driver-journey.js';
import {renderDriverHome,clubPass} from '../src/driver-home.js';
import {renderRallyWelcome} from '../src/rally-welcome-ui.js';
import {inWelcome,welcomeRounds,welcomeView,welcomeAction,welcomeCourse,prepareWelcome,presentWelcomeGift,openFinalGoal} from '../src/rally-welcome.js';
import {currentCourses} from '../src/course-roster.js';
import {stageType} from '../src/rally-stage.js';
import {RaceSession} from '../src/race.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP} from '../src/timing.js';
import {Circuit} from '../src/circuit.js';
import {acquisition} from '../src/economy-config.js';
import {loadout} from '../src/car-progression.js';
import {resolvePlayground} from '../src/playground.js';

function store(){
  const records=new Map();
  return {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
}
const fresh=(db=store())=>legacyWelcome(db,{welcome:true});
function report(a,position=1,time=31){
  const racers=Array.from({length:a.count-1},(_,i)=>({id:'rival-'+i,isPlayer:false}));
  racers.splice(position-1,0,{id:'player',isPlayer:true});
  return {complete:true,position,lapTimes:[time],racers:a.mode==='practice'?[]:racers};
}
function finish(l,a,position=1,time=31){
  const r=l.settle(a.id,report(a,position,time));
  assert.equal(r?.welcome,a.welcome);
  return r;
}
function run(l,key,action='play',place=1,time=31){
  const a=l.beginWelcome(action);
  assert.equal(a.welcome,key);
  return finish(l,a,place,time);
}
function invite(l){
  run(l,'duel');run(l,'grid');
  welcomeAction(l,'play');
  run(l,'cup1');run(l,'cup2');
  l.fitComponent(l.state.welcome.starter,0,1);
}
test('welcome is opt-in for fresh profiles and leaves legacy, saved, and test garages alone',()=>{
  const db=store(),old=new League(db);
  old.rename('Rally');
  assert.deepEqual(fresh(db).state.owned,old.state.owned);
  assert.equal(fresh(db).state.name,'Rally');
  assert.ok(!inWelcome(fresh(db).state));
  for(const [id,value] of [['prl.league.v1',{version:1,owned:['woking']}],['roadrushers.career.v1',{unlocked:['woking']}]]){
    const previous=store();previous.setItem(id,JSON.stringify(value));
    const l=fresh(previous);
    assert.ok(!inWelcome(l.state));assert.ok(l.owns('woking'));
  }
  assert.ok(!inWelcome(fresh({...store(),testMode:true}).state));
  const bad=store();bad.setItem(LEAGUE_KEY,'bad');
  assert.ok(fresh(bad).readOnly);assert.equal(bad.getItem(LEAGUE_KEY),'bad');
});
test('every welcome drive is a current closed rally loop, never an old circuit or a fallback track',()=>{
  const current=currentCourses();
  for(const [key,round] of Object.entries(welcomeRounds)){
    const t=welcomeCourse(round.trackId);
    assert.ok(stageType(t)&&!t.pointToPoint,key);
    assert.ok(current.some(c=>c.id===t.id));
    const {settings,error}=resolvePlayground({trackId:t.id,mode:round.count===1?'practice':'race',
      vehicleId:key==='challenge'?'woking':'fairwind',count:round.count,laps:1,carCategory:'same-model'},[t]);
    assert.ok(!error);assert.equal(settings.track.id,t.id);assert.equal(settings.raceRules.laps,1);
    if(round.count>1){
      const grid=new RaceSession(new Circuit(t),settings.vehicle,settings.raceRules);
      assert.equal(grid.count,round.count);assert.equal(grid.lapCount,1);
    }
  }
  for(const id of ['puerto','faro','aserradero','gp-spa-compact-v1','missing'])assert.throws(()=>welcomeCourse(id));
});
for(const [choice,other] of [['fairwind','borough'],['borough','fairwind']]){
test('in-game AI completes the real duel and grid with '+choice+' and awards only the selected car',()=>{
  const db=store(),pilotProfile=fresh(db);
  assert.equal(pilotProfile.state.welcome.starter,'fairwind');
  assert.throws(()=>welcomeAction(pilotProfile,'woking'));
  welcomeAction(pilotProfile,choice);
  const league=fresh(db);
  assert.equal(league.state.welcome.starter,choice);
  assert.equal(welcomeView(league,true).rivalId,other);
  for(const count of [2,8]){
    assert.deepEqual(league.state.owned,[]);
    const a=league.beginWelcome('play'),{settings}=prepareWelcome(a,'chase-high');
    assert.equal(settings.vehicle.id,choice);
    const road=new Circuit(settings.track),pilot=new TestPilot(road);
    const race=new RaceSession(road,settings.vehicle,{...settings.raceRules,startPosition:a.startPosition,seed:a.seed});
    assert.equal(race.rivals[0].drive.vehicle.id,count===2?other:choice);
    assert.equal(race.player.drive.vehicle.id,choice);
    pilot.reset();
    while(!race.finished&&race.elapsed<120){
      const command=pilot.input(FIXED_STEP,race.player.drive,{race});
      race.step(FIXED_STEP,command);
    }
    assert.equal(race.finished,true,a.trackId);
    assert.equal(race.count,count);assert.ok(race.player.finishTime>0);
    const reward=league.settle(a.id,{complete:race.finished,position:race.position,
      lapTimes:race.player.tracker.lapTimes,racers:race.standings()});
    assert.equal(reward.gift,count===8?choice:undefined);
    assert.throws(()=>welcomeAction(league,other));
  }
  assert.deepEqual(fresh(db).state.owned,[choice]);
  assert.equal(league.state.focus,other);assert.equal(league.available(other),false);
  assert.equal(league.state.claims['contract-'+other],undefined);
});
test('the Open discovers the other model after taking '+choice+' through the free cup and upgrade',()=>{
  const db=store(),l=fresh(db);
  welcomeAction(l,choice);
  invite(l);
  assert.equal(l.level(choice),2);assert.equal(l.state.cards[choice],24);
  assert.equal(l.state.credits,1000);
  const pole=choice==='fairwind'?26:29;
  assert.equal(welcomeView(l,true).poleTime,pole);
  assert.equal(run(l,'qualify','qualify',1,pole).startPosition,1);
  for(const key of ['open1','open2','open3']){
    const a=l.beginWelcome(key==='open1'?'enter':'play');
    assert.equal(a.vehicleId,choice);assert.equal(a.level,2);
    finish(l,a,3);
  }
  assert.equal(l.state.cards[other],6);assert.deepEqual(l.state.owned,[choice]);
  welcomeAction(l,'play');
  const career=fresh(db);
  career.random=()=>.5; // No other completed deck interrupts this rival's mission.
  assert.equal(nextDrive(career).ref,'duel-club');
  assert.equal(nextDrive(career).target.id,other);
  const {cards,cr}=acquisition(other);
  assert.equal(carGoal(career,other).missing,cards-6);
  assert.equal(carGoal(career,other).price,cr);
  assert.ok(career.available(other));assert.deepEqual(career.state.opened,['club']);
  for(let i=0;i<2;i++){
    const duel=career.begin(nextDrive(career).ref,choice);
    assert.equal(duel.debit,100);
    career.settle(duel.id,report(duel,2));
  }
  assert.notEqual(nextDrive(career).kind,'unlock');
  assert.equal(career.state.mastery.club,12);
  assert.throws(()=>career.unlock(other));
  assert.equal(career.owns(other),false);
});
test(choice+' · last place funds the first paid part and Open after the free Sport motor',()=>{
  const db=store(),l=fresh(db);
  welcomeAction(l,choice);
  run(l,'duel','play',2);run(l,'grid','play',8);welcomeAction(l,'play');
  run(l,'cup1','play',4);run(l,'cup2','play',4);
  const gift=carGoal(l,choice);
  assert.equal(gift.need+gift.price,0);
  assert.ok(gift.actionable);
  l.fitComponent(choice,0,1);
  const after=fresh(db),offer=carGoal(after,choice);
  assert.ok(offer.actionable&&offer.price>0&&offer.need>0);
  assert.ok(offer.price+after.event('club-open').fee<=after.state.credits);
  after.fitComponent(choice,1,1);
  assert.equal(after.state.cards[choice],24-offer.need);
  assert.equal(after.state.credits,1000-offer.price);
  assert.equal(after.beginWelcome('enter').entryPaid,300);
});
}
test('v1 welcome saves retain their earned vehicle, while drivers still on loan see the new starters',()=>{
  for(const step of ['duel','grid','cup2','upgrade','complete']){
    const db=store(),s=fresh(db).state;
    s.welcome.version=1;delete s.welcome.starter;s.welcome.step=step;
    const loan=['duel','grid'].includes(step);
    if(!loan){s.owned=['kafer'];s.levels.kafer=1;s.cards.kafer=12;s.credits=700;}
    db.setItem(LEAGUE_KEY,JSON.stringify(s));
    const loaded=fresh(db);
    assert.ok(!loaded.readOnly);
    assert.equal(loaded.state.welcome.starter,loan?'fairwind':'kafer');
    assert.equal(loaded.state.welcome.step,step);
    assert.deepEqual(loaded.state.owned,loan?[]:['kafer']);
    if(step==='upgrade'){
      loaded.fitComponent('kafer',0,1);assert.equal(loaded.level('kafer'),2);
      assert.equal(loaded.state.cards.kafer,12);assert.equal(loaded.state.credits,700);
    }
  }
});
test('a loss still qualifies, P3/P6 survive restart, the last finisher also earns exactly one car',()=>{
  for(const place of [1,2]){
    const db=store(),l=fresh(db);
    assert.deepEqual(l.state.owned,[]);assert.equal(l.state.credits,0);
    assert.throws(()=>l.beginWelcome('enter'));assert.throws(()=>welcomeAction(l,'home'));
    const a=l.beginWelcome('play');assert.ok(a.loan);assert.equal(a.count,2);
    assert.equal(a.difficulty,'novice');assert.equal(a.startPosition,1);
    assert.equal(l.settle(a.id,{...report(a),complete:false}),null);
    assert.equal(l.settle(a.id,{...report(a),racers:[]}),null);
    assert.equal(l.settle(a.id,report(a,place,Number.NaN)),null);
    finish(l,a,place);assert.equal(l.settle(a.id,report(a)),null);
    const loaded=fresh(db);assert.deepEqual(loaded.state.owned,[]);
    const b=loaded.beginWelcome('play');
    assert.equal(b.startPosition,place===1?3:6);assert.equal(b.count,8);
    const t=welcomeCourse(b.trackId);
    const {settings}=resolvePlayground({...b,carCategory:b.category},[t]);
    const race=new RaceSession(new Circuit(t),settings.vehicle,{...settings.raceRules,startPosition:b.startPosition});
    race.reset();
    assert.equal(race.player.slot,b.startPosition-1);assert.equal(new Set(race.racers.map(r=>r.slot)).size,8);
    const broken=report(b,8);broken.racers[0].id=broken.racers[1].id;
    assert.equal(loaded.settle(b.id,broken),null);assert.equal(loaded.owns('fairwind'),false);
    assert.equal(finish(loaded,b,8).gift,'fairwind');
    assert.equal(loaded.settle(b.id,report(b,8)),null);
    assert.deepEqual(fresh(db).state.owned,['fairwind']);assert.equal(fresh(db).state.welcome.step,'gift');
    assert.equal(fresh(db).state.credits,0);
  }
});
test('Sport is mandatory, free exactly once and preserves both cup rewards',()=>{
  const db=store(),l=fresh(db);
  run(l,'duel');run(l,'grid');welcomeAction(l,'play');
  run(l,'cup1','play',4);
  assert.equal(l.state.credits,500);assert.equal(l.state.cards.fairwind,12);
  const loaded=fresh(db);run(loaded,'cup2','play',4);
  assert.equal(loaded.state.credits,1000);assert.equal(loaded.state.cards.fairwind,24);
  assert.equal(loaded.state.welcome.rank,4);assert.equal(loaded.state.welcome.scores.player,10);
  assert.equal(carGoal(loaded,'fairwind').need,0);
  const before=welcomeView(loaded,true);
  assert.equal(before.rating,286);assert.match(renderRallyWelcome(before),/B 286/);
  assert.throws(()=>welcomeAction(loaded,'upgrade'));
  assert.equal(loaded.state.welcome.step,'upgrade');
  assert.equal(loaded.state.credits,1000);assert.equal(loaded.state.cards.fairwind,24);
  const receipt=loaded.fitComponent('fairwind',0,1);
  assert.throws(()=>loaded.fitComponent('fairwind',0,1));
  assert.equal(loaded.state.welcome.step,'invite');
  assert.equal(receipt.score,289);assert.equal(receipt.score,welcomeView(loaded,true).rating);
  const after=fresh(db);
  assert.equal(after.state.credits,1000);assert.equal(after.state.cards.fairwind,24);
  assert.equal(after.level('fairwind'),2);assert.equal(loadout(after.state,'fairwind')[0].grade,1);
  assert.equal(after.state.ledger.at(-1).credits,0);
  assert.equal(carGoal(after,'fairwind').need,24);
  assert.throws(()=>after.fitComponent('fairwind',0,2),/cartas/);
  after.fitComponent('fairwind',1,1);
  assert.equal(after.state.credits,373);
  const other=fresh();run(other,'duel');run(other,'grid');welcomeAction(other,'play');
  run(other,'cup1');run(other,'cup2');
  assert.throws(()=>welcomeAction(other,'later'));
  assert.throws(()=>other.beginWelcome('enter'));
  other.transaction(s=>{s.credits=0;s.cards.fairwind=0;});
  other.fitComponent('fairwind',0,1);
  assert.equal(other.state.welcome.step,'invite');assert.equal(other.state.credits,0);
});
test('Open final recommendations guarantee the quoted prize regardless of the other three finishers',()=>{
  const prizes=[1000,450,150,0];
  for(const [player,a,b,c,expected] of [
    [24,18,14,10,{place:3,rank:1,prize:1000}],
    [18,24,14,10,{place:2,rank:2,prize:450}],
    [14,24,18,10,{place:2,rank:3,prize:150}],
    [10,24,18,14,null],
    [21,21,14,10,{place:1,rank:1,prize:1000}]
  ]){
    const scores=Object.freeze({player,a,b,c});
    assert.deepEqual(openFinalGoal(scores,prizes),expected);
  }
  assert.equal(openFinalGoal({player:12},prizes),null);
});
test('the Open shows net risk and pays once, then recovery is suggested only below the Club fee',()=>{
  const db=store(),l=fresh(db);
  invite(l);
  const offer=welcomeView(l,true);
  assert.equal(offer.entry,300);
  assert.deepEqual(offer.prizes.map(n=>n-offer.entry),[700,150,-150,-300]);
  assert.match(renderRallyWelcome(offer),/\+700.*\+150.*−150.*−300/);
  run(l,'open1','enter',4);run(l,'open2','play',4);
  assert.equal(welcomeView(l,true).finalGoal,null);
  assert.match(renderRallyWelcome(welcomeView(l,true)),/El podio depende/);
  run(l,'open3','play',4);
  const done=welcomeView(l,true);
  assert.equal(done.target.count,6);assert.equal(done.rank,4);assert.equal(done.prize,0);
  assert.match(renderRallyWelcome(done),/Neto.*−300 CR/);
  welcomeAction(l,'play');
  assert.equal(l.state.credits,700);assert.equal(nextDrive(l).kind,'duel');
  const a=l.begin('duel-club','fairwind');
  assert.equal(a.debit,100);
  const reloaded=fresh(db),resume=nextDrive(reloaded);
  assert.equal(resume.kind,'event');assert.equal(resume.fee,0);
  const b=reloaded.begin(resume.ref,'fairwind');
  assert.equal(b.debit,0);assert.equal(reloaded.settle(a.id,report(a,1)),null);
  reloaded.settle(b.id,report(b,2));
  assert.equal(reloaded.state.credits,600);assert.equal(nextDrive(reloaded).kind,'duel');
  const c=reloaded.begin('duel-club','fairwind');
  reloaded.random=()=>.5; // Keep a ready starter from taking priority over recovery.
  const fifth=reloaded.settle(c.id,report(c,2));
  assert.equal(reloaded.state.credits,500+fifth.bonusCR);assert.equal(nextDrive(reloaded).kind,'duel');
  assert.throws(()=>reloaded.unlock('borough'));
  // Pack bonuses are random. Test the exact Club entry boundary.
  reloaded.transaction(s=>{s.credits=100;});
  assert.equal(nextDrive(reloaded).kind,'duel');
  const paid=reloaded.begin('duel-club','fairwind');
  reloaded.settle(paid.id,report(paid,2));
  assert.equal(reloaded.state.credits,0);
  for(const balance of [80,160]){
    assert.equal(nextDrive(reloaded).kind,'quick');
    const free=reloaded.begin('quick','fairwind',freeGrid('fairwind'));
    reloaded.settle(free.id,report(free,4));
    assert.equal(reloaded.state.credits,balance);
  }
  assert.equal(nextDrive(fresh(db)).kind,'duel');
});
test('a duel receipt shows only the mastery actually added near the cap',()=>{
  const l=fresh();invite(l);
  run(l,'open1','enter');run(l,'open2');run(l,'open3');welcomeAction(l,'play');
  for(const expected of [12,12,12,4,0]){
    if(expected===4)assert.match(clubPass(l),/Ganas<\/b> · \+4 puntos/);
    const a=l.begin('duel-club','fairwind');
    assert.equal(l.settle(a.id,report(a,1)).mastery,expected);
  }
  assert.equal(l.state.mastery.club,40);
});
test('challenge is a one-off free loan and the timed lap improves only the first Open grid',()=>{
  for(const [time,start] of [[26,1],[26.01,2],[33,2],[33.01,3]]){
    const l=fresh();invite(l);
    const a=l.beginWelcome('challenge');assert.equal(a.vehicleId,'woking');assert.equal(a.count,2);
    assert.ok(a.loan);finish(l,a,2);assert.ok(!l.owns('woking'));assert.throws(()=>l.beginWelcome('challenge'));
    const q=l.beginWelcome('qualify');assert.equal(q.mode,'practice');assert.equal(q.count,1);
    assert.equal(finish(l,q,1,time).startPosition,start);
    assert.throws(()=>l.beginWelcome('qualify'));assert.equal(l.state.credits,1000);
    assert.equal(welcomeView(l,true).grid,start);
    const first=l.beginWelcome('enter');assert.equal(first.startPosition,start);assert.deepEqual(first.components,[1,0,0,0]);
    finish(l,first);assert.equal(l.beginWelcome('play').startPosition,4);
  }
});
test('Open is optional, can be resumed from profile, and requires sufficient CR before entry',()=>{
  const db=store(),l=fresh(db);invite(l);welcomeAction(l,'home');
  const next=fresh(db);
  assert.ok(!inWelcome(next.state));assert.doesNotMatch(renderDriverHome(next,{}),/data-welcome="resume"/);
  assert.match(renderLeague({league:next,page:'profile'}),/data-welcome="resume"/);
  assert.throws(()=>next.beginWelcome('enter'));welcomeAction(next,'resume');
  assert.ok(inWelcome(next.state));
  next.transaction(s=>{s.credits=299;});
  assert.throws(()=>next.beginWelcome('enter'));assert.equal(next.state.credits,299);
  assert.equal(next.state.welcome.paid,false);
  assert.match(renderRallyWelcome(welcomeView(next,true)),/Faltan 1 CR/);
  assert.equal(next.beginWelcome('qualify').entryPaid,0);
});
test('Open charges once across reloads, rejects stale finishes and pays aggregate place once',()=>{
  for(const position of [1,2,3,4]){
    const db=store(),l=fresh(db);invite(l);
    const stale=fresh(db),original=l.beginWelcome('enter');
    assert.equal(original.startPosition,4);assert.equal(l.state.credits,700);
    assert.throws(()=>stale.beginWelcome('enter'),/otra pestaña/);
    const resumed=fresh(db);
    assert.equal(resumed.settle(original.id,report(original)),null);
    assert.throws(()=>resumed.beginWelcome('enter'));
    run(resumed,'open1','play',position);
    const after=fresh(db);run(after,'open2','play',position);assert.equal(after.state.credits,700);
    const last=run(after,'open3','play',position);
    assert.equal(last.rank,position);assert.equal(after.state.credits,700+[1000,450,150,0][position-1]);
    assert.equal(after.state.ledger.filter(r=>r.type==='entry_paid').length,1);
    assert.equal(after.state.season.races,3);assert.equal(after.state.cards.borough,6);
    assert.equal(after.state.cups['club-open'].completions,1);assert.equal(after.state.welcome.step,'done');
    assert.equal(after.settle(last.id,report(original)),null);
    welcomeAction(after,'play');
    const career=fresh(db);
    assert.ok(!inWelcome(career.state));assert.deepEqual(career.state.owned,['fairwind']);
    assert.equal(nextDrive(career).kind,'duel');
    assert.throws(()=>career.beginWelcome('play'));
  }
});
test('an unused Woking invitation survives the Open without re-awarding its prizes',()=>{
  const l=fresh();invite(l);
  run(l,'open1','enter');run(l,'open2');run(l,'open3');
  const results=welcomeView(l,true);
  assert.match(renderRallyWelcome(results),/data-welcome="challenge"/);
  run(l,'challenge','challenge',2);
  assert.equal(l.state.welcome.step,'done');assert.equal(l.state.credits,results.credits);
  assert.equal(l.state.welcome.scores.player,results.points);assert.deepEqual(l.state.owned,['fairwind']);
  assert.doesNotMatch(renderRallyWelcome(welcomeView(l,true)),/data-welcome="challenge"/);
});
test('standings use points from all heats with the last classification as tie breaker',()=>{
  const l=fresh();invite(l);
  run(l,'open1','enter',1);run(l,'open2','play',1);
  assert.equal(run(l,'open3','play',3).rank,1);
  const t=fresh();run(t,'duel');run(t,'grid');welcomeAction(t,'play');
  run(t,'cup1','play',1);run(t,'cup2','play',2);
  assert.equal(t.state.welcome.rank,2);
});
for(const car of ['fairwind','borough'])test('the first '+car+' gets the standard logo reveal on delivery, exactly once after acknowledgement',async()=>{
  const db=store(),l=fresh(db);
  welcomeAction(l,car);
  const calls=[];
  const play=async(vehicle,receipt,state)=>{
    calls.push(vehicle.id);
    assert.equal(vehicle.id,car);
    assert.equal(receipt.gift,car);
    assert.equal(receipt.welcome,'grid');
    assert.deepEqual(state.owned,[car]);
    return true;
  };
  run(l,'duel');
  assert.equal(await presentWelcomeGift(l,play),false);
  assert.doesNotMatch(progressPrompt(l.state,false),/data-replay-starter/);
  const award=run(l,'grid','play',8),ledger=JSON.stringify(l.state.ledger);
  const loaded=fresh(db);
  assert.equal(await presentWelcomeGift(loaded,async()=>false),false);
  assert.equal(fresh(db).state.welcome.step,'gift');
  assert.ok(await presentWelcomeGift(loaded,play));
  const after=fresh(db);
  assert.equal(after.state.ledger.find(r=>r.gift===car).id,award.id);
  assert.equal(JSON.stringify(after.state.ledger),ledger);
  assert.equal(await presentWelcomeGift(after,play),false);
  assert.deepEqual(after.state.owned,[car]);
  assert.equal(after.state.credits,0);
  assert.equal(after.state.welcome.step,'cup1');
  assert.equal(await presentWelcomeGift(after,play),false);
  assert.deepEqual(calls,[car]);
  assert.doesNotMatch(progressPrompt(after.state,false),/data-replay-starter/);
  assert.doesNotMatch(renderLeague({league:after,page:'profile'}),/data-replay-starter/);
  after.transaction(s=>{s.ledger=[];});
  const before=db.getItem(LEAGUE_KEY);
  assert.ok(await presentWelcomeGift(after,async(v,receipt)=>v.id===car&&receipt.gift===car,true));
  assert.equal(db.getItem(LEAGUE_KEY),before);
});

test('a pending first car can be presented from ownership when the receipt is unavailable',async()=>{
  const l=fresh();
  welcomeAction(l,'borough');
  run(l,'duel');run(l,'grid');
  l.transaction(s=>{s.ledger=[];});
  assert.ok(await presentWelcomeGift(l,async(vehicle,r)=>vehicle.id==='borough'&&r.gift===vehicle.id&&r.welcome==='grid'));
  assert.equal(l.state.welcome.step,'cup1');
  assert.deepEqual(l.state.owned,['borough']);
  assert.deepEqual(l.state.ledger,[]);
});

test('a first car acknowledged before the cup shortcut is not delivered twice',async()=>{
  const db=store(),l=fresh(db);
  run(l,'duel');run(l,'grid');
  l.transaction(s=>{s.welcome.deliverySeen=true;});
  const loaded=fresh(db);
  assert.equal(loaded.state.welcome.step,'cup1');
  assert.equal(await presentWelcomeGift(loaded,()=>assert.fail('already presented')),false);
});
