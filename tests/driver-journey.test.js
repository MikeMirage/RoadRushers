import {fundDeck} from './economy-fixtures.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUES,LEAGUE_KEY,acquisition} from '../src/league.js';
import {VEHICLES} from '../src/game-catalog.js';
import {eligibleScore} from '../src/vehicle-regulations.js';
import {calendarFor,localDay,trophyPrize} from '../src/club-calendar.js';
import {nextDrive} from '../src/driver-journey.js';
import {renderLeague} from '../src/league-ui.js';
import {renderDriverHome,dailyContents,giftContents} from '../src/driver-home.js';
import {emblem,animateReward} from '../src/club-motion.js';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
const fresh=()=>new League(storage());
const intro={completedCount:1};
const mission=l=>nextDrive(l,intro);
const quick=(l,extra={})=>l.begin('quick','coda',{trackId:'world-sahara',mode:'race',count:4,laps:1,...extra});
const finish=(l,a,position=1)=>{
  const racers=Array.from({length:a.count},(_,i)=>({id:'p'+i,finishTime:28+i}));
  racers[position-1]={id:'player',isPlayer:true,finishTime:27+position};
  return l.settle(a.id,{complete:true,position,lapTimes:Array(a.laps).fill(28),racers});
};
test('fresh home contains one mission, reset-free day stamps and no long option list',()=>{
 const l=fresh(), before=JSON.stringify(l.state);
 assert.equal(nextDrive(l).kind,'school');
 const home=renderDriverHome(l,{});
 assert.equal((home.match(/data-pilot-go/g)||[]).length,1);
 assert.doesNotMatch(home,/data-league-launch|<details|data-pit-filter/);
 assert.ok(home.includes('Tu primera vuelta')&&home.includes('Amplía tu garaje'));
 assert.match(home,/data-featured-car="coda"[^>]*workshop-thumbs\/raptor-0\.webp/);
 assert.match(home,/data-league-thumbnail="borough"[^>]*borough-0-meta\.webp/);
 assert.match(dailyContents(l),/Recoger 60 CR/);
 assert.equal(before,JSON.stringify(l.state));
});
test('mastery pays its prize independently from XP entry to Bosque',()=>{
 const l=fresh();
 for(let i=0;i<3;i++){
  assert.equal(mission(l).kind,'duel');
  finish(l,quick(l),4);
 }
 fundDeck(l);assert.equal(mission(l).kind,'unlock');
 l.unlock('borough');
 assert.equal(mission(l).ref,'duel-club');
 assert.throws(()=>l.claimTrophy('club'));
 for(let i=0;i<4;i++)finish(l,l.begin('duel-club','coda'));
 assert.equal(mission(l).kind,'trophy');
 const r=l.claimTrophy('club');
 assert.equal(r.gift,'kafer');assert.ok(l.owns(r.gift));assert.deepEqual(r.leagues,[]);
 assert.equal(mission(l).ref,'duel-club');
 assert.deepEqual(finish(l,l.begin('duel-club','coda')).leagues,['forest']);
 assert.equal(mission(l).ref,'duel-forest');
 assert.throws(()=>l.claimTrophy('club'));
 assert.deepEqual(l.state.owned,['coda','bambino','borough','kafer']);
});
test('one gift per civil day persists across reload, missed days and clock rollback',()=>{
 let day=23000;const st=storage(),load=()=>new League(st,{today:()=>day});
 let l=load();assert.equal(l.claimDaily(day).credits,60);
 l=load();assert.equal(l.state.credits,660);assert.equal(l.calendar().canClaim,false);
 assert.throws(()=>l.claimDaily(day));day-=1;assert.throws(()=>l.claimDaily(day));
 day+=6;assert.equal(l.calendar().index,1);assert.throws(()=>l.claimDaily(day-1));
 assert.equal(l.claimDaily(day).cards[0].count,2);
 for(let i=2;i<6;i++){day++;l=load();assert.equal(l.calendar().index,i);l.claimDaily(day);}
 day++;const car=l.calendar().reward.gift;
 assert.ok(car&&!l.owns(car));assert.equal(l.claimDaily(day).gift,car);
 assert.ok(load().owns(car));assert.throws(()=>l.claimDaily(day));day++;
 assert.equal(l.calendar().index,0);assert.equal(l.calendar().visits,7);
 assert.equal(localDay(new Date(2026,2,9,1))-localDay(new Date(2026,2,8,23)),1);
});
test('v2 migration leaves XP, owned cars, runs and cards intact and stale claims are rejected',()=>{
 const st=storage(),old=new League(st);
 finish(old,quick(old));old.begin('duel-club','coda');
 const raw=JSON.parse(st.getItem(LEAGUE_KEY));delete raw.calendar;
 st.setItem(LEAGUE_KEY,JSON.stringify(raw));
 const a=new League(st),b=new League(st);
 a.claimDaily(a.today());assert.throws(()=>b.claimDaily(b.today()));
 assert.equal(a.state.cards.borough,raw.cards.borough||0);assert.equal(a.state.xp,raw.xp);
 assert.equal(a.state.run.eventId,'duel-club');assert.equal(a.quote('duel-club').fee,0);
 assert.equal(mission(a).kind,'event');
});
test('invitation pays once for a completed race, including a race crossing midnight',()=>{
 let day=23001;
 const st=storage(), l=new League(st,{today:()=>day});
 const inv=l.calendar().invitation;
 l.markInvitation();assert.equal(l.calendar().invitation.seen,true);
 assert.throws(()=>quick(l,{invitationDay:day,trackId:'no'}));
 assert.throws(()=>quick(l,{invitationDay:day,mode:'practice',trackId:inv.trackId}));
 const accept=()=>quick(l,{invitationDay:inv.day,trackId:inv.trackId});
 const abandoned=accept();
 assert.equal(l.settle(abandoned.id,{complete:false}),null);
 assert.equal(l.calendar().invitation.completed,false);
 const a=accept();day++;
 const r=finish(l,a);assert.equal(r.eventBonus,100);assert.equal(r.net,240);
 assert.equal(l.settle(a.id,{complete:true,position:1,lapTimes:[21]}),null);
 assert.throws(accept);assert.equal(l.calendar().invitation.completed,false);
 const second=l.calendar().invitation;
 assert.notEqual(second.trackId,inv.trackId);
 finish(l,quick(l,{invitationDay:day,trackId:second.trackId}));
 assert.equal(l.calendar().invitation.completed,true);
 assert.throws(()=>quick(l,{invitationDay:day,trackId:second.trackId}));
 assert.equal(finish(l,quick(l)).eventBonus,0);
 assert.equal(new League(st,{today:()=>day}).calendar().invitation.completed,true);
});
test('insufficient balance and a paid active event always have a way forward',()=>{
 const l=fresh();l.transaction(s=>{s.credits=0;s.owned.push('borough');});
 assert.equal(mission(l).kind,'quick');
 finish(l,quick(l));assert.equal(mission(l).kind,'duel');
 l.begin('duel-club','coda');assert.equal(mission(l).kind,'event');assert.equal(mission(l).fee,0);
});
test('full collection receives currency instead of duplicate cars',()=>{
 const l=fresh();l.transaction(s=>{s.owned=VEHICLES.map(v=>v.id);s.mastery.club=40;s.calendar.visits=6;});
 assert.equal(trophyPrize(l.state,LEAGUES[0]).gift,null);
 assert.equal(l.claimTrophy('club').credits,200);
 assert.equal(calendarFor(l.state).reward.credits,800);
 assert.equal(l.claimDaily(l.today()).credits,800);
});
test('icons are local and animation accepts a missing DOM in reduced environments',()=>{
 for(const name of ['gift','invite','coin','cup','crown','bolt','garage','card','star','flag','check','lock']){
   assert.match(emblem(name),new RegExp('prl-mark-'+name));
 }
 assert.doesNotMatch(emblem('<script>'),/<script>/);
 const cancel=animateReward(null);cancel();cancel();
});
test('guided campaign reaches all nine leagues solely via offered actions, with no manual grants',()=>{
 const l=fresh(), seen=new Set();
 for(let i=0;i<2000;i++){
  const m=mission(l);seen.add(m.level.id);
  if(m.kind==='trials')break;
  if(m.kind==='unlock')l.unlock(m.ref);
  else if(m.kind==='trophy')l.claimTrophy(m.ref);
  else if(m.kind==='quick'||m.kind==='collect')finish(l,quick(l));
  else{
   const e=l.event(m.ref);
   const driver=l.state.run?.vehicleId||l.state.owned.find(id=>eligibleScore(l.state,VEHICLES.find(v=>v.id===id),e.category))||e.stock||e.loaner;
   assert.ok(driver,e.name);
   finish(l,l.begin(e.id,driver));
  }
  assert.ok(l.state.credits>=0);
 }
 assert.deepEqual([...seen],LEAGUES.map(l=>l.id));
 assert.equal(mission(l).kind,'trials');
 assert.equal(l.state.mastery.bund,200);
});

