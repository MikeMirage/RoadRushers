// Candidato PRL. Lógica pura para probar antes de conectarla al guardado y a la física.
// El integrador verifica el origen del premio y persiste el resultado en una transacción.
import { CATALOGO, TARIFAS, TALLER, GEMAS, COMPUESTOS, SOBRES } from './catalogo.mjs';
export { CATALOGO, COMPUESTOS };

const mecanica=['engine','gears','differential','suspension'];
const rendimiento=[...mecanica,...Object.keys(TALLER).filter(k=>!mecanica.includes(k))];
const apariencia=['skin','color','secondary','glass','rimColor','glassOpacity','neon','flame','plate','plateStyle','label','lettering','wrap'];
// Fuente única de navegación, precios, elegibilidad para aura y validación de sobres.
export function apartado(pieza){
  exigir(rendimiento.includes(pieza)!==apariencia.includes(pieza),'Pieza desconocida o repetida');
  return rendimiento.includes(pieza)?'rendimiento':'estilo';
}
export function secciones(id){
  const v=modelo(id);
  return {rendimiento:rendimiento.filter(k=>k!=='turbo'||v.turbo),estilo:[...apariencia]};
}
const familia=k=>({plate:'plateStyle',label:'lettering',glassOpacity:'glass',wrap:'skin'})[k]??k;
export function aura(s,id){
  const flags=s.carStyle?.[id]??{};
  return Math.min(5,new Set(apariencia.filter(k=>flags[k]===true).map(familia)).size);
}
export function ofertaSobre(id){
  const o=SOBRES.find(x=>x.id===id);
  exigir(o,'Sobre desconocido');
  const visual=o.currency==='gems';
  exigir(!visual||(!o.models&&!o.each),'Las gemas no compran cartas');
  for(const pieza of o.extras??[]){
    exigir((apartado(pieza)==='estilo')===visual,'Sobre con monedas mezcladas');
    exigir(!propio(fichas,pieza),'El sobre no puede regalar una mejora clave');
  }
  return {...structuredClone(o),currency:visual?'gems':'credits'};
}
const fichas={engine:[0,8,4,8],gears:[0,16,4,8],turbo:[0,2,4,6]};
const propio=(obj,k)=>Object.hasOwn(obj??{},k);
const exigir=(ok,mensaje)=>{if(!ok)throw Error(mensaje);};
function natural(x){
  exigir(Number.isSafeInteger(x)&&x>=0,'Cantidad inválida');
  return x;
}
function modelo(id,catalogo=CATALOGO){
  exigir(typeof id==='string'&&propio(catalogo,id),'Coche desconocido');
  const v=catalogo[id];
  exigir(natural(v.cartas)>0,'Umbral de cartas inválido');
  return v;
}
function copia(estado){
  const s=structuredClone(estado);
  s.owned=[...new Set(s.owned??[])];
  for(const k of ['cards','levels','components','equipment','garageClaims','garageKits','garageStyle'])s[k]??={};
  s.credits=natural(s.credits??0);s.gems=natural(s.gems??0);
  return s;
}
function recibo(clave){
  return {clave,repetido:false,desbloqueos:[],cartas:[],duplicados:[],credits:0,gems:0};
}
function entregar(s,id,r){
  exigir(!s.owned.includes(id),'Coche ya obtenido');
  s.owned.push(id);
  s.levels[id]??=1;
  r.desbloqueos.push(id);
}
function acreditar(s,id,count,r,catalogo){
  const {cartas}=modelo(id,catalogo);
  const saldo=natural(natural(s.cards[id]??0)+natural(count));
  if(count)r.cartas.push({id,count});
  const nuevo=!s.owned.includes(id)&&saldo>=cartas;
  if(nuevo)entregar(s,id,r);
  s.cards[id]=nuevo?saldo-cartas:saldo;
}

// La clave es la del derecho a cobro, no la del clic, la pantalla ni la vuelta.
// Los regalos de coche se procesan primero. Una carta sobrante sigue siendo del mismo modelo.
export function resolverPremio(estado,{clave,cartas=[],coches=[],credits=0,gems=0},catalogo=CATALOGO){
  exigir(typeof clave==='string'&&clave.trim()&&!propio(Object.prototype,clave),'Falta clave de premio');
  const r=recibo(clave);
  if(propio(estado.garageClaims,clave)||estado.claims?.[clave]===true){
    r.repetido=true;
    return {estado,recibo:r};
  }
  exigir(Array.isArray(cartas)&&Array.isArray(coches)&&new Set(coches).size===coches.length,'Premio inválido');
  const s=copia(estado);
  for(const id of coches){
    const v=modelo(id,catalogo);
    if(s.owned.includes(id)){
      r.duplicados.push(id);
      acreditar(s,id,v.cartas,r,catalogo);
    }else entregar(s,id,r);
  }
  for(const {id,count} of cartas)acreditar(s,id,count,r,catalogo);
  s.credits=natural(s.credits+natural(credits));s.gems=natural(s.gems+natural(gems));
  Object.assign(r,{credits,gems});
  s.garageClaims[clave]=true;
  return {estado:s,recibo:r};
}

