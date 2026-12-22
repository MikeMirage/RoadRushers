import {fundDeck} from './economy-fixtures.js';
import {partOffer} from '../src/car-progression.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {freeGrid,nextDrive} from '../src/driver-journey.js';
import {renderDriverHome,clubPass,giftContents,prizeActions} from '../src/driver-home.js';

function profile(){
  const store=new Map();
  return ()=>new League({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)});
}
function complete(l,id='quick',win=true){
  const v=l.owns('borough')?'borough':'coda';
  const a=l.begin(id,v,freeGrid(v));
  const position=win?1:a.count;
  const racers=Array.from({length:a.count},(_,i)=>({id:'p'+i,isPlayer:i+1===position,finishTime:29+i}));
  const r=l.settle(a.id,{complete:true,lapTimes:[racers[position-1].finishTime],position,racers});
  assert.equal(l.settle(a.id,{complete:true}),null);
  return r;
}
function one(html){assert.equal((html.match(/class="pilot-launch"/g)||[]).length,1);}
function debut(l,win=true){
  for(let i=1;i<=3;i++){
    const r=complete(l,'quick',win);
    if(i===3)fundDeck(l);
    const html=prizeActions(l,nextDrive(l),r);
    one(html);
    assert.match(html,i===3?/Ver Borough K en el garaje/:/data-prize-next/);
  }
  const r=l.unlock('borough'),html=giftContents(l,r,nextDrive(l));
  one(html);assert.match(html,/2 → 3 coches/);assert.match(html,/data-club-pass/);
  assert.equal((html.match(/data-bay=/g)||[]).length,3);
  assert.throws(()=>l.unlock('borough'));
}
test('Club preview is read-only, agrees with grid and survives restart and paid re-entry',()=>{
  const load=profile(),l=load();debut(l);
  const before=JSON.stringify(l.state);
  const pass=clubPass(l);
  one(pass);one(renderDriverHome(l,{}));
  for(const text of ['Vuelta al oasis','20 puntos','40 puntos','Käffa 63','Entrada por duelo · 100 CR','200 CR (+100 netos)','+6 puntos','Bosque','data-club-setup'])
    assert.ok(pass.includes(text),text);
  assert.equal(JSON.stringify(l.state),before);
  const a=l.begin('duel-club','borough');
  assert.equal(a.trackId,'world-sahara');assert.equal(a.debit,100);
  const resumed=load();
  assert.equal(nextDrive(resumed).kind,'event');
  assert.equal(resumed.begin('duel-club','borough').debit,0);
  assert.equal(resumed.state.credits,920);
});
test('free route to N2 has one primary button, no duplicate card meter and keeps other targets',()=>{
  const load=profile(),l=load();debut(l);
  const {cards,cost}=partOffer(l.state,'coda',0,1);
  for(const action of ['data-free-drive','data-motor-detail']){
    const r=complete(l);l.transaction(s=>{s.cards.coda=cards;s.credits=action==='data-free-drive'?cost-1:1300;});
    const html=prizeActions(l,nextDrive(l),r);
    one(html);assert.ok(html.includes(action));assert.ok((html.match(/<progress/g)||[]).length<=1);
  }
  l.upgrade('coda');assert.equal(load().state.credits,1300-cost);assert.equal(load().level('coda'),2);
  assert.equal(l.state.mastery.club||0,0);
});
test('six losses after early entry preserve 36/40, offer free recovery, then award Bosque once',t=>{
  t.mock.method(Math,'random',()=>.9);
  const load=profile(),l=load();debut(l,false);
  const {cards,cost}=partOffer(l.state,'coda',0,1);
  l.transaction(s=>{s.cards.coda=cards;s.credits=640+cost;});
  for(let i=0;i<6;i++){
    const r=complete(l,'duel-club',false);
    one(prizeActions(l,nextDrive(l),r));
    if(i===1)l.upgrade('coda');
  }
  const pass=clubPass(l);one(pass);assert.match(pass,/Te faltan 60 CR. Conservas tus 36 puntos/);
  assert.doesNotMatch(pass,/data-club-setup/);
  assert.equal(nextDrive(load()).kind,'quick');
  complete(l,'quick',false);complete(l,'duel-club',false);
  assert.match(clubPass(l),/data-take-club/);
  assert.equal(l.claimTrophy('club').gift,'kafer');
  assert.throws(()=>l.claimTrophy('club'));
  assert.ok(load().state.opened.includes('forest'));
});

test('driver pass reads the saved profile and escapes user text without changing the save',()=>{
  const l=profile()();
  l.rename('<b>Mika</b>');
  complete(l);
  const before=JSON.stringify(l.state);
  const html=renderDriverHome(l,{});
  assert.match(html,/data-open-driver data-league-page="profile"/);
  assert.match(html,/&lt;b&gt;Mika&lt;\/b&gt;/);
  assert.ok(html.includes(l.state.xp+' XP')&&html.includes(l.state.credits+' CR'));
  assert.equal(JSON.stringify(l.state),before);
});

test('coin burst starts at trophy, grows in depth and converges on the wallet',async()=>{
  const {coinPath}=await import('../src/club-motion.js');
  for(const width of [296,365,450]){
    const start={x:width/2,y:247},end={x:width-120,y:30};
    for(let i=0;i<8;i++){
      const at=t=>coinPath(t,i,start,end,width);
      assert.equal(at(0).x,start.x);
      assert.ok(Math.abs(at(1).x-end.x)<.001&&Math.abs(at(1).y-end.y)<.001);
      assert.ok(at(.5).scale>at(0).scale*2&&at(.55).x>end.x);
      for(let j=0;j<=32;j++){
        const {x,y,scale}=at(j/32);
        assert.ok(x+15*scale<=width&&y>=15*scale);
      }
    }
  }
});
