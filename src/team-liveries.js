import {profileStorage} from './test-profile.js';
import {countries,flagUrl,flagPicker} from './flag-countries.js';
// Symbol names are stable cosmetic IDs. Each mark is drawn on a 32 × 32 grid.
export const SYMBOLS = [
  ['Vértice','M1 6h8l6 13L23 6h8L15 30z M12 6h8l-4 8z'],
  ['Casco','M1 19A15 15 0 1 1 30 22L19 29H2v-7h13l7-8H2zM4 16h13l-5 4H3z'],
  ['Águila','M0 4l12 6 1-4h8l3 4-6-1 2 3 12-8-4 11-8 4 1 7-5 5-5-5 1-7-8-4zM13 14l3 5 3-5z'],
  ['Espada','M28 1l2 2-3 9-12 10 4 5-3 2-5-5-6 7-4-4 7-6-5-5 2-3 5 4 10-13z'],
  ['Rueda','M16 1a15 15 0 1 0 .1 0zM14 6a10 10 0 0 0-7 5l7 2zM18 6v7l7-2a10 10 0 0 0-7-5zM6 15l6 2-4 5q-3-3-2-7zM26 15l-6 2 4 5q3-3 2-7zM16 20l4 5q-4 2-8 0z'],
  ['Pole','M2 3h14v13H2zM16 16h14v13H16zM19 3h11v5H19zM2 24h11v5H2z'],
  ['Apex','M1 28L16 2h6l9 26h-8l-5-16-9 16zM15 22h5l2 6H12z'],
  ['Boreal','M16 0l4 11 12 5-12 4-4 12-4-12L0 16l12-5zM16 12l-4 4 4 4 4-4z'],
  ['Fénix','M3 2l13 12L29 2l-3 12-10 8L6 14zM8 19l8 6 8-6-8 12zM12 5h9l-5 6z'],
  ['Espiral','M16 1A15 15 0 1 0 31 16H13v5h10A9 9 0 1 1 16 7h12L23 1z'],
  ['Vector','M0 6h30l-9 9H9zM12 18h17L18 29z'],
  ['Delta','M16 1L31 28H1zM16 12l-6 10h12z'],
  ['Manglar','M3 3l11 8v17l-9-8zM29 3l-11 8v17l9-8zM14 3h4v4h-4z'],
  ['Toro','M1 1l6 9 9-3 9 3 6-9-1 13-7 4-3 11h-8L9 18l-7-4zM8 13l6 5v-4zM24 13l-6 5v-4z'],
  ['Nexo','M4 3h7l10 14 3-14h7l-5 26h-7L9 15 7 29H0z'],
  ['Ciclón','M2 10L16 2l14 8-14 2 6-3-6-1zM3 13h26l-4 5H8zM10 21h13l-7 10z'],
  ['Tridente','M2 5l6 5v6h5V5l3-5 3 5v11h5v-6l6-5-2 16h-9v8l-3 3-3-3v-8H4z'],
  ['Sol Rojo','M2 15a14 14 0 0 1 28 0zM2 18h28l-2 4H4zM6 25h20l-5 4H11z'],
  ['Biela','M12 2a8 8 0 1 1-5 14l-4 2-2-5 3-2a8 8 0 0 1 8-9zM12 6a4 4 0 1 0 .1 0zM15 20l6-5 9 11-7 5z'],
  ['Brújula','M30 2L21 21 2 30 11 11zM22 10l-9 4 5 5z'],
  ['Flecha','M0 9h14V2l18 14-18 14v-7H0l8-7z'],
  ['Koi','M0 6l10 6Q18 0 31 16 18 32 10 20L0 26l4-10zM21 12v4h4v-4z'],
  ['Pistón','M6 3h20v4H6zM6 9h20v10H6zM13 12v4h6v-4zM13 21h6v5l4 4H9l4-4z'],
  ['Jaguar','M7 3h6L6 27 1 30zM16 3h6L14 24l-5 4zM25 3h6l-8 17-5 5z'],
  ['Vórtice','M16 1l14 8v8L16 9 7 14l-6-4zM30 20L16 30 2 22v-8l14 8 8-5zM16 12l6 4-6 3-6-3z'],
  ['Impacto','M14 1h7l-3 10 11-6-6 10h8L18 30l1-10L3 27l7-11H1z'],
  ['Chicane','M8 3h23l-5 6H12l-2 4h15l-3 6H1zM6 23h13l-4 6H2z'],
  ['Furia','M4 7l12 5L28 7l-4 13-8 10-8-10zM1 0l11 7-9-2zM31 0L20 7l9-2zM10 15l6 6 6-6-6 2z'],
  ['Éter','M16 0L28 15 16 11 4 15zM4 18l12-4 12 4-12 13zM16 18l-4 2 4 5 4-5z'],
  ['Duna','M0 19Q9 3 31 7L22 13Q12 12 0 19M2 26Q15 14 32 16l-12 9z'],
  ['Élite','M1 6l9 7 6-10 6 10 9-7-4 16H5zM6 24h20v4H6z'],
  ['Aguja','M1 18L30 2 18 30l-3-10 8-10-12 9z'],
  ['Estela','M0 5h29L17 12H6zM3 15h22l-10 6H8zM8 24h14l-8 5z'],
  ['Cometa','M3 7h24a10 10 0 1 1-12 16L3 17l10-1zM21 11a6 6 0 1 0 .1 0z'],
  ['Krypton','M16 1l14 9v13l-14 8-14-8V10zM7 12v8l6 4V15zM25 12l-6 3v9l6-4z'],
  ['Valle','M1 4h7l8 16 8-16h7L19 29h-6zM12 4h8l-4 9z'],
  ['Relámpago','M9 3h12L10 14h9L0 29l6-11H1zM24 3h7l-8 12h7L13 29l6-11h-5z'],
  ['Polar','M13 1h6v10l9-5 3 5-9 5 9 5-3 5-9-5v10h-6V21l-9 5-3-5 9-5-9-5 3-5 9 5z'],
  ['Martillo','M3 4h26v8H19v15l-3 4-3-4V12H3zM1 5v6H0V5z'],
  ['Bastión','M3 3h6v6h4V3h6v6h4V3h6v16L16 30 3 19zM13 15v8h6v-8z'],
  ['Nitro','M17 0Q16 12 25 14l1-7Q37 27 17 31 6 31 4 21L3 13l7 6zM17 15l-5 10 5 3 5-4z'],
  ['Épsilon','M7 3h24l-4 6H13l-1 4h13l-3 5H10l-1 5h14l-4 6H0z'],
  ['Lince','M1 1l13 9v16L5 18zM31 1L18 10v16l9-8zM9 14l4 5v-4zM23 14l-4 5v-4zM13 28h6l-3 4z'],
  ['Turbo','M1 5h30l-5 7H18l-4 16H6l5-16H1zM19 15h9l-4 6h-7z'],
  ['Cosmos','M16 1l4 10 11 1-9 7 3 11-9-6-9 6 3-11-9-7 11-1z'],
  ['Neón','M7 2h11l-5 8H2zM2 13h11l4 6H6zM20 2h10L16 30H5l16-22z'],
  ['Halcones','M1 4h20l10 11-10-3-8 16-5-10 7-8H6zM18 6l2 3h4l-3-3z'],
  ['Marea','M1 27Q6 1 28 6 16 15 31 22L22 26Q11 24 15 15z'],
  ['Tándem','M0 5h9l9 11-9 11H0l9-11zM14 5h9l9 11-9 11h-9l9-11z'],
  ['Eclipse','M25 4A14 14 0 1 0 28 24 12 12 0 0 1 25 4zM23 7l2 6 6 2-6 2-2 6-2-6-6-2 6-2z'],
].map(([name,path])=>({name,path}));

