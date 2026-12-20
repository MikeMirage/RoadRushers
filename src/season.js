// Local calendar, no clock or store entitlement inferred from the UI.
const duration=28;
export const rewards=[
  {races:1,cr:50,turbo:150},{races:2,cards:2,turbo:200},
  {races:4,cr:100,turbo:300},{races:7,cards:4,turbo:350},
  {races:10,cr:200,turbo:400},{races:15,cards:6,turbo:500},
  {races:21,cr:300,turbo:650},{races:30,cr:500,turbo:1000}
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
export function collect(league,index,expected){
  const day=league.today(),pass=season(league.state,day);
  const reward=Number.isInteger(index)&&rewards[index];
  if(pass.id!==expected||!reward||pass.races<reward.races||pass.claimed.includes(index))
    throw Error('Premio no disponible.');
  return league.transaction(s=>{
    s.season={id:pass.id,races:pass.races,claimed:[...pass.claimed,index]};
    const credits=reward.cr||0,cards=[];
    s.credits+=credits;
    if(reward.cards)league.addCards(s,'coda',reward.cards,cards);
    return league.receipt(s,{id:`pass-${pass.id}-${index}`,type:'pass',credits,cards,balanceAfter:s.credits});
  });
}
export const pack={cost:120,cards:4};
export function buyPack(league,expectedDay){
  const day=league.today();
  if(day!==expectedDay||league.state.packDay>=day||league.level('coda')>=5)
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
