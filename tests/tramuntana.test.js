import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector2,Vector3,Matrix4,Raycaster} from 'three';
import {Circuit} from '../src/circuit.js';
import {developerRace} from '../src/developer.js';
import {RaceSession} from '../src/race.js';
import {TestPilot} from '../src/test-pilot.js';
import {FIXED_STEP} from '../src/timing.js';
import {sites} from '../src/mallorca-route.js';
import {tramuntanaCourse,tramuntanaSection,tramuntanaGround} from '../src/mallorca-tramuntana.js';
import {tramuntanaArt} from '../src/tramuntana-art.js';
import {tramuntanaKit} from '../src/tramuntana-kit.js';
import {foradada} from '../src/tramuntana-foradada.js';
import {buildForestGround} from '../src/sweden-ground.js';
import {exposeRallyProps} from '../src/rally-anchors.js';
import {SEA} from '../src/rally-water.js';

const c=new Circuit(tramuntanaCourse()),s=sites(c);
const sec=m=>({...tramuntanaSection(c,m,s),m,half:c.widthAt(m/c.length)*.5,elevation:c.at(m/c.length).y});

test('the full contact grid clears the square without a queue before the first bend',()=>{
  const settings=developerRace('mallorca-tramuntana','coda',15).settings;
  const race=new RaceSession(c,settings.vehicle,settings.raceRules),pilot=new TestPilot(c);
  const player=race.player.drive,mode={...settings,race};
  const slow=new Float32Array(race.racers.length);
  assert.equal(race.racers.length,16);
  for(let tick=0;tick<14/FIXED_STEP;tick++){
    const action=pilot.input(FIXED_STEP,player,mode);
    race.step(FIXED_STEP,action,mode.surface,mode.weather,mode.pace);
    if(race.elapsed<5)continue;
    for(const [i,r] of race.racers.entries()){
      slow[i]=r.drive.speed<3?slow[i]+FIXED_STEP:0;
      assert.ok(slow[i]<1,r.id);
    }
  }
  assert.ok(player.road.progress*c.length>s.cartoixa+35);
});

test('the climb tightens through alternating hairpins before dropping to the flat quay',()=>{
  assert.deepEqual(c.layout.errors,[]);
  assert.deepEqual(c.layout.crossings,[]);
  const turns=c.layout.sections.filter(p=>p.from>=s.coll&&p.from<s.cim&&p.spec.angle>120);
  assert.ok(turns.length>=5);
  for(const [i,p] of turns.entries()){
    assert.ok(p.spec.radius<30&&p.endHeight>p.startHeight);
    if(i)assert.notEqual(p.spec.direction,turns[i-1].spec.direction);
  }
  assert.ok(sec(s.cim).elevation-sec(s.soller).elevation>100);
  assert.ok(c.layout.points.every(p=>p.distance<s.port||p.y===0));
});

test('cliffs drop towards the sea, the quay stays level and the track clears the water',()=>{
  for(let m=0;m<=c.length;m+=3){
    const g=sec(m);
    for(const x of [-g.half,0,g.half])assert.equal(tramuntanaGround(g,x),0);
  }
  for(const m of [s.miramar+101,s.foradada+28,s.port+60]){
    const g=sec(m);
    assert.ok(g.elevation+tramuntanaGround(g,g.half+22)<SEA);
    assert.ok(g.elevation+tramuntanaGround(g,-g.half-22)>SEA);
  }
  const port=sec(s.port+60);
  assert.equal(tramuntanaGround(port,port.half+3.3),0);
  for(const d of [108,119,129])assert.equal(sec(s.soller+d).tunnel,1);
  for(const d of [92,144])assert.equal(sec(s.soller+d).tunnel,0);
});

