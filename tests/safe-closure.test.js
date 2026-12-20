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

test('a detour around the outer hairpin fits in a single undo step',()=>{
  const pieces=['curve-wide-left','curve-wide-right','curve-wide-left','curve-wide-right','hairpin-right'];
  const doc=new TrackEditorDocument({...defaultEditorDocument(),pieces});
  doc.closeCircuit();
  const result=doc.value.pieces;
  assert.deepEqual(result.slice(0,pieces.length),pieces);
  assert.ok(result.length>=pieces.length+4);
  const layout=compileLayout(result);
  assert.ok(layout.closed);
  assert.deepEqual(layout.errors,[]);
  assert.deepEqual(layout.crossings,[]);
  assert.deepEqual(closeTrackLayout(pieces),result);
  doc.undo();
  assert.deepEqual(doc.value.pieces,pieces);
});

test('the alternate route can cross above an obstructed exit and return to start height',()=>{
  const pieces=['curve-medium-right','curve-medium-left','curve-wide-right','curve-wide-right','curve-wide-left','hairpin-left'];
  const result=closeTrackLayout(pieces,3);
  const layout=compileLayout(result,10,3);
  assert.ok(layout.closed);
  assert.deepEqual(layout.errors,[]);
  assert.ok(layout.crossings.length>0);
  assert.ok(layout.crossings.every(c=>c.clearance>=5));
  assert.ok(layout.maxGrade<=.22);
  assert.ok(Math.abs(layout.points.at(-1).y-3)<.001);
  assert.deepEqual(result.slice(0,pieces.length),pieces);
});

test('a missing quarter turn needs only one matching curve',()=>{
  for(const side of ['left','right']){
    const pieces=Array(3).fill('curve-medium-'+side);
    const result=closeTrackLayout(pieces);
    assert.equal(result.length,4);
    assert.equal(result[3].radius,24);
    assert.ok(compileLayout(result).closed);
  }
});

test('a low second bridge can be reached by raising its approach without dropping pieces',()=>{
  const pieces=['straight-long','straight-long','curve-wide-left','curve-wide-left','curve-wide-left',
    'ramp-up','bridge','curve-wide-right','ramp-down','curve-wide-right','curve-wide-right',
    'bridge','ramp-up','ramp-up','bumps','bank-left','bank-left','ramp-down','ramp-down',
    'jump','jump','jump','jump','straight-32','straight-32','arc-12-120-left'];
  const doc=new TrackEditorDocument({...defaultEditorDocument(),pieces});
  doc.closeCircuit();
  const layout=compileLayout(doc.value.pieces);
  assert.ok(layout.closed);
  assert.deepEqual(layout.errors,[]);
  assert.equal(layout.sections[11].startHeight,6);
  assert.equal(layout.sections[10].spec.rise,6);
  assert.deepEqual(doc.value.pieces.slice(0,26).map(p=>p.id||p),pieces);
  doc.undo();
  assert.deepEqual(doc.value.pieces,pieces);
});
