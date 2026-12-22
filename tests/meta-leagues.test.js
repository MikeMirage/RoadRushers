import test from 'node:test';
import assert from 'node:assert/strict';
import {League,LEAGUES} from '../src/league.js';
import {renderLeague} from '../src/league-ui.js';
import {duelShot,leagueArt,leagueCrest,leagueLabel} from '../src/league-art.js';
import {renderDriverHome,driverHeader,clubPass} from '../src/driver-home.js';
import {trophyPrize} from '../src/club-calendar.js';
import {awardName} from '../src/driver-journey.js';

function fresh(){
  const store=new Map();
  return new League({getItem:key=>store.get(key)??null,setItem:(key,v)=>store.set(key,v)});
}

test('nine unique league illustrations and numbered badges have no asset or DOM id dependencies',()=>{
  for(const render of [leagueArt,leagueCrest,leagueLabel]){
    const designs=LEAGUES.map(l=>render(l));
    assert.equal(new Set(designs).size,9);
    for(const svg of designs)assert.doesNotMatch(svg,/undefined|NaN|\bid=|url\(|href=/);
  }
  for(const l of LEAGUES)assert.ok(leagueCrest(l,true).includes('>'+String(l.index+1).padStart(2,'0')+'<'));
});

test('browsing a closed league explains its actual prize without spending, unlocking or changing the active destination',()=>{
  const league=fresh(),before=JSON.stringify(league.state);
  for(const l of LEAGUES){
    const html=renderLeague({league,page:'profile',roadId:l.id});
    assert.ok(html.includes(leagueArt(l))&&html.includes(leagueLabel(l)));
    assert.ok(html.includes(awardName(trophyPrize(league.state,l))));
    assert.ok(html.includes('Premio a los '+l.masteryCap+' puntos'));
    assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
    if(l.index>0)assert.ok(!html.includes('data-league-launch="duel-'+l.id+'"'));
  }
  assert.equal(JSON.stringify(league.state),before);
  assert.ok(clubPass(league).includes(duelShot(LEAGUES[0])));
});

test('profile, balance and daily reward use one header and escaped driver name on each primary league page',()=>{
  const league=fresh();
  league.rename('A < B');
  const header=driverHeader(league);
  assert.match(header,/A &lt; B/);
  assert.ok(renderDriverHome(league,{}).includes(header));
  for(const page of ['home','events','rankings','profile','collection']){
    const html=renderLeague({page,league});
    assert.ok(html.includes(header),page);
    assert.equal((html.match(/data-open-driver/g)||[]).length,1);
  }
});

test('Carrera uses the selected livery and course while the garage keeps its studio view',()=>{
  const league=fresh();
  const home=renderDriverHome(league,{});
  const scene=home.split('class="pilot-scene">')[1].split('class="pilot-tag"')[0];
  assert.match(scene,/workshop-thumbs\/raptor-0-meta\.webp/);
  assert.match(scene,/courses\/world-sahara\.webp/);
  assert.doesNotMatch(scene,/league-art|paddock|backdrop|suzuka|placeholder_/);
  const duel=renderLeague({league,page:'home'}).split('class="pit-photo">')[1].split('<div>')[0];
  assert.ok(duel.includes(duelShot(LEAGUES[0])));
  assert.doesNotMatch(duel,/-meta\.webp|league-art|paddock|backdrop|suzuka/);
  const garage=renderLeague({league,page:'collection'});
  assert.match(garage,/julia-0-meta\.webp/);
  assert.doesNotMatch(garage,/placeholder_/);
});

test('duel shots cover the nine leagues and use local, allowlisted assets',async()=>{
  const {readFileSync}=await import('node:fs');
  const shots=new Set();
  for(const l of LEAGUES){
    const src=duelShot(l).match(/src="([^"]+)"/)[1];
    assert.equal(src,'/assets/prl/duels/'+l.id+'.webp');
    const bytes=readFileSync(new URL('../public'+src,import.meta.url));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    shots.add(bytes.toString('base64'));
  }
  assert.equal(shots.size,9);
  assert.equal(duelShot({id:'../foo'}),duelShot(LEAGUES[0]));
});

