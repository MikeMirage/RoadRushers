import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Exercise the actual browser controller functions in a small DOM/session harness.
// Rendering and the physics engine have their own tests; these cover routing and
// the asynchronous handoff that can otherwise start a race behind another screen.
const source=readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
function controller(name){
  const match=source.match(new RegExp(`(?:^|\\n)(?:async )?function ${name}\\(`));
  assert(match,`Missing controller ${name}`);
  const start=match.index+(match[0].startsWith('\n')?1:0),rest=source.slice(start);
  const end=rest.slice(1).search(/\n(?:async )?function \w+\(/)+1;
  assert(end>0,`Cannot isolate ${name}`);
  return rest.slice(0,end);
}
function harness(){
  const calls=[],focus={focus:()=>calls.push('focus'),hasAttribute:()=>false};
  const context=vm.createContext({
    state:'hub',raceLaunching:false,vehicleLoadRequest:10,leaguePage:'time-attack',journeyView:'career',competitionView:'local',leagueSelection:null,leagueMessage:'',
    sectionTrail:[],showingWelcome:()=>false,leagueOrigin:'home',leagueReturn:null,roadId:null,driverFirst:false,
    timeAttackEventId:'first',timeAttackNextEventId:'second',world:{},settings:{camera:'chase'},preferencesOpen:false,
    setupOpen:false,preferencesTab:'graphics',preferencesSetupReturn:null,
    document:{activeElement:focus,querySelectorAll:()=>[]},
    competition:{cancel:()=>calls.push('cancel')},
    foregroundLaunch:{capture:()=>1,interrupt:()=>calls.push('interrupt'),mayStart:()=>true},
    $:()=>({querySelector:()=>focus,classList:{remove:()=>{}},scrollTop:0}),
    readJourney:()=>({journey:{objective:{eventId:'second',kind:'finish'}}}),
    playerCourses:()=>[{id:'world-sahara'}],
    timeAttackEvent:id=>['first','second'].includes(id)?{id,trackId:'world-sahara'}:null,
    createTimeAttackSettings:id=>({timeAttackEventId:id,vehicle:{id:'loaner'}}),
    refreshPlayground:()=>calls.push('refresh'),mountMetaBars:()=>calls.push('mount-meta-bars'),
    closeSetup:()=>{},clearPointers:()=>{},syncNavigation:()=>{},paintPreferences:()=>{},
    console,toast:()=>{},
  });
  context.showHub=()=>{calls.push('hub');context.state='hub';context.timeAttackEventId=null;context.timeAttackNextEventId=null;};
  context.launchTimeAttack=id=>{calls.push(`launch:${id}`);context.raceLaunching=true;};
  context.setState=state=>{context.state=state;};
  vm.runInContext(['isJourneyRoot','rememberSection','leaveSection','navigateJourney','continueTimeAttackJourney','openPreferences'].map(controller).join('\n'),context);
  return {context,calls};
}
test('return from a trial skips retired modes and restores the correct launch tab',()=>{
  for(const first of ['daily','career']){
    const {context:c}=harness();
    c.navigateJourney(first);c.navigateJourney('modes');c.navigateJourney('trials');
    assert.equal(c.leaguePage,'chrono');
    c.leaveSection();assert.equal(c.sectionTrail.length,0);assert.equal(c.leaguePage,'time-attack');
    assert.equal(c.journeyView,first);
    c.navigateJourney('trials');c.navigateJourney('garage');assert.equal(c.sectionTrail.length,0);
  }
});
test('closing Profile preserves the exact event detail without keeping the old wallet',()=>{
  const {context:c}=harness();
  c.leaguePage='tournaments';c.leagueSelection='club-open';c.leagueOrigin='tournaments';
  c.rememberSection('profile');c.leaguePage='profile';c.leagueSelection=null;
  c.leaveSection();
  assert.equal(c.leagueSelection,'club-open');assert.equal(c.leaguePage,'tournaments');
  assert.equal(c.leagueOrigin,'tournaments');
});
test('pausing on the grid restores the lesson or starts the lights before releasing controls',()=>{
  for(const from of ['lesson','countdown',null]){
    const {context:c,calls}=harness();
    Object.assign(c,{state:'paused',resultsSettling:false,pausedGrid:from,countdown:0,openLesson:()=>calls.push('lesson'),audio:{countdown:n=>calls.push(n)}});
    vm.runInContext(controller('resumeDrive'),c);
    c.document.hidden=true;c.resumeDrive();assert.equal(c.state,'paused');
    c.document.hidden=false;c.resumeDrive();
    assert.equal(c.state,from?'countdown':'running');
    assert.deepEqual(calls,from==='lesson'?['lesson']:from?[3]:[]);
  }
});
test('Carrera is the sole root and both old trial links now open the rally calendar',()=>{
  const {context:c}=harness();assert.equal(c.isJourneyRoot(),true);
  for(const destination of ['tracks','trials','garage']){
    c.navigateJourney(destination);assert.equal(c.isJourneyRoot(),false);
    assert.equal(c.leaguePage,destination==='garage'?'collection':'chrono');
    c.navigateJourney('modes');assert.equal(c.leaguePage,destination==='garage'?'collection':'chrono');
  }
  c.navigateJourney('career');assert.equal(c.isJourneyRoot(),true);
  c.leaguePage='home';assert.equal(c.isJourneyRoot(),false);
  c.navigateJourney('career');c.competitionView='daily';assert.equal(c.isJourneyRoot(),false);
});
test('navigation invalidates pending preload and cannot accept unknown routes',()=>{
  const {context:c,calls}=harness();c.raceLaunching=true;c.navigateJourney('tracks');
  assert.equal(c.vehicleLoadRequest,11);assert.equal(c.raceLaunching,false);assert(calls.includes('cancel'));
  const count=calls.length;c.navigateJourney('unknown');assert.equal(calls.length,count);
  c.state='loading';c.navigateJourney('garage');assert.equal(calls.length,count);
});
test('Next stays in Crono, launches the verified objective once and clears the result capability',()=>{
  const {context:c,calls}=harness();c.state='finished';
  c.continueTimeAttackJourney();c.continueTimeAttackJourney();
  assert.equal(calls.filter(value=>value==='launch:second').length,1);
  assert.equal(c.timeAttackNextEventId,null);assert.equal(c.leaguePage,'chrono');assert.equal(c.isJourneyRoot(),false);
});
test('Next rejects stale, optional, invalid, cancelled and already-loading results',()=>{
  for(const configure of [
    c=>{c.timeAttackNextEventId=null;},
    c=>{c.timeAttackNextEventId='injected';},
    c=>{c.readJourney=()=>({journey:{objective:{eventId:'first',kind:'finish'}}});},
    c=>{c.readJourney=()=>({journey:{objective:{eventId:'second',kind:'personal-best'}}});},
    c=>{c.state='hub';},c=>{c.raceLaunching=true;},c=>{c.timeAttackEventId=null;},
  ]){
    const {context:c,calls}=harness();c.state='finished';configure(c);c.continueTimeAttackJourney();
    assert.equal(calls.some(value=>value.startsWith('launch:')),false);
  }
});
test('a stale time trial cannot preload an archived track',async()=>{
  const {context:c}=harness();
  c.timeAttackEvent=()=>({id:'first',trackId:'puerto'});
  c.preloadVehicles=()=>assert.fail('Archived race started');
  vm.runInContext(controller('launchTimeAttack'),c);
  await c.launchTimeAttack('first');
  assert.equal(c.raceLaunching,false);
});
test('opening settings during real pending launch prevents the old preload from starting a session',async()=>{
  const {context:c,calls}=harness();let resolve;
  c.preloadVehicles=()=>new Promise(done=>{resolve=done;});
  c.closeGarage=()=>calls.push('close-garage');c.celebration={close:()=>{}};
  c.makeSession=()=>calls.push('session');c.start=()=>calls.push('start');
  vm.runInContext(controller('launchTimeAttack'),c);
  const pending=c.launchTimeAttack('first');assert.equal(c.raceLaunching,true);
  c.openPreferences();assert.equal(c.preferencesOpen,true);assert.equal(c.raceLaunching,false);
  assert.equal(calls.filter(call=>call==='mount-meta-bars').length,1);
  resolve();await pending;
  assert.equal(calls.includes('session'),false);assert.equal(calls.includes('start'),false);
  assert.equal(calls.includes('close-garage'),false);assert(calls.includes('interrupt'));
});
test('leaving while a preload is pending cannot bring the old track back over another route',async()=>{
  const {context:c,calls}=harness();let resolve;
  c.preloadVehicles=()=>new Promise(done=>{resolve=done;});
  c.makeSession=()=>calls.push('session');c.start=()=>calls.push('start');
  vm.runInContext(controller('launchTimeAttack'),c);
  const pending=c.launchTimeAttack('first');c.navigateJourney('garage');resolve();await pending;
  assert.equal(c.leaguePage,'collection');assert.equal(calls.includes('session'),false);assert.equal(calls.includes('start'),false);
});
