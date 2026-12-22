import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot,unpack} from '../web/beta/save.js';
import {syncPilot,profileKey} from '../web/beta/sync.js';

function local(){
 const map=new Map();
 return {key:i=>[...map.keys()][i],get length(){return map.size},getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
const player=name=>JSON.stringify({name,version:2,telemetry:['private']});
test('guest export is explicit and excludes sessions and test data',()=>{
 const l=local();
 l.setItem(profileKey,player('Sol'));
 l.setItem('prl.beta.auth','sensitive');
 assert.deepEqual(snapshot(l).values,{[profileKey]:'{"name":"Sol","version":2}'});
 assert.throws(()=>unpack({version:1,values:{'prl.beta.auth':'a'}}));
 l.setItem(profileKey,'{"version":2,"testAccess":true}');
 assert.throws(()=>snapshot(l));
});
test('separate pilots, retry after disconnect and submit only fastest free time',async()=>{
 const l=local(), calls=[];
 let offline=true;
 const pilot=syncPilot(l,'a',async(name,args)=>{
   if(offline)throw Error('offline');
   calls.push([name,args]);return 1;
 },()=>{});
 l.setItem(profileKey,player('guest'));
 pilot.store.restore({version:1,values:{}},0);
 pilot.store.setItem(profileKey,player('Sol'));
 pilot.store.recordPractice('world-sahara',{time:32.21,id:'coda'});
 pilot.store.recordPractice('world-sahara',{time:35,id:'other'});
 assert.equal(await pilot.flush(),false);
 assert(pilot.store.read().dirty);
 offline=false;assert(await pilot.flush());
 assert.equal(calls[0][1].alias_name,'Sol');
 assert.equal(calls[1][1].millis,32210);
 assert.equal(l.getItem(profileKey),player('guest'));
 assert.equal(syncPilot(l,'b',null,()=>{}).store.getItem(profileKey),null);
});
test('a concurrent write survives acknowledgement and a revision conflict preserves both saves',async()=>{
 const l=local();
 let n=0;
 const remote={revision:3,snapshot:{version:1,values:{[profileKey]:player('other')}}};
 const p=syncPilot(l,'a',async name=>{
   if(name==='prl_load')return [remote];
   if(n++===0){p.store.setItem(profileKey,player('New'));return 2;}
   throw Error('save_conflict');
 },()=>{});
 p.store.restore(snapshot(l),1);
 p.store.setItem(profileKey,player('Old'));
 assert.equal(await p.flush(),false);
 assert(p.conflict);
 assert.equal(p.store.getItem(profileKey),player('New'));
 await p.recover();
 assert.equal(p.store.getItem(profileKey),player('other'));
 assert.match(l.getItem('prl.beta.pilot.a.times.backup'),/New/);
});
