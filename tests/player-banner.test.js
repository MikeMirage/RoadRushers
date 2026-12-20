import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {playerIdentity,playerBanner} from '../src/player-banner.js';
import {normalizeTeam,teamMark} from '../src/team-liveries.js';
import {duelFlag} from '../src/duel-flags.js';
import {countries,flagUrl} from '../src/flag-countries.js';
import {cupGeometry} from '../src/victory-cup.js';
import {trophyDesign} from '../src/league-art.js';
import {EVENTS} from '../src/league.js';
import {filmPrefs,saveFilmPrefs} from '../studio/p2/film-card.js';

test('cinema follows the active team, level and player without changing saved league or custom label',()=>{
 const raw={name:'Apex Racing',country:'jp',letter:'Ñ'};
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const map=new Map([['prl.league.v2','{"name":"Alex","xp":15000}'],['prl.driver.livery.v1',JSON.stringify(raw)],['prl.cinema.v1','{"team":"Anterior"}']]);
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}});
  const p=filmPrefs();
  assert.equal(p.team,raw.name);
  assert.equal(p.identity.level,35);
  assert.equal(p.identity.rank.title,'PHANTOM');
  assert.match(p.identity.rankUrl,/35-phantom.webp/);
  assert.equal(saveFilmPrefs(p),true);
  assert.equal(JSON.parse(map.get('prl.cinema.v1')).team,'Anterior');
  assert.equal(map.get('prl.driver.livery.v1'),JSON.stringify(raw));
  assert.equal(map.get('prl.league.v2'),'{"name":"Alex","xp":15000}');
  assert.match(duelFlag({isPlayer:true}),/jp.svg/);
  assert.doesNotMatch(duelFlag({isPlayer:false,name:'Rival'}),/jp.svg/);
  assert.doesNotMatch(playerBanner({name:'<img onerror>',xp:15000},raw),/<img onerror>/);
  assert.equal(playerIdentity({xp:NaN}).level,1);
 }finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});
test('country is optional, local and does not overwrite the team mark',async()=>{
 const team={name:'Apex',country:'es',symbol:'Águila'};
 assert.equal(countries.length,249);
 for(const code of countries)await access(new URL('../public/assets/prl/countries/'+code+'.svg',import.meta.url));
 assert.equal(flagUrl('../es'),'');
 assert.equal(normalizeTeam({...team,country:'javascript:alert()'}).country,undefined);
 assert.equal(teamMark(team),teamMark({...team,country:''}));
 assert.match(teamMark(team,true),/countries\/es.svg/);
});
test('each league or event maps to a local crest and each tier uses a distinct turned profile',async()=>{
 for(const event of EVENTS){
  const d=trophyDesign(event);
  assert.ok(d,event.id);
  await access(new URL('../public/assets/prl/crests/'+d.key+'.webp',import.meta.url));
 }
 assert.equal(trophyDesign(null),null);
 const heights=[0,1,2].map(i=>{
  const g=cupGeometry(i);g.computeBoundingBox();const h=g.boundingBox.max.y-g.boundingBox.min.y;g.dispose();return h;
 });
 assert.ok(heights[2]>heights[1]&&heights[1]>heights[0]);
});