export const SHAPES=['Escudo','Bandera','Emblema','Redondo','Placa'];
const preference='prl.driver.livery.v1';
const initial={shape:'Emblema',symbol:'Águila',letter:'',primary:'#0057d6',secondary:'#ffbd00',band:'#080910'};
const color=value=>typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value);
const letter=value=>typeof value==='string' && /^[A-ZÑÁÉÍÓÚÜ]$/.test(value);
let sessionTeam;
export function teamName(text){
  return typeof text==='string'?Array.from(text.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g,'').trim().replace(/\s+/g,' ')).slice(0,20).join(''):'';
}
export const escapeTeamName=name=>teamName(name).replaceAll('&','&amp;').replaceAll('"','&quot;');

export function normalizeTeam(raw){
  return {
    name:teamName(raw?.name),
    ...(countries.includes(raw?.country)?{country:raw.country}:{}),
    shape:SHAPES.includes(raw?.shape)?raw.shape:initial.shape,
    symbol:SYMBOLS.some(s=>s.name===raw?.symbol)?raw.symbol:initial.symbol,
    letter:letter(raw?.letter)?raw.letter:'',
    primary:color(raw?.primary)?raw.primary:initial.primary,
    secondary:color(raw?.secondary)?raw.secondary:initial.secondary,
    band:color(raw?.band)?raw.band:initial.band
  };
}

export function currentTeam(){
  try{return sessionTeam??normalizeTeam(JSON.parse(profileStorage()?.getItem(preference)??'null'));}
  catch{return normalizeTeam(null);}
}

// Crew clothing always uses the three team swatches.
// Keep paint jobs, service props and opponent liveries independent.
export function teamUniform(team=currentTeam()){
  return {paint:team.primary,accent:team.secondary,foil:team.band};
}

