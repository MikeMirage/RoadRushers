import {carTone,scoreLabel} from './car-progression.js';
import {modelName} from './driver-journey.js';
import {duelFlag} from './duel-flags.js';
import {escapeTeamName,normalizeTeam,teamMark} from './team-liveries.js';
import {carPhoto,gridMask} from './car-shots.js';

// Painted opponents use the matching mask at the very same camera angle.
export function gridThumbnail(r,angle='portada'){
  const photo=carPhoto(r.id,angle,!r.isPlayer||r.borrowed);
  if(!r.isPlayer&&/^#[0-9a-f]{6}$/i.test(r.paint)){
    return `<i class="grid-paint" style="--body-colour:${r.paint};--body-mask:url('${gridMask(r.id,angle)}')"><img ${photo} alt=""></i>`;
  }
  return `<img ${photo} alt="">`;
}

export function gridBanners(racers,{many,versus,animated=true}={}){
  const match=versus&&racers.length===2;
  const pilot=racers.find(r=>r.isPlayer);
  const cards=racers.map(r=>{
    const player=r.isPlayer,change=player&&many;
    const team=normalizeTeam(r.team),name=escapeTeamName(r.name)||(player?'Piloto':'Rival');
    const model=escapeTeamName(modelName(r.id)),league=r.league?.name?'Liga '+escapeTeamName(r.league.name):'Sin liga';
    const points=scoreLabel(r.score);
    const label=[`P${r.slot}`,player?'TÚ':'IA',name,escapeTeamName(team.name),league,
      model,r.borrowed&&'Préstamo','Clase '+points,change&&'Cambiar coche'].filter(Boolean).join(' · ');
    const tag=player?'button':'div';
    const action=player?`type="button" class="chosen-racer" data-change-car${many?'':' disabled'}`:'class="grid-opponent" role="group"';
    return `<${tag} ${action} aria-label="${label}" style="--uniform:${team.primary}">
      <span class="grid-slot"><b>P${r.slot}</b><small>${player?'TÚ':'IA'}</small></span>
      <span class="player-banner">
        ${teamMark(team)}<strong>${name}</strong><small class="grid-league">${league}</small>
      </span>
      <span class="grid-vehicle">
        <span class="grid-car">${match?duelFlag(r,animated):''}${gridThumbnail(r,match?'ataque':'portada')}</span>
        <span class="grid-specs">
          <span class="grid-model">${model}</span>
          <b class="car-rating" style="--band:${carTone(r.score)}">${points}</b>
          ${r.borrowed?'<small class="grid-loan">Préstamo</small>':''}
          ${change?'<small class="grid-change">Cambiar</small>':''}
        </span>
      </span>
    </${tag}>`;
  });
  return `<div class="grid-banners${match?' grid-match':''}">
    ${racers.length>2?`<div class="grid-count"><i>Parrilla ·</i>${racers.length} pilotos${pilot?`<b>Tú · P${pilot.slot}</b>`:''}</div>`:''}
    ${cards.join('')}
  </div>`;
}
