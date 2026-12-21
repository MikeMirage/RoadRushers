import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,Vector2,Vector3} from 'three';
import {Circuit} from '../src/circuit.js';
import {sites} from '../src/mallorca-route.js';
import {palmaCourse,palmaGround,palmaSection} from '../src/mallorca-palma.js';
import {palmaArt} from '../src/palma-art.js';
import {buildForestGround} from '../src/sweden-ground.js';
import {exposeRallyProps} from '../src/rally-anchors.js';
import {SEA} from '../src/rally-water.js';

const c=new Circuit(palmaCourse()),s=sites(c);
const section=m=>({...palmaSection(c,m,s),half:c.widthAt(m/c.length)*.5});

test('Palma closes on the grid, climbs through the 120° left and narrows into Cort',()=>{
  assert.ok(c.closed&&c.layout.gap<.01);
  assert.deepEqual(c.layout.errors,[]);
  assert.deepEqual(c.layout.crossings,[]);
  assert.deepEqual(section(c.length),section(0));
  const climb=c.layout.sections.find(p=>p.from>s.portella&&p.spec.angle>=120);
  assert.equal(climb.spec.direction,'left');
  assert.ok(climb.endHeight-climb.startHeight>=6);
  assert.ok(section(s.cort).half<section(s.marina).half);
  assert.equal(section(s.cort).cobble,1);
  assert.equal(section(s.riera+185).cobble,1);
});

test('the sea, the reflecting pool and Sa Riera are separate from the driving surface',()=>{
  for(let m=0;m<=c.length;m+=3){
    const g=section(m);
    for(const x of [-g.half,0,g.half]){
      assert.equal(palmaGround(g,x),0);
      assert.ok(c.at(m/c.length,x).y>SEA);
    }
  }
  const dock=section(44),lake=section(s.seu+167),canal=section(s.riera+155);
  assert.ok(palmaGround(dock,-19)<SEA&&palmaGround(dock,19)>SEA);
  assert.ok(palmaGround(lake,13)<SEA&&palmaGround(lake,23)>SEA);
  assert.ok(palmaGround(canal,-16)<SEA);
  for(const x of [-25,-8,16])assert.ok(palmaGround(canal,x)>SEA);
});

