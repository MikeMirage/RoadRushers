import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderProfiler} from '../src/render-profiler.js';
import {GameplayRenderer} from '../src/gameplay-renderer.js';

function fakeGL(){
  const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
  return {
    CURRENT_QUERY:3,QUERY_RESULT_AVAILABLE:4,QUERY_RESULT:5,
    enabled:true,disjoint:false,ready:false,elapsed:4_750_000,
    live:new Set(),active:null,peak:0,created:0,released:0,checks:0,reads:0,blocked:0,
    getExtension(name){return this.enabled&&name==='EXT_disjoint_timer_query_webgl2'?ext:null;},
    getQuery(target,key){assert.equal(target,ext.TIME_ELAPSED_EXT);assert.equal(key,this.CURRENT_QUERY);return this.active;},
    createQuery(){
      const query={id:++this.created};
      this.live.add(query);this.peak=Math.max(this.peak,this.live.size);
      return query;
    },
    beginQuery(target,query){
      assert.equal(target,ext.TIME_ELAPSED_EXT);
      assert.equal(this.active,null);
      this.active=query;
    },
    endQuery(target){assert.equal(target,ext.TIME_ELAPSED_EXT);assert.ok(this.active);this.active=null;},
    getParameter(key){assert.equal(key,ext.GPU_DISJOINT_EXT);return this.disjoint;},
    getQueryParameter(query,key){
      assert.ok(this.live.has(query));
      if(key===this.QUERY_RESULT_AVAILABLE){this.checks++;return this.ready;}
      assert.equal(key,this.QUERY_RESULT);
      if(!this.ready)this.blocked++;
      this.reads++;
      return this.elapsed;
    },
    deleteQuery(query){
      assert.notEqual(this.active,query);
      assert.ok(this.live.delete(query));
      this.released++;
    }
  };
}

function setup(options={},gl=null){
  let clock=0;
  const info={
    autoReset:true,render:{frame:85,calls:7,triangles:50,points:10,lines:2},
    memory:{geometries:8,textures:5},programs:[{},{}],
    reset(){Object.assign(this.render,{calls:0,triangles:0,points:0,lines:0});}
  };
  const renderer={
    info,domElement:Object.assign(new EventTarget(),{width:1320,height:2868}),
    getContext:()=>gl,getPixelRatio:()=>3,
    render(){
      info.render.frame++;
      if(info.autoReset)info.reset();
      const r=info.render;
      r.calls+=3;r.triangles+=138;r.points+=15;r.lines+=4;
    }
  };
  const p=new RenderProfiler(renderer,{now:()=>clock,...options});
  const tick=ms=>{clock+=ms;};
  function draw(timestamp,ms=4){
    p.beginFrame(timestamp);p.beginGPU();renderer.render();tick(ms);p.mark('Escena');p.endFrame();
  }
  return {p,info,renderer,tick,draw};
}

test('includes the local car shadow before the gameplay pipeline resets, with autoReset either way',()=>{
  for(const autoReset of [true,false]){
    const {p,renderer,info}=setup(),reset=info.reset;
    info.autoReset=autoReset;
    const pipeline=new GameplayRenderer(renderer,{},{});
    pipeline.setOcclusion({render(r){r.render();r.render();r.render();}});
    p.beginFrame(0);
    renderer.render(); // independent vehicle shadow
    assert.equal(info.autoReset,autoReset);
    pipeline.render(1/60);
    p.endFrame();
    assert.deepEqual(p.snapshot().render,{calls:12,triangles:552,points:60,lines:16,passes:4,
      geometries:8,textures:5,programs:2,width:1320,height:2868,dpr:3});
    assert.equal(info.autoReset,autoReset);
    assert.equal(info.reset,reset);
    assert.equal(info.render.calls,9,'existing PerformanceStats sees the unchanged scene counters');
    p.beginFrame(16);p.endFrame();
    assert.equal(p.snapshot().render.calls,0);
    p.dispose();
  }
});

