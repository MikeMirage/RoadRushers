import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,CustomBlending,Group,Matrix4,NormalBlending,PerspectiveCamera,Raycaster,ShaderLib,Vector2,Vector3} from 'three';
import {Circuit} from '../src/circuit.js';
import {formentorCourse,formentorSections,pollencaQuays} from '../src/mallorca-formentor.js';
import {mallorcaSection,mallorcaGround,mallorcaPracticeSection,mallorcaSites} from '../src/mallorca-stage.js';
import {SEA} from '../src/rally-water.js';
import {exposeRallyProps} from '../src/rally-anchors.js';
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
  const beach=mallorcaSection(c,78);
  assert.ok(beach.elevation+mallorcaGround(beach,-15).height>SEA);
  for(const [m,x] of [[78,-39],[pollencaQuays.fishing,-20],[pollencaQuays.channel-6,-20],[s.colomer+59,51],[s.platja+60,-28],[s.ferestes+70,33]]){
    const sec=mallorcaSection(c,m);
    assert.ok(sec.elevation+mallorcaGround(sec,x).height<SEA,m+' m');
  }
  assert.equal(mallorcaGround(mallorcaSection(c,s.fumat+96),0).sheltered,true);
  assert.equal(mallorcaGround(mallorcaSection(c,s.fumat+22),0).sheltered,false);
});

function scenery(){
  const root=new Group(),u={skogWet:{value:0},skogTime:{value:0},isWind:{value:new Vector2()},
    skogFocus:{value:new Vector3()},bolt:{value:0},nightMix:{value:0}};
  buildForestGround(c,root,u);
  let seed=231;
  const next=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const update=formentorArt(c,root,u,next);
  exposeRallyProps(root);
  return {root,u,update};
}

const {root,u,update}=scenery();

const goats=root.children.filter(mesh=>/^formentor-cabras-(goat|cabra|cabrit)$/.test(mesh.name));
const ledges=root.children.filter(mesh=>mesh.name==='formentor-cabras-ledge');

test('each boc, doe and kid has four hooves resting on a rock outside the driving lane',()=>{
  const terrain=root.userData.rallyAt,matrix=new Matrix4();
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.03);
  root.updateMatrixWorld();
  for(const kind of ['goat','cabra','cabrit']){
    const herds=goats.filter(mesh=>mesh.name==='formentor-cabras-'+kind);
    assert.ok(herds.reduce((count,herd)=>count+herd.count,0)>=15);
    const {position,flex}=herds[0].geometry.attributes;
    assert.ok(position.array.every(Number.isFinite));
    const feet=new Map();
    for(let j=0;j<position.count;j++)if(position.getY(j)<.001){
      const p=new Vector3().fromBufferAttribute(position,j);
      assert.equal(flex.getX(j),0);
      feet.set(p.x+','+p.z,p);
    }
    assert.equal(feet.size,4);
    for(const herd of herds)for(let i=0;i<herd.count;i++){
      herd.getMatrixAt(i,matrix);
      const e=matrix.elements,ground=terrain(e[12],e[14]);
      assert.ok(ground.d>1.5);
      assert.ok(e[13]>ground.height&&e[13]<ground.height+1);
      for(const hoof of feet.values()){
        const p=ray.ray.origin.copy(hoof).applyMatrix4(matrix);
        p.y+=.015;
        const hit=ray.intersectObjects(ledges,false)[0];
        assert.ok(hit&&Math.abs(hit.distance-.015)<.005,kind+' at '+p.x+', '+p.z);
      }
    }
  }
});

test('the original 21 boulders remain the only herd obstacles',()=>{
  const anchors=root.userData.rallyProps.filter(a=>a.pieces.some(p=>p.mesh.name.startsWith('formentor-cabras-')));
  assert.equal(anchors.length,21);
  for(const a of anchors){
    assert.equal(a.kind,'rock');
    assert.equal(a.radius,1.21);
    assert.equal(a.height,2.9);
    assert.equal(a.pieces.length,1);
    assert.ok(ledges.includes(a.pieces[0].mesh));
  }
});

