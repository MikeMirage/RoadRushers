import {test} from 'node:test';
import assert from 'node:assert/strict';
import shop from '../07-Tienda/catalogo.json' with {type:'json'};
import './logica.js';
const p=globalThis.PRLPase,steps=shop.rewards;
function start(){return p.state({pass:[],cr:0,gems:0,owned:[],cardsByCar:{}},0)}
test('Simular Turbo muestra el incremento de hoy sin tocar la partida',()=>{
 const s=start(),prior=structuredClone(s);const q=p.pending(s,steps,2,true);
 assert.deepEqual([q.cr,q.gems,q.rows.length],[350,20,2]);assert.deepEqual(s,prior);assert.deepEqual(p.totals,{free:60,turbo:240});
});
test('Un premio futuro, premium inactivo o de otra temporada no se puede cobrar',()=>{
 const s=start();assert.equal(p.award(s,steps[1],1,'free',1,0),null);
 assert.equal(p.award(s,steps[0],0,'turbo',1,0),null);assert.equal(p.batch(s,steps,30,1),null);assert.equal(p.batch(s,steps,0,0),null);
});
test('Progreso gratuito hasta la meta, Turbo retroactivo y sin duplicados',()=>{
 const s=start();const first=p.batch(s,steps,30,0);assert.equal(first.cards,12);
 assert.deepEqual([s.cr,s.gems,s.owned.length],[1150,60,1]);assert.equal(p.batch(s,steps,30,0),null);
 s.turboPreview=true;const second=p.batch(s,steps,30,0);assert.equal(second.car,false);assert.equal(second.kit,true);
 assert.deepEqual([s.cr,s.gems,s.owned.length],[4700,240,1]);assert.deepEqual(s.cardsByCar,{});
 assert.equal(p.batch(s,steps,30,0),null);assert.equal(s.seasonKit.label,'Vektor Sprint');
});
for(const lane of ['free','turbo'])test('Recoger un hito final y después todo. Primero '+lane,()=>{
 const s=start();s.turboPreview=true;
 const only=p.award(s,steps[7],7,lane,30,0);assert.ok(only.car);
 const extra=p.batch(s,steps,30,0);assert.equal(extra.rows.length,15);assert.deepEqual(s.owned,['neun']);assert.deepEqual(s.cardsByCar,{});
 assert.equal(p.pending(s,steps,30).rows.length,0);assert.equal(s.cr,4700);assert.equal(s.gems,240);
});
test('Karrera previo. La compensación se obtiene una vez incluso en Turbo',()=>{
 const s=start();s.owned=['neun'];s.turboPreview=true;p.batch(s,steps,30,0);p.batch(s,steps,30,0);
 assert.deepEqual(s.cardsByCar,{neun:10});s.pass=[];p.state(s,1);
 assert.deepEqual(s.passPlus,[]);assert.equal(s.turboPreview,false);assert.equal(s.seasonKit.engine,1);
});
