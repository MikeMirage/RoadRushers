import test from 'node:test';
import assert from 'node:assert/strict';
import {Campana,migrar,calendario,diaLocal,rangoXp} from './campana.mjs';
import {ensayoInicial,resultadoCompetitivoVerificado} from './licencia-ensayo.mjs';
import datos from './catalogo.json' with { type:'json' };

const save=(overrides={})=>({version:2,owned:['fairwind'],credits:1000,xp:0,gems:15,cards:{},...overrides});
const game=(s={},opts={})=>new Campana(save(s),{today:()=>1000,...opts});
const report=(a,position=1,time=20)=>{
  const order=['rival-0','rival-1','rival-2'].slice(0,a.count-1);
  order.splice(position-1,0,'player');
  return {complete:true,order,time};
};
function race(g,id,p=1,time=20) {
  const a=g.begin(id);
  return g.settle(a.id,report(a,p,time));
}
function resolveClub(g,p=1){
  g.enroll('cup-club','fairwind');
  for(let i=0;i<2;i++) race(g,'cup-club',p);
  return race(g,'cup-club',p);
}
const verified=(s,outcome='win',opponent='human',extra={})=>resultadoCompetitivoVerificado(s,
  {mode:'competitive',opponent,opponentRating:1000,outcome,sequence:s.sequence+1,...extra});

