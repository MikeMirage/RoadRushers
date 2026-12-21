/**
 * Run with node docs/economy/rally-journey.mjs. Synthetic results exercise
 * the real campaign and wallet. No save files, network, purchases or ads.
 */
import {pathToFileURL} from 'node:url';
import {League,LEAGUES} from '../../src/league.js';
import {VEHICLES} from '../../src/game-catalog.js';
import {eligibleScore} from '../../src/vehicle-regulations.js';
import {nextDrive,freeGrid} from '../../src/driver-journey.js';
import {welcomeAction,presentWelcomeGift} from '../../src/rally-welcome.js';

export const schedules=[
  {name:'Casual',races:3,days:[1,3,5]},
  {name:'Activo',races:8,days:[1,2,3,4,5,6,7]},
  {name:'Intensivo',races:16,days:[1,2,3,4,5,6,7]}
];
const checkpoints=[1,7,30,90,180,365];

// Historical planning curve for comparison only. The game uses model cards.
export function collectionPlan(schedule){
  const activeDaily=8,second=9,tenth=activeDaily*90,year=activeDaily*365;
  const yearCars=22;
  const exponent=Math.log((year-second)/(tenth-second))/Math.log((yearCars-2)/8);
  const finishes=VEHICLES.map((_,i)=>i===0?2:second+Math.round((tenth-second)*((i-1)/8)**exponent));
  const milestones=checkpoints.map(day=>{
    const weeks=Math.floor(day/7);
    const visits=weeks*schedule.days.length+schedule.days.filter(d=>d<=day%7).length;
    const races=visits*schedule.races;
    return {day,races,cars:finishes.filter(n=>n<=races).length};
  });
  return {finishes,exponent,milestones};
}

// Synthetic timestamps only establish finishing order. A fixed opponent
// order keeps the same cup position over all heats. No driving time estimate.
function finish(league,a,position){
  const racers=Array.from({length:a.count-1},(_,i)=>({id:'rival-'+i,isPlayer:false}));
  racers.splice(position-1,0,{id:'player',isPlayer:true});
  racers.forEach((r,i)=>r.finishTime=(31+i)*a.laps);
  const receipt=league.settle(a.id,{complete:true,racers,position,lapTimes:Array(a.laps).fill(30+position)});
  if(!receipt)throw Error('Unsettled race '+a.eventId);
}

export async function simulateJourney({schedule=schedules[1],starter='fairwind',daily=true,
  duels='LW',openPlace=3,recoveryPlace=3,days=365}={}){
  if(!/^[LW]+$/.test(duels)||![openPlace,recoveryPlace].every(p=>[1,2,3,4].includes(p)))throw RangeError('Invalid finish order');
  let day=1;
  const memory=new Map();
  const league=new League({getItem:key=>memory.get(key),setItem:(key,v)=>memory.set(key,v)},
    {today:()=>24000+day,welcome:true});
  welcomeAction(league,starter);
  const report={schedule:schedule.name,starter,daily,duels,openPlace,recoveryPlace,
    garage:[],leagues:[],checkpoints:[],end:null,formerRaceTargets:collectionPlan(schedule)};
  const totals={paid:0,recovery:0,loans:0,licenseHeats:0,visits:0,dailyCars:0,trophyCars:0,cardCars:0};
  const status=()=>{
    const s=league.state;
    const reserved=Object.values(s.reserve).reduce((n,c)=>n+c,0);
    return {day,races:s.stats.races,cars:s.owned.length,credits:s.credits,reserved,league:s.opened.at(-1),...totals};
  };
  function observe(){
    const s=league.state;
    if(s.credits<0)throw Error('Negative wallet');
    if(s.owned.length>report.garage.length)report.garage.push({...status(),model:s.owned.at(-1)});
    if(s.opened.length>report.leagues.length)report.leagues.push(status());
  }
  // Resolve all non-driving steps, including a reward collected immediately
  // after the day's last finish. Never pay for tomorrow's first race today.
  async function plan(){
    for(let guard=0;guard<60;guard++){
      observe();
      const w=league.state.welcome;
      if(w.step==='gift'){await presentWelcomeGift(league,()=>true);continue;}
      if(w.step==='upgrade'){league.fitComponent(w.starter,0,1);continue;}
      if(w.step==='done'){welcomeAction(league,'play');continue;}
      if(w.step!=='complete')return {kind:'welcome',step:w.step};
      if(daily&&league.calendar().canClaim){
        const reward=league.claimDaily(league.today());
        totals.visits++;
        if(reward.gift)totals.dailyCars++;
        continue;
      }
      // Keep racing at the selected cadence after winning the final trophy.
      if(!report.end&&league.state.claims['trophy-'+LEAGUES.at(-1).id])report.end=status();
      const m=nextDrive(league);
      if(m.kind==='trials')return null;
      if(m.kind==='unlock'){league.unlock(m.ref);totals.cardCars++;continue;}
      if(m.kind==='target'){league.setFocus(m.ref);continue;}
      if(m.kind==='trophy'){if(league.claimTrophy(m.ref).gift)totals.trophyCars++;continue;}
      // This simulated collector chooses the closest available model after
      // redeeming a set. The actual player can keep collecting upgrade cards.
      if(m.suggestion&&!league.state.run){league.setFocus(m.suggestion.id);continue;}
      return m;
    }
    throw Error('Recommendation loop');
  }
  function race(m){
    // Skip optional Woking and qualifying, fit the free first motor, finish
    // welcome and licence cups in third. The Open result is configurable.
    if(m.kind==='welcome'){
      const a=league.beginWelcome(m.step==='invite'?'enter':'play');
      finish(league,a,a.welcome==='duel'?1:a.welcome.startsWith('open')?openPlace:3);
      return;
    }
    const s=league.state;
    if(m.kind==='quick'){
      if(s.credits>=m.level.fee)throw Error('Unnecessary recovery');
      finish(league,league.begin('quick',starter,freeGrid(starter)),recoveryPlace);
      totals.recovery++;
      return;
    }
    if(!['duel','event'].includes(m.kind))throw Error('Unknown mission '+m.kind);
    const e=league.event(m.ref),id=s.run?.vehicleId||e.loaner||s.owned.find(id=>eligibleScore(s,VEHICLES.find(v=>v.id===id),e.category))||e.stock;
    const a=league.begin(m.ref,id);
    if(a.loan)totals.loans++;
    if(e.kind==='duel'){
      finish(league,a,duels[totals.paid%duels.length]==='W'?1:2);
      totals.paid++;
    }else{
      if(e.kind!=='cup')throw Error('Unexpected event '+m.ref);
      finish(league,a,3);
      totals.licenseHeats++;
    }
  }
  for(;day<=days;day++){
    if(schedule.days.includes(1+(day-1)%7)){
      let mission=await plan();
      for(let n=0;n<schedule.races&&mission;n++){
        race(mission);
        mission=await plan();
      }
    }
    if(checkpoints.includes(day)||day===days)report.checkpoints.push(status());
  }
  return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const results=[];
  for(const schedule of schedules)for(const daily of [false,true]){
    results.push(await simulateJourney({schedule,daily}));
  }
  console.log(JSON.stringify(results,null,2));
}
