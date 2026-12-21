import test from 'node:test';
import assert from 'node:assert/strict';
import {Campana} from './campana.mjs';
import {parrillaDiaria} from './parrilla.mjs';
import datos from './catalogo.json' with {type:'json'};

test('Duelo, carreras y cronos muestran las mismas plazas antes y después de salir',()=>{
  const g=new Campana({owned:['borough','fairwind']},{today:()=>114});
  for(let n=0;n<3;n++){
    const board=g.daily(),before=g.state;
    const previews=board.items.map(item=>parrillaDiaria(item,'fairwind'));
    assert.deepEqual(g.state,before);
    assert.deepEqual(previews.map(p=>p.length),[2,4,4,1,1]);
    for(const [i,item] of board.items.entries()){
      const a=g.begin(item.id,'fairwind');
      const rows=parrillaDiaria(a);
      assert.equal(a.count,rows.length);
      assert.equal(a.carCategory,'same-model');
      assert.deepEqual(rows,previews[i]);
      assert.equal(rows.filter(p=>p.isPlayer).length,1);
      assert.deepEqual(rows.at(-1),{id:'player',slot:a.count-1,isPlayer:true,
        vehicleId:'fairwind',model:'s15',name:'Silver S15'});
      assert.deepEqual(rows.map(p=>p.id),['rival-0','rival-1','rival-2'].slice(0,a.count-1).concat('player'));
      const restored=new Campana(g.state,{today:()=>115});
      assert.deepEqual(parrillaDiaria(restored.state.campaign.attempt),rows);
      g.settle(a.id,{complete:true,time:48,order:rows.map(p=>p.id)});
    }
  }
  assert.equal(g.daily().progress,15);
});

test('La parrilla admite 100 coches de serie, sin confundir ID de guardado y modelo 3D',()=>{
  assert.equal(Object.keys(datos.modelos).length,100);
  for(const [vehicleId,{model,name}] of Object.entries(datos.modelos)){
    for(const [kind,count] of [['clock',1],['duel',2],['race',4]]){
      const rows=parrillaDiaria({kind},vehicleId);
      assert.equal(rows.length,count);
      rows.forEach((p,slot)=>assert.deepEqual(p,{id:slot===count-1?'player':'rival-'+slot,
        isPlayer:slot===count-1,slot,vehicleId,model,name}));
    }
  }
  assert.equal(parrillaDiaria({kind:'race'},'coda')[0].model,'raptor');
  assert.equal(parrillaDiaria({kind:'clock'},'bambino')[0].model,'julia');
});

test('Cambiar de coche tras cancelar recalcula la parrilla sin modificar el intento original',()=>{
  const g=new Campana({owned:['fairwind','borough']},{today:()=>3});
  const item=g.daily().items[1],a=g.begin(item.id);
  const b=parrillaDiaria(a);
  b[0].vehicleId='coda';
  assert.ok(parrillaDiaria(a).every(p=>p.vehicleId==='fairwind'));
  assert.throws(()=>parrillaDiaria(a,'borough'),/asignado/);
  g.cancel(a.id);
  const next=g.begin(item.id,'borough');
  assert.ok(parrillaDiaria(next).every(p=>p.vehicleId==='borough'&&p.name==='Borough K'));
  assert.ok(parrillaDiaria(a).every(p=>p.vehicleId==='fairwind'));
  const free=new Campana({owned:[]},{today:()=>3});
  const loan=free.begin(free.daily().items[0].id);
  assert.equal(loan.loan,true);
  assert.deepEqual(parrillaDiaria(loan),parrillaDiaria({kind:'duel'},'coda'));
});

test('Rechaza formatos ajenos, modelo 3D como clave, tamaños incoherentes y categorías mixtas',()=>{
  for(const id of [undefined,'s15','__proto__','constructor','inexistente'])
    assert.throws(()=>parrillaDiaria({kind:'clock'},id),/identificador/);
  for(const kind of ['cup','tournament','quick',undefined,'constructor'])
    assert.throws(()=>parrillaDiaria({kind},'fairwind'),/Se requiere un crono/);
  for(const item of [{kind:'clock',count:12},{kind:'duel',mode:'practice'},{kind:'race',carCategory:'p1'}])
    assert.throws(()=>parrillaDiaria(item,'fairwind'),/monomarca/);
});
