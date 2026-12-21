import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {output} from './drive.mjs';
const root=pathToFileURL(process.cwd()+'/src/').href;
let src=fs.readFileSync('docs/economy/first-week.mjs','utf8').replaceAll('../../src/',root);
function patch(k,v){assert.equal(src.split(k).length,2,k);src=src.replace(k,()=>v)}
patch('function driveAttempt(a,skill){',`
import {duelTrack} from '${root}league.js';
import assert from 'node:assert/strict';
export const pairs=[];
function driveAttempt(a,skill){`);
patch('const result={complete:true,',`const rival=race?.rivals[0];
    const result={vs:rival?.drive.vehicle.id,pilot:rival?.name,vsLevel:rival?.drive.vehicle.economyLevel,complete:true,`);
patch('chooseShort=false}={})',"chooseShort=false,policy='base'}={})");
patch('return ()=>league.begin(id,car);',`
      if(id!=='duel-mediterranean'||s.run||!e.stock||e.stock===car)return ()=>league.begin(id,car);
      const track=duelTrack(s,e);
      if(policy==='base')return ()=>{
        const scratch=new Map(memory);
        const alt=new League({getItem:k=>scratch.get(k)??null,setItem:(k,v)=>scratch.set(k,v)},{today:()=>24000+day,welcome:true});
        const b=alt.begin(id,e.stock);
        const a=league.begin(id,car);
        assert.ok(!a.loan&&b.loan&&b.vehicleId===e.stock&&b.level===1);
        assert.ok(a.debit===400&&b.debit===400&&a.seed===b.seed&&a.trackId===b.trackId&&a.trackId===track);
        const result=(e)=>{
          const r=driveAttempt(e,skill);
          return {car:e.vehicleId,level:e.level,seconds:r.lapTimes.reduce((s,x)=>s+x,0),place:r.position,vs:r.vs,pilot:r.pilot,vsLevel:r.vsLevel};
        };
        const own=result(a),borrowed=result(b);
        assert.equal(own.pilot,borrowed.pilot);assert.equal(own.vs,borrowed.vs);
        pairs.push({index,day,skill,track,seed:a.seed,own,borrowed});
        return a;
      };
      return ()=>league.begin(id,policy==='both'||policy===track?e.stock:car);`);
patch('sessions.push({day,',`const entry=league.event('duel-'+s.opened.at(-1)).fee;
    sessions.push({day,entry,xp:s.xp,run:s.run?.eventId,paid:s.run?.paid,`);
const save=output('loan-week'),put=output('loan-pairs');
try{
 const {profiles,playProfile,pairs}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
 for(const policy of ['base','both','fuji-lake','norway-eight']){
  for(const i of profiles.keys()){
   const r=playProfile(i,{hardStop:true,policy});
   assert.ok(r.log.every(v=>v.credits>=0));
   save({policy,...r});if(i%5===4)console.log(policy,i,pairs.length);
  }
  if(policy==='base')for(const r of pairs)put(r);
 }
}catch(e){console.error(e.message.slice(0,260),e.stack?.split('\n').slice(1,6).map(a=>a.slice(-110)));process.exitCode=1}
