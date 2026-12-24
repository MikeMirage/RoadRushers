import {legacyWelcome} from '../docs/economy/legacy-welcome.mjs';
import {fundDeck} from './economy-fixtures.js';
import {partOffer} from '../src/car-progression.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {playerCourses} from '../src/course-roster.js';
import {raceGridVehicles,RaceSession} from '../src/race.js';
import {Circuit} from '../src/circuit.js';
import {resolvePlayground} from '../src/playground.js';
import {renderLeague} from '../src/league-ui.js';
import {againstDebut,lapLabel} from '../src/first-week.js';
import {League,LEAGUE_KEY} from '../src/league.js';
import {welcomeAction,welcomeView} from '../src/rally-welcome.js';
import {renderRallyWelcome} from '../src/rally-welcome-ui.js';
import {driverPlan,freeGrid} from '../src/driver-journey.js';
import {renderDriverHome,prizeHeading,prizeActions,earnedUpgrade} from '../src/driver-home.js';
import {finishPrize} from '../src/league-ui.js';
import {routeStage,weekRace,prepareWeekRace} from '../src/first-week.js';
import {collectionFinishes} from '../src/economy-config.js';
import {localDay} from '../src/club-calendar.js';

function profile(starter='fairwind',open=true){
  const data=new Map();
  let day=localDay();
  const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k),key:i=>[...data.keys()][i],get length(){return data.size;}};
  // Keep the guided route deterministic. A random completed deck can take
  // precedence over the daily race and is exercised separately in rally-journey.
  const load=()=>{
    const l=legacyWelcome(store,{welcome:true,today:()=>day});
    l.random=()=>.5;
    return l;
  };
  const league=load();
  welcomeAction(league,starter);
  for(const action of ['play','play','gift','play','play']){
    if(action==='gift')welcomeAction(league,'play');
    else finish(league,league.beginWelcome(action));
  }
  league.fitComponent(starter,0,1);
  if(open){
    finish(league,league.beginWelcome('qualify'),1,25);
    for(const action of ['enter','play','play'])finish(league,league.beginWelcome(action));
    welcomeAction(league,'play');
  }
  return {league,load,store,advance:(d=1)=>day+=d};
}

test('the finish time leads directly to results even before a long reward list',()=>{
  const timed=prizeHeading({eventBonus:100},'Puesto 3.º',{complete:true,totalTime:97.84});
  assert.match(timed,/Evento completado[^]*?Puesto 3.º[^]*?<button type="button" data-prize-result>[^]*?1:37\.84[^]*?Ver resultados/);
  assert.equal(timed.match(/data-prize-result/g)?.length,1);
  const dnf=prizeHeading({rank:2,finished:true},'Copa <test>',{complete:false,totalTime:27});
  assert.match(dnf,/Clasificación final[^]*?Copa &lt;test&gt;[^]*?Ver resultados/);
  assert.doesNotMatch(dnf,/0:27|Tiempo /);
  assert.doesNotMatch(prizeHeading({},'Copa',null),/data-prize-result/);
});

function result(a,position=a.count,time=31){
  const racers=Array.from({length:a.count-1},(_,i)=>({id:'rival-'+i,isPlayer:false}));
  racers.splice(position-1,0,{id:'player',isPlayer:true});
  racers.forEach((r,i)=>r.finishTime=time+i-position+1);
  return {complete:true,position,lapTimes:Array(a.laps).fill(time),racers};
}
function finish(l,a,...args){
  const receipt=l.settle(a.id,result(a,...args));
  if(!receipt)throw Error('Invalid finish '+a.id);
  return receipt;
}
function beginWeek(l,id){
  const g=weekRace(l.state,id,l.calendar().invitation);
  return l.begin('quick',g.vehicleId,{weekRace:id,invitationDay:g.invitationDay});
}
function free(l,n=1){
  const id=l.state.welcome.starter;
  for(let i=0;i<n;i++)finish(l,l.begin('quick',id,freeGrid(id)));
}

