import test from 'node:test';
import assert from 'node:assert/strict';
import { SOBRES } from './catalogo.mjs';
import { CATALOGO, secciones, apartado, aura, ofertaSobre, resolverPremio, migrar, cartasUtiles, cotizar, equipar, prepararPrueba, mejoraEnInicio } from './garaje.mjs';

const id='fairwind';
const base=(extra={})=>migrar({owned:[id],levels:{[id]:1},credits:50000,gems:100,cards:{[id]:300},...extra}).estado;
const pedir=(pieza,valor=1,canal)=>({id,pieza,valor,canal});
const instalar=(s,pieza,valor=1,canal)=>equipar(s,pedir(pieza,valor,canal)).estado;
const premio=(estado,clave,count)=>resolverPremio(estado,{clave,cartas:[{id,count}]});
const cubiertas=()=>[1,2,3].reduce((s,n)=>instalar(s,'tires',n),base());

test('Todos los umbrales del catálogo desbloquean de inmediato sin carreras, XP, licencia ni saldo',()=>{
  for(const [id,{cartas}] of Object.entries(CATALOGO)){
    const s={owned:['otro','otro2'],cards:{[id]:cartas-1},credits:0,gems:0,xp:0,validFinishes:0,opened:[],collectionCredit:0};
    const {estado:n,recibo:r}=resolverPremio(s,{clave:'sobre',cartas:[{id,count:1}]});
    assert.deepEqual(r.desbloqueos,[id]);assert.equal(n.cards[id],0);assert.equal(n.levels[id],1);assert.equal(n.credits,0);
    assert.equal(n.xp,0);assert.equal(n.validFinishes,0);assert.equal(s.owned.length,2);
  }
});

test('Un lote puede desbloquear varios modelos y conservar el sobrante de cada uno',()=>{
  const {estado,recibo}=resolverPremio({cards:{fairwind:7}},{
    clave:'vip',cartas:[{id,count:6},{id:'apex',count:24},{id:'rosso',count:39},{id,count:3}]});
  assert.deepEqual(recibo.desbloqueos,[id,'apex']);
  assert.deepEqual(estado.cards,{fairwind:6,apex:4,rosso:39});
});

test('Los premios directos conservan el saldo y no se pagan dos veces',()=>{
  const p={clave:'copa-bosque',coches:[id],cartas:[{id,count:2}],credits:150,gems:2};
  const n=resolverPremio({cards:{[id]:9}},p);
  assert.equal(n.estado.cards[id],11);
  const recarga=JSON.parse(JSON.stringify(n.estado));
  const repeticion=resolverPremio(recarga,p);
  assert.equal(repeticion.recibo.repetido,true);assert.deepEqual(repeticion.estado,n.estado);
  const previo={claims:{'copa-bosque':true},owned:[id]};
  assert.deepEqual(resolverPremio(previo,p).estado,previo);
});

test('Un premio distinto que coincide con coche en propiedad se convierte una vez en cartas del modelo',()=>{
  const s=base({cards:{[id]:7}});
  const p={clave:'club:primera',coches:[id]};
  const {estado,recibo}=resolverPremio(s,p);
  assert.deepEqual(recibo.duplicados,[id]);assert.equal(estado.cards[id],17);assert.deepEqual(estado.owned,[id]);
  assert.equal(resolverPremio(estado,p).estado.cards[id],17);
});

test('La migración conserva trofeos, contratos, piezas y coches previos y liquida todas las cartas completas',()=>{
  const s={owned:[id],levels:{[id]:3},cards:{[id]:90,apex:23,rosso:40,borough:9},
    claims:{'trophy-club':true,'contract-borough':true},earnedTrophyCars:{forest:'willy'},
    credits:5,gems:1,xp:9,run:{vehicleId:id,eventId:'forest'},reserve:{special:14}};
  const n=migrar(s);
  assert.deepEqual(n.estado.cards,{fairwind:90,apex:3,rosso:0,borough:9});
  assert.deepEqual(n.estado.owned,[id,'apex','rosso']);
  assert.equal(n.estado.levels[id],3);
  for(const k of ['claims','earnedTrophyCars','credits','gems','xp','run','reserve'])assert.deepEqual(s[k],n.estado[k]);
  assert.deepEqual(migrar(n.estado).estado,n.estado);
  assert.equal(s.cards.apex,23);
  assert.equal(premio(n.estado,'aprobado',12).estado.cards[id],102);
});

