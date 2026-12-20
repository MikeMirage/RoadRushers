import {scoreLabel,carTone,tyreCompounds,tyreTerrain} from './car-progression.js';
import {gridTyres} from './workshop-store.js';
import {duelFlag} from './duel-flags.js';
import {workshopThumb} from './workshop-thumbs.js';
import { modelName } from './driver-journey.js';
import { stageType } from './rally-stage.js';
import { VEHICLES,SURFACES,WEATHER,PACES } from './game-catalog.js';
import { AI_LEVELS } from './race-driver.js';
import { CAMERA_VIEWS } from './camera-views.js';
import { CAR_CATEGORIES,carCategory,availableEligibleVehicles,vehicleOrigin,garageScore,ORIGINS } from './vehicle-regulations.js';
import { circuitPreview } from './circuit-preview.js';
import { makeRaceTrack,RaceSession } from './race.js';
import { clubIcon,clubWordmark,countryFlag } from './club-ui.js';
import { CIRCUIT_THEMES,resolvePlayground } from './playground.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const SETUP_STEPS=['circuit','rules','car'];
export function renderEligibleCards(options,state){
  const vehicles=availableEligibleVehicles(VEHICLES.filter(v=>!options.ownedVehicleIds||options.ownedVehicleIds.includes(v.id)),options.carCategory,state);
  return vehicles.map(v=>{
    const points=garageScore(state,v);
    return `<button type="button" class="race-car-card" data-race-car="${v.id}" aria-pressed="${v.id===options.vehicleId}" aria-label="Elegir ${esc(modelName(v.id))}"><span class="race-card-art"><img data-race-thumbnail="${v.id}" alt="" width="384" height="220" hidden><span class="race-thumbnail-status">Preparando miniatura…</span></span><strong>${esc(modelName(v.id))}</strong><small title="${esc(ORIGINS[vehicleOrigin(v)]||'PRL')}">${countryFlag(vehicleOrigin(v))}<b class="car-rating" style="--band:${carTone(points)}">${scoreLabel(points)}</b></small>${v.id===options.vehicleId?`<span class="race-card-check">${clubIcon('check')}<span class="sr-only">Seleccionado</span></span>`:''}</button>`;
  }).join('');
}
export function renderRaceSetup(options,tracks,{step='circuit',ready=true,all=false,state}={}){
  const track=tracks.find(t=>t.id===options.trackId)||tracks[0],vehicle=VEHICLES.find(v=>v.id===options.vehicleId)||VEHICLES[0];
  const rally=stageType(track);
  const stepNames=[rally?'Tramo':'Circuito','Reglas','Coche'];
  const terrain={sand:'Arena',snow:'Nieve',mud:'Barro',forest:'Bosque'}[rally];
  const rallyIds=new Set(tracks.filter(t=>stageType(t)).map(t=>t.id));
  const widths=['original',12,14,16].map(width=>({width,...makeRaceTrack(track,width)})),chosen=widths.find(w=>w.width===options.width)||widths[0];
  const preview=circuitPreview(chosen.config||track),category=carCategory(options.carCategory),eligible=availableEligibleVehicles(VEHICLES.filter(v=>!options.ownedVehicleIds||options.ownedVehicleIds.includes(v.id)),options.carCategory,state),index=SETUP_STEPS.indexOf(step);
  const forecastIcon={clear:'sun',rain:'cloud-rain',fog:'cloud-fog',snow:'cloud-snow',sunset:'cloud-sun'}[options.weather==='track'?track.weather:options.weather]||'sun';
  const fieldIcons={theme:'sun',trackId:'path',carCategory:'car-profile',mode:options.mode==='race'?'flag-checkered':'timer',laps:'arrow-clockwise',count:'users-three',difficulty:'gauge',interaction:'intersect',fieldLevels:'sliders-horizontal',surface:'road-horizon',weather:forecastIcon,width:'arrows-horizontal',pace:'gauge',camera:'camera'};
  const select=(key,label,values)=>{
    const option=([id,name,disabled])=>`<option value="${esc(id)}" ${options[key]===id?'selected':''} ${disabled?'disabled':''}>${esc(name)}</option>`;
    const gpIds=new Set(tracks.filter(t=>t.gp).map(t=>t.id));
    const group=(label,filter)=>{
      const list=values.filter(([id])=>filter(id));
      return list.length?`<optgroup label="${label}">${list.map(option).join('')}</optgroup>`:'';
    };
    const choices=key==='trackId'&&(gpIds.size||rallyIds.size)?
      group('GP mundiales · 1–2 km',id=>gpIds.has(id))+
      group('Rally · terreno abierto',id=>rallyIds.has(id))+
      group('Circuitos y creaciones',id=>!gpIds.has(id)&&!rallyIds.has(id)):values.map(option).join('');
    return `<label class="setup-field setup-field-${key}"><span class="setup-field-caption" title="${label}">${clubIcon(fieldIcons[key])}<span class="sr-only">${label}</span></span><select data-playground="${key}">${choices}</select></label>`;
  };
  const recap=`${esc(track.name)} · ${options.mode==='race'?`${track.pointToPoint?'Salida a meta':options.laps+(options.laps===1?' vuelta':' vueltas')} · ${options.count} coches`:'Entrenamiento'}`;
  const error=track.editorError||chosen.error;
  const map=circuitPreview(chosen.config||track,{adaptive:true});
  const forecast=WEATHER[options.weather==='track'?track.weather:options.weather]?.name||'Despejado';
  const location=track.mallorca||track.iceland||track.japan||track.brasil?track.subtitle:track.sweden==='mill'?'Bosque · Asfalto, grava y tierra':track.sweden?'Circuito mixto · 1 vuelta · 2 min 30 s':track.nord?'Tramo lineal · 3–4 min':track.pointToPoint?'Tramo lineal · ≈ 4 min':rally?'Rally · '+terrain:track.gp?`${track.gp.country} · ${track.gp.inspiration}`:(track.region||'PRL').split(' · ')[0];
  return `<section id="club-setup" class="club-setup hidden" role="dialog" aria-modal="true" aria-labelledby="club-setup-title">
    <div class="club-setup-card race-setup-screen ${all?'test-setup-screen':''}">
      <header class="race-setup-header"><button type="button" data-setup-back class="icon-button" aria-label="${index?'Volver al paso anterior':'Volver al inicio'}">${clubIcon('caret-right','icon-back')}</button>${clubWordmark()}<h1 id="club-setup-title">${all?'Partida rápida · pruebas':[rally?'Rally':'Circuito','Reglas','Coche'][index]}</h1><button type="button" data-play-action="close-setup" aria-label="Cerrar preparación de carrera">×</button></header>
      <nav class="race-setup-progress" aria-label="Preparar salida">${SETUP_STEPS.map((id,i)=>`<button type="button" data-setup-go="${id}" aria-label="${stepNames[i]}" title="${stepNames[i]}" ${i>index?'disabled':''} ${id===step?'aria-current="step"':''}><span>0${i+1}</span>${clubIcon(['path','sliders-horizontal','car-profile'][i])}${i<index?clubIcon('check'):''}</button>`).join('')}</nav>
      <section class="setup-circuit setup-body ${all||step==='circuit'?'':'hidden'}" data-setup-step="circuit" aria-label="Elegir circuito">
        <div class="setup-circuit-selector">${select('trackId',stepNames[0],tracks.map(t=>[t.id,`${t.name}${t.pointToPoint&&!t.mallorca&&!t.iceland&&!t.japan&&!t.brasil?' · 4 min':''}${t.editorError?' · Revisar en editor':''}`]))}
        ${rally?`<p class="setup-rally-rule"><b>Sigue las huellas.</b> Si sales, vuelve en 3 s o te devolveremos al tramo con 3 s de penalización.</p>`:`<div class="setup-circuit-theme">${select('theme','Theme',Object.entries(CIRCUIT_THEMES))}<p class="setup-help">${options.theme==='grass'?'Hierba y equipamiento de circuito generado.':'Pista sobre una base sencilla.'}</p></div>`}</div>
        <div class="setup-map-panel" role="img" aria-label="Trazado de ${esc(track.name)}"><div class="setup-map-svg">${map.svg}</div></div>
        <div class="setup-track-facts"><div class="setup-track-location" title="Ubicación">${clubIcon('map-pin')}<strong>${esc(location)}</strong></div><div title="Distancia">${clubIcon('ruler')}<strong>${preview.length} <span>km</span></strong></div><div title="${esc(forecast)}" aria-label="Previsión: ${esc(forecast)}">${clubIcon(forecastIcon)}<strong class="sr-only">${esc(forecast)}</strong></div></div>
        <span class="sr-only">${availableEligibleVehicles(VEHICLES.filter(v=>!options.ownedVehicleIds||options.ownedVehicleIds.includes(v.id))).length} coches disponibles · ${tracks.length} circuitos</span>
        <details class="setup-circuit-tools"><summary aria-label="Más opciones" title="Más opciones">${clubIcon('info')}${clubIcon('caret-down')}</summary>
          ${track.gp?`<details class="setup-guide"><summary>Guía de trazada</summary><ol>${track.gp.guide.map(g=>`<li><strong>${esc(g.name)}</strong><p>${esc(g.line)}</p></li>`).join('')}</ol></details>`:''}
          <button type="button" class="setup-editor-link" data-play-action="kit">${clubIcon('wrench')} ${track.editorDocument||track.savedEditor?'Editar este circuito':'Editor de pistas'} ${clubIcon('caret-right')}</button>
        </details>
      </section>
      <section class="setup-rules setup-body ${all||step==='rules'?'':'hidden'}" data-session="${options.mode}" data-setup-step="rules" aria-label="Elegir reglas">
        <p class="setup-recap">${clubIcon('path')} ${esc(track.name)} · ${preview.length} km</p>
        <div class="setup-category">${select('carCategory','Categoría de coches',CAR_CATEGORIES.map(c=>[c.id,c.name]))}<p>${esc(category.description)}${/^p[123]$/.test(category.id)?'. Clases de juego, sin equivalencia en CV.':''}</p></div>
        <div class="setup-rules-grid">${select('mode','Sesión',[['practice','Entrenamiento'],['race','Carrera IA']])}${track.pointToPoint?select('laps','Recorrido',[[1,'Salida a meta']]):select('laps','Vueltas',(track.singleLap?[1]:[1,3,5]).map(n=>[n,String(n)]))}${select('count','Parrilla',[2,4,8,12].map(n=>[n,String(n)]))}${select('difficulty','Dificultad IA',Object.entries(AI_LEVELS).map(([id,l])=>[id,l.name]))}${select('interaction','Contacto',[['ghost','Ghosts · sin contacto'],['contact','Contacto físico']])}${select('fieldLevels','Niveles IA',[['mixed','Variados'],['uniform','Mismo nivel']])}</div>
        ${options.mode==='practice'?'<p class="setup-help">En entrenamiento conduces a solas. La parrilla y la IA se aplican al elegir Carrera IA.</p>':''}
        <details class="setup-advanced" ${all?'open':''}><summary aria-label="Pista y conducción" title="Pista y conducción">${clubIcon('road-horizon')}${clubIcon('sliders-horizontal')}</summary><div class="setup-rules-grid">${select('surface','Superficie',[['track','Sectores del circuito'],...Object.entries(SURFACES).map(([id,s])=>[id,s.name])])}${select('weather','Previsión',[['track','Clima del circuito'],...Object.entries(WEATHER).map(([id,w])=>[id,w.name])])}${select('width','Anchura',widths.map(w=>[w.width,w.width==='original'?'Original':`${w.width} m`,Boolean(w.error)]))}${select('pace','Ritmo',Object.entries(PACES).map(([id,p])=>[id,p.name]))}${select('camera','Cámara',CAMERA_VIEWS.map(v=>[v.id,v.label]))}</div></details>
        <button type="button" class="setup-editor-link setup-preferences-link" data-play-action="preferences" aria-label="Controles y opciones" title="Controles y opciones">${clubIcon('gear-six')}</button>
      </section>
      <section class="setup-cars ${all||step==='car'?'':'hidden'}" data-setup-step="car" aria-label="Elegir coche">
        <p class="setup-recap setup-recap-icons"><span>${clubIcon('path')}${esc(track.name)}</span>${options.mode==='race'?`${track.pointToPoint?(track.mallorca||track.iceland||track.japan||track.brasil?'<span>Tramo lineal</span>':'<span>≈ 4 min</span>'):`<span title="Vueltas">${clubIcon('arrow-clockwise')}${options.laps}</span>`}<span title="Coches">${clubIcon('users-three')}${options.count}</span>`:clubIcon('timer')}</p><header class="race-cars-heading"><h2>${esc(category.name)}</h2><span title="Coches elegibles">${clubIcon('car-profile')}${eligible.length}</span></header>
        <div id="race-car-grid" class="race-car-grid" data-nav-list aria-label="Coches elegibles">${renderEligibleCards(options,state)}</div>
      </section>
      <footer class="race-setup-footer">${chosen.warnings.length?`<p class="setup-warning" role="status">Aviso: ${chosen.warnings.map(esc).join(' · ')}</p>`:''}${error?`<p role="alert" class="setup-error">${esc(error)}</p>`:''}${step==='car'?`<div class="race-car-summary"><div><strong id="race-car-selected-name">${esc(modelName(vehicle.id))}</strong></div><button type="button" data-race-facts aria-label="Ver ficha" title="Ver ficha">${clubIcon('info')}</button></div>`:''}<button type="button" class="primary-button" data-setup-next ${!ready||error?'disabled':''}>${step==='car'?'Salir a pista':'Continuar'} ${clubIcon(step==='car'?'flag-checkered':'caret-right')}</button></footer>
      <section id="race-car-facts" class="race-car-facts hidden" role="dialog" aria-modal="true" aria-label="Ficha del coche"></section>
    </div></section>`;
}