test('herds react to the replay car and clock, including shadows and direct photo rendering',()=>{
  const buck=goats.find(mesh=>mesh.name.endsWith('-goat'));
  const {material,customDepthMaterial}=buck;
  for(const [mat,source] of [[material,ShaderLib.lambert],[customDepthMaterial,ShaderLib.depth]]){
    const shader={...source,uniforms:{}};
    mat.onBeforeCompile(shader);
    assert.equal(shader.uniforms.skogFocus,u.skogFocus);
    assert.equal(shader.uniforms.skogTime,u.skogTime);
    assert.match(shader.vertexShader,/poseGoat\((posed|transformed),/);
  }
  for(const herd of goats){
    assert.equal(herd.customDepthMaterial,customDepthMaterial);
    assert.deepEqual(new Set(herd.geometry.attributes.flex.array),new Set([-1,0,1,2]));
  }
  for(const mesh of [buck,ledges[0]]){
    for(const target of [{depthTexture:{}},{},null]){
      mesh.onBeforeRender({getRenderTarget:()=>target});
      assert.equal(mesh.material.blending,target?.depthTexture?CustomBlending:NormalBlending);
    }
  }
  update(c.at(0),0,true);
  assert.ok(goats.every(mesh=>!mesh.visible));
  for(const m of [s.albercutx+25,c.length-93]){
    update(c.at(m/c.length),m/20,true);
    const visible=new Set(goats.filter(mesh=>mesh.visible).map(mesh=>mesh.name));
    assert.equal(visible.size,3);
  }
});

test('the lighthouse restores its beam and four flashes on replay',()=>{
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

test('the limestone coastline reaches the sea and leaves the Albercutx sunset open',()=>{
  const cliffs=root.children.filter(o=>o.name.startsWith('formentor-caliza-'));
  const terrain=root.userData.rallyAt;
  let height=0;
  for(const {name,geometry:g} of cliffs){
    const p=g.attributes.position;
    assert.ok(p.array.every(Number.isFinite),name);
    assert.ok(g.index.count>p.count,name);
    assert.equal(g.attributes.stone.count,p.count);
    g.computeBoundingBox();
    if(!name.startsWith('formentor-caliza-tall-'))assert.ok(g.boundingBox.min.y<SEA,name);
    height=Math.max(height,g.boundingBox.max.y);
    for(let i=0;i<p.count;i++)assert.ok(terrain(p.getX(i),p.getZ(i)).d>1,name);
  }
  assert.ok(height>200);
  const foam=root.getObjectByName('formentor-rompiente');
  const {data}=foam.material.uniforms.kelp.value.image;
  assert.ok(data.includes(0)&&data.includes(255));
  assert.ok(Math.abs(foam.geometry.attributes.position.getY(0)-SEA)<.08);
  assert.equal(foam.material.uniforms.bolt,u.bolt);
  // At the 1,855 m bend the sun passes between the stacks and the right
  // headland. Sample rays across the disk, from the high chase position.
  const eye=c.at(1840/c.length),ray=new Raycaster();
  for(const degrees of [34,36,38]){
    const az=degrees*Math.PI/180;
    ray.set(new Vector3(eye.x,eye.y+8,eye.z),new Vector3(Math.sin(az),.034,Math.cos(az)).normalize());
    assert.deepEqual(ray.intersectObjects(cliffs,false),[]);
  }
});

test('the low wooded ridges close both gaps at sea level from the port drone',()=>{
  const camera=new PerspectiveCamera(45,940/480,.1,700),ray=new Raycaster();
  camera.position.set(-34,20,56);
  camera.lookAt(-20,0,111);
  camera.updateMatrixWorld();
  for(const [name,xs] of [['boquer',[.04,.145,.19,.24]],['avancada',[.69,.757,.80,.824]]]){
    const ridge=root.getObjectByName('formentor-caliza-'+name);
    for(const x of xs)for(const y of [.13,.15]){
      ray.setFromCamera(new Vector2(2*x-1,1-2*y),camera);
      const hit=ray.intersectObject(ridge,false)[0];
      assert.ok(hit&&hit.point.y>SEA,name+' at '+x+', '+y);
    }
  }
});

test('the lighthouse approach clears both stands and the braking lane, with grounded shoreline rocks',()=>{
  const end=c.at(1),matrix=new Matrix4(),box=new Box3(),v=new Vector3();
  const housing=root.getObjectByName('formentor-far-gable');
  const reef=root.getObjectByName('formentor-esculls-reef');
  assert.equal(housing.count,2);
  assert.equal(reef.material.uniforms.flash,u.bolt);
  for(const mesh of root.children){
    const name=mesh.name;
    if(!mesh.isInstancedMesh||mesh.material.transparent||
      !(name.startsWith('formentor-esculls-')||name.startsWith('formentor-far-')))continue;
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
      const {min,max}=box;
      if(max.z>end.z-18&&min.z<end.z+14)
        assert.ok(max.x<end.x-18||min.x>end.x+18,name+' in spectator area');
      if(min.z<end.z+48)
        assert.ok(max.x<end.x-6||min.x>end.x+6,name+' in braking lane');
      if(mesh!==reef)continue;
      // Past the finish the mesh extends the final flat cross-section.
      const vertices=mesh.geometry.attributes.position;
      let below=false,above=false;
      for(let j=0;j<vertices.count&&!(above&&below);j++){
        v.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
        const h=root.userData.rallyAt.contactHeight(v.x,Math.min(v.z,end.z));
        if(v.y<h)below=true;
        else above=true;
      }
      assert.ok(below&&above,'rock '+i+' must intersect the shore');
    }
  }
});
