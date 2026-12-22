import {atlasSections} from './sahara-stages.js';
import {SURFACES,WEATHER} from './config.js';
import {fingerprint,validTime} from './results.js';
import {formatTime} from './physics.js';
import {carBand,scoreLabel} from './car-progression.js';
import {garageScore} from './vehicle-regulations.js';
import {workshopThumb} from './workshop-thumbs.js';
import {VEHICLES} from './game-catalog.js';
import {garageClass,garageClasses,garageClassLabel} from './garage-order.js';
import {showroomMake,marques} from './showroom-marques.js';
import {playgroundTracks,resolvePlayground} from './playground.js';
import {circuitPreview} from './circuit-preview.js';
import {driverHeader} from './driver-home.js';
import {clubIcon} from './club-ui.js';

const base=(import.meta.env?.BASE_URL??'/')+'assets/prl/';
const esc=str=>String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arrow=clubIcon('caret-right');
const vehicle=id=>VEHICLES.find(v=>v.id===id);
const brand=v=>showroomMake(v.model);
const groups=[
  ['sahara','Sáhara'],['norway','Noruega'],['sweden','Suecia'],['fuji','Japón','japan'],
  ['brasil','Brasil'],['iceland','Islandia'],['mallorca','Mallorca']
];
const towns={
  puerto:'Puerto',aserradero:'Aserradero',faro:'Faro','world-woodland':'Bosque',
  'world-grandprix':'Parque de competición','world-amalfi':'Amalfi','world-tokyo':'Tokio',
  'world-bund':'Shanghái','world-pyrenees':'Pirineos','world-reunion':'Reunión',
  'lawson-superstar-v1':'Lawson'
};
function venue(t){
  if(t.savedEditor)return {name:'Mis circuitos'};
  for(const [key,name,badge=key] of groups){
    if(t.id.startsWith(key+'-')||t.id==='world-'+key)return {name,badge};
  }
  if(t.pro?.pocket)return {name:t.pro.pocket.region};
  if(t.pro)return {name:t.region.split(' · ')[0]};
  if(t.id.startsWith('gp-'))return {name:t.name.split(' · ')[0]};
  if(t.id.startsWith('kit-'))return {name:'Parque de circuitos'};
  return {name:towns[t.id]||t.name};
}
const shortTitle=t=>t.name.startsWith(venue(t).name+' · ')?t.name.slice(venue(t).name.length+3):t.name;
export function practiceLocations(tracks){
  const map=new Map();
  for(const t of tracks){
    if(t.editorError)continue;
    const place=venue(t);
    if(!map.has(place.name))map.set(place.name,{...place,tracks:[]});
    map.get(place.name).tracks.push(t);
  }
  return [...map.values()].sort((a,b)=>Number(!!b.badge)-Number(!!a.badge)||a.name.localeCompare(b.name,'es'));
}
export const practiceCars=(category,make)=>VEHICLES.filter(v=>garageClass(v)===category&&(!make||brand(v).name===make));
export const practiceMakes=category=>marques.filter(m=>practiceCars(category,m.name).length).sort((a,b)=>a.name.localeCompare(b.name,'es'));

// This selection belongs to Libre. Nothing here changes the garage, the
// saved grid, the current championship or the set of campaign circuits.
export function practiceMenu(vehicleId,trackId,storage){
  const places=practiceLocations(playgroundTracks(undefined,storage));
  const tracks=places.flatMap(p=>p.tracks);
  return {places,tracks,step:'ready',vehicleId:vehicle(vehicleId)?.id??VEHICLES[0].id,
    trackId:tracks.some(t=>t.id===trackId)?trackId:'world-sahara'};
}
const previous={category:'ready',make:'category',car:'make',location:'ready',track:'location'};
export function selectPractice(menu,action,value){
  switch(action){
    case 'cancel':menu.step='ready';break;
    case 'back': menu.step=previous[menu.step]||'ready';break;
    case 'category':case 'location':menu.step=action;break;
    case 'make':
      if(!garageClasses.includes(value))return false;
      menu.category=value;menu.step=action;break;
    case 'car':
      if(!practiceCars(menu.category,value).length||!value)return false;
      menu.make=value;menu.step=action;break;
    case 'vehicle':
      if(!practiceCars(menu.category,menu.make).some(v=>v.id===value))return false;
      menu.vehicleId=value;menu.step='ready';break;
    case 'track':
      if(!menu.places.some(p=>p.name===value))return false;
      menu.location=value;menu.step=action;break;
    case 'circuit':
      if(!menu.places.find(p=>p.name===menu.location)?.tracks.some(t=>t.id===value))return false;
      menu.trackId=value;menu.step='ready';break;
    default:return false;
  }
  return true;
}
export function practiceTrial(menu,camera){
  const {trackId,vehicleId}=menu;
  const track=menu.tracks.find(t=>t.id===trackId);
  if(!track||!vehicle(vehicleId))return null;
  const p=resolvePlayground({mode:'practice',vehicleId,trackId,camera,carCategory:'any',width:'original',
    weather:'track',surface:'track',interaction:'ghost',laps:1},[track]);
  if(p.error||p.settings.vehicle.id!==vehicleId||p.settings.track.id!==trackId)return null;
  return {settings:p.settings,title:track.name,freePractice:true,practiceScore:garageScore(null,p.settings.vehicle)};
}

