import {test} from 'node:test';
import assert from 'node:assert/strict';
import {login,capacity,zones,timeline,wallets,build} from './racha.mjs';
import {Campana} from './campana.mjs';
import shop from '../07-Tienda/catalogo.json' with {type:'json'};

test('Una única recompensa de login por día desde D7. Big sustituye al Small en D15 y desde D21',()=>{
  assert.deepEqual([1,2,3,4,5,6,7,8,15,365].map(d=>login(d).cr),[60,70,80,90,100,120,180,181,188,538]);
  const rewards=Array.from({length:365},(_,i)=>login(i+1));
  assert.ok(rewards.every((r,i)=>r.small+r.big===Number(i>=6)));
  assert.deepEqual(rewards.flatMap((r,i)=>r.kaze?[i+1]:[]),[15]);
  const premium=rewards.flatMap((r,i)=>r.big?[i+1]:[]);
  assert.deepEqual(premium.slice(0,4),[15,21,28,35]);
  assert.equal(premium.at(-1),364);
  assert.equal(premium.length,51);
  assert.equal(shop.catalog.kaze240.cards,20);
  assert.equal(shop.catalog.kaze240.league,'pyrenees');
  for(const [id,n,each] of [['small',1,4],['big',3,10]]){
    const p=shop.offers.find(o=>o.id===id);
    assert.equal(p.models,n);assert.equal(p.each,each);
    assert.equal(new Set(p.pool).size,100);
  }
});

test('Los quince escenarios respetan las fórmulas independientes de CR, cartas y regalo único',()=>{
  const output=wallets();
  assert.equal(output.length,15);
  for(const w of output){
    const d=w.dia,n=w.tandas_por_dia,k=d-7;
    const loginCR=700+180*k+k*(k+1)/2;
    const big=Number(d>=15)+Math.max(0,Math.floor(d/7)-2);
    assert.equal(w.cr_login_acum,loginCR);assert.equal(w.xp_login,10*d);assert.equal(w.gemas_login,d-6+Math.max(d-14,0));assert.equal(w.xp_total,10*d+w.xp_diarias);
    assert.equal(w.cr_brutos,loginCR+280*d*n);
    assert.equal(w.cartas_brutas,4*(d-6+d*n)+26*big);
    assert.equal(w.cartas_login,4*(d-6)+26*big);
    assert.equal(w.kaze_regalados,Number(d>=15));
    assert.equal(w.desbloqueo_evitado_si_faltaba,20*Number(d>=15));
  }
  assert.deepEqual(output.filter(w=>w.dia===365).map(w=>w.cartas_brutas),[2762,4222,7142]);
  assert.deepEqual(output.filter(w=>w.dia===365).map(w=>w.pct_demanda_bruta_7916),[34.89,53.34,90.22]);
  build(true);
});

test('Club y los coches propios admiten 328 cartas al inicio y 388 a partir de D15 si no se gasta',()=>{
  const z=zones();
  assert.equal(z.reduce((n,v)=>n+v.coches,0),100);
  assert.equal(z.reduce((n,v)=>n+v.desbloqueo,0),2360);
  assert.equal(z.reduce((n,v)=>n+v.mejoras,0),5556);
  assert.equal(z.at(-1).total_acumulado_bruto,7916);
  assert.equal(capacity(14,0),328);
  assert.equal(capacity(15,0),388);
  assert.equal(capacity(15,8),7916-10-12-20);
  assert.deepEqual([0,1,3].map(n=>timeline(n).find(r=>r.exceso_minimo_solo_Club>0).dia),[58,39,23]);
  assert.deepEqual([0,1,3].map(n=>timeline(n).at(-1).primera_zona_con_capacidad_teorica),['Invierno','Brasil','Mundial']);
});

test('Una jornada del candidato sin victorias coincide con la cuota y XP de la demo para cada tanda',()=>{
  const g=new Campana({owned:['fairwind'],credits:0,xp:0},{today:()=>1});
  for(let i=1;i<=15;i++){
    const a=g.begin(g.daily().items.find(r=>!r.done).id);
    const order=['rival-0','rival-1','rival-2'].slice(0,a.count-1).concat('player');
    g.settle(a.id,{complete:true,time:42,order});
    if(i%5===0){
      assert.equal(g.state.credits,i/5*280);
      assert.equal(g.state.xp,i*40);
      assert.equal(g.pendingPacks().length,i/5);
    }
  }
});
