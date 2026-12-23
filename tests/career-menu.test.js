import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {VEHICLES} from '../src/game-catalog.js';
import {garageClasses,garageClass} from '../src/garage-order.js';
import {showroomMake} from '../src/showroom-marques.js';
import {playgroundTracks} from '../src/playground.js';
import {playerCourses} from '../src/course-roster.js';
import {PracticeTimes,practiceCars,practiceMenu,practiceTrial,selectPractice,renderPractice} from '../src/free-practice.js';
import {League} from '../src/league.js';
import {renderJourneyNavigation} from '../src/time-attack-journey-ui.js';
import {renderDriverHome} from '../src/driver-home.js';
import {renderLeague} from '../src/league-ui.js';
import {paddock} from '../src/paddock-ui.js';
import {recordFinish,collect} from '../src/season.js';

function assets(html){
  for(const [,path] of html.matchAll(/src="(\/assets\/prl\/[^"]+)"/g)){
    assert.ok(existsSync(new URL('../public'+path,import.meta.url)),path);
  }
}
test('Perfil and Libre get their own slots. Nested race and season pages keep Carrera selected',()=>{
  for(const view of ['career','home','daily','pass','modes','tracks','leagues','profile','free','garage','store']){
    const nav=renderJourneyNavigation({active:view});
    assert.deepEqual([...nav.matchAll(/data-journey-nav="([^"]+)"/g)].map(m=>m[1]),['profile','free','career','garage','store']);
    const dest=['profile','free','garage','store'].includes(view)?view:'career';
    assert.match(nav,new RegExp('data-journey-nav="'+dest+'" aria-current="page"'));
    assert.equal(nav.match(/aria-current/g).length,1);
  }
  const league=new League(null);
  for(const page of ['profile','rankings']){
    const html=renderLeague({league,page});
    assert.match(html,/data-journey-nav="profile" aria-current="page"/);
    assert.match(html,/data-league-page="rankings"/);
  }
  const cups=renderLeague({league,page:'cups'}),tournaments=renderLeague({league,page:'tournaments'});
  assert.match(cups,/data-league-event="club"/);
  assert.doesNotMatch(cups,/data-league-event="club-open"/);
  assert.match(tournaments,/data-league-event="club-open"/);
  assert.doesNotMatch(tournaments,/data-league-event="club"/);
});
test('Libre lists every body once in its garage category without a separate marque screen',()=>{
  const menu=practiceMenu('fairwind','brasil-lama'),league=new League(null);
  const ids=[],before=structuredClone(league.state);
  for(const category of garageClasses){
    {
      assert.ok(selectPractice(menu,'category'));
      assert.ok(selectPractice(menu,'car',category));
      assert.equal(menu.step,'car');
      const html=renderPractice(league,menu,true);assets(html);
      for(const car of practiceCars(category)){
        ids.push(car.id);
        assert.equal(garageClass(car),category);
        assert.ok(html.includes(showroomMake(car.model).name));
        selectPractice(menu,'category');selectPractice(menu,'car',category);
        assert.ok(html.includes('data-value="'+car.id+'"'));
        assert.ok(selectPractice(menu,'vehicle',car.id));
        const trial=practiceTrial(menu,'chase-high');
        assert.equal(trial.freePractice,true);
        assert.equal(trial.settings.mode,'practice');
        assert.equal(trial.settings.vehicle.id,car.id);
        assert.equal(trial.settings.track.id,'brasil-lama');
      }
    }
  }
  assert.deepEqual(ids.sort(),VEHICLES.map(v=>v.id).sort());
  assert.deepEqual(league.state,before);
});
test('Libre can train with a loaner on the complete grid without broadening the rally calendar',()=>{
  const league=new League(null),menu=practiceMenu('spyder','world-sahara');
  assert.equal(league.owns('spyder'),false);
  const courses=playerCourses().map(t=>t.id);
  const ids=[];
  for(const place of menu.places){
    assert.ok(selectPractice(menu,'location'));
    assert.ok(selectPractice(menu,'track',place.name));
    assets(renderPractice(league,menu,true));
    for(const t of place.tracks){
      ids.push(t.id);
      assert.ok(selectPractice(menu,'circuit',t.id));
      const trial=practiceTrial(menu,'chase-high');
      assert.equal(trial.settings.vehicle.id,'spyder');
      assert.equal(trial.settings.track.id,t.id);
      assets(renderPractice(league,menu,true));
    }
  }
  assert.deepEqual(ids.sort(),playgroundTracks().map(t=>t.id).sort());
  assert.ok(ids.includes('gp-monza-compact-v1')&&!courses.includes('gp-monza-compact-v1'));
  assert.deepEqual(playerCourses().map(t=>t.id),courses);
  assert.ok(!league.owns('spyder'));
});
test('Back and cancel keep confirmed choices, invalid combinations cannot silently replace them',()=>{
  const menu=practiceMenu('fairwind','world-sahara');
  selectPractice(menu,'category');selectPractice(menu,'car','Sports');
  assert.equal(selectPractice(menu,'car','made-up'),false);
  assert.equal(selectPractice(menu,'vehicle','spyder'),false);
  selectPractice(menu,'back');assert.equal(menu.step,'category');
  selectPractice(menu,'cancel');assert.equal(menu.step,'ready');
  selectPractice(menu,'location');selectPractice(menu,'track','Brasil');
  assert.equal(selectPractice(menu,'circuit','world-norway'),false);
  selectPractice(menu,'back');assert.equal(menu.step,'location');
  selectPractice(menu,'back');assert.equal(menu.step,'ready');
  assert.equal(menu.trackId,'world-sahara');assert.equal(menu.vehicleId,'fairwind');
  assert.equal(practiceTrial({...menu,trackId:'unknown'}),null);
  assert.equal(practiceTrial({...menu,vehicleId:'unknown'}),null);
});
test('Carrera shows real invitations, current stage and unclaimed pass rewards without advancing them',()=>{
  // Keep the 1/2 finish milestones tied to the legacy calendar. Claims
  // require a writable profile, including when the UI is tested in memory.
  const db=new Map();
  const l=new League({getItem:key=>db.get(key)??null,setItem:(key,v)=>db.set(key,v)},{today:()=>2801});
  const a=l.begin('club','coda');
  l.settle(a.id,{complete:true,position:1,lapTimes:[44],racers:[{id:'p',isPlayer:true,finishTime:44},...[1,2,3].map(i=>({id:'r'+i,finishTime:44+i}))]});
  recordFinish(l.state,l.today());
  const before=structuredClone(l.state),html=renderDriverHome(l,{});
  assert.match(html,/Ver etapa/);
  assert.match(html,/aria-label="Manga 2 de 3"/);
  assert.match(html,/data-journey-nav="daily"/);
  assert.match(html,/data-journey-nav="pass"[^]*Recoger · 2/);
  assert.ok(html.indexOf('career-season')<html.indexOf('career-bonus'));
  assets(html);assets(paddock(l,'pass'));assets(paddock(l,'daily'));
  assert.deepEqual(l.state,before);
  collect(l,0,l.state.season.id);collect(l,1,l.state.season.id);
  const after=renderDriverHome(l,{});
  assert.ok(after.indexOf('career-season')>after.indexOf('career-bonus'));
});

test('Copa and jungle posters retain live labels and the PRL signature',()=>{
  const league=new League(null);
  league.state.run={eventId:'club',stage:1,vehicleId:'coda'};
  const home=renderDriverHome(league,{completedCount:1});
  assert.match(home,/courses\/sweden-mill.webp/);
  assert.match(home,/poster-specs/);
  assert.match(home,/poster-route/);
  assert.match(home,/raptor\/ataque-hd\.webp/);
  assert.match(home,/crests\/cup-club\.webp/);
  assert.equal(home.match(/data-round-track=/g).length,3);
  assert.doesNotMatch(home,/pilot-modes|>Modos|En curso|>Manga |club\/copa.webp/);
  assert.match(home,/poster-brand/);
  for(const id of ['brasil-lama','brasil-quedas','world-sahara']){
    const html=renderPractice(league,practiceMenu('fairwind',id),true);
    assets(html);
    assert.ok(html.includes('courses/'+id+'.webp'));
    assert.match(html,/s15-0\.webp/);
    assert.doesNotMatch(html,/club\/(libre|copa)\.webp/);
    assert.match(html,/poster-brand/);
    assert.match(html,/data-practice="start"/);
  }
});

test('Libre keeps its mode name on GP circuits and shows the selected route and conditions',()=>{
  const league=new League(null);
  for(const [id,info] of [['brasil-lama','Barro'],['brasil-quedas','Lluvia'],['world-grandprix','Asfalto'],['fuji-train','Noche'],['world-sahara','Arena']]){
    const html=renderPractice(league,practiceMenu('fairwind',id),true);
    assert.match(html,/aria-label="PRL".*Carrera Libre/);
    assert.match(html,/poster-route.*polyline/);
    assert.ok(html.includes('<dd>'+info+'</dd>'));
    assert.equal((html.match(/<dt>/g)||[]).length,4);
  }
});

test('Libre retains the PB score and most recent lap of each other car across sessions',()=>{
  const entries=new Map(),storage={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)};
  const times=new PracticeTimes(storage);
  const run=id=>practiceTrial(practiceMenu(id,'brasil-lama'),'chase-high');
  const first=run('spyder'),track=first.settings.track;
  times.finish(first,41.23);
  times.finish({...first,practiceScore:100},44);
  times.finish(run('p1'),46);
  times.finish(run('fairwind'),47);
  times.finish(run('p1'),49);
  times.finish(run('coda'),45);
  const loaded=new PracticeTimes(storage);
  assert.deepEqual(loaded.board(track).best,{id:'spyder',time:41.23,score:first.practiceScore});
  assert.deepEqual(loaded.board(track).others.map(e=>e.time),[45,49,47]);
  loaded.finish(run('fairwind'),39);
  assert.deepEqual(times.board(track).others.map(e=>e.time),[45,49,44]);
  assert.equal(times.board({id:'brasil-quedas'}).best,null);
  const html=renderPractice(new League(null),practiceMenu('coda','brasil-lama'),true,times);
  assert.match(html,/Tu récord/);
  assert.match(html,/0:39.00/);
  assert.match(html,/Últimos tiempos/);
});
test('Libre ignores invalid laps and developer runs, and works without storage on point-to-point tracks',()=>{
  const trial=practiceTrial(practiceMenu('coda','mallorca-formentor'),'chase-high');
  const history=new PracticeTimes({getItem:()=>'{',setItem(){throw Error('quota')}});
  const track=trial.settings.track;
  history.finish({...trial,freePractice:false},20);
  for(const time of [0,null,NaN,-1,Infinity])history.finish(trial,time);
  assert.equal(history.board(track).best,null);
  history.finish(trial,150);
  assert.equal(history.board(track).best.time,150);
  assert.deepEqual(history.board(track).others,[]);
});

