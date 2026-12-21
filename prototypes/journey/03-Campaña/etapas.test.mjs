import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {Campana,calendario} from './campana.mjs';
import './etapas.js';
const {vista,avanzar}=globalThis.PRLEtapas;
const events=k=>calendario().filter(e=>e.kind===k).map((e,i)=>({...e,i,
  k:k==='cup'?'copas':'torneos',title:e.name,cut:e.targets?.[0],
  tracks:[...(e.qualifiers||[]),...e.tracks]}));
const cups=events('cup'),tours=events('tournament'),club=cups[0],open=tours[0];
const start=(e,entryId=12)=>({i:e.i,leg:0,points:0,entryId});
const mine=rows=>rows.find(p=>p.isPlayer);
const reload=r=>JSON.parse(JSON.stringify(r));
const timed=entries=>({rows:entries.map(([id,seconds])=>({id,seconds}))});

test('Etapas se ejecuta como script clásico sin red, DOM, reloj ni azar',()=>{
  const js=readFileSync(new URL('./etapas.js',import.meta.url),'utf8');
  const env={};
  runInNewContext("Math.random=()=>{throw Error('azar')}; Date=undefined;"+js,env);
  const r=Object.freeze(start(club));
  assert.deepEqual(reload(env.PRLEtapas.avanzar(club,r,2)),avanzar(club,r,2));
  assert.deepEqual(r,start(club));
  assert.equal(vista(club,null).active,false);
  assert.equal(vista(club,r).rows.every(p=>p.seconds===null&&p.position===null),true);
});

test('Club heredado de la demo arranca en manga 2 con 9 puntos, rival líder y tiempos reconstruidos',()=>{
  const r={i:0,leg:1,points:9},v=vista(club,r);
  assert.equal(v.stage,1);
  assert.deepEqual(v.rounds.map(h=>h.status),['done','current','future']);
  assert.deepEqual(v.rounds.map(h=>h.trackId),club.tracks);
  assert.equal(v.rounds[0].restored,true);
  assert.deepEqual(v.rows.map(p=>p.points),[12,9,7,5]);
  assert.deepEqual(v.rows.map(p=>p.name),['NOVA.7','Tú','Mika','HACHI']);
  assert.equal(mine(v.rows).position,2);
  assert.equal(mine(v.rows).seconds,24.352);
  assert.equal(v.champion,null);
  const next=avanzar(club,r,1,v.token).run;
  assert.equal(next.history.length,2);
  assert.equal(next.points,21);
  assert.deepEqual(vista(club,next),vista(club,reload(next)));
  const final=avanzar(club,next);
  assert.equal(final.rank,1);
  assert.equal(final.run.points,33);
  assert.equal(vista(club,final.run).champion.id,'player');
  assert.throws(()=>vista(club,{...r,points:8}),/posibles/);
});

test('Nueve copas, todos los puestos. Mismo piloto y su tiempo acumulado aun si cambia el orden',()=>{
  for(const e of cups)for(const position of [1,2,3,4]){
    let r=start(e);
    const elapsed={},scores={};
    for(const [i,track] of e.tracks.entries()){
      const preview=vista(e,r);
      assert.equal(preview.stage,i);
      assert.equal(preview.rounds[i].status,'current');
      const result=avanzar(e,r,String(position),preview.token);
      r=reload(result.run);
      const last=result.round;
      assert.equal(last.trackId,track);
      assert.equal(mine(last.rows).position,position);
      assert.deepEqual(last.rows.map(p=>p.points),[12,9,7,5]);
      assert.equal(new Set(last.rows.map(p=>p.id)).size,4);
      for(const p of last.rows){
        elapsed[p.id]=(elapsed[p.id]||0)+Math.round(p.seconds*1000);
        scores[p.id]=(scores[p.id]||0)+p.points;
      }
      const v=vista(e,r);
      assert.equal(result.finished,i===e.tracks.length-1);
      for(const p of v.rows){
        assert.equal(p.seconds,elapsed[p.id]/1000);
        assert.equal(p.points,scores[p.id]);
      }
      assert.equal(v.rows.reduce((n,p)=>n+p.points,0),33*(i+1));
      assert.equal(v.rank,result.rank);
    }
    const final=vista(e,r);
    assert.equal(final.active,false);
    assert.equal(final.token,null);
    assert.equal(final.champion.position,1);
    assert.ok(final.rounds.every(h=>h.status==='done'));
    assert.equal(final.rank,mine(final.rows).position);
    assert.equal(final.stage,e.tracks.length-1);
    assert.throws(()=>avanzar(e,r,1),/terminado/);
  }
});