// Partidas ya normalizadas por migrateCollection y clean. El adaptador entrega las fichas
// validadas de taller por ID de guardado, incluyendo acquired y el montaje actual.
export function migrar(estado,taller={}){
  const r=recibo('garaje-v3');
  if(estado.garageVersion>=3){r.repetido=true;return {estado,recibo:r};}
  const s=copia(estado);
  for(const id of Object.keys(CATALOGO)){
    if((s.cards[id]??0)>0)acreditar(s,id,0,r,CATALOGO);
  }
  for(const id of s.owned){
    const v=modelo(id),k=taller[id]??{},c=s.components[id]??={};
    exigir(!k.model||k.model===v.modelo,'Fichero de taller de otro modelo');
    const piezas=new Set([...(s.equipment[id]??[]),...(k.acquired??[]),...(s.finishes?.[id]??[])]);
    const kit=s.garageKits[id]??={};
    const estilo=s.garageStyle[id]??={};
    for(const key of [...Object.keys(TALLER),...apariencia]){
      const valor=k[key];
      if(valor===undefined||valor===null||valor===''||valor===0)continue;
      if(key!=='plate'&&key!=='label')piezas.add(key+'='+valor);
      if(apariencia.includes(key))estilo[key]=valor;
      if(propio(TALLER,key)&&key!=='engine')kit[key]=valor;
    }
    if(c.tires?.owned>=2)piezas.add('tires=2');
    for(const key of rendimiento){
      if(s.carStyle?.[id])delete s.carStyle[id][key];
      if(s.styleDefaults?.[id])delete s.styleDefaults[id][key];
    }
    for(const [i,key] of mecanica.entries()){
      const viejo=c[key]??(key==='differential'?c.tires:null);
      const owned=Math.max(viejo?.owned??0,(s.levels[id]??1)>=i+2?1:0);
      c[key]={owned,grade:Math.min(viejo?.grade??owned,owned)};
    }
    // Los dos motores convergen en una única mejora. Los recibos históricos no se borran.
    // Guardar ambos derechos originales permite garantizar el rendimiento histórico al integrar.
    const gradoKit=Math.max(0,...[1,2,3].filter(g=>piezas.has('engine='+g)));
    if(gradoKit){
      s.legacyEngines??={};
      s.legacyEngines[id]={principal:{...c.engine},taller:{owned:gradoKit,grade:k.engine??0}};
      c.engine.owned=Math.max(c.engine.owned,gradoKit);
      c.engine.grade=Math.max(c.engine.grade,k.engine??0);
    }
    s.equipment[id]=[...piezas];
  }
  // Una concesión anterior ya pagada sigue siendo canjeable una vez.
  if(s.packItems?.turbo===true)s.turboLegado=true;
  s.garageVersion=3;
  return {estado:s,recibo:r};
}

const esPropio=(s,id,token)=>s.equipment?.[id]?.includes(token)===true;
const gradoActual=(s,id,key)=>s.components?.[id]?.[key]??{owned:0,grade:0};
const regaloMotor=(s,id)=>s.welcome?.step==='upgrade'&&s.welcome.starter===id&&!gradoActual(s,id,'engine').owned;
export function cartasUtiles(s,id){
  const v=modelo(id);
  let total=s.owned.includes(id)?0:v.cartas;
  for(const key of ['engine','gears']){
    const hasta=gradoActual(s,id,key).owned;
    total+=fichas[key].slice(hasta+1).reduce((a,b)=>a+b,0);
  }
  if(regaloMotor(s,id))total-=fichas.engine[1];
  if(v.turbo)for(const g of [1,2,3])if(!esPropio(s,id,'turbo='+g))total+=fichas.turbo[g];
  return Math.max(0,total-(s.cards?.[id]??0));
}

