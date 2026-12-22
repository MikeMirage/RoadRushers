import {prices,dplusPrice} from './dplus-catalog.js';
import {discoveryWindow,usefulCardsLeft} from './economy-config.js';
import {deliverCar} from './club-calendar.js';

// Shared by the game and isolated lab workers. No storage, clock or implicit player targeting.
import {rules} from './dplus-settings.js';
export const odds=[[40,28,18,9,4,.9,.1],[20,25,25,17,9,3.5,.5],[5,10,20,25,23,14,3],[0,0,5,15,30,35,15]];
export const discoveries=[.023,.045,.065,.1];
export const types=['Estándar','Premium','Élite','Legendario'];
const grade=id=>[240,280,320,360,400,460,Infinity].findIndex(x=>dplusPrice(id).score<x);
export function acquire(s,id){
 const {cards,cr}=dplusPrice(id);
 if(s.owned.includes(id))throw Error('Ya tienes este coche');
 if(!(s.cards[id]>=cards))throw Error('Faltan cartas para desbloquear');
 if(s.credits<cr)throw Error('Faltan '+(cr-s.credits)+' CR');
 s.credits-=cr;s.cards[id]-=cards;deliverCar(s,id);
 return cr;
}
export function supply(s){
 const {ids,limit,tier}=discoveryWindow(s);
 const active=[],fresh=[],owned=s.owned.filter(id=>usefulCardsLeft(s,id)>0);
 for(const {id,cards} of prices){
  if(s.owned.includes(id))continue;
  if(s.cards[id]>0){if(s.cards[id]<cards)active.push(id);}
  else if(ids.includes(id))fresh.push(id);
 }
 return {owned,active,fresh:active.length<limit?fresh:[],limit,tier};
}
function give(s,id,n,out){
 const count=Math.min(n,usefulCardsLeft(s,id));
 if(!count)return 0;
 const discovered=!s.cards[id]&&!s.owned.includes(id);
 s.cards[id]=(s.cards[id]||0)+count;
 out.push({id,count,discovered,ready:!s.owned.includes(id)&&s.cards[id]>=dplusPrice(id).cards});
 return count;
}
const sample=(a,r)=>a[Math.floor(r()*a.length)];
export function awardCards(s,n,out,r=Math.random){
 const {owned,active,fresh}=supply(s);
 const pool=owned.concat(active);
 if(!pool.length&&fresh.length)pool.push(sample(fresh,r));
 while(n>0&&pool.length){
  const [id]=pool.splice(Math.floor(r()*pool.length),1);
  n-=give(s,id,n,out);
 }
 if(n){s.reserve??={};s.reserve.series=(s.reserve.series||0)+n;out.push({reserve:'series',count:n});}
}
function choose(pool,cl,r){
 if(!pool.length)return;
 let best=8,picks=[];
 for(const id of pool){
  const diff=(cl+7-grade(id))%7;
  if(diff<best){best=diff;picks=[];}
  if(diff===best)picks.push(id);
 }
 return sample(picks,r);
}
export function rollPack(s,t=0,r=Math.random){
 const cards=[],{owned,active,fresh,tier}=supply(s);
 // First paid acquisition should be reachable alongside the starter's more expensive rival.
 const intro=s.welcome?.step==='complete'&&s.owned.length===1&&!prices.some(v=>v.cards<=32&&s.cards[v.id]>0);
 const lines=[3,4,6,9][t]+Number(r()<[.10,.20,.35,.50][t]);
 let discover=fresh.length&&(active.length+s.owned.length<3||r()<discoveries[t]*rules.discovery||!owned.length&&!active.length);
 for(let i=0;i<lines;i++){
  let cl=0,u=r()*100;
  while(cl<6&&u>=odds[t][cl])u-=odds[t][cl++];
  if(t===3&&!i)cl=r()<.7?5:6;
  const pool=discover?fresh:owned.length&&(!active.length||r()<rules.ownedBias)?owned:active;
  const starter=intro?pool.filter(id=>dplusPrice(id).cards<=32):[];
  const id=choose(starter.length?starter:pool,cl,r);
  if(!id)break;
  const own=pool===owned;
  cl=grade(id);
  const lo=[20,18,15,10,5,2,1][cl],hi=[40,35,30,25,15,8,4][cl];
  const base=cl===6?[1,1,15,50][t]+Math.floor(r()*[3,4,26,101][t]):
   Math.round((lo+Math.floor(r()*(hi-lo+1)))*[.38,1,2.4,5][t]);
  const factor=!own&&s.owned.length===1&&dplusPrice(id).cards<=32?.75:own?(tier<5?.6:1.4):(tier<5?.24:tier<8?.55:1.65);
  give(s,id,Math.max(1,Math.round(base*factor*rules.quantity)),cards);
  if(discover){active.push(id);discover=false;}
  if(!usefulCardsLeft(s,id)){
   const list=own?owned:active;
   list.splice(list.indexOf(id),1);
  }
 }
 const bonusCR=r()<[.35,1,1,1][t]?Math.round([40,200,600,1500][t]*(.5+r())):0;
 const bonusGems=Number(!cards.length)+(r()<[.05,.25,1,1][t]?[1,4,12,30][t]:0);
 s.credits+=bonusCR;s.gems+=bonusGems;
 return {cards,bonusCR,bonusGems,pack:types[t]};
}
export function raceDrops(s,position,count,r=Math.random){
 const cards=[];
 const tier=discoveryWindow(s).tier;
 const xp=40+(position===1||count>2&&position<=3?20:0);
 s.validFinishes++;
 awardCards(s,2,cards,r);
 const bonus=s.validFinishes%5===0?rollPack(s,0,r):null;
 if(bonus)cards.push(...bonus.cards);
 return {cards,xp,pack:bonus?.pack,bonusCR:bonus?.bonusCR||0,bonusGems:bonus?.bonusGems||0,tier};
}
function hash(id,day){
 let x=day|0;
 for(const c of id)x=Math.imul(x^c.charCodeAt(0),16777619);
 return Math.imul(x^(x>>>16),0x45d9f3b)>>>0;
}
export function dailyOffers(s,day){
 const {owned,active,tier}=supply(s);
 const known=active.concat(owned);
 const picks=s.market?.day===day?s.market.items:known.sort((a,b)=>hash(a,day)-hash(b,day)).slice(0,6).map(id=>{
  const count=Math.min(usefulCardsLeft(s,id),[3,4,5,6,8,12,16,20,25,30,40,50][tier]);
  return {id,count,cost:count*(40+10*grade(id))};
 });
 return picks.map(o=>({...o,bought:s.market?.day>day||!!o.bought||usefulCardsLeft(s,o.id)<o.count||!known.includes(o.id)}));
}
export function trade(s,id,day){
 const items=dailyOffers(s,day),item=items.find(o=>o.id===id);
 if(!item||item.bought||s.market?.day>day)throw Error('Oferta no disponible');
 if(s.credits<item.cost)throw Error('Créditos insuficientes');
 const cards=[];
 give(s,id,item.count,cards);
 item.bought=true;s.market={day,items};s.credits-=item.cost;
 return {cards,credits:-item.cost};
}
