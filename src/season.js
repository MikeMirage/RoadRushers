import {rollPack,supply,awardCards,types,dailyOffers,trade} from './dplus.js';
import {localDay,deliverCar} from './club-calendar.js';
import {usefulCardsLeft} from './economy-config.js';
const duration=28;
export const rewards=[
  {races:1,cr:50,turbo:150},{races:2,cards:2,turbo:200},
  {races:4,gems:5,cr:100,turbo:300},{races:7,cards:4,turbo:350},
  {races:10,gems:10,cr:200,turbo:400},{races:15,cards:6,turbo:500},
  {races:21,cr:300,turbo:650},{races:30,gems:15,cr:500,turbo:1000}
];
// The last 28-day pass is still readable until launch. Civil day IDs are
// independent of the device zone and do not change the local daily calendar.
const madrid=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',year:'numeric',month:'numeric',day:'numeric'});
export function seasonDayMadrid(date=new Date()){
  const fields={};
  for(const {type,value} of madrid.formatToParts(date))if(type!=='literal')fields[type]=Number(value);
  return Date.UTC(fields.year,fields.month-1,fields.day)/86400000;
}
// Tests, replays and Economy Lab inject their own civil-day clock.
export const seasonDay=league=>league.today===localDay?seasonDayMadrid():league.today();
export const leagueSeason=league=>seasonProgress(league.state,seasonDay(league));
const launch=Date.UTC(2026,11,25)/86400000,span=20;
const lastLegacyId=Math.floor((launch-1)/duration);
const targets=[1,3,7,10,20,30,45,60];
// Turbo amounts are a preview only. Nothing here creates a paid entitlement.
function edition(title,theme,items){
  const premium=[300,500,700,1000,1500,2000,3000,5000];
  return {title,theme,rewards:items.map((item,i)=>Object.freeze({races:targets[i],turbo:premium[i],...item}))};
}
const editions=[
  edition('Aurora Boreal','norway',[
    {cr:250},{pack:0},{gems:10,cr:500},{cards:12},{pack:0,gems:10},
    {cr:1500,gems:15},{pack:1},{gift:'delta',gems:25}
  ]),
  edition('Noches de Fuji','fuji',[
    {cr:300},{pack:0},{cards:12},{cr:750,gems:10},{pack:1,gems:15},
    {cr:2000,gems:15},{cards:30},{pack:2,cr:3500,gems:30}
  ]),
  edition('Fiebre Tropical','brasil',[
    {cr:350},{pack:0},{gems:15,cr:800},{cards:16},{cr:1600,gems:15},
    {pack:1,gems:20},{cr:2500},{pack:2,cr:4000,gems:30}
  ])
];
const closeDay=launch+span*editions.length;
function calendar(day){
  if(day<launch){
    const id=Math.floor(day/duration),endDay=Math.min(launch,(id+1)*duration);
    return {id,status:'legacy',number:0,title:'Season Pass',theme:'legacy',startDay:id*duration,endDay,rewards};
  }
  const i=Math.min(editions.length-1,Math.floor((day-launch)/span));
  const startDay=launch+i*span;
  return {...editions[i],id:startDay,number:i+1,status:day<closeDay?'live':'ended',startDay,endDay:startDay+span};
}
export function season(state,day){
  const meta=calendar(day),saved=state.season;
  const carry=meta.number===1&&saved?.id===lastLegacyId;
  const prior=carry||saved?.id===meta.id?saved:null;
  const races=Number.isSafeInteger(prior?.races)?Math.max(0,prior.races):0;
  // Never pre-claim the new 45/60 milestones from the old 30-race pass.
  const ceiling=carry?Math.min(races,rewards.at(-1).races):races;
  const claimed=Array.isArray(prior?.claimed)?[...new Set(prior.claimed.filter(i=>
    Number.isInteger(i)&&i>=0&&meta.rewards[i]?.races<=ceiling))]:[];
  const closed=meta.status==='ended'||saved?.id>meta.id;
  const rows=meta.rewards.map(r=>{
    if(!r.gift||prior?.awardedCar===r.gift||!state.owned?.includes(r.gift))return r;
    const {gift,...row}=r;
    return {...row,cr:12000};
  });
  return {...meta,rewards:rows,races,claimed,days:Math.max(0,meta.endDay-day),closed};
}
function writePass(s,pass,races,claimed){
  const current=s.season?.id===pass.id?s.season:{};
  if(pass.number===1&&s.season?.id===lastLegacyId)s.previousSeason=s.season;
  s.season={...current,id:pass.id,races,claimed};
}
export function recordFinish(state,day){
  const pass=season(state,day);
  if(!pass.closed)writePass(state,pass,pass.races+1,pass.claimed);
}
export function seasonProgress(state,day){
  const pass=season(state,day),max=pass.rewards.at(-1).races;
  const due=pass.closed?[]:pass.rewards.flatMap((r,i)=>pass.races>=r.races&&!pass.claimed.includes(i)?[i]:[]);
  return {...pass,max,progress:Math.min(pass.races,max),due};
}
function grant(league,s,pass,i){
  const reward=pass.rewards[i],cards=[],packs=[];
  const creditsBefore=s.credits,gemsBefore=s.gems;
  s.credits+=reward.cr||0;
  s.gems+=reward.gems||0;
  if(reward.cards)awardCards(s,reward.cards,cards,league.random);
  if(reward.pack!=null){
    // rollPack credits its own bonuses. Use wallet deltas for the receipt.
    const drop=rollPack(s,reward.pack,league.random);
    cards.push(...drop.cards);
    packs.push(drop.pack);
  }
  if(reward.gift){deliverCar(s,reward.gift);s.season.awardedCar=reward.gift;}
  return league.receipt(s,{id:`pass-${pass.id}-${i}`,type:'pass',credits:s.credits-creditsBefore,
    gems:s.gems-gemsBefore,gemsAfter:s.gems,cards,packs,...(reward.gift?{gift:reward.gift}:{}),balanceAfter:s.credits});
}
function claim(league,expected,index){
  return league.transaction(s=>{
    const pass=seasonProgress(s,seasonDay(league));
    const ids=index===null?pass.due:[index];
    if(pass.id!==expected||!ids.length||ids.some(i=>!pass.due.includes(i)))
      throw Error('Premio no disponible.');
    writePass(s,pass,pass.races,[...pass.claimed,...ids]);
    return ids.map(i=>grant(league,s,pass,i));
  },{purchase:true});
}
export function collect(league,index,expected){
  if(!Number.isInteger(index))throw Error('Premio no disponible.');
  return claim(league,expected,index)[0];
}
export function collectSeason(league,expected){
  const receipts=claim(league,expected,null);
  return {credits:receipts.reduce((v,r)=>v+r.credits,0),gems:receipts.reduce((v,r)=>v+r.gems,0),
    packs:receipts.flatMap(r=>r.packs),gift:receipts.find(r=>r.gift)?.gift,
    cards:receipts.flatMap(r=>r.cards),balanceAfter:league.state.credits,gemsAfter:league.state.gems};
}
export function marketOffers(league){return dailyOffers(league.state,league.today());}
export function buyMarket(league,id,revision,day=league.today()){
 if(league.state.revision!==revision||day!==league.today())throw Error('Revisa la oferta de nuevo.');
 return league.transaction(s=>{
  const result=trade(s,id,day);
  return league.receipt(s,{type:'market',id:'market-'+day+'-'+id,...result,balanceAfter:s.credits});
 },{purchase:true});
}