test('Desempate por tiempo acumulado al milisegundo. Solo a igualdad exacta decide la última manga',()=>{
  const e=cups[2];
  const first=timed([['rival-2',33],['player',30],['rival-1',32],['rival-0',31]]);
  const r=avanzar(e,start(e),first).run;
  const final=t=>avanzar(e,r,timed([['rival-0',40],['rival-1',43],['player',t],['rival-2',44]]));
  const win=final(40.999);
  assert.equal(win.rank,1);
  assert.equal(mine(win.round.rows).position,2);
  assert.equal(vista(e,win.run).rows[1].points,21);
  assert.equal(vista(e,win.run).rows[0].points,21);
  assert.equal(final(41).rank,2);
  assert.equal(final(41.001).rank,2);
});

test('Corte inclusivo, reintentos separados y sin duplicados. La semifinal decide qué rival reaparece',()=>{
  for(const e of tours){
    let r=start(e);
    for(const result of ['fail','fail',{seconds:e.cut}]){
      const token=vista(e,r).token;
      const a=avanzar(e,r,result,token);
      r=reload(a.run);
      const dup=avanzar(e,r,'pass',token);
      assert.equal(dup.duplicate,true);
      assert.deepEqual(dup.run,r);
      assert.equal(a.round.rows.length,1);
      assert.equal(a.round.rows[0].points,null);
      assert.equal(a.round.rows[0].position,null);
      assert.equal(r.leg,result==='fail'?0:1);
    }
    const view=vista(e,r);
    assert.deepEqual(view.rounds[0].attempts.map(a=>a.passed),[false,false,true]);
    assert.deepEqual(view.rounds[0].attempts.map(a=>a.seconds),[e.cut+3,e.cut+3,e.cut]);
    assert.equal(view.rounds[0].target,e.cut);
    assert.equal(view.rounds[0].status,'done');
    assert.equal(view.rounds[1].status,'current');
    for(const pos of [1,2]){
      const semi=avanzar(e,r,pos);
      assert.equal(semi.finished,false);
      assert.equal(semi.round.rows.length,4);
      assert.equal(semi.run.points,null);
      assert.deepEqual(semi.round.rows.map(p=>p.status),['Finalista','Finalista','Eliminado','Eliminado']);
      for(const f of [1,2]){
        const result=avanzar(e,semi.run,f);
        assert.equal(result.rank,f);
        assert.equal(result.finished,true);
        assert.equal(result.round.rows.length,2);
        assert.deepEqual(result.round.rows.map(p=>p.id).sort(),semi.round.rows.slice(0,2).map(p=>p.id).sort());
        const end=vista(e,result.run);
        assert.equal(end.champion.id,result.round.rows[0].id);
        assert.equal(end.rows.length,4);
        assert.ok(end.rows.every(p=>p.points===null));
        assert.deepEqual(end.rows.slice(2),semi.round.rows.slice(2));
        assert.equal(mine(end.rows).seconds,mine(result.round.rows).seconds);
        assert.equal(end.rows[0].seconds<end.rows[1].seconds,true);
      }
    }
  }
});

test('Eliminar en semifinal deja la final sin tiempos, campeón ni puntos y fija el puesto 3 o 4',()=>{
  const r=avanzar(open,start(open),'pass').run;
  for(const outcome of ['out',4]){
    const result=avanzar(open,r,outcome);
    const vm=vista(open,result.run);
    assert.equal(vm.finished,true);
    assert.equal(vm.rank,outcome==='out'?3:4);
    assert.equal(vm.active,false);
    assert.equal(vm.stage,1);
    assert.deepEqual(vm.rounds[2].rows,[]);
    assert.equal(vm.champion,null);
    assert.equal(vm.rows.length,4);
    assert.equal(mine(vm.rows).status,'Eliminado');
    assert.throws(()=>avanzar(open,result.run,1),/terminado/);
    assert.equal(avanzar(open,result.run,outcome,result.round.token).duplicate,true);
  }
});

