import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCar} from '../studio/p2/cars.js';
import {voicing} from '../studio/p2/film-audio.js';
import {validateKit} from '../studio/p2/fitment.js';
import {VEHICLES} from '../src/game-catalog.js';
import {countryFlag} from '../src/club-ui.js';
import {vehicleOrigin} from '../src/vehicle-regulations.js';

test('each vehicle origin has a loadable flag in the race selector',()=>{
  for(const code of new Set(VEHICLES.map(vehicleOrigin))){
    const src=countryFlag(code).match(/src="([^"]+)"/)[1];
    assert.ok(src.endsWith('/'+code.toLowerCase()+'.svg'),code);
    const flag=readFileSync(new URL('../public/'+src.slice(src.indexOf('assets/')),import.meta.url),'utf8');
    assert.match(flag,/<svg\b/);
  }
});
for(const [id,length,axle,h,engine,gears] of [
 ['flecha88',4394,2875,940,'V6 TT',6],
 ['corsa04',4545,3050,959,'V10',7],
 ['kurz17',4120,2300,940,'F12',5],
 ['marano49',5100,3090,1055,'V6 TT',7]
]){
  test(id+' racing chassis, functional axles, lamps and powertrain',()=>{
    const v=VEHICLES.find(v=>v.id===id),{powertrain:p}=voicing(id);
    assert.equal(p,v.powertrain);
    assert.deepEqual([p.engine,p.gears],[engine,gears]);
    const kit=validateKit(id,{engine:3,turbo:3,exhaust:2,flame:3});
    assert.deepEqual([kit.engine,kit.turbo,kit.exhaust,kit.flame],[0,0,2,3]);
    const {root,opt:o,wheels,lights,stops,loose}=buildCar(id,{batch:false});
    const count=name=>root.getObjectsByProperty('name',name).length;
    assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(n=>Math.round(n*1000)),[length,axle,h]);
    assert.equal(lights.filter(l=>l.amplitude===1).length,2);
    assert.equal(stops.length,3);
    assert.ok(loose.some(item=>item.name==='Alerón'&&item.userData.breakable));
    assert.equal(count('Cola de escape'),2);
    if(o.formula){
      assert.equal(count('Ensanche'),0);
      assert.equal(count('Casco integral'),1);
      assert.equal(count('Cubierta de pontón'),2);
      assert.equal(count('Ala delantera'),1);
      const maxX=Math.max(...wheels.map(w=>Math.abs(w.pivot.position.x)+w.width/2));
      assert.ok(Math.abs(maxX*o.scale*2-v.bodyWidth)<1e-6);
      for(const w of wheels)assert.ok(Math.abs(w.pivot.position.x)-w.width/2>.46);
    }else{
      assert.equal(count('Ensanche'),4);
      assert.equal(count('Ventanilla'),2);
    }
  });
}
