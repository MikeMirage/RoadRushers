import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {read,output,run,stock} from './drive.mjs';
const root=pathToFileURL(process.cwd()+'/src/').href;
const {VEHICLES}=await import(root+'game-catalog.js');
const evo=VEHICLES.find(v=>v.id==='apex'),silver=VEHICLES.find(v=>v.id==='fairwind');
const seeds=[...new Set(read('control').map(s=>s.seed))].slice(0,2);
const write=output('solo');
const base=v=>v;
const thrust=v=>({...v,handling:{...v.handling,engineForce:v.handling.mass*evo.handling.engineForce/evo.handling.mass}});
const driven=v=>({...v,handling:{...v.handling,drive:evo.handling.drive}});
const top=v=>({...v,speed:evo.speed});
const changes={silver:base,force:thrust,drive:driven,driveForce:v=>driven(thrust(v)),top,forceDriveTop:v=>top(driven(thrust(v))),evo:base};
for(const track of ['fuji-lake','norway-eight']){
 for(const skill of ['club','expert']){
  for(const [k,tune] of Object.entries(changes)){
    const vehicleId=k==='evo'?evo.id:silver.id;
    const [r,p]=seeds.map(seed=>run(stock({vehicleId,seed},track),skill,{contact:false,tune}));
    assert.deepEqual(r.time,p.time);assert.equal(r.hits,0);
    write({track,skill,k,time:r.time,kmh:r.kmh,t50:r.t50,t100:r.t100,penalty:r.penalty});
  }
  console.log('Verified no-traffic times on two opponent seeds',track,skill);
 }
}
