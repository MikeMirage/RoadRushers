import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {buildCar} from '../studio/p2/cars.js';
import {voicing} from '../studio/p2/film-audio.js';
import {VEHICLES} from '../src/game-catalog.js';
import {motorLoops} from '../src/engine-voice.js';

for(const [id,length,wb,h,motor,gears,part] of [
 ['ingol',4201,2505,1344,'I5 T',7,'Faro de arista'],
 ['fuji',4240,2570,1320,'F4',6,'Branquia de aleta'],
 ['azur',4180,2420,1261,'I4 T',7,'Faro de largo alcance'],
 ['vantor',4465,2704,1273,'V8 TT',8,'Cinta ahumada'],
]){
  test(id+' dimensions, unfurled bonnet, seated optics and common engine',()=>{
    const spec=VEHICLES.find(v=>v.id===id).powertrain;
    assert.equal(voicing(id).powertrain,spec);
    assert.equal(spec.engine,motor);
    assert.equal(spec.gears,gears);
    for(const service of [false,true]){
      const {opt:o,body,lights}=buildCar(id,{batch:false,service});
      assert.deepEqual([o.nose-o.back,o.front-o.rear,o.h].map(k=>Math.round(k*1000)),[length,wb,h]);
      assert.ok(body.getObjectByName(part));
      assert.equal(lights.filter(l=>l.amplitude===1).length,2);
      assert.equal(lights.filter(l=>l.amplitude===.28).length,0);
      assert.ok(lights.filter(l=>l.o.userData.projector).length>=4);
      const meshes=body.getObjectsByProperty('name','Cubierta');
      assert.ok(meshes.length>0);
      for(const {geometry:g} of meshes){
        const at=i=>new Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i));
        for(let i=0;i<g.index.count;i+=3){
          const a=at(i);
          assert.ok(at(i+1).sub(a).cross(at(i+2).sub(a)).y>0,id+' deck '+i);
        }
      }
    }
  });
}
test('five-cylinder exhaust retains the 2.5 engine order at reference speed',()=>{
  const sampleRate=24000,ctx={sampleRate,createBuffer(_,n){
    const data=new Float32Array(n);
    return {getChannelData:()=>data};
  }};
  const {cylinders,signature}=voicing('ingol');
  assert.equal(cylinders,5);
  const [gas]=motorLoops(ctx,signature);
  const a=gas.getChannelData(0);
  assert.ok(a.every(Number.isFinite));
  function level(f){
    let x=0,y=0;
    for(let i=0;i<a.length;i++){
      const phase=i*2*Math.PI*f/sampleRate;
      x+=Math.cos(phase)*a[i];y+=Math.sin(phase)*a[i];
    }
    return Math.hypot(x,y)/a.length;
  }
  // 3600 rpm at the crank, five combustions every two revolutions.
  assert.ok(level(150)>.04);
  assert.ok(level(150)>3*Math.max(level(120),level(180)));
});
