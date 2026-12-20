import {options} from '../studio/p2/fitment.js';
import {skins,drawLivery} from '../studio/p2/liveries.js';
import {plateInput} from '../studio/p2/plate.js';
import {inscription} from '../studio/p2/sidewall.js';
import {catalogSlot} from './catalog-slot.js';
import {resolveWorkshopKit} from './workshop-vehicle.js';
import {workshopThumb,workshopLiveryThumb} from './workshop-thumbs.js';
import {quotePart,installPart,paintKeys,prices} from './workshop-store.js';
import {modelName} from './driver-journey.js';
import {carGoal,esc} from './league-ui.js';
import {vehiclePowerClass} from './vehicle-regulations.js';
import {UPGRADE_CARDS,UPGRADE_COSTS} from './economy-config.js';
import {emblem} from './club-motion.js';
import {cardArt,cardMetals,paintBadges} from './garage-card-art.js';

// One tile per part family. Related finishes stay with their part.
const families=[
  ['rims','Llantas',1,'#2268ce','rimColor'],['skin','Vinilos',0,'#d62241'],
  ['color','Pintura','#ef1535','#fc4128'],['glass','Cristales','#39dcff','#0089aa','glassOpacity'],
  ['tires','Neumáticos',3,'#b7491b'],['plateStyle','Matrícula',2,'#d77a14','plate'],
  ['wing','Alerón',3,'#713ecd'],['bodykit','Carrocería',2,'#d53065'],
  ['brakes','Frenos',2,'#cd1d34'],['engine','Motor',3,'#255ec8'],
  ['turbo','Turbo',1,'#008eae'],['exhaust','Escape',2,'#7a52c2'],
  ['neon','Neón',1,'#0d52a2'],['flame','Llamarada',0,'#c32b30'],
  ['lettering','Rótulos',3,'#784ec6','label'],['secondary','Detalles','#ffca22','#f39c1b']
];
const sections={rims:['Modelo','Color'],glass:['Color','Opacidad'],plateStyle:['Estilo','Texto'],lettering:['Estilo','Texto']};
const grid=cards=>`<div class="bay-grid">${cards.join('')}</div>`;
const credits=price=>`${emblem('coin',15)}${price} CR`;
const header=(title,go,label,extra='')=>`<div class="bay-heading">
  <button type="button" data-shop="${go}" aria-label="${label}">‹</button>
  <h3>${title}</h3>${extra}</div>`;
const finishes=['#e91938','#ff7725','#ffcd20','#a5ea20','#04b792','#0fbaff','#214bea','#833fed','#f23786','#ffffff','#21232d'];
const finishNames=['Rojo PRL','Naranja','Amarillo','Lima','Esmeralda','Cian','Azul','Violeta','Fucsia','Blanco','Grafito'];
const levels=[
  ['Motor','+1,5 % aceleración','engine'],['Transmisión','Abre el paso a neumáticos','gears'],
  ['Neumáticos','+1,5 % agarre','tires'],['Suspensión','+1,5 % respuesta','suspension']
];
const button=(action,text,cls='',disabled=false)=>`<button type="button" class="${cls}" data-shop="${action}" ${disabled?'disabled':''}>${text}</button>`;
const back='<button type="button" class="bay-back" data-shop="back" aria-label="Volver al taller">×</button>';
const strip=content=>`<div class="bay-strip">${content}</div>`;
const footer=(text,disabled)=>`<div class="bay-actions">${back}${button('install',esc(text),'bay-go',disabled)}</div>`;

export function shopShell(){
  return `<div class="studio-body"><section class="studio-showroom">
    <div id="garage-stage" class="garage-stage"></div>
    <div class="bay-info"></div>${cardMetals}<div class="bay-tools"></div>
    <div class="bay-stats"></div>
  </section></div><div class="bay-tray"></div>`;
}

