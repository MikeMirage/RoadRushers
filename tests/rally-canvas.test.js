import {productionCount} from './roster.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { catalogSlot, slotKeys } from '../src/catalog-slot.js';
import { workshopThumb, workshopSave } from '../src/workshop-thumbs.js';
import { skins } from '../studio/p2/liveries.js';
import { CanvasGarage } from '../src/club-canvas-garage.js';
import { CanvasTimeTrial } from '../src/time-attack-canvas.js';
import { Circuit } from '../src/circuit.js';
import { TRACKS, VEHICLES } from '../src/game-catalog.js';

function studio(t){
  const fills=[],strokes=[],images=[],store=new Map(),noop=()=>{};
  function canvas(tag){
    if(tag==='img')return {complete:true,naturalWidth:96,naturalHeight:192};
    const node={style:{},setAttribute:noop,addEventListener:noop,toDataURL:()=>'',getContext:()=>ctx};
    const ctx=new Proxy({canvas:node,createLinearGradient:()=>({addColorStop:noop}),
      fill(){fills.push(this.fillStyle);},fillRect(){fills.push(this.fillStyle);},
      stroke(){strokes.push(this.strokeStyle);},
      drawImage(img){if(img.src)images.push(img.src);},
    },{get:(obj,key)=>obj[key]??noop});
    return node;
  }
  const globals={document:{createElement:canvas},ResizeObserver:class{observe(){} disconnect(){}},
    Path2D:class{moveTo(){} lineTo(){} closePath(){}},matchMedia:()=>({matches:false}),innerWidth:390,innerHeight:844,
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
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
  return {garage:new CanvasGarage(),road,drive,fills,strokes,images,store,reset(){fills.length=strokes.length=images.length=0;}};
}

test('all progression slots use the same workshop livery in the garage and on the road',async t=>{
  const {garage,drive,fills,images,reset}=studio(t),urls=new Set();
  assert.equal(slotKeys.length,productionCount);
  for(const id of slotKeys){
    reset();
    const {model,skin}=catalogSlot(id);
    const photo=await garage.thumbnail(id);
    assert.ok(photo.endsWith('/'+model+'-'+skin+'.webp'));
    assert.equal(await garage.thumbnail(id,'meta'),workshopThumb(id,'meta'));
    urls.add(photo);
    drive(id);
    assert.equal(images.at(-1),workshopThumb(id,'top'));
    assert.ok(images.at(-1).endsWith('/'+model+'-'+skin+'-top.webp'));
    assert.ok(fills.includes('#ffb6a3'),'brake lights');
  }
  assert.equal(urls.size,slotKeys.length);
  await assert.rejects(garage.thumbnail('not-a-vehicle'));
});

test('all workshop finishes have a garage view, overhead sprite and paint mask',t=>{
  const {store}=studio(t);
  for(const id of ['apex','stratos','velo','coda','c7-sport']){
    const {model}=catalogSlot(id);
    for(const [index,finish] of [null,...skins[model]].entries()){
      store.set('prl.p2.garage.1.'+id,JSON.stringify({skin:finish?.id||''}));
      for(const [view,suffix] of [['garage',''],['top','-top'],['mask','-mask'],['meta','-meta']]){
        const url=workshopThumb(id,view);
        assert.ok(url.endsWith('/'+model+'-'+index+suffix+'.webp'));
        assert.ok(existsSync(new URL(url)),url);
      }
    }
  }
});

test('saved skins take precedence over assigned copies without crossing chassis or legacy pickup keys',async t=>{
  const {store,garage,drive,images}=studio(t);
  const prefix='prl.p2.garage.1.',set=(id,kit)=>store.set(prefix+id,JSON.stringify(kit));
  set('borough',{skin:'velo-shark'});
  assert.ok((await garage.thumbnail('borough')).endsWith('/borough-2.webp'));
  drive('borough');assert.ok(images.at(-1).endsWith('/borough-2-top.webp'));
  set('borough',{skin:''});
  assert.ok((await garage.thumbnail('borough')).endsWith('/borough-0.webp'));
  set('borough',{skin:'apex-wave'});
  assert.ok((await garage.thumbnail('borough')).endsWith('/borough-0.webp'));
  for(const broken of ['{','false','[]']){
    store.set(prefix+'borough',broken);
    assert.equal(workshopSave('borough'),null);
    assert.ok((await garage.thumbnail('borough')).endsWith('/borough-0.webp'));
  }
  // Slots which still use an awarded finish keep their original fallback.
  const loan=catalogSlot('montane');
  set(loan.id,{skin:'apex-wave'});
  assert.ok((await garage.thumbnail(loan.id)).endsWith('/'+loan.model+'-'+loan.skin+'.webp'));
  set('raptor',{skin:'raptor-mesa'});
  assert.ok(workshopThumb('coda').endsWith('/raptor-1.webp'));
  assert.ok(workshopThumb('raptor').endsWith('/stratos-'+catalogSlot('raptor').skin+'.webp'));
  set('raptor',{model:'stratos',skin:''});
  assert.ok(workshopThumb('raptor').endsWith('/stratos-0.webp'));
  assert.ok(workshopThumb('coda').endsWith('/raptor-0.webp'));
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

test('rally venues keep their ground spray and have no painted curbs on the Canvas fallback',t=>{
  const {road,reset,strokes}=studio(t);
  road.setVehicle(VEHICLES[0]);
  const backgrounds=new Set();
  for(const raceBaseId of ['world-sahara','world-woodland','world-tokyo','world-norway','world-reunion','puerto']){
    reset();
    const circuit=new Circuit({...TRACKS[0],id:raceBaseId+'.grid-w12',biome:'workshop',raceBaseId});
    const pose=Object.freeze({...circuit.at(0),speed:15,progress:0});
    road.build(circuit);
    road.update(1/60,pose,'chase',true,true);
    backgrounds.add(road.course.background);
    assert.equal(circuit.surfaceAt(0),'asphalt');
    const open=['world-sahara','world-norway','world-reunion'].includes(raceBaseId);
    assert.equal(road.spray.pool.some(p=>p.life>0),open);
    assert.equal(strokes.includes('#df3935'),!open);
    assert.equal(strokes.includes('#3c4554'),!open);
    const previous=road.course;
    road.setConditions('track','sunset');
    assert.equal(previous.image.width,1);
    assert.equal(road.course,null);
  }
  assert.equal(backgrounds.size,6);
});
