import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Vector2} from 'three';
import {Circuit} from '../src/circuit.js';
import {formentorCourse,formentorSections} from '../src/mallorca-formentor.js';
import {mallorcaSection,mallorcaGround,mallorcaPracticeSection,mallorcaSites} from '../src/mallorca-stage.js';
import {SEA} from '../src/rally-water.js';
import {buildForestGround} from '../src/sweden-ground.js';
import {formentorArt} from '../src/formentor-art.js';

const c=new Circuit(formentorCourse()),s=mallorcaSites(c);

test('Formentor climbs to a single 180° turn and descends on an adjacent road',()=>{
  assert.equal(c.closed,false);
  assert.deepEqual(c.layout.crossings,[]);
  assert.deepEqual(c.layout.errors,[]);
  const starts=Object.keys(formentorSections).map(key=>mallorcaPracticeSection(c,key).metres);
  assert.deepEqual(starts,[s.creueta,s.colomer,s.albercutx,s.baixada,s.platja,s.fumat,s.ferestes,s.far,s.meta]);
  const hairpins=c.layout.sections.filter(part=>part.spec.angle===180);
  assert.equal(hairpins.length,1);
  const [turn]=hairpins;
  assert.equal(turn.to,s.baixada);
  assert.equal(turn.startHeight,c.layout.maxHeight);
  assert.ok(turn.startHeight>c.at(s.colomer/c.length).y+50);
  // The approach and departure meet the turn at opposite tangents. The
  // folded arms match in plan and elevation, with a full U between them.
  for(let d=0;d<415;d+=5){
    const a=c.at((turn.from-d)/c.length),b=c.at((turn.to+d)/c.length);
    assert.ok(Math.abs(a.x-b.x)<.01);
    assert.ok(Math.abs((b.z-a.z)-2*turn.spec.radius)<.01);
    assert.ok(Math.abs(a.y-b.y)<.01);
    assert.ok(Math.cos(a.heading-b.heading)<-.999);
  }
  assert.ok(c.widthAt((s.baixada+240)/c.length)>c.widthAt((s.fumat+107)/c.length)+1);
});

test('the cliff, port and beach reach the sea without wetting the driving surface',()=>{
  for(let m=0;m<c.length;m+=3){
    const sec=mallorcaSection(c,m);
    assert.ok(Math.abs(sec.coast)<=1);
    assert.ok(sec.elevation>SEA);
    for(const x of [-sec.half,0,sec.half])assert.equal(mallorcaGround(sec,x).height,0);
  }
  for(const [m,x] of [[78,-15],[s.colomer+59,51],[s.platja+60,-28],[s.ferestes+70,33]]){
    const sec=mallorcaSection(c,m);
    assert.ok(sec.elevation+mallorcaGround(sec,x).height<SEA,m+' m');
  }
  assert.equal(mallorcaGround(mallorcaSection(c,s.fumat+96),0).sheltered,true);
  assert.equal(mallorcaGround(mallorcaSection(c,s.fumat+22),0).sheltered,false);
});

test('goats stand off-road and the lighthouse restores its beam and four flashes on replay',()=>{
  const root=new Group(),u={skogWet:{value:0},skogTime:{value:0},isWind:{value:new Vector2()}};
  buildForestGround(c,root,u);
  let seed=231;
  const next=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const update=formentorArt(c,root,u,next);
  const goats=root.children.filter(mesh=>mesh.name==='formentor-cabras-goat');
  const terrain=root.userData.rallyAt,matrix=new Matrix4();
  assert.ok(goats.length>=3);
  for(const herd of goats){
    assert.ok(herd.geometry.attributes.position.array.every(Number.isFinite));
    for(let i=0;i<herd.count;i++){
      herd.getMatrixAt(i,matrix);
      const e=matrix.elements,ground=terrain(e[12],e[14]);
      assert.ok(ground.d>1.5);
      assert.ok(e[13]>ground.height&&e[13]<ground.height+1);
    }
  }
  const beam=root.getObjectByName('formentor-haz-giratorio'),pose=c.at(1);
  update(c.at(0),0,true);
  assert.equal(beam.visible,false);
  update(pose,2,true);
  assert.equal(beam.visible,true);
  const first=beam.matrix.clone();
  update(pose,7,true);
  assert.ok(!beam.matrix.equals(first));
  update(pose,22,true);
  assert.ok(beam.matrix.equals(first));
  let peaks=0,lit=false;
  for(let j=0;j<200;j++){
    update(pose,j*.1,true);
    const bright=beam.material.uniforms.strength.value>1.09;
    if(bright&&!lit)peaks++;
    lit=bright;
  }
  assert.equal(peaks,4);
  update(pose,2,false);
  const quiet=beam.matrix.clone();
  update(pose,14,false);
  assert.ok(beam.matrix.equals(quiet));
});