for(const starter of ['fairwind','borough']){
  test(starter+' · pause every Open heat, run a short loop and resume without a second entry',()=>{
    const {league,load,advance}=profile(starter,false);
    let l=league;
    finish(l,l.beginWelcome('qualify'),1,26);
    for(let i=1;i<=3;i++){
      const a=l.beginWelcome(i===1?'enter':'play');
      const entry=l.state.credits;
      if(i===1)assert.equal(entry,700);
      const scores={...l.state.welcome.scores};
      assert.equal(a.welcome,'open'+i);
      // An interrupted start, followed by returning to the tournament menu.
      if(i===2)l=load();
      assert.match(renderRallyWelcome(welcomeView(l,true)),/Pausar el torneo/);
      welcomeAction(l,'home');
      assert.equal(l.state.pending,null);
      assert.equal(l.settle(a.id,result(a)),null);
      advance();
      l=load();
      assert.equal(l.readOnly,false);
      assert.equal(l.state.welcome.parked,true);
      assert.equal(l.state.credits,entry);
      assert.deepEqual(l.state.welcome.scores,scores);
      assert.doesNotMatch(renderDriverHome(l,{}),/Retomar Club Open|week-route|pilot-next|license-link|Más pruebas/);
      const events=renderLeague({league:l,page:'tournaments'});
      assert.match(events,/data-welcome="resume"/);
      assert.doesNotMatch(events,/data-league-event="club-open"/);
      assert.throws(()=>l.begin('club-open',starter),/ya está pagado/);
      assert.throws(()=>l.beginWelcome('enter'));
      const m=driverPlan(l);
      assert.ok(m.ref==='short'||m.ref==='today');
      const race=beginWeek(l,m.ref);
      assert.ok(['world-norway','world-sahara'].includes(race.trackId));
      assert.equal(race.debit,0);
      assert.equal(race.eligible,true);
      assert.equal(prepareWeekRace(race).settings.track.id,race.trackId);
      const receipt=finish(l,race);
      assert.equal(receipt.credits,80+receipt.eventBonus+receipt.bonusCR);
      assert.equal(l.settle(race.id,result(race)),null);
      assert.deepEqual(l.state.welcome.scores,scores);
      const before=l.state.credits;
      l=load();
      welcomeAction(l,'resume');
      const next=l.beginWelcome('play');
      assert.equal(l.state.credits,before);
      for(const key of ['trackId','vehicleId','startPosition','seed','welcome'])
        assert.equal(a[key],next[key]);
      finish(l,next,1);
    }
    assert.equal(l.state.cups['club-open'].completions,1);
    assert.equal(l.state.welcome.scores.player,36);
    assert.equal(l.state.welcome.prize,1000);
    assert.throws(()=>welcomeAction(l,'home'));
  });

  test(starter+' · a one-lap alternative stays optional and a paid competition still takes priority',()=>{
    const {league:l}=profile(starter,false);
    welcomeAction(l,'home');
    const m=driverPlan(l);
    assert.equal(m.ref,'sprint');
    // The offer coincides with the short loop. Use the event once so
    // taking the quick option never loses the daily bonus.
    assert.deepEqual(m.week.options.map(o=>o.id),['today','league']);
    assert.equal(m.week.short,undefined);
    assert.equal(m.week.options[0].short,true);
    assert.match(m.week.options[0].hint,/Corto · \+100 CR/);
    const a=beginWeek(l,m.week.options[0].id);
    assert.equal(finish(l,a).eventBonus,100);
    const b=beginWeek(l,'short');
    assert.notEqual(a.trackId,b.trackId);
    assert.equal(finish(l,b).eventBonus,0);
    welcomeAction(l,'resume');
    finish(l,l.beginWelcome('enter'));
    welcomeAction(l,'home');
    const duel=l.begin('duel-club',starter);
    assert.equal(weekRace(l.state,'short'),null);
    assert.throws(()=>welcomeAction(l,'resume'));
    assert.equal(l.state.pending.id,duel.id);
    finish(l,duel);
    welcomeAction(l,'resume');
    assert.equal(l.state.welcome.step,'open2');
  });

  test(starter+' · try the free engine, compare with debut, keep the Open optional',()=>{
    const {league:l,load}=profile(starter,false);
    const vm=()=>renderRallyWelcome(welcomeView(l,true));
    assert.equal(l.state.firstWeek.debut,31);
    assert.match(vm(),/Prueba tu motor/);
    assert.ok(vm().indexOf('data-welcome="qualify"')<vm().indexOf('data-welcome="enter"'));
    const a=l.beginWelcome('qualify');
    assert.equal(a.vehicleId,starter);assert.equal(a.level,2);
    finish(l,a,1,26.235);
    assert.match(vm(),/4,77 s más rápido/);
    assert.equal(l.state.credits,1000);
    assert.equal(l.state.cards[starter],24);
    assert.equal(l.state.welcome.pole,starter==='fairwind'?2:1);
    welcomeAction(l,'home');
    const again=load();
    assert.equal(again.state.firstWeek.debut,31);
    assert.equal(driverPlan(again).ref,'sprint');
    assert.doesNotMatch(renderDriverHome(again,{}),/data-welcome="resume"/);
    assert.match(renderLeague({league:again,page:'profile'}),/data-welcome="resume"/);
    finish(again,beginWeek(again,'sprint'));
    assert.equal(again.state.credits,1080);
    assert.equal(again.state.welcome.paid,false);
  });

  test(starter+' · all seven stages, zero wins, no waiting and no purchases',()=>{
    const {league:l,load}=profile(starter,false);
    welcomeAction(l,'home');
    assert.equal(routeStage(l.state).step,2);
    const tracks=new Set(playerCourses().map(t=>t.id));
    const stages=new Set();
    while(collectionFinishes(l.state)<24){
      const {step,trackId}=routeStage(l.state);
      stages.add(step);assert.ok(tracks.has(trackId));
      const a=beginWeek(l,'sprint');
      const {settings}=prepareWeekRace(a);
      assert.equal(settings.vehicle.id,starter);
      assert.equal(settings.track.id,trackId);
      assert.equal(settings.raceRules.difficulty,step>=4?'club':'novice');
      assert.equal(a.debit,0);
      const r=finish(l,a);
      assert.equal(r.credits-r.bonusCR,80);
      assert.ok(r.cards.reduce((n,p)=>n+p.count,0)>=2);
    }
    assert.deepEqual([...stages],[2,3,4,5,6]);
    assert.equal(routeStage(l.state).step,7);
    const {credits,cards,owned,validFinishes,mastery,xp}=load().state;
    const a=beginWeek(l,'final');
    const rules=prepareWeekRace(a).settings.raceRules;
    assert.equal(rules.startPosition,1);assert.equal(rules.count,2);
    assert.equal(rules.vehiclePool[0].id,starter);
    assert.equal(rules.interaction,'ghost');
    assert.equal(l.settle(a.id,{...result(a),racers:[]}),null);
    assert.equal(l.settle(a.id,{...result(a),complete:false}),null);
    const r=finish(l,a,2,26.309);
    assert.match(finishPrize(l,r).title,/Plata/);
    assert.equal(l.settle(a.id,result(a)),null);
    const again=load();
    assert.equal(routeStage(again.state).completed,7);
    assert.equal(again.state.stats.wins,0);
    assert.equal(again.state.firstWeek.best,26.309);
    assert.match(renderLeague({league:again,page:'profile'}),/Plata/);
    assert.match(renderLeague({league:again,page:'profile'}),/data-week-action="final"/);
    assert.equal(finish(again,beginWeek(again,'final'),1,26).final.gold,true);
    assert.equal(finish(again,beginWeek(again,'final'),2,30).final.best,26);
    assert.equal(again.state.firstWeek.gold,true);
    for(const [k,v] of Object.entries({credits,cards,owned,validFinishes,mastery,xp}))assert.deepEqual(again.state[k],v,k);
    assert.equal(again.state.firstWeek.starts,1);
    assert.equal(again.state.firstWeek.finishes,1);
  });
}

