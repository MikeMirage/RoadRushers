import { formatTime } from './physics.js';
import { centiseconds, validTime } from './results.js';
import { validSplitReference } from './time-attack-splits.js';
import { racingPaints } from './time-attack-paint.js';
import { clubIcon } from './club-ui.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const medalNames = {gold:'Oro', silver:'Plata', bronze:'Bronce'};
const medalId = value => typeof value === 'number' ? [null,'bronze','silver','gold'][value] : value;
const signedTime = value => `${value > 0 ? '+' : value < 0 ? '−' : '±'}${Math.abs(value).toFixed(2)} s`;

export function timeAttackControlHelp(touchMode = 'buttons') {
  if(touchMode==='joystick')return 'Acelera solo. Toca abajo y desliza a los lados para girar. Suelta para ir recto. Frena con un segundo dedo.';
  return touchMode === 'trackpad'
    ? 'En móvil, acelera solo. Toca la mitad inferior para girar: el centro va recto. Un segundo dedo frena.'
    : 'En móvil, acelera solo. Gira con toques cortos a izquierda o derecha. Toca ambas zonas para frenar.';
}

const referenceNames = { bronze: 'Guía de bronce', personal: 'Tu récord anterior', rival: 'Rival' };
const deltaState = value => value < 0 ? 'gain' : value > 0 ? 'loss' : 'tie';
const sameTime = (a, b) => validTime(a) && validTime(b) && Math.abs(a - b) <= 1e-7;

// Never compare against receipt.splits: a record-breaking lap has already
// replaced those. Only the reference captured at the start belongs here.
function sectorReview({event, splits, reference, referenceKind, time, receipt}) {
  if (!Object.hasOwn(referenceNames, referenceKind) ||
      !validSplitReference(splits, splits?.contextKey) || !sameTime(splits.duration, time) ||
      !validSplitReference(reference, splits.contextKey) ||
      (referenceKind === 'personal' && !sameTime(reference.duration, receipt?.previousBest)) ||
      (referenceKind === 'bronze' && !sameTime(reference.duration, event.medals?.bronze))) return '';

  // Difference of the displayed gate times makes the eight rows add up to the finish.
  const sector = (record, i) => centiseconds(record.times[i]) - centiseconds(record.times[i - 1] ?? 0);
  const rows = splits.times.map((_, i) => {
    const run = sector(splits, i), target = sector(reference, i);
    return { number: i + 1, run, target, delta: run - target };
  });
  const slowest = rows.reduce((worst, row) => row.delta > worst.delta ? row : worst);
  const fastest = rows.reduce((best, row) => row.delta < best.delta ? row : best);
  const insight = slowest.delta > 0 ? `Perdiste <strong>${(slowest.delta / 100).toFixed(2)} s</strong> en el <strong>sector ${slowest.number}</strong>.`
    : fastest.delta < 0 ? `Ganaste <strong>${(-fastest.delta / 100).toFixed(2)} s</strong> en el <strong>sector ${fastest.number}</strong>.`
    : 'Empate a la centésima en todos los sectores.';
  const largest = Math.max(slowest.delta, -fastest.delta, 1);
  const gap = (centiseconds(time) - centiseconds(reference.duration)) / 100;
  const label = referenceKind === 'personal' && !receipt.newRecord ? 'Tu récord' : referenceNames[referenceKind];
  return `<section class="ta-sectors" aria-label="Comparación de sectores">
    <div class="ta-sectors-heading"><span>${label} · ${formatTime(reference.duration)}</span><strong data-delta="${deltaState(gap)}">${signedTime(gap)}</strong></div>
    <ol class="ta-sectors-graph" aria-label="Diferencia de tiempo por sector">${rows.map(({number, delta}) =>
      `<li data-delta="${deltaState(delta)}" aria-label="Sector ${number}, ${signedTime(delta / 100)}"><i style="--bar:${Math.round(Math.abs(delta) / largest * 100)}%"></i><span>${number}</span></li>`).join('')}</ol>
    <p class="ta-sectors-insight">${insight}</p>
    <details><summary tabindex="0">Ver tiempos por sector ${clubIcon('caret-down')}</summary>
      <table aria-label="Tiempos por sector en segundos"><thead><tr><th scope="col">Sector</th><th scope="col">Tú</th><th scope="col">${referenceKind === 'personal' ? 'Récord' : referenceKind === 'bronze' ? 'Guía' : 'Rival'}</th><th scope="col">Diferencia</th></tr></thead>
      <tbody>${rows.map(({number, run, target, delta}) => `<tr><th scope="row">${number}</th><td>${(run / 100).toFixed(2)}</td><td>${(target / 100).toFixed(2)}</td><td data-delta="${deltaState(delta)}">${signedTime(delta / 100)}</td></tr>`).join('')}</tbody></table>
    </details>
  </section>`;
}

function careerProgress(journey, transition, unlockedPaints) {
  if (!journey) return '';
  const awards = unlockedPaints.length ? racingPaints(journey).filter(p=>p.available && unlockedPaints.includes(p.id)) : [];
  const gain = transition?.medalDelta || 0;
  const milestones = transition?.newMilestones || [];
  return `<section class="ta-result-progress" aria-label="Progreso de Crono">
    ${journey ? `<strong>${transition?.objectiveCompleted ? 'Objetivo cumplido' : 'Crono'} · ${esc(journey.rank.name)}</strong>
    <p>${journey.completedCount} / ${journey.courses.length} pistas completadas · ${journey.medalPoints} / ${journey.maxMedalPoints} puntos de medalla${gain > 0 ? ` <b>(+${gain})</b>` : ''}</p>` : ''}
    ${milestones.map(milestone => `<div class="ta-result-milestone">${clubIcon('check')}<strong>Crono · ${esc(milestone.name)}</strong></div>`).join('')}
    ${awards.map(p=>`<button class="ta-new-paint" type="button" data-equip-finish="${p.id}" aria-pressed="false">
      <i aria-hidden="true" style="background:${p.color}"></i><b>Nueva pintura · ${esc(p.name)}</b><span>Equipar</span>
    </button>`).join('')}
  </section>`;
}

