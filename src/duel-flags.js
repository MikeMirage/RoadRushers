import {currentTeam,teamMark} from './team-liveries.js';

// Rivals are local AI. Never assign a nationality from a driver's alias.
const rivals=[
 ['Fénix','#ef223c','#ff7524','#27081c'],['Boreal','#15c599','#aafaff','#072b3a'],
 ['Toro','#c83539','#ffffff','#060612'],['Apex','#8f38ec','#1ffff5','#33155c']
];
export function opponentTeam(id){
  const [symbol,primary,secondary,band]=rivals[Number(id)]||rivals[0];
  return {symbol,primary,secondary,band};
}
export function duelFlag(racer,animated=true){
  let key=0;
  for(const c of racer.name||'')key=(key*31+c.charCodeAt(0))%rivals.length;
  const team=racer.isPlayer?currentTeam():opponentTeam(key);
  return `<prl-showcase aria-hidden="true" data-flag ${racer.isPlayer?'':'data-opponent="'+key+'"'} ${animated?'':'data-still'}>${teamMark(team,true)}</prl-showcase>`;
}