test('after gold, D7 offers the daily rally and D8 prepares the first Club duel at its stated cost',()=>{
  const {league:l,advance,load}=profile();
  free(l,2);fundDeck(l);l.unlock('borough');free(l,15);
  assert.equal(routeStage(l.state).step,7);
  finish(l,beginWeek(l,'final'),1,24.54);
  const {credits,revision}=l.state;
  advance(7);
  const returnDay=load();
  assert.equal(driverPlan(returnDay).ref,'today');
  assert.match(renderDriverHome(returnDay,{}),/El regreso al oasis/);
  advance();
  const club=load(),html=renderDriverHome(club,{});
  assert.equal(driverPlan(club).ref,'duel-club');
  assert.match(html,/Tu liga · 1 contra 1 · IA/);
  assert.match(html,/Preparar duelo · 100 CR/);
  assert.doesNotMatch(html,/Invitación · 1 carrera/);
  assert.equal(club.state.credits,credits);
  assert.equal(club.state.revision,revision);
  assert.equal(club.state.firstWeek.best,24.54);
  assert.equal(club.state.firstWeek.gold,true);
});

test('a shorter race can be launched beside the main rally without hiding league or daily choices',()=>{
  const {league:l,advance,load}=profile();
  free(l,2);fundDeck(l);l.unlock('borough');
  l.transaction(s=>{s.cards.fairwind=0;});
  const plan=driverPlan(l);
  assert.equal(plan.ref,'sprint');
  assert.equal(plan.week.short.id,'short');
  assert.deepEqual(plan.week.options.map(o=>o.id),['today','league']);
  const track=weekRace(l.state,'short');
  assert.equal(plan.week.short.track,track.name);
  assert.equal(track.trackId,'world-norway');
  const html=renderDriverHome(l,{});
  assert.doesNotMatch(html,/week-route|pilot-next|license-link|Más pruebas/);
  const profileView=renderLeague({league:l,page:'profile'});
  assert.match(profileView,/Progreso y pruebas/);
  for(const id of ['short','today','league'])
    assert.equal((id==='short'?html:profileView).split('data-week-action="'+id+'"').length,2,id);
  assert.match(renderDriverHome(l,{},{ready:false}),/<button[^>]*data-week-action="short"[^>]*disabled/);
  const before=l.state.credits;
  const a=beginWeek(l,plan.week.short.id);
  assert.equal(a.vehicleId,plan.car);
  assert.equal(a.debit,0);
  assert.equal(l.state.credits,before);
  finish(l,a);
  advance();
  const again=load(),m=driverPlan(again);
  assert.equal(m.ref,'today');
  assert.ok(m.week.options.some(o=>o.id==='league'));
  assert.match(renderLeague({league:again,page:'profile'}),/data-week-action="league"/);
});

