export const stages=[
  ['world-sahara','Vuelta al oasis','Duelo',2,['stratos']],
  ['fuji-lake','Lago espejo','Sprint',4,['hachiro','aichi','bambino']],
  ['brasil-lama','Río de barro','Clasificatoria',4,['coda','dune','willy']],
  ['sahara-cumbre','Paso del Atlas','Rally',8,['coda','stratos','dune','apex','kafer','delta','mustang']],
  ['norway-sunrise','Primer sol','Salida escalonada',8,['aichi','neun','willy','hachiro','stratos','modena','apex']],
  ['mallorca-formentor','Formentor','Gran final',12,['apex','woking','spyder','neun','mustang','stratos','modena','aichi','sovereign','dune','bambino']]
].map(([track,title,mode,count,pool],i)=>({track,title,mode,count,pool,qualifying:i===2||i===4}));
export const jobs=[
 ['Motor Élite','Más empuje al acelerar.','engine'],
 ['Caja secuencial','Sal más rápido de las curvas.','gears'],
 ['Diferencial de competición','Más agarre al abrir gas.','differential'],
 ['Llantas de malla','Un nuevo perfil para el Silver.','rims'],
 ['Kit de carrocería','Ensanches y aerodinámica de competición.','bodykit'],
 ['Librea especial','El toque final para la segunda mitad.','aeroPrint']
];
export const rewards=['coda','stratos','bambino','neun','apex'];
export const topics=['Control del coche','Sensación de velocidad','Equilibrio de dificultad','Comportamiento de los rivales','Variedad de circuitos','Gráficos','Sonido','Mejoras del garaje','Recompensas','Ganas de volver a jugar'];
export const carId='fairwind';
// Derive once from completed finishes. Reloading the prize page cannot multiply the grant.
export function collection(s){
  const won=s.results.length===stages.length&&valid(s);
  return {owned:won?[carId,...rewards]:[carId],credits:won?25000:0,gems:won?500:0};
}
export function build(installed){
  const grades=[0,1,2].map(i=>installed>i?3:0).concat(0);
  return {grades,level:Math.min(installed,3)+1,kit:{rims:installed>=4?2:0,bodykit:installed>=5?3:0,aeroPrint:installed>=6?1:0}};
}
export function fresh(){return {id:crypto.randomUUID(),results:[],installed:0,screen:'intro'};}
export function valid(s){
  if(!s||!Array.isArray(s.results)||!Number.isInteger(s.installed)||typeof s.id!=='string'||!/^[a-f0-9-]{36}$/.test(s.id))return false;
  const n=s.results.length;
  if(n>6||s.results.some((r,i)=>!r||!Number.isFinite(r.seconds)||r.seconds<=0||!Number.isInteger(r.place)||r.place<1||r.place>stages[i].count))return false;
  if(s.installed<0||s.installed>6||n<3&&s.installed||n>3&&s.installed!==6)return false;
  switch(s.screen){
    case 'intro':return n===0;
    case 'drive':case 'resume':return n<6&&(n!==3||s.installed===6);
    case 'garage':return n===3;
    case 'prizes':case 'survey':case 'thanks':return n===6;
    default:return false;
  }
}
export function advance(s,event,data){
  const next={...s};
  if(['intro','resume'].includes(s.screen)&&event==='play')next.screen='drive';
  else if(s.screen==='drive'&&event==='exit')next.screen='resume';
  else if(s.screen==='drive'&&event==='finish'){
    next.results=s.results.concat(data);
    next.screen=next.results.length===3?'garage':next.results.length===6?'prizes':'drive';
  }else if(s.screen==='garage'&&event==='install'&&s.installed<6)next.installed++;
  else if(s.screen==='garage'&&event==='play'&&s.installed===6)next.screen='drive';
  else if(s.screen==='prizes'&&event==='replay')next.screen='survey';
  else if(s.screen==='survey'&&event==='sent')next.screen='thanks';
  else if(s.screen==='thanks'&&event==='restart')return fresh();
  else throw Error('Acción fuera de la ruta');
  if(!valid(next))throw Error('Resultado inválido');
  return next;
}
export function configure(trial,vehicles,upgrade,s){
  const i=s.results.length,stage=stages[i],cfg=trial.settings;
  if(cfg.track.id!==stage.track||cfg.vehicle.id!==carId)throw Error('Salida incorrecta');
  const {level,grades,kit}=build(s.installed);
  cfg.vehicle=upgrade(cfg.vehicle,level,5,grades,kit);
  const vehiclePool=stage.pool.map(id=>vehicles.find(v=>v.id===id));
  if(vehiclePool.includes(undefined))throw Error('Falta un rival');
  Object.assign(cfg.raceRules,{count:stage.count,laps:1,vehiclePool,seed:771+i,fieldLevels:'uniform',difficulty:i<3?'novice':'club',startPosition:stage.qualifying?1:Math.ceil(stage.count/2)});
  return trial;
}