function ocupado(s,id){
  const w=s.welcome;
  if(w?.paid&&['open1','open2','open3'].includes(w.step)&&w.starter===id)return true;
  return [s.run,s.pending,s.campaign?.attempt,...Object.values(s.activeRuns??{}),
    ...Object.values(s.campaign?.slots??{})].some(x=>x?.vehicleId===id&&!x.loan);
}
const estilosTexto=['label','plate'];
export function cotizar(s,{id,pieza,valor,canal},tarifasGemas=GEMAS){
  const v=modelo(id);
  exigir(s.owned?.includes(id),'Consigue el coche primero');
  const categoria=apartado(pieza),visual=categoria==='estilo';
  exigir(canal==null||canal===categoria,'Pieza inválida para este canal');
  const indice=mecanica.indexOf(pieza);
  if(pieza==='turbo')exigir(v.turbo,'Este modelo no admite turbo');
  if(!visual)exigir(Number.isInteger(valor)&&valor>=0&&valor<=3,'Variante inválida');
  else exigir(typeof valor==='string'&&valor.length>0||Number.isFinite(valor)&&valor>=0,'Acabado inválido');
  const token=pieza+'='+valor;
  const instalada=visual?s.garageStyle?.[id]?.[pieza]??0:indice>=0?gradoActual(s,id,pieza).grade:s.garageKits?.[id]?.[pieza]??0;
  const previo=indice>=0&&!visual?gradoActual(s,id,pieza).owned:0;
  const propia=valor===instalada||valor===0||(indice>=0&&!visual?valor<=previo:esPropio(s,id,token));
  const bienvenida=!visual&&pieza==='engine'&&valor===1&&regaloMotor(s,id);
  const valeAntiguo=!visual&&pieza==='turbo'&&s.turboLegado===true;
  const incluido=!propia&&!bienvenida&&(valeAntiguo||s.packItems?.[pieza]===true&&
    ['neon','flame','wing'].includes(pieza));
  let credits=0,gems=0,cartas=0;
  if(!propia&&!bienvenida&&!incluido){
    if(visual){
      // Nunca aplicar el antiguo precio en CR como una cantidad de gemas.
      gems=propio(tarifasGemas,pieza)?natural(tarifasGemas[pieza]):null;
      exigir(gems==null||gems>0,'Tarifa de gemas inválida');
    }else{
      credits=indice>=0?Math.round(TARIFAS[v.grupo][indice]*[0,1,1.5,2][valor]):TALLER[pieza];
      cartas=fichas[pieza]?.[valor]??0;
    }
  }
  const motivo=valor===instalada?'Ya montada'
    :!visual&&[s.pending,s.campaign?.attempt].some(a=>a?.vehicleId===id&&!a.loan)?'Carrera en curso'
    :!visual&&pieza!=='tires'&&ocupado(s,id)?'Coche inscrito'
    :!visual&&indice>=0&&valor>previo+1?'Falta el grado anterior de esta pieza'
    :gems===null?'Tarifa en gemas pendiente'
    :(s.cards?.[id]??0)<cartas?'Faltan cartas de este coche'
    :(s.credits??0)<credits?'Faltan CR'
    :(s.gems??0)<gems?'Faltan gemas':'';
  return {id,pieza,valor,visual,propia,token,credits,gems,cartas,incluido,bienvenida,motivo,disponible:!motivo};
}

// Vuelve a cotizar en el estado vigente. La caja del juego debe mantener su control de revisión.
export function equipar(estado,peticion,tarifasGemas=GEMAS){
  const q=cotizar(estado,peticion,tarifasGemas);
  exigir(q.disponible,q.motivo);
  const s=copia(estado),{id,pieza,valor,visual}=q;
  s.credits-=q.credits;s.gems-=q.gems;
  if(q.cartas)s.cards[id]-=q.cartas;
  if(q.incluido){
    if(pieza==='turbo')s.turboLegado=false;
    if(s.packItems)delete s.packItems[pieza];
  }
  if(!visual&&mecanica.includes(pieza)){
    const c=s.components[id]??={};
    c[pieza]={owned:Math.max(gradoActual(s,id,pieza).owned,valor),grade:valor};
    // El nivel antiguo es una proyección. La fuente de verdad son las piezas.
    s.levels[id]=Math.max(s.levels[id]??1,1+mecanica.filter(k=>c[k]?.owned).length);
    if(q.bienvenida)s.welcome.step='invite';
  }else{
    if(valor&&!estilosTexto.includes(pieza))s.equipment[id]=[...new Set([...(s.equipment[id]??[]),q.token])];
    const canal=visual?s.garageStyle:s.garageKits;
    if(visual){
      const defaults=(s.styleDefaults??={})[id]??={};
      if(!propio(defaults,pieza))defaults[pieza]=canal[id]?.[pieza]??0;
      const activos=(s.carStyle??={})[id]??={};
      const actual={...(canal[id]??{}),[pieza]:valor},grupo=familia(pieza);
      activos[grupo]=apariencia.some(k=>familia(k)===grupo&&propio(defaults,k)&&(actual[k]??0)!==defaults[k]);
    }
    (canal[id]??={})[pieza]=valor;
  }
  if(!visual&&q.credits&&s.firstWeek&&!s.firstWeek.best)s.firstWeek.testCar=id;
  return {estado:s,recibo:q};
}