test('a paid race survives reload before a new recommendation or a free detour',()=>{
  const {league:l,load,advance}=profile();
  assert.equal(driverPlan(l).ref,'duel-club');
  l.begin('duel-club','fairwind');
  advance();
  const again=load();
  assert.equal(driverPlan(again).kind,'event');
  assert.deepEqual(driverPlan(again).week.options,[]);
  assert.equal(driverPlan(again).week.short,undefined);
  assert.throws(()=>again.begin('quick','fairwind',{weekRace:'sprint'}));
  const a=again.begin('duel-club','fairwind');
  assert.equal(a.debit,0);
  finish(again,a);
  assert.equal(again.state.credits,600);
  finish(again,again.begin('duel-club','fairwind'));
  fundDeck(again);assert.equal(driverPlan(again).kind,'unlock');
  again.unlock('borough');
  const plan=driverPlan(again);
  assert.equal(plan.ref,'sprint');
  assert.equal(plan.car,'borough');
  assert.equal(plan.week.step,3);
  assert.equal(beginWeek(again,'sprint').trackId,'fuji-train');
});

test('only an affordable upgrade is suggested and testing it costs nothing',()=>{
  const {league:l}=profile();
  free(l,2);fundDeck(l);l.unlock('borough');
  l.transaction(s=>{s.cards.fairwind=0;});
  const offer=()=>driverPlan(l).week.options.find(o=>o.id==='shop');
  assert.equal(offer(),undefined);
  free(l,3);
  const {cost,cards}=partOffer(l.state,'borough',0,1);
  l.transaction(s=>{s.cards.borough=cards;s.cards.fairwind=0;s.credits=cost-80;});
  const r=finish(l,beginWeek(l,'sprint'));
  assert.match(prizeActions(l,driverPlan(l),r),/data-week-shop/);
  assert.equal(offer().car,'borough');
  assert.equal(offer().hint,cards+' cartas · '+cost+' CR');
  l.transaction(s=>{s.credits=cost-1;});
  assert.equal(offer(),undefined);
  assert.doesNotMatch(prizeActions(l,driverPlan(l),r),/data-week-shop/);
  l.transaction(s=>{s.credits=cost;});
  l.fitComponent('borough',0,1);
  assert.equal(l.state.credits,0);
  assert.equal(driverPlan(l).title,'Prueba tu mejora');
  assert.ok(driverPlan(l).week.options.some(o=>o.id==='today'));
  assert.equal(driverPlan(l).week.short.id,'short');
  assert.equal(offer(),undefined);
  const a=beginWeek(l,'sprint');
  assert.equal(a.level,2);
  assert.equal(a.debit,0);assert.equal(a.vehicleId,'borough');
  finish(l,a);
  assert.equal(l.state.firstWeek.testCar,null);
});