test('La migración une los motores, respeta Slick heredado y conserva el alerón comprado y los recibos',()=>{
  const s={owned:[id],levels:{[id]:4},components:{[id]:{engine:{owned:2,grade:1},tires:{owned:2,grade:1}}}};
  const n=migrar(s,{[id]:{model:'s15',engine:3,wing:2,acquired:['tires=1','wing=1']}}).estado;
  assert.deepEqual(n.components[id].engine,{owned:3,grade:3});
  assert.equal(n.legacyEngines[id].principal.owned,2);
  assert.deepEqual(n.components[id].differential,{owned:2,grade:1});
  assert.equal(prepararPrueba(n,id,{surface:'asphalt'}).kit.tires,2);
  assert.equal(prepararPrueba(n,id,{surface:'asphalt',weather:'rain'}).kit.tires,1);
  assert.equal(prepararPrueba(n,id).kit.wing,2);
  assert.equal(cotizar(n,pedir('wing',1)).credits,0);
  assert.throws(()=>cotizar(n,pedir('wing',1,'estilo')),/canal/);
  assert.ok(!('engine' in prepararPrueba(n,id).kit));
  assert.throws(()=>migrar(s,{[id]:{model:'rosso'}}),/otro modelo/);
});

test('Las cantidades inválidas, IDs desconocidos y claves peligrosas no producen premios parciales',()=>{
  const s=base(),antes=structuredClone(s);
  for(const count of [-1,0.5,Infinity,NaN,Number.MAX_SAFE_INTEGER])assert.throws(()=>premio(s,'malo',count));
  assert.throws(()=>resolverPremio(s,{clave:'premio',coches:['apex','imposible']}));
  assert.throws(()=>resolverPremio(s,{clave:'premio',coches:['apex','apex']}));
  assert.throws(()=>premio(s,'__proto__',10));
  assert.deepEqual(antes,s);
});

test('El motor de bienvenida es gratuito una vez y conserva las 12 cartas del tutorial',()=>{
  const s=base({credits:700,cards:{[id]:12},welcome:{step:'upgrade',starter:id}});
  const n=instalar(s,'engine');
  assert.equal(n.credits,700);assert.equal(n.cards[id],12);assert.equal(n.welcome.step,'invite');
  const segunda=instalar(n,'engine',2);
  assert.equal(segunda.credits,400);assert.equal(segunda.cards[id],8);
  assert.throws(()=>instalar(n,'engine'),/Ya montada/);
});

test('Solo motor, transmisión y turbo usan cartas del mismo modelo además de CR',()=>{
  const s=base({cards:{[id]:0,borough:100}});
  for(const [pieza,cr,fichas] of [['engine',200,8],['gears',500,16],['turbo',110,2]]){
    const q=cotizar(s,pedir(pieza));
    assert.deepEqual([q.credits,q.cartas,q.gems],[cr,fichas,0]);
    assert.throws(()=>instalar(s,pieza),/cartas/);
    assert.throws(()=>instalar(base({credits:0}),pieza),/CR/);
    const n=instalar(base(),pieza);assert.equal(n.credits,50000-cr);assert.equal(n.cards[id],300-fichas);
  }
});

test('El resto de prestaciones se compra con CR incluso si no hay motor, transmisión ni cartas',()=>{
  let n=base({cards:{},gems:0});
  for(const [pieza,cr] of [['suspension',2800],['differential',1200],['exhaust',90],['wing',90],['rims',80],['bodykit',140],['brakes',70],['tires',60]]){
    const anterior=n;
    n=instalar(n,pieza);
    assert.equal(n.credits,anterior.credits-cr);assert.equal(n.gems,0);assert.deepEqual(n.cards,{});
  }
  assert.deepEqual(prepararPrueba(n,id).componentes,[0,0,1,1]);
  assert.equal(n.components[id].engine.owned,0);
  assert.throws(()=>instalar(n,'suspension',3),/anterior/);
});

test('No se cobra por remontar ni se habilita turbo en modelos incompatibles',()=>{
  const s=instalar(instalar(base(),'engine'),'engine',2);
  const n=instalar(instalar(s,'engine',0),'engine',2);
  assert.equal(n.credits,s.credits);assert.deepEqual(n.cards,s.cards);
  assert.throws(()=>cotizar(base({owned:['rosso']}),{id:'rosso',pieza:'turbo',valor:1}),/no admite/);
});

