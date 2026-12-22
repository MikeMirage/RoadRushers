import { clubIcon } from './club-ui.js';
import { formatTime } from './physics.js';
import { SURFACES,WEATHER,PACES } from './config.js';
import { AI_LEVELS } from './race-driver.js';
import { centiseconds,estimatedStanding } from './results.js';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=value=>value==null?'—':formatTime(value);

const seconds=n=>(Math.abs(n)/100).toFixed(2)+' s';
const racerTime=(r,p)=>p.finishTime!=null?time(p.finishTime):r.clocksClosed?'Sin tiempo':'En pista';

// In the overhead view there is no replay strip. Name the opponent on
// the first screen, without waiting for a trailing rival to cross.
function finishTitle(r){
  if(r.context.mode!=='race')return 'Sesión finalizada.';
  if(!r.complete)return 'Carrera interrumpida.';
  const field=r.racers||[],me=field.find(p=>p.isPlayer),other=field.find(p=>!p.isPlayer);
  if(r.qualifying||!me||!other?.name||!r.position)return 'Carrera completada.';
  const name=esc(other.name);
  if(field.length===2){
    if(Number.isFinite(me.finishTime)&&me.finishTime===other.finishTime)return 'Empate con '+name;
    return r.position===1?'Ganas a '+name:'Gana '+name;
  }
  return r.position===1?'Ganas la carrera':'Gana '+name;
}

function rivalClock(r){
  const me=r.racers.findIndex(p=>p.isPlayer);
  if(me>=0&&r.racers.length>2){
    return [me-1,me+1].map(i=>{
      const p=r.racers[i];
      if(!p)return '';
      const gap=p.finishTime==null?null:centiseconds(p.finishTime)-centiseconds(r.totalTime);
      const label=gap===null?racerTime(r,p):gap===0?'Igualados':(gap>0?'+':'−')+seconds(gap);
      return `<div class="finish-gap"><span>P${i+1} · ${esc(p.name)}</span><small>${label}</small></div>`;
    }).join('');
  }
  const index=r.racers.findIndex(p=>!p.isPlayer);
  const p=r.racers[index];
  if(!p)return '';
  const gap=p.finishTime==null?null:centiseconds(p.finishTime)-centiseconds(r.totalTime);
  const margin=gap===null?'':gap===0?'Misma centésima':gap>0?'Ventaja de '+seconds(gap):'A '+seconds(gap)+' del líder';
  return `<span>P${index+1} · ${esc(p.name)}</span><b>${racerTime(r,p)}</b><small>${margin}</small>`;
}

function lapRecords(r){
  if(r.developerCourse||r.practiceSection||r.bestLap==null||!r.lapBests)return '';
  const row=(key,label)=>{
    const best=r.lapBests[key],prior=r.previousLaps?.[key];
    const delta=prior==null?null:centiseconds(r.bestLap)-centiseconds(prior);
    const status=delta===null?'Primera marca':delta<0?'Nuevo · −'+seconds(delta):delta===0?'Igualado':'+'+seconds(delta);
    return `<div${delta!=null&&delta<0?' class="record-beaten"':''}><span>${esc(label)}</span><b>${time(best)}</b><small>${status}</small></div>`;
  };
  return `<div class="finish-records" aria-label="Tus récords locales de vuelta">
    ${row('track','Tu récord de pista')}${row('car','Con este coche')}
  </div>`;
}

function lapStrip(r){
  if(r.lapTimes.length<2)return '';
  return `<div class="finish-laps" aria-label="Tiempos de vuelta">${r.lapTimes.map((lap,i)=>{
    const fast=centiseconds(lap)===centiseconds(r.bestLap);
    return `<div${fast?' class="fast-lap"':''}><span>V${i+1}${fast?' · Mejor':''}</span><b>${time(lap)}</b></div>`;
  }).join('')}</div>`;
}

// The championship order can differ from the finish order. For ties show
// the points only, leaving official tie breaks to the competition.
function pointsTable(r,full=false){
  if(!r.scores)return '';
  const sorted=[...r.racers].sort((a,b)=>r.scores[b.id]-r.scores[a.id]);
  const i=sorted.findIndex(p=>p.isPlayer);
  if(i<0)return '';
  const near=full?sorted:sorted.slice(Math.max(0,i-1),i+2);
  return `<div class="finish-points${full?' all':''}" aria-label="Puntos de la competición"><strong>General</strong>${near.map(p=>
    `<span${p.isPlayer?' class="mine"':''}>${p.isPlayer?'Tú':esc(p.name)} <b>${r.scores[p.id]} pts</b></span>`
  ).join('')}</div>`;
}

