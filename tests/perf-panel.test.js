import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

// Node only exercises the panel lifecycle. The browser loads the real sheet.
const sheet=new URL('../src/perf-panel.css',import.meta.url).href;
const hook=registerHooks({load(url,context,next){
  return url===sheet?{format:'module',source:'',shortCircuit:true}:next(url,context);
}});
const {createPerfPanel}=await import('../src/perf-panel.js');
hook.deregister();

function fixture(t){
  const elements=new Map();
  let pauses=0,resumes=0,download;
  class Element extends EventTarget {
    constructor(tag){
      super();this.tag=tag;this.dataset={};this.parts=new Map();
      if(tag==='svg')this.children=Array.from({length:3},()=>new Element('path'));
    }
    querySelector(key){
      if(!this.parts.has(key))this.parts.set(key,new Element(key));
      return this.parts.get(key);
    }
    setAttribute(key,value){this[key]=value;}
    append(...children){for(const child of children)elements.set(child.id,child);}
    showModal(){this.open=true;}
    close(){this.open=false;queueMicrotask(()=>this.dispatchEvent(new Event('close')));}
    remove(){elements.delete(this.id);}
    closest(){return this;}
    focus(){}
    click(action){
      if(this.tag==='a'){download=fetch(this.href).then(r=>r.json());return;}
      this.dataset.perfAction=action;this.dispatchEvent(new Event('click'));
    }
  }
  const original=globalThis.document;
  globalThis.document={createElement:tag=>new Element(tag),body:new Element('body')};
  const panel=createPerfPanel({domElement:{width:440,height:956}},{
    pause(){pauses++;panel.state('paused');},
    resume(){resumes++;panel.state('running');},
    context:()=>({track:'Montaña <prueba>',trackId:'trail',vehicle:'Dune 959',camera:'chase-high',
      quality:'balanced',samples:2,cars:16,visibleRivals:12,distantRivals:4})
  });
  t.after(()=>{
    panel.dispose();
    if(original===undefined)delete globalThis.document;
    else globalThis.document=original;
  });
  function run(start,n=40){
    panel.state('running');
    for(let i=0;i<n;i++){
      const time=start+16*i+(i>=26?50:0);
      panel.probe.beginFrame(time);panel.probe.endFrame(i*10);panel.paint(time);
    }
  }
  return {panel,run,meter:elements.get('perf-meter'),dialog:elements.get('perf-report'),
    callbacks:()=>[pauses,resumes],download:()=>download};
}

test('a report owns exactly one pause and an external game transition does not resume it',async t=>{
  const {panel,run,meter,dialog,callbacks}=fixture(t);
  assert.equal(meter.hidden,true);
  run(0);
  assert.match(meter['aria-label'],/FPS/);
  meter.click();
  assert.equal(dialog.open,true);
  assert.equal(meter.hidden,true);
  assert.deepEqual(callbacks(),[1,0]);
  dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
  await Promise.resolve();
  assert.deepEqual(callbacks(),[1,1]);
  meter.click();dialog.click('resume');await Promise.resolve();
  assert.deepEqual(callbacks(),[2,2]);
  meter.click();dialog.close();await Promise.resolve();
  assert.deepEqual(callbacks(),[3,3]);
  meter.click();panel.state('ready');await Promise.resolve();
  assert.equal(dialog.open,false);
  assert.equal(panel.probe.snapshot().samples,0);
  assert.deepEqual(callbacks(),[4,3]);
  run(5000);meter.click();panel.dispose();await Promise.resolve();
  assert.equal(dialog.open,false);
  assert.deepEqual(callbacks(),[5,3]);
});

test('A and B use separate histories and local JSON retains peak position, units and context',async t=>{
  const {panel,run,meter,dialog,download}=fixture(t);
  run(0);meter.click();
  const content=dialog.querySelector('.perf-scroll');
  assert.match(content.innerHTML,/260 m/);
  assert.match(content.innerHTML,/Montaña &lt;prueba&gt;/);
  assert.match(content.innerHTML,/12 \/ 4/);
  dialog.click('measure');
  assert.equal(panel.probe.snapshot().samples,0);
  assert.equal(meter.dataset.measurement,'B');
  run(11000,70);meter.click();
  assert.match(content.innerHTML,/Comparación/);
  dialog.click('export');
  const data=await download();
  assert.equal(data.reference.samples,39);
  assert.equal(data.samples,69);
  assert.equal(data.peak.metres,260);
  assert.equal(data.peak.ms,66);
  assert.equal(data.history[0].frame,null);
  assert.equal(data.history[26].gpu,null);
  assert.equal(data.context.cars,16);
  assert.match(data.units.cpu,/ms/);
  dialog.click('clear');
  assert.equal(meter.dataset.measurement,undefined);
  assert.doesNotMatch(content.innerHTML,/Comparación/);
});