export const packExtras={neon:'Neón',flame:'Llamarada',wing:'Alerón',turbo:'Turbo'};
export const cardPacks=[
 ...['small','medium','big','super'].map((id,tier)=>({id,tier,name:types[tier],cost:[150,650,2200,6500][tier],models:[3,4,6,9][tier],each:0})),
 {id:'cosmetics',name:'Cosmetics Pack',cost:12,currency:'gems',models:0,each:0,theme:'Neón + llamarada',extras:['neon','flame']},
];
export function packPool(league,offer){
 if(!offer.models)return [];
 const s=league.state,{owned,active,fresh}=supply(s);
 return offer.tier==null?owned.filter(id=>usefulCardsLeft(s,id)>=offer.each):[...owned,...active,...fresh];
}
export function packQuote(league,offer){
  const pool=packPool(league,offer),currency=offer.currency||'credits';
  const unit=currency==='gems'?'gemas':'CR';
  const short=offer.cost-league.state[currency];
  const pending=offer.extras?.some(k=>league.state.packItems?.[k]===true);
  const reason=pending?'Usa antes tus piezas en el taller':pool.length<Number(offer.models>0)?
    'Sin cartas útiles disponibles':
    short>0?'Faltan '+short+' '+unit:'';
  return {pool,currency,reason,price:offer.cost+' '+unit};
}

export function openCardPack(league,id,revision){
  const offer=cardPacks.find(p=>p.id===id),prior=league.state;
  if(!offer||prior.revision!==revision)throw Error('Revisa la oferta de nuevo.');
  if(!league.saved||league.readOnly)throw Error('No se puede guardar la compra.');
  const {pool,currency,reason}=packQuote(league,offer);
  if(reason)throw Error(reason);
  const receipt=league.transaction(s=>{
    const drop=offer.tier==null?{cards:[],bonusCR:0,bonusGems:0}:rollPack(s,offer.tier,league.random);
    const {cards,bonusCR,bonusGems}=drop;
    if(offer.tier==null)for(let i=0;i<offer.models;i++){
      const [car]=pool.splice(Math.floor(Math.random()*pool.length),1);
      league.addCards(s,car,offer.each,cards);
    }
    if(offer.extras){
      s.packItems??={};
      for(const key of offer.extras)s.packItems[key]=true;
    }
    s[currency]-=offer.cost;
    return league.receipt(s,{id:'cards-'+(revision+1),type:'pack',pack:offer.name,
      cards,extras:offer.extras||[],bonusCR,bonusGems,
      credits:bonusCR-(currency==='credits'?offer.cost:0),gems:bonusGems-(currency==='gems'?offer.cost:0),
      balanceAfter:s.credits,gemsAfter:s.gems});
  },{purchase:true});
  return receipt;
}
