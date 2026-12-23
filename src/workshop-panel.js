import { options, palette, validateKit, installation } from '../studio/p2/fitment.js';
import { allowsPart } from '../studio/p2/power.js';
import { skins } from '../studio/p2/liveries.js';
import { visorModes, visorText, visorExtras } from '../studio/p2/windscreen.js';
import { escapeTeamName } from './team-liveries.js';
import { plateInput } from '../studio/p2/plate.js';
import { catalogSlot } from './catalog-slot.js';
import { workshopLiveryThumb } from './workshop-thumbs.js';
import { resolveWorkshopKit, purchaseWorkshopKit } from './workshop-vehicle.js';
import { clubIcon } from './club-ui.js';

const groups=(model,id)=>[
  ['Carrocería', [['bodykit','Carrocería'],...(allowsPart(model,'accessory',id)?[['accessory','Techo']]:[]),['wing','Alerón'],['neon','Neón']]],
  ['Acabados', [['lacquer','Pintura'],['sticker','Pegatinas'],['lensTint','Faros'],['stopLed','Luz de freno']]],
  ['Chasis', [['cage','Antivuelco'],['lightening','Aligeramiento']]],
  ['Ruedas y frenos', [['rims','Llantas'],['wheelArt','Llantas especiales'],['tires','Neumáticos'],['brakes','Frenos'],['lettering','Rótulo de rueda'],['label','Texto del neumático']]],
  [allowsPart(model,'engine',id)?'Motor y escape':'Escape', [
    ['engine','Motor'],['turbo','Turbo'],['nitro','Nitro'],['nitroFx','Efecto de nitro'],['exhaust','Escape'],['pipeStyle','Salidas'],['flame','Llamarada']
  ].filter(([key])=>allowsPart(model,key,id))],
  ['Matrícula', [['plateStyle','Estilo'],['plate','Matrícula']]],
  ['Parasol', [['visorMode','Mostrar'],['visorPilot','Piloto'],['visorTeam','Escudería'],['visorExtras','']]]
];

function partControl(kit,[key,name]){
  if(key==='visorExtras')return visorExtras(kit,'data-kit');
  if(key==='visorPilot'||key==='visorTeam'){
    const flag=key==='visorPilot'?1:2;
    const fallback=visorText({visorMode:flag})[0];
    return `<label data-visor-field="${flag}"${kit.visorMode&flag?'':' hidden'}>${name}<input type="text" data-kit="${key}" value="${escapeTeamName(kit[key])}" maxlength="20"
      placeholder="${escapeTeamName(fallback)}" autocapitalize="characters" autocomplete="off" spellcheck="false" enterkeyhint="done"><small>En blanco se usa el perfil</small></label>`;
  }
  if(key==='plate'||key==='label'){
    const plate=key==='plate';
    return `<label class="kit-${key}">${name}<input type="text" data-kit="${key}" value="${kit[key]}" maxlength="${plate?6:12}"
      placeholder="${plate?'6 caracteres':'Hasta 12 caracteres'}" autocapitalize="characters" autocomplete="off" autocorrect="off"
      spellcheck="false" enterkeyhint="done">${plate?'<small>6 letras o cifras</small>':''}</label>`;
  }
  return `<label>${name}<select data-kit="${key}">${(key==='visorMode'?visorModes:options[key]).map((label,i)=>
    `<option value="${i}"${kit[key]===i?' selected':''}>${label}</option>`).join('')}</select></label>`;
}

