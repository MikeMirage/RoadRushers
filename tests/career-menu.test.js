import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {VEHICLES} from '../src/game-catalog.js';
import {garageClasses,garageClass} from '../src/garage-order.js';
import {showroomMake} from '../src/showroom-marques.js';
import {playgroundTracks} from '../src/playground.js';
import {playerCourses} from '../src/course-roster.js';
import {practiceCars,practiceMakes,practiceMenu,practiceTrial,selectPractice,renderPractice} from '../src/free-practice.js';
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
test('Libre lists every body once in its garage category and under the marque on its showroom wall',()=>{
  const menu=practiceMenu('fairwind','brasil-lama'),league=new League(null);
  const ids=[],before=structuredClone(league.state);
  for(const category of garageClasses){
    for(const make of practiceMakes(category)){
      assert.ok(selectPractice(menu,'category'));
      assert.ok(selectPractice(menu,'make',category));
      assert.ok(selectPractice(menu,'car',make.name));
      const html=renderPractice(league,menu,true);assets(html);
      for(const car of practiceCars(category,make.name)){
        ids.push(car.id);
        assert.equal(garageClass(car),category);
        assert.equal(showroomMake(car.model),make);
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
  selectPractice(menu,'category');selectPractice(menu,'make','Sports');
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
  const l=new League(null),a=l.begin('club','coda');
  l.settle(a.id,{complete:true,position:1,lapTimes:[44],racers:[{id:'p',isPlayer:true,finishTime:44},...[1,2,3].map(i=>({id:'r'+i,finishTime:44+i}))]});
  recordFinish(l.state,l.today());
  const before=structuredClone(l.state),html=renderDriverHome(l,{});
  assert.match(html,/Ver etapa/);
  assert.match(html,/Manga 2\/3/);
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
  assert.match(home,/raptor-0-meta\.webp/);
  assert.match(home,/poster-brand/);
  for(const id of ['brasil-lama','brasil-quedas','world-sahara']){
    const html=renderPractice(league,practiceMenu('fairwind',id),true);
    assets(html);
    assert.ok(html.includes('courses/'+id+'.webp'));
    assert.match(html,/s15-0-meta\.webp/);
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
