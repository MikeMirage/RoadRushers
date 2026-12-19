import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasGarage, rallyTrim } from '../src/club-canvas-garage.js';
import { CanvasTimeTrial } from '../src/time-attack-canvas.js';
import { Circuit } from '../src/circuit.js';
import { TRACKS, VEHICLES } from '../src/config.js';

function studio(t){
  const fills=[],strokes=[],noop=()=>{};
  function canvas(){
    const node={style:{},setAttribute:noop,addEventListener:noop,toDataURL:()=>'',getContext:()=>ctx};
    const ctx=new Proxy({canvas:node,createLinearGradient:()=>({addColorStop:noop}),
      fill(){fills.push(this.fillStyle);},fillRect(){fills.push(this.fillStyle);},
      stroke(){strokes.push(this.strokeStyle);},
    },{get:(obj,key)=>obj[key]??noop});
    return node;
  }
  const globals={document:{createElement:canvas},ResizeObserver:class{observe(){} disconnect(){}},
    Path2D:class{moveTo(){} lineTo(){} closePath(){}},matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,
    localStorage:{getItem:()=>null,setItem:noop}};
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
  }
  const road=new CanvasTimeTrial({append:noop});
  road.circuit={length:400,at:()=>({heading:0})};
  road.course={image:{},span:100,center:{x:0,z:0},background:'#234'};
  const drive=id=>{
    road.setVehicle(VEHICLES.find(v=>v.id===id));
    road.update(1/60,{x:0,z:0,heading:0,braking:true,progress:0},'chase');
  };
  return {garage:new CanvasGarage(),road,drive,fills,strokes,reset(){fills.length=strokes.length=0;}};
}

test('rally thumbnails and chase sprites retain each kit and its distinct lamp cluster',async t=>{
  const {garage,drive,fills,strokes,reset}=studio(t);
  for(const [id,no,lamps] of [['coda','07',2],['bambino','21',2],['borough','10',4],['kafer','63',2]]){
    const kit=rallyTrim[id];
    assert.equal(kit.no,no);
    for(const view of ['garage','chase']){
      reset();
      if(view==='garage')await garage.thumbnail(id);
      else drive(id);
      assert.equal(fills.filter(c=>c===kit.lamp).length,lamps,id+' '+view);
      assert.ok(fills.includes(kit.accent));
      assert.ok(strokes.includes('#101d32'),'race number');
      if(view==='chase')assert.ok(fills.includes('#ff9287'),'brake lights');
    }
  }
});

test('player paint and wraps replace factory graphics in both canvas views',async t=>{
  const {garage,drive,fills,strokes,reset}=studio(t);
  await garage.mount({appendChild(){},clientWidth:390,clientHeight:240},'borough');
  reset();
  garage.customize({wrap:'stripes',color:'#07ceed'});
  for(const view of ['garage','chase']){
    if(view==='chase')drive('borough');
    assert.ok(fills.includes('#07ceed'),view);
    assert.ok(!strokes.includes('#101d32'),'no factory number over player wrap');
    reset();
  }
});
test('loose surfaces emit a bounded pair of wheel trails without drifting or moving the car',t=>{
  const {road,fills,reset}=studio(t);
  const pose=Object.freeze({x:0,z:0,heading:0,speed:15,grounded:true,progress:0,slip:0});
  road.setVehicle(VEHICLES[0]);
  const pool=road.spray.pool;
  const live=()=>pool.filter(p=>p.life>0);
  const update=(overrides={},animate=true)=>road.update(1/60,{...pose,...overrides},'chase',true,animate);
  for(const [ground,tint] of [['gravel','#eee1c7'],['dirt','#ffc787'],['sand','#ffebbc'],['mud','#b48a5b']]){
    road.circuit.surfaceAt=()=>ground;
    reset();update();
    assert.deepEqual(live().map(p=>Math.sign(p.x)),[-1,1]);
    assert.ok(live().every(p=>p.z<-1.5));
    assert.ok(fills.includes(tint));
    for(let i=0;i<60;i++)update();
    assert.equal(road.spray.pool,pool);
    assert.ok(live().length>2&&live().length<=28);
    const paused=structuredClone(pool);
    update({},false);assert.deepEqual(pool,paused);
    road.resetDrivingEffects();
    update({grounded:false});update({roadSupported:false});update({speed:0});
    assert.equal(live().length,0);
  }
  road.circuit.surfaceAt=()=>'asphalt';
  update();
  assert.equal(live().length,0);
  road.reduced.matches=true;
  road.circuit.surfaceAt=()=>'gravel';
  update();
  assert.equal(live().length,0);
});

test('league grid variants recover their venue and keep Sahara handling unchanged',t=>{
  const {road}=studio(t);
  road.setVehicle(VEHICLES[0]);
  const backgrounds=new Set();
  for(const raceBaseId of ['world-sahara','world-woodland','world-tokyo','world-norway','puerto']){
    const circuit=new Circuit({...TRACKS[0],id:raceBaseId+'.grid-w12',biome:'workshop',raceBaseId});
    const pose=Object.freeze({...circuit.at(0),speed:15,progress:0});
    road.build(circuit);
    road.update(1/60,pose,'chase',true,true);
    backgrounds.add(road.course.background);
    assert.equal(circuit.surfaceAt(0),'asphalt');
    assert.equal(road.spray.pool.some(p=>p.life>0),raceBaseId==='world-sahara');
    const previous=road.course;
    road.setConditions('track','sunset');
    assert.equal(previous.image.width,1);
    assert.equal(road.course,null);
  }
  assert.equal(backgrounds.size,5);
});
