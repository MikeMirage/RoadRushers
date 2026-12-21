import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {stock,read,run,output} from './drive.mjs';
const root=pathToFileURL(process.cwd()+'/src/').href;
const {playerVehicle}=await import(root+'economy-config.js');
const {VEHICLES}=await import(root+'game-catalog.js');
const pairs=read('loan-pairs'),save=output('loan-grid'),cache=new Map();
for(const row of pairs){
 const {index,day,skill,track,seed,own,borrowed}=row;
 const key=[skill,track,seed,own.car,own.level,borrowed.car].join('|');
 if(!cache.has(key)){
  const variant=(sample,level)=>{
   const a=stock({vehicleId:sample.car,seed},track);
   const personal=playerVehicle(VEHICLES.find(v=>v.id===sample.car),{...a,level:sample.level,components:[0,1,2,3].map(i=>+(sample.level>=i+2)),loan:sample===borrowed},()=>null);
   const r=run({...a,level},skill,{tune:()=>personal,clockBoth:true});
   assert.equal(r.rival,sample.vs);
   assert.equal(r.rivalName,sample.pilot);
   if(level===sample.level){
    assert.ok(Math.abs(sample.seconds-r.time[9])<0.00001);
    assert.equal(r.place,sample.place);
   }
   return {place:r.place,seconds:r.time[9],margin:r.margin};
  };
  const base=variant(own,own.level),loan=variant(borrowed,1),sameRival=own.level===1?base:variant(own,1),sameRivalHigh=own.level===1?loan:variant(borrowed,own.level);
  cache.set(key,{base,loan,sameRival,sameRivalHigh});
 }
 save({index,day,skill,track,seed,key,...cache.get(key)});
}
console.log('Checked',pairs.length,'races and',cache.size,'unique conditions');
