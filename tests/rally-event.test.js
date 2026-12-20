import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {rallyFestival} from '../src/rally-festival.js';
import {approach,roadsideFans} from '../src/rally-fans.js';
import {raceMessage,messages} from '../src/rally-led.js';
import {flareBeats} from '../src/rally-jets.js';
import {RallyFilm} from '../src/rally-film.js';
import {slideToBoard,finishCamera,FINISH_CROSS,FINISH_CUT,FINISH_DURATION} from '../src/rally-finish.js';
import {rallySummary} from '../src/results-ui.js';
import {finishStandings} from '../src/rally-standings.js';
import {AutoBox} from '../studio/p2/gearbox.js';
import {EngineAudio} from '../src/audio.js';
import {Circuit} from '../src/circuit.js';
import {playgroundTracks} from '../src/playground.js';
import {buildVenueBackdrop} from '../src/time-attack-venue.js';
import {disposeSceneGroup} from '../src/basic-scene.js';

const route=new Circuit(playgroundTracks().find(t=>t.id==='world-sahara'));
const start=route.at(0);
const drive={x:start.x,y:start.y,z:start.z,vx:0,vz:15,progress:.01};

test('spectators anticipate a car in their corridor, use dry escape paths and return',()=>{
  const d={x:0,z:-13,vx:0,vz:19};
  assert.equal(approach(d,4,0),0);
  assert.equal(approach({...d,vz:4},0,0),0);
  assert.equal(approach({...d,vz:-19},0,0),0);
  assert.ok(approach(d,0,0)>0);
  const crowd=roadsideFans(()=>({d:1,height:0}),(x,z)=>x<0);
  const actor=new T.Object3D();
  crowd.add(actor,Math.PI);crowd.reserve([]);
  for(let i=0;i<21;i++)crowd.update(d,1/60);
  assert.ok(actor.position.x>2.1);
  for(let i=0;i<170;i++)crowd.update({...d,z:61},1/60);
  assert.ok(actor.position.length()<1e-6);
});

test('LED shows each cut, the launch, branding and the finish separately',()=>{
  const read=(grid,time,finish=false)=>messages[raceMessage(false,grid,time,finish)];
  assert.deepEqual([2.9,1.9,.8].map(t=>read(t,-1)),['3','2','1']);
  assert.equal(read(0,.01),'GO GO GO');
  assert.equal(read(0,3),'PRL');
  assert.equal(read(0,43,true),'META');
});

test('the stage is batched, paint climbs under the active camera and the pyrotechnics are time-limited',()=>{
  const scene=new T.Scene(),environment=buildVenueBackdrop(route);
  const f=rallyFestival({scene,environment},route);
  const beam=scene.getObjectByName('PRL LED').parent;
  for(const name of ['PRL LED','Celosía y bastidor','Focos · línea']){
    const mesh=beam.getObjectByName(name);
    assert.ok(mesh.visible&&beam.visible);
    assert.equal(mesh.material.transparent,false);
    assert.equal(mesh.material.opacity,1);
    assert.equal(mesh.material.depthWrite,true);
  }
  const sparks=scene.getObjectByName('Bengalas'),paint=scene.getObjectByName('Pintura PRL');
  const chips=scene.getObjectByName('Confeti');
  const banks=scene.getObjectsByProperty('name','Afición');
  assert.ok(banks.length<=5&&banks.every(m=>m.isInstancedMesh));
  assert.ok(banks.reduce((s,m)=>s+m.count,0)>100);
  const update=(run,arrival=-1,reduced=false,h=29.3)=>f.update(drive,.04,arrival,0,run,reduced,-1,h);
  update(.04);assert.equal(sparks.visible,false);
  update(.23);assert.ok(sparks.visible);
  assert.equal(chips.visible,false);
  const shots=sparks.geometry.attributes.launch;
  for(const beat of flareBeats)assert.ok(shots.array.some((n,i)=>i%4===3&&Math.abs(n-beat)<1e-5));
  const origins=paint.geometry.attributes.origin;
  const height=()=>Math.max(...origins.array.filter((_,i)=>i%3===1));
  assert.ok(height()<11);
  update(1.95,-1,false,43);
  assert.ok(height()>24&&height()<28);
  assert.equal(scene.getObjectByName('PRL LED').parent.userData.message,'GO GO GO');
  update(2.7);assert.ok(!sparks.visible&&paint.visible);
  update(4.6);assert.ok(!sparks.visible&&!paint.visible);
  update(10,.44);assert.ok(!sparks.visible&&chips.visible);
  update(.3,-1,true);assert.ok(!sparks.visible&&!paint.visible&&!chips.visible);
  f.dispose();disposeSceneGroup(environment);assert.equal(scene.children.length,0);
});