// Rendered with the game's road, scenery and vehicles. Custom tracks keep their own SVG.
const coursePhotos=new Set('aserradero faro gp-albert-park-compact-v1 gp-austin-compact-v1 gp-interlagos-compact-v1 gp-monaco-compact-v1 gp-monza-compact-v1 gp-silverstone-compact-v1 gp-spa-compact-v1 gp-suzuka-compact-v1 kit-club-v1 kit-eight-v1 kit-gallery-v2 kit-granprix-v2 kit-jump-school-v3 kit-mixed-v2 kit-mountain-v2 kit-rally-v1 kit-speedway-v2 kit-spirals-v2 lawson-superstar-v1 norway-cascade norway-eight norway-sunrise sweden-skog sweden-mill fuji-lake fuji-pass fuji-train brasil-costa brasil-quedas brasil-lama iceland-arenas iceland-valle iceland-lava iceland-aurora mallorca-palma mallorca-tramuntana mallorca-formentor puerto world-amalfi world-bund world-grandprix world-norway world-pyrenees world-reunion world-sahara world-tokyo world-woodland'.split(' '));
const briefs=new WeakMap();
export function previewRacers(options,tracks,seed,state){
  const {circuit,settings,error}=resolvePlayground(options,tracks,state);
  const player={name:'TÚ',isPlayer:true,id:settings.vehicle.id};
  if(error||settings.mode!=='race')return [player];
  const session=new RaceSession(circuit,settings.vehicle,{...settings.raceRules,seed});
  return [player,...session.rivals.map(r=>({name:r.name,id:r.drive.vehicle.id,isPlayer:false}))];
}

