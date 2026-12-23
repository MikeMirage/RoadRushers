import {clubIcon} from './club-ui.js';

export function renderJourneyNavigation({active = 'career',club} = {}) {
  const destinations = [['profile','Perfil','user-circle'],['free','Libre','steering-wheel'],['career','Carrera','flag-checkered'],['garage','Garaje','garage'],['store','Tienda']];
  if(!destinations.some(([id])=>id===active))active='career';
  const symbols={
    store:'M4 11v10h16V11M2 9l2-6h16l2 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1ZM9 21v-6h6v6'
  };
  return `<nav class="journey-navigation" data-journey-navigation aria-label="Navegación principal">${destinations.map(([id,label,icon]) => {
    const badge = id==='garage' && club?.available.length ? `<sup aria-label="${club.available.length===1?'1 acción disponible':club.available.length+' acciones disponibles'}">${club.available.length}</sup>` : '';
    return `<button type="button" data-journey-nav="${id}" ${id===active?'aria-current="page"':''}>${icon?clubIcon(icon):`<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${symbols[id]}"/></svg>`}<span>${label}</span>${badge}</button>`;
  }).join('')}</nav>`;
}