test('Sa Foradada has a continuous neck, a real opening and replay-safe surf',()=>{
  const root=new Group(),kit=tramuntanaKit(c,root),u={skogTime:{value:42.25}};
  const update=foradada(kit,s,u);
  const headland=root.getObjectByName('tramuntana-foradada-bancals');
  const cliff=root.getObjectByName('tramuntana-foradada-forat');
  const surf=root.getObjectByName('tramuntana-foradada-rompents');
  const solid=[headland,cliff];
  const pose=m=>({...c.at(m/c.length),progress:m/c.length});
  const view=pose(1047);
  kit.cull(view);
  update(view,true);
  assert.ok(solid.every(o=>o.visible)&&surf.visible);
  assert.equal(surf.material.uniforms.clock.value,42.25);
  update(view,false);
  assert.equal(surf.material.uniforms.clock.value,0);
  // Probe both halves of the neck from inland to seaward, excluding the
  // foam. A detached arch or a gap in the staircase should fail the test.
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,500);
  for(const [x,z,q,w] of [[35,944,284,1018],[284,1018,381,1088]]){
    for(let i=0;i<=40;i++){
      ray.ray.origin.set(x+(q-x)*i/40,124,z+(w-z)*i/40);
      assert.ok(ray.intersectObjects(solid,false)[0]?.point.y>SEA);
    }
  }
  // Looking out from the high chase camera, daylight goes through the
  // eye of the cape. The four neighbouring rays must all strike rock.
  ray.ray.origin.set(-22.64,65.64,926.99);
  const through=(x,y,z)=>{
    ray.ray.direction.set(x,y,z).sub(ray.ray.origin).normalize();
    return ray.intersectObjects(solid,false).length===0;
  };
  assert.ok(through(353,27.2,1099));
  for(const v of [[339,42,1094],[344,21,1096],[342,30,1083],[337,29,1103]])
    assert.ok(!through(...v));
  kit.cull(pose(s.soller));
  assert.ok(!headland.visible&&!cliff.visible&&!surf.visible);
});

function scenery(){
  const root=new Group();
  const u={skogTime:{value:0},skogWet:{value:0},isWind:{value:new Vector2()}};
  buildForestGround(c,root,u);
  let seed=Math.round(c.length*100);
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const frame=tramuntanaArt(c,root,u,random);
  exposeRallyProps(root);
  return {root,frame};
}

test('the coastal spur supports the marble terrace and leaves the road and the cape clear',()=>{
  const {root}=scenery(),{rallyAt}=root.userData;
  const ledges=root.children.filter(o=>o.name==='tramuntana-litoral');
  const land=[...ledges,root.getObjectByName('tramuntana-cala-deia'),root.getObjectByName('tramuntana-deia')];
  const p=new Vector3();
  for(const mesh of land){
    const attr=mesh.geometry.attributes.position;
    for(let i=0;i<attr.count;i++){
      p.fromBufferAttribute(attr,i);
      assert.ok(rallyAt(p.x,p.z).d>.5,mesh.name);
    }
  }
  // The visible stone terrace is embedded in a broad shoulder. A single
  // pedestal reaching up to the centre would leave air at the edges.
  const center=s.miramar+297,datum=c.at(center/c.length).y;
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const m of [-5,-3,0,3,5])for(const d of [8.5,11,14,17,20]){
    const q=c.at((center+m)/c.length,d);
    ray.ray.origin.set(q.x,datum+12,q.z);
    const y=ray.intersectObjects(ledges,false)[0]?.point.y;
    assert.ok(y>datum-1.6&&y<datum+.5);
  }
  ray.ray.origin.set(-22.64,65.64,926.99);
  ray.ray.direction.set(353,27.2,1099).sub(ray.ray.origin).normalize();
  assert.equal(ray.intersectObjects(land,false).length,0);
});

