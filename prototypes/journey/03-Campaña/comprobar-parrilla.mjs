// Contraste local de solo lectura con las clases originales. Ninguna partida persistente.
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {Campana} from './campana.mjs';
import {parrillaDiaria} from './parrilla.mjs';
const root=process.argv[2];
if(!root)throw Error('Indica el directorio del juego de referencia.');
const src=name=>import(pathToFileURL(resolve(root,'src',name+'.js')).href);
const {VEHICLES}=await src('game-catalog');
const {catalogSlot}=await src('catalog-slot');
const {playerCourses}=await src('course-roster');
const {resolvePlayground}=await src('playground');
const {RaceSession,raceGridVehicles}=await src('race');
const tracks=playerCourses(),checked=new Set();
let previews=0,rows=0;
assert.equal(VEHICLES.length,100);
for(const [i,v] of VEHICLES.entries()){
  const model=catalogSlot(v.id).model;
  const thumb=readFileSync(resolve(root,'src','workshop-thumbs',model+'-0-meta.webp'));
  assert.equal(thumb.subarray(8,12).toString(),'WEBP');
  const g=new Campana({owned:[v.id]},{today:()=>1200+i});
  for(const index of [0,1,3]){
    const item=g.daily().items[index],before=parrillaDiaria(item,v.id);
    const a=g.begin(item.id,v.id);
    assert.deepEqual(parrillaDiaria(a),before);
    const {error,settings,circuit}=resolvePlayground(a,tracks,g.state);
    assert.equal(error,null);
    assert.equal(settings.track.id,a.trackId);
    checked.add(a.trackId);
    const {vehicle,mode,raceRules}=settings;
    assert.equal(mode,a.mode);
    assert.equal(vehicle.id,v.id);
    assert.deepEqual(raceRules.vehiclePool.map(car=>car.id),[v.id]);
    // main.js solo crea RaceSession en modo race. El crono monta un coche.
    const racing=mode==='race';
    const live=racing?new RaceSession(circuit,vehicle,raceRules).racers:
      [{id:'player',slot:0,isPlayer:true,drive:{vehicle}}];
    const grid=racing?raceGridVehicles(vehicle,raceRules):[vehicle];
    const actual=live.map(({id,slot,isPlayer,drive})=>({
      id,slot,isPlayer,vehicleId:drive.vehicle.id,model:drive.vehicle.model,name:drive.vehicle.name
    }));
    assert.deepEqual(before,actual);
    assert.deepEqual(before.map(row=>row.vehicleId),grid.map(car=>car.id));
    g.cancel(a.id);
    previews++;rows+=actual.length;
  }
}
assert.equal(checked.size,tracks.length);
console.log(previews+' parrillas, '+rows+' plazas, '+VEHICLES.length+' modelos y miniaturas, '+checked.size+' trazados coincidentes.');
