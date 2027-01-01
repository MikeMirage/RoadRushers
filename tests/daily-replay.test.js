import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeReplay,decodeReplay,rivalsFrom} from '../web/daily/replay.js';
import {sampleGhost} from '../src/ghost.js';

test('La traza del reto conserva el cruce al milisegundo sin datos personales ni mandos',()=>{
  const lap={version:1,duration:300.0001,frames:Array.from({length:6001},(_,i)=>[i*.05,i*.125,2,3,7,0,0,.4,21,60])};
  lap.frames.at(-1)[0]=lap.duration;
  const encoded=encodeReplay(lap,300000);
  assert.ok(encoded.length<=1800);
  assert.equal(encoded[0].length,7);
  const record=decodeReplay(encoded,300000);
  assert.equal(sampleGhost(record,300).x,750);
  assert.equal(sampleGhost(record,300.001),null);
  assert.equal(sampleGhost(record,0).x,0);
  assert.equal(sampleGhost(record,15).x,37.5);
  assert.equal(decodeReplay(encoded,299999),null);
  encoded[5][1]=Infinity;
  assert.equal(decodeReplay(encoded,300000),null);
});
test('Solo se reproducen las cuatro referencias vecinas disponibles y los empates se distinguen por ordinal',()=>{
  const replay=[[0,1,2,3,0,0,0],[25000,5,6,7,0,0,0]];
  const rows=[-3,-2,-1,0,1,2,2,3].map(delta=>({place:4,delta,ms:25000,replay}));
  assert.deepEqual(rivalsFrom(rows).map(r=>r.delta),[-2,-1,1,2]);
  rows[2].replay=null;
  assert.deepEqual(rivalsFrom(rows).map(r=>r.delta),[-2,1,2]);
  assert.deepEqual(rivalsFrom(null),[]);
});