test('Entradas antiguas, repetidas o de otro evento y tiempos corruptos se rechazan sin alterar la plaza',()=>{
  const r=start(club);
  const token=vista(club,r).token;
  const first=avanzar(club,r,3,token);
  const second=avanzar(club,first.run,4);
  const dup=avanzar(club,second.run,2,token);
  assert.equal(dup.duplicate,true);
  assert.deepEqual(dup.run,second.run);
  assert.throws(()=>avanzar(club,start(club,13),3,token),/cambiado/);
  assert.throws(()=>avanzar(club,r,5),/Puesto/);
  assert.throws(()=>vista(cups[1],r),/otra/);
  assert.throws(()=>vista(club,{...first.run,history:[first.round,first.round]}),/duplicado/);
  assert.throws(()=>avanzar(club,r,{rows:[{id:'player',seconds:1}]}),/incompletos/);
  const wrong=reload(first.run);
  wrong.history[0].rows[0].seconds=-3;
  assert.throws(()=>vista(club,wrong),/incompletos/);
  assert.deepEqual(r,start(club));
});

function liquidar(e,results){
  const g=new Campana({credits:5000,xp:50000,opened:cups.map(c=>c.theme)});
  const inscription=g.enroll(e.id);
  let r=start(e,inscription.entryId),receipt;
  for(const outcome of results){
    const a=g.begin(e.id);
    const x=avanzar(e,r,outcome,vista(e,r).token);
    const p=mine(x.round.rows);
    assert.equal(x.round.trackId,a.trackId);
    assert.equal(a.count,x.round.rows.length);
    if(a.count===2)assert.equal(a.finalist,x.round.rows.find(p=>!p.isPlayer).id);
    receipt=g.settle(a.id,{complete:true,rows:x.round.rows});
    assert.equal(receipt.rank,x.rank);
    assert.equal(receipt.finished,x.finished);
    if(!a.qualifying)assert.equal(receipt.position,p.position);
    else assert.equal(receipt.qualified,x.round.passed);
    assert.equal(receipt.credits,x.finished?e.prizes[x.rank-1]:0);
    assert.equal(g.state.credits,5000-e.fee+receipt.credits);
    assert.deepEqual(g.state.campaign.history.at(-1).rows,x.round.rows.map(({id,seconds})=>({id,seconds})));
    r=x.run;
  }
  assert.equal(receipt.finished,true);
  return receipt;
}

test('El recibo coincide con la tabla visible en 36 copas y 18 torneos, con una sola inscripción',()=>{
  for(const e of cups){
    for(const pos of [1,2,3,4])liquidar(e,Array(e.tracks.length).fill(pos));
  }
  for(const e of tours){
    for(const p of [1,2])for(const f of [1,2])liquidar(e,['fail','pass',p,f]);
    for(const p of [3,4])liquidar(e,['fail','pass',p]);
  }
});

test('El desempate por tiempo afecta al premio final. Un orden contradictorio deja el intento sin pagar',()=>{
  const e=cups[2];
  const result=liquidar(e,[
    timed([['player',30],['rival-0',31],['rival-1',32],['rival-2',33]]),
    timed([['rival-0',40],['player',40.999],['rival-1',43],['rival-2',44]])
  ]);
  assert.equal(result.position,2);
  assert.equal(result.rank,1);
  assert.equal(result.credits,1200);
  const g=new Campana({credits:400});
  g.enroll(club.id);
  const a=g.begin(club.id),snapshot=g.state;
  const x=avanzar(club,start(club),1);
  const rows=x.round.rows;
  assert.throws(()=>g.settle(a.id,{complete:true,rows,order:rows.map(p=>p.id).reverse()}),/contradictorios/);
  assert.deepEqual(g.state,snapshot);
  assert.throws(()=>g.settle(a.id,{complete:true,rows:rows.slice(1)}),/incompletos/);
  assert.deepEqual(g.state,snapshot);
});
