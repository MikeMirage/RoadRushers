import assert from 'node:assert/strict';
import {run,read,output} from './drive.mjs';
const week=read('paired'),prior=read('grid');
const smoke=process.argv.includes('--smoke');
const save=output(smoke?'check':'street');
const runs=new Map();
for(const [idx,{index,skill,a,position}] of week.entries()){
 const ref=prior[idx],key=[skill,a.seed,a.level,a.components].join('|');
 assert.equal(a.seed,ref.seed);assert.equal(a.level,ref.level);assert.equal(position,ref.base);
 const cases={};
 for(const mirror of [false,true])for(const side of [2,1])for(const gap of [-.5,0,.5]){
   const param=[mirror,side,gap].join('|'),k=key+'|'+param;
   if(!runs.has(k))runs.set(k,run(a,skill,{mirror,side,gap}));
   const result=runs.get(k);
   if(gap===-.5&&side===2)assert.equal(result.place,mirror?ref.mirror:ref.base,'p2 '+k);
   if(gap===.5&&side===1)assert.equal(result.place,mirror?ref.mirrorSwap:ref.swap,'p1 '+k);
   assert.equal(result.rival,mirror?a.vehicleId:ref.rival);
   cases[param]=result;
 }
 save({index,idx,key,skill,seed:a.seed,level:a.level,cases});
 console.log('Checked',idx+1,'rows,',runs.size,'unique races');
 if(smoke)break;
}
