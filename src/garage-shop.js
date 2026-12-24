import {driverUniform,uniformOptions,uniformMode,setUniformMode} from './team-liveries.js';
import {visorModes,visorSettings,visorEnabled,visorText,visorExtras,paintVisor} from '../studio/p2/windscreen.js';
import {showUpgrade,compareUpgrade} from './upgrade-show.js';
import {serviceDuration} from './team-service.js';
import {dents,repairCar,REPAIR_PRICE,showDents} from './garage-repair.js';
import {dustLevel,washCar,WASH_PRICE} from './car-wash.js';
import {allowsPart} from '../studio/p2/power.js';
import {loadout,parts,partOffer,carLevel,carTone,scoreLabel,scoreMax,aura,cosmetics,auraFamily,performanceParts,tyreCompounds} from './car-progression.js';
import {specials} from '../studio/p2/special-kits.js';
import {silverArtEnabled,options,findSkin,palette} from '../studio/p2/fitment.js';
import {skins,foundersSkin} from '../studio/p2/liveries.js';
import {plateInput} from '../studio/p2/plate.js';
import {inscription} from '../studio/p2/sidewall.js';
import {catalogSlot} from './catalog-slot.js';
import {resolveWorkshopKit} from './workshop-vehicle.js';
import {workshopThumb,workshopLiveryThumb} from './workshop-thumbs.js';
import {previewStyle,quotePart,installPart,partCurrency,paintKeys,prices} from './workshop-store.js';
import {modelName} from './driver-journey.js';
import {carGoal,esc,carMeter} from './league-ui.js';
import {garageScore} from './vehicle-regulations.js';
import {upgradedVehicle} from './economy-config.js';
import {garageIcon} from './garage-icons.js';
import {amount,partPrice,partState,cardChange} from './garage-price-ui.js';
import {mechanicalArt,customArt,cardArt,cardMetals,paintBadges} from './garage-card-art.js';

// One tile per part family. Related finishes stay with their part.
function suitArt({paint,accent,foil}){
  return `<svg viewBox="0 0 90 60" aria-hidden="true" stroke="#10182b" stroke-width="1.5" stroke-linejoin="round">
    <path fill="${paint}" d="M16 57L21 40Q22 36 38 32H52Q68 36 69 40L74 57Z"/>
    <path fill="${accent}" d="M20 44L35 38L41 57H34L30 46L18 51ZM70 44L55 38L49 57H56L60 46L72 51Z"/>
    <path fill="${paint}" d="M27 24Q27 3 45 3T63 24L60 35Q45 44 30 35Z"/>
    <path fill="${accent}" d="M40 4H50L52 17H38Z"/>
    <path fill="#10182b" stroke="${foil}" stroke-width="3" d="M29 17Q45 13 61 17L58 27Q45 32 32 27Z"/>
    <path fill="#a5eaff" stroke="none" d="M34 19L49 17L39 21L34 24Z"/>
    <path fill="${foil}" d="M40 33H50L48 36H42Z"/>
  </svg>`;
}

// Keep the stored workshop keys. Club grades use a separate namespace
// because "engine" is also the historic key for the visible bonnet.
export const workshopAreas=[
  {name:'Mecánica',families:[
    ['turbo','Turbo',1,'#008eae'],
    ['exhaust','Escape',2,'#7a52c2',{exhaust:'Modelo',pipeStyle:'Salidas',flame:'Llamarada'}],
    ['nitro','Nitro',2,'#046bb7',{nitro:'Carga',nitroFx:'Efecto'}],
    ['cage','Chasis',2,'#b43c28',{cage:'Antivuelco',lightening:'Aligerar'}]
  ]},
  {name:'Ruedas',families:[
    ['tires','Neumáticos',3,'#b7491b',{tires:'Tipo',lettering:'Rótulo',label:'Texto'}],
    ['rims','Llantas',1,'#2268ce',{rims:'Modelo',rimColor:'Color',wheelArt:'Extras'}],
    ['brakes','Frenos',2,'#cd1d34',{brakes:'Discos',caliperColor:'Pinzas'}]
  ]},
  {name:'Carrocería',families:[
    ['bodykit','Kit de carrocería',2,'#d53065',silverArtEnabled?{bodykit:'Kits',art:'PRL-ART'}:{bodykit:'Kits'}],
    ['accessory','Techo',2,'#3470ae'],
    ['wing','Alerón',3,'#713ecd'],
    ['engine','Capó',3,'#255ec8'],
    ['glass','Cristales','#39dcff','#0089aa',{glass:'Tinte',glassOpacity:'Opacidad'}],
    ['visor','Parabrisas',0,'#006782'],
    ['plateStyle','Matrícula',2,'#d77a14',{plateStyle:'Estilo',plate:'Texto'}]
  ]},
  {name:'Estilo',families:[
    ['color','Pintura','#ef1535','#fc4128',{color:'Base',secondary:'Detalles',lacquer:'Acabado'}],
    ['skin','Vinilos',0,'#d62241',{skin:'Libreas',sticker:'Pegatinas'}],
    ['lensTint','Luces',1,'#006c82',{lensTint:'Faros',stopLed:'Freno',neon:'Neón'}],
    ['uniform','Piloto',0,'#5045ba']
  ]}
];
const statNames={force:'Aceleración',speed:'Punta',steer:'Respuesta',braking:'Frenada',grip:'Agarre',dry:'Seco',rain:'Lluvia',loose:'Nieve y arena'};
const changeText=n=>(n>0?'+':'')+n.toLocaleString('es-ES')+' %';
const effect=(kind,n)=>`<span title="${statNames[kind]}">${garageIcon(kind,18)}<span class="sr-only">${statNames[kind]} </span><b class="${n<0?'loss':n>0?'gain':''}">${changeText(n)}</b></span>`;
function performanceNote(key,index){
  if(key==='brakes'&&!index)return '<div class="bay-note">Mejora los discos para personalizar las pinzas.</div>';
  if(key==='tires'){
    const t=tyreCompounds[index];
    return `<div class="bay-effects" aria-label="Agarre según el terreno">${effect('dry',t.dry)}${effect('rain',t.wet)}${effect('loose',t.loose)}</div>`;
  }
  const chosen=performanceParts[key]?.[index];
  if(!chosen)return '';
  if(!index)return '';
  if(chosen.nitro)return '<div class="bay-note">+'+chosen.nitro+' % de aceleración durante 1,2 s al salir de un derrape.</div>';
  if(chosen.protection)return '<div class="bay-note">−'+chosen.protection+' % de daño acumulado por impacto.</div>';
  if(chosen.saving)return '<div class="bay-note">−'+chosen.saving+' % de masa. Acelera y frena antes.</div>';
  return '<div class="bay-effects">'+Object.entries(chosen).map(([k,n])=>effect(k,n)).join('')+'</div>';
}
const grid=cards=>`<div class="bay-grid">${cards.join('')}</div>`;
const costText=(price,currency)=>price+(currency==='gems'?' gemas':' CR');
const installCost=(cards,price,currency='credits')=>(cards?cards+' cartas + ':'')+costText(price,currency);
const credits=(price,cards=0)=>partPrice(cards,price,14);
const header=(title,go,label,extra='')=>`<div class="bay-heading">
  <button type="button" data-shop="${go}" aria-label="${label}">‹</button>
  <h3>${title}</h3>${extra}</div>`;