test('wall-clock CPU phases aggregate repeated marks and stay separate from rAF deltas',()=>{
  const {p,tick}=setup();
  p.beginFrame(100);
  tick(1);p.mark('Física');tick(3);p.mark('Física');tick(6);p.mark('Dibujo');tick(1);p.endFrame();
  p.beginFrame(128);tick(3);p.mark('Dibujo');p.endFrame();
  const s=p.snapshot({history:'full'});
  assert.equal(s.samples,1);assert.equal(s.frame.p50,28);assert.equal(s.fps,1000/28);
  assert.equal(s.cpu.p95,11);assert.equal(s.cpu.mean,7);
  assert.deepEqual(s.phases.map(f=>[f.name,f.mean]),[['Dibujo',4.5],['Física',2],['Otros',.5]]);
  assert.deepEqual(s.history[0].phases,{Dibujo:6,'Física':4,Otros:1});
  assert.equal(s.history[0].frame,null);
  assert.equal(p.snapshot({history:true}).history[0].phases,undefined);
  assert.equal(p.snapshot().history,undefined);
  s.history[0].phases.Dibujo=55;
  assert.equal(p.snapshot().phases[0].max,6);
  assert.doesNotThrow(()=>JSON.stringify(s));
  p.dispose();
});

test('rolling nearest-rank timings, FPS and jank retain genuine stalls and expire old frames',()=>{
  const {p,draw}=setup({capacity:100});
  let t=0;draw(t);
  for(let i=1;i<=100;i++)draw(t+=i);
  const s=p.snapshot({history:true});
  assert.equal(s.samples,100);assert.equal(s.frame.p50,50);
  assert.equal(s.frame.p95,95);assert.equal(s.frame.p99,99);
  assert.equal(s.fps,1000/50.5);assert.equal(s.budgetMs,1000/60);
  assert.deepEqual(s.jank,{count:75,percent:75,thresholdMs:25});
  assert.equal(s.history[0].id,2);assert.equal(s.history.at(-1).id,101);
  draw(t+=1300);
  assert.equal(p.snapshot().frame.max,1300,'long visible hitches must not be clamped to a simulation step');
  for(let i=0;i<100;i++)draw(t+=16);
  assert.equal(p.snapshot().frame.max,16);
  assert.equal(p.snapshot().jank.count,0);
  p.dispose();
});

test('pause cuts the interval, reset clears data and a new refresh budget starts its own window',()=>{
  const {p,draw,info}=setup();
  const reset=info.reset;
  draw(0);draw(16);p.pause();draw(5000);
  assert.equal(p.snapshot().samples,1);
  assert.equal(p.snapshot().frame.max,16);
  p.beginFrame(5010,120);p.endFrame();p.beginFrame(5023);p.endFrame();
  assert.equal(p.snapshot().targetFPS,120);assert.equal(p.snapshot().jank.count,1);
  assert.equal(p.snapshot().samples,1);
  p.beginFrame(5033);p.mark('Aborted');p.reset();p.endFrame();
  assert.equal(info.reset,reset);
  assert.equal(p.snapshot().samples,0);assert.equal(p.snapshot().cpu.samples,0);
  assert.equal(p.snapshot().fps,0);
  assert.deepEqual(p.snapshot().phases,[]);
  p.dispose();p.dispose();draw(5040);
  assert.equal(p.snapshot().cpu.samples,0);
});

test('history retains finite lap metres including zero and clears a recycled slot without a position',()=>{
  const {p}=setup({capacity:4});
  for(const [i,m] of [770,0,31.625,NaN,undefined].entries()){
    p.beginFrame(16*i);p.endFrame(m);
  }
  for(const history of [true,'full']){
    assert.deepEqual(p.snapshot({history}).history.map(row=>row.metres),[0,31.625,null,null]);
  }
  p.dispose();
});

test('dynamic labels are bounded and extra work goes into Otros',()=>{
  const {p,tick}=setup();
  p.beginFrame(0);
  for(let i=0;i<100;i++){tick(1);p.mark('phase '+i);}
  p.endFrame();
  const {phases,cpu}=p.snapshot();
  assert.equal(phases.length,32);
  assert.equal(phases[0].name,'Otros');
  assert.equal(phases.reduce((total,a)=>total+a.mean,0),cpu.mean);
  p.dispose();
});

