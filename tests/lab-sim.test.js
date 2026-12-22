import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate,winChance} from '../src/lab-sim.js';
import {tuneOnce,tuneProgress} from '../src/lab-workshop.js';
import {prices,dplusPrice} from '../src/dplus-catalog.js';
import {VEHICLES} from '../src/game-catalog.js';
import {League} from '../src/league.js';
import {partOffer} from '../src/car-progression.js';
import {welcomeCars,welcomeHeat} from '../src/rally-welcome.js';
import {useWorkshopStorage} from '../src/test-profile.js';

test('Lab reconciles the real welcome, wallet and garage for the same driver with and without PocketPass',t=>{
 useWorkshopStorage({getItem:()=>null});
 t.after(()=>useWorkshopStorage(null));
 const history=[];
 const settle=League.prototype.settle;
 t.mock.method(League.prototype,'settle',function(...args){
  const step=this.state.pending?.welcome;
  const receipt=settle.apply(this,args);
  if(step)history.push({step,owned:[...this.state.owned],credits:this.state.credits,level:this.level(this.state.welcome.starter)});
  return receipt;
 });
 for(const pass of [false,true]){
  const opts={days:30,seed:421,pass};
  history.length=0;
  const run=simulate(0,opts);
  assert.deepEqual(history.map(r=>r.step),['duel','grid','cup1','cup2','open1','open2','open3']);
  const [duel,grid,,cup,open]=history;
  assert.equal(duel.owned.length,0);
  assert.equal(grid.owned.length,1);
  const starter=grid.owned[0];
  assert.ok(welcomeCars.includes(starter));
  assert.equal(cup.credits-grid.credits,2*welcomeHeat.credits);
  assert.equal(open.level,cup.level+1);
  assert.equal(open.owned.length,1);
  assert.deepEqual(simulate(0,opts),run);
  assert.equal(run.final.day,opts.days);
  assert.equal(run.final.passes>0,pass);
  assert.ok(run.final.tune>0);
  assert.equal(run.final.owned,run.garage.length);
  assert.equal(new Set(run.garage.map(v=>v.id)).size,run.garage.length);
  let prev;
  for(const sample of run.samples){
   const {inflow,fees,cars,tune,market,packs,cr,owned,stock,mid,max,low,gems}=sample;
   assert.equal(inflow-fees-cars-tune-market-packs,cr);
   assert.equal(stock+mid+max+low,owned);
   assert.ok(owned+sample.active+sample.ready<=VEHICLES.length);
   for(const amount of [inflow,fees,cars,tune,market,packs,cr,gems])assert.ok(Number.isSafeInteger(amount)&&amount>=0);
   if(prev)for(const key of ['day','races','xp','inflow','fees','cars','tune','market','packs','owned'])assert.ok(prev[key]<=sample[key],key);
   prev=sample;
  }
  const value=run.garage.reduce((total,v)=>{
   assert.ok(v.progress>=0&&v.progress<=1);
   assert.equal(v.max,v.progress===1);
   return total+Math.round(v.progress*dplusPrice(v.id).up);
  },0);
  const gift=partOffer({levels:{}},starter,0,1).cost;
  assert.equal(value,run.final.tune+gift);
 }
});

test('Lab preparation benefits eligible player cars while loaners stay stock across all models',()=>{
 assert.equal(prices.length,100);
 assert.deepEqual(prices.map(p=>p.id).sort(),VEHICLES.map(v=>v.id).sort());
 for(const {id,up,uc} of prices){
  const s={owned:[id],levels:{},credits:up,cards:{[id]:uc}};
  const chance=(cap,loan=false,skill=.5)=>winChance(s,{vehicleId:id,cap,loan},skill,10,1);
  const stock=chance(5);
  assert.equal(stock,chance(5,true));
  assert.ok(tuneOnce(s,id,up)>0);
  assert.ok(tuneProgress(s,id)>0);
  assert.equal(chance(1),stock);
  assert.equal(chance(5,true),stock);
  assert.ok(chance(5)>chance(2)&&chance(2)>stock);
  assert.ok(chance(5,false,.9)>chance(5));
 }
});
