import test from 'node:test';
import assert from 'node:assert/strict';
import { closeTrackLayout } from '../src/track-closure.js';
import { compileLayout } from '../src/track-pieces.js';
import { TrackEditorDocument,defaultEditorDocument } from '../src/track-editor-state.js';

test('an unsafe fallback leaves both document and history untouched',()=>{
  const pieces=[{id:'straight',length:30},{id:'curve-medium-left',angle:275,radius:22}];
  assert.deepEqual(compileLayout(pieces).errors,[]);
  const doc=new TrackEditorDocument({...defaultEditorDocument(),pieces});
  const before=structuredClone(doc.value);
  assert.throws(()=>doc.closeCircuit(),/cierre seguro/);
  assert.deepEqual(doc.value,before);
  assert.equal(doc.undoStack.length,0);
});

test('automatic connectors respect driving margins in both directions',()=>{
  for(const side of ['left','right'])for(const angle of [45,90,135,180,225,270,275]){
    const pieces=['straight',{id:'curve-medium-'+side,angle,radius:22}];
    let result;
    try{result=closeTrackLayout(pieces)}catch(error){
      assert.match(error.message,/cierre seguro/);
      assert.ok(angle>180);
      continue;
    }
    const layout=compileLayout(result);
    assert.ok(layout.closed);
    assert.deepEqual(layout.errors,[]);
    assert.ok(layout.crossings.every(c=>c.clearance>=5));
    assert.ok(layout.minRadius>=16);
    assert.ok(layout.maxGrade<=.22);
  }
});
