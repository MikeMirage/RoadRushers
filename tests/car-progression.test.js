import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {VEHICLES} from '../src/game-catalog.js';
import {loadout,carLevel,aura} from '../src/car-progression.js';
import {upgradedVehicle} from '../src/economy-config.js';

const car=VEHICLES.find(v=>v.id==='coda');
const create=()=>{
 const data=new Map();
 return new League({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)});
};
const finish=(league,a,position=1,racers=[])=>league.settle(a.id,{complete:true,position,racers,lapTimes:[27]});

test('a card milestone, a higher grade and free refits survive reload and respect event caps',()=>{
 const l=create();
 l.transaction(s=>{s.cards.coda=8;s.credits=600;});
 const score=carLevel(l.state,car);
 assert.throws(()=>l.fitComponent('borough',0,1));
 assert.throws(()=>l.fitComponent('coda',2,1));
 assert.throws(()=>l.fitComponent('coda',0,2));
 assert.equal(l.fitComponent('coda',0,1).credits,-200);
 assert.equal(l.state.cards.coda,0);
 assert.equal(l.fitComponent('coda',0,2).credits,-300);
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
 assert.equal(loaded.state.credits,240);
});
test('old saves retain enabled families, all four upgrades are independent of rewards',()=>{
 const l=create();
 l.transaction(s=>{s.levels.coda=5;s.credits=50000;});
 assert.deepEqual(loadout(l.state,'coda').map(x=>x.grade),[1,1,1,1]);
 for(let i=0;i<4;i++)for(const g of [2,3])l.fitComponent('coda',i,g);
 const a=l.begin('quick','coda');
 const v=upgradedVehicle(car,5,5,a.components);
 assert.ok(v.grip>car.grip&&v.response>car.response&&v.acceleration>car.acceleration);
 assert.equal(v.speed,car.speed);
 assert.equal(finish(l,a).credits,140);
});
test('only net winnings earn aura, capped at five percent and fixed at the start',()=>{
 const l=create();
 l.transaction(s=>{s.carStyle={coda:{color:true,skin:true,secondary:true,wing:true,rims:true,glass:true}};});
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
