/**
 * Run with node docs/economy/first-week.mjs [--compare] [--strict] [--short] [profile indexes].
 * --strict starts only with 45 seconds left and closes the app at the deadline.
 * --short takes the short rally if offered and parks long Open heats on visits
 * under 90 seconds. Example: node docs/economy/first-week.mjs --strict --short 0 5
 * One JSON line per synthetic profile. D0 is the first session, D7 the
 * seventh return window. Session budgets and choices are design assumptions.
 * No network, telemetry uploads, advertising or real-money purchases.
 */
import {pathToFileURL} from 'node:url';
import {TestPilot} from '../../src/test-pilot.js';
import {RaceGuide,RivalDriver} from '../../src/race-driver.js';
import {RaceSession} from '../../src/race.js';
import {Circuit} from '../../src/circuit.js';
import {createDrive,LapTracker,scoringProgress} from '../../src/rally-drive.js';
import {FIXED_STEP as dt} from '../../src/timing.js';
import {playerCourses} from '../../src/course-roster.js';
import {resolvePlayground} from '../../src/playground.js';
// This historical comparison explicitly tests both pre-Founders starters.
import {legacyWelcome} from './legacy-welcome.mjs';
import {League} from '../../src/league.js';
import {VEHICLES} from '../../src/game-catalog.js';
import {carLevel} from '../../src/car-progression.js';
import {eligibleScore,fitsRange} from '../../src/vehicle-regulations.js';
import {playerVehicle,upgradedVehicle,collectionFinishes} from '../../src/economy-config.js';
import {welcomeAction,prepareWelcome} from '../../src/rally-welcome.js';
import {driverPlan,freeGrid} from '../../src/driver-journey.js';
import {weekRace,prepareWeekRace,routeStage} from '../../src/first-week.js';

// Eight budgets in minutes. A zero means no visit is scheduled. Spend is
// deliberately held at zero so a missing purchase cannot hide a dead end.
export const profiles=[
  ['Pausas de dos minutos',[2,2,2,2,2,2,2,2],'novice','free'],
  ['Tres trayectos',[4,0,0,4,0,0,0,4],'club','guide'],
  ['Aprende a su ritmo',[5,3,3,4,3,4,3,4],'novice','guide'],
  ['Regresa el domingo',[5,0,0,0,0,0,0,12],'club','free'],
  ['Turnos alternos',[7,0,8,0,7,0,8,0],'club','tune'],
  ['Un rally al día',[2,1,1,2,1,1,1,1],'club','guide'],
  ['Presupuesto ajustado',[6,5,4,4,4,4,5,5],'novice','free'],
  ['Taller en ratos libres',[6,5,4,4,4,4,5,5],'club','tune'],
  ['Debut en competición',[6,5,4,4,4,4,5,5],'novice','league'],
  ['Sigue las sugerencias',[6,5,4,4,4,4,5,5],'club','guide'],
  ['Colección sin riesgo',[7,6,6,6,6,6,6,6],'club','free'],
  ['Dos días de ausencia',[7,7,0,0,7,7,7,7],'novice','tune'],
  ['Superdeportivo prestado',[8,6,6,6,6,6,6,6],'club','loan'],
  ['Copa del fin de semana',[10,0,0,0,0,15,15,0],'expert','league'],
  ['Foco en ligas',[8,7,7,7,7,7,7,7],'club','league'],
  ['Personalización',[10,8,8,8,8,8,8,8],'expert','tune'],
  ['Sesión larga y vuelta',[22,0,0,0,0,0,0,12],'club','guide'],
  ['Sin reclamar regalos',[8,6,6,6,6,6,6,6],'novice','skip'],
  ['Contrincante experto',[12,10,10,10,10,10,10,10],'expert','league'],
  ['Maratón inicial',[40,0,0,0,0,0,0,0],'expert','guide']
];

