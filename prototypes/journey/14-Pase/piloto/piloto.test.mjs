import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=name=>readFileSync(new URL(name,import.meta.url));
const {D,H,crop,orientation,elevation,car,metrics}=JSON.parse(read('qa.json'));
const env={window:{}};
runInNewContext(read('piloto.js').toString(),env);
const frame=env.window.prlPiloto;
test('Silver S15, 21 WebP transparentes y distintos en orden de −60° a +60°',()=>{
  assert.equal(car,'Silver S15');
  assert.equal(metrics.length,21);
  assert.equal(new Set(metrics.map(m=>frame(m.angle))).size,21);
  for(const [i,m] of metrics.entries()){
    assert.equal(m.angle,-60+i*6);
    const file=read('s15-'+String(i).padStart(2,'0')+'.webp');
    assert.equal(frame(m.angle),'data:image/webp;base64,'+file.toString('base64'));
    assert.equal(file.subarray(8,16).toString(),'WEBPVP8X');
    assert.ok(file[20]&16);
    assert.equal(file.readUIntLE(24,3)+1,D);
    assert.equal(file.readUIntLE(27,3)+1,D);
    assert.equal(m.cx,D/2);
    assert.equal(m.cy,D/2);
    assert.ok(Math.min(m.l,m.t,D-1-m.r,D-1-m.b)>=6);
  }
});
test('Se elige la orientación más cercana con topes y rumbo ascendente por defecto',()=>{
  for(const [degrees,expected] of [[-89,-60],[73,60],[undefined,0],[NaN,0],[2.99,0],[3,6],[-3,0],[-3.01,-6],[31,30],[35,36]])
    assert.equal(frame(degrees),frame(expected));
});

test('Vista trasera con el morro apuntando arriba y el giro positivo hacia la derecha',()=>{
  assert.equal(orientation,'rear');
  assert.equal(elevation,32);
  assert.deepEqual([D,H,crop],[256,768,490]);
  for(const m of metrics){
    assert.ok(m.forwardZ<0);
    const angle=Math.atan2(m.forwardX,-m.forwardZ)*180/Math.PI;
    assert.ok(Math.abs(angle-m.angle)<1e-8);
  }
});
