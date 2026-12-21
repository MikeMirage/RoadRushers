// Vista sin escritura. Recibe league.state, currentTeam() y la instantánea pública de contrarreloj.
import catalogo from './catalogo.json' with {type:'json'};
import {rangoXp,calendario} from './campana.mjs';

const entero=n=>Number.isSafeInteger(n)&&n>=0;
const positivo=n=>entero(n)&&n>0;
const marca=n=>Number.isFinite(n)&&n>0&&n<=86400;
const texto=(s,limite=20)=>typeof s==='string'?Array.from(s.normalize('NFC')
  .replace(/[\p{Cc}\p{Cf}<>]/gu,'').trim().replace(/\s+/g,' ')).slice(0,limite).join(''):'';
const lugar=id=>Object.hasOwn(catalogo.rallies,id)?catalogo.rallies[id]:null;
const modelo=id=>Object.hasOwn(catalogo.modelos,id)?catalogo.modelos[id].name:null;
const sinMarca=()=>({estado:'Sin marca',puesto:null,tiempoMs:null,reto:null});
const evento=id=>calendario().find(e=>e.id===id)?.name??({
  welcome:'Copa de bienvenida',club:'Copa de iniciación',sport:'Copa Rally Sport',
  pro:'Rally Masters',quick:'Carrera libre'
})[id]??null;

const idEstable=value=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(value)?value:null;
function equipo(team){
  if(!team)return {id:null,nombre:'Independiente',escudo:null,clanId:null};
  // Solo la identidad visual. Sin delegar nombre, rango ni puntuación al equipo.
  const escudo={};
  for(const key of ['shape','symbol','letter','country']){
    const value=texto(team[key]);
    if(value)escudo[key]=value;
  }
  for(const key of ['primary','secondary','band']){
    if(typeof team[key]==='string'&&/^#[0-9a-f]{6}$/i.test(team[key]))escudo[key]=team[key];
  }
  return {id:idEstable(team.id),nombre:texto(team.name)||'Independiente',escudo:Object.keys(escudo).length?escudo:null,clanId:null};
}
function xpView(xp){
  const total=entero(xp)?xp:0;
  const nivel=catalogo.niveles.filter(x=>x<=total).length;
  const desde=catalogo.niveles[nivel-1],objetivo=catalogo.niveles[nivel]??null;
  return {total,nivel,desde,objetivo,faltan:objetivo===null?0:objetivo-total,
    progreso:objetivo===null?1:(total-desde)/(objetivo-desde)};
}
// Solo la fila propia que devuelve el servicio para la prueba visible.
// Las estimaciones contra IA, el índice de una fila y el puesto de una copa se excluyen.
function ranking(snapshot){
  const p=snapshot?.identity, challenge=snapshot?.selectedChallenge;
  const b=snapshot?.leaderboard,self=b?.self;
  if(snapshot?.connected!==true || !p?.playerId || p.expired || p.deletionPending ||
     !challenge?.challengeId || challenge.compatible!==true ||
     challenge.challengeId!==snapshot.selectedChallengeId || b?.challengeId!==challenge.challengeId ||
     self?.playerId!==p.playerId || !positivo(self.rank) || !positivo(self.timeMs) || !marca(self.timeMs/1000)){
    return sinMarca();
  }
  return {estado:'Contrarreloj oficial',puesto:self.rank,tiempoMs:self.timeMs,
    reto:texto(challenge.name,80)||challenge.challengeId};
}

function localTimes(s){
  const filas=[];
  for(const [contexto,r] of Object.entries(s.recordDetails??{})){
    if(!lugar(r?.trackId)||!marca(r?.time))continue;
    filas.push({contexto,trackId:r.trackId,circuito:lugar(r.trackId),coche:modelo(r.vehicleId),
      nivel:positivo(r.level)?r.level:null,segundos:r.time,origen:'Vuelta personal'});
  }
  for(const [contexto,r] of Object.entries(s.campaign?.trials??{})){
    if(!lugar(r?.trackId)||!modelo(r.vehicleId)||!marca(r.time))continue;
    filas.push({contexto,trackId:r.trackId,circuito:lugar(r.trackId),coche:modelo(r.vehicleId),
      nivel:1,segundos:r.time,origen:'Crono diario de serie'});
  }
  // Los guardados antiguos solo dan la pista. No se atribuye esa marca a un modelo.
  for(const [id,t] of Object.entries(s.records??{})){
    if(!lugar(id)||!marca(t)||filas.some(f=>f.trackId===id&&f.segundos===t))continue;
    filas.push({contexto:null,trackId:id,circuito:lugar(id),coche:null,nivel:null,
      segundos:t,origen:'Mejor vuelta local sin configuración'});
  }
  return filas.sort((a,b)=>a.circuito.localeCompare(b.circuito,'es')||a.segundos-b.segundos);
}
function results(s){
  const stats=s.stats??{};
  const torneos=[];
  for(const [id,r] of Object.entries(s.cups??{})){
    if(!positivo(r?.completions) || !positivo(r?.bestRank))continue;
    torneos.push({id,nombre:evento(id)??texto(id,50),finales:r.completions,mejorPuesto:r.bestRank,origen:'Anterior'});
  }
  const current=Array.isArray(s.campaign?.history)?s.campaign.history:[];
  for(const [id,n] of Object.entries(s.campaign?.completions??{})){
    if(!positivo(n)||!evento(id))continue;
    const ranks=current.filter(r=>r?.eventId===id&&positivo(r.rank)).map(r=>r.rank);
    const stored=s.campaign?.bestPositions?.[id];
    torneos.push({id,nombre:evento(id),finales:n,
      mejorPuesto:positivo(stored)?stored:ranks.length===n?Math.min(...ranks):null,origen:'Campaña'});
  }
  const recientes=current.filter(row=>lugar(row?.trackId)&&marca(row.time)).slice(-10).reverse()
    .map(r=>({circuito:lugar(r.trackId),coche:modelo(r.vehicleId),segundos:r.time,
      puesto:positivo(r.position)?r.position:null,puestoFinal:positivo(r.rank)?r.rank:null}));
  const medido=n=>entero(n)?n:null;
  return {carreras:medido(stats.races),victorias:medido(stats.wins),podios:medido(stats.podiums),
    vueltas:medido(stats.laps),pruebas:torneos,recientes};
}
function garaje(s){
  const ids=Array.isArray(s.owned)?[...new Set(s.owned.filter(id=>modelo(id)))]:[];
  return {enPropiedad:ids.length,total:Object.keys(catalogo.modelos).length,
    coches:ids.map(id=>({id,nombre:modelo(id),nivel:positivo(s.levels?.[id])?s.levels[id]:null,
      cartas:entero(s.cards?.[id])?s.cards[id]:null}))};
}
export function leerPerfil(estado={}, {escuderia,competicion,pilotoId}={}){
  const filas=localTimes(estado);
  return {
    piloto:{id:idEstable(pilotoId),nombre:texto(estado.name)||'Piloto'},
    garaje:garaje(estado),
    escuderia:equipo(escuderia),
    experiencia:xpView(estado.xp),
    rango:rangoXp(estado.xp),
    resultados:results(estado),
    marcas:{estado:filas.length?'Marcas locales':'Sin marca',filas},
    clasificacion:ranking(competicion)
  };
}
