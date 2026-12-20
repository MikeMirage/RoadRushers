import {emblem} from './club-motion.js';
import {clubIcon} from './club-ui.js';
import {driverHeader} from './driver-home.js';
import {season,rewards,pack} from './season.js';
import {cardArt,cardMetals} from './garage-card-art.js';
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
function pass(league){
  const current=season(league.state,league.today());
  const next=rewards.find(r=>r.races>current.races);
  const rows=rewards.map(({races,cr,cards,turbo},i)=>{
    const done=current.claimed.includes(i),ready=current.races>=races;
    const status=done?'Recogido':ready?'Recoger':'Bloqueado';
    return `<li class="${ready?'reached':''} ${next?.races===races?'next':''}">
      <button data-pass-claim="${i}" data-season="${current.id}" ${!ready||done?'disabled':''}>
        ${emblem(done?'check':cr?'coin':'card',36)}<strong>${cr?cr+' CR':cards+' cartas'}</strong>
        ${cards?'<small>Badlands R</small>':''}<b>${status}</b>
      </button>
      <span aria-label="${races} carreras">${races}</span>
      <div>${emblem('coin',36)}<strong>${turbo} CR</strong><small>Turbo</small></div>
    </li>`;
  }).join('');
  return `<div class="pad-title"><h1>Season Pass</h1><small>Quedan ${current.days} d</small></div>
    <div class="pass-top"><strong>${next?current.races+' / '+next.races+' carreras':'Temporada completada'}</strong>
      <progress max="${next?.races||rewards.at(-1).races}" value="${current.races}"></progress>
      <small>Cada carrera con premios suma una llegada.</small>
    </div>
    <div class="pass-label"><strong>Gratis</strong><strong>Turbo Pass<small>Próximamente</small></strong></div>
    <ol class="pass-road">${rows}</ol>`;
}
function store(league){
  const s=league.state,day=league.today(),sold=s.packDay>=day;
  const full=league.level('coda')>=5;
  return `<div class="pad-title"><h1>Tienda</h1><small>${modelName('coda')}</small></div>
    <div class="store-pack"><img src="${workshopThumb('coda','meta')}" alt="">
      <small>Pack diario · Badlands R</small><strong>+${pack.cards} cartas</strong>
      <button data-pack="${day}" ${full||sold||s.credits<pack.cost?'disabled':''}>${full?'Taller completo':sold?'Comprado':s.credits<pack.cost?'Faltan '+(pack.cost-s.credits)+' CR':'Comprar · '+pack.cost+' CR'}</button>
    </div>
    <h2>Para tu coche</h2>${cardMetals}
    <div class="store-grid">
      <button data-shop-link="parts">${cardArt('engine',3)}<strong>Piezas</strong><small>Ver mejoras</small></button>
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