import {FreeStage} from '../src/free-practice.js';
import {LapTracker} from '../src/rally-drive.js';
import {Circuit} from '../src/circuit.js';

test('Libre open routes space four splits and finish at the nose between simulation ticks',()=>{
  const tracks=practiceMenu('spyder','brasil-lama').tracks.filter(t=>t.pointToPoint);
  assert.ok(tracks.length>=12);
  for(const track of tracks){
    const c=new Circuit(track),stage=new FreeStage(c),timer=new LapTracker(0,true);
    assert.equal(stage.gates.length,4);
    let from=0;
    for(const to of [...stage.gates,c.length]){
      assert.ok(to-from>=499,track.id);
      from=to;
    }
    const car={vehicle:{bodyLength:4},road:{edgeDistance:-1}};
    const step=(p,dt)=>stage.step(timer,dt,p,Object.assign(car,c.at(p)));
    for(let i=1;i<=99;i++)assert.equal(step(i/100,2),null);
    assert.equal(Object.keys(stage.splits).length,4);
    assert.equal(step(1-2.1/c.length,.1),null);
    const time=step(1-1.9/c.length,.01);
    assert.ok(Math.abs(time-198.105)<.001,track.id+' '+time);
  }
});
test('Libre compares the same checkpoint to the stored PB and suppresses rapid notices',()=>{
  const trial=practiceTrial(practiceMenu('coda','mallorca-formentor'),'chase-high');
  const c=new Circuit(trial.settings.track),history=new PracticeTimes(null);
  const [a,b]=new FreeStage(c).gates;
  history.finish(trial,150,{[a]:22,[b]:38});
  const stage=new FreeStage(c,history.board(c.config).best);
  const timer=new LapTracker((a-1)/c.length,true);
  timer.elapsed=20;
  stage.step(timer,1,(a+1)/c.length,{});
  assert.match(stage.notice(21),/P1 · 0:20.50 · −1.50 s/);
  timer.previous=(b-1)/c.length;
  timer.elapsed=30;
  stage.step(timer,1,(b+1)/c.length,{});
  assert.equal(stage.notice(31),null);
  assert.ok(stage.splits[b]>30);
});