test('each start beat fires once, not while paused, resumed or replaying in the background',()=>{
  const log=[],p={...drive};
  const film=Object.assign(Object.create(RallyFilm.prototype),{volley:0,onFlare:i=>log.push(i),
    tape:{duration:8,sample:()=>p},festival:{update(){}},timer:{},meter:{},time:0});
  for(const t of [0,.09,.09,.25,.47,.47,.85,1.24,1.4])film.frame(1/60,p,0,t);
  assert.deepEqual(log,[0,1,2,3]);
  film.volley=0;film.mode='backdrop';film.frame(.03,p,0,.1);
  film.mode=null;film.reduced=true;film.frame(.05,p,0,.15);
  assert.equal(log.length,4);
});

test('spark accents respect mute and effects settings and share two cached voices',()=>{
  const audio=new EngineAudio(),played=[];
  audio.context={sampleRate:8000,createBuffer:(n,len)=>({getChannelData:()=>new Float32Array(len)})};
  audio.oneShot=key=>played.push(key);
  for(let i=0;i<4;i++)audio.flare(i);
  assert.deepEqual(played,['flare-0','flare-1','flare-0','flare-1']);
  audio.hidden=true;audio.flare(0);
  audio.hidden=false;audio.options.effectsVolume=0;audio.flare(1);
  assert.equal(played.length,4);
});

test('post-finish brake slide and high camera are presentation-only and frame the stopped car',()=>{
  assert.ok(FINISH_CROSS<FINISH_CUT&&FINISH_DURATION-FINISH_CUT>4);
  const end=route.at(1),recorded=Object.freeze({...drive,heading:end.heading,speed:27});
  const moving=slideToBoard(end,recorded,.7),still=slideToBoard(end,recorded,3);
  assert.ok(moving.hero&&moving.speed>0&&moving.slip>.7&&moving.steeringAngle<0);
  assert.equal(still.speed,0);assert.equal(still.slip,0);assert.equal(recorded.speed,27);
  const camera=new T.PerspectiveCamera(50,440/956,.1,200),look=new T.Vector3();
  camera.fov=finishCamera(end,3,camera.aspect,camera.position,look);
  camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  const center=new T.Vector3(still.x,still.y+.72,still.z).project(camera);
  assert.ok(Math.abs(center.x)<.15&&center.y<0&&center.y>-.72);
  assert.ok(camera.position.y>still.y+4.5);
});

const rankingReport={
  complete:true,personalBest:24.29,totalTime:38.16,position:2,
  leaderboard:{status:'ready',entries:Array.from({length:50},(_,i)=>({
    id:'ai-'+i,name:'Racer '+i,bestLap:20.82+i*.103,totalTime:120-i
  }))}
};

test('finish wall places the local lap among four quicker and three slower references',()=>{
  const {nearby,player,podium}=finishStandings(rankingReport);
  assert.equal(player.time,24.29);
  assert.deepEqual(nearby.map(e=>e.rank),[31,32,33,34,35,36,37,38]);
  assert.equal(nearby[4],player);
  assert.deepEqual(podium.map(e=>e.id),['ai-0','ai-1','ai-2']);
  assert.equal(rankingReport.leaderboard.entries.length,50);
});

test('finish wall follows Top 50 IA ties, edges and the pinned local record',()=>{
  const first=finishStandings({...rankingReport,personalBest:20.829});
  assert.deepEqual(first.podium.map(e=>e.rank),[1,1,3]);
  assert.equal(first.nearby[0],first.player);
  assert.equal(first.nearby.length,8);
  const last=finishStandings({...rankingReport,personalBest:32.6});
  assert.equal(last.player.rank,51);
  assert.equal(last.nearby.at(-1),last.player);
  assert.equal(last.nearby[0].rank,44);
  for(const changes of [{personalBest:null},{complete:false},{practiceSection:'Sector 1'},
    {developerCourse:'Macizo'},{leaderboard:{status:'error'}},{leaderboard:{status:'loading'}}]){
    assert.equal(finishStandings({...rankingReport,...changes}),null);
  }
});

