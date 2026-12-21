// Comprueba la economía inicial de PRL con resultados sintéticos. Solo usa una partida en memoria.
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { migrar,equipar,mejoraEnInicio,resolverPremio } from './garaje.mjs';
if(!process.argv[2])throw Error('Uso: node inicio.mjs /ruta/al/checkout');
const base=resolve(process.argv[2]),desde=archivo=>import(pathToFileURL(join(base,archivo)).href);
const revision='c21ea04b1e36065cc13092c4e0dd5527513b0918';
const git=(...a)=>execFileSync('git',a,{cwd:base,encoding:'utf8'}).trim();
assert.equal(git('rev-parse',revision+'^{tree}'),git('rev-parse','HEAD^{tree}'));
assert.equal(git('diff','--name-only','HEAD','--','src','studio/p2'),'');
const { League }=await desde('src/league.js');
const { useWorkshopStorage }=await desde('src/test-profile.js');
const { welcomeAction }=await desde('src/rally-welcome.js');
const { freeGrid }=await desde('src/driver-journey.js');
const { garageProgress }=await desde('src/economy-config.js');

for(const [id,rival] of [['fairwind','borough'],['borough','fairwind']]){
  const mem=new Map(),db={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};
  useWorkshopStorage(db);
  const l=new League(db,{welcome:true,today:()=>24000});
  function completar(a){
    const racers=Array.from({length:a.count},(_,i)=>({id:i?'rival-'+(i-1):'player',isPlayer:!i,finishTime:35+i}));
    const r=l.settle(a.id,{complete:true,position:1,racers,lapTimes:[35]});
    assert.ok(r);
    return r;
  }
  const siguiente=(accion='play')=>completar(l.beginWelcome(accion));
  const gratis=()=>completar(l.begin('quick',id,freeGrid(id)));
  welcomeAction(l,id);
  siguiente();siguiente();welcomeAction(l,'play');
  siguiente();siguiente();
  assert.deepEqual([l.state.credits,l.state.cards[id]],[700,12]);
  const regalo=equipar(migrar(l.state).estado,{id,pieza:'engine',valor:1}).estado;
  assert.equal(regalo.cards[id],12);assert.equal(regalo.credits,700);
  assert.equal(mejoraEnInicio(regalo,{id,pieza:'engine',valor:2},{cap:2}),false);
  assert.equal(mejoraEnInicio(regalo,{id,pieza:'tires',valor:3},{cap:2,stage:'sand'}),true);
  l.fitComponent(id,0,1);
  siguiente('enter');siguiente();siguiente();
  assert.equal(l.state.cards[rival],6);
  welcomeAction(l,'play');
  gratis();gratis();
  assert.equal(l.state.cards[rival],10);
  l.unlock(rival);
  l.setFocus('coda');
  gratis();gratis();gratis();
  const bloqueo=garageProgress(l.state);
  assert.throws(()=>l.unlock('coda'),/carreras/);
  const nuevo=migrar(l.state);
  assert.equal(nuevo.estado.cards.coda,0);
  assert.equal(nuevo.estado.credits,l.state.credits);
  assert.deepEqual(nuevo.recibo.desbloqueos,['coda']);
  assert.deepEqual(migrar(nuevo.estado).estado,nuevo.estado);
  const previo=structuredClone(l.state);previo.cards.coda-=2;
  const ultimo=resolverPremio(migrar(previo).estado,{clave:'ultima',cartas:[{id:'coda',count:2}]});
  assert.deepEqual(ultimo.recibo.desbloqueos,['coda']);
  console.log({id,rival,bloqueo,coda:l.state.cards.coda,garajeAntes:l.state.owned,garajeAhora:nuevo.estado.owned});
}
