import { Circuit } from './circuit.js';
export function circuitPreview(track,{adaptive=false}={}){
  const circuit=new Circuit(track),points=circuit.samples.filter((_,i)=>i%4===0);
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z),minX=Math.min(...xs),minZ=Math.min(...zs);
  const width=Math.max(...xs)-minX,height=Math.max(...zs)-minZ,viewHeight=adaptive?Math.max(85,Math.min(360,180*height/Math.max(1,width))):120;
  const scale=Math.min(154/Math.max(1,width),(viewHeight-26)/Math.max(1,height));
  const project=p=>`${((p.x-minX)*scale+(180-width*scale)/2).toFixed(2)},${((p.z-minZ)*scale+(viewHeight-height*scale)/2).toFixed(2)}`;
  const start=project(points[0]).split(','),end=project(circuit.samples.at(-1)).split(',');
  const goal=track.pointToPoint?`<circle class="stage-end" cx="${end[0]}" cy="${end[1]}" r="4.5" fill="#ff6741" stroke="white" stroke-width="1.5"/>`:'';
  return {length:(circuit.length/1000).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2}),svg:`<svg viewBox="0 0 180 ${viewHeight}" fill="none" aria-hidden="true"><polyline points="${points.map(project).join(' ')} ${circuit.closed?project(points[0]):project(circuit.samples.at(-1))}" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><circle class="circuit-start" cx="${start[0]}" cy="${start[1]}" r="4" fill="currentColor"/>${goal}</svg>`};
}

import {SURFACES,WEATHER} from './config.js';
const base=(import.meta.env?.BASE_URL??'/')+'assets/prl/';
const esc=str=>String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function courseScene(t,className='free-scene'){
  if(t.savedEditor)return '';
  if(t.pro?.pocket)return `<img class="${className}" src="${base}pocket/${esc(t.pro.pocket.slug)}.webp" alt="" loading="lazy">`;
  // Crop the desert captures above the player car. Atlas uses the ridge at the horizon.
  const focus={'sahara-palmeral':20,'sahara-macizo':32,'sahara-cumbre':0}[t.id];
  const file=focus===undefined?esc(t.id)+'.webp':(t.id==='sahara-cumbre'?'sahara-macizo':t.id)+'.jpg';
  return `<img class="${className}" src="${base}courses/${file}" alt="" loading="lazy"${focus===undefined?'':' style="--focus:'+focus+'%"'}>`;
}

// Labels remain available to screen readers even when the row is icon-only.
const specIcons=[
  '<path d="M5 18h13a4 4 0 0 0 0-8H7a3 3 0 0 1 0-6h10"/><circle cx="19" cy="4" r="2"/><circle cx="4" cy="18" r="2"/>',
  '<path d="M3 20 8 4h8l5 16M12 5v3m0 4v2m0 4v2"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  '<path d="M7 11a5 5 0 1 1 9-3M5 4 4 3m7-1v1M2 9h2m14-5 1-1M7 20a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.5 3.5 0 0 1 0 7Z"/>'
];
const posterMaps=new WeakMap();
export function racePosterInfo(track){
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
