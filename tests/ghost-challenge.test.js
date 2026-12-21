import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {GHOST_GRID_SECONDS,GHOST_LAPS,GhostChallenge,gridMotion,playbackTime,saveChallengeLap} from '../src/ghost-challenge.js';
import {GhostRecords,validGhost,sampleGhost} from '../src/ghost.js';
import {GhostView} from '../src/ghost-view.js';
import {developerPractice,developerRace} from '../src/developer.js';
import {buildVehicle} from '../src/vehicles.js';
import {formatTime} from '../src/physics.js';

const guide=JSON.parse(readFileSync(new URL('../studio/eventos/vuelta-oasis.json',import.meta.url)));
const {record:grid,flying}=guide;
const ctx={key:guide.key};
function memory(){
  const data=new Map();
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
}

test('VS Fantasma solo en circuitos cerrados completos y separado de práctica y carrera',()=>{
  const opt={ghostMode:true};
  assert.ok(developerPractice('world-sahara',null,'coda',opt).ghostMode);
  assert.ok(!developerPractice('world-sahara',null,'coda').ghostMode);
  assert.ok(!developerPractice('mallorca-formentor',null,'coda',opt).ghostMode);
  assert.ok(!developerPractice('sweden-skog',null,'coda',opt).ghostMode);
  assert.ok(!developerRace('world-sahara','coda',15,false,opt).ghostMode);
});

test('la guía enlaza en meta a velocidad de carrera y mantiene el fantasma en diez vueltas',()=>{
  assert.ok(validGhost(grid)&&validGhost(flying));
  assert.deepEqual(grid.frames.at(-1).slice(1),flying.frames[0].slice(1));
  assert.equal(sampleGhost(grid,0).speed,0);
  assert.ok(sampleGhost(flying,0).speed>28);
  const challenge=new GhostChallenge('Miquel',null,guide);
  const car=developerPractice('world-sahara',null,'coda').settings.vehicle;
  const view=new GhostView(new Scene(),buildVehicle(car));
  assert.equal(challenge.opening.pilot,'PRL');
  for(let n=1;n<=10;n++){
    const ref=challenge.reference;
    assert.equal(challenge.number,n);
    assert.ok(!challenge.done);
    assert.equal(ref,n===1?grid:flying);
    for(const t of [0,.93,5,ref.duration,ref.duration+6]){
      view.update(ref,playbackTime(ref,t),true);
      assert.ok(view.group.visible&&view.body.visible);
      if(t===0)assert.equal(view.trail.visible,false);
      if(t>ref.duration)assert.equal(view.group.position.x,ref.frames.at(-1)[1]);
    }
    const before=challenge.board(0,100,.95);
    if(n===10)assert.equal(before.title,'ÚLTIMA VUELTA');
    challenge.cross(ref.duration+.35,ref);
    assert.ok(Math.abs(challenge.delta-.35)<1e-6);
  }
  assert.ok(challenge.done);
  challenge.cross(1,grid);
  assert.equal(challenge.laps,GHOST_LAPS);
  assert.equal(challenge.best,flying.duration+.35);
  view.dispose();
});

test('al empezar sin marca se usa la vuelta 1 desde el primer cruce y se conserva la referencia lanzada',()=>{
  const c=new GhostChallenge('Miquel',null);
  assert.equal(c.reference,null);
  assert.equal(c.opening.time,'CREA TU MARCA');
  c.cross(grid.duration,grid);
  assert.equal(c.number,2);
  assert.equal(c.reference,grid);
  assert.equal(c.delta,null);
  c.cross(flying.duration,flying);
  assert.equal(c.delta,flying.duration-grid.duration);
  assert.equal(c.reference,flying);
  c.cross(flying.duration+1,structuredClone(flying));
  assert.equal(c.reference,flying);
  assert.equal(c.delta,1);
});

test('los dos tipos de salida sobreviven al reinicio y la guía jamás se guarda como récord',()=>{
  const store=memory(),records=new GhostRecords(store);
  const first=GhostChallenge.load('Miquel',records,ctx,guide);
  assert.equal(first.reference,grid);
  assert.equal(records.get(ctx),null);
  saveChallengeLap(records,ctx,grid);
  saveChallengeLap(records,ctx,flying);
  const reloaded=new GhostRecords(store);
  const c=GhostChallenge.load('Miquel',reloaded,ctx,guide);
  assert.equal(c.guide,false);
  assert.deepEqual(c.reference,grid);
  assert.deepEqual(reloaded.get(ctx),flying);
  assert.equal(c.opening.time,formatTime(flying.duration));
  assert.equal(c.opening.pilot,'Miquel');
  c.cross(grid.duration,grid);
  assert.equal(c.delta,0);
  assert.deepEqual(c.reference,flying);
  assert.equal(c.guide,false);
  assert.equal(reloaded.get({key:'otro-coche'}),null);
});

test('una salida lanzada lenta tampoco reemplaza un récord más rápido desde parado',()=>{
  const slow=structuredClone(flying);
  slow.duration=slow.frames.at(-1)[0]=grid.duration+1;
  const records=new GhostRecords(null);
  saveChallengeLap(records,ctx,grid);
  saveChallengeLap(records,ctx,slow);
  assert.equal(records.get(ctx),grid);
  const c=GhostChallenge.load('Miquel',records,ctx);
  c.cross(grid.duration,grid);
  assert.equal(c.reference,slow);
  assert.equal(c.personal,grid);
});

test('el LED da paso a la cuenta atrás con ambos coches montados y en posición',()=>{
  const c=new GhostChallenge('Miquel',grid,guide);
  assert.equal(c.board(GHOST_GRID_SECONDS,0,0),null);
  assert.equal(c.board(GHOST_GRID_SECONDS-1,0,0).pilot,'Miquel');
  assert.equal(c.board(3,0,0),null);
  assert.equal(c.board(0,.1,0),null);
  const early=gridMotion(GHOST_GRID_SECONDS-4);
  assert.ok(early.build>0&&early.build<1&&early.ghostZ<0);
  const late=gridMotion(3);
  assert.ok(late.build===1&&late.carZ===0&&late.ghostZ===0&&late.speed===0);
});