test('the daily finish can fund a part using cards already earned, without a second purchase prompt',()=>{
  for(const starter of ['fairwind','borough']){
    const {league:l,advance}=profile(starter);
    const car=starter==='fairwind'?'borough':'fairwind';
    free(l,2);fundDeck(l,car);l.unlock(car);free(l,3);
    const {cost,cards}=partOffer(l.state,car,0,1);
    l.transaction(s=>{s.cards[starter]=0;s.cards[car]=cards;s.credits=cost-100;s.firstWeek.losses=2;});
    advance();
    assert.equal(driverPlan(l).ref,'today');
    const receipt=finish(l,beginWeek(l,'today'),4);
    assert.equal(receipt.net,180);
    assert.equal(receipt.balanceAfter,cost+80);
    assert.ok(l.state.cards[car]>=cards);
    const snapshot=structuredClone(l.state),m=driverPlan(l);
    const offer=earnedUpgrade(l,m,receipt);
    assert.equal(offer.car,car);
    assert.equal(offer.cards,cards);
    assert.equal(offer.cost,cost);
    const panel=finishPrize(l,receipt,offer);
    assert.equal(panel.shopInCard,receipt.cards.some(c=>c.id===car));
    const controls=panel.body+prizeActions(l,m,receipt,panel.shopInCard?null:offer);
    assert.equal(controls.match(/data-week-shop/g)?.length,1);
    assert.ok(controls.includes('data-week-shop="'+car+'"'));
    assert.match(controls,/data-prize-next/);
    assert.equal(controls.includes('data-week-home'),panel.shopInCard);
    assert.deepEqual(l.state,snapshot);
    const repeat=finish(l,beginWeek(l,'sprint'),4);
    assert.equal(earnedUpgrade(l,driverPlan(l),repeat),null);
    assert.ok(driverPlan(l).week.options.some(o=>o.id==='shop'));
  }
});

