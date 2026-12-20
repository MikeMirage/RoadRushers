import { clubIcon, clubWordmark } from './club-ui.js';
import { emblem } from './club-motion.js';
import { timeAttackTrack } from './time-attack-catalog.js';
import { timeAttackControlHelp } from './time-attack-ui.js';
import { racingPaints, selectedPaint } from './time-attack-paint.js';
import { formatTime } from './physics.js';

const base = import.meta.env?.BASE_URL ?? '/';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const medalNames = ['Sin medalla', 'Bronce', 'Plata', 'Oro'];
const medalKeys = ['', 'bronze', 'silver', 'gold'];
const finiteTime = value => Number.isFinite(value) && value > 0;
const time = value => finiteTime(value) ? formatTime(value) : 'Sin marca';
const number = value => Number.isFinite(value) ? Math.max(0, value) : 0;

function outline(event) {
  const points = timeAttackTrack(event.trackId)?.points;
  if (!points?.length) return clubIcon('road-horizon');
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY, 1);
  const path = [...points, points[0]].map(([x, y]) => `${12 + (x - minX) * 96 / span},${12 + (y - minY) * 96 / span}`).join(' ');
  return `<svg class="journey-outline" viewBox="0 0 120 120" aria-hidden="true"><polyline points="${path}" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

function header() {
  return `<header class="journey-header">${clubWordmark()}<button type="button" class="journey-settings" data-play-action="preferences" aria-label="Abrir ajustes">${clubIcon('gear-six')}</button></header>`;
}

function launch(event, ready) {
  return `<button type="button" class="primary-button journey-launch" data-time-attack-launch="${escape(event.id)}"${ready ? '' : ' disabled'}><span>${ready ? 'Correr ahora' : 'Preparando pista…'}</span>${clubIcon('arrow-right')}</button>`;
}

function courseObjective(event, course, journey) {
  if (journey.objective?.eventId === event.id) return journey.objective;
  if (!course?.completed) return {kind: 'finish', targetMedal: 0, targetTime: null};
  const medal = Math.max(0, Math.min(3, number(course.medal)));
  return medal < 3
    ? {kind: 'medal', targetMedal: medal + 1, targetTime: event.medals?.[medalKeys[medal + 1]]}
    : {kind: 'personal-best', targetMedal: 0, targetTime: course.bestTime};
}

function objectiveCopy(objective) {
  if (objective?.kind === 'medal') return {
    title: `Consigue ${medalNames[objective.targetMedal]?.toLowerCase() || 'una medalla'}`,
    detail: `${time(objective.targetTime)} o menos`,
    reward: `Medalla de ${medalNames[objective.targetMedal]?.toLowerCase() || 'esta pista'}`,
  };
  if (objective?.kind === 'personal-best') return {
    title: 'Supera tu mejor marca', detail: `Tu referencia: ${time(objective.targetTime)}`,
    reward: 'Un nuevo récord personal',
  };
  return {title: 'Termina una vuelta válida', detail: 'Cruza la meta. Ahora importa terminar.', reward: 'Tu primera marca en esta pista'};
}

function rankProgress(journey) {
  const next = journey.nextMilestone;
  const current = number(next?.progress), total = Math.max(1, number(next?.total));
  return `<section class="journey-rank" aria-label="Progreso de Crono"><div><span class="journey-label">PROGRESO DE CRONO</span><strong>${escape(journey.rank?.name || 'Debutante')}</strong></div><div class="journey-rank-progress">${next
    ? `<div><span>Hacia ${escape(next.name)}</span><strong>${current} / ${total}</strong></div><progress aria-label="Progreso hacia ${escape(next.name)}" value="${Math.min(current, total)}" max="${total}"></progress>`
    : `<span class="journey-complete">${clubIcon('check')} Ruta de oro completada</span>`}</div></section>`;
}

function trackRow(events, journey) {
  return `<div class="journey-stages">${events.map((event,i)=>{
    const course=journey.courses.find(c=>c.eventId===event.id);
    const status=course?.medal ? medalNames[course.medal] : course?.completed ? 'Completada' : 'Pendiente';
    const current=event.id===journey.recommendedEventId;
    return `<button type="button" data-time-attack-select="${escape(event.id)}"
      aria-label="${escape(event.name)} · ${status}" ${current?'aria-current="step"':''}
      data-medal="${medalKeys[course?.medal]||''}" class="${course?.completed?'is-earned':''}">
      <strong>${course?.completed?'✓ ':''}${String(i+1).padStart(2,'0')}</strong>${outline(event)}</button>`;
  }).join('')}</div>`;
}

function paints(journey, paintId, paintSaved) {
  const paints=racingPaints(journey), selected=selectedPaint(journey, paintId);
  const count=paints.filter(p=>p.available).length;
  return `<details class="journey-paints">
    <summary><i style="--finish:${selected.color}"></i> Pintura · ${selected.name}<span>${count} / ${paints.length}</span>${clubIcon('caret-down')}</summary>
    <p>Elige el color del contrarreloj. Todos los coches rinden igual.</p>
    <div>${paints.map(p=>`<button data-racing-paint="${p.id}" type="button" aria-pressed="${p.id===selected.id}"${p.available?'':' disabled'}>
      <i style="--finish:${p.color}"></i><span>${p.name}</span>${p.id===selected.id?clubIcon('check'):p.available?'<small>Equipar</small>':`<small>${p.requirement}</small>`}</button>`).join('')}</div>
    ${paintSaved?'':'<p role="status">Tu selección durará esta sesión.</p>'}
  </details>`;
}

function route(events, journey, paintId, paintSaved) {
  return `<section class="journey-route" aria-labelledby="journey-route-title"><div class="journey-section-heading"><h2 id="journey-route-title">Tu ruta</h2><button type="button" class="journey-text-button" data-journey-nav="tracks">Ver pistas ${clubIcon('caret-right')}</button></div>
    ${trackRow(events,journey)}
    ${rankProgress(journey)}
    ${paints(journey,paintId,paintSaved)}
    <details class="journey-ranks"><summary>Objetivos y medallas</summary><ol class="journey-milestones">${(journey.milestones || []).map(milestone => {
    const active = milestone.id === journey.nextMilestone?.id;
    return `<li class="${milestone.earned ? 'is-earned' : active ? 'is-next' : ''}"${active ? ' aria-current="step"' : ''}><span class="journey-milestone-mark" aria-hidden="true">${milestone.earned ? clubIcon('check') : active ? '→' : '·'}</span><div><strong>${escape(milestone.name)}</strong><p>${escape(milestone.description)}</p></div><span class="journey-milestone-count">${milestone.earned ? 'Logrado' : `${number(milestone.progress)}/${number(milestone.total)}`}</span></li>`;
  }).join('')}</ol><p class="journey-note">Todas las pistas están disponibles desde el inicio.</p></details></section>`;
}

function saveNote(saveAvailable) {
  return saveAvailable
    ? '<p class="journey-note">Progreso en este dispositivo.</p>'
    : '<p class="journey-save-warning" role="status">Solo esta sesión. No se ha podido guardar en este dispositivo.</p>';
}

function career(events, journey, ready, touchMode, saveAvailable, paintId, paintSaved) {
  const event = events.find(item => item.id === journey.recommendedEventId) || events[0];
  if (!event) return '<p class="journey-empty" role="status">No hay pistas disponibles.</p>';
  const course = journey.courses?.find(item => item.eventId === event.id);
  const chapter = journey.chapters?.find(item => item.eventIds.includes(event.id));
  const objective = objectiveCopy(courseObjective(event, course, journey));
  const first=journey.completedCount===0;
  const photo=['puerto','faro','aserradero'].includes(event.trackId)
    ? 'courses/'+event.trackId+'.webp' : 'meta/home-suzuka.jpg';
  const index=String(events.indexOf(event)+1).padStart(2,'0');
  const tip=touchMode==='trackpad'?'Acelera solo · Centro para ir recto':'Acelera solo · Gira con toques cortos';
  const next = journey.nextMilestone;
  const prize = racingPaints(journey).find(p => first ? p.id === 'coral' : next && p.milestone === next.id);
  const remaining = next ? next.total - next.progress : 0;
  const target = journey.objective?.kind === 'medal' ? 'medalla' : 'pista';
  const reward = prize
    ? `<i style="--finish:${prize.color}"></i> ${first ? 'Gana la pintura' : `${remaining} ${target}${remaining === 1 ? '' : 's'} para ganar`} ${escape(prize.name)}`
    : escape(objective.reward);
  return `<div class="journey-career-layout">
    <section class="journey-hero" aria-labelledby="journey-title">
      <div class="journey-hero-art"><img src="${base}assets/prl/${photo}" alt="" fetchpriority="high">
        <div class="journey-course-tag"><b>${index}</b>${journey.phase==='complete'?'RETO OPCIONAL':escape(chapter?.name)} · 1 VUELTA</div>
        ${outline(event)}
        <h1 id="journey-title">${escape(event.name)}</h1>
      </div>
      <div class="journey-hero-body">
        <div class="journey-objective"><h2>${escape(objective.title)}</h2>
          ${course?.completed?`<p>${escape(objective.detail)}</p>`:''}
          <p class="journey-prize">${reward}</p>
        </div>
        ${medals(event,course)}
        ${launch(event,ready)}
        <p class="journey-rules">${tip}</p>
      </div>
    </section>
    ${route(events,journey,paintId,paintSaved)}
  </div>
  <details class="journey-help"><summary>Cómo correr</summary>
    <p>${escape(timeAttackControlHelp(touchMode))}</p><p>${escape(event.focus || '')}</p>
    <p>El coche transparente marca el ritmo de bronce hasta que tengas tu propio récord. Los ocho tramos indican dónde ganas o pierdes tiempo.</p>
    <p>Intentos ilimitados con el mismo coche para todos. Las mejoras del garaje se quedan en las ligas. Los tiempos de medalla están en ajuste.</p>
  </details>${saveNote(saveAvailable)}`;
}

function medals(event, course) {
  return `<div class="journey-medals" aria-label="Medallas y objetivos">${medalKeys.slice(1).map((key, i) => `<span data-medal="${key}" class="${number(course?.medal) >= i + 1 ? 'is-earned' : ''}"><span>${number(course?.medal) >= i + 1 ? '✓ ' : ''}${medalNames[i + 1]}</span><strong>${time(event.medals?.[key])}</strong></span>`).join('')}</div>`;
}

function tracks(events, journey, selectedId, ready, saveAvailable) {
  const selected = events.find(event => event.id === selectedId) || events.find(event => event.id === journey.recommendedEventId) || events[0];
  if (!selected) return '<p class="journey-empty" role="status">No hay pistas disponibles.</p>';
  const course = journey.courses?.find(item => item.eventId === selected.id);
  const objective = objectiveCopy(courseObjective(selected, course, journey));
  return `<div class="journey-page-title"><span class="journey-label">${number(journey.completedCount)} / ${events.length} PISTAS COMPLETADAS</span><h1>Pistas</h1><p>Todas disponibles. Elige tu pista.</p></div><div class="journey-tracks-layout"><section class="journey-track-selected" aria-label="Pista seleccionada"><div class="journey-selected-heading">${outline(selected)}<div><span class="journey-label">${selected.id === journey.recommendedEventId ? 'RECOMENDADA' : 'ELECCIÓN LIBRE'}</span><h2>${escape(selected.name)}</h2></div></div><p class="journey-selected-objective"><strong>${escape(objective.title)}</strong>${courseObjective(selected, course, journey).kind === 'finish' ? '' : `<span>${escape(objective.detail)}</span>`}</p>${launch(selected, ready)}<details class="journey-track-details"><summary>Ver récord y medallas</summary><div class="journey-personal"><span>Tu récord</span><strong>${time(course?.bestTime)}</strong></div>${medals(selected, course)}<p class="journey-note">Coche prestado de serie. Sin entradas ni mejoras.</p><p class="journey-note">Los tiempos de medalla están en ajuste.</p></details></section><div class="journey-chapters">${(journey.chapters || []).map(chapter => `<section aria-labelledby="journey-chapter-${escape(chapter.id)}"><div class="journey-section-heading"><h2 id="journey-chapter-${escape(chapter.id)}">${escape(chapter.name)}</h2><span>${number(chapter.completedCount)} / ${number(chapter.total)}</span></div><div class="journey-course-list">${chapter.eventIds.map(id => {
    const event = events.find(item => item.id === id);
    if (!event) return '';
    const item = journey.courses?.find(candidate => candidate.eventId === id);
    const goalObjective = courseObjective(event, item, journey);
    const goal = objectiveCopy(goalObjective);
    return `<button type="button" class="journey-course" data-time-attack-select="${escape(id)}" aria-pressed="${id === selected.id}">${outline(event)}<span class="journey-course-copy"><strong>${escape(event.name)}</strong><small>${escape(goal.title)}${goalObjective.kind === 'medal' ? ` · ${time(goalObjective.targetTime)}` : ''}</small><span>${item?.completed ? `${time(item.bestTime)} · ${medalNames[item.medal] || 'Sin medalla'}` : 'Primera vuelta pendiente'}</span></span>${clubIcon(id === selected.id ? 'check' : 'caret-right')}</button>`;
  }).join('')}</div></section>`).join('')}</div></div>${saveNote(saveAvailable)}`;
}

function modes(club, flat) {
  const {event,level,run,fee,prizes,cards=2} = club || {};
  const card=(name,description,icon,attr) => `<button type="button" class="pit-tool" ${attr}>${clubIcon(icon)}<span><strong>${name}</strong><small>${description}</small></span>${clubIcon('caret-right')}</button>`;
  const row=(attr,icon,name,price,detail) => `<button type="button" class="pit-mode-row" ${attr}>
    <span class="pit-mode-icon" aria-hidden="true">${icon}</span>
    <span class="pit-mode-copy"><strong>${escape(name)}</strong><b>${escape(price)}</b><small>${escape(detail)}</small></span>
    ${clubIcon('caret-right')}
  </button>`;
  const duel='<i>VS</i>',cup=emblem('cup',32),timer=clubIcon('timer');
  const reward=prizes?`${prizes[3]}–${prizes[0]} CR`:'CR';
  const entry=fee===0?'Gratis':Number.isFinite(fee)?fee+' CR':'Entrada en CR';
  // The league page can resume a saved entry of any kind on single-entry saves.
  const current=run&&event;
  const rounds=current&&event.kind!=='duel'&&(run.qualifying?event.qualifiers:event.tracks);
  const stage=rounds?.length>1?` · ${run.qualifying?'Corte':'Manga'} ${number(run.stage)+1}/${rounds.length}`:'';
  return `<section class="pit-modes">
    <div class="pit-mode-title"><img src="${base}assets/prl/club/coastal-paddock.webp" alt=""><button type="button" data-section-back aria-label="Volver a la pantalla anterior">${clubIcon('caret-right','icon-back')}</button><h1>Modos</h1><small>Rivales del juego</small></div>
    <div class="pit-mode-split">
      <section class="pit-mode-list" aria-label="Elige una prueba">
        ${row('data-league-quick',emblem('flag',32),'Carrera rápida','1 vuelta gratis',`3 rivales · ${reward} + ${cards} cartas`)}
        ${current?row('data-league-page="home"',clubIcon('steering-wheel'),'Continuar',run.paid&&event.fee?'Entrada pagada':entry,event.name+stage)
          :row('data-league-page="home"',duel,'Duelo de liga',fee?'Arriesgas '+entry:entry,`1 contra 1 · Dominio de ${level?.name||'Club'}`)}
        ${row('data-league-page="events"',cup,'Copas y torneos','Copas gratis','Puntos por manga · Final con entrada')}
        ${row('data-journey-nav="trials"',timer,'Crono','Gratis','Tiempo objetivo · CR por medalla')}
      </section>
      <section>
        <details class="pilot-options pilot-training"><summary>Entrenar y crear</summary>
        ${card('Entrenamiento','Práctica libre · Sin premios','steering-wheel','data-league-practice')}
        ${card('Carrera personalizada','Premios según tus reglas','sliders-horizontal','data-custom-race')}
        ${flat?'<p class="pit-footnote">El editor de pistas requiere vista 3D.</p>':card('Editor de pistas','Diseña tu circuito','path','data-play-action="kit"')}
        </details>
        <details class="pilot-options pilot-profile"><summary>Mi perfil y marcas</summary>
          ${card('Mi ruta','Progreso y licencias IA','user-circle','data-league-page="profile"')}
          ${card('Marcas','Tiempos y resultados','timer','data-league-page="rankings"')}
        </details>
      </section>
    </div>
  </section>`;
}

/** Pure presentation: navigation and all mutations stay with main.js. */
export function renderJourneyHub({events = [], records = {}, journey, view = 'career', selectedId, ready = true, touchMode = 'buttons', saveAvailable = true, paintId = 'stock', paintSaved = true, club, flat = false}) {
  if (!journey) throw new TypeError('Se necesita el modelo de carrera.');
  // records is accepted by the shared contract; use the context-checked journey projection.
  const content = view === 'tracks' ? tracks(events, journey, selectedId, ready, saveAvailable)
    : view === 'modes' ? modes(club,flat) : career(events, journey, ready, touchMode, saveAvailable, paintId, paintSaved);
  return `<section id="playground-form" class="journey-home" data-journey-content data-journey-view="${view === 'tracks' || view === 'modes' ? view : 'career'}" aria-label="${view === 'tracks' ? 'Pistas de contrarreloj' : view === 'modes' ? 'Modos de juego' : 'Tu carrera'}">${header()}${content}</section>`;
}

export function renderJourneyNavigation({active = 'career',club} = {}) {
  if(['trials','tracks','modes'].includes(active))active='home';
  if(active==='leagues')active='career';
  const destinations = [['home','Inicio'],['career','Competir','flag-checkered'],['garage','Garaje','garage'],['pass','Pass'],['store','Tienda']];
  const symbols={
    home:'M2 11L12 3l10 8M5 9v12h5v-7h4v7h5V9',
    pass:'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4ZM15 6v2m0 3v2m0 3v2M7 15l4-6',
    store:'M4 11v10h16V11M2 9l2-6h16l2 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1ZM9 21v-6h6v6'
  };
  return `<nav class="journey-navigation" data-journey-navigation aria-label="Navegación principal">${destinations.map(([id,label,icon]) => {
    const badge = id==='garage' && club?.available.length ? `<sup aria-label="${club.available.length===1?'1 acción disponible':club.available.length+' acciones disponibles'}">${club.available.length}</sup>` : '';
    return `<button type="button" data-journey-nav="${id}" ${id===active?'aria-current="page"':''}>${icon?clubIcon(icon):`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${symbols[id]}"/></svg>`}<span>${label}</span>${badge}</button>`;
  }).join('')}</nav>`;
}
