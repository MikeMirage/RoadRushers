import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {stock,read,run,output} from './drive.mjs';
const root=pathToFileURL(process.cwd()+'/src/').href;
const {League,raceSeed,duelTrack}=await import(root+'league.js');
const {playerVehicle}=await import(root+'economy-config.js');
const e=new League({getItem(){return null},setItem(){}}).event('duel-mediterranean');
const tracks=['fuji-lake','norway-eight'],cars=read('catalogue');
const old=new Set(['loan-pairs','control','field-fuji-lake','field-norway-eight','norway'].flatMap(f=>read(f).map(r=>r.seed)));
const out=output('validation16');
const pro=base=>playerVehicle(base,{eventId:e.id,vehicleId:'fairwind',level:3,cap:e.cap,mode:'race',components:[2,1,0,0]},()=>null);
const narrow=r=>({vs:r.rival,pilot:r.rivalName,place:r.place,seconds:r.time[9],margin:r.margin,hits:r.hits,firstContact:r.firstContact,leading50:r.lead[1]>0,leadingHalf:r.lead[5]>0});
for(const [offset,track] of tracks.entries()){
 for(const model of ['fairwind','sovereign']){
  const ref=cars.find(v=>v.id===model)[track].club.total;
  const list=cars.filter(v=>v.id!==model).map(v=>[v.id,Math.abs(v[track].club.total-ref)]).sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0],'en'));
  const eligible=new Set(list.slice(0,16).map(([id])=>id));assert.equal(eligible.size,16);
  for(const skill of ['club','expert','novice']){
   for(let i=0;i<16;i++){
    const state={stats:{races:300+i*2+offset}},seed=raceSeed(state,e);
    assert.equal(duelTrack(state,e),track);assert.ok(!old.has(seed));
    const a=stock({vehicleId:model,seed},track);
    const test=(opts={})=>narrow(run(a,skill,{clockBoth:true,...opts}));
    const actual=test(),group=test({eligible}),ghost=test({eligible,contact:false});
    const data={actual,group,ghost};
    if(model==='fairwind'){
     data.tuned=test({eligible,tune:pro});
     data.mirrored=narrow(run({...a,level:3,components:[2,1,0,0]},skill,{clockBoth:true}));
     assert.equal(data.mirrored.vs,actual.vs);
     assert.equal(data.tuned.vs,group.vs);
    }
    assert.equal(ghost.vs,group.vs);assert.equal(ghost.hits,0);
    for(const v of Object.values(data)){assert.equal(v.pilot,actual.pilot);assert.ok(Number.isFinite(v.margin));}
    out({track,model,skill,seed,...data});
   }
   console.log(track,model,skill);
  }
 }
}