function shot(v){
  const hd=['s15','borough','raptor'].includes(v.model)?'-hd':'';
  return `<img class="free-car" src="${base}shots/${v.model}/ataque${hd}.webp" alt="">`;
}
const insignia=m=>`<svg class="free-make" viewBox="0 0 88 42" aria-hidden="true"><path fill="${m.tone}" fill-rule="evenodd" d="${m.path}"/></svg>`;
function scene(t){
  if(t.savedEditor)return '';
  if(t.pro?.pocket)return `<img class="free-scene" src="${base}pocket/${esc(t.pro.pocket.slug)}.webp" alt="" loading="lazy">`;
  const src=['sahara-macizo','sahara-palmeral','sahara-cumbre'].includes(t.id)?'world-sahara':t.id;
  return `<img class="free-scene" src="${base}courses/${esc(src)}.webp" alt="" loading="lazy">`;
}
const badge=place=>place.badge?`<img class="free-badge" src="${base}locations/${place.badge}.svg" alt="">`:clubIcon('map-pin');
function ribbon(action,label,value,logo){
  return `<button type="button" class="free-ribbon" data-practice="${action}">${logo}<span><small>${esc(label)}</small><strong>${esc(value)}</strong></span>${arrow}</button>`;
}
const previews=new WeakMap();
function preview(t){
  if(!previews.has(t))previews.set(t,circuitPreview(t));
  return previews.get(t);
}
function posterBand(vehicle,state){
  const band=carBand(garageScore(state,vehicle));
  return `<span class="poster-band" style="--band:${band.color}" aria-label="Clase ${band.name}">${band.name}</span>`;
}

function grid(menu,ready,history){
  const v=vehicle(menu.vehicleId),m=brand(v),track=menu.tracks.find(t=>t.id===menu.trackId);
  const place=venue(track);
  return `<div class="free-cover">
      ${scene(track)}
      <h1><i class="poster-brand" aria-label="PRL" role="img"></i><b>Carrera Libre</b></h1>
      <img class="free-car" src="${esc(workshopThumb(v.id))}" alt="">${posterBand(v,null)}${racePosterInfo(track)}
    </div>
    ${ribbon('category',garageClassLabel(garageClass(v))+' · '+m.name,v.modelName,insignia(m))}
    ${ribbon('location',place.name,shortTitle(track),badge(place))}
    <button class="pilot-launch" type="button" data-practice="start" ${ready?'':'disabled'}>${ready?'Entrenar':'Preparando…'} ${clubIcon('arrow-right')}</button>
    ${practiceResults(track,history)}
    <p>Todos los coches disponibles · Sin coste ni premios</p>`;
}
function picker(menu){
  const {step,category,make,location,vehicleId,trackId}=menu;
  const title={category:'Categoría',make:'Marca',car:'Coche',location:'Localización',track:'Circuito'}[step];
  const context={category:'Libre',make:garageClassLabel(category),car:garageClassLabel(category)+' · '+make,location:'Libre',track:location}[step];
  const tile=(action,id,art,name,detail='',selected=false)=>`<button type="button" data-practice="${action}" data-value="${esc(id)}"${selected?' aria-current="true"':''}>
      ${art}<strong>${esc(name)}</strong>${detail?`<small>${esc(detail)}</small>`:''}</button>`;
  const count=n=>n===1?'1 coche':n+' coches';
  let items;
  if(step==='category'){
    const covers={Standard:'borough',Sports:'s15',Offroad:'raptor',Supersports:'p1'};
    items=garageClasses.map(c=>{
      const list=practiceCars(c);
      return tile('make',c,shot(list.find(v=>v.model===covers[c])||list[0]),garageClassLabel(c),count(list.length),c===garageClass(vehicle(vehicleId)));
    });
  }else if(step==='make'){
    items=practiceMakes(category).map(m=>tile('car',m.name,insignia(m),m.name,count(practiceCars(category,m.name).length),
      practiceCars(category,m.name).some(v=>v.id===vehicleId)));
  }else if(step==='car'){
    items=practiceCars(category,make).map(v=>tile('vehicle',v.id,shot(v),v.modelName,'',v.id===vehicleId));
  }else if(step==='location'){
    items=menu.places.map(p=>tile('track',p.name,scene(p.tracks[0])+badge(p),p.name,
      p.tracks.length===1?'1 circuito':p.tracks.length+' circuitos',p.tracks.some(t=>t.id===trackId)));
  }else{
    items=menu.places.find(p=>p.name===location).tracks.map(t=>{
      const map=preview(t);
      return tile('circuit',t.id,scene(t)+map.svg,shortTitle(t),map.length+' km · '+(t.pointToPoint?'Tramo':'Circuito'),t.id===trackId);
    });
  }
  return `<div class="free-heading"><button type="button" data-practice="back" aria-label="Volver">${clubIcon('caret-right')}</button>
    <div><small>${esc(context)}</small><h1>${title}</h1></div>
    <button type="button" data-practice="cancel" aria-label="Cancelar selección">${clubIcon('x')}</button></div>
    <div class="free-options" data-step="${step}">${items.join('')}</div>`;
}
export function renderPractice(league,menu,ready,history){
  return `<section id="playground-form" class="journey-home pilot-home" data-journey-content data-journey-view="free">
    ${driverHeader(league)}<div class="free-pit">${menu.step==='ready'?grid(menu,ready,history):picker(menu)}</div></section>`;
}

