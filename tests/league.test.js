import {fundDeck} from './economy-fixtures.js';
import {partOffer} from '../src/car-progression.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUE_KEY,EVENTS,licenseTier,acquisition,LEAGUES} from '../src/league.js';
import {League as Legacy} from '../src/league-legacy.js';
import {VEHICLES} from '../src/game-catalog.js';
import {groups,upgradedVehicle,UPGRADE_COSTS} from '../src/economy-config.js';
import {vehiclePowerClass} from '../src/vehicle-regulations.js';
import {playgroundTracks,resolvePlayground} from '../src/playground.js';
import {renderLeague} from '../src/league-ui.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
const field=(place,count=4)=>{const rivals=Array.from({length:count-1},(_,i)=>({id:`rival-${i}`,finishTime:80+i*5}));rivals.splice(place-1,0,{id:'player',isPlayer:true,finishTime:78+(place-1)*5});return rivals;};
const finish=(l,a,place=1)=>l.settle(a.id,{complete:true,lapTimes:Array(a.laps).fill(30),position:place,racers:field(place,a.count)});
const quick=l=>finish(l,l.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,mode:'race'}));
const cup=(l,id,car,place=1)=>{let r;for(const _ of EVENTS.find(e=>e.id===id).tracks)r=finish(l,l.begin(id,car),place);return r;};
test('catalogue covers every production ID exactly once and leagues resolve into real tracks',()=>{
 const ids=Object.values(groups).flat();assert.equal(ids.length,VEHICLES.length);assert.equal(new Set(ids).size,ids.length);
 for(const v of VEHICLES)assert(ids.includes(v.id));
 const tracks=playgroundTracks();for(const e of EVENTS)for(const id of [...e.tracks,...e.qualifiers||[]]){assert(tracks.some(t=>t.id===id),id);assert(!resolvePlayground({trackId:id,vehicleId:'coda',width:'original'}).error);}
 for(const l of LEAGUES.slice(1)){const prior=LEAGUES.slice(0,l.index).flatMap(x=>groups[x.id]);assert(prior.length>=l.owned);assert(prior.some(id=>vehiclePowerClass(VEHICLES.find(v=>v.id===id))===l.category));}
});
test('three finishes cannot buy a car, funded unlock consumes cards and CR, duplicate commands cannot pay twice',()=>{
 const l=new League(store());assert.equal(l.state.credits,600);quick(l);quick(l);const r=quick(l);assert.throws(()=>l.unlock('borough'));fundDeck(l);assert.equal(l.state.credits,1020+acquisition('borough').cr);
 const receipt=l.unlock('borough');assert.equal(receipt.gift,'borough');assert.equal(l.state.cards.borough,0);assert.equal(l.state.credits,1020);assert.throws(()=>l.unlock('borough'));
 assert.equal(l.settle(r.id,{complete:true,lapTimes:[30]}),null);
});
test('duel debits once, reload resumes paid attempt, loss pays cards but no CR',()=>{
 const st=store(),l=new League(st);let a=l.begin('duel-club','coda');assert.equal(l.state.credits,500);assert.equal(a.count,2);
 const loaded=new League(st);assert.equal(loaded.settle(a.id,{complete:true,lapTimes:[30],position:1}),null);
 a=loaded.begin('duel-club','coda');assert.equal(loaded.state.credits,500);const r=finish(loaded,a,2);assert.equal(r.credits,0);assert.equal(r.net,-100);assert.equal(r.mastery,6);assert.equal(loaded.state.credits,500);assert.ok(r.cards.reduce((n,a)=>n+a.count,0)>=2);
 const win=finish(loaded,loaded.begin('duel-club','coda'));assert.equal(win.net,100);assert.equal(loaded.state.credits,600);
});
test('exact duel tie refunds fee without a win; abandonment never pays',()=>{
 const l=new League(store()),a=l.begin('duel-club','coda');const r=l.settle(a.id,{complete:true,lapTimes:[30],position:1,racers:[{id:'player',isPlayer:true,finishTime:30},{id:'rival-0',finishTime:30}]});assert.equal(r.net,0);assert.equal(r.mastery,6);assert.equal(l.state.credits,600);
 const b=l.begin('duel-club','coda');l.retire();assert.equal(finish(l,b),null);assert.equal(l.state.credits,500);
});
test('no rewards for practice, custom tracks, extra laps or incomplete evidence',()=>{
 for(const args of [{mode:'practice'},{laps:3},{pace:'fast'},{count:8}]){const l=new League(store()),a=l.begin('quick','coda',{trackId:'world-sahara',count:4,laps:1,...args});const r=finish(l,a);assert.equal(r.credits,0);assert.equal(r.cards.length,0);}
 const l=new League(store()),a=l.begin('quick','coda');assert.equal(l.settle(a.id,{complete:true,lapTimes:[NaN]}),null);assert.equal(l.settle(a.id,{complete:false,lapTimes:[30]}),null);assert.equal(l.settle(a.id,{complete:true,lapTimes:[30,30]}),null);
});
test('tournament pays final only, entrants can lose and incomplete standings are rejected',()=>{
 const l=new League(store());l.transaction(s=>{s.xp=100;});finish(l,l.begin('club-open','coda'));finish(l,l.begin('club-open','coda'));assert.equal(l.state.credits,600);
 let a=l.begin('club-open','coda');assert.equal(l.state.credits,300);assert.throws(()=>l.settle(a.id,{complete:true,lapTimes:[30],position:4,racers:[]}));
 assert.equal(finish(l,a,4).credits,0);assert.equal(finish(l,l.begin('club-open','coda'),4).credits,0);
 const r=finish(l,l.begin('club-open','coda'),4);assert.equal(r.rank,4);assert.equal(r.net,-300);assert.equal(l.state.credits,300);assert.equal(l.state.run,null);
});
test('licenses grant bridge contracts, not automatic ownership, and never duplicate',()=>{
 const l=new League(store());const r=cup(l,'club','coda');assert.equal(r.contract,'apex');assert.equal(l.state.cards.apex,acquisition('apex').cards);assert(!l.owns('apex'));assert.equal(licenseTier(l.state),1);
 l.transaction(s=>{s.credits+=acquisition('apex').cr;});l.unlock('apex');assert(l.owns('apex'));assert.equal(cup(l,'club','coda').contract,null);
});
test('league access requires the XP milestone; level costs/caps are real and immutable',()=>{
 const l=new League(store());assert.throws(()=>l.begin('duel-forest','coda'));
 const {cost,cards}=partOffer(l.state,'coda',0,1);l.transaction(s=>{s.xp=400;s.cards.coda=cards;});assert(l.state.opened.includes('forest'));
 l.upgrade('coda');assert.equal(l.level('coda'),2);assert.equal(l.state.credits,600-cost);assert.equal(l.state.cards.coda,0);assert.throws(()=>l.upgrade('coda'));
 const v=VEHICLES[0],original=JSON.stringify(v),n5=upgradedVehicle(v,5,2);assert.equal(n5.economyLevel,2);assert.equal(n5.speed,v.speed);assert(n5.handling.engineForce>v.handling.engineForce);assert.equal(JSON.stringify(v),original);
 assert.equal(l.begin('duel-forest','coda').level,2);
});
test('duplicates beyond all remaining parts redirect within band; all-max reserve never becomes CR',()=>{
 const l=new League(store());l.transaction(s=>{s.cards.borough=500;const a=[];l.addCards(s,'borough',3,a);assert.equal(a[0].id,'coda');for(const {id} of VEHICLES)s.cards[id]=100000;l.addCards(s,'borough',4,a);assert.equal(a[1].reserve,'series');});assert.equal(l.state.reserve.series,4);assert.equal(l.state.credits,600);
});
test('v1 active tournament preserves old prizes and source snapshot through migration',()=>{
 const st=store(),old=new Legacy(st);old.begin('club-open','coda');const original=st.getItem('prl.league.v1');const l=new League(st);assert(l.state.run.legacyRules);
 finish(l,l.begin('club-open','coda'));finish(l,l.begin('club-open','coda'));
 for(let i=0;i<3;i++)finish(l,l.begin('club-open','coda'),4);
 assert.equal(l.state.credits,990);assert.equal(l.state.run,null);assert.equal(st.getItem('prl.league.v1'),original);assert.equal(new League(st).state.credits,990);
});
test('stale tab cannot overwrite newer rewards; corrupt snapshot remains intact',()=>{
 const st=store(),a=new League(st),b=new League(st);quick(a);assert.throws(()=>quick(b),/otra pestaña/);assert.equal(new League(st).state.credits,740);
 st.setItem(LEAGUE_KEY,'{broken');const broken=new League(st);quick(broken);assert.equal(st.getItem(LEAGUE_KEY),'{broken');assert.equal(broken.saved,false);
});
test('storage failure remains playable and receipt reports same wallet as state',()=>{
 const l=new League({getItem(){return null;},setItem(){throw Error('full');}});const r=quick(l);assert.equal(l.saved,false);assert.equal(r.balanceAfter,l.state.credits);assert.equal(r.credits,140);
});
test('UI keeps five destinations with direct league access, closing controls and gross/net before charging',()=>{
 const league=new League(store()),args={league,options:{vehicleId:'coda'},tracks:playgroundTracks(),ready:true,step:'circuit'};
 const html=renderLeague(args),navigation=html.match(/<nav class="journey-navigation"[\s\S]*?<\/nav>/)?.[0];
 assert.deepEqual([...navigation.matchAll(/<span>([^<]+)<\/span>/g)].map(m=>m[1]),['Perfil','Libre','Carrera','Garaje','Tienda']);
 assert.equal((navigation.match(/data-journey-nav=/g)||[]).length,5);
 for(const name of ['Duelos · Ligas IA','Copas · Suma puntos','Torneos · Clasificatorias y final','Cronos · Retos de tiempo','Perfil'])assert(html.includes(name));
 assert(html.includes('Créditos, cartas, licencias y mejoras pertenecen a las carreras IA.'));
 assert(!html.includes('club-navigation league-nav'));
 const detail=renderLeague({...args,selection:'duel-club'});assert(detail.includes('Cerrar competición'));assert(detail.includes('100 CR'));assert(detail.includes('200 CR'));assert.equal(league.state.credits,600);
});
test('garage explains stock-car fairness and IA profile export scope',()=>{
 const league=new League(store()),args={league,options:{vehicleId:'coda'},tracks:playgroundTracks(),ready:true,step:'circuit'};
 const garage=renderLeague({...args,page:'collection'});
 assert(garage.includes('Badlands R prestado de serie. Las mejoras no cambian el contrarreloj.'));
 assert.match(garage,/data-journey-nav="garage"[^>]*aria-current="page"/);
 const profile=renderLeague({...args,page:'profile'});
 assert(profile.includes('Exportar progreso de ligas IA'));assert(!profile.includes('Exportar progreso local'));
});
test('late leagues have an explicit free recovery path within five last-place finishes',()=>{
 const l=new League(store());l.transaction(s=>{s.opened=LEAGUES.map(l=>l.id);s.credits=0;});
 let bonuses=0;
 for(let i=0;i<5;i++)bonuses+=finish(l,l.begin('quick','coda',{trackId:'world-sahara',mode:'race',count:4,laps:1}),4).bonusCR;
 assert.equal(l.state.credits-bonuses,4500);
});
test('upgrade changes real race handling and record signatures, including starter engine force',async()=>{
 const {RaceSession}=await import('../src/race.js'),{Circuit}=await import('../src/circuit.js'),{TRACKS}=await import('../src/config.js'),{resultContext}=await import('../src/results.js');
 const v=VEHICLES[0],circuit=new Circuit(TRACKS[0]),factory=upgradedVehicle(v,1),level2=upgradedVehicle(v,5,2);
 const r=new RaceSession(circuit,level2,{count:2,laps:1,vehiclePool:[level2]});assert.equal(r.rivals.length,1);for(const car of r.racers)assert.equal(car.drive.vehicle.economyLevel,2);
 const settings={track:TRACKS[0],surface:'track',weather:'clear',pace:'normal',mode:'race',raceRules:{count:2,laps:1,interaction:'ghost'}};
 assert.notEqual(resultContext({...settings,vehicle:factory},circuit).key,resultContext({...settings,vehicle:level2},circuit).key);
});
test('free recovery remains available during a paid event without losing or repaying entry',()=>{
 const l=new League(store());l.transaction(s=>{s.xp=100;});finish(l,l.begin('club-open','coda'));finish(l,l.begin('club-open','coda'));l.begin('club-open','coda');const wallet=l.state.credits;quick(l);assert.equal(l.state.run.eventId,'club-open');assert.equal(l.state.credits,wallet+140);l.begin('club-open','coda');assert.equal(l.state.credits,wallet+140);
});
test('a timed lap can be interrupted, finished or retried without replacing a paid tournament',()=>{
 const db=store(),l=new League(db);
 l.transaction(s=>{s.xp=100;});
 for(let i=0;i<3;i++)finish(l,l.begin('club-open','coda'));
 const saved=structuredClone(l.state.run),wallet=l.state.credits;
 assert.equal(saved.entryPaid,300);
 assert.equal(saved.stage,1);
 const abandoned=l.begin('crono-oasis','coda');
 assert.equal(abandoned.debit,0);
 const resumed=new League(db);
 assert.deepEqual(resumed.state.run,saved);
 assert.equal(resumed.state.credits,wallet);
 assert.equal(finish(resumed,abandoned),null);
 const clock=resumed.begin('roadster','velo');
 assert.equal(clock.qualifying,false);
 assert.equal(clock.entryPaid,0);
 const reward=finish(resumed,clock);
 assert.equal(reward.medal,3);
 assert.equal(reward.credits,500);
 assert.equal(finish(resumed,clock),null);
 assert.deepEqual(resumed.state.run,saved);
 assert.equal(resumed.begin('club-open','coda').debit,0);
 assert.equal(resumed.state.credits,wallet+500);
});
test('abandoning a standalone time trial does not register a competition or lock a car',()=>{
 const db=store(),l=new League(db);
 l.begin('suzuka-record','coda');
 assert.equal(l.state.run,null);
 const reloaded=new League(db);
 assert.equal(reloaded.state.run,null);
 assert.equal(reloaded.begin('duel-club','coda').debit,100);
});
test('retirement is scoped to the exact saved entry and cannot clear a different attempt',()=>{
 const l=new League(store());
 l.begin('duel-club','coda');
 const revision=l.state.revision;
 assert.throws(()=>l.retire('club',revision),/cambiado/);
 const practice=l.begin('crono-oasis','coda');
 assert.throws(()=>l.retire('duel-club',revision),/cambiado/);
 assert.equal(l.state.run.eventId,'duel-club');
 l.retire('duel-club',l.state.revision);
 assert.equal(l.state.run,null);
 assert.equal(l.state.credits,500);
 assert.equal(l.state.pending.id,practice.id);
 assert.ok(finish(l,practice));
});
test('free cup completion XP is awarded once per cup, with full CR, cards and position XP on repeats',()=>{
 const db=store(),l=new League(db);
 const sheet=league=>renderLeague({league,page:'events',selection:'club'});
 assert.match(sheet(l),/\+100 XP/);
 const first=cup(l,'club','coda',4);
 assert.equal(first.xp,140);assert.equal(l.state.xp,220);
 const again=new League(db);
 assert.doesNotMatch(sheet(again),/\+100 XP/);
 const second=cup(again,'club','coda',4);
 assert.equal(second.xp,40);assert.equal(again.state.xp,340);
 assert.equal(first.credits,second.credits);
 assert.equal(again.state.validFinishes,6);
 assert.ok(second.cards.some(c=>c.count===2));
 assert.equal(cup(again,'club','coda',1).xp,60);
 assert.equal(licenseTier(again.state),1);
});
test('competition lists present a single category for each event, with finals priced before qualification',()=>{
 const league=new League(store());
 assert.match(renderLeague({league,selection:'club-open'}),/Aficionado 2 · 100 XP/);
 league.transaction(s=>{s.xp=100;});
 const events=renderLeague({league,page:'events'}),timed=renderLeague({league,page:'chrono'});
 for(const e of EVENTS.filter(e=>e.kind!=='duel')){
  const key='data-league-event="'+e.id+'"';
  assert.equal(events.includes(key),e.kind!=='challenge',e.id);
  assert.equal(timed.includes(key),e.kind==='challenge',e.id);
 }
 assert.match(events,/2 cortes · Final 300 CR/);
 assert.match(events,/data-section-back/);
 assert.match(renderLeague({league,selection:'club-open'}),/Clasificar gratis/);
 assert.equal(league.state.credits,600);
});
test('car decision offers the next attainable action without granting resources',()=>{
 const league=new League(store()),args={league,options:{vehicleId:'coda'},tracks:playgroundTracks(),ready:true,step:'circuit',selection:'car:borough'};
 league.transaction(s=>{s.cards.borough=1;});
 const before=JSON.stringify(league.state),missing=renderLeague(args);
 assert(missing.includes('239 cartas pendientes'));assert(missing.includes('Consigue cartas en sobres'));assert(!missing.includes('data-economy-unlock='));assert.equal(JSON.stringify(league.state),before);
 fundDeck(league);const ready=renderLeague(args);assert(ready.includes('Adquirir · 240 cartas + 6000 CR'));assert(ready.includes('data-economy-unlock="borough"'));
 league.unlock('borough');league.transaction(s=>{s.cards.borough=partOffer(s,'borough',0,1).cards;s.credits=0;});const poor=renderLeague(args);assert(poor.includes('Faltan'));assert(poor.includes('Carrera gratis · ganar CR'));assert(!poor.includes('data-economy-upgrade='));
});

test('economy levels preserve original top speed for every car and league cap',()=>{
 for(const v of VEHICLES)for(let level=1;level<=5;level++)for(let cap=1;cap<=5;cap++)assert.equal(upgradedVehicle(v,level,cap).speed,v.speed);
});