function finishTiming(r){
  const rival=r.context.mode==='race'&&r.racers?.some(p=>!p.isPlayer);
  const n=r.lapTimes.length;
  const label=r.practiceSection?'Tiempo de sector':r.context.track.pointToPoint?'Tiempo de tramo':
    n===1?'Total · Vuelta 1':`Total · ${n} vueltas`;
  return `<div class="finish-clocks">
    <div class="finish-mine"><span>${label}</span><strong aria-label="Tiempo total ${time(r.totalTime)}">${time(r.totalTime)}</strong></div>
    ${rival?`<div class="finish-rival" aria-live="polite">${rivalClock(r)}</div>`:''}
  </div>${lapStrip(r)}${lapRecords(r)}${pointsTable(r)}`;
}

// Only touch the clocks. Repainting the panel would restart its animation
// and steal focus from pause, details or the next race.
export function updateRivalClocks(host,r){
  const rival=host.querySelector('.finish-rival');
  if(rival)rival.innerHTML=rivalClock(r);
  for(const cell of host.querySelectorAll('[data-field-time]')){
    const p=r.racers[Number(cell.dataset.fieldTime)];
    if(p)cell.textContent=racerTime(r,p);
  }
}

function timesPanel(r){
  return `${lapRecords(r)}${pointsTable(r,true)}<table class="report-table" aria-label="Tus tiempos de vuelta"><thead><tr><th>VUELTA</th><th>TIEMPO</th><th>CON TU MEJOR</th></tr></thead><tbody>${r.lapTimes.map((lap,i)=>`<tr class="${centiseconds(lap)===centiseconds(r.bestLap)?'fast-lap':''}"><th>${String(i+1).padStart(2,'0')}${centiseconds(lap)===centiseconds(r.bestLap)?'<small>MEJOR</small>':''}</th><td>${time(lap)}</td><td>${centiseconds(lap)===centiseconds(r.bestLap)?'—':`+${((centiseconds(lap)-centiseconds(r.bestLap))/100).toFixed(2)} s`}</td></tr>`).join('')}</tbody></table>${!r.lapTimes.length?'<p class="report-note">No has completado ninguna vuelta. Completa una para registrar tu tiempo.</p>':''}${r.partialTime>.01?`<p class="report-note">Vuelta en curso: ${time(r.partialTime)} · No completada. Está incluida en el tiempo total.</p>`:''}${r.context.mode==='race'?'<p class="report-note">La vuelta 1 incluye la salida desde la parrilla.</p>':''}<p class="report-record-note">${r.saved?'Récords guardados en este navegador.':'Récords disponibles durante esta sesión; no se han podido guardar.'} El récord de pista incluye tus coches en condiciones equivalentes. El de coche incluye las mejoras del mismo modelo.</p>`;
}
function rankingPanel(r){
  const totalAvailable=r.context.mode==='race'&&r.complete,metric=totalAvailable?r.metric:'lap';
  const laps=r.context.laps||r.lapTimes.length;
  const controls=`<div class="report-ranking-heading"><h3>Referencias de pilotos IA</h3><span>PROVISIONAL · ESTIMACIÓN IA</span></div><p class="report-note">50 referencias ficticias calculadas con pilotos IA en pista libre. No hay resultados de jugadores reales ni conexión a un ranking online.</p><div class="report-metrics" role="group" aria-label="Métrica del ranking"><button data-results-metric="lap" aria-pressed="${metric==='lap'}">Mejor vuelta</button><button data-results-metric="total" ${totalAvailable?'':'disabled'} aria-pressed="${metric==='total'}">Carrera · ${laps} ${laps===1?'vuelta':'vueltas'}</button></div>`;
  if(r.leaderboard.status==='loading')return `${controls}<p class="report-ranking-status" role="status">Calculando referencias con la IA del juego…</p>`;
  if(r.leaderboard.status==='error')return `${controls}<p class="report-note" role="status">${esc(r.leaderboard.error)}</p><button class="report-reload" data-results-reload>Volver a calcular</button>`;
  const score=metric==='total'?r.personalTotal:r.personalBest,ranking=estimatedStanding(r.leaderboard.entries,metric,score);
  const row=e=>`<tr class="${e.isPlayer?'your-result':''}"><th>${e.rank}</th><td><strong>${esc(e.name)}</strong><small>${e.isPlayer?'TU RÉCORD LOCAL':'IA · FICTICIO'}</small></td><td>${time(e.time)}</td></tr>`;
  const field=[...ranking.rows];
  if(ranking.player&&!field.includes(ranking.player))field.push(ranking.player);
  const at=field.indexOf(ranking.player);
  const near=at<0?'':`<div class="finish-records near-ai" aria-label="Tiempos cercanos a tu récord">${field.slice(Math.max(0,at-1),at+2).map(p=>{
    const gap=centiseconds(p.time)-centiseconds(score);
    return `<div${p.isPlayer?' class="record-beaten"':''}><span>#${p.rank} · ${esc(p.name)}</span><b>${time(p.time)}</b><small>${p.isPlayer?'Tu marca':gap===0?'Igualados':(gap>0?'+':'−')+seconds(gap)}</small></div>`;
  }).join('')}</div>`;
  return `${controls}${ranking.player?`<div class="report-your-rank"><span>Tu récord frente a estas referencias</span><strong>#${ranking.player.rank}<small>${ranking.player.rank>50?'Fuera del top 50':'Top 50 provisional'}</small></strong><b>${time(score)}</b></div>`:'<p class="report-note">Completa una vuelta para situar tu tiempo entre las referencias.</p>'}${near}<table class="report-table report-top50" aria-label="Top 50 de pilotos IA"><thead><tr><th>POS.</th><th>PILOTO</th><th>${metric==='total'?'TOTAL':'VUELTA'}</th></tr></thead><tbody>${ranking.rows.map(row).join('')}</tbody></table>${ranking.player&&!ranking.rows.includes(ranking.player)?`<table class="report-table report-pinned" aria-label="Tu posición fuera del top 50"><tbody>${row(ranking.player)}</tbody></table>`:''}`;
}
function fieldIdentity(p){
  if(p.leagueName)return (p.isPlayer?'':'IA · ')+'Liga '+esc(p.leagueName);
  return p.isPlayer?'TÚ':'IA · '+esc(AI_LEVELS[p.level]?.name||'Club');
}
function fieldPanel(r){return `${pointsTable(r,true)}<p class="report-note">${r.qualifying?'Tiempos individuales · Salidas cada 15 s':`${r.complete?'Orden al cruzar tu meta.':'Orden al detener la sesión.'} Los tiempos se completan cuando cada rival llega a meta.`}</p><table class="report-table" aria-label="Clasificación de la carrera"><thead><tr><th>POS.</th><th>PILOTO</th><th>TOTAL</th></tr></thead><tbody>${r.racers.map((p,i)=>`<tr class="${p.isPlayer?'your-result':''}"><th>${i+1}</th><td><strong>${esc(p.name)}</strong><small>${fieldIdentity(p)}</small></td><td data-field-time="${i}">${racerTime(r,p)}</td></tr>`).join('')}</tbody></table>`;}


const icon=paths=>`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