// Libre has stock performance, even when the displayed paint comes from the garage.
const practiceKey=t=>'prl.libre.times.v1.'+t.id+(t.savedEditor?'.'+fingerprint([t.points,t.layout,t.width,t.zones]):'');
const validEntry=e=>e&&vehicle(e.id)&&validTime(e.time)&&Number.isSafeInteger(e.score)&&e.score>=0&&e.score<10000;
export class PracticeTimes{
  constructor(storage){this.storage=storage;this.unsaved=new Map();}
  read(track){
    const key=practiceKey(track);
    if(this.unsaved.has(key))return this.unsaved.get(key);
    try{
      const data=JSON.parse(this.storage?.getItem(key)||'null');
      if(validEntry(data?.best)&&Array.isArray(data.recent))
        return {best:data.best,recent:data.recent.slice(0,4).filter(validEntry)};
    }catch{/* An invalid entry must not prevent starting a practice. */}
    return {best:null,recent:[]};
  }
  finish(trial,time,splits){
    if(!trial?.freePractice||trial.settings?.mode!=='practice'||!validTime(time))return;
    const {track,vehicle:v}=trial.settings;
    const entry={id:v.id,time,score:trial.practiceScore};
    if(!validEntry(entry))return;
    if(splits)entry.splits={...splits};
    const {best,recent}=this.read(track);
    // Keep a fourth car so that taking the record never leaves a hole in the list.
    const next={best:!best||time<best.time?entry:best,
      recent:[entry,...recent.filter(e=>e.id!==entry.id)].slice(0,4)};
    const key=practiceKey(track);
    try{
      if(this.storage){this.storage.setItem(key,JSON.stringify(next));this.unsaved.delete(key);return;}
    }catch{/* Storage quota reached. Keep the results for this session. */}
    this.unsaved.set(key,next);
  }
  board(track){
    const {best,recent}=this.read(track);
    return {best,others:recent.filter(e=>e.id!==best?.id).slice(0,3)};
  }
}

function practiceResults(track,history){
  const {best,others}=history?.board(track)??{};
  if(!best)return '';
  const row=(e,index)=>`<li><em>${index===0?'Tu récord':String(index).padStart(2,'0')}</em>
    <strong>${esc(vehicle(e.id).modelName)}</strong><span style="--band:${carBand(e.score).color}">${scoreLabel(e.score)}</span><b>${formatTime(e.time)}</b></li>`;
  return `<section class="free-times" aria-label="Tus tiempos">
    <ol aria-label="Tu récord · Últimos tiempos de otros coches">${[best,...others].map(row).join('')}</ol>
    ${history.unsaved.has(practiceKey(track))?'<small>Solo en esta sesión</small>':''}
  </section>`;
}

