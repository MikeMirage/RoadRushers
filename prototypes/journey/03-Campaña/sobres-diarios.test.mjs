import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Campana,migrar} from './campana.mjs';
import {resolverPremio} from '../02-Garaje/garaje.mjs';
import tienda from '../07-Tienda/catalogo.json' with {type:'json'};

const small=tienda.offers.find(x=>x.id==='small');
const pack=(day,round)=>({id:'daily-'+day+'-pack-'+round,day,round});
const award=(estado,{clave})=>resolverPremio(estado,{clave,cartas:[{id:'borough',count:small.each}]});
const init=(today=()=>500,extra={})=>new Campana({owned:['fairwind'],credits:800,
  gems:15,cards:{borough:8},season:{id:1,races:4,claimed:[0]},...extra},{today});
const load=(g,today)=>new Campana(JSON.parse(JSON.stringify(g.state)),{today});
const next=g=>g.daily().items.filter(i=>!i.done).at(-1)?.id;
const last=a=>({complete:true,time:120,order:['rival-0','rival-1','rival-2'].slice(0,a.count-1).concat('player')});
const finish=(g,id=next(g))=>{const a=g.begin(id);return g.settle(a.id,last(a))};

test('El sobre nace al completar cada tanda en cualquier orden, sin ganar ni pulsar renovar',()=>{
  const g=init(),rewards=[];
  for(let n=1;n<=15;n++){
    const r=finish(g);
    if(n%5===0)rewards.push(pack(500,n/5));
    assert.deepEqual(r.pack,n%5===0?rewards.at(-1):null);
    assert.deepEqual(g.pendingPacks(),rewards);
    assert.deepEqual(g.state.campaign.history.at(-1).packId,r.pack?.id);
    assert.equal(g.daily().progress,n);
    assert.deepEqual(g.pendingPacks(),rewards);
    assert.throws(()=>g.begin(r.eventId),/no disponible/);
  }
  assert.equal(g.state.stats.wins,0);
  assert.equal(g.pendingPacks().length,3);
  assert.equal(finish(g,'quick').pack,null);
  g.enroll('cup-club');
  assert.equal(finish(g,'cup-club').pack,null);
  assert.equal(g.pendingPacks().length,3);
  assert.deepEqual(g.state.season,{id:1,races:4,claimed:[0]});
});

test('Cancelación, liquidación incompleta y doble toque en el quinto intento no duplican ni pagan antes',()=>{
  const g=init();
  for(let n=0;n<4;n++)finish(g);
  const job=next(g),a=g.begin(job);
  assert.throws(()=>g.settle(a.id,{...last(a),complete:false}),/incompleto/);
  g.cancel(a.id);
  assert.deepEqual(g.pendingPacks(),[]);
  const b=g.begin(job);
  assert.throws(()=>g.settle(a.id,last(a)),/resuelto/);
  const r=g.settle(b.id,last(b));
  assert.deepEqual(r.pack,pack(500,1));
  r.pack.id='mutado';
  g.pendingPacks().pop();
  assert.deepEqual(g.pendingPacks(),[pack(500,1)]);
  assert.throws(()=>g.settle(b.id,last(b)),/resuelto/);
  assert.deepEqual(g.pendingPacks(),[pack(500,1)]);
});

test('Un quinto intento iniciado antes de medianoche entrega el sobre del día anterior sin consumir hoy',()=>{
  let day=300;
  const today=()=>day;
  let g=init(today);
  for(let n=0;n<4;n++)finish(g);
  const a=g.begin(next(g));
  day++;
  g=load(g,today);
  assert.equal(g.daily().progress,0);
  assert.deepEqual(g.settle(a.id,last(a)).pack,pack(300,1));
  assert.equal(g.daily().progress,0);
  for(let n=0;n<5;n++)finish(g);
  day--;
  assert.equal(g.daily().day,301);
  g=load(g,today);
  assert.deepEqual(g.pendingPacks(),[pack(300,1),pack(301,1)]);
  const r=g.openPack(pack(301,1).id,award,g.state.revision);
  assert.equal(r.recibo.clave,r.pack.id);
  assert.deepEqual(g.pendingPacks(),[pack(300,1)]);
  assert.deepEqual(load(g,today).pendingPacks(),[pack(300,1)]);
});

