import { VEHICLES, collectionPage } from './game-catalog.js';
import { VEHICLE_BATCHES, vehiclesOnPage } from './vehicle-catalog.js';
import { loadCustomization } from './vehicle-customization.js';
import { clubIcon,clubWordmark } from './club-ui.js';
import {scoreLabel} from './car-progression.js';
import { garageScore,vehicleOrigin,ORIGINS } from './vehicle-regulations.js';
import { workshopPanel, bindWorkshop } from './workshop-panel.js';
import { vehicleAvailable } from './vehicles.js';

export function renderGarageRoster(career,selectedId,page=collectionPage(selectedId),testing=false){
  return vehiclesOnPage(VEHICLES,page).map(v=>`<button class="collection-car ${v.id===selectedId?'selected':''}" data-inspect="${v.id}" aria-pressed="${v.id===selectedId}" style="--car-color:${v.color}"><img class="club-car-thumb" data-car-thumbnail="${v.id}" alt="" hidden width="120" height="72"><span class="collection-number">${String(v.number??VEHICLES.indexOf(v)+1).padStart(2,'0')}<i></i></span><strong>${v.name}</strong><small>${testing?'DISPONIBLE PARA PRUEBAS':v.prototype?`${v.era} · TALLER`:career.unlocked.includes(v.id)?'EN TU COLECCIÓN':'POR DESBLOQUEAR ◇'}</small></button>`).join('');
}

export function renderGarage(career,selectedId,{testing=false,ownedVehicleIds=null}={}){
  const page=ownedVehicleIds?'owned':collectionPage(selectedId),tabs=ownedVehicleIds?[{id:'owned',name:'Tu colección'}]:[{id:'originals',name:'Serie original'},...VEHICLE_BATCHES];
  const single=ownedVehicleIds?.length===1;
  return `<header class="club-garage-topbar">${clubWordmark()}<h1>Taller</h1>
    <span class="studio-ownership">${testing?'Préstamo':'Mis coches'}</span>
    <button type="button" class="icon-button" data-action="close-garage" aria-label="Cerrar garaje">${clubIcon('x')}</button>
  </header>
  <section class="studio-category${ownedVehicleIds?' hidden':''}">
    <div class="studio-category-field"><label><span class="sr-only">Categoría de coches</span><select data-collection-category ${ownedVehicleIds?'disabled':''}>${tabs.map(b=>`<option value="${b.id}" ${b.id===page?'selected':''}>${b.name}</option>`).join('')}</select></label><span id="studio-category-count">${vehiclesOnPage(VEHICLES,page).filter(vehicleAvailable).length} disponibles</span>${clubIcon('caret-down')}</div>
  </section>
  <div class="studio-body">
    <section class="studio-showroom${single?' studio-single':''}" aria-label="${testing?'Coche de préstamo':'Tus coches'}">
      <div id="garage-stage" class="garage-stage"></div>
      <button type="button" class="studio-arrow studio-previous" data-studio-direction="-1" aria-label="Coche anterior">${clubIcon('caret-right')}</button>
      <button type="button" class="studio-arrow studio-next" data-studio-direction="1" aria-label="Coche siguiente">${clubIcon('caret-right')}</button>
      <div class="studio-position"><span id="studio-position-count"></span>${clubIcon('arrows-horizontal')}<small id="studio-gesture-hint">Desliza para cambiar</small></div>
      <span id="studio-loading" class="studio-loading hidden" role="status">Preparando miniatura…</span>
    </section>
    <aside id="garage-detail" class="studio-detail" aria-live="polite">${renderStudioDetail(selectedId)}</aside>
  </div>
  <footer class="studio-actions">
    <button type="button" data-studio-panel="customize" aria-haspopup="dialog" aria-controls="garage-panel">${clubIcon('wrench')}Personalizar</button>
    <button type="button" class="studio-facts" data-studio-panel="facts" aria-haspopup="dialog" aria-controls="garage-panel">${clubIcon('info')}Ver ficha</button>
  </footer>
  <section id="garage-panel" class="studio-panel hidden" role="dialog" aria-modal="true" aria-label="Detalle del coche"></section>`;
}

const factoryStats=['Velocidad','Control','Derrape'];
const studioClass=v=>`${scoreLabel(garageScore(null,v))} · ${ORIGINS[vehicleOrigin(v)]||v.category}${v.era?' · '+v.era.replace('s',''):''}`;
const formatValue=value=>value.toFixed(1).replace('.',',');

