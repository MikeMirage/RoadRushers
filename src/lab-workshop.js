// Memory-only Economy Lab. Never read or write the live workshop storage.
// Value owned variants, even when refitted to stock. Tyres are alternatives.
import {loadout,parts,partOffer,performanceParts,equipmentPrice} from './car-progression.js';
import {dplusPrice} from './dplus-catalog.js';

const plans=new Map();
function plan(id){
 if(plans.has(id))return plans.get(id);
 const {factory,up}=dplusPrice(id);
 const stock={levels:{}};
 const core=parts.map((_,i)=>[1,2,3].map(grade=>partOffer(stock,id,i,grade).cost));
 const extras=[];
 for(const key of ['turbo','lightening','brakes','nitro','wing','engine','exhaust','bodykit','cage','rims']){
  if(factory&&['turbo','engine','nitro'].includes(key))continue;
  for(let grade=1;grade<performanceParts[key].length;grade++){
   extras.push({token:key+'='+grade,...equipmentPrice(id,key,grade)});
  }
 }
 const result={core,extras,up};
 plans.set(id,result);
 return result;
}

export function tuneProgress(s,id){
 if(!s.owned.includes(id))return 0;
 const {core,extras,up}=plan(id);
 const bought=new Set(s.equipment?.[id]);
 let value=0;
 for(const [i,slot] of loadout(s,id).entries()){
  for(let g=0;g<slot.owned;g++)value+=core[i][g];
 }
 for(const item of extras)if(bought.has(item.token))value+=item.cr;
 return Math.min(1,value/up);
}

export function tuneOnce(s,id,budget){
 const available=Math.min(budget,s.credits);
 if(!(available>0)||!s.owned.includes(id))return 0;
 const affordable=(cr,cards)=>cr>0&&cr<=available&&cards<=(s.cards[id]||0);
 const spend=(cr,cards)=>{
  s.credits-=cr;
  if(cards)s.cards[id]-=cards;
  return cr;
 };
 // Permanent upgrades first, then induction, weight and handling. Never pay
 // for a free refit or bypass a prerequisite in the permanent upgrade tree.
 for(const [i,slot] of loadout(s,id).entries()){
  const grade=slot.owned+1;
  if(grade>3)continue;
  const {cost,cards,required,milestone}=partOffer(s,id,i,grade);
  if(required||!affordable(cost,cards))continue;
  if(milestone){
   s.levels??={};
   s.levels[id]=i+2;
  }else{
   s.components??={};
   s.components[id]??={};
   s.components[id][parts[i].key]={grade,owned:grade};
  }
  return spend(cost,cards);
 }
 const bought=new Set(s.equipment?.[id]);
 for(const {token,cr,cards} of plan(id).extras){
  if(bought.has(token)||!affordable(cr,cards))continue;
  s.equipment??={};
  s.equipment[id]=[...bought,token];
  return spend(cr,cards);
 }
 return 0;
}