const vehicle=id=>VEHICLES.find(v=>v.id===id);
const courses=playerCourses();
const cache=new Map();
const overhead=15;
function driveAttempt(a,skill){
  const key=[skill,a.eventId,a.welcome,a.weekRace,a.vehicleId,a.level,a.components,
    a.loan,a.trackId,a.seed,a.difficulty,a.startPosition,a.count,a.category,a.laps,a.mode].join('|');
  if(cache.has(key))return cache.get(key);
  const setup=a.welcome?prepareWelcome(a):a.weekRace?prepareWeekRace(a):
    resolvePlayground({...freeGrid(a.vehicleId,a.trackId),mode:a.mode,count:a.count,
      carCategory:a.category,laps:a.laps,difficulty:a.difficulty},courses);
  if(setup.error||setup.settings.vehicle.id!==a.vehicleId)throw Error(setup.error||key);
  const {track,vehicle:stock,raceRules:rules}=setup.settings;
  const car=playerVehicle(stock,a,()=>null),road=new Circuit(track);
  const pilot=new TestPilot(road);
  pilot.driver=new RivalDriver(()=>.5,0,skill,new RaceGuide(road));pilot.reset();
  const level=a.weekRace==='final'?1:Math.min(a.level,a.cap);
  const pool=rules.vehiclePool.map(v=>{
    const score=carLevel({levels:{[v.id]:level}},v);
    return upgradedVehicle(v,fitsRange(a.category,score)?level:1,a.cap);
  });
  const race=a.mode==='race'?new RaceSession(road,car,{...rules,vehiclePool:pool,seed:a.seed,
    leagueDuel:a.eventId.startsWith('duel-')}):null;
  const drive=race?.player.drive??createDrive(road,car);
  const clock=race?null:new LapTracker(0,track.pointToPoint);
  for(let t=0;t<600/dt;t++){
    const input=pilot.input(dt,drive,{race});
    if(race){
      if(!race.step(dt,input,'track','clear','normal'))continue;
    }else{
      drive.step(dt,input.steer,'track','clear','normal',input.brake,input.throttle??1);
      if(!clock.step(dt,scoringProgress(drive)))continue;
    }
    const racers=race?.standings().map(({id,isPlayer,finishTime})=>({id,isPlayer,finishTime}))??[];
    const result={complete:true,position:race?.position??1,racers,
      lapTimes:race?.player.tracker.lapTimes??[clock.last]};
    cache.set(key,result);
    return result;
  }
  throw Error('Tiempo de prueba agotado en '+key);
}

