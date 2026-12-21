import assert from 'node:assert/strict';
import {read,run,stock,output} from './drive.mjs';
import {pathToFileURL} from 'node:url';
const root=pathToFileURL(process.cwd()+'/src/').href;
const {VEHICLES}=await import(root+'game-catalog.js');
const {opponentVehicles,garageScore}=await import(root+'vehicle-regulations.js');
const save=output('catalogue'),controls=read('solo');
const cars=opponentVehicles(VEHICLES,'p2',null);
const seed=read('control')[0].seed;
assert.equal(cars.length,63);
assert.equal(new Set(cars.map(v=>v.id)).size,cars.length);
for(const [i,v] of cars.entries()){
 const data={id:v.id,name:v.name,score:garageScore(null,v),stats:v.stats,speed:v.speed,acceleration:v.acceleration,grip:v.grip,response:v.response,drive:v.handling.drive,force:v.handling.engineForce,mass:v.handling.mass};
 const formula=Math.round(29*v.stats[0]+13*v.stats[1]+45*v.acceleration+60*v.speed+55*v.grip+23*v.response-115);
 assert.equal(data.score,formula);
 for(const track of ['fuji-lake','norway-eight']){
  data[track]={};
  for(const skill of ['club','expert']){
   const r=run(stock({vehicleId:v.id,seed},track),skill,{contact:false});
   assert.equal(r.hits,0);
   data[track][skill]={total:r.time[9],launch:r.t50,first50:r.time[1],firstEighth:r.time[2],penalty:r.penalty};
   if(['fairwind','apex'].includes(v.id))assert.deepEqual(r.time,controls.find(c=>c.track===track&&c.skill===skill&&c.k===(v.id==='fairwind'?'silver':'evo')).time);
  }
 }
 save(data);
 if((i+1)%5===0||i===62)console.log(i+1,v.id);
}