const rating=(league,id)=>scoreLabel(garageScore(league.state,VEHICLES.find(v=>v.id===id)));
// Use the already filtered race grid. Choosing a card never starts a race.
export function mountCarCollection(setup,options,league,progress,open,tracks,seed,duel=false,allowKit=true,state=league.state){
  const grid=setup.querySelector('#race-car-grid');
  const cards=grid.querySelectorAll('[data-race-car]');
  if(!cards.length)return;
  for(const card of cards){
    const id=card.dataset.raceCar;
    const level=league.owns&&!league.owns(id)?'Préstamo de serie':rating(league,id);
    card.setAttribute('aria-label',card.getAttribute('aria-label')+', '+level);
    if(league.owns&&!league.owns(id))card.querySelector('small').insertAdjacentHTML('beforeend','<span>Préstamo</span>');
  }
  setup.classList.add('has-collection');
  const many=cards.length>1;
  const cars=setup.querySelector('.setup-cars');
  cars.insertAdjacentHTML('afterbegin',`<div class="collection-heading">
    <button type="button" data-picker-back aria-label="Volver">×</button><h2>Elige coche</h2><span>${cards.length} aptos</span>
  </div>${progress}`);
  const track=tracks.find(t=>t.id===options.trackId)||tracks[0];
  const photoId=track.sweden||track.mallorca||track.iceland||track.japan||track.brasil?(track.raceBaseId||track.id):track.saharaRoute?'world-sahara':track.spring?'norway-sunrise':track.nord?'norway-cascade':track.nordLoop?'norway-eight':track.id;
  const photo=coursePhotos.has(photoId)?(import.meta.env?.BASE_URL??'/')+'assets/prl/courses/'+photoId+'.webp':'';
  const svg=setup.querySelector('.setup-map-svg').innerHTML;
  grid.insertAdjacentHTML('afterend',`<div class="race-photo">
    ${photo?`<img src="${esc(photo)}" alt="">`:''}
    <h2>${esc(track.name)}</h2>
    <div class="race-spline">${svg}</div>
  </div><div class="preview-grid" aria-label="Participantes"></div>`);
  briefs.set(setup,{options,tracks,seed,many,duel,allowKit,track,state});
  if(!open||!many)updateCarChoice(setup,options.vehicleId,league);
  setup.classList.toggle('choosing-car',open&&many);
}

