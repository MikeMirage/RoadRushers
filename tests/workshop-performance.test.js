import test from 'node:test';
import assert from 'node:assert/strict';
import {Circuit} from '../src/circuit.js';
import {createDrive} from '../src/rally-drive.js';
import {VEHICLES} from '../src/game-catalog.js';
import {playgroundTracks} from '../src/playground.js';
import {playerVehicle,upgradedVehicle} from '../src/economy-config.js';
import {gridTyreHint} from '../src/race-setup-ui.js';
import {carLevel,loadout,parts} from '../src/car-progression.js';

const car=VEHICLES.find(v=>v.id==='fairwind');
const tracks=playgroundTracks();
const track=id=>tracks.find(t=>t.id===id);
const dry=new Circuit(track('puerto'));
const build=(kit,cap=5)=>upgradedVehicle(car,1,cap,[],kit);

function stint(kit,{circuit=dry,brake=true,weather='clear',frames=60,speed=16,steer=0}={}){
 const drive=createDrive(circuit,build(kit));
 drive.vx=speed*Math.sin(drive.heading);
 drive.vz=speed*Math.cos(drive.heading);
 drive.speed=speed;
 for(let i=0;i<frames;i++)drive.step(1/120,steer,'track',weather,'normal',brake,brake?0:1);
 return drive;
}

test('the same S15 brakes harder on slicks on a dry circuit, wets in rain, offroad in snow and sand',()=>{
 for(const [id,weather,best,worst] of [
  ['faro','clear',2,3],['faro','rain',1,2],['world-sahara','clear',3,2],
  ['world-norway','clear',3,2],['world-reunion','clear',3,2]
 ]){
  const circuit=new Circuit(track(id));
  const speed=[0,1,2,3].map(tires=>stint({tires},{circuit,weather}).speed);
  assert.equal(speed[best],Math.min(...speed),id);
  assert.ok(speed[best]<speed[0]&&speed[0]<speed[worst],id);
  const hint=gridTyreHint(track(id),{weather,surface:'track'});
  assert.equal(hint.best,build({tires:best}).tyres.name);
 }
});
test('tyres follow the surface under the car mid-race, including a Club-capped build',()=>{
 const circuit=new Circuit({...track('puerto'),zones:[{from:.4,to:.8,surface:'gravel'}]});
 assert.equal(gridTyreHint(circuit.config,{}).label,'Mixto');
 const grip=tires=>{
  const drive=createDrive(circuit,build({tires},2));
  return [0,.5].map(u=>{
   drive.reset(circuit,u);
   drive.speed=14;drive.vx=14*Math.sin(drive.heading);drive.vz=14*Math.cos(drive.heading);
   drive.step(1/120,0,'track','clear','normal',true,0);
   return drive.speed;
  });
 };
 const slick=grip(2),offroad=grip(3);
 assert.ok(slick[0]<offroad[0]&&offroad[1]<slick[1]);
});
test('engine parts, drag, steering and brakes change the motion of the player car',()=>{
 const launch=kit=>stint(kit,{brake:false,frames:120,speed:0}).speed;
 const top=kit=>stint(kit,{brake:false,frames:20,speed:35}).speed;
 const turn=kit=>stint(kit,{brake:false,frames:8,speed:5,steer:1}).steer;
 for(const key of ['engine','turbo'])assert.ok(launch({[key]:3})>launch({}),key);
 for(const key of ['bodykit','rims'])assert.ok(turn({[key]:3})>turn({}),key);
 assert.ok(top({exhaust:3})>top({})&&top({wing:3})<top({}));
 for(const key of ['brakes','wing'])assert.ok(stint({[key]:3}).speed<stint({}).speed,key);
 assert.deepEqual(build({neon:3,flame:2,skin:'x',lettering:2}),build({}));
});
test('kit snapshot respects league caps and stays out of loans, opponents and timed challenges',()=>{
 const personal={eventId:'duel-club',vehicleId:car.id,level:1,cap:2,mode:'race'};
 const kit={turbo:3,wing:3,tires:3};
 const v=playerVehicle(car,personal,()=>kit);
 kit.turbo=1;kit.wing=1;kit.tires=2;
 assert.deepEqual(v,build({turbo:1,wing:1,tires:3}));
 assert.ok(v.acceleration<build({turbo:3}).acceleration);
 assert.equal(v.tyres.name,'Offroad');
 for(const attempt of [null,{...personal,loan:true},{...personal,vehicleId:'borough'},{...personal,mode:'practice'}]){
  assert.deepEqual(playerVehicle(car,attempt,()=>assert.fail('stock kit requested')),upgradedVehicle(car));
 }
 assert.equal(playerVehicle(car,{...personal,mode:'practice',eventId:'quick'},()=>kit).tyres.name,'Slick');
 assert.equal(car.tyres,undefined);
});
test('old grip grades stay paid as a differential and never lock the tyre type',()=>{
 const id=car.id,state={levels:{[id]:5},components:{[id]:{tires:{owned:3,grade:2}}}};
 assert.deepEqual(loadout(state,id)[2],{owned:3,grade:2});
 assert.equal(parts[2].key,'differential');
 const score=carLevel(state,car);
 state.components[id].differential={owned:3,grade:1};
 assert.equal(carLevel(state,car),score-3);
});
