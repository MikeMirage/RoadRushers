import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {read,output,run,stock} from './drive.mjs';
const src=pathToFileURL(process.cwd()+'/src/').href;
const {VEHICLES}=await import(src+'game-catalog.js');
const {playerVehicle}=await import(src+'economy-config.js');
const {eligibleScore}=await import(src+'vehicle-regulations.js');
const {carLevel,loadout}=await import(src+'car-progression.js');
const {League}=await import(src+'league.js');
const save=output('upgrades'),summary=output('prices');
const control=read('sector').filter(r=>['apex','fairwind'].includes(r.model));
const data=new Map();
function build(id){
 const l=new League({getItem(){return null},setItem(){}});
 const v=VEHICLES.find(b=>b.id===id);
 const initial=10000,deck=100;
 l.transaction(s=>{s.owned=[...new Set([...s.owned,id])];s.levels[id]=1;s.cards[id]=deck;s.credits=initial;});
 const configs=[];
 function record(){
  const state=l.state,components=loadout(state,id).map(r=>r.grade);
  assert.ok(eligibleScore(state,v,'p2'));
  const q={level:l.level(id),components,score:carLevel(state,v),credits:initial-state.credits,cards:deck-state.cards[id]};
  configs.push(q);
 }
 record();l.fitComponent(id,0,1);record();l.fitComponent(id,0,2);l.fitComponent(id,1,1);record();
 assert.deepEqual(configs.map(d=>d.components),[[0,0,0,0],[1,0,0,0],[2,1,0,0]]);
 summary({id,configs});return {configs,v};
}
for(const id of ['fairwind','apex'])data.set(id,build(id));
let n=0;
for(const row of control){
 const a=stock({vehicleId:row.model,seed:row.seed},row.track),{configs,v}=data.get(row.model);
 const tests={};
 for(const [i,kind] of [[1,'sport'],[2,'pro']]){
  const b={...a,level:configs[i].level,components:configs[i].components};
  // As shipped, rivalLevel follows the family level up to the event cap.
  // In the control only the player upgrades. The original opponent stays in factory trim.
  tests[kind]=run(b,row.skill);
  tests[kind+'Fixed']=run(a,row.skill,{tune:()=>playerVehicle(v,b,()=>null)});
  for(const result of [tests[kind],tests[kind+'Fixed']])assert.equal(result.rival,row.rival);
 }
 save({track:row.track,model:row.model,seed:row.seed,skill:row.skill,...tests});
 if(++n%12===0)console.log('ok',n,row.track,row.model,row.skill);
}
assert.equal(n,96);
