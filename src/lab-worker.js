import {configure} from './dplus-settings.js';
// One worker per scenario, including a fresh catalogue and workshop caches.
self.onmessage=async({data})=>{
 try{
  configure(data.rules);
  const {simulate,profiles}=await import('./lab-sim.js');
  const indices=data.all?profiles.map((_,i)=>i):[data.index];
  for(const index of indices){
   for(const pass of [false,true]){
    const result=simulate(index,{pass,seed:data.seed});
    postMessage({index,result});
   }
  }
  postMessage({done:true});
 }catch(err){postMessage({error:err.message});}
};
