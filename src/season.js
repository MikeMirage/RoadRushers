import {rollPack,supply,awardCards,types,dailyOffers,trade} from './dplus.js';
// Local calendar, no clock or store entitlement inferred from the UI.
import {groups,acquisition,usefulCardsLeft} from './economy-config.js';
import {VEHICLES} from './game-catalog.js';
import {garageClass} from './garage-order.js';
const duration=28;
export const rewards=[
  {races:1,cr:50,turbo:150},{races:2,cards:2,turbo:200},
  {races:4,gems:5,cr:100,turbo:300},{races:7,cards:4,turbo:350},
  {races:10,gems:10,cr:200,turbo:400},{races:15,cards:6,turbo:500},
  {races:21,cr:300,turbo:650},{races:30,gems:15,cr:500,turbo:1000}
];
export function season(state,day){
  const id=Math.floor(day/duration);
  const prior=state.season?.id===id?state.season:null;
  const races=Number.isSafeInteger(prior?.races)?Math.max(0,prior.races):0;
  const claimed=Array.isArray(prior?.claimed)?prior.claimed:[];
  return {id,races,claimed,days:(id+1)*duration-day};
}
export function recordFinish(state,day){
  const {id,races,claimed}=season(state,day);
  if(state.season?.id>id)return;
  state.season={id,races:races+1,claimed};
}
export function seasonProgress(state,day){
  const pass=season(state,day),max=rewards.at(-1).races;
  const due=rewards.flatMap((r,i)=>pass.races>=r.races&&!pass.claimed.includes(i)?[i]:[]);
  return {...pass,max,progress:Math.min(pass.races,max),due};
}
// Keep one receipt per milestone even when a player collects the entire row
// of available rewards. A stale tab or a failed write cannot claim half a set.
function claim(league,expected,index){
  const pass=seasonProgress(league.state,league.today());
  const ids=index===null?pass.due:[index];
  if(pass.id!==expected||!ids.length||ids.some(i=>!pass.due.includes(i)))
    throw Error('Premio no disponible.');
  return league.transaction(s=>{
    s.season={id:pass.id,races:pass.races,claimed:[...pass.claimed,...ids]};
    return ids.map(i=>{
      const reward=rewards[i],credits=reward.cr||0,gems=reward.gems||0,cards=[];
      s.gems+=gems;
      s.credits+=credits;
      if(reward.cards)awardCards(s,reward.cards,cards,league.random);
      return league.receipt(s,{id:`pass-${pass.id}-${i}`,type:'pass',credits,gems,gemsAfter:s.gems,cards,balanceAfter:s.credits});
    });
  });
}
export function collect(league,index,expected){
  if(!Number.isInteger(index))throw Error('Premio no disponible.');
  return claim(league,expected,index)[0];
}
export function collectSeason(league,expected){
  const receipts=claim(league,expected,null);
  return {credits:receipts.reduce((v,r)=>v+r.credits,0),gems:receipts.reduce((v,r)=>v+r.gems,0),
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
    (offer.id==='exotic'?'Necesitas un icónico disponible':'Sin suficientes coches compatibles'):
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