export function workshopPanel(v,cfg,paintPalette){
  const {model}=catalogSlot(v.id),kit=resolveWorkshopKit(v.id),colors=palette(model,kit);
  const designs=[{name:'De serie',id:''},...skins[model]];
  const current=designs.findIndex(d=>d.id===kit.skin);
  const color=cfg.color===v.color?colors.paint:cfg.color;
  return `<div class="kit-editor" data-workshop="${v.id}">
    <div class="kit-nav" role="group" aria-label="Personalización">
      ${['Diseños','Piezas','Pintura'].map((label,i)=>`<button type="button" data-kit-tab="${i}" aria-controls="kit-section-${i}" aria-expanded="${i===0}">${label}</button>`).join('')}
    </div>
    <div class="kit-section" id="kit-section-0">
      <div class="kit-title"><strong data-kit-name>${designs[current].name}</strong><span data-kit-count>${current+1} / ${designs.length}</span></div>
      <div class="kit-strip" role="group" aria-label="Diseños de carrocería">
        ${designs.map((row,i)=>`<button type="button" data-kit-design="${row.id}" aria-current="${current===i}" aria-label="${row.name}">
          <img width="152" height="87" decoding="async" loading="lazy" src="${workshopLiveryThumb(model,i)}" alt="">
          <span>${i===0?'Serie':'N.º '+row.number}</span>${clubIcon('check')}</button>`).join('')}
      </div>
      <div class="kit-arrows">
        <button type="button" data-kit-step="-1" aria-label="Diseño anterior">${clubIcon('caret-right')}Anterior</button>
        <button type="button" data-kit-step="1" aria-label="Diseño siguiente">Siguiente${clubIcon('caret-right')}</button>
      </div>
    </div>
    <div class="kit-section" id="kit-section-1" hidden>
      <p>Las piezas cambian el aspecto y mantienen las prestaciones de serie.</p>
      ${groups(model,v.id).map(([label,keys])=>`<details name="kit-parts"><summary>${label}${clubIcon('caret-down')}</summary>
        <div class="workshop-fields">${keys.map(pair=>partControl(kit,pair)).join('')}</div>
      </details>`).join('')}
    </div>
    <div class="kit-section" id="kit-section-2" hidden>
      ${paintPalette({color:colors.paint},{color})}
      <div class="workshop-fields">
        <label>Pintura a medida<input type="color" data-custom="color" value="${color}"></label>
        <label>Franjas<input type="color" data-custom="secondary" value="${cfg.secondary||colors.accent}"></label>
        <label>Color de llanta<input type="color" data-custom="rimColor" value="${cfg.rimColor||colors.rim}"></label>
        <label>Tinte de lunas<input type="color" data-custom="glass" value="${cfg.glass||'#91a0b7'}"></label>
        <label class="kit-opacity">Opacidad de lunas<input type="range" min=".2" max="1" step=".05" data-custom="glassOpacity" value="${cfg.glassOpacity??.85}"></label>
      </div>
      <details class="studio-files">
        <summary>Textura personalizada ${clubIcon('caret-down')}</summary>
        <label class="wrap-upload">Cargar textura UV<span>PNG, JPG o WEBP de hasta 8 MB. Solo para esta sesión.</span>
          <input type="file" id="vehicle-wrap-file" accept="image/png,image/jpeg,image/webp">
        </label>
        <button type="button" data-custom="wrap" value="none" data-kit-clear-wrap>Quitar textura</button>
      </details>
    </div>
    <small id="workshop-status" role="status">Prueba un diseño o una pieza y confirma el montaje.</small>
  </div>`;
}