// Resolve only the actions offered by progression. Every session reopens
// the same local save, including an in-progress Open or licence cup.
export function playProfile(index,{distanceOnly=false,hardStop=false,chooseShort=false}={}){
  if(!Number.isInteger(index)||!profiles[index])throw Error('Perfil de prueba desconocido: '+index);
  const [name,minutes,skill,mode]=profiles[index];
  const starter=index%2?'borough':'fairwind';
  const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
  let day=0;
  const load=()=>legacyWelcome(storage,{today:()=>24000+day,welcome:true});
  let league=load();
  welcomeAction(league,starter);
  const sessions=[];
  const first={},log=[];
  function observe(){
    const s=league.state;
    if(s.credits<0||Object.values(s.cards).some(n=>n<0))throw Error('Saldo negativo');
    if(s.owned.length)first.car??=day;
    if(s.owned.length>=2)first.second??=day;
    if(league.level(starter)>1)first.engine??=day;
    if(s.firstWeek.best)first.final??=day;
    if(s.firstWeek.gold)first.gold??=day;
    if(routeStage(s).step===7)first.ready??=day;
  }
  function plan(){
    for(let guard=0;guard<35;guard++){
      observe();
      const s=league.state,w=s.welcome;
      if(!w.parked&&w.step!=='complete'){
        if(chooseShort&&w.paid&&['open2','open3'].includes(w.step)&&minutes[day]*60<90){
          welcomeAction(league,'home');continue;
        }
        if(['gift','done'].includes(w.step)){welcomeAction(league,'play');continue;}
        if(w.step==='upgrade'){league.fitComponent(starter,0,1);continue;}
        if(w.step==='invite'){
          if(mode==='loan'&&!w.challengeDone)return ()=>league.beginWelcome('challenge');
          if(!w.qualified&&mode!=='league')return ()=>league.beginWelcome('qualify');
          if(mode==='free'){welcomeAction(league,'home');continue;}
          return ()=>league.beginWelcome('enter');
        }
        return ()=>league.beginWelcome('play');
      }
      if(mode!=='skip'&&league.calendar().canClaim){league.claimDaily(league.today());continue;}
      const m=driverPlan(league);
      if(m.kind==='trophy'){league.claimTrophy(m.ref);continue;}
      if(m.kind==='unlock'){league.unlock(m.ref);continue;}
      if(m.kind==='target'){league.setFocus(m.ref);continue;}
      const shop=m.week?.options.find(o=>o.id==='shop');
      if(mode==='tune'&&shop&&!s.firstWeek.testCar){
        league.upgrade(shop.car);first.paidUpgrade??=day;continue;
      }
      const alternate=id=>m.week?.options.some(o=>o.id===id);
      const pick=m.kind==='week'?m.ref:null;
      const fast=chooseShort&&(m.week?.short?.id||m.week?.options.find(o=>o.short)?.id||
        (pick==='short'&&pick));
      const detour=mode==='free'&&(alternate('today')||alternate('sprint'));
      const featured=fast||(detour&&pick!=='final'?(alternate('today')?'today':'sprint'):pick);
      if(featured&&(fast||!(mode==='league'&&alternate('league')))){
        const {vehicleId,invitationDay}=weekRace(s,featured,league.calendar().invitation);
        return ()=>league.begin('quick',vehicleId,{weekRace:featured,invitationDay});
      }
      if(m.kind==='quick'||mode==='free'&&!s.run&&m.kind==='duel')
        return ()=>league.begin('quick',starter,freeGrid(starter));
      const id=m.kind==='week'?'duel-'+m.level.id:m.ref;
      const e=league.event(id);
      if(!e)throw Error('Sin carrera para '+m.kind);
      const car=s.run?.vehicleId||e.loaner||s.owned.find(k=>eligibleScore(s,vehicle(k),e.category))||e.stock;
      return ()=>league.begin(id,car);
    }
    throw Error('Bucle en la recomendación');
  }
  for(day=0;day<minutes.length;day++){
    if(!minutes[day])continue;
    league=load();
    if(league.readOnly)throw Error(league.error);
    const from=log.length;
    let elapsed=0,start=plan();
    const budget=minutes[day]*60;
    while(hardStop?elapsed+45<=budget:elapsed+overhead<budget){
      const a=start();
      const result=driveAttempt(a,skill);
      const seconds=result.lapTimes.reduce((sum,t)=>sum+t,0);
      if(hardStop&&elapsed+overhead+seconds>budget){
        // The forecast never reaches the wallet. The next day reopens the
        // save with its paid entry, but no position, points or finish reward.
        log.push({day,mode:a.welcome||a.weekRace||a.eventId,car:a.vehicleId,track:a.trackId,
          seconds:Math.round(budget-elapsed-overhead),fullSeconds:Math.round(seconds),
          interrupted:true,place:null,fee:a.debit||0,credits:league.state.credits,stage:routeStage(league.state).step});
        elapsed=budget;
        break;
      }
      const r=league.settle(a.id,result);
      if(!r)throw Error('Sin resultado para '+a.eventId);
      // Counterfactual in volatile test storage only. Keep the exact same
      // controls, calendar, car pool and economy but remove the day credit.
      if(distanceOnly&&league.state.firstWeek.headStart)league.transaction(s=>{s.firstWeek.headStart=0;});
      elapsed+=seconds+overhead;
      log.push({day,mode:a.welcome||a.weekRace||a.eventId,car:a.vehicleId,
        track:a.trackId,seconds:Math.round(seconds),place:result.position,fee:a.debit||0,
        credits:league.state.credits,stage:routeStage(league.state).step});
      start=plan();
    }
    const s=league.state;
    sessions.push({day,seconds:Math.round(elapsed),starts:log.length-from,finishes:collectionFinishes(s),
      stage:routeStage(s).step,cars:s.owned.length,credits:s.credits,league:s.opened.at(-1)});
  }
  return {index,name,minutes,mode,skill,starter,distanceOnly,hardStop,chooseShort,models:VEHICLES.length,first,sessions,log};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),compare=args.includes('--compare');
  const options={hardStop:args.includes('--strict'),chooseShort:args.includes('--short')};
  const subset=args.filter(v=>!['--compare','--strict','--short'].includes(v));
  const indexes=subset.length?subset.map(Number):profiles.map((_,i)=>i);
  for(const i of indexes){
    if(compare)console.log(JSON.stringify(playProfile(i,{...options,distanceOnly:true})));
    console.log(JSON.stringify(playProfile(i,options)));
  }
}
