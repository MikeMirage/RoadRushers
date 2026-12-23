import test from 'node:test';
import assert from 'node:assert/strict';
import {warmGarage} from '../web/loading.js';

test('La precarga respeta ahorro, red lenta, pestañas ocultas y cambio a carrera',()=>{
  let idle,loads=0,hub=true;
  const connection={saveData:true};
  const env={navigator:{connection},document:{hidden:false},requestIdleCallback:fn=>{idle=fn;}};
  const warm=()=>warmGarage(()=>hub,async()=>{loads++;},env);
  warm();
  connection.saveData=false;connection.effectiveType='slow-2g';warm();
  assert.equal(idle,undefined);
  connection.effectiveType='4g';warm();hub=false;idle();
  hub=true;warm();env.document.hidden=true;idle();
  assert.equal(loads,0);
  env.document.hidden=false;warm();idle();warm();
  assert.equal(loads,1);
});