test('Palma keeps buildings and trees clear, floats its fleet and lights both banks in rain',()=>{
  const root=new Group();
  const u={skogTime:{value:0},skogWet:{value:0},cloud:{value:0},isWind:{value:new Vector2()},nightMix:{value:0}};
  buildForestGround(c,root,u);
  let seed=43;
  const frame=palmaArt(c,root,u,()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296);
  exposeRallyProps(root);
  const {rallyAt:at,rallyProps}=root.userData;
  assert.ok(rallyProps.some(prop=>prop.hull));
  for(const prop of rallyProps){
    if(prop.hull){
      for(const q of prop.hull)assert.ok(at(q.x,q.z).d>1,prop.pieces[0].mesh.name);
    }else assert.ok(at(prop.x,prop.z).d>prop.radius,prop.pieces[0].mesh.name);
  }
  const church=root.getObjectByName('palma-la-seu');
  const garden=root.getObjectByName('palma-parc-jardins');
  const pool=root.getObjectByName('palma-parc-estany');
  // Draw the structural silhouettes into the shadow map and restore the
  // complete rose, mouldings and foliage for the following colour pass.
  for(const mesh of [church,garden]){
    const g=mesh.geometry;
    mesh.onBeforeShadow();
    assert.ok(g.drawRange.count>1000&&g.drawRange.count<g.index.count);
    mesh.onAfterShadow();
    assert.ok(g.drawRange.count>=g.index.count);
  }
  const matrix=new Matrix4(),point=new Vector3();
  const banks=pool.geometry.attributes.position;
  pool.updateMatrixWorld();
  let raised=0;
  for(let i=0;i<banks.count;i++){
    point.fromBufferAttribute(banks,i).applyMatrix4(pool.matrixWorld);
    if(point.y>0){
      assert.ok(at(point.x,point.z).d>1,'Parc de la Mar');
      raised++;
    }else assert.ok(point.y>SEA&&point.y<SEA+.05);
  }
  assert.ok(raised>=3&&raised<=banks.count-3);
  for(const name of ['palma-iots','palma-velers']){
    let count=0;
    for(const batch of root.children.filter(o=>o.name===name)){
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,matrix);
        for(const z of [-7,0,8]){
          point.set(0,0,z).applyMatrix4(matrix);
          assert.ok(Math.abs(point.y-SEA)<.001&&at(point.x,point.z).height<SEA);
        }
        count++;
      }
    }
    assert.ok(count>5,name);
  }
  const blocks=root.children.filter(o=>o.name==='palma-casas-box');
  assert.ok(blocks.length);
  for(const batch of blocks){
    const {count}=batch;
    assert.equal(batch.geometry.attributes.tiled.count,count);
    batch.onBeforeShadow();
    assert.ok(batch.count>=batch.userData.palmaShells&&batch.count<=count);
    batch.onAfterShadow();
    assert.equal(batch.count,count);
    batch.count=batch.userData.palmaShells;
    batch.onBeforeShadow();
    assert.equal(batch.count,batch.userData.palmaShells);
    batch.onAfterShadow();
    assert.equal(batch.count,batch.userData.palmaShells);
    batch.count=count;
  }
  const halo=root.getObjectByName('palma-fanals-halo');
  const bulb=root.getObjectByName('palma-fanals-glow');
  const posts=root.getObjectByName('palma-fanals');
  const bridge=root.getObjectByName('palma-riera');
  const pose=m=>({...c.at(m/c.length),progress:m/c.length});
  const stream=pose(s.riera+126);
  assert.equal(bulb.count,51);
  assert.equal(posts.count,bulb.count);
  assert.equal(halo.geometry.instanceCount,bulb.count);
  // Reflection stations on both banks, lantern glass and the atmospheric
  // halo must remain coincident, including on the cambered bends.
  for(let i=0;i<17;i++){
    const t=(s.riera+78+18*i)/c.length,half=c.widthAt(t)*.5;
    for(const [side,x] of [half+1.62,-half-1.62,-half-18.62].entries()){
      const j=3*i+side,p=c.at(t,x),y=at.contactHeight(p.x,p.z);
      const light=new Vector3(p.x,y+4.18,p.z);
      posts.getMatrixAt(j,matrix);
      assert.ok(point.setFromMatrixPosition(matrix).distanceTo(new Vector3(p.x,y,p.z))<.001);
      bulb.getMatrixAt(j,matrix);
      assert.ok(point.setFromMatrixPosition(matrix).distanceTo(light)<.001);
      assert.ok(point.fromBufferAttribute(halo.geometry.attributes.lamp,j).distanceTo(light)<.001);
    }
  }
  frame(stream,0,true,{cloud:0});
  const clear=bulb.material.color.clone();
  assert.ok(bridge.visible&&!halo.visible);
  const vertices=bridge.geometry.attributes.position;
  for(let i=0;i<vertices.count;i+=13){
    point.fromBufferAttribute(vertices,i);
    assert.ok(at(point.x,point.z).d>1,'Sa Riera');
  }
  frame(stream,60,true,{cloud:1});
  assert.ok(halo.visible&&bulb.material.color.r>clear.r);
  frame(pose(s.seu),60,true,{cloud:1});
  assert.ok(!halo.visible&&!bridge.visible);
  const stonework=root.children.filter(mesh=>mesh.name.startsWith('palma-la-seu'));
  stonework.push(pool,garden);
  assert.ok(stonework.length>=5&&stonework.every(o=>o.visible));
  frame(pose(0),0,true,{cloud:0});
  assert.ok(stonework.every(o=>!o.visible));
  frame(stream,0,true,{cloud:0});
  assert.ok(clear.equals(bulb.material.color));
});