export function gridTyreHint(track,options){
  const type=stageType(track),local=!options.surface||options.surface==='track';
  const mixed=track.zones?.some(z=>z.surface!==track.surface)||Array.isArray(track.layout)&&track.layout.some(piece=>String(piece).startsWith('surface-'));
  if(local&&(type==='forest'||!type&&mixed))return {label:'Mixto',best:'Según tramo'};
  const surface=local?track.surface||'asphalt':options.surface;
  const terrain=tyreTerrain(surface,type,options.weather);
  const label=type==='sand'?'Arena':type==='snow'||options.weather==='snow'?'Nieve':
    terrain==='loose'?SURFACES[surface]?.name||'Tierra':terrain==='wet'?'Lluvia':'Seco';
  const best=tyreCompounds.reduce((a,b)=>a[terrain]>=b[terrain]?a:b).name;
  return {label,best,terrain};
}
function showGridTyres(setup,brief,id,league){
  const photo=setup.querySelector('.race-photo');
  photo.querySelector('.grid-tyres')?.remove();
  if(!brief.allowKit)return;
  const choices=gridTyres(league,id);
  if(!choices.length)return;
  const {label,best,terrain}=gridTyreHint(brief.track,brief.options);
  const select=choices.map(({value,applied})=>{
    const tyre=tyreCompounds[value],gain=tyre[terrain];
    return `<option value="${value}" ${applied?'selected':''}>${tyre.name}${terrain?' · '+(gain>0?'+':'')+gain+' %':''}</option>`;
  }).join('');
  photo.insertAdjacentHTML('beforeend',`<label class="grid-tyres">
    <span>${esc(label)} · ${terrain?'ideal ':''}${best}</span>
    <select data-grid-tyres="${esc(id)}" aria-label="Neumáticos en propiedad · agarre" ${choices.length===1?'disabled':''}>${select}</select>
  </label>`);
}
export function updateCarChoice(setup,id,league){
  const label=modelName(id);
  const brief=briefs.get(setup);
  const borrowed=league.owns&&!league.owns(id);
  setup.querySelector('#race-car-selected-name').textContent=label+(brief?borrowed?' · Préstamo de serie':' · '+rating(league,id):'');
  if(!brief)return;
  const {options,tracks,seed,many}=brief;
  showGridTyres(setup,brief,id,league);
  const racers=previewRacers({...options,vehicleId:id},tracks,seed,brief.state);
  const row=setup.querySelector('.preview-grid');
  const versus=brief.duel&&racers.length===2;
  row.classList.toggle('flag-duel',versus);
  row.innerHTML=racers.map(r=>{
    const tag=r.isPlayer?'button':'div';
    const attrs=r.isPlayer?'type="button" class="chosen-racer" data-change-car '+(many?'':'disabled'):'class="grid-opponent"';
    return `<${tag} ${attrs}>${versus?duelFlag(r,league.state.animations):''}<strong>${esc(r.name)}${r.isPlayer?' · '+rating(league,id):''}${r.isPlayer&&many?' · Cambiar':''}</strong>
      <img src="${esc(workshopThumb(r.id,'meta'))}" alt=""><span>${esc(modelName(r.id))}${r.isPlayer&&borrowed?' · Prestado':''}</span></${tag}>`;
  }).join('');
  row.scrollLeft=0;
  setup.classList.remove('choosing-car');
  setup.querySelector('.setup-cars').scrollTop=0;
}
