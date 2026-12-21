import test from 'node:test';
import assert from 'node:assert/strict';
import {gridBanners,gridThumbnail} from '../src/grid-banners.js';
import {driverRank} from '../src/driver-rank.js';
import {leagueById} from '../src/economy-config.js';
import {opponentTeam} from '../src/duel-flags.js';
import {modelName} from '../src/driver-journey.js';
import {teamMark} from '../src/team-liveries.js';
import {workshopThumb} from '../src/workshop-thumbs.js';

const player={isPlayer:true,id:'fairwind',slot:2,name:'Miquel',team:{name:'Foc & Llamp',symbol:'Lince'},
  league:leagueById('club'),rank:driverRank(5000).rank,score:289};
const rival={isPlayer:false,id:'borough',slot:1,name:'NOVA.7',team:opponentTeam(0),league:leagueById('forest'),score:248};

test('duel cards identify each pilot, actual model and class, and offer a single change control',()=>{
  const html=gridBanners([player,rival],{many:true,versus:true,animated:false});
  assert.equal(html.match(/data-change-car/g)?.length,1);
  assert.match(html,/<button type="button" class="chosen-racer" data-change-car aria-label="P2 · TÚ · Miquel · Foc &amp; Llamp/);
  assert.match(html,/class="grid-opponent" role="group" aria-label="P1 · IA · NOVA\.7/);
  assert.match(html,/>B 289<[^]*>C 248</);
  for(const pilot of [player,rival]){
    assert.ok(html.includes(teamMark(pilot.team)));
    assert.ok(html.includes(workshopThumb(pilot.id,'meta')));
    assert.ok(html.includes(modelName(pilot.id)));
  }
  assert.equal(html.match(/data-still/g)?.length,2);
  assert.doesNotMatch(html,/prl-rank-icon|Plata 1|>Foc &amp; Llamp<|>Fénix</);
  assert.match(html,/class="player-banner"[^]*?<strong>Miquel<\/strong><small class="grid-league">Liga Club<\/small>[^]*?class="grid-vehicle"[^]*?class="grid-model">Silver S15<\/span>[^]*?>B 289</);
  assert.match(html,/class="player-banner"[^]*?<strong>NOVA\.7<\/strong><small class="grid-league">Liga Bosque<\/small>[^]*?class="grid-vehicle"[^]*?class="grid-model">Borough K<\/span>[^]*?>C 248</);
  assert.doesNotMatch(html.slice(html.indexOf('class="grid-opponent"')),/prl-rank-icon|data-national|countries\//);
});

test('read-only grids preserve starting order and all opponents, even with repeated cars',()=>{
  for(const count of [4,8,12]){
    const roster=Array.from({length:count-1},(_,i)=>({...rival,name:'IA '+i,slot:i+1}));
    roster.push({...player,borrowed:true,slot:count});
    const html=gridBanners(roster,{many:false});
    assert.equal(html.match(/class="grid-opponent"/g)?.length,count-1);
    assert.equal(html.match(/class="player-banner"/g)?.length,count);
    assert.equal(html.match(/class="car-rating"/g)?.length,count);
    assert.deepEqual([...html.matchAll(/aria-label="P(\d+) ·/g)].map(m=>Number(m[1])),roster.map(r=>r.slot));
    assert.match(html,/data-change-car disabled/);
    assert.match(html,/Préstamo/);
    assert.doesNotMatch(html,/Cambiar|prl-showcase/);
  }
});

test('names stay text and a missing league is never replaced by XP rank or team name',()=>{
  const html=gridBanners([{...player,name:'<b>Tu "nombre"',team:{name:'<i>Escudería'},league:null},{...rival,rank:player.rank}]);
  assert.doesNotMatch(html,/<b>Tu|<i>Escudería|Tu "nombre"/);
  assert.match(html,/Tu &quot;nombre&quot;/);
  assert.match(html,/<small class="grid-league">Sin liga<\/small>/);
  assert.doesNotMatch(html,/prl-rank-icon|>Escudería<|Plata 1/);
});

test('the rival paint preview is shared by the welcome screen and the grid',()=>{
  const painted={...rival,paint:'#f01234'};
  const thumbnail=gridThumbnail(painted);
  assert.match(thumbnail,/class="grid-paint" style="--body-colour:#f01234/);
  assert.ok(gridBanners([player,painted]).includes(thumbnail));
});
