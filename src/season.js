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
      if(reward.cards)league.addCards(s,'coda',reward.cards,cards);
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
export const pack={cost:120,cards:4};
export function buyPack(league,expectedDay){
  const day=league.today();
  if(day!==expectedDay||league.state.packDay>=day||usefulCardsLeft(league.state,'coda')<pack.cards)
    throw Error('Oferta no disponible.');
  if(league.state.credits<pack.cost)throw Error('Créditos insuficientes.');
  return league.transaction(s=>{
    const cards=[];
    s.packDay=day;
    s.credits-=pack.cost;
    league.addCards(s,'coda',pack.cards,cards);
    return league.receipt(s,{id:'pack-'+day,type:'pack',credits:-pack.cost,cards,balanceAfter:s.credits});
  });
}

export const packExtras={neon:'Neón',flame:'Llamarada',wing:'Alerón',turbo:'Turbo'};
export const cardPacks=[
  {id:'small',name:'Small Pack',cost:150,models:1,each:4},
  {id:'medium',name:'Medium Pack',cost:450,models:2,each:7},
  {id:'big',name:'Big Pack',cost:900,models:3,each:10},
  {id:'super',name:'Superpack',cost:1600,models:4,each:15},
  {id:'vip',name:'VIP Pack',cost:3000,models:5,each:24},
  {id:'asphalt',name:'Asphalt Pack',cost:380,models:1,each:10,theme:'Roadster o deportivo'},
  {id:'rally',name:'Rally Pack',cost:680,models:2,each:10,theme:'Rally y todoterreno'},
  {id:'exotic',name:'Exotic Pack',cost:1250,models:1,each:20,theme:'Solo coches icónicos'},
  {id:'cosmetics',name:'Cosmetics Pack',cost:12,currency:'gems',models:0,each:0,theme:'Neón + llamarada',extras:['neon','flame']},
  {id:'tuning',name:'Tuning Pack',cost:400,models:1,each:8,theme:'Alerón + turbo visual',extras:['wing','turbo']}
];

// The same body can have a different save key. Never infer disciplines
// from translated marketing copy or a retired profile name.
const rallyModels=new Set(['borough','apex','delta','stratos','turbine']);
function matchesPack(league,id,offer){
  if(offer.id==='tuning')return league.owns(id);
  if(offer.id==='exotic')return acquisition(id).band==='icon';
  if(offer.id==='asphalt'||offer.id==='rally'){
    const car=VEHICLES.find(v=>v.id===id);
    if(!car)return false;
    const category=garageClass(car);
    const rally=category==='Offroad'||rallyModels.has(car.model);
    return offer.id==='rally'?rally:!rally&&(category==='Sports'||category==='Supersports');
  }
  return true;
}

// A full stack must be useful, including the cards still needed to unlock the car.
export function packPool(league,offer){
  if(!offer.models)return [];
  const s=league.state;
  return Object.values(groups).flat().filter(id=>{
    if(!league.available(id)||!matchesPack(league,id,offer))return false;
    return usefulCardsLeft(s,id)>=offer.each;
  });
}

export function packQuote(league,offer){
  const pool=packPool(league,offer),currency=offer.currency||'credits';
  const unit=currency==='gems'?'gemas':'CR';
  const short=offer.cost-league.state[currency];
  const pending=offer.extras?.some(k=>league.state.packItems?.[k]===true);
  const reason=pending?'Usa antes tus piezas en el taller':pool.length<offer.models?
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
    const cards=[];
    for(let i=0;i<offer.models;i++){
      const [car]=pool.splice(Math.floor(Math.random()*pool.length),1);
      league.addCards(s,car,offer.each,cards);
    }
    if(offer.extras){
      s.packItems??={};
      for(const key of offer.extras)s.packItems[key]=true;
    }
    s[currency]-=offer.cost;
    return league.receipt(s,{id:'cards-'+(revision+1),type:'pack',pack:offer.name,
      cards,extras:offer.extras||[],credits:0,gems:0,[currency]:-offer.cost,
      balanceAfter:s.credits,gemsAfter:s.gems});
  });
  if(!league.saved){
    league.state=prior;
    league.saved=true;
    throw Error('Compra cancelada. No se ha podido guardar.');
  }
  return receipt;
}