test('Los acabados solo usan gemas, el precio nuevo debe ser aprobado y el visual no da potencia',()=>{
  const s=base({cards:{},credits:0});
  const n=instalar(s,'neon');assert.equal(n.gems,90);
  assert.throws(()=>instalar(s,'skin','azul'),/pendiente/);
  const piel=equipar(s,pedir('skin','azul'),{skin:3}).estado; // Tarifa de prueba inyectada, sin tarifa real.
  assert.equal(piel.gems,97);assert.equal(piel.credits,0);
  assert.throws(()=>equipar(s,pedir('wing',3,'estilo'),{wing:5}),/canal/);
  assert.equal(prepararPrueba(piel,id).kit.wing,undefined);
  assert.throws(()=>instalar(piel,'wing',3),/CR/);
  assert.throws(()=>instalar(s,'gears',1,'estilo'),/canal/);
});

test('Los bonos Tuning nuevos no saltan el coste de turbo y los vales antiguos se respetan una vez',()=>{
  const n=base({cards:{}});n.packItems={turbo:true};
  assert.throws(()=>instalar(n,'turbo'),/cartas/);
  assert.throws(()=>instalar(n,'turbo',1,'estilo'),/canal/);
  assert.equal(prepararPrueba(n,id).kit.turbo,undefined);
  const antiguo=base({cards:{},packItems:{turbo:true}});
  const canje=instalar(antiguo,'turbo',2);
  assert.equal(canje.credits,antiguo.credits);assert.throws(()=>instalar(canje,'turbo',3),/cartas/);
});

test('El montaje automático solo usa compuestos propios, nunca cambia la cartera ni el kit guardado',()=>{
  const s=cubiertas(),antes=structuredClone(s);
  const monta=p=>prepararPrueba(s,id,p).kit.tires;
  assert.equal(monta({surface:'asphalt'}),2);
  assert.equal(monta({surface:'asphalt',weather:'rain'}),1);
  assert.equal(monta({surface:'asphalt',stage:'sand'}),3);
  assert.equal(monta({stage:'snow'}),3);
  assert.equal(monta({surface:'dirt',weather:'rain'}),3);
  assert.equal(monta({tramos:[{surface:'asphalt',peso:1},{surface:'mud',peso:8}]}),3);
  assert.equal(monta({surface:'mud',manual:2}),2);
  assert.equal(monta({surface:'mud',manual:0}),0);
  assert.equal(monta({surface:'mud'}),3);
  assert.equal(monta({surface:'track'}),3);
  assert.deepEqual(s,antes);
  const sin=base({packItems:{tires:true}});
  assert.equal(prepararPrueba(sin,id,{surface:'dirt',manual:3}).kit.tires,0);
  assert.ok(sin.packItems.tires);
});

test('Los reglamentos limitan el montaje y los préstamos permanecen de serie',()=>{
  const s=instalar(instalar(instalar(instalar(cubiertas(),'engine'),'engine',2),'gears'),'turbo',3);
  for(const p of [{cap:1},{loan:true},{serie:true},{qualifying:true},{mode:'practice'}]){
    assert.deepEqual(prepararPrueba(s,id,p),{componentes:[0,0,0,0],kit:{tires:0},origen:'serie'});
  }
  assert.deepEqual(prepararPrueba(s,id,{cap:2,surface:'gravel'}),{componentes:[1,0,0,0],kit:{turbo:1,tires:3},origen:'automático'});
  assert.equal(prepararPrueba(s,id,{cap:5}).kit.turbo,3);
  assert.throws(()=>prepararPrueba(s,id,{cap:8}),/inválido/);
});

test('Inicio evita recomendaciones que no se pueden pagar o aplicar en la siguiente carrera',()=>{
  const s=base();
  assert.equal(mejoraEnInicio(s,pedir('engine'),{cap:2}),true);
  for(const p of [{cap:1},{loan:true},{vehicleId:'apex'}])assert.equal(mejoraEnInicio(s,pedir('engine'),p),false);
  assert.equal(mejoraEnInicio(s,pedir('suspension'),{cap:3}),false);
  assert.equal(mejoraEnInicio(s,pedir('tires',3),{surface:'asphalt'}),false);
  assert.equal(mejoraEnInicio(s,pedir('tires',3),{surface:'dirt'}),true);
  // 12 tramos secos × (−5) y 5 de tierra × (+12) empatan con el neumático de serie.
  assert.equal(mejoraEnInicio(s,pedir('tires',3),{tramos:[{surface:'asphalt',peso:12},{surface:'dirt',peso:5}]}),false);
  assert.equal(mejoraEnInicio(base({campaign:{attempt:{vehicleId:id}}}),pedir('tires',3),{surface:'dirt'}),false);
  assert.equal(mejoraEnInicio(base({campaign:{slots:{cup:{vehicleId:id,loan:true}}}}),pedir('engine'),{cap:2}),true);
  assert.equal(mejoraEnInicio(base({cards:{}}),pedir('engine')),false);
  assert.equal(mejoraEnInicio(base({activeRuns:{cup:{vehicleId:id}}}),pedir('engine')),false);
  assert.equal(mejoraEnInicio(s,pedir('neon')),false);
});

