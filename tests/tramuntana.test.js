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

test('tram crossing and fishing boats follow replay time and solid props clear the road',()=>{
  const root=new Group();
  const u={skogTime:{value:0},skogWet:{value:0},isWind:{value:new Vector2()}};
  buildForestGround(c,root,u);
  let seed=Math.round(c.length*100);
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const frame=tramuntanaArt(c,root,u,random);
  exposeRallyProps(root);
  const {rallyAt,rallyProps}=root.userData;
  // The two flanks meet under the road even in the high chase camera.
  // Probe both shoulders and the central valley from above the ridgeline.
  const slopes=root.children.filter(o=>o.name==='tramuntana-serra');
  const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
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