test('the Club invitation keeps rules folded and quotes the cost before vehicle selection',()=>{
  const league=fresh(), pass=clubPass(league);
  const compact=pass.replace(/<\/summary>[\s\S]*?<\/details>/,'');
  assert.match(compact,/Invitación · 1 carrera[\s\S]*Liga Club[\s\S]*Premio de liga[\s\S]*Käffa 63/);
  assert.match(compact,/data-club-setup>Ver inscripción · 100 CR[\s\S]*Entrenar gratis/);
  assert.doesNotMatch(compact,/Bosque|Empatas|Entrada por duelo|Dominio|20 puntos/);
  assert.match(pass,/<details class="club-rules">[\s\S]*<summary[\s\S]*40 puntos[\s\S]*200 CR/);
  league.transaction(s=>{s.credits=15;});
  const low=clubPass(league);
  assert.match(low,/Te faltan 85 CR[\s\S]*Correr gratis/);
  assert.doesNotMatch(low,/data-club-setup/);
});

test('car and event details share the driver strip with the main tabs',()=>{
  const league=fresh();
  for(const selection of ['car:coda','duel-club']){
    const html=renderLeague({league,selection});
    assert.ok(html.includes(driverHeader(league)));
    assert.equal((html.match(/data-economy-wallet/g)||[]).length,1);
    assert.equal((html.match(/data-journey-navigation/g)||[]).length,1);
  }
  assert.match(driverHeader(league,{wallet:0}),/data-prize-wallet>0 CR/);
});

test('entry-capable UI lists two independent enrolments without spending on render',()=>{
  const league=fresh();
  league.activeRuns=()=>[];
  league.enroll=()=>assert.fail('rendering must not spend');
  assert.match(clubPass(league),/data-league-enroll="duel-club"[\s\S]*Inscribirme · 100 CR/);
  league.activeRuns=()=>[{eventId:'club',stage:1,paid:true,vehicleId:'coda'},{eventId:'duel-club',stage:0,paid:true,vehicleId:null}];
  const html=renderLeague({league,page:'events'});
  assert.match(html,/En curso[\s\S]*Carreras completadas · 1\/3[\s\S]*Dominio · 0\/40/);
  for(const id of ['club','duel-club'])assert.equal(html.split('data-league-event="'+id+'"').length,2);
  assert.equal(league.state.credits,600);
});

test('each league and competition has a separate local enamel texture',async()=>{
  const {readFileSync}=await import('node:fs');
  const league=fresh(),tiles=renderLeague({league,page:'events'})+renderLeague({league,page:'chrono'})+LEAGUES.map(l=>leagueCrest(l)).join('');
  const keys=new Set([...tiles.matchAll(/data-design="([^"]+)" data-kind="([^"]+)"/g)].map(([,id,kind])=>kind+'-'+id));
  assert.equal(keys.size,17);
  for(const key of keys)assert.equal(readFileSync(new URL('../public/assets/prl/crests/'+key+'.webp',import.meta.url)).toString('ascii',8,12),'WEBP');
});

test('race preview shows the selected vehicle and seeded grid, practice has no fake opponents',async()=>{
  const {previewRacers}=await import('../src/race-setup-ui.js');
  const {playgroundTracks,DEFAULT_PLAYGROUND,resolvePlayground}=await import('../src/playground.js');
  const {RaceSession}=await import('../src/race.js');
  const tracks=playgroundTracks(undefined,{getItem:()=>null});
  const options={...DEFAULT_PLAYGROUND,trackId:'puerto',mode:'race',vehicleId:'bambino',count:2};
  const {circuit,settings}=resolvePlayground(options,tracks);
  const race=new RaceSession(circuit,settings.vehicle,{...settings.raceRules,seed:9});
  const player={id:'bambino',name:'Piloto',isPlayer:true};
  const identity=({id,name,isPlayer})=>({id,name,isPlayer});
  assert.deepEqual(previewRacers(options,tracks,9).map(identity),[player,...race.rivals.map(r=>({id:r.drive.vehicle.id,name:r.name,isPlayer:false}))]);
  assert.deepEqual(previewRacers({...options,mode:'practice'},tracks,9).map(identity),[player]);
});

test('pilot name is editable above the rank and team without opening reward settings',()=>{
  const league=fresh();
  league.rename('M < "R"');
  const html=renderLeague({page:'profile',league});
  assert.equal(html.match(/data-league-name/g)?.length,1);
  assert.match(html,/data-edit-driver aria-expanded="false" aria-controls="driver-name-form"/);
  assert.match(html,/name="driver" maxlength="20" value="M &lt; &quot;R&quot;"/);
  assert.ok(html.indexOf('data-league-name')<html.indexOf('prl-rank-card'));
  assert.ok(html.indexOf('data-league-name')<html.indexOf('<prl-teams'));
  assert.match(html,/data-cancel-driver/);
});
