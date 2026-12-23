import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {renderLeague} from '../src/league-ui.js';
import {renderSeasonPass,seasonReceipt} from '../src/paddock-ui.js';

test('Profile reserves a single hidden mount for the optional web account',()=>{
  const html=renderLeague({league:new League(null),page:'profile'});
  assert.equal(html.match(/data-account-slot/g)?.length,1);
  assert.match(html,/data-account-slot hidden aria-label="Mi cuenta"/);
});

test('Season preview keeps standard packs, mixed rewards, season IDs and final car visible',()=>{
  const current={status:'live',id:20812,progress:3,max:60,days:20,claimed:[],due:[0],
    number:1,title:'Aurora Boreal',theme:'norway',
    rewards:[{races:3,pack:0,turbo:500},{races:60,gift:'delta',gems:25,turbo:5000}]};
  const first=renderSeasonPass(current);
  assert.match(first,/Valle HF/);
  assert.match(first,/Sobre Estándar/);
  assert.match(first,/data-pass-claim="0" data-season="20812" >/);
  assert.match(first,/data-pass-claim="1" data-season="20812" disabled/);
  for(const [theme,cr] of [['fuji',3500],['brasil',4000]]){
    const html=renderSeasonPass({...current,theme,rewards:[{races:60,pack:2,cr,gems:30,turbo:5000}]});
    assert.match(html,/Sobre Élite/);
    assert.ok(html.includes(cr.toLocaleString('es')+' CR · 30 G'));
    assert.ok(html.includes('data-theme="'+theme+'"'));
  }
  assert.doesNotMatch(renderSeasonPass({...current,status:'ended'}),/data-pass-claim|data-pass-all/);
  const receipt=seasonReceipt({gift:'delta',packs:['Estándar','Premium'],credits:250,gems:15,cards:[]});
  assert.match(receipt,/Valle HF · Sobre Estándar · Sobre Premium · \+250 CR · \+15 gemas/);
});