function suelo(tramo){
  const {surface,stage,weather}=tramo;
  if(['sand','snow','mud'].includes(stage)||weather==='snow'||['dirt','sand','snow','mud','gravel','ice'].includes(surface))return 'loose';
  if(surface==='asphalt')return weather==='rain'||tramo.wet?'wet':'dry';
  return null;
}
function puntosNeumaticos(p){
  const tramos=p.tramos??[p];
  exigir(Array.isArray(tramos),'Perfil de terreno inválido');
  const utilizables=tramos.map(t=>({suelo:suelo(t),peso:t.peso??1}));
  for(const t of utilizables)exigir(Number.isFinite(t.peso)&&t.peso>=0,'Peso inválido');
  if(utilizables.some(t=>t.peso&&!t.suelo)||!utilizables.some(t=>t.peso>0))
    return null;
  return i=>utilizables.reduce((a,t)=>a+(t.peso?COMPUESTOS[i][t.suelo]*t.peso:0),0);
}
function neumaticos(s,id,p){
  const actual=s.garageKits?.[id]?.tires??0;
  const propios=[0,1,2,3].filter(i=>!i||esPropio(s,id,'tires='+i));
  if(propios.includes(p.manual))return {grado:p.manual,origen:'manual'};
  const puntos=puntosNeumaticos(p);
  if(!puntos)return {grado:propios.includes(actual)?actual:0,origen:'sin datos'};
  const orden=propios.sort((a,b)=>puntos(b)-puntos(a)||Number(b===actual)-Number(a===actual));
  return {grado:orden[0],origen:'automático'};
}

// Preparación efímera. El montaje en pantalla y el vehículo de pista leen el mismo resultado.
// p.tramos describe la prueba efectiva, p.manual es una decisión solo para esa prueba.
export function prepararPrueba(s,id,p={}){
  const v=modelo(id),cap=p.cap??5;
  exigir(Number.isInteger(cap)&&cap>=1&&cap<=5,'Tope de prueba inválido');
  if(!s.owned?.includes(id)||(p.vehicleId&&p.vehicleId!==id)||p.loan||p.serie||cap===1||p.qualifying||p.mode&&p.mode!=='race'&&p.eventId!=='quick'){
    return {componentes:[0,0,0,0],kit:{tires:0},origen:'serie'};
  }
  const {grado,origen}=neumaticos(s,id,p);
  const kit={tires:grado},original=s.garageKits?.[id]??{};
  for(const key of Object.keys(TALLER)){
    if(['engine','tires'].includes(key)||key==='turbo'&&!v.turbo)continue;
    const valor=original[key];
    if(valor&&esPropio(s,id,key+'='+valor))kit[key]=Math.min(valor,cap-1);
  }
  // El reglamento opera sobre la pieza, sin exigir comprar antes otra familia.
  const componentes=mecanica.map((key,i)=>Math.min(gradoActual(s,id,key).grade,
    cap===5?3:Math.max(0,cap-i-1)));
  return {componentes,kit,origen};
}

export function mejoraEnInicio(s,peticion,prueba={},tarifasGemas=GEMAS){
  const q=cotizar(s,peticion,tarifasGemas);
  if(q.visual||!q.disponible||q.propia)return false;
  const {id,pieza}=q;
  if(prueba.vehicleId&&prueba.vehicleId!==id)return false;
  const antes=prepararPrueba(s,id,prueba);
  const despues=prepararPrueba(equipar(s,peticion,tarifasGemas).estado,id,prueba);
  const i=mecanica.indexOf(pieza);
  if(i>=0)return despues.componentes[i]>antes.componentes[i];
  if(pieza==='tires'){
    const puntos=puntosNeumaticos(prueba);
    return despues.origen==='automático'&&puntos(despues.kit.tires)>puntos(antes.kit.tires);
  }
  if(['wing','bodykit','exhaust','rims','turbo','brakes'].includes(pieza))
    return (despues.kit[pieza]??0)>(antes.kit[pieza]??0);
  return false;
}
