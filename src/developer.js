import {brasilSections} from './brasil-stage.js';
import {fujiSections} from './fuji-stage.js';
import {mallorcaSections} from './mallorca-stage.js';
import {icelandSections} from './iceland-stage.js';
import {currentCourses,forestStudies,studyLayout} from './course-roster.js';
import {resolvePlayground} from './playground.js';
import {atlasSections} from './sahara-stages.js';
import {winterSections,springSections} from './winter-pass.js';
import {circuitPreview} from './circuit-preview.js';
import {clubIcon} from './club-ui.js';
import {garageSections} from './garage-order.js';
import {workshopThumb} from './workshop-thumbs.js';
import {League} from './league.js';
import {testStorage} from './test-profile.js';
import {applyCheat} from './cheats.js';
import {upgradedVehicle} from './economy-config.js';
import {resolveWorkshopKit} from './workshop-vehicle.js';
import {loadout,carLevel,carTone,scoreLabel} from './car-progression.js';

import {VEHICLES} from './game-catalog.js';
import {trialFields} from './race.js';
import {GHOST_LAPS} from './ghost-challenge.js';
import {START_INTERVAL} from './rally-qualifying.js';

const base=import.meta.env?.BASE_URL??'/';
const routes=[
  ['sahara-cumbre','Ascenso y descenso · 4 min aprox.'],
  ['norway-cascade','Del hielo al pueblo · 3–4 min'],
  ['norway-eight','Viaducto, horquilla y cambios de rasante'],
  ['norway-sunrise','Amanecer, horquillas y salto · 4 min'],
  ['sweden-skog','Tres bifurcaciones · Lluvia a partir del minuto 1'],
  ['sweden-mill','Aserradero ×2 · Curvas abiertas y bosque cerrado'],
  ['fuji-lake','Amanecer entre cerezos · Sprint junto al lago'],
  ['fuji-pass','Puerto bajo la lluvia · Curvas de radio decreciente'],
  ['fuji-train','Hora azul · El viaducto y la aldea'],
  ['brasil-costa','Amazonia · Favela · Playa al atardecer'],
  ['brasil-quedas','Aguacero · Puente y cascadas'],
  ['brasil-lama','Roderas · Saltos y barro bajo el sol'],
  ['iceland-arenas','Oleaje · Arena negra y viento lateral'],
  ['iceland-valle','Pozas turquesa · Géiseres y vapor'],
  ['iceland-lava','Horquillas · Volcán en erupción · Salto'],
  ['iceland-aurora','Glaciares · Descenso nocturno y auroras'],
  ['mallorca-palma','De la marina a La Seu · Chubasco en el casco antiguo'],
  ['mallorca-tramuntana','Olivos, viento y horquillas · Tranvía de Sóller'],
  ['mallorca-formentor','Albercutx · Ocaso y tormenta en el faro'],
  ['world-norway','Noruega · Nieve y placas de hielo'],
  ['world-sahara','Curvas rápidas y dunas'],
  ['sahara-palmeral','Puente de madera y salto'],
  ['sahara-macizo','Puerto y doble salto']
];
let menu;
export function developerCourses(){
  if(!menu){
    const presets=currentCourses();
    menu=routes.map(([id,description])=>{
      const track=presets.find(t=>t.id===id);
      const {length,svg}=circuitPreview(track);
      return {id,description,track,length,svg,title:track.name.replace(/^(Sáhara|Noruega|Suecia|Japón|Brasil|Islandia|Mallorca) · /,'')};
    });
  }
  return menu;
}

// Only built-in courses enter this mode. Never consume a league entry, use a
// custom track with a colliding id, or replace the player's usual grid.
export function developerPractice(trackId,sector,vehicleId,options={}){
  const study=forestStudies().find(s=>s.track.id===trackId);
  const route=study?studyLayout(study,options.width,options.art):developerCourses().find(r=>r.id===trackId);
  if(!route||sector&&(!route.track.pointToPoint&&!route.track.mallorca&&!route.track.iceland||!Object.hasOwn(mallorcaSections[route.track.mallorca]??icelandSections[route.track.iceland]??brasilSections[route.track.brasil]??fujiSections[route.track.japan]??(route.track.spring?springSections:route.track.nord?winterSections:atlasSections),sector)))return null;
  const prepared=resolvePlayground({trackId,mode:'practice',vehicleId,carCategory:'any',
    camera:'chase-high',weather:'track',surface:'track',width:'original',pace:'normal',laps:1},[route.track]);
  if(prepared.error||prepared.settings.vehicle.id!==vehicleId)return null;
  const ghost=options.ghostMode&&!sector&&!route.track.pointToPoint&&!route.track.singleLap;
  return {settings:prepared.settings,title:route.title??route.track.name,sector,look:route.look,...(ghost?{ghostMode:true}:{})};
}

