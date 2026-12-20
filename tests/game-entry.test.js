import test from 'node:test';
import assert from 'node:assert/strict';
import {framedGame,referenceDevice} from '../src/game-entry.js';

test('portrait preview matches the iPhone 18 Pro Max display at 3x',()=>{
  const {width,height,deviceScaleFactor:scale}=referenceDevice;
  assert.deepEqual([width*scale,height*scale],[1320,2868]);
  assert.equal(scale,3);
  assert.equal(framedGame('',true,true),true);
  assert.equal(framedGame('?abrir=garaje',true,true),true);
});

test('mobile, editor, autopilot, and embedded views keep native dimensions',()=>{
  assert.equal(framedGame('',false,true),false);
  assert.equal(framedGame('?vista=movil',true,false),false);
  for(const search of ['?abrir=circuitos','?autopilot=1','?vista=libre'])
    assert.equal(framedGame(search,true,true),false);
});
