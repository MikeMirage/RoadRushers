import assert from 'node:assert/strict';
import {read,output,stock,run} from './drive.mjs';
import {pathToFileURL} from 'node:url';
const root=pathToFileURL(process.cwd()+'/src/').href;
const {League,duelTrack,raceSeed}=await import(root+'league.js');
const e=new League({getItem(){return null},setItem(){}}).event('duel-mediterranean');
const cars=read('catalogue');
assert.equal(cars.length,63);
const index=new Map(cars.map(c=>[c.id,c]));
const used=new Set([...read('control').map(v=>v.seed),...read('grid').map(v=>v.seed)]);
const only=process.argv[2],save=output('field-'+only);
assert.ok(['fuji-lake','norway-eight'].includes(only));
const ids=['fairwind','apex','hakone','rosso'];
const scenarios=['current','points','pace'];
for(const model of ids){
 const car=index.get(model);
 const near=stat=>new Set(cars.filter(v=>v.id!==model).map(v=>[v.id,Math.abs(stat(v)-stat(car))]).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0],'en')).slice(0,8).map(([k])=>k));
 const pools={current:null,points:near(v=>v.score),pace:near(v=>v[only].club.total)};
 for(const skill of ['club','expert']){
  for(let i=0;i<16;i++){
   const state={stats:{races:200+i*2+(only==='norway-eight'?1:0)}},seed=raceSeed(state,e);
   assert.equal(duelTrack(state,e),only);assert.ok(!used.has(seed));
   const a=stock({vehicleId:model,seed},only),o={model,skill,seed,track:only};
   for(const scenario of scenarios){
    const eligible=pools[scenario];
    const v=run(a,skill,{eligible,clockBoth:true});
    if(eligible)assert.ok(eligible.has(v.rival));
    assert.equal(v.rivalName,o.current?.pilot??v.rivalName);
    if(v.margin!=null&&v.margin!==0)assert.equal(v.place,v.margin>0?1:2);
    o[scenario]={vs:v.rival,pilot:v.rivalName,place:v.place,seconds:v.time[9],margin:v.margin,hits:v.hits};
   }
   save(o);
  }
  console.log(only,model,skill,'ok');
 }
}
