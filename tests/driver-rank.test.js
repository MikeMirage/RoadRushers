import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {League} from '../src/league.js';
import {driverHeader} from '../src/driver-home.js';
import {finishPrize,renderLeague} from '../src/league-ui.js';
import {RANKS,driverRank,promotion} from '../src/driver-rank.js';
import {SYMBOLS,SHAPES,teamMark,normalizeTeam} from '../src/team-liveries.js';

const fresh=()=>new League({getItem(){return null},setItem(){}});
test('all 35 ranks have unique artwork and exact XP boundaries on header and profile',()=>{
  const league=fresh(),files=new Set();
  assert.equal(RANKS.length,35);
  for(const [i,rank] of RANKS.entries()){
    const {xp,level,title,file}=rank;
    assert.equal(level,i+1);
    assert.equal(driverRank(xp).rank,rank);
    if(i)assert.equal(driverRank(xp-1).rank,RANKS[i-1]);
    const webp=readFileSync(new URL('../public/assets/prl/ranks/'+file,import.meta.url));
    assert.equal(webp.toString('ascii',8,12),'WEBP');
    files.add(webp.toString('base64'));
    league.state.xp=xp;
    const header=driverHeader(league);
    assert.ok(header.includes(file)&&header.includes(title));
    const profile=renderLeague({league,page:'profile'}).replace(header,'');
    assert.ok(profile.includes(file)&&profile.includes(title));
    assert.equal(profile.includes('Rango máximo'),i===34);
    assert.equal(promotion(league.state,{xp:1}).includes(file),i>0);
  }
  assert.equal(files.size,35);
  assert.deepEqual(RANKS.slice(27).map(r=>r.title),['Profesional 1','Profesional 2','Profesional 3','Leyenda 1','Leyenda 2','Divinidad','Insuperable','PHANTOM']);
});
test('a settled race crossing a threshold presents one promotion without granting anything twice',()=>{
  const l=fresh();
  for(const [initial,expected] of [[0,null],[60,'Aficionado 2'],[324980,'PHANTOM'],[325040,null]]){
    l.state.xp=initial;
    const a=l.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,mode:'race'});
    const r=l.settle(a.id,{complete:true,lapTimes:[28],position:1,racers:[]});
    assert.equal(l.state.xp,initial+60);
    const saved=JSON.stringify(l.state);
    const {body}=finishPrize(l,r);
    assert.equal((body.match(/prl-promotion/g)||[]).length,expected?1:0);
    if(expected)assert.ok(body.includes(expected));
    assert.equal(JSON.stringify(l.state),saved);
  }
});
test('no promotion on qualifying, ineligible or zero XP. Reduced motion still shows the badge',()=>{
  const s={xp:100,animations:false};
  for(const r of [{xp:1,qualifying:true},{xp:60,eligible:false},{xp:0},{}])assert.equal(promotion(s,r),'');
  assert.match(promotion(s,{xp:40}),/Aficionado 2/);
  assert.doesNotMatch(promotion(s,{xp:40}),/data-shine/);
});
test('50 symbols, one letter and two validated colours work on five different outlines',()=>{
  assert.equal(SYMBOLS.length,50);
  assert.equal(new Set(SYMBOLS.map(t=>t.name)).size,50);
  assert.equal(new Set(SYMBOLS.map(t=>t.path)).size,50);
  assert.equal(SHAPES.length,5);
  for(const shape of SHAPES){
    const marks=SYMBOLS.map(s=>teamMark({shape,symbol:s.name}));
    assert.equal(new Set(marks).size,50);
    const custom=teamMark({shape,letter:'Ñ',primary:'#345678',secondary:'#fedcba'});
    assert.ok(custom.includes('>Ñ<')&&custom.includes(shape)&&custom.includes('#345678')&&custom.includes('#fedcba'));
  }
  assert.deepEqual(normalizeTeam({shape:'<style>',letter:'AB',symbol:'unknown',primary:'url(x)',secondary:'red'}),normalizeTeam(null));
  assert.ok(!driverHeader(fresh()).includes('prl-team-grid'));
});
