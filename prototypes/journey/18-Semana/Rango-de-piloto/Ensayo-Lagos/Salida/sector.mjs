import assert from 'node:assert/strict';
import {read,run,stock,output} from './drive.mjs';
const save=output('sector');
let n=0;
for(const [id,track] of [['control','fuji-lake'],['norway','norway-eight']]){
 const sample=read(id);
 for(const s of sample){
  const a=stock(s,track),result=run(a,s.skill);
  assert.equal(result.rival,s.vs);
  assert.equal(result.place,s.base);
  if(s.seconds)assert.ok(Math.abs(result.time[9]-s.seconds)<.00001);
  save({track,model:s.vehicleId,rating:s.rating,seed:s.seed,skill:s.skill,vsRating:s.ratingVs,...result});
  if(++n%12===0)console.log(n,track,s.vehicleId,s.skill);
 }
}