export function renderTimeAttackResult({event, time, receipt, valid = true, reason = '', saved = true,
  journey = null, transition = null, nextEvent = null, splits = null, reference = null, referenceKind = null, unlockedPaints = []}) {
  const medal = valid && medalId(receipt?.medal);
  const previous = receipt?.previousBest;
  const firstMark = valid && receipt?.newRecord && previous == null;
  const next = receipt?.nextMedal;
  const objective = valid && transition?.objectiveCompleted ? transition.nextObjective : null;
  const canContinue = objective && objective.kind !== 'personal-best' && nextEvent?.id === objective.eventId && nextEvent.id !== event.id;
  const sameCourseMedal = objective?.kind === 'medal' && objective.eventId === event.id;
  const nextMedalName = medalNames[medalId(objective?.targetMedal)]?.toLowerCase();
  const title = !valid ? 'Vuelve a intentarlo' : firstMark ? 'Primera vuelta válida' : receipt?.newRecord ? 'Nuevo récord personal' : 'Vuelta completada';
  const comparison = valid ? sectorReview({event, time, receipt, splits, reference, referenceKind}) : '';
  const delta = valid && validTime(previous) ? (centiseconds(time) - centiseconds(previous)) / 100 : null;
  const showPersonal = delta != null && (!comparison || referenceKind !== 'personal');
  const target = sameCourseMedal ? objective.targetTime : next?.target ?? next?.time;
  const targetName = sameCourseMedal ? nextMedalName : next?.name || medalNames[medalId(next?.medal)];
  const retry = `<button type="button" class="${canContinue ? '' : 'primary-button'}" data-time-attack-result="retry">Reintentar${sameCourseMedal ? ` · busca ${esc(nextMedalName)}` : ''}${canContinue ? '' : clubIcon('arrow-clockwise')}</button>`;
  return `<section class="ta-result" aria-labelledby="ta-result-title" data-outcome="${!valid ? 'invalid' : receipt?.newRecord ? 'record' : 'finish'}">
    <header class="ta-finish">
      <div class="ta-course-name">${clubIcon('flag-checkered')}${esc(event.name)}</div>
      <h2 id="ta-result-title" tabindex="-1">${title}</h2>
      <div class="ta-finish-line"><strong class="ta-result-time">${formatTime(time)}</strong>
        ${medal && Object.hasOwn(medalNames, medal) ? `<span class="ta-result-medal" data-medal="${medal}">Medalla de ${medalNames[medal].toLowerCase()}</span>` : ''}</div>
      ${showPersonal ? `<p class="ta-result-delta" data-delta="${deltaState(delta)}">${signedTime(delta)} respecto a tu récord anterior · ${formatTime(previous)}</p>` : ''}
      ${valid && delta === 0 && receipt?.newRecord ? '<p>Has mejorado tu récord por menos de 0.01 s.</p>' : ''}
      ${!valid ? `<p class="ta-invalid">${esc(reason || 'Vuelta no válida. No se guarda como récord.')} Tu progreso de Crono no avanza en este intento.</p>` : ''}
      ${!saved && valid ? '<p class="ta-save-warning" role="status">No se ha podido guardar en el dispositivo. Tu progreso se conserva durante esta sesión.</p>' : ''}
    </header>
    ${comparison}
    ${valid ? careerProgress(journey, transition, unlockedPaints) : ''}
    <div class="ta-result-actions">
      ${canContinue ? `<p class="ta-result-next"><strong>${esc(nextEvent.name)}</strong> · ${objective.kind === 'finish' ? 'Completa una vuelta' : `${esc(nextMedalName)} en ${formatTime(objective.targetTime)}`}</p>`
        : objective?.kind === 'personal-best' && transition.newMilestones?.some(item => item.id === 'gold') ? '<p class="ta-result-next">Todas las medallas de oro conseguidas. Mejorar tus marcas es opcional.</p>'
        : valid && targetName && validTime(target) ? `<p class="ta-result-next">Próxima medalla · <strong>${esc(targetName)} · ${formatTime(target)}</strong></p>` : ''}
      <div class="race-actions">
        <button type="button" class="finish-exit" data-time-attack-result="home" aria-label="Salir a Carrera">Salir</button>
        ${canContinue ? `<button type="button" class="primary-button" data-time-attack-result="next">Siguiente prueba ${clubIcon('arrow-right')}</button>` : retry}
      </div>
      <div class="ta-result-secondary">${canContinue ? retry : ''}
        <button type="button" data-time-attack-result="tracks">${clubIcon('path')} Pistas</button>
      </div>
    </div>
  </section>`;
}

export function timeAttackSplitLabel(split, {hasReference = false} = {}) {
  if (!split) return hasReference ? 'PERSIGUE TU RÉCORD · PARCIAL 1/8' : 'PRIMERA VUELTA · CREA TU FANTASMA';
  const name = split.finished ? 'META' : `PARCIAL ${split.index}/8`;
  return `${name} · ${split.delta == null ? formatTime(split.time) : signedTime(split.delta)}`;
}