test('Reconciliación de todas las variantes del catálogo con compras efectivas',()=>{
  let inicial=0,final=0,desbloqueo=0;
  for(const [id,v] of Object.entries(CATALOGO)){
    desbloqueo+=v.cartas;
    let s=migrar({owned:[id],cards:{},credits:1e6}).estado;
    const n=cartasUtiles(s,id);
    assert.equal(n,v.turbo?60:48);inicial+=n;
    s.cards[id]=n;
    for(const pieza of ['engine','gears','differential','suspension','bodykit','rims','exhaust','brakes','wing','tires',...(v.turbo?['turbo']:[])])
      for(const valor of [1,2,3])s=equipar(s,{id,pieza,valor}).estado;
    assert.equal(s.cards[id],0);
    assert.equal(cartasUtiles(s,id),0);
    final+=n-s.cards[id];
  }
  assert.deepEqual([inicial,final,desbloqueo],[5556,5556,2360]);
});

test('Cada pieza tiene una sola sección en todos los coches, sin excepciones para alerón, kit o llantas',()=>{
  for(const id of Object.keys(CATALOGO)){
    const s=base({owned:[id]}),{rendimiento,estilo}=secciones(id),todo=[...rendimiento,...estilo];
    assert.equal(todo.length,new Set(todo).size);
    assert.equal(todo.filter(p=>p==='engine').length,1);
    assert.equal(rendimiento.includes('turbo'),CATALOGO[id].turbo);
    for(const key of ['wing','rims','bodykit','exhaust','engine','gears','tires','differential','suspension','brakes'])
      assert.ok(rendimiento.includes(key));
    for(const pieza of todo){
      const pago=apartado(pieza);
      const incorrecto=pago==='estilo'?'rendimiento':'estilo';
      assert.throws(()=>cotizar(s,{id,pieza,valor:1,canal:incorrecto}),/canal/);
      const q=cotizar(s,{id,pieza,valor:1,canal:pago},{[pieza]:1});
      if(pago==='estilo')assert.deepEqual([q.credits,q.cartas,q.gems],[0,0,1]);
      else {assert.equal(q.gems,0);assert.ok(q.credits>0);assert.equal(q.cartas>0,['engine','gears','turbo'].includes(pieza));}
    }
  }
});

test('Ni el aura ni los datos heredados pueden reclasificar piezas de rendimiento',()=>{
  const estado={owned:[id],levels:{[id]:1},credits:50000,gems:30,carStyle:{[id]:{wing:true,rims:true,bodykit:true}}};
  assert.equal(aura(estado,id),0);
  let n=migrar(estado).estado;
  assert.deepEqual(n.carStyle[id],{});
  for(const pieza of ['wing','rims','bodykit','exhaust','tires'])n=instalar(n,pieza);
  assert.equal(aura(n,id),0);
  const p=prepararPrueba(n,id);
  n=instalar(n,'neon');
  assert.equal(aura(n,id),1);
  assert.deepEqual(prepararPrueba(n,id),p);
  n=instalar(n,'neon',0);
  assert.equal(aura(n,id),0);
  assert.equal(aura({carStyle:{[id]:{glass:true,glassOpacity:true,plate:true,plateStyle:true}}},id),2);
});

test('Los sobres solo incluyen elementos de su vía y nunca un turbo nuevo como extra',()=>{
  const tuning=ofertaSobre('tuning');
  assert.equal(tuning.currency,'credits');assert.equal(tuning.each,8);assert.deepEqual(tuning.extras,['wing']);
  assert.deepEqual(ofertaSobre('cosmetics').extras,['neon','flame']);
  for(const {id} of SOBRES){
    const o=ofertaSobre(id);
    if(o.currency==='gems')assert.equal(o.models,0);
    for(const k of o.extras??[]){
      assert.equal(apartado(k),o.currency==='gems'?'estilo':'rendimiento');
      assert.ok(!['turbo','engine','gears'].includes(k));
    }
  }
});