export const uniformOptions=[['skin','Predeterminada','Skin del coche'],['team','Personalizada','Mi escudería']];
const uniformKey='prl.driver.uniform.v1';
let temporaryUniform;
function uniformStorage(){
  try{return profileStorage();}catch{return null;}
}
export function uniformMode(){
  const storage=uniformStorage();
  if(temporaryUniform&&temporaryUniform.storage===storage)return temporaryUniform.mode;
  try{return storage?.getItem(uniformKey)==='team'?'team':'skin';}catch{return 'skin';}
}
export function setUniformMode(mode){
  if(!uniformOptions.some(([key])=>key===mode))return false;
  const storage=uniformStorage();
  try{
    storage.setItem(uniformKey,mode);
    temporaryUniform=undefined;
    return true;
  }catch{
    temporaryUniform={storage,mode};
    return false;
  }
}

// Resolve on assembly or when re-entering Cine, never in the animation loop.
export function driverUniform(car,mode=uniformMode()){
  if(mode==='team'||!car)return teamUniform();
  const {skin,opt,materials}=car;
  const swatch=(key,...values)=>{
    const material=materials?.[key]?.color;
    const painted=material&&'#'+material.getHexString();
    return [...values,painted].find(color);
  };
  return {
    paint:swatch('Esmalte',skin?.paint,!car.art&&opt?.paint)??'#0057d6',
    accent:swatch('Franjas',skin?.accent,!car.art&&opt?.accent)??'#ffbd00',
    foil:swatch('Llantas',skin?.foil,skin?.rim,!car.art&&opt?.rim)??'#080910'
  };
}

function glyph(team){
  const content=team.letter?`<text x="16" y="27" text-anchor="middle">${team.letter}</text>`:
    `<path fill-rule="evenodd" d="${SYMBOLS.find(s=>s.name===team.symbol).path}"/>`;
  return `<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">${content}</svg>`;
}

// Same 45° livery on the square badge and the wider 8:5 cloth.
export function teamBands(team,cloth=false){
  const {primary:field,secondary:rim,band}=team;
  const [edge,inner]=cloth?[22,30]:[24,31];
  return [[0,field],[edge,field],[edge,rim],[inner,rim],[inner,band],
    [100-inner,band],[100-inner,rim],[100-edge,rim],[100-edge,field],[100,field]];
}

export function teamMark(config=currentTeam(),cloth=false){
  const team=normalizeTeam(config);
  if(cloth&&team.country)return `<span class="prl-team" data-cloth data-national role="img" aria-label="Bandera ${team.country.toUpperCase()}" style="background:center/cover url('${flagUrl(team.country)}')"></span>`;
  const stops=teamBands(team,cloth).map(([at,c])=>c+' '+at+'%').join(',');
  return `<span class="prl-team" role="img" aria-label="${cloth?'Bandera':team.shape} · ${team.letter||team.symbol}"
    ${cloth?'data-cloth':`data-shape="${team.shape}"`} style="--livery:linear-gradient(135deg,${stops})">${glyph(team)}</span>`;
}

export function teamViews(){
  return `<span class="team-views" role="group" aria-label="Vista de la escudería">
    <button type="button" data-view-team="badge" aria-pressed="true">Emblema</button>
    <button type="button" data-view-team="flag" aria-pressed="false">Bandera</button>
  </span>`;
}

export function teamPicker(){
  const team=currentTeam();
  return `<prl-teams><details><summary>${teamMark(team)}<span>${escapeTeamName(team.name)||'Mi escudería'}<b>${team.shape} · ${team.letter||team.symbol}</b></span><em>Editar</em></summary>
    <div class="prl-studio"></div>
  </details><small role="status"></small></prl-teams>`;
}

function editor(team,debut){
  return `${debut?'':teamViews()}<label class="team-name">Nombre de escudería<input data-team-name placeholder="Tu escudería" maxlength="20" autocomplete="off" value="${escapeTeamName(team.name)}" enterkeyhint="done"></label>
  ${flagPicker(team.country)}
  <div class="prl-switch">
    <button type="button" data-mode="symbol">Símbolos · ${SYMBOLS.length}</button>
    <button type="button" data-mode="letter">Letra</button>
  </div>
  <label class="prl-letter">Tu inicial<input maxlength="1" autocomplete="off" autocapitalize="characters" aria-label="Inicial de la escudería"></label>
  <small role="status" class="prl-input-feedback"></small>
  <div class="prl-team-grid" role="group" aria-label="Símbolos">${SYMBOLS.map(s=>
    `<button type="button" data-symbol="${s.name}" aria-label="${s.name}">${glyph({symbol:s.name})}</button>`).join('')}</div>
  <div class="prl-colors">${['primary','secondary','band'].map((key,i)=>
    `<label><input type="color" data-color="${key}" value="${team[key]}">${['Exterior','Bordes','Banda'][i]}</label>`).join('')}</div>
  <div class="prl-shapes" role="group" aria-label="Forma">${SHAPES.map(shape=>
    `<button type="button" data-form="${shape}" aria-label="${shape}"><i data-shape="${shape}"></i></button>`).join('')}</div>
  ${debut?'':`<div class="prl-team-actions"><button type="button" data-discard>Cancelar</button>
    <button class="pit-go" type="button" data-save-team>Guardar</button></div>`}`;
}

