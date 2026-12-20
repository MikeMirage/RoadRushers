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
import {filmPrefs,saveFilmPrefs,paintCard,flagRib,animateFilmFlag} from '../studio/p2/film-card.js';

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

test('film card leads with pilot, blends the flag on the left and reserves space for a large rank',()=>{
 const texts=[],images=[];
 const ctx={
  scale(){},rect(){},fillRect(){},beginPath(){},lineTo(){},closePath(){},fill(){},save(){},restore(){},clip(){},
  createLinearGradient(){return {addColorStop(){}};},measureText(){return {width:90};},
  fillText(value,x,y,width){texts.push({value,x,y,width,font:this.font});},
  drawImage(image,x,y,w,h){images.push({image,x,y,w,h});}
 };
 const canvas={getContext:()=>ctx,ownerDocument:{createElement:()=>({getContext:()=>ctx})}},flag={naturalWidth:640},rank={naturalWidth:256};
 const identity=playerIdentity({name:'Miquel',xp:15000},{name:'Apex Racing',country:'jp'});
 const label=paintCard(canvas,{name:'Orbite HF'},{pilot:identity.pilot,team:identity.team.name,identity},rank,flag);
 assert.equal(label,'Miquel · Orbite HF · PHANTOM · Nivel 35');
 assert.deepEqual(texts.map(t=>t.value),['MIQUEL','Orbite HF','NV. 35']);
 assert.ok(parseInt(texts[0].font.match(/\d+px/)[0])>parseInt(texts[1].font.match(/\d+px/)[0]));
 assert.equal(texts[0].x,texts[1].x);
 const icon=images.find(i=>i.image===rank);
 assert.equal(texts[2].x,icon.x+icon.w/2);
 assert.ok(images.some(i=>i.image===flag));
 assert.ok(icon.w>=56&&icon.x>texts[0].x);
 const count=images.length;
 animateFilmFlag(canvas,0);
 assert.equal(images.length,count,'static at pause');
 animateFilmFlag(canvas,1);
 assert.ok(images.length>count);
 assert.equal(texts.length,3,'only the fabric is animated');
});

test('cinematic cloth has a fixed hoist, foreshortening and ordered ribs throughout the loop',()=>{
 assert.notEqual(flagRib(.6,0).y,flagRib(.6,1).y);
 for(const width of [114,134])for(let i=0;i<=100;i++){
  const t=i/40;
  const start=flagRib(0,t,width),end=flagRib(1,t,width);
  assert.deepEqual([start.x,start.y,start.height],[0,2,80]);
  assert.ok(end.height<start.height&&end.x>=(width===114?96:114));
  let prev=start.x;
  for(let n=1;n<=120;n++){
   const rib=flagRib(n/120,t,width);
   assert.ok(rib.x>prev&&rib.height>0);
   prev=rib.x;
  }
 }
});
