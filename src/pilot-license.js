import {RANKS} from './driver-rank.js';

// Event ids distinguish the Club cup from the Club duel. Values are one-based rank levels.
const levels={
  'duel-club':1, 'duel-forest':4, 'duel-mediterranean':6, 'duel-desert':8,
  'duel-winter':11, 'duel-pyrenees':14, 'duel-reunion':18, 'duel-tokyo':22, 'duel-bund':28,
  'cup-club':5, 'cup-forest':9, 'cup-mediterranean':10, 'cup-desert':13, 'cup-winter':15,
  'cup-pyrenees':17, 'cup-reunion':19, 'cup-tokyo':24, 'cup-bund':30,
  club:1, sport:3, pro:12, 'club-open':2, 'sport-open':7, 'masters-open':20
};
export const requiredRank=id=>RANKS[(levels[id]??1)-1];
export function canEnterEvent(s,e){
  if(s.testAccess||s.run?.eventId===e.id||s.xp>=requiredRank(e.id).xp)return true;
  if(e.league)return s.opened.includes(e.league);
  if(e.id==='club-open'&&['invite','open1','open2','open3','done','complete'].includes(s.welcome?.step))return true;
  return !!s.legacyEvents?.includes(e.id);
}