if(globalThis.customElements && !customElements.get('prl-teams')){
  customElements.define('prl-teams',class extends HTMLElement {
    connectedCallback(){
      const details=this.querySelector('details'),studio=this.querySelector('.prl-studio');
      const debut=this.hasAttribute('data-debut');
      const summary=this.querySelector(debut?'.team-proof':'summary'),status=this.querySelector(':scope > [role=status]');
      let cloth=false;
      const preview=team=>{
        summary.querySelector('.prl-team').outerHTML=teamMark(team,cloth);
        if(!debut)summary.querySelector('b').textContent=(cloth?'Bandera':team.shape)+' · '+(team.letter||team.symbol);
        summary.querySelector(':scope > span:not(.prl-team)').firstChild.data=team.name||'Mi escudería';
      };
      const setup=()=>{
        cloth=false;
        if(details&&!details.open){
          studio.replaceChildren();
          preview(currentTeam());
          return;
        }
        const draft={...currentTeam()};
        let mode=draft.letter?'letter':'symbol';
        status.textContent='';
        studio.innerHTML=editor(draft,debut);
        const name=studio.querySelector('[data-team-name]');
        const save=this.querySelector('[data-save-team]');
        const input=studio.querySelector('.prl-letter input');
        input.value=draft.letter||'P';
        const grid=studio.querySelector('.prl-team-grid');
        const update=()=>{
          draft.name=teamName(name.value);
          const text=mode==='letter';
          draft.letter=text?input.value.toUpperCase():'';
          grid.hidden=text;
          input.parentElement.hidden=!text;
          const valid=!text||letter(draft.letter);
          studio.querySelector('.prl-input-feedback').textContent=valid?'':'Escribe una sola letra.';
          save.disabled=!valid;
          for(const b of studio.querySelectorAll('[data-form],[data-mode],[data-symbol]')){
            const d=b.dataset;
            b.setAttribute('aria-pressed',String(d.form===draft.shape||d.mode===mode||d.symbol===draft.symbol));
          }
          if(valid)preview(draft);
        };
        const views=this.querySelectorAll('[data-view-team]');
        const switchView=mode=>{
          cloth=mode==='flag';
          for(const button of views)button.setAttribute('aria-pressed',String(button.dataset.viewTeam===mode));
        };
        for(const view of views)view.onclick=()=>{
          switchView(view.dataset.viewTeam);
          preview(draft);
        };
        studio.oninput=event=>{
          status.textContent='';
          if(event.target.matches('[data-country]')){
            draft.country=event.target.value;
            switchView('flag');
          }
          const key=event.target.dataset.color;
          if(key)draft[key]=event.target.value;
          update();
        };
        save.onclick=()=>{
          update();
          if(save.disabled)return;
          if(!draft.name&&(debut||currentTeam().name||name.value)){
            status.textContent='Escribe el nombre de tu escudería.';
            name.focus();
            return;
          }
          sessionTeam=normalizeTeam(draft);
          let saved=true;
          try{profileStorage().setItem(preference,JSON.stringify(sessionTeam));}
          catch{saved=false;status.textContent='Tu diseño solo se guardará durante esta sesión.';}
          for(const el of document.querySelectorAll('[data-current-team]'))el.innerHTML=teamMark(sessionTeam);
          if(debut){
            this.dispatchEvent(new CustomEvent('team-created',{bubbles:true,detail:{saved}}));
          }else close();
        };
        const close=()=>{
          details.open=false;
          summary.focus({preventScroll:true});
          this.scrollIntoView({block:'nearest'});
        };
        studio.onclick=event=>{
          const b=event.target.closest('button');
          if(!b||b===save)return;
          const d=b.dataset;
          if('discard' in d){status.textContent='';close();return;}
          if(d.mode)mode=d.mode;
          if(d.symbol)draft.symbol=d.symbol;
          if(d.form){draft.shape=d.form;switchView('badge');}
          update();
          if(d.mode==='letter'){input.focus();input.select();}
        };
        update();
        const selected=grid.querySelector('[aria-pressed=true]');
        grid.scrollTop=selected.offsetTop-grid.offsetTop;
        if(!debut)this.scrollIntoView({block:'start'});
      };
      if(debut)setup();
      else details.ontoggle=setup;
    }
  });
}
