import {options} from '../studio/p2/fitment.js';
import {skins} from '../studio/p2/liveries.js';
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
import {clubIcon} from './club-ui.js';

const categories={
  skin:'Diseños',color:'Pintura',rims:'Llantas',wing:'Alerón',bodykit:'Carrocería',neon:'Neón',
  secondary:'Detalles',rimColor:'Color de llantas',glass:'Cristales',glassOpacity:'Opacidad',
  tires:'Neumáticos',brakes:'Frenos',engine:'Motor',turbo:'Turbo',exhaust:'Escape',flame:'Llamarada',
  lettering:'Rótulo',label:'Texto de rueda',plateStyle:'Placa',plate:'Matrícula'
};
const finishes=['#e91938','#ff7725','#ffcd20','#a5ea20','#04b792','#0fbaff','#214bea','#833fed','#f23786','#ffffff','#21232d'];
const finishNames=['Rojo PRL','Naranja','Amarillo','Lima','Esmeralda','Cian','Azul','Violeta','Fucsia','Blanco','Grafito'];
const levels=[
  ['Motor','+1,5 % aceleración','gauge'],['Transmisión','Abre el paso a neumáticos','gear-six'],
  ['Neumáticos','+1,5 % agarre','tire'],['Suspensión','+1,5 % respuesta','steering-wheel']
];
const button=(action,text,cls='',disabled=false)=>`<button type="button" class="${cls}" data-shop="${action}" ${disabled?'disabled':''}>${text}</button>`;
const back='<button type="button" class="bay-back" data-shop="back" aria-label="Volver al taller">×</button>';
const strip=content=>`<div class="bay-strip">${content}</div>`;
const footer=(text,disabled)=>`<div class="bay-actions">${back}${button('install',esc(text),'bay-go',disabled)}</div>`;

export function shopShell(){
  return `<div class="studio-body"><section class="studio-showroom">
    <div id="garage-stage" class="garage-stage"></div>
    <div class="bay-info"></div><div class="bay-tools"></div>
    <div class="bay-stats"></div>
  </section></div><div class="bay-tray"></div>`;
}

