import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {buildCar} from '../studio/p2/cars.js';
import {installParts} from '../studio/p2/parts.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';

for(const [id,length,wb,height,motor,drive,lenses] of [
  ['boreal22',4365,2520,1390,'F4 T','AWD',6],
  ['selene4',4420,2535,1305,'I4 T','AWD',6],
  ['ingol-s',4160,2224,1340,'I5 T','AWD',4],
  ['lago37',3915,2445,1245,'I4 SC','RWD',4],
]){
  test(id+' homologation coupe with functional wing feet, rally lamps and engine sound',()=>{
    const {powertrain,signature}=voicing(id);
    assert.equal(powertrain,VEHICLES.find(v=>v.id===id).powertrain);
    assert.equal(powertrain.engine,motor);
    assert.equal(powertrain.drive,drive);
    assert.equal(signature.blower,id==='lago37');
    const car=buildCar(id,{batch:false});
    const {opt:o,root,lights,loose,panels:{deckPt,width}}=car;
    assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,height]);
    assert.equal(lights.length,lenses);
    const wing=loose.find(m=>m.name==='Alerón');
    assert.ok(wing.userData.breakable);
    const feet=wing.getObjectsByProperty('name','Pie de alerón');
    assert.equal(feet.length,4);
    for(const leg of feet){
      const v=leg.geometry.attributes.position,p=new Vector3();
      let top=-Infinity,low=Infinity;
      for(let i=0;i<v.count;i++){
        p.fromBufferAttribute(v,i).add(wing.position);
        let z=p.z;
        for(let j=0;j<8;j++)z+=p.z-deckPt(z,p.x/width(z))[2];
        const gap=p.y-deckPt(z,p.x/width(z))[1];
        top=Math.max(top,gap); low=Math.min(low,gap);
      }
      assert.ok(low<0&&top>.03,[id,low,top].join(' '));
    }
    installParts(car,{wing:3,bodykit:2});
    assert.ok(!loose.includes(wing)&&!wing.parent);
    assert.ok(root.getObjectByName('Doble plano'));
    assert.equal(lights.filter(l=>l.amplitude===.28).length,4);
  });
}