export function bindWorkshop(panel,garage,onSaved){
  const editor=panel.querySelector('[data-workshop]');
  if(!editor||!garage)return;
  const id=editor.dataset.workshop,slot=catalogSlot(id),status=editor.querySelector('#workshop-status');
  const body=editor.closest('.studio-panel-body'),strip=editor.querySelector('.kit-strip');
  const cards=[...strip.querySelectorAll('button')];
  const flat=!garage.previewKit;
  const confirm=panel.querySelector('.primary-button[data-studio-close-panel]');
  const done=confirm.innerHTML;
  const close=panel.querySelector('header [data-studio-close-panel]');
  if(close&&garage.bindBayLight){
    const light=document.createElement('button');
    light.type='button';light.className='garage-light';
    garage.bindBayLight(light);close.before(light);
    if(garage.bindCinema){
      const film=document.createElement('button');
      film.className='garage-film';
      garage.bindCinema(film,light);light.before(film);
    }
  }
  let kit=resolveWorkshopKit(id),installed=kit,pending=null;
  const current=()=>cards.findIndex(c=>c.dataset.kitDesign===kit.skin);
  const active=()=>garage.selectedId===id&&editor.isConnected&&!panel.classList.contains('hidden');
  const center=()=>{
    const item=cards[current()];
    strip.scrollLeft=item.offsetLeft-(strip.clientWidth-item.offsetWidth)/2;
  };
  requestAnimationFrame(center);
  if(flat){
    editor.querySelector('.studio-files').hidden=true;
    editor.querySelector('#kit-section-1 p').textContent='Puedes guardar las piezas aquí y verlas al jugar en 3D.';
  }
  function displayKit(){
    cards.forEach((card,i)=>card.setAttribute('aria-current',String(i===current())));
    editor.querySelector('[data-kit-name]').textContent=cards[current()].getAttribute('aria-label');
    editor.querySelector('[data-kit-count]').textContent=(current()+1)+' / '+cards.length;
    for(const label of editor.querySelectorAll('[data-visor-field]'))label.hidden=!(kit.visorMode&Number(label.dataset.visorField));
    for(const field of editor.querySelectorAll('[data-kit]')){
      if(field.value===String(kit[field.dataset.kit]))continue;
      field.value=String(kit[field.dataset.kit]);
      // The label input can also enable its print, as can a flame colour
      // with a factory exhaust. Keep the adjacent styled select in sync.
      if(field.tagName==='SELECT')field.dispatchEvent(new Event('change'));
    }
  }
  function displayPaint(apply=false){
    const colors=palette(slot.model,kit);
    const swatch=editor.querySelector('[data-studio-paint]');
    swatch.dataset.studioPaint=colors.paint;
    swatch.style.setProperty('--paint',colors.paint);
    for(const button of editor.querySelectorAll('[data-studio-paint]'))button.setAttribute('aria-pressed',String(button===swatch));
    editor.querySelector('[data-paint-name]').textContent=swatch.getAttribute('aria-label');
    editor.querySelector('#vehicle-wrap-file').value='';
    const next={color:colors.paint,secondary:colors.accent,rimColor:colors.rim};
    for(const [key,value] of Object.entries(next))editor.querySelector('[data-custom="'+key+'"]').value=value;
    // The fixed-angle fallback uses its slot colour to indicate no extra tint.
    if(flat&&apply)garage.customize({...next,color:garage.modelData.get(id).vehicle.color,wrap:'none'});
  }
  function preview(key,value){
    if(!active())return;
    if(key==='plate'&&plateInput(value).length!==6){
      status.textContent='La matrícula necesita seis letras o cifras.';
      displayKit();
      return;
    }
    const draft={...kit,[key]:value};
    if(key==='label'&&value.trim()&&!draft.lettering)draft.lettering=1;
    if(key==='flame'&&value&&!draft.exhaust)draft.exhaust=1;
    const next=validateKit(slot.model,draft,slot.id);
    if(next[key]===kit[key]){displayKit();return;}
    const changed=Object.keys(next).some(k=>next[k]!==installed[k]);
    const paint=palette(slot.model,next);
    const colors=next.skin!==installed.skin?{color:paint.paint,secondary:paint.accent,rimColor:paint.rim,wrap:'none'}:null;
    try{
      if(changed)garage.previewKit?.(key,next,colors);
      else garage.cancelPreview?.();
    }catch{
      status.textContent='No se pudo mostrar la pieza.';
      displayKit();return;
    }
    kit=next;
    pending=changed?key:null;
    displayKit();
    if(key==='skin'){center();displayPaint();}
    const fresh=changed&&installation(id,slot.model,installed,kit,key).piece;
    confirm.toggleAttribute('data-install-kit',changed);
    confirm.innerHTML=changed?(fresh?'Instalar gratis':'Equipar')+' '+clubIcon('check'):done;
    status.textContent=changed?'Vista previa · Cierra con la X para descartar.':'Equipado.';
  }
  confirm.addEventListener('click',async event=>{
    if(!pending||!active())return;
    event.stopPropagation();
    const receipt=purchaseWorkshopKit(id,installed,kit,pending);
    if(!receipt.saved){
      status.textContent='No se pudo guardar. Comprueba el espacio de este dispositivo.';
      return;
    }
    const previous=installed;
    installed=kit;pending=null;
    confirm.removeAttribute('data-install-kit');confirm.innerHTML=done;
    onSaved?.(id);
    status.textContent=!flat&&receipt.piece?'Instalando…':'Equipado.';
    try{
      if(!flat){
        garage.installPreview(previous,kit,receipt.piece,()=>{
          if(active()&&!pending)status.textContent='Equipado.';
        });
      }else if(previous.skin!==kit.skin){
        displayPaint(true);
        await garage.select(id);
        if(active())garage.setView('customize');
      }
    }catch{
      status.textContent='Guardado. Vuelve a abrir el taller para ver el cambio.';
    }
  });
  editor.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b)return;
    const {kitDesign,kitStep,kitTab}=b.dataset;
    if(kitTab!=null){
      for(const tab of editor.querySelectorAll('[data-kit-tab]'))tab.setAttribute('aria-expanded',String(tab===b));
      for(const section of editor.querySelectorAll('.kit-section'))section.hidden=section.id!==b.getAttribute('aria-controls');
      body.scrollTop=0;
      if(kitTab==='0')center();
    }else if(kitDesign!=null)preview('skin',kitDesign);
    else if(kitStep)preview('skin',cards[(current()+Number(kitStep)+cards.length)%cards.length].dataset.kitDesign);
    else if(b.hasAttribute('data-kit-clear-wrap')){
      editor.querySelector('#vehicle-wrap-file').value='';
      b.dispatchEvent(new Event('input',{bubbles:true}));
    }
  });
  editor.addEventListener('change',event=>{
    const field=event.target;
    if(field.dataset.kit)preview(field.dataset.kit,field.tagName==='SELECT'&&field.dataset.kit!=='visorBadge'?Number(field.value):field.value);
  });
  editor.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&event.target.type==='text'){event.preventDefault();event.target.blur();}
  });
  for(const part of editor.querySelectorAll('details'))part.addEventListener('toggle',()=>{
    if(part.open&&active())body.scrollTop+=part.getBoundingClientRect().top-editor.querySelector('.kit-nav').getBoundingClientRect().bottom-6;
  });
}

