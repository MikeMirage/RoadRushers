import {currentTeam,normalizeTeam,teamMark,escapeTeamName} from './team-liveries.js'
import {driverRank,rankIcon} from './driver-rank.js'

// Read the profile only when the banner opens. Cinema never writes progression.
export function playerIdentity(state={},team=currentTeam()){
  const {rank}=driverRank(Number.isFinite(state?.xp)?state.xp:0)
  return {pilot:typeof state?.name==='string'?state.name.trim().slice(0,20):'',team:normalizeTeam(team),
    level:rank.level,rank,rankUrl:(import.meta.env?.BASE_URL??'/')+'assets/prl/ranks/'+rank.file}
}

export function playerBanner(state,team){
  const p=playerIdentity(state,team)
  return `<div class="player-banner">${teamMark(p.team)}<strong>${escapeTeamName(p.pilot)||'Piloto'}</strong>
    <span>${escapeTeamName(p.team.name)||'Independiente'}</span>${rankIcon(p.rank)}<small>Nv. ${p.level} · ${p.rank.title}</small></div>`
}