test('Hay nueve copas temáticas, tres torneos y sólo trazados de rally',()=>{
  const items=calendario();
  assert.equal(items.length,12);
  assert.deepEqual(items.filter(x=>x.kind==='cup').map(x=>x.theme),datos.temas.map(x=>x.id));
  assert.equal(Object.keys(datos.rallies).length,23);
  for(const e of items){
    for(const t of [...e.tracks,...(e.qualifiers??[])])assert.ok(datos.rallies[t]);
    if(e.gift)assert.equal(datos.modelos[e.gift].league,e.theme);
    assert.ok(datos.modelos[e.loaner]);
  }
});
test('Cada tanda contiene un duelo, dos carreras y dos cronos. Los cinco se pueden completar sin ganar',()=>{
  const g=game({credits:0}), unique=new Set();
  for(let round=1;round<=3;round++){
    const board=g.daily();
    assert.equal(board.round,round);
    assert.deepEqual(board.items.map(x=>x.kind),['duel','race','race','clock','clock']);
    for(const [i,item] of [...board.items].reverse().entries()){
      assert.equal(g.daily().progress,(round-1)*5+i);
      assert.equal(g.daily().round,round);
      assert.equal(item.fee,0);
      assert.ok(datos.rallies[item.trackId]);
      unique.add(item.trackId);
      const a=g.begin(item.id);
      assert.equal(a.competitive,false);
      const r=g.settle(a.id,report(a,a.count,250));
      assert.equal(r.finished,true);
      assert.throws(()=>g.begin(item.id),/no disponible/);
    }
  }
  assert.equal(unique.size,15);
  assert.equal(g.daily().complete,true);
  assert.equal(g.daily().progress,15);
  assert.equal(g.profile.rango.nombre,'Aficionado 5');
  assert.ok(!('ranked' in g.state.campaign));
  assert.ok(race(g,'quick',4).credits>0);
  assert.equal(g.daily().progress,15);
});
test('El reset sigue la medianoche civil y conserva un resultado iniciado antes del cambio',()=>{
  assert.equal(diaLocal(new Date(2026,2,30))-diaLocal(new Date(2026,2,29)),1);
  let day=123;
  const today=()=>day;
  const g=game({calendar:{day,visits:40}},{today});
  const old=g.daily(), a=g.begin(old.items[2].id);
  day++;
  const next=new Campana(JSON.parse(JSON.stringify(g.state)),{today});
  assert.equal(next.daily().progress,0);
  assert.notDeepEqual(old.items.map(i=>i.trackId),next.daily().items.map(i=>i.trackId));
  assert.throws(()=>next.begin(next.daily().items[0].id),/curso/);
  next.settle(a.id,report(a));
  assert.equal(next.daily().progress,0);
  assert.throws(()=>next.settle(a.id,report(a)),/resuelto/);
  assert.throws(()=>next.begin(old.items[1].id),/no disponible/);
  race(next,next.daily().items[2].id);
  day-=2;
  assert.equal(next.daily().day,124);
  assert.equal(next.daily().progress,1);
  assert.deepEqual(next.state.calendar,{day:123,visits:40});
});
test('Una salida cancelada no paga ni cuenta. Solo vale el intento vigente',()=>{
  const g=game(), first=g.daily().items[0].id;
  const a=g.begin(first);
  assert.throws(()=>g.settle(a.id,{complete:false}),/incompleto/);
  g.cancel(a.id);
  assert.equal(g.daily().progress,0);
  assert.equal(g.state.credits,1000);
  const b=g.begin(first);
  assert.notEqual(a.id,b.id);
  assert.throws(()=>g.settle(a.id,report(a)),/resuelto/);
  g.settle(b.id,report(b));
  const paid=g.state;
  assert.throws(()=>g.settle(b.id,report(b)),/resuelto/);
  assert.deepEqual(g.state,paid);
});
test('Inscripción confirmada, una cuota por plaza y recarga sin volver a cobrar',()=>{
  let g=game();
  assert.equal(g.list('cup').length,9);
  assert.equal(g.list('tournament').length,3);
  assert.equal(g.list('cup').filter(t=>t.locked).length,8);
  const rev=g.state.revision;
  const c=g.enroll('cup-club','fairwind',rev);
  assert.throws(()=>g.enroll('cup-club','fairwind',rev),/cambiado/);
  assert.throws(()=>g.enroll('cup-forest'),/inscripción/);
  assert.equal(g.list('cup')[0].run.entryId,c.entryId);
  assert.equal(g.list('cup').length,1);
  assert.equal(g.list('tournament').length,3);
  const t=g.enroll('club-open','fairwind');
  assert.equal(g.activeRuns().length,2);
  assert.throws(()=>g.enroll('sport-open'),/inscripción/);
  const balance=1000-c.entryPaid-t.entryPaid;
  assert.equal(g.state.credits,balance);
  race(g,'cup-club');
  race(g,'club-open',1,80);
  g=new Campana(JSON.parse(JSON.stringify(g.state)));
  assert.equal(g.state.credits,balance);
  assert.equal(g.list('cup')[0].run.stage,1);
  assert.equal(g.list('tournament')[0].run.stage,0);
  assert.equal(g.list('cup')[0].run.entryId,c.entryId);
  assert.equal(g.list('tournament')[0].run.entryId,t.entryId);
  race(g,'quick',4);
  assert.equal(g.activeRuns().length,2);
  assert.equal(g.list('cup')[0].run.stage,1);
});
test('Abandonar requiere la plaza correcta y confirmación. No altera la otra competición',()=>{
  const g=game();
  const c=g.enroll('cup-club'),t=g.enroll('club-open');
  const a=g.begin(c.eventId);
  const before=g.state;
  assert.throws(()=>g.retire(c.eventId,{entryId:c.entryId}),/confirmar/);
  assert.throws(()=>g.retire(c.eventId,{entryId:t.entryId,confirm:true}),/confirmar/);
  assert.deepEqual(g.state,before);
  assert.equal(g.retire(c.eventId,{entryId:c.entryId,confirm:true}).refunded,0);
  assert.equal(g.state.credits,before.credits);
  assert.equal(g.state.xp,0);
  assert.throws(()=>g.settle(a.id,report(a)),/resuelto/);
  assert.deepEqual(g.activeRuns(),[t]);
  g.enroll('cup-club');
  assert.throws(()=>g.retire(c.eventId,{entryId:c.entryId,confirm:true}),/confirmar/);
});
test('Sin fondos ni coche apto, siempre se puede recuperar CR y usar un préstamo',()=>{
  const g=game({credits:0,owned:['woking']});
  const before=g.state;
  assert.throws(()=>g.enroll('cup-club','woking'),/insuficientes/);
  assert.deepEqual(g.state,before);
  race(g,'quick',4);
  race(g,'quick',4);
  assert.throws(()=>g.enroll('cup-club','woking'),/categoría/);
  assert.throws(()=>g.enroll('cup-club','fairwind'),/garaje/);
  const c=g.enroll('cup-club');
  assert.ok(c.loan);
  assert.equal(c.vehicleId,'coda');
  assert.deepEqual(g.state.owned,['woking']);
  assert.throws(()=>g.begin('cup-club','woking'),/inscrito/);
});
test('Finalizar la copa anterior y tener XP son dos requisitos. Los coches en propiedad no son un tercero',()=>{
  const g=game({owned:[]});
  assert.equal(g.list('cup')[1].locked,true);
  g.enroll('cup-club');
  for(let i=0;i<3;i++) race(g,'cup-club',4);
  assert.equal(g.list('cup')[1].locked,true);
  assert.ok(g.state.owned.includes('borough'));
  race(g,'quick',4);
  race(g,'quick',4);
  assert.equal(g.list('cup')[1].locked,false);
  assert.equal(g.list('cup')[2].locked,true);
  assert.equal(game({xp:80000}).list('cup')[1].locked,true);
});
test('Una clasificación incompleta o un tiempo inválido dejan intacta la partida',()=>{
  const g=game();
  g.enroll('cup-club');
  const a=g.begin('cup-club'), before=g.state;
  for(const bad of [{time:0},{time:NaN},{time:Infinity},{order:['player','player','rival-0','rival-1']},{order:[]}]){
    assert.throws(()=>g.settle(a.id,{...report(a),...bad}));
    assert.deepEqual(g.state,before);
  }
});
test('Copa por puntos. Primera finalización entrega sólo las cartas que faltan. Repetir no duplica el coche',()=>{
  const g=game({cards:{borough:8}});
  const r=resolveClub(g,2);
  assert.equal(r.rank,2);
  assert.deepEqual(r.prize.cartas,[{id:'borough',count:2}]);
  assert.equal(g.state.cards.borough,0);
  assert.equal(g.state.levels.borough,1);
  assert.equal(resolveClub(g).prize,null);
  assert.equal(g.state.cards.borough,0);
  assert.equal(g.state.owned.filter(id=>id==='borough').length,1);
});
test('El primer premio de coche ya en propiedad se convierte en cartas del mismo modelo una vez',()=>{
  const g=game({cards:{borough:4},owned:['borough','fairwind']});
  resolveClub(g);
  assert.equal(g.state.cards.borough,14);
  resolveClub(g);
  assert.equal(g.state.cards.borough,14);
});
test('Un error en Garaje revierte toda la liquidación, no sólo el premio de coche',()=>{
  const g=game({},{resolverPremio:()=>{throw Error('fallo de entrega')}});
  g.enroll('cup-club');
  race(g,'cup-club'); race(g,'cup-club');
  const a=g.begin('cup-club'), before=g.state;
  assert.throws(()=>g.settle(a.id,report(a)),/fallo de entrega/);
  assert.deepEqual(g.state,before);
});