export function renderStudioDetail(selectedId){
  const v=VEHICLES.find(v=>v.id===selectedId)||VEHICLES[0];
  return `<h2>${v.name}</h2><p class="studio-car-era">${studioClass(v)}</p>
    <div class="studio-stats" role="group" aria-label="Prestaciones de serie">
      ${factoryStats.map((label,i)=>`<div>
        <span>${clubIcon(['gauge','steering-wheel','tire'][i])}${label}</span>
        <meter min="0" max="10" value="${v.stats[i]}" aria-label="${label} de serie">${formatValue(v.stats[i])} / 10</meter>
        <output class="studio-stat-value" aria-hidden="true">${formatValue(v.stats[i])}<small>/10</small></output>
      </div>`).join('')}
    </div>`;
}

const detailTweens=new WeakMap();
export function updateStudioDetail(host,selectedId,{animate=false}={}){
  const v=VEHICLES.find(v=>v.id===selectedId)||VEHICLES[0];
  cancelAnimationFrame(detailTweens.get(host));
  const meters=[...host.querySelectorAll('meter')],outputs=[...host.querySelectorAll('.studio-stat-value')],startValues=meters.map(m=>m.value);
  host.setAttribute('aria-busy',String(animate));
  host.querySelector('h2').textContent=v.name;
  host.querySelector('.studio-car-era').textContent=studioClass(v);
  meters.forEach((meter,i)=>{meter.textContent=`${formatValue(v.stats[i])} / 10`;});
  const paint=t=>meters.forEach((meter,i)=>{const value=startValues[i]+(v.stats[i]-startValues[i])*t;meter.value=value;outputs[i].firstChild.nodeValue=formatValue(value);});
  if(!animate){paint(1);return;}
  const start=performance.now();
  const frame=now=>{
    if(!host.isConnected)return;const t=Math.min(1,(now-start)/280);paint(1-(1-t)**3);
    if(t<1)detailTweens.set(host,requestAnimationFrame(frame));else{detailTweens.delete(host);host.setAttribute('aria-busy','false');}
  };
  detailTweens.set(host,requestAnimationFrame(frame));
}

function studioPalette(v,config){
  const colors=[
    ['De fábrica',v.color],['Rojo carrera','#eb3549'],['Naranja','#ff9f32'],
    ['Verde menta','#42e1ac'],['Azul eléctrico','#2672ff'],['Grafito','#303748'],
  ];
  const current=config.color.toLowerCase();
  const label=colors.find(([,color])=>color===current)?.[0]||'A medida';
  return `<div class="studio-paint" role="group" aria-label="Pintura rápida">
    <div>Pintura rápida <span data-paint-name>${label}</span></div>
    <div class="studio-swatches">${colors.map(([name,color])=>`<button type="button"
      aria-label="${name}" aria-pressed="${color===current}" data-studio-paint="${color}"
      style="--paint:${color}"><span></span></button>`).join('')}</div>
  </div>`;
}

