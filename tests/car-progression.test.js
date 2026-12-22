import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {VEHICLES} from '../src/game-catalog.js';
import {loadout,carLevel,aura,partOffer} from '../src/car-progression.js';
import {upgradedVehicle} from '../src/economy-config.js';

const car=VEHICLES.find(v=>v.id==='coda');
const create=()=>{
 const data=new Map();
 return new League({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
};
const finish=(league,a,position=1,racers=[])=>league.settle(a.id,{complete:true,position,racers,lapTimes:[27]});

test('a card milestone, a higher grade and free refits survive reload and respect event caps',()=>{
 const l=create();
 const first=partOffer(l.state,'coda',0,1),second=partOffer(l.state,'coda',0,2);
 l.transaction(s=>{s.cards.coda=first.cards;s.credits=first.cost+second.cost;});
 const score=carLevel(l.state,car);
 assert.throws(()=>l.fitComponent('borough',0,1));
 assert.throws(()=>l.fitComponent('coda',2,1));
 assert.throws(()=>l.fitComponent('coda',0,2));
 assert.equal(l.fitComponent('coda',0,1).credits,-first.cost);
 assert.equal(l.state.cards.coda,0);
 assert.throws(()=>l.fitComponent('coda',0,2),/Faltan cartas/);
 assert.equal(l.state.credits,second.cost);
 l.transaction(s=>{s.cards.coda=second.cards;});
 assert.equal(l.fitComponent('coda',0,2).credits,-second.cost);
 assert.equal(l.state.cards.coda,0);
 assert.equal(carLevel(l.state,car),score+6);
 assert.equal(aura(l.state,'coda'),0);
 assert.throws(()=>l.fitComponent('coda',0,3));
 assert.throws(()=>l.fitComponent('coda',0,2));
 const loaded=new League(l.storage);
 const a=loaded.begin('quick','coda');
 assert.deepEqual(a.components,[2,0,0,0]);
 assert.equal(upgradedVehicle(car,a.level,5,a.components).acceleration,car.acceleration*1.02);
 assert.equal(upgradedVehicle(car,a.level,2,a.components).acceleration,car.acceleration*1.015);
 assert.equal(finish(loaded,a).credits,140);
 loaded.fitComponent('coda',0,0);
 assert.equal(carLevel(loaded.state,car),score);
 loaded.fitComponent('coda',0,2);
 assert.equal(loaded.state.credits,140);
});
test('old saves retain enabled families, all four upgrades are independent of rewards',()=>{
 const l=create();
 l.transaction(s=>{s.levels.coda=5;s.credits=50000;s.cards.coda=[0,1,2,3].reduce((n,i)=>n+partOffer(s,'coda',i,2).cards+partOffer(s,'coda',i,3).cards,0);});
 assert.deepEqual(loadout(l.state,'coda').map(x=>x.grade),[1,1,1,1]);
 for(let i=0;i<4;i++)for(const g of [2,3])l.fitComponent('coda',i,g);
 const a=l.begin('quick','coda');
 assert.equal(l.state.cards.coda,0);
 const v=upgradedVehicle(car,5,5,a.components);
 const lower=upgradedVehicle(car,5,5,[3,3,2,2]);
 assert.ok(v.grip>lower.grip&&v.response>lower.response);
 assert.ok(v.grip>car.grip&&v.response>car.response&&v.acceleration>car.acceleration);
 assert.equal(v.speed,car.speed);
 assert.equal(finish(l,a).credits,140);
});
test('only net winnings earn aura, capped at five percent and fixed at the start',()=>{
 const l=create();
 l.transaction(s=>{s.carStyle={coda:{color:true,skin:true,secondary:true,neon:true,flame:true,glass:true}};});
 assert.equal(aura(l.state,'coda'),5);
 const a=l.begin('quick','coda');
 l.transaction(s=>{s.carStyle.coda={color:true};});
 assert.equal(finish(l,a).credits,147);
 assert.equal(finish(l,a),null);
 assert.equal(finish(l,l.begin('quick','coda',{mode:'practice'})).credits,0);
 assert.equal(finish(l,l.begin('quick','bambino')).auraBonus,0);
 const tie=finish(l,l.begin('duel-club','coda'),1,[{isPlayer:true,finishTime:27},{finishTime:27}]);
 assert.equal(tie.auraBonus,0);
 assert.equal(tie.net,0);
 const win=finish(l,l.begin('duel-club','coda'));
 assert.equal(win.auraBonus,1);
 assert.equal(win.net,101);
 assert.equal(finish(l,l.begin('duel-club','coda'),2).auraBonus,0);
});

import {tuneOnce,tuneProgress} from '../src/lab-workshop.js';
import {dplusPrice} from '../src/dplus-catalog.js';
import {remainingCards,isMaxed,performanceParts,equipmentPrice} from '../src/car-progression.js';
import {allowsPart} from '../studio/p2/power.js';

test('D+ all 100 vehicles spend the exact catalogue budget, with real grades and no cosmetic or tyre requirement',()=>{
 assert.equal(VEHICLES.length,100);
 for(const v of VEHICLES){
  const {id}=v,{up,uc,tyre,factory}=dplusPrice(id);
  const s={owned:[id],levels:{},credits:up,cards:{[id]:uc}};
  assert.equal(tuneProgress(s,id),0);
  assert.equal(remainingCards(s,id),uc,id);
  assert.equal(factory,!allowsPart(v.model,'turbo',id),id);
  for(const [key,options] of Object.entries(performanceParts)){
   if(!allowsPart(v.model,key,id))continue;
   for(let g=1;g<options.length;g++){
    const {cr,cards}=equipmentPrice(id,key,g);
    assert.ok(cr>0,id+' '+key);
    assert.equal(cards>0,key==='turbo',id+' '+key);
    assert.notDeepEqual(upgradedVehicle(v,5,5,[],{[key]:g}),upgradedVehicle(v,5,5,[],{[key]:g-1}),id+' '+key);
   }
  }
  for(const value of [1,2,3])assert.deepEqual(equipmentPrice(id,'tires',value),{cr:tyre,cards:0});
  let spent=0;
  while(spent<up){
   const cost=tuneOnce(s,id,up-spent);
   assert.ok(cost>0&&Number.isInteger(cost),id);
   spent+=cost;
   assert.equal(up-s.credits,spent);
   assert.equal(tuneProgress(s,id),spent/up,id);
   assert.equal(remainingCards(s,id),s.cards[id],id);
   assert.equal(isMaxed(s,id),spent===up,id);
  }
  assert.equal(s.credits,0);
  assert.equal(s.cards[id],0);
  s.credits=up;
  assert.equal(tuneOnce(s,id,up),0);
 }
});

test('Lab buys at most one affordable item and respects ownership, wallet, cards and budget',()=>{
 const s={owned:['coda'],levels:{},credits:10000,cards:{coda:0}};
 const before=structuredClone(s);
 for(const limit of [0,1,-1,NaN])assert.equal(tuneOnce(s,'coda',limit),0);
 assert.equal(tuneOnce(s,'fairwind',10000),0);
 assert.deepEqual(s,before);
 const cost=tuneOnce(s,'coda',10000);
 assert.ok(cost>0);
 assert.equal(s.equipment.coda.length,1);
 assert.equal(s.cards.coda,0);
 assert.equal(s.credits,before.credits-cost);
 s.credits=1;
 assert.equal(tuneOnce(s,'coda',10000),0);
});