const finishes=['#e91938','#ff7725','#ffcd20','#a5ea20','#04b792','#0fbaff','#214bea','#833fed','#f23786','#ffffff','#21232d'];
const finishNames=['Rojo PRL','Naranja','Amarillo','Lima','Esmeralda','Cian','Azul','Violeta','Fucsia','Blanco','Grafito'];
const button=(action,text,cls='',disabled=false)=>`<button type="button" class="${cls}" data-shop="${action}" ${disabled?'disabled':''}>${text}</button>`;
const back='<button type="button" class="bay-back" data-shop="back" aria-label="Volver al taller">×</button>';
const strip=content=>`<div class="bay-strip">${content}</div>`;
function footer(label,disabled,cards=0,price=0,currency='credits'){
  const pay=price>0&&currency==='credits';
  const title=label+(pay?' · '+installCost(cards,price):'');
  const content=pay?partPrice(cards,price,19):'';
  return `<div class="bay-actions">${back}<button type="button" class="bay-go" data-shop="install" aria-label="${esc(title)}" ${disabled?'disabled':''}>${esc(label)}${content}</button></div>`;
}
const earnCards=()=>button('earn',garageIcon('card',19)+'Ver sobres','bay-earn');

export function shopShell(){
  return `<div class="studio-body"><section class="studio-showroom">
    <div class="showroom-campaign" aria-hidden="true"></div>
    <div class="showroom-marque"></div><div class="showroom-signature" aria-hidden="true"></div>
    <div id="garage-stage" class="garage-stage"></div>
    <div class="bay-info"></div>${cardMetals}<div class="bay-tools"></div>
    <button type="button" class="bay-wash" hidden>
      <svg width="22" height="24" viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 3C8 7 3 12 3 16a7 7 0 0 0 14 0c0-2-1-4-2-5M7 16c0 1.5 1 2.7 2.5 3M19 2v6m-3-3h6"/>
      </svg><span></span>
    </button>
    <button type="button" class="bay-repair" hidden>
      <svg width="22" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 5.5a6 6 0 0 1-7.7 7.7L6 20.5a2.1 2.1 0 0 1-3-3l7.3-7.3A6 6 0 0 1 18 2.5L14 6.5 17 9.5Z"/>
      </svg><span></span>
    </button>
    <div class="bay-stats"></div>
    <div class="bay-section" hidden role="group" aria-label="Vista de la pieza"></div>
  </section></div><div class="bay-tray"></div>`;
}

import {showroomBadge,showroomMake} from './showroom-marques.js';
import {garageSections} from './garage-order.js';
// The loan is the catalogue car, with no reference to another saved build.
export function dailyVehicle(league,vehicle){
  if(!league.owns(vehicle.id))return vehicle;
  const grades=loadout(league.state,vehicle.id).map(slot=>slot.grade);
  return upgradedVehicle(vehicle,league.level(vehicle.id),5,grades,resolveWorkshopKit(vehicle.id));
}