test('net prize counts once and an entry refund never looks like a new upgrade',()=>{
  const {league:l}=profile();
  free(l,2);fundDeck(l);l.unlock('borough');free(l,3);
  const {cost,cards}=partOffer(l.state,'borough',0,1);
  l.transaction(s=>{s.credits=cost;s.cards.borough=cards;s.cards.fairwind=0;});
  const race=l.begin('duel-club','borough'),tie=result(race,1);
  tie.racers[1].finishTime=tie.racers[0].finishTime;
  const r=l.settle(race.id,tie);
  assert.equal(r.net-r.bonusCR,0);
  assert.equal(r.balanceAfter,cost+r.bonusCR);
  assert.equal(earnedUpgrade(l,driverPlan(l),r),null);
  l.transaction(s=>{s.credits=cost-80;});
  const exact=finish(l,beginWeek(l,'sprint'),4);
  assert.equal(exact.balanceAfter,cost+exact.bonusCR);
  const offer=earnedUpgrade(l,driverPlan(l),exact);
  assert.equal(offer.car,'borough');
  l.fitComponent('borough',0,1);
  assert.equal(l.state.credits,exact.bonusCR);
  assert.equal(earnedUpgrade(l,driverPlan(l),exact),null);
});

test('D1–D7 invitation rotation, missed days, resets and return measurements',()=>{
  const {league:l,load,advance}=profile();
  const courses=new Set();
  const day0=l.today();
  for(let i=0;i<7;i++){
    const inv=l.calendar().invitation;
    courses.add(inv.trackId);
    assert.equal(inv.bonus,100);
    advance();
  }
  assert.equal(courses.size,7);
  const again=load();
  assert.equal(again.state.firstWeek.starts,1);
  assert.equal(again.state.firstWeek.finishes,1);
  assert.equal(driverPlan(again).week.progress,3);
  assert.equal(driverPlan(again).ref,'today');
  assert.equal(again.calendar().invitation.trackId,'world-sahara');
  const a=beginWeek(again,'today');
  assert.equal(again.state.firstWeek.starts,129);
  assert.equal(again.state.firstWeek.finishes,1);
  assert.equal(finish(again,a).eventBonus,100);
  assert.equal(again.state.firstWeek.finishes,129);
  assert.equal(weekRace(again.state,'today',again.calendar().invitation),null);
  assert.throws(()=>again.begin('quick','fairwind',{weekRace:'today',invitationDay:a.invitationDay}));
  assert.throws(()=>again.begin('quick','fairwind',{weekRace:'final'}));
  again.resetProgress();
  assert.equal(again.state.firstWeek.start,day0+7);
  assert.equal(again.state.firstWeek.starts,0);assert.equal(again.state.firstWeek.debut,null);
  assert.equal(routeStage(again.state).step,1);
});

test('late completion pays the correct day only and a failed re-entry cannot rewrite a profile',()=>{
  const {league:l,advance}=profile();
  const a=beginWeek(l,'today');
  advance();
  const r=finish(l,a);
  assert.equal(r.eventBonus,100);
  assert.equal(l.state.calendar.event,a.invitationDay);
  assert.equal(l.calendar().invitation.completed,false);
  assert.throws(()=>l.begin('quick','fairwind',{weekRace:'today',invitationDay:a.invitationDay}));
  assert.equal(finish(l,beginWeek(l,'today')).eventBonus,100);
  assert.match(driverPlan(l).week.reward,/Mañana/);
});

