import {brasilCourses} from './brasil-stage.js';
import {fujiCourses} from './fuji-stage.js';
import {mallorcaCourses} from './mallorca-stage.js';
import {icelandCourses} from './iceland-stage.js';
import {swedishForest,millLoop} from './sweden-stage.js';
import {saharaStages} from './sahara-stages.js';
import {winterPass,winterLoop,firstLight} from './winter-pass.js';
import { TRACKS } from './config.js';
import { KIT_PRESETS,presetConfig } from './track-pieces.js';
import { makeRaceTrack } from './race.js';
import { AI_LEVELS,aiLevel } from './race-driver.js';
import { formatTime } from './physics.js';
import { carIllustration } from './vehicles.js';
import { COMMUNITY_TRACKS } from './community-tracks.js';

export function availableRaceTracks(current){
  const tracks=[...TRACKS,...KIT_PRESETS.map(presetConfig),...COMMUNITY_TRACKS],base=current.raceBaseConfig||current;
  tracks.splice(tracks.findIndex(t=>t.id==='world-sahara')+1,0,...saharaStages());
  tracks.splice(tracks.findIndex(t=>t.id==='world-norway')+1,0,winterPass(),winterLoop(),firstLight(),swedishForest(),millLoop(),...fujiCourses(),...brasilCourses(),...icelandCourses(),...mallorcaCourses());
  // Give dune and snow stages room for a pack. Explicit practice
  // widths are resolved later by makeRaceTrack, including custom layouts.
  for(const track of tracks){
    if(track.id==='world-sahara'||track.id==='world-norway')track.width=12;
  }
  if(!tracks.some(t=>t.id===base.id))tracks.push(base);return tracks;
}
export function renderRaceSetup(options,tracks,vehicle){
  const track=tracks.find(t=>t.id===options.trackId)||tracks[0],widths=['original',12,14,16];
  const checked=widths.map(width=>({width,...makeRaceTrack(track,width)})),chosen=checked.find(w=>String(w.width)===String(options.width))||checked[0];
  return `<div class="modal-heading"><div><span class="eyebrow">CARRERA LOCAL · RIVALES CONTROLADOS POR IA</span><h2>Tu próxima parrilla.</h2></div><button class="icon-button" data-race-action="close" aria-label="Cerrar configuración de carrera">×</button></div><p class="race-setup-intro">Elige cuántos coches compiten y cómo se encuentran en pista.</p><div class="race-chosen-car">${carIllustration(vehicle)}<div><span>COCHE DE TU GARAJE</span><strong>${vehicle.name}</strong><small>Los rivales corren en tu misma clase.</small></div><button data-race-action="garage">Cambiar coche →</button></div><label class="race-field race-track-field">CIRCUITO<select id="race-track-select">${tracks.map(t=>`<option value="${t.id}" ${t.id===track.id?'selected':''}>${t.name}</option>`).join('')}</select></label><div class="race-setup-row"><fieldset><legend>PARRILLA TOTAL</legend><div class="race-segments">${[2,4,8,12].map(count=>`<button data-race-count="${count}" aria-pressed="${options.count===count}">${count}<span>coches</span></button>`).join('')}</div></fieldset><fieldset><legend>VUELTAS</legend><div class="race-segments">${[1,3,5].map(laps=>`<button data-race-laps="${laps}" aria-pressed="${options.laps===laps}">${laps}</button>`).join('')}</div></fieldset></div><fieldset class="race-difficulty"><legend>DIFICULTAD DE LA IA</legend><div class="race-segments">${Object.entries(AI_LEVELS).map(([id,level])=>`<button data-race-difficulty="${id}" aria-pressed="${aiLevel(options.difficulty)===id}">${level.name}<small>${id==='novice'?'Frena pronto':id==='expert'?'Apura y disputa':'Ritmo equilibrado'}</small></button>`).join('')}</div></fieldset><label class="race-field race-level-field">NIVELES DE LA PARRILLA<select id="race-levels-select"><option value="mixed" ${options.fieldLevels!=='uniform'?'selected':''}>Variada · rivales de niveles cercanos</option><option value="uniform" ${options.fieldLevels==='uniform'?'selected':''}>Uniforme · todos del nivel elegido</option></select></label><p class="race-fairness-note">Mismo coche, agarre y motor que tú. El nivel cambia las decisiones, sin ayudas de velocidad.</p><fieldset class="race-interaction"><legend>INTERACCIÓN ENTRE COCHES</legend><div>${[['ghost','Ghosts','Se atraviesan. Compite por trazada y velocidad.'],['contact','Con contacto','Se bloquean, se desplazan y pierden impulso al tocarse.']].map(([id,name,description])=>`<button data-race-interaction="${id}" aria-pressed="${options.interaction===id}"><span>${id==='ghost'?'◇':'↔'}</span><strong>${name}</strong><p>${description}</p></button>`).join('')}</div></fieldset><fieldset><legend>ANCHURA BASE DE PISTA</legend><div class="race-widths">${checked.map(w=>`<button data-race-width="${w.width}" aria-pressed="${String(options.width)===String(w.width)}" ${w.error?'disabled':''} title="${w.error||''}">${w.width==='original'?'Original':`${w.width} m`}</button>`).join('')}</div></fieldset><p class="race-width-note ${chosen.error?'invalid':''}">${chosen.error||`${chosen.minWidth.toFixed(1)}–${chosen.maxWidth.toFixed(1)} m a lo largo del circuito. Se conservan sus estrechamientos.`}</p><div class="race-setup-footer"><span>TÚ + ${options.count-1} RIVALES IA<br><small>Misma parrilla al repetir, para comparar.</small></span><button class="primary-button" data-race-action="launch" ${chosen.error?'disabled':''}>Preparar carrera <span>↗</span></button></div>`;
}

