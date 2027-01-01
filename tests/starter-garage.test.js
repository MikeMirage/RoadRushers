import {legacyWelcome} from '../docs/economy/legacy-welcome.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {welcomeCars,presentWelcomeGift,welcomeAction,welcomeView} from '../src/rally-welcome.js';
import {renderStarterGarage} from '../src/rally-welcome-ui.js';

for(const car of welcomeCars)test('First garage shows the delivered '+car+' and leaves the cup ready after a reload', async()=>{
  const db=new Map();
  const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)};
  const l=legacyWelcome(storage,{welcome:true});
  welcomeAction(l,car);
  for(const key of ['duel','grid']){
    const a=l.beginWelcome('play');
    const racers=Array.from({length:a.count-1},(_,i)=>({id:'rival-'+i,isPlayer:false}));
    racers.push({id:'player',isPlayer:true});
    const result=l.settle(a.id,{complete:true,position:a.count,lapTimes:[36],racers});
    assert.equal(result.welcome,key);
  }
  assert.equal(await presentWelcomeGift(l,async v=>v.id===car),true);
  const saved=db.get(LEAGUE_KEY);
  const vm=welcomeView(l,true),html=renderStarterGarage(vm);
  assert.ok(html.includes('<h2>'+vm.carName+' '));
  assert.ok(html.includes('max="'+vm.target.need+'" aria-label="Cartas de '+vm.rivalName+'"'));
  assert.match(html,/Arrastra para girar/);
  assert.equal(html.match(/data-tour-exit/g)?.length,2);
  assert.doesNotMatch(html,/data-(shop|league-buy|journey-nav|welcome)=/);
  assert.doesNotMatch(renderStarterGarage({...vm,rivalOwned:true},true),/Arrastra|tour-next|<progress/);
  assert.equal(saved,db.get(LEAGUE_KEY));
  const next=legacyWelcome(storage,{welcome:true});
  assert.equal(await presentWelcomeGift(next,()=>assert.fail('no second delivery')),false);
  assert.deepEqual(next.state.owned,[car]);
  const attempt=next.beginWelcome('play');
  assert.equal(attempt.welcome,'cup1');
  assert.equal(attempt.vehicleId,car);
  assert.equal(attempt.entryPaid,0);
});