test('the license screen leaves mission choices and rewards to Carrera',()=>{
 const league=fresh();
 const route=()=>renderLeague({league,page:'license'});
 assert.match(route(),/Estás aquí[\s\S]*Aficionado 1/);
 assert.match(renderDriverHome(league,{}),/data-league-page="license"/);
 for(let i=0;i<3;i++)finish(league,quick(league),4);
 assert.match(route(),/Estás aquí[\s\S]*Aficionado 2/);
 fundDeck(league);assert.equal(mission(league).kind,'unlock');
 const receipt=league.unlock('borough');
 assert.match(giftContents(league,receipt,mission(league)),/Borough/);
 assert.equal(mission(league).ref,'duel-club');
});

test('portrait car sheet has one back action in the header and reflects only received cards',()=>{
 const league=fresh();
 const sheet=()=>renderLeague({league,page:'collection',selection:'car:borough'});
 league.transaction(s=>{s.cards.borough=1;});
 const before=sheet();
 assert.equal((before.match(/data-league-back/g)||[]).length,1);
 assert.match(before,/<header[^>]*>[\s\S]*data-league-back[\s\S]*<\/header>/);
 assert.match(before,/239 cartas pendientes/);
 league.transaction(s=>{league.addCards(s,'borough',2,[]);});
 assert.match(sheet(),/237 cartas pendientes/);
});
