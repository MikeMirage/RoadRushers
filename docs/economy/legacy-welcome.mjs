import {League} from '../../src/league.js';

// Start from a saved pre-Founders invitation. Existing drivers keep the choice,
// the cup, the free engine and any paid Open entry across reloads.
export function legacyWelcome(storage,options){
  const league=new League(storage,options);
  if(league.state.welcome?.version===3){
    league.transaction(s=>Object.assign(s.welcome,{version:2,starter:'fairwind'}));
  }
  return league;
}
