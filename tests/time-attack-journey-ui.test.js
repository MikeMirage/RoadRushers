import test from 'node:test';
import assert from 'node:assert/strict';
import {League} from '../src/league.js';
import {renderLeague} from '../src/league-ui.js';
import {renderDriverHome} from '../src/driver-home.js';
import {paddock} from '../src/paddock-ui.js';
import {playerCourses} from '../src/course-roster.js';

test('profile has one route to license, marks link to cups alone and no combined tab',()=>{
 const league=new League(null);
 const profile=renderLeague({league,page:'profile'});
 assert.equal(profile.match(/data-league-page="license"/g)?.length,1);
 const records=renderLeague({league,page:'rankings',rankingMetric:'cups'});
 assert.match(records,/data-league-page="cups"/);
 assert.doesNotMatch(records,/data-league-page="events"/);
 const cups=renderLeague({league,page:'cups'});
 assert.match(cups,/data-league-page="cups" aria-current="page"/);
 assert.doesNotMatch(cups,/data-league-event="club-open"/);
});
test('recorded grid scores survive upgrades and old records show no invented rating',()=>{
 const league=new League(null),tracks=playerCourses();
 const a=league.begin('crono-oasis','coda');
 league.settle(a.id,{complete:true,lapTimes:[29.5]});
 const render=()=>renderLeague({league,tracks,page:'rankings',rankingMetric:'times'});
 league.state.levels.coda=5;
 assert.match(render(),/29.500 s[\s\S]*Badlands R · C 256/);
 delete Object.values(league.state.recordDetails)[0].score;
 const before=JSON.stringify(league.state);
 assert.match(render(),/29.500 s/);
 assert.doesNotMatch(render(),/Badlands R · (N|C)/);
 assert.equal(JSON.stringify(league.state),before);
});
test('pass is free by default, paid side is visibly unavailable',()=>{
 const league=new League(null);
 assert.match(renderDriverHome(league,{}),/Ver pase/);
 assert.doesNotMatch(renderDriverHome(league,{}),/>Turbo</);
 assert.match(paddock(league,'pass'),/Turbo Pass[\s\S]*Próximamente/);
});
