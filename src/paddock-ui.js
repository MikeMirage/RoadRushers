import {emblem} from './club-motion.js';
import {clubIcon} from './club-ui.js';
import {driverHeader} from './driver-home.js';
import {season,rewards,pack,cardPacks,packPool} from './season.js';
import {mechanicalArt} from './garage-card-art.js';
import {workshopThumb} from './workshop-thumbs.js';
import {modelName} from './driver-journey.js';

const base=import.meta.env?.BASE_URL??'/';
function news(league){
  const {invitation:e}=league.calendar();
  return `<div class="pad-title"><h1>Eventos</h1><button data-journey-nav="modes">Modos ${clubIcon('caret-right')}</button></div>
    <button class="pad-race" data-daily-race="${e.day}">
      <img src="${base}assets/prl/courses/${e.trackId}.webp" alt="">
      <span>${e.completed?'Completado':'Solo hoy · +'+e.bonus+' CR'}</span>
      <strong>${e.title}</strong><small>${e.track} · 1 vuelta</small>
      <b>${e.completed?'Repetir gratis':'Correr gratis'} »</b>
    </button>
    <h2>Juego libre</h2>
    <button class="pad-sprint" data-league-quick><span><strong>Carrera rápida</strong><small>Gratis · 3 rivales IA</small></span>${clubIcon('arrow-right')}</button>
    <button class="pad-sprint practice" data-league-practice><span><strong>Entrenamiento</strong><small>Elige coche y circuito</small></span>${clubIcon('arrow-right')}</button>`;
}
const lock='<svg aria-hidden="true" width="18" height="20" viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="8" width="14" height="10" rx="2"/><path d="M5 8V6a4 4 0 018 0v2M9 11v4"/></svg>';
function pass(league){
  const current=season(league.state,league.today());
  const next=rewards.find(r=>r.races>current.races);
  const max=rewards.at(-1).races,progress=Math.min(max,current.races);
  const remaining=next?next.races-progress:0;
  const marker=`<li class="pass-here" aria-current="step"><b>↑ Estás aquí · ${progress} ${progress===1?'carrera':'carreras'}</b></li>`;
  const rows=rewards.map(({races,cr,cards,turbo,gems},i)=>{
    const done=current.claimed.includes(i),ready=current.races>=races;
    const status=done?'Recogido':ready?'Recoger':'Bloqueado';
    return `<li class="${ready?'reached':''} ${next?.races===races?'next':''}">
      <button data-pass-claim="${i}" data-season="${current.id}" ${!ready||done?'disabled':''}>
        ${emblem(done?'check':cr?'coin':'card',36)}<strong>${cr?cr+' CR':cards+' cartas'}</strong>
        ${cards?'<small>Badlands R</small>':''}
        ${gems?`<small class="gem-reward"><i class="lilac-gem"></i> +${gems} gemas</small>`:''}<b>${status}</b>
      </button>
      <span aria-label="${races} carreras">${races}</span>
      <div>${lock}<strong>${turbo} CR</strong><small>Bloqueado</small></div>
    </li>${next?.races===races?marker:''}`;
  }).reverse().join('');
  return `<div class="pad-title"><h1>Season Pass</h1><small>Quedan ${current.days} d</small></div>
    <button class="pass-top" data-pass-center aria-label="Volver a mi progreso">
      <strong>${progress} / ${max} carreras</strong>
      <small>${next?remaining===1?'Falta 1 para el premio':'Faltan '+remaining+' para el premio':'Temporada completada'}</small>
      <progress aria-label="Carreras con premios" max="${max}" value="${progress}"></progress>
    </button>
    <div class="pass-label"><strong>Gratis<small>Activo</small></strong><strong>${lock} Turbo Pass<small>Próximamente</small></strong></div>
    <ol class="pass-road" aria-label="Ruta de premios por carreras completadas">${next?'':marker}${rows}</ol>`;
}
export function positionPass(road,offset){
  if(!road?.isConnected)return;
  const marker=road.querySelector('[aria-current=step]');
  road.scrollTop=offset??(marker.offsetTop+marker.offsetHeight/2-road.clientHeight*.55);
}