test('existing qualifying profiles keep their progression and advanced garages stay out of onboarding',()=>{
  const {league:l,store,load}=profile();
  const original=structuredClone(l.state);
  delete original.firstWeek;
  store.setItem(LEAGUE_KEY,JSON.stringify(original));
  const early=load();
  assert.equal(early.state.firstWeek.start,null);
  assert.equal(routeStage(early.state).step,2);
  assert.equal(driverPlan(early).ref,'duel-club');
  original.validFinishes=50;
  store.setItem(LEAGUE_KEY,JSON.stringify(original));
  const late=load();
  assert.equal(routeStage(late.state),null);
  assert.equal(late.readOnly,false);
  assert.doesNotMatch(renderDriverHome(late,{}),/week-route/);
});

test('centiseconds match the race clock and are not rounded upwards',()=>{
  assert.equal(lapLabel(23.34982),'23,34 s');
  assert.equal(againstDebut(27.469,23.34982),'4,12 s más rápido que en tu debut');
  assert.equal(againstDebut(null,25),'');
});

test('seven distinct driving days can reach the final without gifting a single garage finish',()=>{
  const {league,advance,load}=profile('borough',false);
  welcomeAction(league,'home');
  const start=league.today();
  assert.equal(league.state.firstWeek.days,1);
  for(let day=2;day<=7;day++){
    advance(day===4?3:1);
    const l=load();
    l.claimDaily(l.today());
    assert.equal(l.state.firstWeek.days,day-1);
    const a=beginWeek(l,'sprint');
    assert.equal(l.state.firstWeek.days,day-1);
    finish(l,a);
    assert.equal(l.state.firstWeek.days,day);
    assert.equal(l.state.validFinishes,day-1);
    assert.equal(routeStage(l.state).step,day);
    assert.equal(collectionFinishes(l.state),day+3);
    assert.equal(l.state.owned.length,1);
    if(day<7)assert.equal(weekRace(l.state,'final'),null);
  }
  const again=load();
  assert.equal(again.today(),start+8);
  assert.ok(weekRace(again.state,'final'));
  assert.equal(again.state.season.races,6);
  assert.deepEqual(again.state.opened,['club']);
  assert.throws(()=>again.unlock('fairwind'));
  assert.equal(driverPlan(again).ref,'final');
});

test('a player returning on D7 after a long first session still has a featured drive',()=>{
  const {league:l,advance}=profile();
  free(l,2);fundDeck(l);l.unlock('borough');
  free(l,29);
  finish(l,beginWeek(l,'final'),1);
  advance(7);
  const plan=driverPlan(l);
  assert.ok(plan.week.done);
  assert.equal(plan.week.short,undefined);
  assert.ok(plan.ref==='today'||plan.week.options.some(o=>o.id==='today'));
  assert.equal(finish(l,beginWeek(l,'today')).eventBonus,100);
  advance();
  assert.equal(driverPlan(l).week,undefined);
  assert.ok(weekRace(l.state,'final'));
});

test('a duel stays on its signed grid after recovery, subsequent entries vary the field',()=>{
  const {league:l,load}=profile();
  const first=l.begin('duel-club','fairwind');
  free(l);
  const again=load();
  const paid=again.begin('duel-club','fairwind');
  assert.equal(paid.debit,0);
  assert.equal(first.trackId,paid.trackId);
  assert.equal(first.seed,paid.seed);
  finish(again,paid,1);
  const entries=new Set(),names=new Set();
  for(let i=0;i<12;i++){
    const a=again.begin('duel-club','fairwind');
    const {settings}=resolvePlayground({...a,carCategory:a.category},playerCourses());
    const rules={...settings.raceRules,seed:a.seed,leagueDuel:true};
    const [rival]=raceGridVehicles(settings.vehicle,rules);
    const race=new RaceSession(new Circuit(settings.track),settings.vehicle,rules);
    assert.equal(race.rivals[0].drive.vehicle.id,rival.id);
    entries.add(rival.id);
    names.add(race.rivals[0].name);
    finish(again,a,1);
  }
  assert.ok(entries.size>=5);
  assert.ok(names.size>1&&!names.has('NOVA.7'));
});