test('tram crossing and fishing boats follow replay time and solid props clear the road',()=>{
  const {root,frame}=scenery();
  const {rallyAt,rallyProps}=root.userData;
  // The two flanks meet under the road even in the high chase camera.
  // Probe both shoulders and the central valley from above the ridgeline.
  const slopes=root.children.filter(o=>o.name==='tramuntana-serra');
  const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  for(const m of [1750,1790,1810,1930,2050]){
    for(const d of [-6,0,6]){
      const p=c.at(m/c.length,d);
      down.ray.origin.set(p.x,150,p.z);
      const y=down.intersectObjects(slopes,false)[0]?.point.y;
      assert.ok(y>SEA&&y<p.y-1);
    }
  }
  for(const m of [2557,2757,3120,3268,3597,3953]){
    for(const d of [-70,-40,-6,0,6,40,70]){
      const p=c.at(m/c.length,d);
      down.ray.origin.set(p.x,280,p.z);
      const floor=down.intersectObjects(slopes,false)[0]?.point.y;
      assert.ok(floor>SEA,`gap at ${m}, offset ${d}`);
      if(Math.abs(d)<=6)assert.ok(floor<p.y-1);
    }
  }
  const tram=root.getObjectByName('tramuntana-tramvia'),boat=root.getObjectByName('tramuntana-barques');
  // The soffit follows the track for 28 m. Both edges of the driveable
  // lane retain six metres of headroom, with more above the centre.
  const vault=root.getObjectByName('tramuntana-pont-dovelles');
  assert.equal(vault.userData.playerOccluder,true);
  const up=new Raycaster(new Vector3(),new Vector3(0,1,0));
  for(const z of [1,6,12,18,26]){
    const t=(s.soller+104+z)/c.length,half=c.widthAt(t)*.5;
    for(const x of [-half,0,half]){
      const p=c.at(t,x);
      up.ray.origin.set(p.x,p.y,p.z);
      const h=up.intersectObject(vault,false)[0]?.distance;
      assert.ok(h>(x===0?7.3:6)&&h<7.5);
    }
  }
  const pose=m=>({...c.at(m/c.length),progress:m/c.length});
  const approach=pose(s.soller+71);
  frame(approach,83,true);
  assert.ok(tram.visible&&!boat.visible);
  const initial=tram.matrix.clone();
  frame(approach,84,true);
  assert.ok(!initial.equals(tram.matrix));
  frame(approach,83,true);
  assert.ok(initial.equals(tram.matrix));
  let along=tram.position.x;
  for(let t=84;t<=100;t++){
    frame(approach,t,true);
    assert.ok(tram.position.x<along,'the tram keeps its direction while the car waits');
    along=tram.position.x;
  }
  frame(pose(s.soller+104),85,true);
  assert.ok(tram.position.x<0);
  frame(approach,85,false);
  assert.equal(tram.position.length(),0);
  frame(pose(s.port+63),166,true);
  assert.ok(!tram.visible&&boat.visible);
  const y=boat.position.y;
  frame(pose(s.port+63),167,true);
  assert.notEqual(boat.position.y,y);
  // The promontory, moored boats and seaward cliffs do not all need
  // collision bodies, but must stay clear of every adjoining switchback.
  const pos=new Vector3(),matrix=new Matrix4();
  root.traverse(obj=>{
    if(!obj.isInstancedMesh||!/(cap-gros|son-marroig|foradada|cingle|barques|moll)/.test(obj.name))return;
    const vertices=obj.geometry.attributes.position;
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,matrix);
      for(let j=0;j<vertices.count;j++){
        pos.fromBufferAttribute(vertices,j).applyMatrix4(matrix);
        assert.ok(rallyAt(pos.x,pos.z).d>.1,obj.name);
      }
    }
  });
  assert.ok(rallyProps.some(a=>a.kind==='tree'));
  assert.ok(rallyProps.some(a=>a.hull));
  for(const a of rallyProps){
    if(a.hull){
      const name=a.pieces[0].mesh.name;
      const clearance=name==='tramuntana-cartoixa-box'?9:.45;
      for(const p of a.hull)assert.ok(rallyAt(p.x,p.z).d>clearance,name);
    }else assert.ok(rallyAt(a.x,a.z).d>a.radius,a.pieces[0].mesh.name);
  }
});