function packArt(p){
  const sample=['coda','bambino','borough','kafer'][cardPacks.indexOf(p)];
  return `<span class="foil" aria-hidden="true"><i>PRL</i><img alt="" src="${workshopThumb(sample,'meta')}"></span>`;
}
export function packSelection(league,id,receipt){
  const p=cardPacks.find(a=>a.id===id);
  if(receipt)return `<div class="pack-open ${p.id}" role="status"><strong>+${p.each*p.models} cartas</strong>
    ${receipt.cards.map(({id,count})=>`<div><img src="${workshopThumb(id,'meta')}" alt="">${modelName(id)}<b>+${count}</b></div>`).join('')}
    <button data-show-pack="">Listo</button></div>`;
  if(p){
    const pool=packPool(league,p);
    return `<div class="pack-open ${id}">${packArt(p)}<strong>Pack ${p.name}</strong>
      <p>${p.each} cartas por coche · ${p.models} ${p.models===1?'coche':'coches distintos'}</p>
      <small>Sorteo entre ${pool.length} coches disponibles. Todos tienen la misma probabilidad.</small>
      <button data-buy-pack="${p.id}" data-revision="${league.state.revision}">Comprar · ${p.cost} CR</button>
      <button data-show-pack="">Cancelar</button></div>`;
  }
  return `<div class="pack-list">${cardPacks.map(p=>{
    const full=packPool(league,p).length<p.models,short=p.cost-league.state.credits;
    return `<button class="${p.id}" data-show-pack="${p.id}" ${full||short>0?'disabled':''}>
      <strong>${p.name}</strong>${packArt(p)}<b>${p.models*p.each} cartas</b>
      <small>${p.models===1?'1 coche aleatorio':p.models+' coches · '+p.each+' por coche'}</small>
      <span>${emblem('coin',17)} ${p.cost} CR</span>
      ${full||short>0?`<small>${full?'Sin coches suficientes':'Faltan '+short+' CR'}</small>`:''}</button>`;
  }).join('')}</div>`;
}
function store(league){
  const s=league.state,day=league.today(),sold=s.packDay>=day;
  const full=league.level('coda')>=5;
  return `<div class="pad-title"><h1>Tienda</h1><small>Cartas aleatorias de coches</small></div>
    <div data-pack-panel>${packSelection(league)}</div>
    <h2>Oferta diaria</h2>
    <div class="store-pack"><img src="${workshopThumb('coda','meta')}" alt="">
      <small>Pack diario · Badlands R</small><strong>+${pack.cards} cartas</strong>
      <button data-pack="${day}" ${full||sold||s.credits<pack.cost?'disabled':''}>${full?'Taller completo':sold?'Comprado':s.credits<pack.cost?'Faltan '+(pack.cost-s.credits)+' CR':'Comprar · '+pack.cost+' CR'}</button>
    </div>
    <h2>Para tu coche</h2><p class="gem-hint"><i class="lilac-gem"></i> Gana gemas en el Pass gratis para neones y llamaradas.</p>
    <div class="store-grid">
      <button data-shop-link="parts"><span class="parts-preview">${['engine','gears','tires','suspension'].map((key,i)=>mechanicalArt(key,i)).join('')}</span><strong>Piezas</strong><small>Ver mejoras</small></button>
      <button data-shop-link="skin"><img src="${workshopThumb('kafer','meta')}" alt=""><strong>Skins</strong><small>Probar vinilos</small></button>
    </div>
    <h2>Próximamente</h2>
    <div class="store-grid paid"><div>${emblem('coin',48)}<strong>Créditos</strong><small>Pack de CR</small></div>
    <div>${emblem('bolt',48)}<strong>Turbo Pass</strong><small>Premios extra</small></div></div>`;
}
export function paddock(league,view){
  const body=view==='pass'?pass(league):view==='store'?store(league):news(league);
  return `<section id="playground-form" class="journey-home" data-journey-content data-journey-view="${view}">
    ${driverHeader(league)}<div class="paddock">${body}</div></section>`;
}