// Keep this local field out of league entries, prizes and saved presets.
// Four distinct rally bodies let the renderer batch by model on mobile.
export function developerRace(trackId,vehicleId,rivals=15,qualifying=false,options={}){
  if(!trialFields.includes(rivals))return null;
  const trial=developerPractice(trackId,null,vehicleId,{...options,ghostMode:false});
  if(!trial)return null;
  trial.settings.mode='race';
  Object.assign(trial.settings.raceRules,{count:rivals+1,qualifying,laps:qualifying||trial.settings.track.pointToPoint||trial.settings.track.singleLap?1:3,interaction:qualifying?'ghost':'contact',
    vehiclePool:VEHICLES.filter(v=>['apex','delta','stratos','turbine'].includes(v.id))});
  return trial;
}

export function developerLink(){
  return `<button type="button" class="dev-link" data-journey-nav="developer">
    ${clubIcon('road-horizon')}<strong>Developer</strong><span>Mallorca · Islandia · Brasil · Japón · Suecia · Noruega · Sáhara</span>${clubIcon('caret-right')}</button>`;
}

// Copy on write, held only for this page. No cheat flag or real wallet writes.
export function developerWorkshop(){
  const changes=new Map();
  const storage=testStorage(null,{
    getItem:key=>changes.get(key)??null,
    setItem:(key,value)=>changes.set(key,value)
  });
  const sandbox=new League(storage);
  sandbox.transaction(s=>{
    applyCheat(s,'all');
    applyCheat(s,'funds');
    applyCheat(s,'cards');
    s.gems=10000;
    s.claims.founders=true;
    s.packItems={};
  });
  return sandbox;
}

export function developerVehicle(league,vehicle){
  const {id}=vehicle;
  const grades=loadout(league.state,id).map(slot=>slot.grade);
  return upgradedVehicle(vehicle,league.state.levels[id],5,grades,resolveWorkshopKit(id));
}

// The Pro field competes with the player's exact build, including fitted grades.
export function developerGrid(settings,difficulty){
  if(settings.mode!=='race'||!['novice','club','expert'].includes(difficulty))return;
  Object.assign(settings.raceRules,{difficulty,fieldLevels:'uniform'});
  if(difficulty==='expert')settings.raceRules.vehiclePool=[settings.vehicle];
}

export function developerCarBar(id){
  const car=VEHICLES.find(v=>v.id===id)??VEHICLES[0];
  return `<div class="dev-car-bar">
    <button type="button" id="dev-car" value="${car.id}" aria-label="Elegir coche · ${car.name}">
      <img src="${workshopThumb(car.id,'meta')}" alt="">
      <span><small>Elegir coche</small><strong>${car.name}</strong></span>${clubIcon('caret-right')}
    </button>
    <button type="button" data-dev-shop="${car.id}">${clubIcon('wrench')}Taller</button>
  </div>`;
}

export function developerCollection(league,favorites,selected){
  const sections=garageSections(VEHICLES,league,favorites);
  return `<section class="dev-collection" aria-label="Garaje de pruebas">
    <div class="dev-heading"><button type="button" data-dev-back aria-label="Volver a Developer">${clubIcon('arrow-right')}</button>
      <h1>Elegir coche</h1><b>${VEHICLES.length} coches</b></div>
    <p>Personaliza gratis en el taller. Los cambios duran hasta que recargues.</p>
    ${sections.map(({name,cars})=>`<details open>
      <summary>${name}<small>${cars.length}</small>${clubIcon('caret-down')}</summary>
      <div class="pit-grid">${cars.map(v=>{
        const level=carLevel(league.state,v,resolveWorkshopKit(v.id));
        return `<div class="dev-card" style="--car-tone:${carTone(level)}">
          <button type="button" data-dev-pick="${v.id}" aria-pressed="${v.id===selected}" aria-label="Elegir ${v.name}">
            <b class="car-rating" style="--band:${carTone(level)}">${scoreLabel(level)}</b>
            <img src="${workshopThumb(v.id,'meta')}" alt="" loading="lazy">
            <strong>${v.name}</strong>
          </button>
          <button type="button" data-dev-shop="${v.id}" aria-label="Taller · ${v.name}">${clubIcon('wrench')} Taller</button>
        </div>`;
      }).join('')}</div></details>`).join('')}
  </section>`;
}

