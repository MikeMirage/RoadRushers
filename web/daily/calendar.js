const courses=[
  ['world-sahara','Vuelta al oasis','Sáhara','Vuelta'],
  ['norway-eight','Ocho boreal','Noruega','Vuelta'],
  ['sweden-mill','Lazos del Aserradero','Suecia','Vuelta'],
  ['brasil-lama','Río de barro','Brasil','Vuelta'],
];
export const levels={world:'Mundo',continent:'Continente',eu:'Unión Europea',country:'País',region:'Región',city:'Municipio',town:'Núcleo',street:'Calle'};
export const localScope=key=>['city','town','street'].includes(key);
export const utcDay=(now=Date.now())=>new Date(now).toISOString().slice(0,10);
export function challenge(day){
  if(!/^\d{4}-\d\d-\d\d$/.test(day)||utcDay(day)!==day)throw Error('Fecha inválida');
  const index=(Date.parse(day)-Date.UTC(2026,11,23))/86400000;
  const [id,name,region,type]=courses[(index%courses.length+courses.length)%courses.length];
  return {day,id,name,region,type,laps:3,fee:100,photo:id};
}
export function areas(scope,source){
  if(['private','world'].includes(scope))return {};
  const zones={continent:source.continent};
  if(scope==='continent')return zones;
  zones.country=source.country;
  if(source.eu)zones.eu=source.eu;
  for(const key of ['region','city','town','street']){
    if(Object.keys(levels).indexOf(key)>Object.keys(levels).indexOf(scope))break;
    if(source[key])zones[key]=source[key];
  }
  return zones;
}
export function scopes({scope,zones}){
  if(scope==='private')return [];
  return Object.keys(levels).filter(key=>key==='world'||zones[key]&&!(scope==='eu'&&key==='country'));
}
export function clock(ms){
  if(!Number.isInteger(ms)||ms<0)return '—';
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');
}
export function standings(rows){
  const me=rows.findIndex(r=>r.mine);
  const ahead=rows.slice(0,Math.max(0,me)).reverse().find(r=>r.ms!=null&&r.ms<rows[me].ms);
  const from=Math.min(Math.max(0,me-4),Math.max(0,rows.length-8));
  return {visible:rows.slice(from,from+8),me:rows[me],gap:ahead?rows[me].ms-ahead.ms+1:null};
}

export function countdown(day,now){
  const remaining=Math.max(0,Math.ceil((Date.parse(day+'T00:00:00Z')+86400000-now)/1000));
  return [Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60]
    .map(n=>String(n).padStart(2,'0')).join(':');
}

// A pending lap belongs to the visibility and replay choice made at the grid.
export function sameAudience(a,b){
  return !!a&&!!b&&a.scope===b.scope&&!!a.share_replay===!!b.share_replay&&
    Object.keys(levels).every(key=>a.zones?.[key]===b.zones?.[key]);
}
