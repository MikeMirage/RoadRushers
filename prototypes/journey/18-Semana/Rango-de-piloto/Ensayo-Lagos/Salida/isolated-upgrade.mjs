import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {stock,read,run,output} from './drive.mjs';
const root=pathToFileURL(process.cwd()+'/src/').href;
const {playerVehicle}=await import(root+'economy-config.js');
const inputs=read('validation16').filter(v=>v.model==='fairwind'),save=output('isolated-upgrade');
const cases=read('prices').find(r=>r.id==='fairwind').configs;
assert.equal(inputs.length,96);
for(const [i,row] of inputs.entries()){
 const {track,model,skill,seed,actual,mirrored}=row,a=stock({vehicleId:model,seed},track);
 const trial=(n,follow=false)=>{
  const {level,components}=cases[n];
  const b={...a,level,components};
  const r=follow?run(b,skill,{clockBoth:true}):run(a,skill,{tune:base=>playerVehicle(base,b,()=>null),clockBoth:true});
  assert.equal(r.rival,actual.vs);assert.equal(r.rivalName,actual.pilot);
  assert.ok(Number.isFinite(r.margin));
  return {place:r.place,seconds:r.time[9],margin:r.margin,hits:r.hits};
 };
 if(i%16===0){
  assert.equal(trial(0).seconds,actual.seconds);
  assert.equal(trial(2,true).margin,mirrored.margin);
 }
 save({track,skill,seed,actual,sport:trial(1,true),sportFixed:trial(1),pro:mirrored,proFixed:trial(2)});
 if((i+1)%16===0)console.log(i+1);
}
