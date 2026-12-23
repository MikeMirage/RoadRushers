import {missions} from './club-calendar.js';
import {playerCourses} from './course-roster.js';
import {courseScene} from './circuit-preview.js';
import {emblem} from './club-motion.js';
import {clubIcon} from './club-ui.js';
import {driverHeader,leagueSeason,passDestination} from './driver-home.js';
import {rewards as legacyRewards,marketOffers,cardPacks,packQuote} from './season.js';
import {mechanicalArt} from './garage-card-art.js';
import {modelName} from './driver-journey.js';
import {workshopThumb} from './workshop-thumbs.js';

const base=import.meta.env?.BASE_URL??'/';
function dailyMissions(league,vehicleId){
  const set=missions(league.state,league.today()),courses=playerCourses();
  const next=set.rows.find(r=>!r.done);
  const scene=courses.find(t=>t.id===(next||set.rows[4]).trackId);
  const title=set.finished?'Día completado':set.ready?'Sobre ganado':'Tanda '+(set.batch+1)+' de 3';
  return `<div class="daily-board">
    <div class="pad-title"><button data-journey-nav="career" aria-label="Volver a Carrera">${clubIcon('caret-right','icon-back')}</button><h1>Diarias</h1><button data-pilot-today>Bono diario ${clubIcon('caret-right')}</button></div>
    <div class="daily-cover">${courseScene(scene)}
      <div><small>MISIONES DIARIAS</small><strong>${title}</strong>
      <div class="daily-meter" aria-label="${set.count} de 5 pruebas">${set.rows.map(r=>`<i class="${r.done?'earned':''}"></i>`).join('')}<b>${set.count}/5</b></div>
      ${set.ready?`<button data-mission-pack="${set.day}" data-batch="${set.batch}">Abrir sobre ${clubIcon('arrow-right')}</button>`:
        `<span>${set.finished?'3 sobres recogidos':'5 metas · 1 sobre estándar'}</span>`}</div>
      ${packArt(cardPacks[0])}
    </div>
    <div class="daily-car"><span>${modelName(vehicleId)}</span><small>Reinicio a medianoche</small></div>
    ${set.rows.map((r,i)=>{
      const t=courses.find(t=>t.id===r.trackId);
      const detail=r.label==='Crono'?'En solitario':r.count===2?'1 contra 1':'3 rivales';
      return `<button class="daily-row" data-daily-race="${r.key}" ${r.done?'disabled':''}>
        ${courseScene(t)}<span><small>0${i+1} / ${r.label} · ${detail}</small>
        <strong>${t.name.split(' · ').at(-1)}</strong></span>
        <b class="daily-wing" role="img" aria-label="${r.done?'Completada':'Jugar'}">
          ${r.done?'<svg viewBox="0 0 42 36" aria-hidden="true"><path pathLength="1" d="M5 18l10 11L37 6" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round"/></svg>':''}
        </b></button>`;
    }).join('')}
    <p>Termina las cinco pruebas en cualquier orden. Entrada gratuita.</p>
  </div>`;
}
const passArt=key=>`<img src="${base}assets/prl/pass/${key}.webp" alt="">`;
const total=(rows,key)=>rows.reduce((sum,r)=>sum+(r[key]||0),0);
const format=n=>n.toLocaleString('es');
const lock='<svg aria-hidden="true" width="12" height="14" viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="8" width="14" height="10" rx="2"/><path d="M5 8V6a4 4 0 018 0v2M9 11v4"/></svg>';
const packAt=tier=>cardPacks.find(p=>p.tier===tier);
const prizeCar=id=>`<img class="pass-car" src="${workshopThumb(id,'meta')}" alt="">`;
function prizeArt(r,i){
  if(r.gift)return prizeCar(r.gift);
  if(r.pack!=null)return packArt(packAt(r.pack));
  return passArt((r.cards?'cartas':r.gems?'combo':'cr')+(i%3+1));
}
export function renderSeasonPass(current){
  if(current.closed||current.status==='ended')return `<div class="pass-preview">
    <h1>Temporada finalizada</h1>
    <button type="button" data-journey-nav="career">Volver a Carrera</button></div>`;
  const rewards=current.rewards??legacyRewards;
  const destination=passDestination[current.theme];
  const final=rewards.at(-1),totals=key=>total(rewards,key);
  const {progress,max,due}=current,next=rewards.find(r=>r.races>progress);
  const remaining=next?next.races-progress:0;
  const marker=`<li class="pass-here" aria-current="step" aria-label="Estás aquí · ${progress} de ${max} carreras">
    ${passArt('s15-10')}<b>${progress}</b></li>`;
  const rows=rewards.map((r,i)=>{
    const {races,cr,cards,turbo,gems,pack,gift}=r;
    const done=current.claimed.includes(i),ready=progress>=races;
    const status=done?'Recogido':ready?'Recoger':'Bloqueado';
    const extras=[pack!=null&&cr&&format(cr)+' CR',gems&&(cr||cards||gift||pack!=null)&&gems+' G'].filter(Boolean);
    const title=gift?modelName(gift):pack!=null?'Sobre '+packAt(pack).name:cr?format(cr)+' CR':cards?cards+' cartas':gems+' gemas';
    return `<li class="pass-level${ready?' reached':''}${next?.races===races?' next':''}">
      <button type="button" class="pass-gift${done?' collected':''}" data-pass-claim="${i}" data-season="${current.id}" ${!ready||done?'disabled':''}>
        ${prizeArt(r,i)}<strong>${title}</strong>
        ${cards?'<small>Selección aleatoria</small>':''}
        ${extras.length?`<small class="pass-extra">+${extras.join(' · ')}</small>`:''}<b>${status}</b>
      </button>
      <span aria-label="${races} carreras">${races}</span>
      <div class="pass-gift premium">${passArt('cr'+(3-i%3))}<strong>${format(turbo)} CR</strong><small>${lock} Turbo</small></div>
    </li>${next?.races===races?marker:''}`;
  }).reverse().join('');
  return `<div class="pass-heading" data-theme="${current.theme||'legacy'}"><button data-journey-nav="career" aria-label="Volver a Carrera">${clubIcon('caret-right','icon-back')}</button>
    <h1>${destination?`<small>Pase · T${current.number} / 3</small>${current.title}`:'Pase de temporada'}<small>Quedan ${current.days} ${current.days===1?'día':'días'}</small></h1>
    <button class="pass-top" data-pass-center aria-label="Volver a mi progreso · ${progress} de ${max} carreras">
      <strong>${progress} / ${max}</strong>
      <small>${next?remaining===1?'Falta 1 carrera':'Faltan '+remaining+' carreras':'Completado'}</small>
    </button></div>
    <div class="pass-label"><div><strong>Gratis</strong>${destination?prizeArt(final,rewards.length-1):passArt('neun')}<small>${destination?(final.gift?modelName(final.gift):final.pack!=null?'Sobre '+packAt(final.pack).name:format(final.cr)+' CR')+' · '+current.max+' carreras':totals('gems')+' gemas · '+totals('cards')+' cartas'}</small></div>
    <div><strong>Turbo Pass</strong>${passArt('gold992')}<small>+${format(total(rewards,'turbo'))} CR · Próximamente</small></div></div>
    <ol class="pass-road" aria-label="Ruta ascendente por carreras completadas">${next?'':marker}${rows}</ol>
    <div class="pass-actions">
      <button data-pass-all data-season="${current.id}" ${due.length?'':'disabled'}>Recoger todo${due.length?' <b>'+due.length+'</b>':''}</button>
      <button data-pass-preview aria-haspopup="dialog">Ver Turbo ${clubIcon('caret-right')}</button>
    </div>`;
}
export function turboPreview(league){
  const rewards=(league&&leagueSeason(league).rewards)||legacyRewards;
  return `<div class="pass-preview"><small>Próximamente</small>
    <h2 id="pilot-title">Turbo Pass</h2>${passArt('gold992')}
    <strong>+${format(total(rewards,'turbo'))} CR</strong>
    <p>La ruta Turbo sumará créditos en los ${rewards.length} hitos del pase. La ruta gratuita sigue activa.</p>
    <button type="button" data-turbo-back>Volver al pase</button></div>`;
}
export function seasonReceipt(r){
  const packs=r.packs||[];
  const cards=(r.cards||[]).reduce((sum,c)=>sum+c.count,0);
  const details=new Map(),newCars=new Set();
  for(const c of r.cards||[]){
    const target=c.id?modelName(c.id):'Reserva';
    details.set(target,(details.get(target)||0)+c.count);
    if(c.discovered)newCars.add(target);
  }
  return `<div class="pass-receipt" role="status"><small>Pase de temporada</small>
    <h2 id="pilot-title">Premios recogidos</h2>
    <div>${r.gift?prizeCar(r.gift):''}${packs.length?packArt(cardPacks.find(p=>p.name===packs.at(-1))):''}${!r.gift&&(r.credits||r.gems)?passArt(r.gems?'combo1':'cr1'):''}${cards&&!packs.length?passArt('cartas2'):''}</div>
    <strong>${[r.gift&&modelName(r.gift),...packs.map(name=>'Sobre '+name),r.credits&&'+'+format(r.credits)+' CR',r.gems&&'+'+r.gems+' gemas',cards&&'+'+cards+' cartas'].filter(Boolean).join(' · ')}</strong>
    ${cards?`<p>${[...details].map(([label,n])=>(newCars.has(label)?'¡Descubierto! · ':'')+label+' ×'+n).join(' · ')}</p>`:''}</div>`;
}
export function positionPass(road,offset){
  if(!road?.isConnected)return;
  const marker=road.querySelector('[aria-current=step]');
  road.scrollTop=offset??(marker.offsetTop+marker.offsetHeight/2-road.clientHeight*.55);
}

