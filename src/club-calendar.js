import {LEAGUES,groups,acquisition} from './economy-config.js';

// Civil days use local midnight, including 23/25-hour days. The number of
// collected gifts is cumulative. Time off never erases a stamp.
export function localDay(date=new Date()){
  return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
}
const integer=value=>Number.isSafeInteger(value)&&value>=0?value:0;
export function readCalendar(value){
  return {day:integer(value?.day),visits:integer(value?.visits),event:integer(value?.event),
    invited:integer(value?.invited)};
}

const events=[
  ['puerto','Sprint del Puerto','Curvas del Puerto','club/coastal-paddock.webp'],
  ['aserradero','Desafío del bosque','Lazos del Aserradero','club/studio-backdrop.webp'],
  ['faro','Copa del Faro','Horquillas del Faro','club/coastal-paddock.webp']
];

export function prizeCar(s,level=null){
  const ids=level?groups[level.id]:LEAGUES.filter(l=>s.opened.includes(l.id)).flatMap(l=>groups[l.id]);
  // Protect cars whose cards are complete. Prefer a different model from the
  // chosen target, especially the introductory Borough Cooper.
  const available=ids.filter(id=>!s.owned.includes(id)&&(s.cards[id]||0)<acquisition(id).cards);
  const preferred=available.filter(id=>id!==s.focus&&id!=='borough');
  return (level?preferred[0]:preferred.at(-1))||available[0]||null;
}

export function trophyPrize(s,level){
  const id=prizeCar(s,level);
  return {gift:id,credits:id?0:level.fee*2,level:level.id,
    earned:s.opened.includes(level.id)&&(s.mastery[level.id]||0)>=level.masteryCap,
    claimed:!!s.claims['trophy-'+level.id]};
}

export function calendarFor(s,day=localDay()){
  const c=readCalendar(s.calendar);
  const canClaim=day>c.day, index=canClaim?c.visits%7:Math.max(0,c.visits-1)%7;
  const [trackId,title,track,art]=events[day%events.length];
  const gift=prizeCar(s);
  const rewards=[{credits:60},{cards:2},{credits:120},{cards:4},{credits:180},{cards:6},
    gift?{gift}:{credits:800}];
  return {day,index,canClaim,rewards,reward:rewards[index],visits:c.visits,
    invitation:{day,trackId,title,track,art,bonus:100,completed:c.event>=day,seen:c.invited>=day}};
}

export function deliverCar(s,id){
  if(!id||s.owned.includes(id))throw Error('Este coche ya está en tu garaje');
  s.owned.push(id);
  s.levels[id]=1;
}

