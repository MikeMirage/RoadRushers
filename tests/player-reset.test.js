import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY} from '../src/league.js';
import {progressPrompt,renderLeague} from '../src/league-ui.js';
import {welcomeView} from '../src/rally-welcome.js';
import {renderRallyWelcome} from '../src/rally-welcome-ui.js';
import {testStorage} from '../src/test-profile.js';

function storage(){
  const items=new Map();
  return {
    get length(){return items.size;},
    key:i=>[...items.keys()][i]??null,
    getItem:k=>items.get(k)??null,
    setItem:(k,v)=>items.set(k,String(v)),
    removeItem:k=>items.delete(k),
    snapshot:()=>Object.fromEntries(items)
  };
}
const fresh=db=>new League(db,{welcome:true});

test('restart clears the local garage, results and old imports while keeping identity and editor work',async()=>{
  const db=storage();
  db.setItem('prl.league.v1',JSON.stringify({version:1,owned:['woking'],xp:500}));
  db.setItem('roadrushers.career.v1',JSON.stringify({unlocked:['woking']}));
  const l=fresh(db);
  assert.ok(l.owns('woking'));
  l.rename('Alex');
  l.setAnimations(false);
  l.transaction(s=>{
    s.stats.races=21;s.cards.borough=90;s.gems=44;s.records.oasis=32;s.mastery.club=10;
    s.levels.coda=2;s.claims.prize=true;
  });
  l.begin('duel-club','coda');
  const revision=l.state.revision;
  const keep=['roadrushers.preferences.v1','prl.driver.livery.v1','roadrushers.competition.v1',
    'roadrushers.track-editor.v2','roadrushers.saved-tracks.v1','roadrushers.track-kit.v1',
    'another-app','prl.league.v1.notes','roadrushers.ghost.v10.sample'];
  const clear=['roadrushers.results.v1','roadrushers.time-attack.v1','roadrushers.time-attack.paint.v1',
    'roadrushers.time-attack-capture.v1','roadrushers.customization.v1','prl.garage.favorites.v1',
    'roadrushers.ghost.v1.a','roadrushers.ghost.v1.b','roadrushers.v3.sahara.borough','prl.p2.garage.1.borough'];
  for(const key of [...keep,...clear])db.setItem(key,'value-'+key);
  await l.execute(()=>l.resetProgress());
  assert.deepEqual(Object.keys(db.snapshot()).sort(),[LEAGUE_KEY,...keep].sort());
  for(const key of keep)assert.equal(db.getItem(key),'value-'+key);
  const s=fresh(db).state;
  assert.deepEqual([s.name,s.animations,s.revision],['Alex',false,revision+1]);
  assert.deepEqual([s.credits,s.xp,s.stats.races,s.gems,s.mastery.club,s.cards.borough],[0,0,0,15,0,0]);
  assert.deepEqual([s.owned,s.levels,s.records,s.ledger,s.opened],[[],{},{},[],['club']]);
  assert.equal(s.claims.prize,undefined);
  assert.equal(s.run,null);
  assert.equal(s.pending,null);
  assert.equal(s.welcome.step,'duel');
  assert.equal(fresh(db).beginWelcome('play').welcome,'duel');
});

test('a stale tab cannot undo or repeat a reset or delete newer records',()=>{
  const db=storage(),l=new League(db),stale=new League(db);
  l.resetProgress();
  db.setItem('roadrushers.results.v1','new records');
  const after=db.snapshot();
  assert.throws(()=>stale.rename('Old'),/otra pestaña/);
  assert.throws(()=>stale.resetProgress(),/otra pestaña/);
  assert.deepEqual(db.snapshot(),after);
});

test('failed saves and interrupted deletion leave the previous game playable',()=>{
  for(const failure of ['save','delete']){
    const db=storage(),l=new League(db);
    l.rename('Alex');
    db.setItem('roadrushers.results.v1','records');
    db.setItem('roadrushers.customization.v1','paint');
    const before=db.snapshot(),state=l.state;
    if(failure==='save')db.setItem=()=>{throw Error('Quota exceeded');};
    else{
      const remove=db.removeItem;
      db.removeItem=k=>{if(k==='roadrushers.customization.v1')throw Error('Storage unavailable');remove(k);};
    }
    assert.throws(()=>l.resetProgress(),/partida sigue intacta/);
    assert.equal(l.state,state);
    assert.deepEqual(db.snapshot(),before);
    assert.equal(fresh(db).state.name,'Alex');
  }
});

test('test and read-only profiles never expose or execute the local reset',()=>{
  const db=storage();
  new League(db).rename('Alex');
  const overlay=new League(testStorage(db,storage()));
  const invalid=storage();
  invalid.setItem(LEAGUE_KEY,'broken');
  for(const [l,source] of [[overlay,db],[fresh(invalid),invalid]]){
    const before=source.snapshot();
    assert.doesNotMatch(renderLeague({league:l,page:'profile'}),/data-reset-progress/);
    assert.throws(()=>l.resetProgress(),/perfil local/);
    assert.deepEqual(source.snapshot(),before);
  }
});

test('reset is a separate, explicit choice in the player menu and during onboarding',()=>{
  const l=new League(storage());
  l.rename('<Alex>');
  const profile=renderLeague({league:l,page:'profile'});
  assert.equal(profile.match(/data-reset-progress/g)?.length,1);
  assert.doesNotMatch(profile,/data-confirm-reset/);
  const prompt=progressPrompt(l.state,true);
  assert.match(prompt,/data-confirm-reset/);
  assert.match(prompt,/no se puede deshacer/);
  assert.doesNotMatch(prompt,/<Alex>/);
  l.resetProgress();
  assert.doesNotMatch(renderRallyWelcome(welcomeView(l,true)),/data-open-driver/);
  l.transaction(s=>{s.welcome.step='grid';s.stats.races=1;});
  assert.match(renderRallyWelcome(welcomeView(l,true)),/data-open-driver/);
  assert.match(progressPrompt(l.state,false),/data-reset-progress/);
  assert.doesNotMatch(progressPrompt(l.state,false),/data-confirm-reset/);
});

test('pilot licence separates race stats, rank progress and destructive confirmation',()=>{
  const s={name:'<Mike>',xp:60,credits:0,stats:{races:4,wins:1,podiums:2,laps:13},owned:[],welcome:{starter:'delta'}};
  assert.doesNotMatch(progressPrompt(s,false),/data-replay-starter/);
  s.owned=['delta'];
  const profile=progressPrompt(s,false);
  assert.match(profile,/&lt;Mike&gt;/);
  assert.match(profile,/60 \/ 100 XP/);
  assert.doesNotMatch(profile,/data-replay-starter/);
  assert.match(profile,/25 %[\s\S]*Vueltas[\s\S]*13<\/dd>/);
  assert.doesNotMatch(profile,/data-confirm-reset/);
  const confirm=progressPrompt(s,true);
  assert.match(confirm,/data-confirm-reset/);
  assert.doesNotMatch(confirm,/data-replay-starter/);
});