export function packArt(p){
  // The original sprite has ten slots, including the retired themed packs.
  const i=({small:0,medium:1,big:2,super:3,cosmetics:8,tuning:9})[p?.id]??0;
  return `<prl-foil class="foil" aria-hidden="true" data-tile="${i}" style="background-position:${i%5*25}% ${i<5?0:100}%"></prl-foil>`;
}
export function packSelection(league){
  const group=offers=>`<div class="pack-list">${offers.map(p=>{
    const {reason,price,currency}=packQuote(league,p);
    const count=p.tier!=null?`Hasta ${p.models} lotes · ${[10,20,35,50][p.tier]} % de 1 extra`:p.theme||'2 piezas';
    return `<button class="${p.id}" type="button" data-buy-pack="${p.id}" data-revision="${league.state.revision}" aria-label="${p.name} · ${count} · ${price}. ${reason||'Comprar y abrir'}">
      ${packArt(p)}<b>${p.name}</b><small>${count}</small>
      <span class="pack-price ${reason?'limited':''}">${currency==='credits'?emblem('coin',22):'<i class="lilac-gem"></i>'} ${price}</span>
    </button>`;
  }).join('')}</div>`;
  const mystery=cardPacks.filter(p=>p.tier!=null),extras=cardPacks.filter(p=>p.tier==null);
  return '<h2>Sobres sorpresa</h2><p class="gem-hint">Cartas aleatorias con posibilidad de CR y gemas extra.</p>'+group(mystery)+
    (extras.length?'<h2>Personalización</h2>'+group(extras):'');
}
function market(league){
  const {credits,revision}=league.state;
  const offers=marketOffers(league);
  if(!offers.length)return '';
  return `<h2>Mercado diario</h2><div class="daily-market">${offers.map(({id,count,cost,bought})=>{
    const missing=cost-credits;
    return `<button type="button" data-market-id="${id}" data-day="${league.today()}" data-revision="${revision}" ${bought||missing>0?'disabled':''}>
      <img src="${workshopThumb(id,'meta')}" alt="">
      <span><strong>${modelName(id)}</strong><small>+${count} ${count===1?'carta':'cartas'}</small></span>
      <span>${bought?'Agotado':cost+' CR'}${!bought&&missing>0?`<small>Faltan ${missing}</small>`:''}</span>
    </button>`;
  }).join('')}</div>`;
}
function store(league,vehicleId){
  return `<div class="pad-title"><h1>Tienda</h1></div>
    ${market(league)}
    <div data-pack-panel>${packSelection(league)}</div>
    <h2>${modelName(vehicleId)}</h2><p class="gem-hint"><i class="lilac-gem"></i> Gana gemas en el pase gratuito para neones y llamaradas.</p>
    <div class="store-grid">
      <button data-shop-link="parts"><span class="parts-preview">${['engine','gears','differential','suspension'].map((key,i)=>mechanicalArt(key,i)).join('')}</span><strong>Mejoras</strong><small>Abrir taller</small></button>
      <button data-shop-link="skin"><img src="${workshopThumb(vehicleId,'meta')}" alt=""><strong>Skins</strong><small>Probar vinilos</small></button>
    </div>
    <h2>Próximamente</h2>
    <div class="store-grid paid"><div>${emblem('coin',48)}<strong>Créditos</strong><small>Pack de CR</small></div>
    <div>${emblem('bolt',48)}<strong>Turbo Pass</strong><small>Premios extra</small></div></div>`;
}
export function paddock(league,view,vehicleId=league.state.owned[0]){
  const body=view==='pass'?renderSeasonPass(leagueSeason(league)):view==='store'?store(league,vehicleId):dailyMissions(league,vehicleId);
  return `<section id="playground-form" class="journey-home" data-journey-content data-journey-view="${view}">
    ${driverHeader(league)}<div class="paddock">${body}</div></section>`;
}