test('Abrir un Small Pack gratuito conserva las monedas y solo desbloquea una vez al llegar al umbral',()=>{
  const today=()=>44;
  let g=init(today,{packDay:44});
  for(let n=0;n<5;n++)finish(g);
  assert.equal(small.each,4);
  assert.equal(small.models,1);
  assert.ok(small.pool.includes('borough'));
  const before=g.state,id=pack(44,1).id;
  assert.throws(()=>g.openPack(id,award,before.revision-1),/cambiado/);
  const r=g.openPack(id,award,before.revision);
  assert.deepEqual(r.pack,pack(44,1));
  assert.deepEqual(r.recibo.desbloqueos,['borough']);
  assert.equal(g.state.cards.borough,2);
  assert.equal(g.state.owned.filter(x=>x==='borough').length,1);
  for(const key of ['credits','gems','xp','packDay','season'])assert.deepEqual(g.state[key],before[key]);
  assert.equal(g.state.garageClaims[id],true);
  assert.equal(g.state.revision,before.revision+1);
  g=load(g,today);
  assert.deepEqual(g.pendingPacks(),[]);
  const after=g.state;
  assert.throws(()=>g.openPack(id,award),/no pendiente/);
  assert.deepEqual(g.state,after);
});

test('Una entrega vacía, fallida, con coste o con otra clave deja el sobre en la cola',()=>{
  const g=init();
  for(let n=0;n<5;n++)finish(g);
  const before=g.state,id=pack(500,1).id;
  for(const invalid of [undefined,()=>{throw Error('Tienda no disponible')},
    (s,p)=>resolverPremio(s,p),
    (s,p)=>award(s,{...p,clave:'otra'}),
    (s,p)=>{const r=award(s,p);r.estado.credits-=small.cost;return r}]){
    assert.throws(()=>g.openPack(id,invalid));
    assert.deepEqual(g.state,before);
  }
  g.openPack(id,award);
  assert.equal(g.pendingPacks().length,0);
});

test('La migración recupera solo tandas acreditadas y detecta IDs repetidos o de otra tanda',()=>{
  const g=init();
  for(let n=0;n<13;n++)finish(g);
  g.openPack(pack(500,1).id,award);
  const before=g.state;
  delete before.campaign.pendingPacks;
  const migrated=migrar(before);
  assert.deepEqual(migrated.campaign.pendingPacks,[pack(500,2)]);
  assert.deepEqual(migrar(migrated),migrated);
  const dup=structuredClone(migrated);
  dup.campaign.pendingPacks.push(pack(500,2));
  assert.throws(()=>migrar(dup),/duplicado/);
  const early=structuredClone(migrated);
  early.campaign.pendingPacks.push(pack(500,3));
  assert.throws(()=>migrar(early),/sin tanda/);
  const d=before.campaign.daily;
  d.finished[1]=d.finished[0];
  assert.throws(()=>migrar(before),/repetidas/);
  d.finished[1]='daily-500-10';
  assert.throws(()=>migrar(before),/fuera de tanda/);
});

test('Siete días de juego. El progreso parcial caduca y los sobres sin abrir sobreviven al historial de 50 carreras',()=>{
  for(const [counts,expected] of [
    [[4,5,10,15,2,14,0],8],[Array(7).fill(5),7],[Array(7).fill(10),14],[Array(7).fill(15),21]
  ]){
    let day=1;
    const today=()=>day;
    let g=init(today);
    for(const n of counts){
      assert.equal(g.daily().progress,0);
      for(let j=0;j<n;j++)finish(g);
      day++;
      g=load(g,today);
    }
    assert.equal(g.pendingPacks().length,expected);
    assert.equal(new Set(g.pendingPacks().map(x=>x.id)).size,expected);
    assert.equal(g.state.campaign.history.length,Math.min(50,counts.reduce((a,b)=>a+b,0)));
    assert.equal(g.daily().progress,0);
    assert.equal(g.state.cards.borough,8);
  }
});