test('Torneo con clasificatoria, semifinal y duelo final. Ni los cortes fallidos ni la final vuelven a cobrar',()=>{
  const g=game();
  g.enroll('cup-club'); g.enroll('club-open');
  const paid=g.state.credits;
  assert.equal(race(g,'club-open',1,100).qualified,false);
  assert.equal(race(g,'club-open',1,40).qualified,true);
  race(g,'club-open',2);
  assert.equal(g.state.credits,paid);
  const a=g.begin('club-open');
  assert.equal(a.count,2);
  const result=g.settle(a.id,report(a));
  assert.equal(result.rank,1);
  assert.equal(result.credits,1000);
  assert.equal(result.prize,null);
  assert.ok(g.state.xp>160);
  assert.equal(g.list('tournament').length,3);
  assert.equal(g.activeRuns()[0].eventId,'cup-club');
  assert.throws(()=>g.settle(a.id,report(a)),/resuelto/);
});
test('Una eliminación liquida la plaza una sola vez sin colarse en la final',()=>{
  const g=game();
  g.enroll('club-open');
  race(g,'club-open');
  const r=race(g,'club-open',4);
  assert.equal(r.rank,4);
  assert.equal(r.credits,0);
  assert.throws(()=>g.begin('club-open'),/no disponible/);
});
test('El rango XP no abre copas por sí solo y el antiguo ensayo de Elo no afecta a la IA',()=>{
  const g=game({xp:99999});
  assert.equal(g.profile.rango.nombre,'PHANTOM');
  assert.equal(g.list('cup')[1].locked,true);
  assert.equal(g.profile.difficulty,game().profile.difficulty);
  const old=g.state;
  old.campaign.ranked={rating:1800,sequence:80};
  const other=new Campana(old,{today:()=>1000});
  assert.deepEqual(other.profile,g.profile);
  assert.equal(other.begin('quick').difficulty,g.profile.difficulty);
  resolveClub(g);
  assert.ok(g.state.xp>99999);
  assert.ok(!('license' in g.profile));
  assert.throws(()=>g.begin('competitive'),/no disponible/);
});
test('El ensayo de Elo queda fuera de campaña y rechaza operar sobre un guardado',()=>{
  let s=ensayoInicial();
  assert.throws(()=>verified(game().state),/ensayo independiente/);
  assert.throws(()=>verified(s,'win','ai',{mode:'campaign'}),/no competitivo/);
  assert.throws(()=>verified(s,'win','ghost'),/no competitivo/);
  for(let i=0;i<4;i++)s=verified(s,'loss','ai');
  const before=structuredClone(s);
  s=verified(s,'win','human');
  assert.ok(s.rating>before.rating);
  const lost=verified(s,'loss','ai');
  assert.ok(lost.rating<s.rating);
  assert.ok(!('xp' in lost));
  assert.throws(()=>verified(lost,'win','human',{sequence:6}),/repetida/);
  assert.throws(()=>verified(lost,'win','human',{sequence:9}),/incompleta/);
  assert.throws(()=>verified(lost,'win','human',{opponentRating:-20}),/inválido/);
  const low=verified(s,'win','ai',{opponentRating:800});
  const high=verified(s,'win','ai',{opponentRating:1300});
  assert.ok(high.rating>low.rating);
  assert.equal(verified(lost,'draw').rating,lost.rating);
});
test('La ayuda de campaña se adapta entre pruebas sin alterar los rivales de la copa ni el cálculo de rango',()=>{
  const g=game();
  const run=g.enroll('cup-club');
  for(let i=0;i<3;i++)race(g,'quick');
  assert.equal(g.profile.difficulty,'club');
  assert.equal(g.begin(run.eventId).difficulty,run.difficulty);
  assert.deepEqual(g.profile.rango,rangoXp(g.state.xp));
});
test('La migración es idempotente, conserva derechos y respeta simultáneamente torneo de bienvenida y copa antigua',()=>{
  const source=save({xp:99000,opened:['club','forest','mediterranean'],mastery:{forest:40},
    welcome:{paid:true,step:'open2',entry:300,starter:'fairwind',parked:true},
    run:{eventId:'sport',vehicleId:'fairwind',stage:2,paid:true,entryPaid:0},
    cups:{club:{podium:true,completions:2}},claims:{'trophy-club':true},
    ledger:[{id:'old',credits:-300}],records:{'world-sahara':27}});
  const cloned=structuredClone(source);
  const migrated=migrar(source);
  assert.deepEqual(source,cloned);
  assert.deepEqual(migrar(migrated),migrated);
  const g=new Campana(migrated);
  assert.equal(g.profile.rango.nombre,'PHANTOM');
  assert.equal(g.list('tournament')[0].run.stage,1);
  assert.equal(g.list('cup')[0].run.stage,2);
  assert.throws(()=>g.enroll('club-open'),/inscripción/);
  assert.equal(g.state.credits,source.credits);
  assert.deepEqual(g.state.ledger,source.ledger);
  assert.deepEqual(g.state.records,source.records);
  const resumed=new Campana({...migrated,run:null,welcome:{step:'complete'}});
  assert.equal(resumed.list('cup')[2].locked,false);
  assert.equal(resumed.list('cup')[3].locked,true);
  assert.equal(resumed.list('tournament')[1].locked,false);
});
test('Un intento antiguo y un guardado incompatible nunca se limpian silenciosamente',()=>{
  const s=save({pending:{id:'on-track'}});
  const g=new Campana(s);
  assert.throws(()=>g.begin('quick'),/curso/);
  assert.throws(()=>g.enroll('cup-club'),/pendiente/);
  assert.deepEqual(g.state.pending,s.pending);
  assert.throws(()=>migrar({version:8}),/desconocida/);
  assert.throws(()=>migrar({version:2,campaign:{version:9}}),/incompatible/);
});
test('Recorrido integral en los nueve temas y tres torneos con un solo modelo inicial y préstamos',()=>{
  const g=game({xp:50000,credits:40000});
  for(const event of calendario()){
    g.enroll(event.id);
    const expected=event.tracks.length+(event.qualifiers?.length||0);
    for(let i=0;i<expected;i++){
      const r=race(g,event.id);
      assert.equal(r.finished,i===expected-1);
    }
  }
  assert.equal(g.state.owned.length,10);
  assert.equal(Object.keys(g.state.campaign.completions).length,12);
  assert.equal(g.profile.rango.nombre,'PHANTOM');
  assert.equal(g.activeRuns().length,0);
});