test('pause holds the leaderboard page, resume advances the finish independently of the tape',()=>{
  const film=Object.assign(Object.create(RallyFilm.prototype),{world:{},festival:{update(){}},
    mode:'arrival',time:FINISH_DURATION+.1,arrival:true,screenAge:-1,end:route.at(1),
    resume:{},wall:{duration:15},tape:{duration:30,sample:()=>({...drive})}});
  film.toggle();film.frame(2,drive,0);
  assert.equal(film.resume.textContent,'Seguir');
  assert.equal(film.time,FINISH_DURATION+.1);
  film.toggle();film.frame(.25,drive,0);
  assert.equal(film.time,FINISH_DURATION+.1+.25);
  assert.equal(film.tape.duration,30);
});

test('results present a single real time over the replay, with a separate detailed report',()=>{
  const r={context:{mode:'practice',track:{name:'Roca & Mar'}},newLapRecord:true,totalTime:83.56};
  const html=rallySummary(r,'',true,false);
  assert.ok(html.includes('Roca &amp; Mar')&&html.includes('Nuevo récord'));
  assert.equal(html.match(/<strong/g).length,1);
  assert.ok(!html.includes('<table')&&html.includes('data-result="details"')&&html.includes('data-result="toggle"'));
  const stage=rallySummary({...r,developerCourse:'Gran Macizo'},'',false,false);
  assert.ok(stage.includes('Gran Macizo')&&!stage.includes('data-result="toggle"')&&!stage.includes('data-result="details"'));
  assert.ok(stage.includes('data-result="replay"'));
  for(const summary of [html,stage]){
    const [tools,actions]=summary.split('class="finish-actions"');
    assert.doesNotMatch(tools,/data-result="hub"/);
    assert.match(actions,/data-result="hub" aria-label="Salir/);
    assert.ok(actions.indexOf('data-result="hub"')<actions.indexOf('data-result="retry"'));
    assert.equal(summary.match(/data-result="hub"/g).length,1);
  }
});

test('background replay wraps and pauses without awarding, resampling the race clock or writing DOM labels',()=>{
  let resets=0;
  const film=Object.assign(Object.create(RallyFilm.prototype),{tape:{duration:5,sample:t=>({...drive,t})},
    mode:'backdrop',time:4.99,world:{resetDrivingEffects:()=>resets++},festival:{update(){}}});
  const pose=film.frame(.05,drive,0);
  assert.ok(pose.t<.05);assert.equal(resets,1);
  film.paused=true;assert.equal(film.frame(1,drive,0).t,pose.t);
  assert.equal(film.foreground,false);
});

test('the slide drops the live mix back to idle without changing recorded RPM',()=>{
  const box=Object.freeze({...new AutoBox().step(.016,26,1)});
  const film=Object.assign(Object.create(RallyFilm.prototype),{world:{},festival:{update(){}},
    mode:'arrival',time:FINISH_CUT-.01,arrival:true,screenAge:-1,end:route.at(1),
    tape:{duration:30,sample:()=>({...drive,transmission:box})}});
  let pose;
  for(let j=0;j<213;j++)pose=film.frame(1/60,drive,0);
  assert.ok(box.rpm>box.idle*3);
  assert.ok(Math.abs(pose.transmission.rpm-box.idle)<50);
  assert.equal(pose.transmission.gear,1);
});
test('all five background cameras clear the finish rail in portrait and landscape',()=>{
  const film=Object.assign(Object.create(RallyFilm.prototype),{eye:new T.Vector3(),target:new T.Vector3(),world:{},
    mode:'backdrop',circuit:route,tape:{duration:24,sample:()=>drive}});
  const normal={position:new T.Vector3(4,28,30),look:new T.Vector3(),fov:46};
  for(const aspect of [440/956,844/390])for(const t of [1,5,9,13,17]){
    film.time=t;
    const view=film.camera(normal,{...drive,heading:0},aspect);
    assert.ok(view.position.y>=drive.y+3&&Number.isFinite(view.fov));
    assert.ok(view.look.toArray().every(Number.isFinite));
  }
});