export function createShop(host,garage,league,{done,progress,earn,saved,notify,audio,favorites,developer=false,guided=false,dailyPick=null}){
  const abort=new AbortController();
  const find=s=>host.querySelector(s),tray=find('.bay-tray');
  let id,vehicle,goal,mode='',category,base,tint,choices,order,step,busy=false;
  let area=0,menuScroll=0,returnCard;
  const flat=!garage.previewKit;
  const owned=()=>id===garage.selectedId&&league.owns(id);
  const tools=find('.bay-tools'),wash=find('.bay-wash'),repair=find('.bay-repair');
  function washStatus(){
    const dirt=dustLevel(league.state,id);
    wash.hidden=developer||!!mode||!owned();
    repair.hidden=wash.hidden;
    repair.disabled=!dents(league.state,id).length;
    repair.querySelector('span').innerHTML=repair.disabled?'Intacto':'Reparar<small>'+REPAIR_PRICE+' CR</small>';
    repair.setAttribute('aria-label',repair.disabled?'Sin daños':'Reparar por '+REPAIR_PRICE+' CR');
    wash.disabled=!dirt;
    wash.querySelector('span').innerHTML=dirt?'Lavar<small>'+WASH_PRICE+' CR</small>':'Limpio';
    wash.setAttribute('aria-label',dirt?'Lavar por '+WASH_PRICE+' CR. Suciedad '+Math.ceil(dirt*100)+' %':'Coche limpio');
  }
  wash.addEventListener('click',payWash,{signal:abort.signal});
  function washComplete(){
    if(abort.signal.aborted)return;
    overview();
    notify('Coche lavado · −'+WASH_PRICE+' CR');
  }
  function showWash(dirt){
    mode='washing';
    tray.innerHTML='<div class="bay-rinse"><div class="bay-rinse-status">'+
      '<span>Lavado</span><strong role="status">Preparando</strong><i></i></div>'+
      button('skip-wash','Omitir')+'</div>';
    const label=tray.querySelector('strong'),bar=tray.querySelector('i');
    const progress=t=>{
      const phase=t<.89?'Preparando':t<2.46?'Enjabonando':t<3.99?'Aclarando':'Secando';
      if(label.textContent!==phase)label.textContent=phase;
      bar.style.setProperty('--progress',Math.min(1,t/serviceDuration));
    };
    if(!garage.playWash?.(id,dirt,progress,washComplete))return false;
    cameraPart='wash';
    tray.querySelector('button').focus({preventScroll:true});
    return true;
  }
  repair.addEventListener('click',async()=>{
    if(busy||mode||developer||!owned()||repair.disabled)return;
    const target=id;
    busy=true;repair.disabled=true;
    try{await repairCar(league,id,league.state.revision);}
    catch(error){if(!abort.signal.aborted){washStatus();notify(error.message);}return;}
    finally{busy=false;}
    if(abort.signal.aborted||target!==id)return;
    saved(id);refreshWallet();
    const model=garage.modelData?.get(id);
    const restore=()=>showDents(garage.scene,model,[]);
    const finish=()=>{
      restore();
      if(abort.signal.aborted)return;
      overview();notify('Coche reparado · −'+REPAIR_PRICE+' CR');
    };
    if(!model||flat)return finish();
    mode='repairing';washStatus();
    garage.startService('bodykit');
    if(!garage.service)return finish();
    cameraPart='wash';
    tray.innerHTML='<div class="bay-rinse"><div class="bay-rinse-status"><span>Reparación</span><strong role="status">Preparando</strong><i></i></div>'+button('skip-wash','Omitir')+'</div>';
    const label=tray.querySelector('strong'),bar=tray.querySelector('i');
    garage.repairFrame=t=>{
      const phase=t<.9?'Preparando':t<3.6?'Reparando chapa':'Revisando';
      if(label.textContent!==phase)label.textContent=phase;
      if(t>=3.6)restore();
      bar.style.setProperty('--progress',Math.min(1,t/serviceDuration));
    };
    garage.onFitted=finish;
    tray.querySelector('button').focus({preventScroll:true});
  },{signal:abort.signal});
  async function payWash(){
    if(busy||mode||developer||!owned())return;
    const dirt=dustLevel(league.state,id);
    if(!dirt)return;
    const short=WASH_PRICE-league.state.credits;
    if(short>0)return notify('Faltan '+short+' CR');
    const target=id;
    busy=true;
    wash.disabled=true;
    try{
      await washCar(league,target,league.state.revision);
    }catch(error){
      if(!abort.signal.aborted){washStatus();notify(error.message);}
      return;
    }finally{busy=false;}
    if(abort.signal.aborted||target!==id)return;
    wash.hidden=repair.hidden=true;
    saved(target);
    refreshWallet();
    // Payment is final even if WebGL is unavailable or the user skips.
    try{
      if(!flat&&showWash(dirt))return;
    }catch(error){
      console.warn('Lavado sin animación',error);
      garage.finishService?.();
    }
    garage.modelData?.get(id)?.setDust(0);
    washComplete();
  }
  // Match the collection order and keep the camera framing when the tray resizes.
  const roster=garageSections(garage.pageVehicles.filter(v=>dailyPick||developer||league.owns(v.id)||league.state.cards[v.id]>0),league,favorites,{ownedFirst:true}).flatMap(s=>s.cars);
  const initialZoom=garage.camera?.zoom;
  const stage=find('#garage-stage');
  let cameraPart;
  function frame(key){
    cameraPart=key;
    // Keep the crew visible until the installation finishes.
    if(!garage.service)garage.focusPiece?.(key);
  }
  function fitStage(){
    if(flat||!stage.clientHeight||abort.signal.aborted)return;
    if(garage.service||host.classList.contains('fitting'))return;
    if(cameraPart&&garage.focusPiece)return garage.focusPiece(cameraPart);
    const ratio=stage.clientWidth/stage.clientHeight;
    garage.camera.zoom=garage.showroom?garage.showroomZoom(ratio):initialZoom*Math.min(1.55,Math.max(1,ratio*1.75));
    garage.camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(fitStage);
  observer.observe(stage);
  const quote=(value,print)=>quotePart(league,id,base,tint,category,value,print);
  function focusCurrent(){
    (tray.querySelector('[aria-pressed=true]')||tray.querySelector('button'))?.focus({preventScroll:true});
  }
  // Touch uses native inertial scrolling. Capture the mouse only once it is a drag.
  const scrollToActive=row=>{
    let origin=null,dragged=false;
    row.addEventListener('dragstart',e=>e.preventDefault());
    row.addEventListener('pointerdown',e=>{
      dragged=false;
      if(e.pointerType==='mouse'&&e.button===0)
        origin={x:e.clientX,left:row.scrollLeft,id:e.pointerId};
    });
    row.addEventListener('pointermove',e=>{
      if(origin?.id!==e.pointerId||!(e.buttons&1))return;
      const dx=e.clientX-origin.x;
      if(!dragged&&Math.abs(dx)<5)return;
      if(!dragged){
        dragged=true;
        row.setPointerCapture(e.pointerId);
        row.classList.add('dragging');
      }
      row.scrollLeft=origin.left-dx;
    });
    const release=()=>{origin=null;row.classList.remove('dragging');};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])row.addEventListener(event,release);
    row.addEventListener('click',e=>{
      if(dragged&&e.detail){e.preventDefault();e.stopPropagation();}
    },true);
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

  function previewScore(next){
    const gauge=find('.bay-gauge.rating');
    if(!gauge)return;
    gauge.querySelector('em')?.remove();
    if(next&&next!==displayed.level)gauge.querySelector('.car-meter').insertAdjacentHTML('beforebegin',
      `<em style="color:${carTone(next)}"> → ${scoreLabel(next)}</em>`);
  }
  const section=find('.bay-section');
  let sectionKey='',sectionMode=1;
  function resetSection(){
    sectionKey='';
    if(section)section.hidden=true;
    garage.clearSection?.();
  }
  function inspect(refocus=true){
    if(!section||flat||!garage.inspectSection)return;
    const mechanical=mode==='component';
    const key=mechanical?parts[step].key:category;
    if(!mechanical&&(mode!=='custom'||!['nitro','cage','lightening','turbo'].includes(key)||key==='turbo'&&vehicle.powertrain.engine==='EV'))return;
    if(key!==sectionKey){
      sectionKey=key;
      sectionMode=1;
    }
    const value=mechanical?grade:(order?.kit??base)[key];
    const grades=Object.fromEntries(loadout(league.state,id).map(({grade},i)=>[parts[i].key,grade]));
    if(sectionMode)garage.inspectSection(key,value,grades,sectionMode===2);
    else garage.clearSection();
    section.hidden=guided||!!garage.service;
    if(!section.childElementCount)section.innerHTML=['Exterior','Rayos X','Detalle'].map((name,i)=>
      '<button type="button" data-section="'+i+'">'+name+'</button>').join('');
    for(const b of section.children)b.setAttribute('aria-pressed',String(Number(b.dataset.section)===sectionMode));
    if(refocus)frame(key);
  }
  section?.addEventListener('click',event=>{
    const b=event.target.closest('[data-section]');
    if(!b||busy||garage.service)return;
    sectionMode=Number(b.dataset.section);
    inspect();
  },{signal:abort.signal});
  function discard(keepView=false){
    if(!keepView)resetSection();
    previewScore();
    garage.cancelPreview?.();
    find('.bay-flat')?.remove();
    order=null;
  }
  let displayed;
  function identify(){
    id=garage.selectedId;
    vehicle=garage.pageVehicles.find(v=>v.id===id);
    goal=carGoal(league,id);
    const kit=resolveWorkshopKit(id);
    const level=goal.owned?carLevel(league.state,vehicle,kit):carLevel({},vehicle),bonus=aura(league.state,id);
    const prior=displayed?.id===id?displayed:null;
    const meter=(name,label,value,max,from)=>`<span class="bay-gauge ${name}" ${from!=null&&value!==from?'data-changed':''}>
      ${label}${carMeter(name==='rating'?'Rendimiento':'Aura',value,max,from??0)}</span>`;
    const badge=developer?'Taller de pruebas':goal.owned?meter('rating',scoreLabel(level),level,scoreMax,prior?.level)+
      meter('aura','Aura +'+bonus+' %',bonus,5,prior?.bonus):dailyPick?'Préstamo de serie':'Sin desbloquear';
    displayed={id,level,bonus};
    const spec=vehicle.powertrain;
    const fitted=dailyPick&&!goal.owned?vehicle:upgradedVehicle(vehicle,goal.n,5,loadout(league.state,id).map(slot=>slot.grade),kit);
    const top=spec.top*(fitted.speed/vehicle.speed);
    // Same dry, straight-line launch curve used by the catalogue powertrain.
    const launch=spec.zeroTo100*vehicle.acceleration/fitted.acceleration*
      (top*Math.atanh(100/top))/(spec.top*Math.atanh(100/spec.top));
    const control=vehicle.stats[1]*(fitted.response/vehicle.response)*(fitted.grip/vehicle.grip);
    const box=spec.gears===1?'Directa':spec.gears+' vel.';
    find('.bay-info').innerHTML=`<div>${goal.owned&&!developer?'':`<b class="car-rating" style="--band:${carTone(level)}">${scoreLabel(level)}</b>`}${badge}</div><h2>${esc(modelName(id))}</h2>
      <span class="bay-engine">${spec.engine} · ${spec.drive} · ${box}${kit.tires?' · '+tyreCompounds[kit.tires].name:''}</span>`;
    const decimal=value=>value.toFixed(1).replace('.',',');
    find('.bay-stats').innerHTML=[
      ['0–100',decimal(launch)+' s',100*Math.sqrt(2.1/launch)],
      ['km/h',Math.round(top),Math.min(100,100*top/162)],
      ['Control',decimal(control),Math.min(100,control*10)]
    ].map(([label,value,fill])=>
      `<div>${label}<b>${value}</b><i style="--fill:${fill}%"></i></div>`
    ).join('');
  }
  function overview(){
    discard();mode='';identify();
    if(cameraPart)frame('hero');
    host.toggleAttribute('data-locked',!goal.owned);
    tray.removeAttribute('data-catalog');
    showTools();washStatus();
    const cards=roster.map(v=>{
      const g=carGoal(league,v.id);
      const level=garageScore(league.state,v);
      return `<button type="button" style="--car-tone:${carTone(level)}" data-bay-car="${v.id}"${g.owned||dailyPick?'':' data-locked'} aria-pressed="${v.id===id}">
        <img src="${g.owned?workshopThumb(v.id,'meta'):workshopLiveryThumb(v.model,0,'meta')}" alt="" loading="lazy">
        <span>${g.owned||dailyPick?'':garageIcon('lock',12)+'<i class="sr-only">Bloqueado · </i>'}${esc(modelName(v.id))}</span>
        <small>${scoreLabel(level)+(dailyPick&&!g.owned?' · Prestado':developer?'':' · '+garageIcon('card',14)+g.cards+(g.need&&g.missing?' / '+g.need:'')+'<i class="sr-only"> cartas</i>')}</small>
      </button>`;
    });
    const unlock=goal.actionable?button('unlock','Adquirir '+partPrice(goal.need,goal.price,16),'bay-go')
      :button('earn','Probar en Libre');
    const gap=goal.price-league.state.credits;
    const progress=`<div class="bay-unlock"><span>${garageIcon('card',16)} ${goal.cards} / ${goal.need}<span class="sr-only"> cartas</span></span>
      ${carMeter('Desbloqueo',goal.cards,goal.need)}<span>${gap>0?'Faltan '+gap+' CR':amount('coin',goal.price,16)}</span></div>`;
    const actions=goal.owned?button('upgrade','Mejoras'):unlock;
    if(dailyPick){
      tray.innerHTML=strip(cards.join(''))+`<div class="bay-actions">
        <button type="button" class="bay-back" data-shop="exit" aria-label="Cancelar y volver al reto">×</button>
        ${goal.owned?actions:''}${button('daily',goal.owned?'Elegir coche':'Usar prestado','bay-go')}
      </div>`;
    }else tray.innerHTML=strip(cards.join(''))+(goal.owned?'':progress)+`<div class="bay-actions">
      ${actions}${button('done',developer?'Elegir coche':'Listo',!goal.owned&&goal.actionable?'':'bay-go')}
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
      enterBay();step=undefined;overview();
    }catch{busy=false;notify('No se pudo cargar el coche.');done();}
    finally{busy=false;}
  }
  let grade;
  const offer=g=>partOffer(league.state,id,step,g);
  let direct=false;
  function refreshWallet(){
    const wallet=find('.pilot-wallet')?.lastChild;
    if(wallet)wallet.textContent=league.state.testBalance!=null?'∞ CR':league.state.credits+' CR';
  }
  function nextUpgrade(){
    if(!owned()||goal.n>parts.length)return;
    direct=true;
    tray.dataset.catalog='parts';
    components(goal.n-1,1);
  }
  function upgrades(){
    openCategories(0);
  }
  function cardBalance(){
    return developer?'':'<span class="bay-count">'+amount('card',goal.cards,20)+'</span>';
  }
  function components(i,selection){
    if(!owned()||!parts[i])return;
    const entering=mode!=='component'||step!==i;
    if(mode==='categories')menuScroll=find('.bay-grid').scrollTop;
    step=i;mode='component';tray.dataset.catalog='parts';washStatus();
    const slot=loadout(league.state,id)[i];
    const part=parts[i];
    grade=selection??Math.min(3,slot.owned+1);
    inspect(entering||!garage.section);
    const q=offer(grade);
    const cards=part.names.map((name,g)=>{
      const item=offer(g);
      const tone=['#506077',part.tone,'#883be4','#d27815'][g];
      return `<button type="button" data-grade="${g}" aria-pressed="${g===grade}" style="--tone:${tone}">
        <span class="bay-art">${mechanicalArt(part.key,g)}</span><span>${name}</span>
        <small>${item.installed?partState('installed'):guided&&g===1?'Gratis':item.cost?credits(item.cost,item.cards):partState('owned')}</small></button>`;
    });
    const missing=!q.required&&!goal.blocked&&q.cards>goal.cards;
    const short=q.cost-league.state.credits;
    const hint=guided?'Regalo de PRL':q.installed?'':goal.blocked?'En competición':q.required?'Requiere '+q.required:'';
    const summary=hint?'<strong>'+esc(hint)+'</strong>':q.cards?cardChange(goal.cards,q.cards,short):'';
    const grades=loadout(league.state,id).map(slot=>slot.grade);
    grades[i]=grade;
    previewScore(carLevel(league.state,vehicle,resolveWorkshopKit(id),grades));
    const comparison=compareUpgrade(i,slot.grade,grade);
    if(guided){
      tray.innerHTML=header('Motor Sport','exit','Volver sin instalar')+grid(cards)+
        `<div class="bay-confirm"><div class="bay-note">${comparison} <strong>${esc(hint)}</strong></div>
        <div class="bay-actions">${button('install','Instalar gratis<i class="coach-tap" aria-hidden="true"></i>','bay-go')}</div></div>`;
      const installButton=find('[data-shop=install]');
      for(const b of tray.querySelectorAll('[data-grade]'))b.disabled=true;
      installButton.focus({preventScroll:true});
      return;
    }
    tray.innerHTML=header(part.name,direct?'exit':'families',direct?'Volver sin instalar':'Volver a Mecánica',cardBalance())+grid(cards)+
      `<div class="bay-confirm" aria-live="polite"><div class="bay-note">${comparison}${summary}</div>`+
      footer(q.installed?'Instalado':q.cost?'Instalar':'Equipar gratis',q.installed||!!q.required||missing||short>0||goal.blocked,q.cards,q.cost)+
      (missing&&!dailyPick?earnCards():'')+'</div>';
    if(direct)find('[data-shop=back]').setAttribute('aria-label','Volver sin instalar');
    focusCurrent();
  }
  function equippedLabel(key,model,kit){
    switch(key){
      case 'uniform':return uniformOptions.find(([value])=>value===uniformMode())[1];
      case 'skin':return findSkin(model,kit)?.name;
      case 'bodykit':return kit.art?'PRL-ART':kit.bodykit===3&&specials[vehicle.model]?specials[vehicle.model].title:options.bodykit[kit.bodykit];
      case 'visor':return visorModes[kit.visorMode];
      case 'color':return options.lacquer[kit.lacquer];
      case 'glass':{
        const opacity=garage.modelData.get(id)?.customization?.glassOpacity;
        return opacity==null||opacity===.85?'Serie':Math.round(opacity*100)+' %';
      }
      case 'cage':return [kit.cage&&'Antivuelco',kit.lightening&&'Aligerado'].filter(Boolean).join(' + ');
      default:return options[key]?.[kit[key]];
    }
  }
  function openCategories(index=area,restore=false){
    if(!owned()||!workshopAreas[index])return;
    direct=false;discard();frame('hero');identify();mode='categories';washStatus();
    tray.dataset.catalog='categories';
    area=index;
    if(!restore){menuScroll=0;returnCard=null;}
    const {model}=catalogSlot(id),kit=resolveWorkshopKit(id);
    const build=loadout(league.state,id);
    const cards=area===0&&!developer?parts.map(({key,name,tone,names},i)=>
      `<button type="button" data-component="${key}" style="--tone:${tone}">
        <span class="bay-art">${mechanicalArt(key,3)}</span><span>${name}</span>
        <small>${build[i].grade?names[build[i].grade]:i===goal.n-1&&goal.actionable?partState('upgrade')+names[1]:'Serie'}</small>
      </button>`):[];
    for(const [key,name,sample,tone,settings] of workshopAreas[area].families){
      if(!allowsPart(model,key,id))continue;
      const visual=key==='uniform'?suitArt(driverUniform(uniformCar())):
        key==='visor'?'<svg viewBox="0 0 64 42" width="56" aria-hidden="true"><path d="M4 35 12 7Q32 3 52 7L60 35Q32 30 4 35Z" fill="#91dfff" stroke="white" stroke-width="2"/><path d="M13 8Q32 4 51 8L53 17Q32 14 11 17Z" fill="#111526"/><text x="32" y="14" text-anchor="middle" fill="white" font-size="9" font-weight="900">PRL</text></svg>':customArt(key,sample,true);
      const included=Object.keys(settings??{[key]:name}).some(k=>league.state.packItems?.[k]===true);
      const detail=equippedLabel(key,model,kit);
      cards.push(`<button type="button" data-bay-key="${key}" style="--tone:${tone}">
        <span class="bay-art">${visual}</span><span>${name}</span>
        <small>${included?'En tu pack':esc(detail||'Serie')}</small></button>`);
    }
    const tabs=workshopAreas.map(({name},i)=>
      `<button type="button" data-area="${i}" aria-pressed="${area===i}">${name}</button>`).join('');
    tray.innerHTML=header('Mejoras','back','Volver al taller',cardBalance())+
      '<div class="bay-areas" role="group" aria-label="Áreas del taller">'+tabs+'</div>'+
      `<div class="bay-grid" role="group" aria-label="${workshopAreas[area].name}">${cards.join('')}</div>`;
    find('.bay-grid').scrollTop=menuScroll;
    (returnCard&&find(returnCard)||find('[data-area][aria-pressed=true]')).focus({preventScroll:true});
  }

  function editVisor(){
    const defaults=visorText({visorMode:3});
    choices=[{}];
    tray.innerHTML=header('Parabrisas','families','Volver a categorías')+
      '<div class="bay-grid bay-visor"><canvas width="960" height="96" aria-label="Vista de la banda"></canvas>'+
      '<label>Mostrar<select data-visor="visorMode">'+visorModes.map((name,i)=>
        '<option value="'+i+'"'+(base.visorMode===i?' selected':'')+'>'+name+'</option>').join('')+'</select></label>'+
      [['visorPilot','Piloto'],['visorTeam','Escudería']].map(([key,title],i)=>
        '<label>'+title+'<input data-visor="'+key+'" maxlength="20" placeholder="'+esc(defaults[i])+'" value="'+esc(base[key])+'"></label>').join('')+
      visorExtras(base,'data-visor')+'</div><div class="bay-confirm" aria-live="polite"></div>';
    const panel=find('.bay-visor'),canvas=panel.querySelector('canvas');
    const render=kit=>paintVisor(canvas.getContext('2d'),10,visorText(kit),kit);
    render(base);confirm();
    panel.oninput=e=>{
      if(busy||!owned())return;
      const field=e.target.dataset.visor;
      if(field==='visorPilot'||field==='visorTeam'){
        const mode=panel.querySelector('select');
        if(e.target.value.trim())mode.value=Number(mode.value)|(field==='visorPilot'?1:2);
      }
      const values={};
      for(const input of panel.querySelectorAll('[data-visor]'))values[input.dataset.visor]=input.value;
      values.visorMode=Number(values.visorMode);
      const q=quote(visorSettings(values));
      render(q.kit);
      const trial=garage.trial&&garage.modelData.get(id)?.serviceCar;
      if(!q.applied&&trial?.printVisor&&visorEnabled(q.kit)){
        Object.assign(trial.kit,visorSettings(q.kit));
        trial.printVisor();order=q;confirm();
      }else preview(q.value);
    };
  }
  function uniformCar(){
    const car=garage.modelData.get(id)?.serviceCar;
    if(car)return car;
    // The canvas garage has no 3D service model.
    const {model}=catalogSlot(id),kit=resolveWorkshopKit(id);
    return {opt:palette(model,kit),skin:findSkin(model,kit)};
  }

  function editUniform(){
    frame('hero');
    const car=uniformCar(),selected=uniformMode();
    const cards=uniformOptions.map(([value,name,hint])=>
      `<button type="button" data-uniform="${value}" aria-pressed="${selected===value}" style="--tone:#5045ba">
        <span class="bay-art">${suitArt(driverUniform(car,value))}</span><span>${name}</span><small>${hint}</small></button>`);
    tray.innerHTML=header('Equipación del piloto','families','Volver a categorías')+
      '<div class="bay-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">'+cards.join('')+'</div>'+
      '<div class="bay-note" role="status">Se aplica a todos tus coches.</div>';
    find('[data-uniform][aria-pressed=true]').focus({preventScroll:true});
  }

  function customize(key,message=''){
    if(!owned())return;
    const family=workshopAreas[area].families.find(([primary,,,,settings])=>key===primary||settings&&Object.hasOwn(settings,key));
    if(!family)return;
    const [primary,title,,tone,settings]=family;
    if(mode==='categories')menuScroll=find('.bay-grid').scrollTop;
    returnCard='[data-bay-key="'+primary+'"]';
    discard();mode='custom';category=key;tray.dataset.catalog='parts';
    if(key==='uniform')return editUniform();
    frame(key);
    const {model}=catalogSlot(id);
    base=resolveWorkshopKit(id);
    tint={...garage.modelData.get(id).customization};
    if(key==='visor')return editVisor();
    const current=paintKeys.includes(key)?tint[key]:base[key];
    if(key==='skin'){
      choices=skins[model].map((skin,i)=>({value:skin.id,name:skin.name,skin,src:workshopLiveryThumb(model,i+1,'meta')}));
      if(id===foundersSkin.car&&league.state.claims?.founders)
        choices.unshift({value:foundersSkin.id,name:foundersSkin.name,skin:foundersSkin});
      choices.sort((a,b)=>Number(b.skin?.collection==='racing')-Number(a.skin?.collection==='racing'));
      choices.unshift({value:'',name:'De serie',src:workshopLiveryThumb(model,0,'meta')});
    }else if(key==='caliperColor'){
      choices=[{name:'Original',value:'auto'},...finishes.map((value,i)=>({name:finishNames[i],value}))];
    }else if(paintKeys.includes(key)){
      const values=key==='glassOpacity'?[.2,.4,.6,.8,1]:finishes;
      choices=[...new Set([current,...values].filter(v=>v!=null))].map(value=>({
        value,name:key==='glassOpacity'?Math.round(value*100)+' %':finishNames[finishes.indexOf(value)]||'Original'
      }));
    }else if(key==='art')choices=['Mi Silver','SUPABULLISH','Killa33'].map((name,value)=>({name,value}));
    else choices=(options[key]||[]).map((name,value)=>({name:key==='bodykit'&&value===3&&specials[model]?specials[model].title:name,value}));
    const cards=choices.map(({value,name,src,skin},i)=>{
      const q=quote(value);
      const factory=!value&&['turbo','wing','bodykit','engine'].includes(key);
      const visual=key==='caliperColor'?(value==='auto'?customArt('brakes',base.brakes):cardArt('color',value)):
        key==='art'&&value?'<strong style="font:italic 900 1.15rem sans-serif;color:'+(value===1?'#ff5252':'#00e7fa')+'">PRL-ART 00'+(value+1)+'</strong>':factory||key==='art'?'<img alt="" src="'+workshopLiveryThumb(model,0,'meta')+'">':src&&!skin?`<img src="${src}" alt="">`:cardArt(key,value,skin);
      return `<button type="button" data-option="${i}" aria-pressed="${q.applied}" style="--tone:${tone}">
        <span class="bay-art">${visual}</span><span>${esc(name)}</span>
        <small>${q.applied?partState('installed'):q.included?'Incluido':!q.price?partState('owned'):q.currency==='gems'?' <i class="lilac-gem"></i>'+q.price+'<span class="sr-only"> gemas</span>':credits(q.price,q.cards)}</small></button>`;
    });
    const tabs=Object.entries(settings??{}).filter(([k])=>
      allowsPart(model,k,id)&&(k!=='nitroFx'||base.nitro)&&(k!=='art'||model==='s15'&&!flat)&&(k!=='caliperColor'||base.brakes&&!flat));
    const toggle=tabs.length>1?`<div class="bay-toggle" role="group" aria-label="${title}">${tabs.map(([k,label])=>
      `<button type="button" data-bay-key="${k}" aria-pressed="${k===key}">${label}</button>`).join('')}</div>`:'';
    tray.innerHTML=header(title,'families','Volver a '+workshopAreas[area].name,toggle||(performanceParts[key]?cardBalance():''))+
      (cards.length?grid(cards):`<label class="bay-text">${title} · ${developer?'Gratis':costText(prices[key],partCurrency(key))}<input data-bay-input type="text" maxlength="${key==='plate'?6:12}" value="${esc(current)}"></label>`)+
      '<div class="bay-confirm" aria-live="polite"></div>';
    if(key==='skin')paintBadges(tray,choices);
    inspect();
    confirm(message);
    const selected=find('[data-option][aria-pressed=true]');
    if(selected){
      selected.focus({preventScroll:true});
      selected.scrollIntoView({block:'nearest'});
    }
  }
  function confirm(message=''){
    const price=order?.price||0,selected=order&&!order.applied;
    const currency=partCurrency(category),balance=league.state[currency];
    const cards=order?.cards||0,missing=cards>goal.cards;
    const status=message||(price>balance&&!cards?'Faltan '+costText(price-balance,currency):'');
    const projected=selected?{carStyle:{[id]:previewStyle(league.state,order).active}}:league.state;
    previewScore(selected?carLevel(league.state,vehicle,order.kit):null);
    const value=(order?.kit||base)[category];
    const currentKit=order?.kit||base;
    const prints=category==='bodykit'&&specials[vehicle.model]&&value===3&&!flat?
      '<div class="bay-toggle silver-prints" role="group" aria-label="Skins incluidas">'+specials[vehicle.model].prints.map((title,i)=>
        '<button type="button" data-print="'+i+'" aria-pressed="'+(currentKit.aeroPrint===i)+'">'+title+'</button>').join('')+'</div>':'';
    const effects=category==='visor'?'':category==='art'||currentKit.art&&!['nitro','cage','lightening'].includes(category)?
      '<div class="bay-note">PRL-ART · Tus mejoras siguen activas. Elige Mi Silver para ver tus piezas.</div>':prints+performanceNote(category,value);
    const info=developer?'Solo en Developer':cosmetics.includes(auraFamily(category))?'Aura +'+aura(projected,id)+' % CR':'';
    const blocked=goal.blocked&&!!performanceParts[category];
    const label=category==='visor'?(selected?'Guardar gratis':'Guardado'):developer?(selected||!choices.length?'Equipar gratis':'Instalado'):
      !selected?(!choices.length?'Instalar · '+costText(prices[category],currency):'Instalado'):order.included?'Usar pack · Instalar':price?(currency==='gems'?'Instalar · '+costText(price,currency):'Instalar'):'Equipar gratis';
    const note=blocked?'En competición':status;
    const detail=note?esc(note):cards?cardChange(goal.cards,cards,price-balance):'';
    const summary=detail||info?`<div class="bay-note">${detail}${info?'<strong>'+info+'</strong>':''}</div>`:'';
    find('.bay-confirm').innerHTML=effects+summary+footer(label,!selected||!goal.owned||price>balance||blocked||missing,cards,price,currency)+
      (missing&&!blocked&&!dailyPick?earnCards():'');
  }
  function preview(value,print){
    if(!owned()||mode!=='custom')return;
    discard(sectionKey===category);
    const q=quote(value,print);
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
    inspect();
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
    if(mode==='component'){
      const q=offer(grade);
      if(q.installed||q.required||q.cards>goal.cards||q.cost>league.state.credits||(q.milestone&&!guided&&!goal.actionable))return;
      if(guided&&(step!==0||grade!==1||q.cost!==0||!q.milestone))return;
      const from=loadout(league.state,id)[step].grade;
      const before=garageScore(league.state,vehicle);
      resetSection();
      busy=true;
      find('[data-shop=install]').disabled=true;
      let installed=false;
      try{
        await league.execute(()=>league.fitComponent(id,step,grade));
        installed=true;
        saved(id);
        refreshWallet();
        if(grade>from){
          await showUpgrade({host,garage,audio,guided,step,from,grade,before,after:garageScore(league.state,vehicle),
            reduced:flat||garage.reducedMotion||!league.state.animations||matchMedia('(prefers-reduced-motion: reduce)').matches});
        }
      }catch(error){
        notify(installed?'Pieza instalada':error.message);
      }finally{busy=false;}
      if(direct&&installed){done();return;}
      identify();components(step,grade);
      return;
    }
    if(!order||!goal.owned||mode!=='custom')return;
    busy=true;
    const q=order;
    resetSection();
    find('[data-shop=install]').disabled=true;
    try{
      const piece=await installPart(league,q);
      order=null;
      saved(id);
      if(!developer){
        refreshWallet();
        find('[data-gem-balance]').textContent=league.state.gems;
      }
      if(flat){await garage.select(id);garage.setView('customize');}
      else{
        // The receipt only identifies newly acquired hardware. Re-equipping
        // an owned part and buying paint also send the crew to the car.
        const job=q.key==='art'||q.key==='visor'||q.key==='caliperColor'?null:piece??(q.key==='glass'||q.key==='glassOpacity'?null:q.key);
        garage.installPreview(q.base,q.kit,job,()=>{
          if(!abort.signal.aborted&&cameraPart){
            if(sectionKey)inspect();
            else frame(cameraPart);
          }
        });
      }
      identify();customize(category);
    }catch(error){
      if(order){inspect();confirm(error.message);}
      else{busy=false;done();notify('Guardado. Vuelve a abrir el taller para ver el cambio.');}
    }
    finally{busy=false;}
  }
  function backToCars(){
    if(busy)return;
    if(guided)return done();
    if(mode==='washing'||mode==='repairing')return garage.finishService();
    if(!mode)return done();
    if(mode==='component'&&direct)return done();
    if(mode==='component'||mode==='custom')return openCategories(area,true);
    const previous=mode==='categories'?'upgrade':mode;
    overview();
    find('[data-shop='+previous+']')?.focus({preventScroll:true});
  }
  tray.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||busy||b.disabled)return;
    const d=b.dataset;
    if(d.bayCar)return select(d.bayCar);
    if(d.area!=null&&mode==='categories')return openCategories(Number(d.area));
    if(d.bayKey)return customize(d.bayKey);
    if(d.uniform&&mode==='custom'&&category==='uniform'){
      const saved=setUniformMode(d.uniform);
      for(const option of tray.querySelectorAll('[data-uniform]'))option.setAttribute('aria-pressed',String(option===b));
      find('.bay-note').textContent=saved?'Guardada para todos tus coches.':'Aplicada solo durante esta sesión.';
      return;
    }
    if(d.print!=null&&mode==='custom'&&category==='bodykit')return preview(3,Number(d.print));
    if(d.option!=null&&mode==='custom')return preview(choices[d.option].value);
    if(d.component&&mode==='categories'){
      returnCard='[data-component="'+d.component+'"]';
      return components(parts.findIndex(p=>p.key===d.component));
    }
    if(d.grade!=null&&mode==='component')return components(step,Number(d.grade));
    switch(d.shop){
      case 'daily':if(!mode)dailyPick?.(id);return;
      case 'exit':return done();
      case 'back':case 'done':return backToCars();
      case 'families':return openCategories(area,true);
      case 'unlock':if(!goal.owned&&goal.actionable)progress(id);return;
      case 'upgrade':return upgrades();
      case 'earn':return earn(id,goal.owned);
      case 'skip-wash':if(mode==='washing'||mode==='repairing')garage.finishService();return;
      case 'install':return install();
    }
  },{signal:abort.signal});
  tray.addEventListener('input',e=>{
    if(!e.target.matches('[data-bay-input]')||busy)return;
    const value=category==='plate'?plateInput(e.target.value):inscription(e.target.value);
    if(category==='plate'&&value.length!==6){discard();confirm('Escribe 6 letras o números');return;}
    preview(value);
  },{signal:abort.signal});
  function enterBay(){
    const vehicle=garage.pageVehicles.find(v=>v.id===garage.selectedId);
    const showroom=!developer&&!league.owns(vehicle.id);
    const make=showroom&&showroomMake(vehicle.model);
    const campaign=find('.showroom-campaign');
    campaign.replaceChildren();
    if(make){
      campaign.dataset.style=make.style;
      campaign.style.setProperty('--grade',make.grade);
      if(make.style!=='phantom')campaign.innerHTML=`<div><svg viewBox="0 0 88 42"><path fill="currentColor" fill-rule="evenodd" d="${make.path}"/></svg>
        <span>${make.name}</span> <strong>${make.claim}</strong></div>`;
      host.dataset.showroom=make.finish;
      host.style.setProperty('--marque-tone',make.tone);
    }else host.removeAttribute('data-showroom');
    find('.showroom-signature').textContent=make?make.name:'';
    find('.showroom-marque').innerHTML=showroom?showroomBadge(vehicle.model):'';
    garage.setView('customize',showroom?carTone(garageScore(league.state,vehicle)):null,make);
    fitStage();
  }
  enterBay();
  overview();
  if(guided){
    host.classList.add('guided-motor');
    for(const child of host.children)if(child!==tray)child.inert=true;
  }
  return {guided,select,neighbor,back:backToCars,upgrades,nextUpgrade,skins(){openCategories(3);customize('skin');},get busy(){return busy;},get editing(){return !!mode;},
    dispose(){
      host.classList.remove('guided-motor');
      abort.abort();if(mode==='washing'||mode==='repairing')garage.finishService();
      observer.disconnect();discard();clearTools();host.removeAttribute('data-locked');host.removeAttribute('data-showroom');
      if(!flat){garage.pieceView=null;garage.camera.zoom=initialZoom;garage.camera.updateProjectionMatrix();}
    }};
}