test('Libre shows the selected scenery across both the cover and track ribbon',()=>{
  const views=new Set();
  for(const id of ['world-sahara','sahara-palmeral','sahara-macizo','sahara-cumbre','brasil-lama','mallorca-palma']){
    const html=renderPractice(new League(null),practiceMenu('spyder',id),true);
    const images=html.match(/<img class="free-scene"[^>]+>/g);
    assert.equal(images.length,2);
    assert.equal(images[0],images[1]);
    assert.ok(html.includes('data-practice="location">'+images[1]));
    views.add(images[0]);
    assets(html);
  }
  assert.equal(views.size,6);
});

test('Career advances dots and track together from the first to the final round',()=>{
  const l=new League(null);
  for(const [stage,id] of l.event('club').tracks.entries()){
    l.state.run={eventId:'club',stage,vehicleId:'coda'};
    const html=renderDriverHome(l,{completedCount:1});
    const banner=html.split('class="round-cover">')[1].split('class="pilot-brief"')[0];
    assert.ok(banner.includes('courses/'+id+'.'));
    assert.equal(banner.match(/class="done" data-round-track/g)?.length??0,stage);
    assert.equal(banner.match(/class="current" data-round-track/g)?.length,1);
    assert.equal(banner.match(/class="pending" data-round-track/g)?.length??0,2-stage);
    assert.doesNotMatch(html.replace(/<[^>]+>/g,''),/Modos|En curso|Manga \d/);
    assert.match(html,/data-league-page="cups"/);
  }
});
