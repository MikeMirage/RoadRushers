// Contratos compartidos. Este fichero usa el módulo hermano del paquete.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Campana,calendario} from './campana.mjs';
import {migrar,resolverPremio,mejoraEnInicio,equipar,prepararPrueba,CATALOGO} from '../02-Garaje/garaje.mjs';
import datos from './catalogo.json' with {type:'json'};

const base={version:2,owned:['fairwind'],levels:{fairwind:1},credits:1100,gems:15,xp:80,
  cards:{fairwind:8,borough:8},calendar:{day:100,visits:1},stats:{races:0},validFinishes:0};
const starter=()=>migrar(base).estado;
const motor={id:'fairwind',pieza:'engine',valor:1};
const podium={complete:true,time:36,order:['player','rival-0','rival-1','rival-2']};
const finish=(g,event)=>g.settle(g.begin(event).id,podium);
test('Los 100 coches comparten ID de guardado y umbral en garaje y campaña',()=>{
  assert.equal(Object.keys(CATALOGO).length,100);
  for(const [id,v] of Object.entries(datos.modelos))assert.equal(CATALOGO[id].cartas,v.cards);
  for(const cup of calendario().filter(e=>e.gift))assert.ok(CATALOGO[cup.gift]);
});
test('Sesión enlazada. Motor, dos inscripciones, neumáticos, coche por cartas y reanudación al día siguiente',()=>{
  let day=100;
  const options={today:()=>day,resolverPremio};
  let s=starter();
  assert.equal(mejoraEnInicio(s,motor,{cap:2}),true);
  s=equipar(s,motor).estado;
  assert.equal(s.cards.fairwind,0);
  assert.equal(s.credits,900);
  assert.equal(mejoraEnInicio(s,motor,{cap:2}),false);
  s=equipar(s,{id:'fairwind',pieza:'tires',valor:3}).estado;
  s=equipar(s,{id:'fairwind',pieza:'tires',valor:2}).estado;
  assert.equal(s.cards.fairwind,0);
  const balance=s.credits;
  let g=new Campana(s,options);
  const c=g.enroll('cup-club','fairwind');
  const o=g.enroll('club-open','fairwind');
  const paid=balance-c.entryPaid-o.entryPaid;
  assert.equal(g.state.credits,paid);
  const a=g.begin(c.eventId);
  assert.equal(a.trackId,'world-sahara');
  // El tipo sand de la etapa tiene prioridad sobre la superficie base.
  const prep=prepararPrueba(g.state,a.vehicleId,{...a,stage:'sand',surface:'asphalt'});
  assert.equal(prep.kit.tires,3);
  assert.equal(prep.componentes[0],1);
  assert.equal(g.state.garageKits.fairwind.tires,2);
  assert.equal(g.state.credits,paid);
  g.settle(a.id,podium);
  const cut=g.begin(o.eventId);
  assert.equal(prepararPrueba(g.state,cut.vehicleId,{...cut,stage:'sand'}).origen,'serie');
  g.settle(cut.id,{complete:true,time:cut.target+10});
  assert.equal(g.list('tournament')[0].run.entryId,o.entryId);
  finish(g,c.eventId);
  const won=finish(g,c.eventId);
  assert.deepEqual(won.prize.cartas,[{id:'borough',count:2}]);
  assert.deepEqual(won.prize.desbloqueos,['borough']);
  assert.equal(g.state.cards.borough,0);
  assert.equal(g.state.validFinishes,0);
  assert.equal(g.state.credits,paid+won.credits);
  const retry=resolverPremio(g.state,{clave:won.prize.clave,cartas:won.prize.cartas});
  assert.ok(retry.recibo.repetido);
  assert.deepEqual(retry.estado,g.state);
  const daily=g.daily().items.find(i=>i.kind==='race');
  const attempt=g.begin(daily.id);
  const position=Array.from({length:attempt.count-1},(_,i)=>'rival-'+i);
  g.settle(attempt.id,{complete:true,time:60,order:['player',...position]});
  assert.equal(g.daily().progress,1);
  const saved=JSON.parse(JSON.stringify(g.state));
  day++;
  g=new Campana(saved,options);
  assert.equal(g.daily().progress,0);
  assert.equal(g.activeRuns().length,1);
  assert.equal(g.profile.rango.nombre,'Aficionado 3');
  assert.ok(g.profile.xp>base.xp);
  g.retire(o.eventId,{entryId:o.entryId,confirm:true});
  assert.equal(g.activeRuns().length,0);
  assert.equal(g.state.credits,saved.credits);
  assert.deepEqual(g.state.owned,['fairwind','borough']);
  assert.equal(g.state.gems,base.gems);
});
test('El feed no promete mejorar una mecánica bloqueada por inscripción, salvo si el coche es prestado',()=>{
  const g=new Campana(starter(),{resolverPremio});
  const t=g.enroll('club-open','fairwind');
  assert.equal(mejoraEnInicio(g.state,motor,{cap:2}),false);
  assert.throws(()=>equipar(g.state,motor),/inscrito/);
  g.retire(t.eventId,{entryId:t.entryId,confirm:true});
  assert.equal(mejoraEnInicio(g.state,motor,{cap:2}),true);
  g.enroll('club-open');
  assert.equal(mejoraEnInicio(g.state,motor,{cap:2}),true);
  const a=g.begin('quick','fairwind');
  assert.equal(mejoraEnInicio(g.state,motor,{cap:2}),false);
  g.cancel(a.id);
  assert.equal(mejoraEnInicio(g.state,motor,{cap:2}),true);
  const welcome=new Campana({...starter(),welcome:{starter:'fairwind',paid:true,parked:true,step:'open1'}});
  assert.equal(mejoraEnInicio(welcome.state,motor,{cap:2}),false);
});
test('Un duplicado convertido en cartas del coche ya propio se liquida una sola vez',()=>{
  const g=new Campana(migrar({...base,cards:{fairwind:8,borough:14}}).estado,{resolverPremio});
  assert.equal(g.state.cards.borough,4);
  for(let i=0;i<2;i++){
    const c=g.enroll('cup-club','fairwind');
    for(const track of c.event.tracks)finish(g,c.eventId);
    assert.equal(g.state.cards.borough,14);
    assert.equal(g.state.owned.filter(id=>id==='borough').length,1);
  }
});
test('Si la bienvenida entregó el Borough, la primera copa completa el Silver sin duplicar el primer coche',()=>{
  const s=migrar({...base,welcome:{starter:'borough',step:'complete'},owned:['borough'],
    levels:{borough:1},cards:{fairwind:8}}).estado;
  const g=new Campana(s,{resolverPremio});
  assert.equal(g.list('cup')[0].gift,'fairwind');
  const cup=g.enroll('cup-club','borough');
  let r;
  for(const track of cup.event.tracks)r=finish(g,cup.eventId);
  assert.deepEqual(r.prize.cartas,[{id:'fairwind',count:2}]);
  assert.deepEqual(g.state.owned,['borough','fairwind']);
});