export function renderRaceHUD(race){
  const rows=race.standings(),position=race.position,index=position-1;
  const chosen=position<=3?rows.slice(0,4):[rows[0],...rows.slice(Math.max(1,index-1),Math.min(rows.length,index+2))];
  return `<div class="race-position"><span>POSICIÓN</span><strong>${String(position).padStart(2,'0')}<small> / ${race.count}</small></strong><b>${race.interaction==='ghost'?'GHOSTS':'CON CONTACTO'}</b><em class="race-level-summary">IA ${AI_LEVELS[race.difficulty].name.toUpperCase()} · ${race.fieldLevels==='mixed'?'VARIADA':'UNIFORME'}</em></div><ol class="race-nearby">${chosen.map(r=>`<li class="${r.isPlayer?'you':''}"><span>${rows.indexOf(r)+1}</span><i style="background:${r.color}"></i><strong>${r.name}</strong><small>${r.isPlayer?'TÚ':`IA · ${AI_LEVELS[r.level].name}`}</small></li>`).join('')}</ol>`;
}

export function renderRaceResult(race,track){
  const position=race.position,rows=race.standings();
  return `<div class="race-result-top"><span class="eyebrow">CARRERA IA · ${race.count} COCHES · ${race.lapCount} ${race.lapCount===1?'VUELTA':'VUELTAS'}</span><h2 tabindex="-1">${position===1?'La parrilla es tuya.':position<=3?'Un sitio en el podio.':'Carrera completada.'}</h2><strong>${position}<sup>º</sup><small> / ${race.count}</small></strong><p>${track.name} · ${race.interaction==='ghost'?'Ghosts':'Con contacto'}</p><span>${formatTime(race.player.finishTime)} · ${race.vehicle.name}</span></div><div class="race-result-ranking"><span>ORDEN AL CRUZAR TU META</span><ol>${rows.map((r,i)=>`<li class="${r.isPlayer?'you':''}"><b>${i+1}</b><i style="background:${r.color}"></i><strong>${r.name}</strong><small>${r.isPlayer?'TÚ':`IA · ${AI_LEVELS[r.level].name}`}</small><span>${r.finishTime==null?'En pista':formatTime(r.finishTime)}</span></li>`).join('')}</ol></div><div class="result-actions"><button class="primary-button" data-result="retry">Revancha <span>↗</span></button><button class="text-button" data-race-action="configure">Cambiar parrilla</button><button class="text-button" data-result="hub">Cambiar configuración</button></div>`;
}