export function rallySummary(r,retry,auto,paused){
  const {context:c,leagueReceipt:receipt}=r;
  const rank=c.mode==='race'&&r.position;
  const timed=!!r.lapTimes?.length&&!r.practiceSection&&(!r.developerCourse||rank);
  const title=r.practiceSection||r.developerCourse||c.track.name;
  const kicker=receipt?.welcome==='qualify'?'Sales en P'+receipt.startPosition:receipt?.qualifying?(receipt.qualified?'Corte superado':'Corte pendiente'):
    rank?'P'+rank+' / '+(r.racers.length||c.count):
    r.developerCourse||r.practiceSection?'Práctica':r.newLapRecord?'Nuevo récord':'Entrenamiento';
  const detail=!!rank||!r.developerCourse&&!r.practiceSection;
  const retryLabel=retry||(r.developerCourse?'Repetir tramo':r.practiceSection?'Repetir sector':rank?'Revancha':'Volver a probar');
  return `<div class="finish-tools">
      <span class="finish-caption">Repetición</span>
      <div class="finish-playback">
        ${detail?`<button type="button" data-result="details" aria-label="Ver detalles" title="Detalles">${icon('<path d="M5 20v-7m7 7V4m7 16V9" stroke-width="3.4"/>')}</button>`:''}
        ${auto?`<button type="button" data-result="toggle" aria-label="${paused?'Reanudar':'Pausar'} repetición" aria-pressed="${paused}">
          ${icon('<path class="hold" stroke-width="4" d="M8 6v12M16 6v12"/><path class="play" fill="currentColor" d="M6 4v16l13-8z"/>')}
        </button>`:''}
        <button type="button" data-result="replay" aria-label="Ver repetición completa" title="Ver repetición completa">
          ${icon('<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>')}
        </button>
      </div>
    </div>
    <div class="finish-rail">
      <div class="finish-mark${timed?' finish-timed':''}">
        <h2 tabindex="-1">${esc(title)}${timed?`<span class="finish-stat">${esc(kicker)}</span>`:''}</h2>
        ${timed?finishTiming(r):`<div class="finish-score">
          <strong aria-label="Tiempo total ${time(r.totalTime)}">${time(r.totalTime)}</strong>
          <span class="finish-stat">${esc(kicker)}</span>
        </div>`}
      </div>
      <div class="finish-actions">
        <button type="button" class="finish-exit" data-result="hub" aria-label="${r.freePractice?'Volver a Libre':r.developerCourse?'Salir y volver a Developer':'Salir del tramo'}">
          ${icon('<path d="M6 6l12 12M18 6 6 18" stroke-width="3"/>')}Salir
        </button>
        <button type="button" class="primary-button" data-result="retry">${esc(retryLabel)}</button>
      </div>
    </div>`;
}

