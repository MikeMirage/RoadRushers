import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {stock,read,run,output} from './drive.mjs';
const root=pathToFileURL(process.cwd()+'/src/').href;
const {playerVehicle}=await import(root+'economy-config.js');
const {VEHICLES}=await import(root+'game-catalog.js');
const pairs=read('loan-pairs'),grid=read('loan-grid'),save=output('loan-pools'),cars=read('catalogue');
assert.equal(pairs.length,60);
const pools=new Map(),cache=new Map();
for(const track of ['fuji-lake','norway-eight']){
 for(const model of ['fairwind','sovereign']){
  const ref=cars.find(v=>v.id===model);
  for(const [tag,size,metric] of [['points8',8,v=>v.score],['pace8',8,v=>v[track].club.total],['pace16',16,v=>v[track].club.total]]){
   const list=cars.filter(v=>v.id!==model).map(v=>[v.id,Math.abs(metric(v)-metric(ref))]).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0],'en'));
   const nearest=new Set(list.slice(0,size).map(([id])=>id));assert.equal(nearest.size,size);
   pools.set([track,model,tag].join('|'),nearest);
  }
 }
}
for(const [i,row] of pairs.entries()){
 const {index,day,skill,track,seed,own,borrowed}=row;
 assert.equal(grid[i].seed,seed);
 const key=grid[i].key,results={};
 for(const tag of ['points8','pace8','pace16']){
  const variant=(model,level)=>{
   const cid=[skill,seed,track,model,level,tag].join('|');
   if(cache.has(cid))return cache.get(cid);
   const a=stock({vehicleId:model,seed},track);
   const personal=playerVehicle(VEHICLES.find(v=>v.id===model),{...a,level,components:[0,1,2,3].map(k=>+(level>=k+2)),loan:model===borrowed.car},()=>null);
   const eligible=pools.get([track,model,tag].join('|'));
   // Restrict only the opponent model. The opponent is in stock trim in all experimental pools.
   const r=run(a,skill,{eligible,tune:()=>personal,clockBoth:true});
   assert.equal(r.rivalName,own.pilot);assert.ok(eligible.has(r.rival));
   const result={place:r.place,seconds:r.time[9],margin:r.margin,vs:r.rival,hits:r.hits};
   assert.ok(Number.isFinite(r.margin));
   cache.set(cid,result);return result;
  };
  const s=variant(own.car,1),a=variant(own.car,own.level),b=variant(borrowed.car,1);
  assert.equal(s.vs,a.vs);
  results[tag]={ownStock:s,own:a,loan:b};
 }
 save({index,day,skill,track,seed,key,...results});
 if((i+1)%10===0)console.log(i+1,cache.size);
}
