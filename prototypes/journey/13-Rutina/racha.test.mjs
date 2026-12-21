import {test} from 'node:test';
import assert from 'node:assert/strict';
import './racha.js';
const r=globalThis.PRLRutina;
function fresh(){const a={day:1,bonus:false,batch:1,dones:[],cr:0,gems:0,xp:0,owned:[],cardsByCar:{}};r.boot(a,11000);return a}
test('El primer premio es único y la racha avanza al entrar, incluso sin cobrar',()=>{
 const a=fresh();assert.equal(r.collect(a,1),60);assert.equal(r.collect(a,1),0);
 r.boot(a,11001);assert.equal(r.collect(a,1),0);r.boot(a,11002);assert.equal(r.view(a).day,3);
 assert.equal(r.view(a).cells[1].state,'pasado');r.boot(a,11001);assert.equal(a.day,3);
 r.boot(a,11004);assert.equal(r.view(a).day,1);assert.equal(a.xp,10);
});
test('365 días con cobro. XP, gemas, coches, cartas y sobres se contabilizan por separado',()=>{
 const a=fresh();
 for(let d=1;d<=365;d++){
   if(d>1)r.advance(a);
   assert.equal(r.view(a).gems,d<7?0:d<15?1:2);r.collect(a,d);assert.equal(r.collect(a,d),0);
   assert.equal(a.xp,d*10);assert.equal(a.owned.length,d<15?0:1);
 }
 assert.deepEqual([a.cr,a.gems,a.xp],[129401,710,3650]);
 assert.equal(a.envelopes.filter(p=>p.type==='big').length,51);
 assert.equal(a.envelopes.filter(p=>p.type==='small').length,308);
 r.advance(a,2);for(let i=1;i<15;i++)r.advance(a);r.collect(a,a.day);assert.deepEqual(a.cardsByCar,{});
});
test('Una sola compensación si ya se tiene el coche del día 15',()=>{
 const a=fresh();a.owned.push('kaze240');for(let d=2;d<=15;d++)r.advance(a);
 r.collect(a,15);r.collect(a,15);assert.equal(a.cardsByCar.kaze240,20);assert.equal(a.owned.length,1);
});
test('Tres tandas como máximo y sin duplicar sobre por recargar o repetir',()=>{
 const a=fresh();a.dones=[0,1,2,3,3];assert.equal(r.grant(a),null);a.dones=[0,1,2,3,4];
 for(let i=1;i<=3;i++){a.batch=i;assert.equal(r.grant(a).round,i);assert.equal(r.grant(a),null)}
 a.batch++;assert.equal(r.grant(a),null);r.advance(a);assert.equal(r.pending(a).length,3);
 assert.ok(r.open(a,a.envelopes[0].id,['aa'],4));assert.equal(r.open(a,a.envelopes[0].id,['aa'],4),null);
});
test('Un sobre premium pendiente se conserva si faltan modelos distintos',()=>{
 const a=fresh();for(let d=2;d<=15;d++)r.advance(a);r.collect(a,15);
 const id='login-15';assert.equal(r.open(a,id,['a','a','b'],10),null);assert.equal(r.pending(a).length,1);
 assert.equal(r.open(a,id,['a','c','b'],10,()=>1),null);
 assert.deepEqual(r.open(a,id,['a','b','c'],10,()=>0),{cars:['a','b','c'],qty:10});assert.equal(r.pending(a).length,0);
});