function reportActions(label,exit){
  return `<div class="report-actions race-actions">
    <button type="button" class="finish-exit" data-result="hub" aria-label="${exit}">Salir</button>
    <button type="button" class="primary-button" data-result="retry">${label}</button>
  </div>`;
}

export function renderSessionResult(r,recorded=false){
  const back=recorded?`<button type="button" class="report-close" data-result="summary" aria-label="Volver al resumen">${icon('<path d="m15 5-7 7 7 7"/>')}</button>`:'';
  if(r.developerCourse&&r.racers?.length)return `<div class="report-header">${back}<div><span class="eyebrow">${r.qualifying?'CLASIFICATORIA':'CARRERA'} · ${esc(r.developerCourse)}</span><h2 tabindex="-1">P${r.position} / ${r.racers.length} · ${time(r.totalTime)}</h2></div></div>
    <div class="report-body" tabindex="0">${lapStrip(r)}${fieldPanel(r)}</div>${reportActions(r.qualifying?'Repetir clasificatoria':'Revancha','Salir a Developer')}`;
  if(r.practiceSection||r.developerCourse)return `<div class="report-header">${back}<div><span class="eyebrow">PRÁCTICA · ${esc(r.practiceSection||r.developerCourse)}</span><h2 tabindex="-1">${r.complete?r.practiceSection?'Sector completado':'Tramo completado':'Fin de práctica'}</h2></div><p>${r.practiceSection?'Salida lanzada':'Developer'} · Sin récords ni fantasma</p></div>
    <div class="report-summary"><div><span role="img" aria-label="TIEMPO TOTAL">${clubIcon('timer')} Tiempo</span><strong>${time(r.totalTime)}</strong></div></div>
    <div class="report-body"></div>${reportActions(r.practiceSection?'Repetir sector':'Repetir tramo',r.developerCourse?'Salir a Developer':'Salir al menú')}`;
  const c=r.context,isRace=c.mode==='race',tabs=[['times','Tus tiempos'],['ranking','Top 50'],...(isRace?[['field','Parrilla']]:[])];
  const title=finishTitle(r);
  return `<div class="report-header">${back}<div><span class="eyebrow">${isRace?'CARRERA IA':'ENTRENAMIENTO'} · ${esc(c.track.name)}</span><h2 tabindex="-1">${title}</h2></div>${isRace?`<strong class="report-place">${r.complete?`${r.position}<small>/ ${c.count}</small>`:'<small>RETIRADA</small>'}</strong>`:''}<p>${esc(c.vehicle.name)} · ${esc(c.surface==='track'?'Sectores del circuito':SURFACES[c.surface]?.name)} · ${esc(WEATHER[c.weather]?.name)} · ${esc(PACES[c.pace]?.name)} · ${c.track.width} m${isRace?` · ${c.interaction==='contact'?'Contacto':'Ghosts'}`:''}</p></div><div class="report-summary"><div><span role="img" aria-label="TIEMPO TOTAL">${clubIcon('timer')} Total</span><strong>${time(r.totalTime)}</strong><small>${r.lapTimes.length} ${r.lapTimes.length===1?'vuelta completada':'vueltas completadas'}</small></div><div><span role="img" aria-label="MEJOR DE ESTA SESIÓN">${clubIcon('flag-checkered')} Mejor</span><strong>${time(r.bestLap)}</strong><small>${r.bestLap==null?'Sin vuelta completa':`Vuelta ${r.lapTimes.indexOf(r.bestLap)+1}`}</small></div><div class="personal-record"><span role="img" aria-label="TU RÉCORD DE VUELTA">${clubIcon('user-circle')} Récord</span><strong>${time(r.personalBest)}</strong><small>${r.newLapRecord?'✦ NUEVO RÉCORD':'Misma configuración'}</small></div></div><nav class="report-tabs" aria-label="Vistas del resultado">${tabs.map(([id,label])=>`<button data-results-tab="${id}" aria-pressed="${r.tab===id}">${label}${id==='ranking'?'<small>IA</small>':''}</button>`).join('')}</nav><div class="report-body" tabindex="0" aria-label="Detalle de los resultados">${r.tab==='ranking'?rankingPanel(r):r.tab==='field'?fieldPanel(r):timesPanel(r)}</div>${reportActions(isRace?'Revancha':'Volver a probar','Salir y cambiar configuración')}`;
}