export function createShop(host,garage,league,{done,progress,earn,saved,notify}){
  const abort=new AbortController();
  const find=s=>host.querySelector(s),tray=find('.bay-tray');
  let id,vehicle,goal,mode='',category,base,tint,choices,order,step,busy=false;
  const flat=!garage.previewKit;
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
    tray.querySelector('[aria-pressed=true],button')?.focus({preventScroll:true});
  }
  const scrollToActive=row=>{
    const active=row.querySelector('[aria-pressed=true]');
    if(active)row.scrollLeft+=active.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-active.offsetWidth)/2;
  };
  if(garage.bindBayLight){
    const tools=find('.bay-tools');
    tools.innerHTML='<button type="button" class="garage-film"></button><button type="button" class="garage-light"></button>';
    garage.bindBayLight(tools.lastChild);
    garage.bindCinema?.(tools.firstChild,tools.lastChild);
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
    const cards=roster.map(v=>{
      const g=carGoal(league,v.id);
      return `<button type="button" data-bay-car="${v.id}" aria-pressed="${v.id===id}">
        <img src="${workshopThumb(v.id,'meta')}" alt="" loading="lazy">
        <span>${esc(modelName(v.id))}</span>
        <small>${g.owned?'N'+g.n+' · ':''}${g.need?g.cards+'/'+g.need+' cartas':'Máx.'}</small>
      </button>`;
    });
    tray.innerHTML=strip(cards.join(''))+`<div class="bay-actions">
      ${button('upgrade','Mejorar')}${button('custom','Customizar')}${button('done','Listo','bay-go')}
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
    try{
      await garage.select(next);
      if(abort.signal.aborted)return;
      garage.setView('customize');overview();
    }catch{busy=false;notify('No se pudo cargar el coche.');done();}
    finally{busy=false;}
  }
  function upgrades(n){
    discard();mode='upgrade';
    step=n??(goal.owned?Math.min(goal.n,4):0);
    const badge=find('.bay-info > div');
    const previewLevel=goal.owned&&step>=goal.n;
    badge.innerHTML=`<b>${vehiclePowerClass(vehicle)}</b> ${goal.owned?'Nivel '+goal.n:'Sin desbloquear'}`+
      (previewLevel?`<em> → N${step+1}</em>`:'');
    const costs=UPGRADE_COSTS[vehiclePowerClass(vehicle)];
    const cards=levels.map(([name,,icon],i)=>{
      const equipped=goal.owned&&i<goal.n-1;
      return `<button type="button" data-step="${i+1}" aria-pressed="${step===i+1}">
        ${clubIcon(icon)}<span>N${i+2} · ${name}</span><small>${equipped?'Instalado':costs[i]+' CR · '+UPGRADE_CARDS[i]+' cartas'}</small>
      </button>`;
    });
    if(!goal.owned)cards.unshift(`<button type="button" data-step="0" aria-pressed="${step===0}"><img src="${workshopThumb(id,'meta')}" alt=""><span>Desbloquear</span><small>0 CR</small></button>`);
    const next=step===(goal.owned?goal.n:0);
    const cost=step?costs[step-1]:0;
    const missing=next&&goal.missing&&league.available(id);
    const hint=!step&&!league.available(id)&&!goal.actionable?'Liga '+goal.source.name
      :!next?goal.owned&&step<goal.n?'Instalado':!goal.owned?'Desbloquea el coche':'Requiere nivel '+step
      :goal.blocked?'Termina la competición':goal.missing?goal.cards+' / '+goal.need+' cartas'
      :league.state.credits<cost?'Faltan '+(cost-league.state.credits)+' CR':goal.need+' cartas';
    tray.innerHTML=`<div class="bay-note">${step?levels[step-1][1]:esc(modelName(id))}<strong>${hint}</strong></div>`+
      strip(cards.join(''))+
      footer((step?'Instalar':'Desbloquear')+' · '+cost+' CR',!next||!goal.actionable)+
      (missing?button('earn','Ganar cartas gratis →','bay-earn'):'');
    scrollToActive(find('.bay-strip'));
    focusCurrent();
  }

  function customize(key='skin',message=''){
    discard();mode='custom';category=key;
    const {model}=catalogSlot(id);
    base=resolveWorkshopKit(id);
    tint={...garage.modelData.get(id).customization};
    const tabs=Object.entries(categories).map(([k,name])=>`<button type="button" data-bay-key="${k}" aria-pressed="${key===k}">${name}</button>`);
    const current=paintKeys.includes(key)?tint[key]:base[key];
    if(key==='skin'){
      choices=[{id:'',name:'De serie'},...skins[model]].map((s,i)=>({value:s.id,name:s.name,src:workshopLiveryThumb(model,i,'meta')}));
    }else if(paintKeys.includes(key)){
      const values=key==='glassOpacity'?[.2,.4,.6,.8,1]:finishes;
      choices=[...new Set([current,...values].filter(v=>v!=null))].map(value=>({
        value,name:key==='glassOpacity'?Math.round(value*100)+' %':finishNames[finishes.indexOf(value)]||'Original',
        art:`<i style="background:${key==='glassOpacity'?'rgba(120,192,255,'+value+')':esc(value)}"></i>`
      }));
    }else choices=(options[key]||[]).map((name,value)=>({name,value,art:clubIcon(key==='rims'||key==='tires'?'tire':'wrench')}));
    const cards=choices.map(({value,name,art,src},i)=>{
      const q=quote(value);
      return `<button type="button" data-option="${i}" aria-pressed="${q.applied}">${src?`<img src="${src}" alt="" loading="lazy">`:art}<span>${esc(name)}</span><small>${q.applied?'Instalado':q.price+' CR'}</small></button>`;
    });
    tray.innerHTML=`<div class="bay-tabs">${tabs.join('')}</div>`+
      (cards.length?strip(cards.join('')):`<label class="bay-text">${categories[key]} · ${prices[key]} CR<input data-bay-input type="text" maxlength="${key==='plate'?6:12}" value="${esc(current)}"></label>`)+
      '<div class="bay-confirm" aria-live="polite"></div>';
    confirm(message);
    scrollToActive(find('.bay-tabs'));
    if(cards.length)scrollToActive(find('.bay-strip'));
    focusCurrent();
  }
  function confirm(message=''){
    const price=order?.price||0,selected=order&&!order.applied;
    const status=message||(!goal.owned?'Prueba gratis · Desbloquea el coche para instalar'
      :price>league.state.credits?'Faltan '+(price-league.state.credits)+' CR'
      :flat&&category!=='skin'?'Vista de esta pieza solo en 3D'
      :selected?'En prueba · Gratis':choices.length?'Toca una tarjeta para probar gratis':'Escribe para probar gratis');
    const label=!selected?'Instalado':(price?'Instalar':'Equipar')+' · '+price+' CR';
    find('.bay-confirm').innerHTML=`<div class="bay-note">${esc(status)}</div>`+footer(label,!selected||!goal.owned||price>league.state.credits);
  }
  function preview(value){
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
    if(mode==='upgrade'){
      if(goal.actionable&&step===(goal.owned?goal.n:0))progress(id,goal.owned);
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
    const previous=mode;
    overview();
    find('[data-shop='+previous+']')?.focus({preventScroll:true});
  }
  tray.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy||b.disabled)return;
    const d=b.dataset;
    if(d.bayCar)return select(d.bayCar);
    if(d.bayKey)return customize(d.bayKey);
    if(d.option!=null)return preview(choices[d.option].value);
    if(d.step!=null)return upgrades(Number(d.step));
    switch(d.shop){
      case 'back':case 'done':return backToCars();
      case 'custom':return customize();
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
      abort.abort();observer.disconnect();discard();
      if(!flat){garage.camera.zoom=initialZoom;garage.camera.updateProjectionMatrix();}
    }};
}
