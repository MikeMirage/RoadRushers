import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {renderLeague} from '../src/league-ui.js';
import {VEHICLES} from '../src/game-catalog.js';
import {garageSections,garageClasses,garageFavorites,garageFolds} from '../src/garage-order.js';
import {developerCourses,developerMenu,developerPractice} from '../src/developer.js';
import {testStorage} from '../src/test-profile.js';
import {atlasSections,atlasPracticeSection} from '../src/sahara-stages.js';
import {Circuit} from '../src/circuit.js';
import {stageType} from '../src/rally-stage.js';

function memory(){
  const entries=new Map();
  return {getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value)};
}
test('the four shelves contain all models once, favorites float to their own shelf',()=>{
  const db=memory(),league=new League(db),favorites=garageFavorites(db);
  const groups=()=>garageSections(VEHICLES,league,favorites.saved);
  assert.deepEqual(groups().map(g=>g.name),['Standard','Sports','Offroad','Supersports']);
  assert.deepEqual(groups().map(g=>g.cars.length),[14,41,17,28]);
  assert.ok(groups()[2].cars.some(v=>v.id==='coda'));
  assert.ok(groups()[1].cars.some(v=>v.model==='julia'));
  favorites.toggle('coda');favorites.toggle('apex');favorites.toggle('missing');
  assert.deepEqual([...garageFavorites(db).saved],['coda','apex']);
  assert.deepEqual(groups().map(g=>g.name),['Favoritos',...garageClasses]);
  const list=groups().flatMap(g=>g.cars.map(v=>v.model));
  assert.equal(list.length,VEHICLES.length);
  assert.equal(new Set(list).size,list.length);
  const owned=garageSections(VEHICLES.filter(v=>league.owns(v.id)),league,favorites.saved);
  assert.deepEqual(owned[0].cars.map(v=>v.id),['coda']);
  favorites.toggle('coda');favorites.toggle('apex');
  assert.equal(groups()[0].name,'Standard');
});

test('favorite shortcuts preserve the original collection, ownership and section totals',()=>{
  const db=memory(),league=new League(db),favorites=garageFavorites(db);
  const view=()=>renderLeague({league,page:'collection',favorites:favorites.saved});
  league.transaction(s=>{s.cards.borough=1;});
  const original=view();
  favorites.toggle('coda');favorites.toggle('borough');
  const html=view(),shelf=html.split('id="garage-Favoritos"')[1].split('</section>')[0];
  assert.match(shelf,/data-league-car="coda"[^>]*data-owned/);
  assert.match(shelf,/data-league-car="borough"[^>]*>[\s\S]*?pit-car-art" data-locked/);
  for(const id of ['coda','borough']){
    assert.equal(html.split(`aria-pressed="true" data-pit-favorite="${id}"`).length-1,2);
  }
  const regular=markup=>markup.slice(markup.indexOf('data-pit-group="En descubrimiento"'));
  assert.equal(regular(html).replaceAll('aria-pressed="true"','aria-pressed="false"'),regular(original));
  favorites.toggle('coda');favorites.toggle('borough');
  assert.equal(view(),original);
});

test('folding is independent of garage ownership and the temporary test profile',()=>{
  const db=memory(),league=new League(db);
  league.transaction(s=>{s.owned.push('borough','fairwind');});
  const before=JSON.stringify(league.state);
  garageFolds(db).set('Mis coches',true);
  const temp=testStorage(db,memory());
  garageFavorites(temp).toggle('coda');
  garageFolds(temp).set('Mis coches',false);
  assert.deepEqual([...garageFolds(db).closed],['Mis coches']);
  assert.equal(garageFavorites(db).saved.size,0);
  const html=renderLeague({league,page:'collection',folds:garageFolds(db).closed});
  assert.match(html,/data-pit-fold="Mis coches" aria-expanded="false"/);
  assert.match(html,/id="garage-Mis-coches" hidden/);
  assert.match(html,/data-pit-type="Standard" aria-pressed="false"/);
  assert.match(html,/data-pit-type="Sports" aria-pressed="false"/);
  assert.equal((html.match(/data-pit-favorite=/g)||[]).length,league.state.owned.length);
  assert.equal(JSON.stringify(league.state),before);
});

test('Developer includes three Mallorcan, four Icelandic, four Norwegian, four desert, two Swedish, three Brazilian and three Japanese courses plus three forest studies with separate sector starts without an entry fee',()=>{
  const league=new League(memory()),before=JSON.stringify(league.state);
  const view=developerMenu(league,new Set(),'coda',true,'home');
  assert.equal((view.match(/data-dev-track=/g)||[]).length,113);
  assert.match(view,/data-dev-track="mallorca-palma" data-sector="seu"/);
  assert.match(view,/data-dev-track="mallorca-tramuntana" data-sector="soller"/);
  assert.match(view,/data-dev-track="mallorca-formentor" data-sector="far"/);
  assert.match(view,/data-dev-track="mallorca-formentor" data-sector="meta"/);
  assert.equal((view.match(/data-dev-track="mallorca-[^"]+" data-sector=/g)||[]).length,24);
  assert.match(view,/data-dev-track="iceland-lava" data-sector="crater"/);
  assert.match(view,/data-dev-track="iceland-aurora" data-sector="glaciar"/);
  assert.match(view,/data-dev-track="norway-eight"/);
  const studies=view.match(/<section[^>]*data-dev-study[^>]*>[\s\S]*?<\/section>/g)??[];
  assert.equal(studies.length,3);
  for(const study of studies){
    assert.match(study,/data-study-width/);
    assert.doesNotMatch(study,/sweden-mill/);
  }
  assert.equal(developerPractice('norway-eight','cascada','coda'),null);
  assert.ok(developerPractice('norway-cascade','cascada','coda'));
  assert.equal(developerPractice('norway-cascade','barranco','coda'),null);
  assert.equal(developerPractice('sahara-cumbre','pueblo','coda'),null);
  assert.match(view,/data-dev-track="world-norway"/);
  for(const {id} of developerCourses()){
    const {settings}=developerPractice(id,null,'coda');
    assert.equal(settings.mode,'practice');assert.equal(settings.track.id,id);
    const norway=id.includes('norway');
    assert.equal(settings.vehicle.id,'coda');assert.equal(stageType(settings.track),norway?'snow':/^(sweden|fuji|brasil|iceland|mallorca)-/.test(id)?'forest':'sand');
    if(norway)assert.equal(settings.weather,id==='norway-sunrise'?'clear':'snow');
    assert.equal(settings.raceRules.laps,1);
  }
  const c=new Circuit(developerPractice('sahara-cumbre','meta','coda').settings.track);
  for(const [key,sector] of Object.entries(atlasSections)){
    const point=atlasPracticeSection(c,key);
    assert.equal(point.label,sector.label);
    assert.ok(point.progress>0&&point.progress<1);
    assert.ok(view.includes('data-sector="'+key+'"'));
  }
  assert.equal(developerPractice('sahara-cumbre','unknown','coda'),null);
  assert.equal(developerPractice('world-sahara','cima','coda'),null);
  assert.equal(developerPractice('wrong',null,'coda'),null);
  assert.equal(JSON.stringify(league.state),before);
});
