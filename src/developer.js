import {playgroundTracks,resolvePlayground} from './playground.js';
import {atlasSections} from './sahara-stages.js';
import {circuitPreview} from './circuit-preview.js';
import {clubIcon} from './club-ui.js';
import {garageSections} from './garage-order.js';
import {VEHICLES} from './game-catalog.js';

const base=import.meta.env?.BASE_URL??'/';
const routes=[
  ['sahara-cumbre','Ascenso y descenso · 4 min aprox.'],
  ['world-norway','Noruega · Nieve y placas de hielo'],
  ['world-sahara','Curvas rápidas y dunas'],
  ['sahara-palmeral','Puente de madera y salto'],
  ['sahara-macizo','Puerto y doble salto']
];
let menu;
export function developerCourses(){
  if(!menu){
    const presets=playgroundTracks();
    menu=routes.map(([id,description])=>{
      const track=presets.find(t=>t.id===id);
      const {length,svg}=circuitPreview(track);
      return {id,description,track,length,svg,title:track.name.replace('Sáhara · ','')};
    });
  }
  return menu;
}

// Only built-in courses enter this mode. Never consume a league entry, use a
// custom track with a colliding id, or replace the player's usual grid.
export function developerPractice(trackId,sector,vehicleId){
  const route=developerCourses().find(r=>r.id===trackId);
  if(!route||sector&&(!route.track.pointToPoint||!Object.hasOwn(atlasSections,sector)))return null;
  const prepared=resolvePlayground({trackId,mode:'practice',vehicleId,carCategory:'any',
    camera:'chase-high',weather:'track',surface:'track',width:'original',pace:'normal',laps:1},[route.track]);
  if(prepared.error||prepared.settings.vehicle.id!==vehicleId)return null;
  return {settings:prepared.settings,title:route.title,sector};
}

export function developerLink(){
  return `<button type="button" class="dev-link" data-journey-nav="developer">
    ${clubIcon('road-horizon')}<strong>Developer</strong><span>Sáhara y Noruega · ${routes.length} pistas WIP</span>${clubIcon('caret-right')}</button>`;
}

export function developerMenu(league,favorites,vehicleId,cheats,back){
  const vehicles=VEHICLES.filter(v=>league.owns(v.id));
  const cars=garageSections(vehicles,league,favorites).map(({name,cars})=>`<optgroup label="${name}">${cars.map(v=>
    `<option value="${v.id}" ${v.id===vehicleId?'selected':''}>${v.name}</option>`).join('')}</optgroup>`).join('');
  const [atlas,...circuits]=developerCourses();
  return `<div class="dev-menu">
    <div class="dev-heading">
      <button type="button" data-journey-nav="${back}" aria-label="Volver">${clubIcon('arrow-right')}</button>
      <h1>Developer</h1>
      ${cheats?`<button type="button" data-dev-cheats>${clubIcon('sliders-horizontal')} Cheats</button>`:''}
    </div>
    <div class="dev-choice"><label for="dev-car">Coche</label><select id="dev-car" aria-label="Coche de prueba">${cars}</select></div>
    <section class="dev-atlas">
      <button type="button" data-dev-track="${atlas.id}">
        <img class="dev-art" src="${base}assets/prl/courses/world-sahara.webp" alt="">
        <span>SÁHARA · WIP</span>
        <strong>${atlas.title}</strong>
        <small>${atlas.length} km · ${atlas.description}</small>
        <b>Tramo completo ${clubIcon('arrow-right')}</b>
      </button>
      <h2>Empezar en un sector</h2><div class="dev-sectors">${['subida','ladera','cima','barranco','bajada','meta'].map(key=>
        `<button type="button" data-dev-track="${atlas.id}" data-sector="${key}">${atlasSections[key].label}</button>`).join('')}</div>
    </section>
    <h2>Circuitos de rally</h2>
    <div class="dev-courses">${circuits.map(r=>`<button type="button" data-dev-track="${r.id}">
      ${r.svg}<span><strong>${r.title}</strong><small>${r.description}</small></span><b>${r.length} km</b>${clubIcon('caret-right')}
    </button>`).join('')}</div>
    <p role="status">Práctica local · Sin premios ni récords</p>
  </div>`;
}