export function createShop(host,garage,league,{done,progress,earn,saved,notify}){
  const abort=new AbortController();
  const find=s=>host.querySelector(s),tray=find('.bay-tray');
  let id,vehicle,goal,mode='',category,base,tint,choices,order,step,busy=false;
  let family,menuScroll=0;
  const flat=!garage.previewKit;
  const owned=()=>id===garage.selectedId&&league.owns(id);
  const tools=find('.bay-tools');
  // Match the collection order and keep the camera framing when the tray resizes.
  const roster=[...garage.pageVehicles].sort((a,b)=>
    Number(league.owns(b.id))-Number(league.owns(a.id))||
    Number(league.available(b.id))-Number(league.available(a.id)));
  const initialZoom=garage.camera?.zoom;
  const stage=find('#garage-stage');
  const observer=new ResizeObserver(()=>{
    if(flat||!stage.clientHeight||abort.signal.aborted)return;
    const ratio=stage.clientWidth/stage.clientHeight;
    garage.camera.zoom=initialZoom*Math.min(1.55,Math.max(1,ratio*1.75));
    garage.camera.updateProjectionMatrix();
  });
  observer.observe(stage);
  const quote=value=>quotePart(league,id,base,tint,category,value);
  function focusCurrent(){
    (tray.querySelector('[aria-pressed=true]')||tray.querySelector('button'))?.focus({preventScroll:true});
  }
  const scrollToActive=row=>{
    const active=row.querySelector('[aria-pressed=true]');
    if(active)row.scrollLeft+=active.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-active.offsetWidth)/2;
  };
  function clearTools(){
    // Detach the previous film trigger before loading a different slot.
    const film=tools.querySelector('.garage-film');
    if(film){film.disabled=true;film.onclick=null;}
    tools.replaceChildren();
  }
  function showTools(){
    if(!owned()||!garage.bindBayLight||tools.childElementCount)return;
    tools.innerHTML='<button type="button" class="garage-film"></button><button type="button" class="garage-light"></button>';
    garage.bindBayLight(tools.lastChild);
    garage.bindCinema?.(tools.firstChild,tools.lastChild);
    const film=tools.firstChild,start=film.onclick;
    film.onclick=()=>{if(!busy&&owned())start?.();};
  }

  function discard(){
    garage.cancelPreview?.();
    find('.bay-flat')?.remove();
    order=null;
  }
  function identify(){
    id=garage.selectedId;
    vehicle=garage.pageVehicles.find(v=>v.id===id);
    goal=carGoal(league,id);
    const badge=goal.owned?'Nivel '+goal.n:'Sin desbloquear';
    find('.bay-info').innerHTML=`<div><b>${vehiclePowerClass(vehicle)}</b> ${badge}</div><h2>${esc(modelName(id))}</h2>`;
    find('.bay-stats').innerHTML=['Velocidad','Control','Derrape'].map((label,i)=>{
      const value=vehicle.stats[i];
      return `<div>${label}<b>${value.toFixed(1).replace('.',',')}</b><i style="--fill:${value*10}%"></i></div>`;
    }).join('');
  }
  function overview(){
    discard();mode='';identify();
    host.toggleAttribute('data-locked',!goal.owned);
    tray.removeAttribute('data-catalog');
    showTools();
    const cards=roster.map(v=>{
      const g=carGoal(league,v.id);
      return `<button type="button" data-bay-car="${v.id}"${g.owned?'':' data-locked'} aria-pressed="${v.id===id}">
        <img src="${workshopThumb(v.id,'meta')}" alt="" loading="lazy">
        <span>${esc(modelName(v.id))}</span>
        <small>${g.owned?'N'+g.n+' · ':''}${g.need?g.cards+'/'+g.need+' cartas':'Máx.'}</small>
      </button>`;
    });
    const unlock=goal.actionable?button('unlock','Desbloquear · 0 CR','bay-go')
      :league.available(id)?button('earn','Ganar cartas')
      :`<strong>Liga ${esc(goal.source.name)}</strong>`;
    const progress=`<div class="bay-unlock"><span>${goal.cards} / ${goal.need} cartas</span>
      <progress value="${goal.cards}" max="${goal.need}" aria-label="Desbloqueo"></progress></div>`;
    const actions=goal.owned?button('upgrade','Mejorar')+button('custom','Customizar'):unlock;
    tray.innerHTML=strip(cards.join(''))+(goal.owned?'':progress)+`<div class="bay-actions">
      ${actions}${button('done','Listo',!goal.owned&&goal.actionable?'':'bay-go')}
    </div>`;
    scrollToActive(find('.bay-strip'));
    focusCurrent();
  }
  function neighbor(direction){
    const index=roster.findIndex(v=>v.id===id);
    return roster[index+direction]?.id;
  }
  async function select(next){
    if(busy||!next||next===id||mode)return;
    busy=true;
    clearTools();
    host.toggleAttribute('data-locked',!league.owns(next));
    try{
      await garage.select(next);
      if(abort.signal.aborted)return;
      garage.setView('customize');overview();
    }catch{busy=false;notify('No se pudo cargar el coche.');done();}
    finally{busy=false;}
  }
  function upgrades(n){
    if(!owned())return;
    discard();mode='upgrade';
    step=n??Math.min(goal.n,4);
    const badge=find('.bay-info > div');
    const previewLevel=step>=goal.n;
    badge.innerHTML=`<b>${vehiclePowerClass(vehicle)}</b> ${goal.owned?'Nivel '+goal.n:'Sin desbloquear'}`+
      (previewLevel?`<em> → N${step+1}</em>`:'');
    const costs=UPGRADE_COSTS[vehiclePowerClass(vehicle)];
    const cards=levels.map(([name,,part],i)=>{
      const equipped=i<goal.n-1;
      return `<button type="button" data-step="${i+1}" aria-pressed="${step===i+1}">
        <span class="bay-art">${cardArt(part,3)}</span><span>N${i+2} · ${name}</span>
        <small>${equipped?'Instalado':credits(costs[i])}</small>
      </button>`;
    });
    const next=step===goal.n,cost=costs[step-1];
    const hint=step<goal.n?'Instalado':!next?'Requiere nivel '+step
      :goal.blocked?'Termina la competición':!goal.missing&&league.state.credits<cost?'Faltan '+(cost-league.state.credits)+' CR'
      :goal.cards+' / '+UPGRADE_CARDS[step-1]+' cartas';
    tray.innerHTML=`<div class="bay-note">${levels[step-1][1]}<strong>${hint}</strong></div>`+
      grid(cards)+footer(step<goal.n?'Instalado':'Instalar · '+cost+' CR',!next||!goal.actionable)+
      (next&&goal.missing?button('earn','Ganar cartas gratis →','bay-earn'):'');
    focusCurrent();
  }

  function openCategories(restore=false){
    if(!owned())return;
    discard();mode='categories';tray.dataset.catalog='categories';
    if(!restore)menuScroll=0;
    const {model}=catalogSlot(id);
    const cards=families.map(([key,name,sample,tone])=>{
      const visual=key==='skin'?'<canvas width="192" height="192" aria-hidden="true"></canvas>'
        :cardArt(key,sample);
      return `<button type="button" data-bay-key="${key}" style="--tone:${tone}">
        <span class="bay-art">${visual}</span><span>${name}</span></button>`;
    });
    tray.innerHTML=header('Customizar','back','Volver al taller')+grid(cards);
    const canvas=find('.bay-grid canvas');
    drawLivery(canvas.getContext('2d'),skins[model].find(s=>s.collection==='racing')||skins[model][0],'badge');
    find('.bay-grid').scrollTop=menuScroll;
    const selected=restore?find('[data-bay-key="'+family[0]+'"]'):find('[data-bay-key]');
    selected.focus({preventScroll:true});
  }

  function customize(key,message=''){
    if(!owned())return;
    if(mode==='categories')menuScroll=find('.bay-grid').scrollTop;
    discard();mode='custom';category=key;tray.dataset.catalog='parts';
    family=families.find(([primary,,,,other])=>key===primary||key===other);
    const [primary,title,,tone,other]=family;
    const {model}=catalogSlot(id);
    base=resolveWorkshopKit(id);
    tint={...garage.modelData.get(id).customization};
    const current=paintKeys.includes(key)?tint[key]:base[key];
    if(key==='skin'){
      choices=skins[model].map((skin,i)=>({value:skin.id,name:skin.name,skin,src:workshopLiveryThumb(model,i+1,'meta')}));
      choices.sort((a,b)=>Number(b.skin?.collection==='racing')-Number(a.skin?.collection==='racing'));
      choices.unshift({value:'',name:'De serie',src:workshopLiveryThumb(model,0,'meta')});
    }else if(paintKeys.includes(key)){
      const values=key==='glassOpacity'?[.2,.4,.6,.8,1]:finishes;
      choices=[...new Set([current,...values].filter(v=>v!=null))].map(value=>({
        value,name:key==='glassOpacity'?Math.round(value*100)+' %':finishNames[finishes.indexOf(value)]||'Original'
      }));
    }else choices=(options[key]||[]).map((name,value)=>({name,value}));
    const cards=choices.map(({value,name,src,skin},i)=>{
      const q=quote(value);
      const factory=!value&&['turbo','wing','bodykit','engine'].includes(key);
      const visual=factory?'<img alt="" src="'+workshopThumb(id,'meta')+'">':src&&!skin?`<img src="${src}" alt="">`:cardArt(key,value,skin);
      return `<button type="button" data-option="${i}" aria-pressed="${q.applied}" style="--tone:${tone}">
        <span class="bay-art">${visual}</span><span>${esc(name)}</span>
        <small>${q.applied?'Instalado':credits(q.price)}</small></button>`;
    });
    const toggle=other?`<div class="bay-toggle">${[primary,other].map((k,i)=>
      `<button type="button" data-bay-key="${k}" aria-pressed="${k===key}">${sections[primary][i]}</button>`).join('')}</div>`:'';
    tray.innerHTML=header(title,'families','Volver a categorías',toggle)+
      (cards.length?grid(cards):`<label class="bay-text">${title} · ${prices[key]} CR<input data-bay-input type="text" maxlength="${key==='plate'?6:12}" value="${esc(current)}"></label>`)+
      '<div class="bay-confirm" aria-live="polite"></div>';
    if(key==='skin')paintBadges(tray,choices);
    confirm(message);
    const selected=find('[data-option][aria-pressed=true]');
    if(selected){
      selected.focus({preventScroll:true});
      if(message)selected.scrollIntoView({block:'nearest'});
    }
  }
  function confirm(message=''){
    const price=order?.price||0,selected=order&&!order.applied;
    const status=message||(price>league.state.credits?'Faltan '+(price-league.state.credits)+' CR'
      :flat&&category!=='skin'?'Vista de esta pieza solo en 3D'
      :selected?'En prueba · Gratis':choices.length?'Toca una tarjeta para probar gratis':'Escribe para probar gratis');
    const label=!selected?(!choices.length?'Instalar · '+prices[category]+' CR':'Instalado'):(price?'Instalar':'Equipar')+' · '+price+' CR';
    find('.bay-confirm').innerHTML=`<div class="bay-note">${esc(status)}</div>`+footer(label,!selected||!goal.owned||price>league.state.credits);
  }
  function preview(value){
    if(!owned()||mode!=='custom')return;
    discard();
    const q=quote(value);
    try{
      showTrial(q);
    }catch{
      discard();
      confirm('No se pudo mostrar la pieza.');
      return;
    }
    for(const card of tray.querySelectorAll('[data-option]')){
      card.setAttribute('aria-pressed',String(choices[card.dataset.option].value===value));
    }
    confirm(q.applied?'Ya instalado':'');
  }
  function showTrial(q){
    if(!q.applied){
      if(!flat){
        garage.previewKit(category,q.kit,q.patch);
        if(!garage.trial)throw Error('Prueba no disponible');
        if(q.paint)garage.customize(q.patch);
      }else if(category==='skin'){
        const image=document.createElement('img');
        image.className='bay-flat';image.src=choices.find(c=>c.value===q.value).src;
        find('.studio-showroom').append(image);
      }
      order=q;
    }
  }
  async function install(){
    if(!owned())return;
    if(mode==='upgrade'){
      if(goal.actionable&&step===goal.n)progress(id,true);
      return;
    }
    if(!order||!goal.owned||mode!=='custom')return;
    busy=true;
    const q=order;
    find('[data-shop=install]').disabled=true;
    try{
      const piece=await installPart(league,q);
      order=null;
      saved(id);
      find('.pilot-wallet').lastChild.nodeValue=league.state.credits+' CR';
      if(flat){await garage.select(id);garage.setView('customize');}
      else garage.installPreview(q.base,q.kit,piece);
      customize(category,'Instalado'+(q.price?' · −'+q.price+' CR':''));
    }catch(error){
      if(order)confirm(error.message);
      else{busy=false;done();notify('Guardado. Vuelve a abrir el taller para ver el cambio.');}
    }
    finally{busy=false;}
  }
  function backToCars(){
    if(busy)return;
    if(!mode)return done();
    if(mode==='custom')return openCategories(true);
    const previous=mode==='categories'?'custom':mode;
    overview();
    find('[data-shop='+previous+']')?.focus({preventScroll:true});
  }
  tray.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy||b.disabled)return;
    const d=b.dataset;
    if(d.bayCar)return select(d.bayCar);
    if(d.bayKey)return customize(d.bayKey);
    if(d.option!=null&&mode==='custom')return preview(choices[d.option].value);
    if(d.step!=null)return upgrades(Number(d.step));
    switch(d.shop){
      case 'back':case 'done':return backToCars();
      case 'custom':return openCategories();
      case 'families':return openCategories(true);
      case 'unlock':if(!goal.owned&&goal.actionable)progress(id,false);return;
      case 'upgrade':return upgrades();
      case 'earn':return earn(id,goal.owned);
      case 'install':return install();
    }
  },{signal:abort.signal});
  tray.addEventListener('input',e=>{
    if(!e.target.matches('[data-bay-input]')||busy)return;
    const value=category==='plate'?plateInput(e.target.value):inscription(e.target.value);
    if(category==='plate'&&value.length!==6){discard();confirm('Escribe 6 letras o números');return;}
    preview(value);
  },{signal:abort.signal});
  overview();
  return {select,neighbor,back:backToCars,upgrades,get busy(){return busy;},get editing(){return !!mode;},
    dispose(){
      abort.abort();observer.disconnect();discard();clearTools();host.removeAttribute('data-locked');
      if(!flat){garage.camera.zoom=initialZoom;garage.camera.updateProjectionMatrix();}
    }};
}