// Labels remain available to screen readers even when the row is icon-only.
const specIcons=[
  '<path d="M5 18h13a4 4 0 0 0 0-8H7a3 3 0 0 1 0-6h10"/><circle cx="19" cy="4" r="2"/><circle cx="4" cy="18" r="2"/>',
  '<path d="M3 20 8 4h8l5 16M12 5v3m0 4v2m0 4v2"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  '<path d="M7 11a5 5 0 1 1 9-3M5 4 4 3m7-1v1M2 9h2m14-5 1-1M7 20a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.5 3.5 0 0 1 0 7Z"/>'
];
const posterMaps=new WeakMap();
function racePosterInfo(track){
  if(!posterMaps.has(track))posterMaps.set(track,circuitPreview(track,{adaptive:true}));
  const map=posterMaps.get(track),id=track.id;
  const time=id==='fuji-train'||id==='iceland-aurora'?'Noche':
    id==='norway-sunrise'?'Amanecer':id==='mallorca-formentor'||track.weather==='sunset'?'Ocaso':'Día';
  const surface=track.environmentTheme==='sahara'?'Arena':
    track.environmentTheme==='norway'&&id!=='norway-sunrise'?'Nieve':
    id==='brasil-lama'?'Barro':id==='sweden-mill'||id==='sweden-skog'||id==='norway-sunrise'?'Mixto':
    SURFACES[track.surface]?.name??'Mixto';
  const weather=track.weather==='sunset'?'Despejado':WEATHER[track.weather]?.name??'Variable';
  const data=[['Longitud',map.length+' km'],['Firme',surface],['Hora',time],['Clima',weather]];
  return `<div class="poster-route" aria-hidden="true">${map.svg}</div>
    <dl class="poster-specs" aria-label="Condiciones de salida">${data.map(([k,v],i)=>`<div><dt><span>${k}</span><svg aria-hidden="true" viewBox="0 0 24 24">${specIcons[i]}</svg></dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

// Prefer authored changes of scenery. Reserve enough distance for the run to the flag.
export class FreeStage{
  constructor(circuit,best){
    const {length,config}=circuit;
    const sections=config.id==='sahara-cumbre'?Object.values(atlasSections).map(s=>s.metres):
      Object.values(config.markers??config.nord??{}).map(i=>circuit.layout?.sections[i]?.from);
    this.length=length;
    this.end=circuit.at(1);
    this.gates=[];
    const count=Math.min(4,Math.floor(length/500)-1);
    for(let i=1;i<=count;i++){
      const target=length*i/(count+1);
      const low=(this.gates.at(-1)??0)+500,high=length-500*(count+1-i);
      const candidates=sections.filter(m=>m>=low&&m<=high&&Math.abs(m-target)<length*.09);
      const closest=candidates.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0];
      this.gates.push(Math.round(closest??Math.max(low,target)));
    }
    this.reference=best?.splits;
    this.splits={};
    this.lastShown=0;
    this.next=0;
    this.nose=null;
  }
  notice(now){return now-this.lastShown<2.6?this.message:null;}
  step(timer,dt,p,car){
    const prev=timer.previous,gate=this.gates[this.next];
    const rescue=car.respawned||car.rally?.respawn;
    if(gate!==undefined&&p*this.length>=gate){
      this.next++;
      if(!rescue&&prev*this.length<gate&&p-prev<=.06){
        const time=timer.elapsed+dt*(gate/this.length-prev)/(p-prev);
        this.splits[gate]=time;
        if(time-this.lastShown>=15){
          this.lastShown=time;
          const ref=this.reference?.[gate],gap=time-ref;
          this.message='P'+this.next+' · '+formatTime(time);
          if(Number.isFinite(ref))this.message+=' · '+(gap<0?'−':'+')+Math.abs(gap).toFixed(2)+' s';
        }
      }
    }
    // Intersect the front bumper with the actual portal plane. LapTracker still
    // enforces all eight ordered gates and owns the final time and ghost clock.
    if(p>.96&&!rescue){
      const end=this.end,v=car.vehicle;
      const half=v.bodyLength/2||v.design?.halfLength||(v.id==='coda'?1.5:1.675);
      const d=(car.x-end.x)*Math.sin(end.heading)+(car.z-end.z)*Math.cos(end.heading)
        +half*Math.cos(car.heading-end.heading);
      const before=this.nose;
      this.nose=d;
      if(before<0&&d>=0&&prev>.96&&timer.nextGate===8&&car.road.edgeDistance<=0)
        return timer.step(dt*(-before)/(d-before),1);
    }else this.nose=null;
    return timer.step(dt,p);
  }
}
