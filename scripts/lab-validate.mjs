import {profiles,simulate} from '../src/lab-sim.js';
import {writeFileSync} from 'node:fs';
import {defaults} from '../src/dplus-settings.js';
const results=[];
for(const [i,p] of profiles.entries()){
 for(const pass of [false,true]){
  const row=simulate(i,{pass});
  results.push(row);
  const x=row.final;
  console.log(p.name,pass?'+':'-',x.races,x.owned,x.max,x.ready,x.first,x.cr,x.boxes);
 }
}
writeFileSync('src/lab-baseline.json',JSON.stringify({seed:421,defaults,results})+'\n');