export function developerMenu(league,favorites,vehicleId,cheats,back,rivals=15,telemetry=false,studies={},difficulty='expert'){
  const raceButton=r=>`<div class="dev-grid"><button type="button" data-dev-race="${r.id}">${clubIcon('flag-checkered')} Carrera · ${r.track.pointToPoint?'Tramo completo':r.track.singleLap?'1 vuelta':'3 vueltas'} ${clubIcon('arrow-right')}</button>
    <button type="button" data-dev-race="${r.id}" data-qualify>${clubIcon('timer')} Clasificatoria · Cada ${START_INTERVAL} s</button>
    ${r.track.pointToPoint||r.track.singleLap?'':`<button type="button" data-dev-ghost="${r.id}">${clubIcon('timer')} VS Fantasma · ${GHOST_LAPS} vueltas</button>`}</div>`;
  const [atlas,pass,loop,sol,skog,mill,lake,passJP,train,costa,quedas,lama,arenas,valle,lava,aurora,palma,tramuntana,formentor,...circuits]=developerCourses();
  return `<div class="dev-menu">
    <div class="dev-heading">
      <button type="button" data-journey-nav="${back}" aria-label="Volver">${clubIcon('arrow-right')}</button>
      <h1>Developer</h1>
      ${cheats?`<button type="button" data-dev-cheats>${clubIcon('sliders-horizontal')} Cheats</button>`:''}
    </div>
    ${developerCarBar(vehicleId)}
    <div class="dev-choice"><label for="dev-field">Parrilla</label><select id="dev-field">${trialFields.map(n=>`<option value="${n}" ${n===rivals?'selected':''}>${n} IA · ${n+1} coches</option>`).join('')}</select></div>
    <div class="dev-choice"><label for="dev-level">Pilotos IA</label><select id="dev-level">
      ${[['expert','Pro · Mismo coche'],['club','Club'],['novice','Novato'],['mixed','Mixtos']].map(([id,label])=>`<option value="${id}" ${id===difficulty?'selected':''}>${label}</option>`).join('')}
    </select></div>
    <button type="button" class="dev-profiler" role="switch" aria-checked="${telemetry}" id="dev-profiler">
      <svg width="32" height="23" viewBox="0 0 32 23" fill="none" aria-hidden="true"><path d="M1 14h6l4-11 5 17 5-12 4 6h6" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/></svg>
      <span>Telemetría<small>FPS, carga de CPU y GPU en pista</small></span><i aria-hidden="true"></i>
    </button>
    ${[palma,tramuntana,formentor,arenas,valle,lava,aurora,costa,quedas,lama,lake,passJP,train].map(run=>`<section class="dev-atlas dev-north">
      <button type="button" data-dev-track="${run.id}">
        <img class="dev-art" src="${base}assets/prl/courses/${run.id}.webp" alt="">
        <span>${run.track.mallorca?'Mallorca':run.track.iceland?'Islandia':run.track.brasil?'Brasil':'Japón'} · ${run.length} km · ${run.track.pointToPoint?'Salida a meta':'Circuito'}</span>
        <strong>${run.title}</strong>
        <small>${run.description}</small>
        <b>Práctica libre · Tu fantasma ${clubIcon('arrow-right')}</b>
      </button>
      ${raceButton(run)}
      ${run.track.pointToPoint||run.track.mallorca||run.track.iceland?`<h2>Empezar en un sector</h2><div class="dev-sectors">${Object.entries(mallorcaSections[run.track.mallorca]??icelandSections[run.track.iceland]??brasilSections[run.track.brasil]??fujiSections[run.track.japan]).map(([key,label])=>
        `<button type="button" data-dev-track="${run.id}" data-sector="${key}">${label}</button>`).join('')}</div>`:''}
    </section>`).join('')}
    <section class="dev-atlas dev-north">
      <button type="button" data-dev-track="${skog.id}">
        <img class="dev-art" src="${base}assets/prl/courses/${skog.id}.webp" alt="">
        <span>Suecia · ${skog.length} km · 1 vuelta</span>
        <strong>${skog.title}</strong>
        <small>${skog.description}</small>
        <b>Práctica libre ${clubIcon('arrow-right')}</b>
      </button>
      ${raceButton(skog)}
    </section>
    <section class="dev-atlas dev-north">
      <button type="button" data-dev-track="${mill.id}">
        <img class="dev-art" src="${base}assets/prl/courses/${mill.id}.webp" alt="">
        <span>Suecia · ${mill.length} km</span>
        <strong>${mill.title}</strong>
        <small>Curvas abiertas · Asfalto, grava y tierra</small>
        <b>Práctica libre ${clubIcon('arrow-right')}</b>
      </button>
      ${raceButton(mill)}
    </section>
    <details class="dev-studies">
      <summary>Bosque y selva <small>3 trazados WIP</small></summary>
      ${forestStudies().map(({track,label,description,looks})=>{
        const {id}=track,state=studies[id]??{};
        const {length}=circuitPreview(track);
        return `<section class="dev-atlas dev-study" data-dev-study>
          <button type="button" data-dev-track="${id}">
            <img class="dev-art" src="${base}assets/prl/courses/${id}.webp" alt="">
            <span>${label} · ${length} km</span>
            <strong>${track.name}</strong>
            <small>${description}</small>
            <b>Práctica libre ${clubIcon('arrow-right')}</b>
          </button>
          <div class="dev-look">
            ${looks?`<label>Escenario<select data-study-art aria-label="Escenario de ${label}">${looks.map((name,i)=>
              `<option value="${'abc'[i]}" ${state.art==='abc'[i]?'selected':''}>${'ABC'[i]} · ${name}</option>`).join('')}</select></label>`:''}
            <label>Ancho<select data-study-width aria-label="Ancho de ${label}">
              <option value="12">12 m fijos</option>
              <option value="original" ${state.width==='original'?'selected':''}>${looks?'10 m':'10–13,2 m'} original</option>
            </select></label>
          </div>
          ${raceButton({id,track})}
        </section>`;
      }).join('')}
    </details>
    <section class="dev-atlas dev-north">
      <button type="button" data-dev-track="${loop.id}">
        <img class="dev-art" src="${base}assets/prl/courses/norway-eight.webp" alt="">
        <span>NORUEGA · WIP</span>
        <strong>${loop.title}</strong>
        <small>${loop.length} km · ${loop.description}</small>
        <b>Práctica libre · Tu fantasma ${clubIcon('arrow-right')}</b>
      </button>
      ${raceButton(loop)}
    </section>
    ${[[sol,springSections],[pass,winterSections]].map(([run,sections])=>`<section class="dev-atlas dev-north">
      <button type="button" data-dev-track="${run.id}">
        <img class="dev-art" src="${base}assets/prl/courses/${run.id}.webp" alt="">
        <span>NORUEGA · WIP</span>
        <strong>${run.title}</strong>
        <small>${run.length} km · ${run.description}</small>
        <b>Práctica libre · Tu fantasma ${clubIcon('arrow-right')}</b>
      </button>
      ${raceButton(run)}
      <h2>Empezar en un sector</h2><div class="dev-sectors">${Object.entries(sections).map(([key,label])=>
        `<button type="button" data-dev-track="${run.id}" data-sector="${key}">${label}</button>`).join('')}</div>
    </section>`).join('')}
    <section class="dev-atlas">
      <button type="button" data-dev-track="${atlas.id}">
        <img class="dev-art" src="${base}assets/prl/courses/world-sahara.webp" alt="">
        <span>SÁHARA · WIP</span>
        <strong>${atlas.title}</strong>
        <small>${atlas.length} km · ${atlas.description}</small>
        <b>Práctica libre · Tu fantasma ${clubIcon('arrow-right')}</b>
      </button>
      ${raceButton(atlas)}
      <h2>Empezar en un sector</h2><div class="dev-sectors">${['subida','ladera','cima','barranco','bajada','meta'].map(key=>
        `<button type="button" data-dev-track="${atlas.id}" data-sector="${key}">${atlasSections[key].label}</button>`).join('')}</div>
    </section>
    <h2>Circuitos de rally</h2>
    <div class="dev-courses">${circuits.map(r=>`<div class="dev-short"><button type="button" data-dev-track="${r.id}">
      ${r.svg}<span><strong>${r.title}</strong><small>${r.description}</small><em>Práctica libre · Tu fantasma</em></span><b>${r.length} km</b>${clubIcon('caret-right')}
    </button>${raceButton(r)}</div>`).join('')}</div>
    <p role="status">Tu mejor fantasma se guarda en este navegador. Sin premios.</p>
  </div>`;
}
