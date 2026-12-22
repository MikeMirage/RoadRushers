import profiles from './lab-profiles.json' with {type:'json'};
import {League,EVENTS,refreshUnlocks} from './league.js';
import {VEHICLES} from './game-catalog.js';
import {eligibleScore} from './vehicle-regulations.js';
import {canEnterEvent} from './pilot-license.js';
import {driverRank} from './driver-rank.js';
import {welcomeAction} from './rally-welcome.js';
import {missions} from './club-calendar.js';
import {cardPacks,seasonProgress,collectSeason,openCardPack,buyMarket,marketOffers} from './season.js';
import {prices} from './dplus-catalog.js';
import {rollPack,supply} from './dplus.js';
import {tuneProgress,tuneOnce} from './lab-workshop.js';
import {isMaxed} from './car-progression.js';
export {profiles};
const models=new Map(VEHICLES.map(v=>[v.id,v]));
export function random(seed){
 let x=seed>>>0;
 return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
}
// Same begin/settle, FTUE, season and store logic. Only skip persistence & cloning in the sandbox.
class Trial extends League{
 transaction(fn){
  const result=fn(this.state);refreshUnlocks(this.state);this.state.revision++;return result;
 }
 receipt(s,r){return r;}
}
const checkpoints=[1,3,7,14,20,30,45,60,90,120,150,180,210,240,270,300,330,365];
const cups=EVENTS.filter(e=>e.kind==='cup'),tours=EVENTS.filter(e=>e.kind==='tournament');
function chooseRace(l,p,game,day){
 const s=l.state,w=s.welcome,car=s.owned[0];
 if(w.step!=='complete')return l.beginWelcome(w.step==='invite'?'enter':'play');
 let id=s.run?.eventId;
 if(!id){
  const u=game(),duel=['duelo','arriesga'].includes(p.mode)?.55:.16;
  if(u<duel)id='duel-'+s.opened.at(-1);
  else if(u<duel+(p.mode==='copas'||p.mode==='torneo'?.58:.19)){
   const pool=p.mode==='torneo'||game()<.25?tours:cups;
   const eligible=pool.filter(e=>canEnterEvent(s,e)&&s.credits>=e.fee);
   id=(eligible.find(e=>e.gift&&!s.claims['contract-'+e.gift])||eligible.at(-1))?.id;
  }else if(game()<.68){
   const mission=missions(s,day).rows.find(row=>!row.done);
   if(mission)return l.begin('quick',car,{mission:mission.key});
  }
 }
 if(id&&s.credits>=l.quote(id).fee){
  const e=l.event(id);
  const v=s.run?.vehicleId||e.loaner||s.owned.find(key=>eligibleScore(s,models.get(key),e.category));
  if(v&&eligibleScore(e.loaner?null:s,models.get(v),e.category))return l.begin(id,v);
 }
 return l.begin('quick',car);
}
function report(a,win,game){
 const place=win?1:2+Math.floor(game()*(a.count-1));
 const racers=Array.from({length:a.count-1},(_,i)=>({id:'rival-'+i,isPlayer:false}));
 racers.splice(place-1,0,{id:'player',isPlayer:true});
 racers.forEach((v,i)=>v.finishTime=30+i);
 return {complete:true,position:place,lapTimes:Array(a.laps).fill(30),racers};
}
// Lab hypothesis, not telemetry. Workshop value is a proxy for preparation.
// A Club cap allows only part of the advantage. Loaners stay stock.
export function winChance(state,attempt,skill,races,tier){
 const base=.30+.46*skill+.09*(1-Math.exp(-races/150))-.008*tier;
 const cap=Math.max(0,Math.min(1,((attempt.cap??5)-1)/4));
 const preparation=attempt.loan?0:tuneProgress(state,attempt.vehicleId)*cap;
 return Math.min(.88,base+.05*preparation);
}
export function simulate(index,{days=365,seed=421,pass=false}={}){
 const p=profiles[index],base=seed+index*901;
 const schedule=random(base),game=random(base+132),interest=random(base+1019),premium=random(base+312);
 const taste=random(base+1505),goals=new Map();
 const samples=[],tiers=[],log={inflow:0,fees:0,cars:0,tune:0,market:0,packs:0};
 let day=1,races=0,loans=0,boxes=0,free=0,first=0,passes=0,lastTier=-1,seasonPoints=0;
 const l=new Trial({getItem:()=>null,setItem(){}},{today:()=>day,welcome:true});
 const s=l.state;l.random=random(base+721);
 if(index%2)welcomeAction(l,'borough');
 const snap=()=>{
  const garage=s.owned.map(id=>({id,progress:tuneProgress(s,id),max:isMaxed(s,id)}));
  const max=garage.filter(v=>v.max).length,mid=garage.filter(v=>!v.max&&v.progress>=.5).length;
  const stock=garage.filter(v=>v.progress===0).length;
  const ready=prices.filter(v=>!s.owned.includes(v.id)&&s.cards[v.id]>=v.cards).length;
  const active=supply(s).active.length;
  const bank=log.inflow-log.fees-log.cars-log.tune-log.market-log.packs;
  if(bank!==s.credits||bank<0||s.gems<0||Object.values(s.cards).some(v=>v<0)||new Set(s.owned).size!==garage.length||active>supply(s).limit)
   throw Error(p.name+' · D'+day+' · Descuadre de saldos '+bank+' / '+s.credits+' · activos '+active);
  const row={day,races,loans,xp:s.xp,rank:driverRank(s.xp).rank.title,owned:garage.length,max,mid,stock,low:garage.length-max-mid-stock,ready,active,cr:s.credits,gems:s.gems,boxes,passes,first,free,...log};
  samples.push(row);
  return garage;
 };
 let garage;
 for(day=1;day<=days;day++){
  if((day-1)%20===0)seasonPoints=0;
  let today=0;
  const slots=day===1?1:p.days.includes((day-1)%7+1)?p.slots:0;
  for(let slot=0;slot<slots;slot++){
   if(day>1&&schedule()>p.presence)continue;
   let losses=0;
   const n=Math.max(1,Math.floor((p.minutes*60*(.85+.30*schedule())-25)/120));
   for(let j=0;j<n&&(p.mode!=='pase'||j<2);j++){
    const rank=driverRank(s.xp).rank;
    if(lastTier!==rank.tier){lastTier=rank.tier;tiers.push({day,rank:rank.title,cr:s.credits,...log});}
    let before=s.credits;
    const a=chooseRace(l,p,game,day);
    log.fees+=before-s.credits;before=s.credits;
    const win=game()<winChance(s,a,p.skill,races,rank.tier);
    const result=l.settle(a.id,report(a,win,game));
    if(!result)throw Error('Resultado inválido '+a.eventId);
    races++;loans+=Number(!!a.loan);today++;boxes+=Number(!!result.pack);
    if(a.eventId==='quick'&&!a.mission)free++;
    if(s.welcome.step==='gift'||s.welcome.step==='done')welcomeAction(l,'play');
    if(s.welcome.step==='upgrade')l.fitComponent(s.welcome.starter,0,1);
    if(s.welcome.step==='complete'){
     if(l.calendar().canClaim)l.claimDaily(day);
     const m=missions(s,day);
     if(m.ready){l.claimMissions(m.day,m.batch);boxes++;}
     const season=seasonProgress(s,day);
     if(season.due.length)collectSeason(l,season.id);
     // Hypothesis only. No entitlement or payment in game.
     if(pass&&a.eligible&&!a.qualifying){
      seasonPoints++;
      if(seasonPoints===1)passes++;
      if([10,30,40,60,70,90,100,150].includes(seasonPoints)){
       const t=seasonPoints===150?3:seasonPoints%30===0?2:1;
       rollPack(s,t,premium);boxes++;
       if(t===1)s.credits+=Math.min(10000,[12,15,19,24,30,39,48,60,74,90,109,132][rank.tier]*90);
      }
     }
    }
    log.inflow+=s.credits-before;
    if(a.count===2){losses=win?0:losses+1;if(losses>=p.lossLimit)break;}
   }
  }
  if(today&&s.welcome.step==='complete'){
   const reserve=Math.max(l.event('duel-'+s.opened.at(-1)).fee*p.reserve,s.run&&!s.run.paid?l.event(s.run.eventId).fee:0);
   const ready=prices.filter(v=>!s.owned.includes(v.id)&&s.cards[v.id]>=v.cards).sort((a,b)=>a.cr-b.cr);
   for(const v of ready)if(s.credits>=v.cr+reserve){l.unlock(v.id);log.cars+=v.cr;if(!first)first=day;}
   if(interest()<.15+p.shopping*.09){
    const o=marketOffers(l).find(v=>!v.bought&&v.cost+reserve<s.credits);
    if(o){buyMarket(l,o.id,s.revision);log.market+=o.cost;}
   }
   for(const [i,id] of s.owned.entries()){
    if(id===s.run?.vehicleId)continue;
    if(!goals.has(id)){
     const u=taste(),enthusiast=p.mode==='taller'||p.mode==='duelo';
     goals.set(id,i===0||u<(enthusiast?.4:.15)?1:u<.45?.5:u<.63?.1:0);
    }
    const target=goals.get(id);
    for(let k=0;k<4&&target>0&&tuneProgress(s,id)<target;k++){
     const cost=tuneOnce(s,id,s.credits-reserve);if(!cost)break;
     log.tune+=cost;
    }
   }
   if(s.credits>reserve+500&&interest()<.16*(1+p.shopping)){
    const spend=(s.credits-reserve)*(.06+p.shopping*.025);
    const offer=cardPacks.filter(v=>v.tier!=null&&v.cost<=Math.max(spend,150)).at(-1);
    const drop=openCardPack(l,offer.id,s.revision);
    log.inflow+=drop.bonusCR;log.packs+=drop.bonusCR-drop.credits;boxes++;
   }
  }
  if(checkpoints.includes(day)||day===days)garage=snap();
 }
 return {name:p.name,pass,samples,tiers,garage,final:samples.at(-1)};
}
