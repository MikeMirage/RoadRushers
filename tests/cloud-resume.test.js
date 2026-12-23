import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot} from '../web/beta/save.js';
import {profileKey,syncPilot} from '../web/beta/sync.js';

function local(){
  const map=new Map();
  return {get length(){return map.size;},key:i=>[...map.keys()][i]??null,
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
const player=name=>JSON.stringify({name,version:2});
const data=name=>({version:1,values:{[profileKey]:player(name)}});
const silent=()=>{};

test('a guest, two pilots and an internal auth session do not share competition or onboarding state',()=>{
  const storage=local(),a=syncPilot(storage,'first',null,silent),b=syncPilot(storage,'second',null,silent);
  a.store.restore(data('First'),1);b.store.restore(data('Second'),1);
  for(const key of ['roadrushers.competition.v1','prl.driver.debut.deferred.v1',
    'prl.garage.collapsed.v1','prl.cinema.v1','roadrushers.ghost.v1.trial','prl.beta.auth']){
    storage.setItem(key,'guest');
    assert.equal(a.store.getItem(key),null);
    a.store.setItem(key,'first');
    assert.equal(b.store.getItem(key),null);
    assert.equal(storage.getItem(key),'guest');
    a.store.removeItem(key);
    assert.equal(storage.getItem(key),'guest');
  }
  assert.equal(a.store.getItem('prl.beta.pilot.second.save'),null);
  assert.deepEqual(snapshot(a.store),data('First'));
  assert.deepEqual(snapshot(b.store),data('Second'));
  assert.equal(a.store.read().dirty,false);
});

test('a lost save reply can be confirmed after reconnect even when JSONB reordered keys',async()=>{
  const storage=local();
  let remote;
  const a=syncPilot(storage,'pilot',async(name,args)=>{
    assert.equal(name,'prl_save');
    remote={revision:2,snapshot:{version:1,values:Object.fromEntries(Object.entries(args.progress.values).reverse())}};
    throw Error('timeout');
  },silent);
  a.store.restore(data('New'),1);
  a.store.setItem(profileKey,JSON.stringify({name:'New',version:2,telemetry:['private']}));
  a.store.setItem('prl.driver.uniform.v1','helmet');
  assert.equal(await a.flush(),false);
  assert.equal(a.store.read().dirty,true);
  const resumed=syncPilot(storage,'pilot',async name=>{
    assert.equal(name,'prl_load');return [remote];
  },silent);
  await resumed.pull();
  assert.equal(resumed.conflict,false);
  assert.equal(resumed.store.read().dirty,false);
  assert.equal(resumed.store.read().revision,2);
  assert.match(resumed.store.getItem(profileKey),/private/);
});

test('save acknowledged elsewhere while a player keeps playing still flushes the newer edits',async()=>{
  const calls=[];
  const p=syncPilot(local(),'pilot',async(name,args)=>{
    if(name==='prl_load')return [{revision:3,snapshot:data('Racing')}];
    calls.push([args.expected,args.alias_name]);
    if(args.expected===2){
      p.store.setItem(profileKey,player('Finished'));
      throw Error('save_conflict');
    }
    return 4;
  },silent);
  p.store.restore(data('Grid'),2);
  p.store.setItem(profileKey,player('Racing'));
  assert.equal(await p.flush(),true);
  assert.deepEqual(calls,[[2,'Racing'],[3,'Finished']]);
  assert.equal(p.store.read().revision,4);
  assert.equal(p.conflict,false);
});

test('cached offline play cannot report successful sync or discard progress on a later divergent pull',async()=>{
  let online=false;
  const states=[];
  const p=syncPilot(local(),'pilot',async name=>{
    assert.equal(name,'prl_load');
    if(!online)throw Error('offline');
    return [{revision:7,snapshot:data('Away')}];
  },s=>states.push(s));
  p.store.restore(data('Home'),6);
  await assert.rejects(p.pull(),/offline/);
  assert.equal(await p.flush(),false);
  assert.ok(!states.includes('Sincronizado'));
  online=true;
  assert.equal(await p.flush(),false);
  assert.equal(p.conflict,true);
  p.store.setItem(profileKey,player('Still home'));
  assert.equal(states.at(-1),'Dos partidas pendientes');
  assert.equal(p.store.getItem(profileKey),player('Still home'));
  await p.recover();
  assert.equal(p.store.getItem(profileKey),player('Away'));
  assert.equal(p.conflict,false);
});

test('recovery requires a fresh decision if local progress changes during download',async()=>{
  const p=syncPilot(local(),'pilot',async()=>{
    if(p.conflict)p.store.setItem(profileKey,player('Newer'));
    return [{revision:3,snapshot:data('Other')}];
  },silent);
  p.store.restore(data('Original'),2);
  p.store.markDirty();
  await p.pull();
  await assert.rejects(p.recover(),/save_conflict/);
  assert.equal(p.store.getItem(profileKey),player('Newer'));
  assert.equal(p.conflict,true);
});

test('logout waits for a new personal best and a garage save made during the previous upload',async()=>{
  const calls=[];
  const p=syncPilot(local(),'pilot',async(name,args)=>{
    calls.push([name,args.millis??args.alias_name]);
    if(calls.length===1){
      p.store.recordPractice('oasis',{id:'coda',time:28});
      p.store.setItem(profileKey,player('Updated'));
    }
    return name==='prl_save'?2:true;
  },silent);
  p.store.restore(data('Start'),1);
  p.store.recordPractice('oasis',{id:'coda',time:29});
  assert.equal(await p.flush(),true);
  assert.deepEqual(calls,[['prl_free_submit',29000],['prl_save','Updated'],['prl_free_submit',28000]]);
  assert.equal(p.store.read().dirty,false);
});

test('logout rechecks writes queued in the same turn as a completed automatic flush',async()=>{
  const writes=[];
  const p=syncPilot(local(),'pilot',async(name,args)=>{writes.push(args.alias_name);return 2;},silent);
  p.store.restore(data('Before'),1);
  const automatic=p.flush();
  p.store.setItem(profileKey,player('After'));
  const logout=p.flush();
  assert.deepEqual(await Promise.all([automatic,logout]),[true,true]);
  assert.deepEqual(writes,['After']);
  assert.equal(p.store.read().dirty,false);
});
