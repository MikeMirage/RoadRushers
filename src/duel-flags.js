import {currentTeam,teamMark} from './team-liveries.js';

import {rivalIndex,rivalPilots} from './rival-identity.js';
// Rivals are local AI. Never assign a nationality from a driver's alias.
export function opponentTeam(id){
  return (rivalPilots[Number(id)]||rivalPilots[0]).team;
}
export function duelFlag(racer,animated=true){
  const key=rivalIndex(racer.name);
  const team=racer.isPlayer?currentTeam():opponentTeam(key);
  return `<prl-showcase aria-hidden="true" data-flag ${racer.isPlayer?'':'data-opponent="'+key+'"'} ${animated?'':'data-still'}>${teamMark(team,true)}</prl-showcase>`;
}