// Use the native paint input for both paths so the preview, save and thumbnail
// invalidation all go through the existing customization handler.
export function bindStudioPalette(panel,garage,onSaved){
  if(garage)bindWorkshop(panel,garage,onSaved);
  const input=panel.querySelector('[data-custom="color"]');
  if(!input)return;
  const swatches=panel.querySelectorAll('[data-studio-paint]');
  const label=panel.querySelector('[data-paint-name]');
  for(const swatch of swatches){
    swatch.addEventListener('click',()=>{
      input.value=swatch.dataset.studioPaint;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
  }
  input.addEventListener('input',()=>{
    let name='A medida';
    for(const swatch of swatches){
      const active=input.value===swatch.dataset.studioPaint;
      swatch.setAttribute('aria-pressed',String(active));
      if(active)name=swatch.getAttribute('aria-label');
    }
    label.textContent=name;
  });
}

function studioFacts(v,grid){
  const character=v.character;
  const strengths=['Velocidad en recta','Control en curva','Derrape'];
  const strength=strengths[v.stats.indexOf(Math.max(...v.stats))];
  const cap=grid?.cap;
  const limit=Number.isInteger(cap)&&cap>=1&&cap<5?' · N'+cap+' máx.':'';
  const rating=grid?'Salida · '+scoreLabel(grid.score)+limit:studioClass(v);
  const stats=factoryStats.map((label,i)=>[label,formatValue(v.stats[i])+' / 10']);
  if(grid&&Number.isFinite(v.powertrain?.top)){
    stats[0]=['Velocidad',Math.round(v.powertrain.top)+' km/h'];
    if(Number.isFinite(v.powertrain.zeroTo100))stats.splice(1,0,['0–100',formatValue(v.powertrain.zeroTo100)+' s']);
  }
  return `<div class="studio-sheet">
    <p class="studio-model-spec">${rating}</p>
    <dl>
      ${stats.map(([label,value])=>`<div><dt>${label} de serie</dt><dd>${value}</dd></div>`).join('')}
    </dl>
    <p>${v.description}</p>
    ${character?`<p class="studio-advice">${clubIcon('steering-wheel')}${character.technique}</p>`:''}
    <dl>
      <div><dt>Punto fuerte</dt><dd>${character?.strength||strength}</dd></div>
      ${character?`<div><dt>En curva</dt><dd>${character.compromise}</dd></div>`:''}
      ${v.handling?`<div><dt>Tracción</dt><dd>${v.handling.drive==='AWD'?'Integral':v.handling.drive==='FWD'?'Delantera':'Trasera'}</dd></div>`:''}
    </dl>
  </div>`;
}

export function renderStudioPanel(selectedId,mode,cfg){
  const v=VEHICLES.find(v=>v.id===selectedId)||VEHICLES[0];
  const customize=mode==='customize';
  const grid=mode==='facts'&&v.id===selectedId&&Number.isInteger(cfg?.score)&&cfg.score>=0?cfg:null;
  const content=customize?workshopPanel(v,cfg??loadCustomization(v),studioPalette):studioFacts(v,grid);
  return `<header>
    <div><small>${customize?v.name:grid?.borrowed?'Préstamo de serie':'Ficha del coche'}</small><h2>${customize?'Personalizar':v.name}</h2></div>
    <button type="button" class="icon-button" data-studio-close-panel aria-label="Cerrar ${customize?'personalización':'ficha'}">${clubIcon('x')}</button>
  </header>
  <div class="studio-panel-body">${content}</div>
  <button type="button" class="primary-button" data-studio-close-panel>Listo ${clubIcon('check')}</button>`;
}

export function renderGarageConfirm(career,selectedId,{testing=false}={}){
  const v=VEHICLES.find(v=>v.id===selectedId)||VEHICLES[0],available=testing||v.prototype||career.unlocked.includes(v.id);
  return `<button class="${available?'primary-button':'locked-button'}" data-pilot="${v.id}" ${available?'':'disabled'}>${testing?'Elegir coche':available?'Elegir y salir a pista':'Gana su desbloqueo'}${clubIcon('caret-right')}</button>`;
}

function drivingCharacter(v){
  if(!v.character)return '';
  const h=v.handling;
  return `<details class="driving-character"><summary>Carácter y conducción</summary><div class="driving-specs"><span>${h.drive==='AWD'?'Tracción integral':'Propulsión trasera'}</span><span>Reparto ${Math.round(h.frontWeight*100)}:${Math.round((1-h.frontWeight)*100)}</span></div><p><strong>A favor</strong> ${v.character.strength}</p><p><strong>A tener en cuenta</strong> ${v.character.compromise}</p><p class="driving-tip">${v.character.technique}</p></details>`;
}

export function renderGarageDetail(career,selectedId,mode,cfg,{testing=false,confirmInFooter=false}={}){
  const v=VEHICLES.find(v=>v.id===selectedId)||VEHICLES[0],available=testing||v.prototype||career.unlocked.includes(v.id),index=VEHICLES.indexOf(v);
  const choose=confirmInFooter?'':renderGarageConfirm(career,selectedId,{testing});
  return `<div class="detail-category" style="--car-color:${v.color}"><i></i>${v.prototype?VEHICLE_BATCHES.find(b=>b.id===v.batch)?.name||v.category:v.category}<span>${String(index+1).padStart(2,'0')} / ${String(VEHICLES.length).padStart(2,'0')}</span></div><h3>${v.name}</h3><p class="detail-description">${v.description}</p><div class="vehicle-stats" style="--car-color:${v.color}">${['Velocidad','Control','Derrape'].map((label,i)=>`<div><span>${label}</span><i><b style="width:${v.stats[i]*10}%"></b></i></div>`).join('')}</div>${drivingCharacter(v)}<div class="collection-ownership ${available?'owned':''}"><span>${testing?'✓ DISPONIBLE PARA PRUEBAS':v.prototype?'◇ EDICIÓN DE TALLER':available?'✓ EN TU COLECCIÓN':'◇ PRÓXIMO DESBLOQUEO'}</span><p>${testing?'Elige el coche y compáralo con la misma configuración.':v.unlock}</p></div>${mode==='overview'?`${testing?choose:''}<button class="${testing?'text-button':'primary-button'}" data-garage-view="detail">Ver en detalle <span>↗</span></button>`:`${choose}${workshopPanel(v,cfg??loadCustomization(v),studioPalette)}`}<span class="detail-note">${testing?'Selección libre · Configuración conservada':mode==='overview'?('Cuatro modelos con diseños exclusivos.'):available?'Entrenamiento libre · Récords por coche':'Puedes girarlo y explorarlo antes de ganarlo.'}</span>`;
}
