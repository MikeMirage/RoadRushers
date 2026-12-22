import {LEAGUES,groups,acquisition} from './economy-config.js';
const catalogSize=Object.values(groups).flat().length;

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
  ['world-sahara','Sprint del oasis','Vuelta al oasis','courses/world-sahara.webp'],
  ['world-norway','Desafío del fiordo','Fiordo de invierno','courses/world-norway.webp'],
  ['norway-eight','Copa boreal','Ocho boreal','courses/norway-eight.webp']
];

// A different rally for each of the first seven returns. The existing
// once-a-day contract still owns the payout, including across midnight.
const firstInvitations=[
  events[0],['fuji-train','Último tren','Japón · Último tren','courses/fuji-train.webp'],
  events[1],['sweden-mill','Lazos de Suecia','Suecia · Lazos del Aserradero ×2','courses/sweden-mill.webp'],
  ['brasil-lama','Río de barro','Brasil · Río de barro','courses/brasil-lama.webp'],
  ['sahara-macizo','Gran Macizo','Sáhara · Gran Macizo','courses/world-sahara.webp'],
  events[2],['world-sahara','El regreso al oasis','Vuelta al oasis','courses/world-sahara.webp']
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
  const legacy=s.earnedTrophyCars?.[level.id];
  const owed=legacy&&groups[level.id].includes(legacy)&&!s.owned.includes(legacy);
  const id=s.welcome?(owed?legacy:null):prizeCar(s,level);
  const cards=!id&&s.welcome&&s.owned.length<catalogSize?10*2**level.tier:0;
  return {gift:id,cards,credits:id||cards?0:level.fee*2,level:level.id,
    earned:s.opened.includes(level.id)&&(s.mastery[level.id]||0)>=level.masteryCap,
    claimed:!!s.claims['trophy-'+level.id]};
}

export function calendarFor(s,day=localDay()){
  const c=readCalendar(s.calendar);
  const canClaim=day>c.day, index=canClaim?c.visits%7:Math.max(0,c.visits-1)%7;
  const start=s.firstWeek?.start;
  const [trackId,title,track,art]=(start!=null&&firstInvitations[day-start])||events[day%events.length];
  const gift=s.welcome?null:prizeCar(s);
  const rewards=[{credits:60},{cards:2},{credits:120},{cards:4},{credits:180},{cards:6},
    gift?{gift}:s.welcome&&s.owned.length<catalogSize?{cards:8}:{credits:800}];
  return {day,index,canClaim,rewards,reward:rewards[index],visits:c.visits,
    invitation:{day,trackId,title,track,art,bonus:100,completed:c.event>=day,seen:c.invited>=day}};
}

export function deliverCar(s,id){
  if(!id||s.owned.includes(id))throw Error('Este coche ya está en tu garaje');
  s.owned.push(id);
  s.levels[id]=1;
}

// Keep an earned, unopened pack across midnight. Partial sets expire locally.
const rotation=['world-sahara','fuji-lake','brasil-lama','world-norway','mallorca-palma',
  'sweden-mill','iceland-arenas','sahara-palmeral','fuji-train','norway-eight',
  'brasil-quedas','iceland-valle','sweden-skog','sahara-macizo','fuji-pass'];
export function missions(s,today){
  const prior=s.missions;
  const keep=prior&&(prior.day>=today||prior.mask===31);
  const {day,batch,mask}=keep?prior:{day:today,batch:0,mask:0};
  const finished=batch===3,ready=mask===31;
  const start=(day*7+Math.min(batch,2)*5)%rotation.length;
  const rows=['Duelo','Carrera','Crono','Carrera','Crono'].map((label,i)=>({
    label,trackId:rotation[(start+i)%rotation.length],done:finished||!!(mask&(1<<i)),
    mode:label==='Crono'?'practice':'race',count:label==='Duelo'?2:4,
    key:[day,batch,i].join('-')
  }));
  return {day,batch,mask,rows,ready,finished,count:rows.filter(r=>r.done).length};
}

export function missionGrid(s,today,key){
  const set=missions(s,today),row=set.rows.find(r=>r.key===key);
  if(!row||row.done||set.day!==today)throw Error('Esta prueba ya no está disponible.');
  return {mode:row.mode,trackId:row.trackId,count:row.count,laps:1,carCategory:'same-model',
    interaction:row.mode==='race'?'contact':'ghost'};
}
export function finishMission(s,today,a){
  const set=missions(s,today),i=set.rows.findIndex(r=>r.key===a.mission);
  if(i<0||set.day!==today||set.rows[i].done)return 0;
  s.missions={day:today,batch:set.batch,mask:set.mask|(1<<i)};
  return set.count+1;
}
