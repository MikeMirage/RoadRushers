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
import {filmPrefs,saveFilmPrefs,paintCard,flagRib,animateFilmFlag,filmCardFrame,cardHeight,filmLayout,signaturePosition,composeFrame} from '../studio/p2/film-card.js';

test('cinema follows the active team, level and player without changing saved league or custom label',()=>{
 const raw={name:'Apex Racing',country:'jp',letter:'Ñ'};
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const map=new Map([['prl.league.v2','{"name":"Alex","xp":325000}'],['prl.driver.livery.v1',JSON.stringify(raw)],['prl.cinema.v1','{"team":"Anterior"}']]);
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
  assert.equal(map.get('prl.league.v2'),'{"name":"Alex","xp":325000}');
  assert.match(duelFlag({isPlayer:true}),/jp.svg/);
  assert.doesNotMatch(duelFlag({isPlayer:false,name:'Rival'}),/jp.svg/);
  assert.doesNotMatch(playerBanner({name:'<img onerror>',xp:325000},raw),/<img onerror>/);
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

test('compact film card keeps pilot first, a full-bleed flag and a legible rank',()=>{
 const texts=[],images=[];
 const ctx={
  scale(){},rect(){},fillRect(){},beginPath(){},lineTo(){},closePath(){},fill(){},save(){},restore(){},clip(){},
  createLinearGradient(){return {addColorStop(){}};},measureText(){return {width:90};},
  fillText(value,x,y,width){texts.push({value,x,y,width,font:this.font});},
  drawImage(image,x,y,w,h){images.push({image,x,y,w,h});}
 };
 const canvas={getContext:()=>ctx,ownerDocument:{createElement:()=>({getContext:()=>ctx})}},flag={naturalWidth:640},rank={naturalWidth:256};
 const identity=playerIdentity({name:'Miquel',xp:325000},{name:'Apex Racing',country:'jp'});
 const label=paintCard(canvas,{name:'Orbite HF'},{pilot:identity.pilot,team:identity.team.name,identity},rank,flag);
 assert.equal(label,'Miquel · Orbite HF · PHANTOM · Nivel 35');
 assert.deepEqual(texts.map(t=>t.value),['MIQUEL','Orbite HF','NV. 35']);
 assert.ok(parseInt(texts[0].font.match(/\d+px/)[0])>parseInt(texts[1].font.match(/\d+px/)[0]));
 assert.equal(texts[0].x,texts[1].x);
 const icon=images.find(i=>i.image===rank);
 assert.equal(texts[2].x,icon.x+icon.w/2);
 assert.ok(images.some(i=>i.image===flag));
 assert.ok(icon.w>=cardHeight*.75&&icon.x>texts[0].x);
 assert.ok(icon.y>=0&&icon.y+icon.h<=cardHeight);
 assert.ok(canvas.height/canvas.width<.21);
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
  assert.equal(start.x,0);
  assert.equal(start.y+start.height/2,cardHeight/2);
  assert.ok(start.y<0&&start.y+start.height>cardHeight);
  assert.ok(end.height<start.height&&end.x>=(width===114?96:114));
  let prev=start.x;
  for(let n=1;n<=120;n++){
   const rib=flagRib(n/120,t,width);
   assert.ok(rib.x>prev&&rib.height>0);
   assert.ok(rib.y+rib.height*.025<=0,'the upper hem stays beyond the crop');
   assert.ok(rib.y+rib.height*.975>=cardHeight,'the lower hem stays beyond the crop');
   prev=rib.x;
  }
 }
});

test('film titles assemble behind the stripe, hold, then slide left on the film clock',()=>{
 const steps=[],duration=25.2,half=duration/2;
 const ctx={
  clearRect(){},save(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},
  clip(){steps.push('clip')},restore(){},fill(){},fillRect(){},
  createLinearGradient:()=>({addColorStop(){}}),
  drawImage(image,x){steps.push(x)}
 };
 const layer={getContext:()=>ctx};
 const master={width:900,height:186,ownerDocument:{createElement:()=>layer}};
 const at=(time,motion=true)=>filmCardFrame(master,time,duration,motion);
 assert.equal(at(0),null);
 assert.equal(at(.4),layer);
 assert.deepEqual(steps,['clip',0]);
 assert.equal(at(.9),master);
 assert.equal(at(half),master);
 for(const t of [.1,.2,.3,.4])assert.equal(at(half+t),layer);
 assert.ok(steps[2]<0&&steps[3]<steps[2]&&steps[4]<steps[3]&&steps[5]<steps[4]);
 assert.equal(at(half+.45),null);
 assert.equal(at(22),null);
 assert.equal(at(.9),master);
 assert.equal(at(0,false),master);
 assert.equal(at(half,false),master);
 assert.equal(at(half+.05,false),null);
 assert.equal(filmCardFrame(null,.9,duration),null);
});

test('night film locks the signature to the right, and day choices are kept',()=>{
 assert.equal(signaturePosition('noche','left'),'right');
 assert.equal(signaturePosition('noche','bottom'),'right');
 assert.equal(signaturePosition('dia','left'),'left');
 assert.equal(signaturePosition('garaje','bottom'),'bottom');
 for(const [w,h] of [[320,568],[390,844],[1080,1920],[1920,1080],[680,680]]){
  for(const position of ['left','right','bottom']){
   const {x,y,width,height,logoX,logoY,logoWidth,logoHeight}=filmLayout(w,h,position);
   assert.ok(x>=0&&x+width<=w&&logoX>=0&&logoX+logoWidth<=w);
   if(position==='bottom')assert.ok(Math.abs(logoX+logoWidth/2-w/2)<=1);
   else{
    assert.ok(Math.abs(logoY+logoHeight/2-y-height/2)<=1);
    assert.ok(position==='right'?x+width<logoX:logoX+logoWidth<x);
   }
   if(h/w>=1.65){
    assert.ok(y>=h*.12-1&&logoY>=h*.12-1);
    assert.ok(logoY+logoHeight<=h*.79+1);
   }
  }
 }
});

test('the day flag starts at the left edge, above the garage card, with the same lower signature',()=>{
 for(const [w,h] of [[320,568],[390,844],[1080,1920],[1920,1080],[680,680]]){
  const day=filmLayout(w,h,'bottom','dia');
  const garage=filmLayout(w,h,'bottom','garaje');
  assert.equal(day.x,0);
  assert.ok(garage.x>0&&day.y<garage.y);
  if(h/w>=1.65)assert.equal(day.y,Math.round(h*.10));
  for(const key of ['width','height','logoX','logoY','logoWidth','logoHeight'])assert.equal(day[key],garage[key]);
  assert.deepEqual(filmLayout(w,h,'left','dia'),filmLayout(w,h,'left','garaje'));
  assert.deepEqual(filmLayout(w,h,undefined,'dia'),filmLayout(w,h));
 }
 const draws=[];
 const target={width:1080,height:1920,getContext:()=>({save(){},restore(){},drawImage(...args){draws.push(args)}})};
 composeFrame(target,'shot','flag',{image:'PRL',position:'bottom',location:'dia'});
 assert.deepEqual(draws[1].slice(0,3),['flag',0,192]);
});

test('film compositor puts the white PRL beside the pilot and leaves the source camera untouched',()=>{
 const draws=[];
 const target={width:780,height:1688,getContext:()=>({save(){},restore(){},drawImage(...args){draws.push(args)}})};
 const flag={width:900,height:186},mark={image:'PRL',position:'right',darkInk:false};
 composeFrame(target,'shot',flag,mark);
 assert.deepEqual(draws.map(d=>d[0]),['shot',flag,'PRL']);
 const [,x,y,w,h]=draws[1], [,lx,ly,,lh]=draws[2];
 assert.ok(lx>x+w&&Math.abs(ly+lh/2-y-h/2)<=1);
 assert.ok(y>200);
});
