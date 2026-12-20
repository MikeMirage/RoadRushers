import test from 'node:test';
import assert from 'node:assert/strict';
import {clubEntryStep,needsDebut} from '../src/team-debut.js';
import {normalizeTeam,teamName,escapeTeamName,teamBands,teamMark} from '../src/team-liveries.js';
import {promotion} from '../src/driver-rank.js';

test('preparing a rally duel skips team creation and a second invitation without enrolling',()=>{
 for(const welcome of [{step:'complete'},{step:'invite',parked:true}]){
   const s={welcome,mastery:{club:0},credits:100,opened:['club'],ledger:[]};
   const before=structuredClone(s);
   assert.equal(clubEntryStep(s),'setup');
   assert.equal(clubEntryStep(s,'prizes'),'pass');
   assert.equal(clubEntryStep(s,'setup'),'setup');
   assert.deepEqual(s,before);
 }
 assert.equal(clubEntryStep({mastery:{club:6}}),'pass');
 assert.equal(clubEntryStep({},'setup'),'setup');
});

test('offer once before Club, preserving existing team, active runs and veteran profiles',()=>{
 const s={xp:180,mastery:{},opened:['club'],ledger:[]};
 assert.equal(needsDebut(s,{}),true);
 assert.equal(needsDebut(s,{name:'Escudería Norte'}),false);
 for(const progress of [{mastery:{club:6}},{opened:['club','forest']},{run:{eventId:'duel-club'}},{ledger:[{eventId:'duel-club',finished:true}]}]){
   assert.equal(needsDebut({...s,...progress},{}),false);
 }
 assert.equal(needsDebut({...s,ledger:[{eventId:'quick',finished:true}]},{}),true);
});
test('liveries made before naming remain usable, accented initials and escaped names round trip',()=>{
 const old={primary:'#0033aa',secondary:'#efaf00',letter:'Ñ',symbol:'Águila',shape:'Emblema'};
 assert.deepEqual(normalizeTeam(old),{name:'',band:'#080910',...old});
 assert.equal(teamName('   Rápidos   del   Sur  '),'Rápidos del Sur');
 assert.equal(teamName(' <>   '),'');
 assert.equal(teamName('abcdefghijklmnopqrstuvwxyz').length,20);
 assert.equal(escapeTeamName('R&D "A"'),'R&amp;D &quot;A&quot;');
 assert.equal(normalizeTeam({...old,name:15}).name,'');
});
test('team identity uses the same editable field, trim, band and symbol on both surfaces',()=>{
 const team=normalizeTeam({shape:'Redondo',symbol:'Águila',primary:'#1844ef',secondary:'#ffbe10',band:'#18091f'});
 for(const cloth of [false,true]){
   const stops=teamBands(team,cloth);
   assert.deepEqual([...new Set(stops.map(([,color])=>color))],[team.primary,team.secondary,team.band]);
   assert.equal(stops[4][1],team.band);
   for(const [index,[offset,color]] of stops.entries())assert.deepEqual(stops.at(-index-1),[100-offset,color]);
   const mark=teamMark(team,cloth);
   assert.match(mark,/Águila/);
   assert.equal(mark.includes('data-shape="Redondo"'),!cloth);
   assert.equal(mark.includes('data-cloth'),cloth);
 }
 assert.equal(normalizeTeam({band:'url(bad)'}).band,'#080910');
 assert.deepEqual(normalizeTeam(JSON.parse(JSON.stringify(team))),team);
});
test('a rank-up is signalled once in a race receipt, no spotlight for reduced motion',()=>{
 const start={xp:120,animations:true};
 const won=promotion(start,{xp:60});
 assert.match(won,/<prl-rank-up/);
 assert.match(won,/data-shine/);
 assert.match(won,/02-aficionado-2.webp/);
 assert.doesNotMatch(promotion({...start,animations:false},{xp:60}),/data-shine/);
 assert.equal(promotion({...start,xp:180},{xp:60}),'');
});