test('GPU samples arrive on the issuing frame only after availability, in milliseconds',()=>{
  const gl=fakeGL(),{p,draw}=setup({},gl);
  draw(0);draw(16);
  assert.equal(gl.checks,0);
  draw(32);
  assert.equal(gl.checks,1);assert.equal(gl.reads,0);
  const waiting=p.snapshot().gpu;
  assert.equal(waiting.supported,true);assert.equal(waiting.available,false);assert.equal(waiting.mean,null);
  gl.ready=true;draw(48);
  const {gpu,history}=p.snapshot({history:true});
  assert.equal(gpu.samples,1);assert.equal(gpu.p95,4.75);assert.equal(gpu.available,true);
  assert.deepEqual(history.map(f=>f.gpu),[4.75,null,null,null]);
  assert.equal(gl.blocked,0);assert.equal(gl.released,1);
  p.dispose();
  assert.equal(gl.live.size,0);
});

test('disjoint invalidates the full queue and a stalled driver cannot exhaust the query pool',()=>{
  const gl=fakeGL(),{p,draw}=setup({},gl);
  for(let i=0;i<400;i++)draw(i*16);
  assert.ok(gl.created>4,'old unavailable queries expire');
  assert.equal(gl.peak,4);
  assert.equal(gl.blocked,0);
  gl.disjoint=gl.ready=true;draw(6400);
  assert.equal(gl.reads,0);
  assert.equal(p.snapshot().gpu.samples,0);
  gl.disjoint=false;
  for(let i=401;i<410;i++)draw(i*16);
  assert.ok(p.snapshot().gpu.samples>0);
  p.reset();assert.equal(gl.live.size,0);assert.equal(p.snapshot().gpu.samples,0);
  p.dispose();assert.equal(gl.created,gl.released);
});

test('query results do not leak through a recycled history slot or an aborted frame',()=>{
  const gl=fakeGL(),{p,draw,info}=setup({capacity:2},gl),reset=info.reset;
  for(let i=0;i<8;i++)draw(16*i);
  gl.ready=true;draw(128);
  assert.equal(p.snapshot().gpu.samples,0);
  p.reset();
  p.beginFrame(144);p.beginGPU();p.beginGPU();
  assert.equal(gl.live.size,1);
  p.dispose();
  assert.equal(info.reset,reset);assert.equal(gl.live.size,0);assert.equal(gl.active,null);
});

test('an external elapsed query is respected and context restoration reacquires the extension',()=>{
  const gl=fakeGL(),{p,draw,renderer}=setup({},gl);
  const external=gl.active={};
  draw(0);assert.equal(gl.active,external);assert.equal(gl.created,0);
  gl.active=null;
  draw(16);draw(32);draw(48);assert.equal(gl.created,1);
  gl.live.clear();
  renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(p.snapshot().gpu.supported,false);
  draw(64);draw(80);
  assert.equal(gl.released,0);
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'));
  draw(96);assert.equal(gl.created,2);
  p.dispose();assert.equal(gl.live.size,0);
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(p.snapshot().gpu.supported,false);
});

test('missing, disabled or faulty GPU timers preserve CPU measurements and never fabricate GPU times',()=>{
  for(const gl of [null,{...fakeGL(),enabled:false},{getExtension(){throw Error('denied');}},
    {...fakeGL(),getQueryParameter(){throw Error('context unavailable');}}]){
    const {p,draw}=setup({},gl);
    for(let i=0;i<25;i++)draw(i*33);
    const s=p.snapshot();
    assert.equal(s.cpu.p95,4);assert.equal(s.gpu.available,false);assert.equal(s.gpu.mean,null);
    assert.equal(s.diagnosis.id,'pacing');
    p.dispose();assert.equal(gl?.live?.size??0,0);
  }
});

test('diagnosis separates CPU, GPU, mixed load and isolated hitches from healthy cadence',()=>{
  for(const [cpu,gpu,expected] of [[2,4,'ok'],[20,5,'cpu'],[5,19,'gpu'],[20,20,'mixed']]){
    const gl=fakeGL();gl.ready=true;gl.elapsed=gpu*1e6;
    const {p,draw}=setup({},gl);
    assert.equal(p.snapshot().diagnosis.id,'warming');
    for(let i=0;i<65;i++)draw(i*1000/60,cpu);
    const s=p.snapshot();
    assert.equal(s.diagnosis.id,expected);assert.ok(s.diagnosis.hint);
    if(expected==='ok'){
      draw(1150);assert.equal(p.snapshot().diagnosis.id,'spikes');
    }
    p.dispose();
  }
});
