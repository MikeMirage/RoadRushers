import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCar} from '../studio/p2/cars.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';
import {vehicleOrigin} from '../src/vehicle-regulations.js';

for(const [id,origin,length,wheelbase,engine,gears,traits] of [
  ['recreo','US',5640,3432,'V8 D',5,{'Aviso escolar':8,'Hoja plegable':2,'Señal de parada':1}],
  ['sorbet','GB',4464,2723,'I4',4,{'Lona de toldo':9,'Bote de mostrador':3,'Cucurucho':1}],
  ['metro-v8','US',4960,2833,'V8',4,{'Luminoso':1,'Tirador':4,'Protector de morro':2}],
  ['sabai','TH',2943,1983,'I1',4,{'Guardabarros de horquilla':1,'Arco de techo':6,'Puño':2,'Protección lateral':2}]
]){
  test(id+' preserves rolling chassis, service equipment, lights and shared gearbox',()=>{
    const v=VEHICLES.find(v=>v.id===id);
    const {powertrain}=voicing(id);
    assert.equal(vehicleOrigin(v),origin);
    assert.equal(powertrain,v.powertrain);
    assert.deepEqual([powertrain.engine,powertrain.gears],[engine,gears]);
    for(const service of [false,true]){
      const {root,opt:o,lights,stops,loose}=buildCar(id,{batch:false,service});
      const count=n=>root.getObjectsByProperty('name',n).length;
      assert.deepEqual([o.nose-o.back,o.front-o.rear].map(n=>Math.round(n*1000)),[length,wheelbase]);
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(stops.length,3);
      assert.equal(count('Cola de escape'),2);
      assert.equal(loose.filter(p=>p.name==='Retrovisor').length,2);
      for(const [label,expected] of Object.entries(traits))assert.equal(count(label),expected,label);
    }
  });
}