test('Las nueve copas pagan ×3 bruto al ganador, el resto mantiene premios y se cobra una sola cuota',()=>{
  const cups=calendario().filter(e=>e.kind==='cup');
  assert.deepEqual(cups.map(e=>e.fee),[100,200,400,700,1000,1500,2200,3200,4500]);
  for(const cup of cups){
    const gross=[3,1.2,1,.5].map(m=>Math.round(m*cup.fee));
    assert.deepEqual(cup.prizes,gross);
    for(const position of [1,2,3,4]){
      const g=game({opened:[cup.theme],credits:cup.fee});
      const start=g.enroll(cup.id);
      assert.equal(start.entryPaid,cup.fee);
      assert.equal(g.state.credits,0);
      for(let j=0;j<cup.tracks.length-1;j++){
        assert.equal(race(g,cup.id,position).credits,0);
        assert.equal(g.state.credits,0);
      }
      const a=g.begin(cup.id), result=report(a,position);
      const r=g.settle(a.id,result);
      assert.equal(r.rank,position);
      assert.equal(r.credits,gross[position-1]);
      assert.equal(r.entry,cup.fee);
      assert.equal(r.net,gross[position-1]-cup.fee);
      assert.equal(g.state.credits,gross[position-1]);
      assert.throws(()=>g.settle(a.id,result),/resuelto/);
      assert.equal(g.state.credits,gross[position-1]);
    }
  }
});
test('El multiplicador de copa no altera las tres tablas de torneo',()=>{
  const tables=calendario().filter(e=>e.kind==='tournament').map(e=>[e.fee,...e.prizes]);
  assert.deepEqual(tables,[[300,1000,450,150,0],[1200,4000,1800,600,0],[3000,10000,4500,1500,0]]);
});
