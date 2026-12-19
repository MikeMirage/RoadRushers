import { trophyDue,awardName,nextDrive } from './driver-journey.js';
import { trophyPrize } from './club-calendar.js';
import { VEHICLES } from './config.js';
import { EVENTS, eventById, LICENSES, licenseTier, LEAGUES, acquisition } from './league.js';
import { UPGRADE_CARDS, UPGRADE_COSTS, freeRacePrizes } from './economy-config.js';
import { vehiclePowerClass } from './vehicle-regulations.js';
import { clubIcon, clubWordmark } from './club-ui.js';
import { renderJourneyNavigation } from './time-attack-journey-ui.js';

const base = import.meta.env?.BASE_URL ?? '/';
export const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const cr = x => Number(x || 0).toLocaleString('es');
const signed = x => `${x>0?'+':''}${cr(x)}`;
const byId = id => VEHICLES.find(v => v.id === id);
const carName = id => byId(id)?.name || id;
const art = path => `${base}assets/prl/${path}`;
const image = (id, label='') => `<img data-league-thumbnail="${id}" alt="${esc(label)}" hidden><span class="pit-shadow" aria-hidden="true">${clubIcon('car-profile')}</span>`;
const tag = text => `<span class="pit-tag">${text}</span>`;
const btn = (text, attr, primary=false, icon='') => `<button type="button" class="pit-btn${primary?' pit-go':''}" ${attr}>${icon?clubIcon(icon):''}<span>${text}</span>${clubIcon(primary?'arrow-right':'caret-right')}</button>`;
const pair = (key,value) => `<div><small>${key}</small><b>${value}</b></div>`;
const bar = (label,current,total) => `<progress aria-label="${esc(label)}" max="${total}" value="${Math.min(current,total)}"></progress>`;
const heading = (name,aside='') => `<div class="pit-heading"><h2>${name}</h2>${aside}</div>`;
const cost = n => n ? `${cr(n)} CR` : 'Gratis';
const labelClass = n => ({any:'Libre','same-model':'Monomarca'}[n]||n.toUpperCase());
const stageName = (event,run) => {
  if(event.kind==='duel')return 'Duelo · 1 contra 1';
  const heats = run.qualifying ? event.qualifiers : event.tracks;
  return `${run.qualifying?'Clasificación':'Manga'} ${run.stage+1} de ${heats.length}`;
};

// Draw the same league crest at each scale. A distinct number remains legible without colour.
function crest(l, locked=false) {
  const tones = ['#7be5ff','#72f594','#ffbb54','#ff9463','#8ec4ff','#bcadff','#ffe78b','#ff80af','#f7d460'];
  return `<span class="pit-crest" aria-hidden="true" style="--metal:${locked?'#8698b2':tones[l.index]}"><svg viewBox="0 0 72 80" fill="none">
    <path fill="var(--metal)" d="M2 10L36 1l34 9v31Q68 63 36 79 4 63 2 41Z"/>
    <path fill="#0a1c32" d="M6 13l30-8 30 8v27Q64 60 36 74 8 60 6 40Z"/>
    <path fill="var(--metal)" opacity=".3" d="M10 16l26-7 26 7v22Q61 55 36 69 11 55 10 38Z"/>
    <path fill="#07172d" opacity=".45" d="M36 9l26 7v22Q61 55 36 69Z"/>
    <path fill="var(--metal)" d="m14 20 22-6 22 6v4l-22-5-22 5ZM22 52l14 6 14-6-14 12Z"/>
    <text x="36" y="49" fill="white" text-anchor="middle" font-size="31" font-family="Barlow Condensed,sans-serif" font-weight="800" font-style="italic">${String(l.index+1).padStart(2,'0')}</text></svg></span>`;
}

export function carGoal(league,id) {
  const s=league.state, owned=league.owns(id), n=league.level(id), a=acquisition(id);
  const need=owned ? UPGRADE_CARDS[n-1] || 0 : a.cards;
  const price=owned ? UPGRADE_COSTS[vehiclePowerClass(byId(id))][n-1] || 0 : 0;
  const cards=s.cards[id]||0, missing=Math.max(0,need-cards);
  const blocked=owned && s.run?.vehicleId===id;
  const actionable=need>0 && !missing && s.credits>=price && !blocked;
  return {owned,n,need,price,cards,missing,blocked,actionable,source:LEAGUES.find(l=>l.id===a.league)};
}

// The garage meter is per model. The grid preview is the total across all models.
export function freeRaceCards(s) {
  return 2+(s.claims.firstContract?0:4)+((s.validFinishes+1)%5===0?4:0);
}

export function clubOverview(league) {
  const s=league.state, level=LEAGUES.filter(l=>s.opened.includes(l.id)).at(-1) || LEAGUES[0];
  const event=league.event(s.run?.eventId || 'duel-'+level.id);
  const available=VEHICLES.filter(v=>carGoal(league,v.id).actionable);
  return {level, available, run:s.run, event, fee:league.quote(event.id).fee, prizes:freeRacePrizes(s), cards:freeRaceCards(s), focus:carName(s.focus)};
}

function focusCard(league) {
  const s=league.state, id=s.focus, g=carGoal(league,id);
  const hint = !g.need ? 'Nivel máximo · Cambia tu objetivo'
    : g.actionable ? (g.owned ? 'Mejora disponible' : 'Desbloquear gratis')
    : g.blocked && !g.missing ? 'Termina la competición'
    : !g.missing ? `Faltan ${cr(g.price-s.credits)} CR`
    : id==='borough'&&!s.claims.firstContract ? 'Primera carrera gratis · +6 cartas' : '+2 cartas por carrera gratis terminada';
  return `<button type="button" class="pit-target" data-league-car="${id}">
    <span class="pit-mini">${image(id)}</span><span class="pit-target-text">
    ${tag(g.owned?'Objetivo de mejora':'Próximo coche')}<strong>${esc(carName(id))}</strong>
    ${g.need?`<span class="pit-line">${bar('Cartas objetivo',g.cards,g.need)}<b>${g.cards} / ${g.need}</b></span>`:''}
    <small>${hint}</small></span>${clubIcon('caret-right')}</button>`;
}

function header(league,page,detail) {
  const s=league.state;
  const tabs=[['home','Duelos','Ligas IA'],['events','Copas','Copas y retos'],['profile','Ruta','Perfil IA'],['rankings','Marcas','Marcas IA']];
  const leading=detail?detailHeader('Volver',detail.kind?'Cerrar competición':'Cerrar ficha del coche'):`${clubWordmark()}
    <button type="button" class="pit-profile" data-open-driver data-league-page="profile" aria-label="Perfil y licencia ${LICENSES[licenseTier(s)]}, ${s.xp} XP">
    <img alt="" src="${art('helmet-thumb.webp')}"><span>${LICENSES[licenseTier(s)]}<small>${s.xp} XP</small></span></button>`;
  return `<header class="pit-header">${leading}
    <strong class="pit-credit" data-economy-wallet><i aria-hidden="true"></i>${cr(s.credits)} CR</strong>
    <button type="button" class="pit-settings" data-play-action="preferences" aria-label="Abrir ajustes">${clubIcon('gear-six')}</button>
    </header>${!detail && page!=='collection'?`<nav class="pit-tabs" aria-label="Ligas y trayectoria">${tabs.map(([id,label,title])=>`<button type="button" aria-label="${label} · ${title}" data-league-page="${id}" ${page===id?'aria-current="page"':''}>${label}</button>`).join('')}</nav>`:''}`;
}

function freeCard(s) {
  const prizes=freeRacePrizes(s);
  return `<button type="button" class="pit-free" data-league-quick>${clubIcon('flag-checkered')}<span><strong>Carrera gratis</strong><small>${prizes[3]}–${prizes[0]} CR · +${freeRaceCards(s)} cartas al terminar</small></span>${clubIcon('caret-right')}</button>`;
}

function duel(league,ready,tracks) {
  const s=league.state,{level:l,event:e,run,fee}=clubOverview(league);
  const circuit=run&&e.kind!=='duel' ? (run.qualifying?e.qualifiers:e.tracks)[run.stage] : e.tracks[s.stats.races%e.tracks.length];
  const name=tracks.find(t=>t.id===circuit)?.name || circuit;
  const duelLeague=LEAGUES.find(v=>v.id===e.league), badge=duelLeague || l;
  const title=duelLeague ? 'Liga '+duelLeague.name : e.name;
  const bonus=duelLeague ? `Ganas <b>+${cr(e.fee)} CR</b> · Pierdes <b>−${cr(e.fee)} CR</b>` :
    run?.qualifying?'Clasifícate sin pagar entrada':run?.paid?'Inscripción guardada':'Entrada al iniciar la final';
  const under=s.credits<fee;
  const due=!run&&trophyDue(s), award=trophyPrize(s,due||l);
  const next=LEAGUES[l.index+1];
  const collect=due?'Recoger '+awardName(award):null;
  return `<div class="pit-split"><section class="pit-feature">
    <div class="pit-photo"><img alt="" src="${art(badge.index===0?'meta/category-p2.jpg':badge.index%2?'meta/home-suzuka.jpg':'meta/category-p1.jpg')}">
      <div>${crest(badge)}<div>${tag(run?'En curso · '+stageName(e,run):'Tu liga · Duelo 1 contra 1 · IA')}<h1>${esc(title)}</h1></div></div>
    </div>
    <div class="pit-copy">
      <div class="pit-location">${clubIcon('map-pin')}<span>${esc(name)}</span><b>${labelClass(e.category)} · ${run?.qualifying?1:e.laps} ${run?.qualifying||e.laps===1?'vuelta':'vueltas'}</b></div>
      <div class="pit-stakes">${pair('Entrada',run?.paid?'Pagada':cost(fee))}${pair(duelLeague?'Victoria':'Primer premio',e.prizes?cr(e.prizes[0])+' CR':'Medallas')}</div>
      <p class="pit-net">${bonus}</p>
      ${due?btn(collect,`data-claim-trophy="${due.id}"`,true,'garage'):under?`<p class="pit-alert">Faltan ${cr(fee-s.credits)} CR para inscribirte.</p>${btn('Ganar créditos gratis','data-league-quick',true)}`:
      btn(run?'Continuar competición':'Preparar duelo',`data-league-launch="${e.id}" ${ready?'':'disabled'}`,true)}
      <button class="pit-link" type="button" data-league-event="${e.id}">Premios y reglas${run?' · Retirada':''}${clubIcon('caret-right')}</button>
    </div></section>
    <aside class="pit-stack">
      <button type="button" class="pit-mastery" data-league-page="profile">
        <span>${tag('Dominio · '+badge.name)}<b>${s.mastery[badge.id]||0} / ${badge.masteryCap}</b></span>
        ${bar('Dominio de '+badge.name,s.mastery[badge.id]||0,badge.masteryCap)}
        <small>${LEAGUES[l.index+1]?'Ver requisitos de '+LEAGUES[l.index+1].name:'Ver tus ligas'} ${clubIcon('caret-right')}</small>
      </button>
      ${!run&&!award.claimed?`<div class="pilot-next">${award.gift?`<div class="pilot-mini">${image(award.gift)}</div>`:clubIcon('flag-checkered')}<div><span class="pilot-kicker">${due?'Trofeo listo · '+due.name:'Premio al dominar '+l.name}</span><strong>${esc(awardName(award))}</strong><small>${due?'Recoge tu premio arriba':'Victoria +12 · Derrota +6 de dominio'}</small></div></div>`:''}
      ${!run&&next?`<button class="pilot-gate" type="button" data-league-page="profile" data-pit-league="${next.id}"><span>${tag('Para subir a '+next.name)}<strong>${s.owned.length} / ${next.owned} coches · ${s.mastery[l.id]||0} / ${next.previousMastery} dominio</strong>${licenseTier(s)<next.tier?`<small>Licencia ${LICENSES[next.tier]}</small>`:''}</span>${clubIcon('caret-right')}</button>`:''}
      ${under?'':`<details class="pilot-options"><summary>Otras formas de progresar</summary>${freeCard(s)}${focusCard(league)}</details>`}
    </aside></div>`;
}

function eventsPage(league) {
  const s=league.state, order=['cup','tournament','challenge'];
  const rows=EVENTS.filter(e=>e.kind!=='duel').map(e=>league.event(e.id));
  const tile=e=>{
    const run=s.run?.eventId===e.id?s.run:null, locked=licenseTier(s)<e.tier;
    const detail=run ? stageName(e,run) : locked ? 'Licencia '+LICENSES[e.tier] : e.qualifiers ? 'Clasificación gratis' : e.kind==='challenge'?'1 vuelta · Medallas':`${e.tracks.length} mangas · ${cost(e.fee)}`;
    return `<button type="button" data-league-event="${e.id}" class="pit-event${locked?' is-locked':''}${run?' is-active':''}">
      <span class="pit-tile-art"><img alt="" src="${art(['meta/category-p1.jpg','meta/category-p2.jpg','meta/home-suzuka.jpg'][(order.indexOf(e.kind)+e.tier)%3])}"></span>
      <span>${tag(run?'Continuar':labelClass(e.category)+(e.prizes?' · 1.º '+cr(e.prizes[0])+' CR':''))}<strong>${esc(e.name)}</strong><small>${detail}</small></span>${clubIcon('caret-right')}</button>`;
  };
  return `<section>${s.run?btn('Continuar · '+esc(league.event(s.run.eventId).name),`data-league-event="${s.run.eventId}"`,true):''}
  <div class="pit-events">${order.map((kind,i)=>`<section>${heading(['Copas','Torneos','Retos de tiempo'][i])}${rows.filter(e=>e.kind===kind).map(tile).join('')}</section>`).join('')}</div></section>`;
}

function detailHeader(label,close) {
  return `<div class="pit-detail">${btn(label,`data-league-back aria-label="${close}"`,false,'caret-right')}</div>`;
}

function eventDetail(e,league,tracks,ready) {
  const s=league.state,run=s.run?.eventId===e.id?s.run:null;
  const qualifies=run ? run.qualifying : !!e.qualifiers;
  const list=qualifies?e.qualifiers:e.tracks;
  const names=list.map(id=>esc(tracks.find(t=>t.id===id)?.name||id));
  const price=league.quote(e.id).fee;
  const allowed=!!e.loaner || s.owned.some(id=>['same-model','any'].includes(e.category)||vehiclePowerClass(byId(id))===e.category);
  const locked=licenseTier(s)<e.tier || e.league&&!s.opened.includes(e.league);
  const short=s.credits<price;
  let choice=btn(run?'Continuar competición':'Elegir coche',`data-league-launch="${e.id}" ${ready?'':'disabled'}`,true);
  if(s.run&&!run)choice=`<p>Ya tienes una competición en curso.</p>${btn('Volver a '+esc(league.event(s.run.eventId).name),'data-league-page="home"',true)}`;
  else if(locked)choice=`<p>${e.league?'Completa los requisitos de esta liga.':'Necesitas la licencia '+LICENSES[e.tier]+'.'}</p>${btn('Ver tu ruta','data-league-page="profile"',true)}`;
  else if(!allowed)choice=`<p>Necesitas un coche ${labelClass(e.category)}.</p>${btn('Buscar en el garaje','data-league-page="collection"',true)}`;
  else if(short)choice=`<p>Faltan ${cr(price-s.credits)} CR para inscribirte.</p>${btn('Ganar créditos gratis','data-league-quick',true)}`;
  return `<div class="pit-split"><section class="pit-block">
    ${tag(run?stageName(e,run):labelClass(e.category)+' · '+(e.loaner?'Coche prestado':'Rivales IA'))}
    <h1>${esc(e.name)}</h1>
    <p>${e.kind==='duel'?'Gana el doble de la entrada. En caso de empate recuperas la entrada.':e.qualifiers?'Supera los cortes gratis. Paga una sola entrada para las finales.':e.kind==='cup'?e.tracks.length+' mangas · '+e.laps+(e.laps===1?' vuelta':' vueltas')+' por circuito.':esc(e.description)}</p>
    <div class="pit-stakes">${pair(run?.paid?'Ya pagada':'Entrada ahora',run?.paid?cost(e.fee):cost(price))}${pair('Saldo después',short?'Insuficiente':cr(s.credits-price)+' CR')}</div>
    ${e.qualifiers && qualifies?`<p>Finales · Entrada ${cost(e.fee)}</p>`:''}
    ${price||run?.entryPaid?'<p class="pit-risk">La retirada consume la entrada.</p>':''}
    ${choice}
    ${run?btn('Retirarme de la competición','data-league-retire'):''}
  </section><aside class="pit-stack">
    <section class="pit-block">${heading(e.prizes?'Premios':'Objetivos')}
    ${e.prizes?`<table><thead><tr><th>Puesto</th><th>Premio</th><th>Neto</th></tr></thead><tbody>${e.prizes.map((p,i)=>`<tr><td>${i+1}.º</td><td>${cr(p)} CR</td><td>${signed(p-e.fee)} CR</td></tr>`).join('')}</tbody></table>`:'<p>150 CR por medalla nueva y 50 CR por vuelta con medalla.</p>'}
    ${e.gift&&!s.owned.includes(e.gift)&&!s.claims['contract-'+e.gift]?`<p>Primer podio · Cartas para ${esc(carName(e.gift))}</p>`:''}
    ${run?.legacyRules?'<p>Conservas los premios originales de tu inscripción.</p>':''}
    </section><section class="pit-block">${heading(qualifies?'Clasificación':'Circuitos')}
    ${names.map((name,i)=>`<div class="pit-between"><span>${name}</span><b>${qualifies?e.targets[i]+' s':e.laps+(e.laps===1?' vuelta':' vueltas')}</b></div>`).join('')}
    ${e.loaner?`<p>${esc(carName(e.loaner))} de préstamo</p>`:''}
    </section></aside></div>`;
}

function vehicleCard(v,league) {
  const g=carGoal(league,v.id);
  const state=g.actionable ? g.owned?'Mejorar':'Desbloquear gratis'
    : !league.available(v.id)?'Liga '+g.source.name
    : g.need ? `${g.cards} / ${g.need} cartas` : 'Nivel máximo';
  return `<button type="button" class="pit-car${g.actionable?' is-ready':''}" data-league-car="${v.id}" aria-label="${esc(v.name)} · ${g.owned?'Nivel '+g.n:'Colección'} · ${state}">
    <span class="pit-car-art"><span>${vehiclePowerClass(v).toUpperCase()}</span><b>${g.owned?'N'+g.n:league.available(v.id)?'Cartas':'Bloqueado'}</b>${image(v.id)}</span>
    <strong>${esc(v.name)}</strong><small>${state}${clubIcon('caret-right')}</small>
    ${g.need?bar('Cartas '+esc(v.name),g.cards,g.need):''}
  </button>`;
}
function garage(league,filter) {
  const s=league.state, available=clubOverview(league).available;
  const pool=VEHICLES.filter(v=>league.available(v.id)), box=pool[s.boxIndex%pool.length];
  const goals=VEHICLES.filter(v=>!league.owns(v.id)&&(league.available(v.id)||carGoal(league,v.id).actionable));
  const all=[...VEHICLES].sort((a,b)=>Number(league.owns(b.id))-Number(league.owns(a.id))||Number(league.available(b.id))-Number(league.available(a.id)));
  const options=[['owned','Mis coches',s.owned.map(byId)],['goals','Por ganar',goals],['all','Todos',all]];
  const models=options.find(([id])=>id===filter)?.[2] || options[0][2];
  const picks=available.filter(v=>v.id!==s.focus);
  return `<div class="pit-heading"><h1>Garaje</h1>${tag(s.owned.length+' / '+VEHICLES.length+' coches')}</div>
    <div class="pit-garage">
    <aside class="pit-stack">${focusCard(league)}
      ${picks.length?btn(esc(picks[0].name)+(league.owns(picks[0].id)?' · Mejorar':' · Desbloquear'),`data-league-car="${picks[0].id}"`,true):''}
      <div class="pit-box"><span class="pit-box-icon">${clubIcon('garage')}</span>
        <div><span class="pit-between"><b>Caja de paddock</b><b>${s.validFinishes%5} / 5</b></span>
        ${bar('Progreso de caja de paddock',s.validFinishes%5,5)}
        <small>${league.level(box.id)===5?'+4 cartas al completar la caja':'+4 cartas de '+esc(box.name)} · Cada 5 finales</small></div></div>
    </aside><section>
      <div class="pit-tabs" role="group" aria-label="Filtrar coches">${options.map(([id,label,list])=>`<button type="button" data-pit-filter="${id}" aria-pressed="${id===filter}">${label} ${list.length}</button>`).join('')}</div>
      <div class="pit-grid">${models.map(v=>vehicleCard(v,league)).join('')}</div>
      ${!models.length?`<p>Ya tienes todos los coches disponibles.</p>${btn('Ver la próxima liga','data-league-page="profile"')}`:''}
      <p class="pit-footnote">Las mejoras se aplican en ligas IA. En contrarreloj todos usan el Truck Classic de serie.</p>
    </section></div>`;
}
function carDetail(v,league) {
  const s=league.state,id=v.id,g=carGoal(league,id);
  const {owned,n,need,price,cards,missing,blocked,actionable,source}=g;
  const has=league.available(id), focused=id===s.focus;
  let prompt='',action='';
  const workshop=btn('Taller',`data-league-inspect="${id}" aria-label="${owned?'Personalizar en garaje':'Probar en taller'}"`,false,'wrench');
  if(actionable)action=owned?btn(`Mejorar a nivel ${n+1} · ${cost(price)}`,`data-economy-upgrade="${id}"`,true):btn('Desbloquear coche · Gratis',`data-economy-unlock="${id}"`,true);
  else if(owned&&n===5){
    prompt='Has completado todas las mejoras.';
    action=btn('Carrera gratis con este coche',`data-league-quick data-pit-drive="${id}"`,true);
  }else if(!has){
    prompt=`Abre la liga ${esc(source.name)} para ganar sus cartas.`;
    action=btn('Ver requisitos de liga',`data-league-page="profile" data-pit-league="${source.id}"`,true);
  }else if(missing){
    const bonus=focused&&id==='borough'&&!s.claims.firstContract;
    const hint=focused?'Gana '+(bonus?6:2)+' en la próxima carrera gratis.':'Elige este coche para ganar sus cartas.';
    prompt=`${missing===1?'Te falta 1 carta':'Te faltan '+missing+' cartas'}. ${hint}`;
    action=focused ? btn('Correr para conseguir cartas',`data-league-quick${owned?' data-pit-drive="'+id+'"':''}`,true)
      : btn('Elegir como objetivo',`data-economy-focus="${id}"`,true);
  }else if(blocked){
    prompt='Termina la competición antes de mejorar este coche.';
    action=btn('Continuar competición','data-league-page="home"',true);
  }else{
    prompt=`Faltan ${cr(price-s.credits)} CR para mejorar.`;
    action=btn('Carrera gratis · ganar CR',`data-league-quick data-pit-drive="${id}"`,true);
  }
  return `<div class="pit-split">
    <section class="pit-car-view">
      ${workshop}
      ${tag(vehiclePowerClass(v).toUpperCase()+' · '+(owned?'En tu garaje':'Liga '+source.name))}${image(id)}
      <h1>${esc(v.name)}</h1>
    </section>
    <section class="pit-block">
      ${heading(owned?(need?`Nivel ${n} → ${n+1}`:'Nivel máximo'):'Desbloqueo gratis',focused&&need?tag('Objetivo'):'')}
      ${owned&&need?`<p>${['Motor · Aceleración +1,5 %','Transmisión · Paso previo a neumáticos, sin cambio de velocidad','Neumáticos · Agarre +1,5 %','Suspensión · Respuesta +1,5 %'][n-1]}</p>`:''}
      ${need?`<div class="pit-between"><span>Cartas</span><b>${cards} / ${need}</b></div>${bar('Cartas para '+esc(v.name),cards,need)}`:''}
      ${price?`<div class="pit-stakes">${pair('Mejora',cost(price))}${pair('Saldo después',s.credits>=price?cr(s.credits-price)+' CR':'Saldo insuficiente')}</div>`:''}
      ${prompt?`<p role="status">${prompt}</p>`:''}
      ${action}
      ${owned&&need&&!action.includes('data-league-quick')?btn('Carrera gratis con este coche',`data-league-quick data-pit-drive="${id}"`,false,'flag-checkered'):''}
    </section></div>`;
}

function roadCard(league,l,mission) {
  const s=league.state,prev=LEAGUES[l.index-1],open=s.opened.includes(l.id);
  const mastery=prev?s.mastery[prev.id]||0:0;
  const collection=s.owned.length>=l.owned,expert=!prev||mastery>=l.previousMastery;
  const license=licenseTier(s)>=l.tier, car=s.owned.some(id=>vehiclePowerClass(byId(id))===l.category);
  const check=(ok,name,value)=>`<div class="pit-criterion${ok?' good':''}">${clubIcon(ok?'check':'info')}<span>${name}</span><b>${value}</b></div>`;
  // A locked destination describes its gates. Only the immediate destination
  // can recommend an action, using the same live mission as the home screen.
  const guided=l===mission.next||(!mission.next&&l===mission.level);
  let action;
  if(guided){
    const step=mission.kind==='duel'?'Duelo en '+mission.level.name:mission.title;
    const help=mission.kind==='duel'?'Entrada '+cost(mission.fee)+' · +12 al ganar y +6 al perder':
      mission.kind==='collect'?mission.count+' / '+mission.need+' cartas · '+mission.reward:mission.reward;
    action=`<div class="pit-road-focus">${tag('Siguiente paso')}<strong>${esc(step)}</strong><p>${esc(help)}</p></div>`+
      btn(esc(mission.action),'data-pilot-go',true);
  }else if(!open){
    action=btn('Ver tu próximo ascenso · '+mission.next.name,`data-pit-road="${mission.next.id}"`,true);
  }else if(s.run){
    action=btn('Ver competición en curso','data-league-page="home"',true);
  }else{
    action=btn('Preparar duelo en '+l.name,`data-league-event="duel-${l.id}"`,true);
  }
  return `<section class="pit-block pit-road">
    <div class="pit-road-title">${crest(l,!open)}<div>${tag(open?'Abierta · Entrada '+cost(l.fee):guided?'Próximo ascenso':'Bloqueada')}<h2>${l.name}</h2></div></div>
    ${check(collection,'Coches',s.owned.length+' / '+l.owned)}
    ${prev?check(expert,'Dominio '+prev.name,mastery+' / '+l.previousMastery):''}
    ${check(license,'Licencia',LICENSES[l.tier])}
    ${check(car,'Coche '+labelClass(l.category),car?'Disponible':'Pendiente')}
    ${action}
  </section>`;
}

function profile(league,selected,journey) {
  const s=league.state,tier=licenseTier(s);
  const mission=nextDrive(league,journey);
  const l=LEAGUES.find(l=>l.id===selected)||mission.next||mission.level;
  const targetXP=[240,850][tier],cup=tier<2?league.event(['club','sport'][tier]):null;
  return `<div class="pit-split">
  <section class="pit-route-map">
    ${heading('Ruta de ligas',tag('Tu liga · '+mission.level.name))}
    <div class="pit-rail" role="group" aria-label="Elegir liga">${LEAGUES.map(level=>`<button type="button" aria-label="Liga ${level.name} · ${s.opened.includes(level.id)?'abierta':'bloqueada'}" data-pit-road="${level.id}" aria-pressed="${level===l}">${crest(level,!s.opened.includes(level.id))}<small>${level.name}</small></button>`).join('')}</div>
    ${roadCard(league,l,mission)}
  </section>
  <section class="pit-stack pit-driver-profile" tabindex="-1" aria-label="Perfil y licencia">
    <div class="pit-driver"><img alt="" src="${art('helmet-thumb.webp')}"><div>${tag('Licencia '+LICENSES[tier])}<h1>${esc(s.name)}</h1></div></div>
    <div class="pit-stakes">${pair('Carreras',s.stats.races)}${pair('Victorias',s.stats.wins)}${pair('Experiencia',s.xp+' XP')}</div>
    ${targetXP ? `<section class="pit-block">
      ${heading('Licencia '+LICENSES[tier+1],tag(s.xp+' / '+targetXP+' XP'))}
      ${bar('Experiencia de licencia',s.xp,targetXP)}
      <p>${s.cups[cup.id]?.podium?'Podio conseguido':'Sube al podio'} · ${esc(cup.name)}</p>
      ${s.cups[cup.id]?.podium?btn('Ganar XP gratis','data-league-quick'):btn('Ver copa',`data-league-event="${cup.id}"`)}
    </section>` : '<p>Licencia máxima conseguida</p>'}
    <details class="pit-settings-sheet"><summary>Perfil y recompensas</summary>
      <form data-league-name><label>Nombre de piloto<input name="driver" maxlength="20" value="${esc(s.name)}" required></label><button type="submit" class="pit-btn">Guardar nombre</button></form>
      <label>Animación de premios<select data-economy-animations><option value="true" ${s.animations?'selected':''}>Activada</option><option value="false" ${s.animations?'':'selected'}>Reducida</option></select></label>
      ${btn('Exportar progreso de ligas IA','data-economy-export')}
      <h3>Últimos movimientos</h3>
      ${s.ledger.slice(-8).reverse().map(r=>`<p>${esc(r.type==='daily'?'Premio diario':r.type==='trophy'?'Trofeo de liga':r.type==='vehicle_unlocked'?'Nuevo · '+carName(r.gift):r.type==='vehicle_upgraded'?'Mejora · '+carName(r.vehicleId):eventById(r.eventId)?.name||'Carrera libre')} · ${signed(r.credits)} CR${r.cards?.length?' · '+r.cards.reduce((n,c)=>n+c.count,0)+' cartas':''}</p>`).join('')||'<p>Tu primer premio aparecerá aquí.</p>'}
    </details>
  </section></div>`;
}

function rankings(league,tracks,metric,trackFilter) {
  const s=league.state;
  const tabs=[['xp','XP'],['times','Tiempos'],['cups','Copas'],['collection','Coches']];
  let body='';
  if(metric==='times'){
    const rows=Object.values(s.recordDetails).filter(r=>trackFilter==='all'||r.trackId===trackFilter)
      .sort((a,b)=>a.trackId.localeCompare(b.trackId)||a.time-b.time);
    body=`<label>Circuito<select data-ranking-track><option value="all">Todos los circuitos</option>${tracks.map(t=>`<option value="${esc(t.id)}" ${trackFilter===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
      ${rows.map(r=>`<div class="pit-between"><span>${esc(tracks.find(t=>t.id===r.trackId)?.name||r.trackId)}<small>${esc(carName(r.vehicleId))} · N${r.level}</small></span><b>${r.time.toFixed(3)} s</b></div>`).join('')||'<p>Aún no tienes tiempos aquí.</p>'}${btn('Elegir circuito','data-league-practice')}`;
  }else if(metric==='cups'){
    body=Object.entries(s.cups).map(([id,c])=>`<p>${esc(eventById(id)?.name||id)} · Mejor puesto ${c.bestRank}.º · ${c.completions} finales</p>`).join('')||'<p>Completa tu primera copa para guardar tu puesto.</p>';
    body+=btn('Elegir copa','data-league-page="events"');
  }else if(metric==='collection'){
    body=`<h2>${s.owned.length} / ${VEHICLES.length} coches</h2>${bar('Coches',s.owned.length,VEHICLES.length)}<p>${Object.values(s.levels).filter(n=>n===5).length} a nivel máximo</p>${btn('Ver garaje','data-league-page="collection"')}`;
  }else body=`<div class="pit-driver"><img alt="" src="${art('helmet-thumb.webp')}"><div>${tag(esc(s.name))}<h2>${s.xp} XP</h2></div></div><p>${s.stats.races?`${s.stats.races} carreras · ${s.stats.wins} victorias`:'Termina tu primera carrera gratis para sumar XP y guardar tu marca.'}</p>${freeCard(s)}`;
  return `<div class="pit-records">${heading('Tus marcas',tag('IA · Local'))}
    <div class="pit-tabs" role="group" aria-label="Categoría de clasificación">${tabs.map(([id,label])=>`<button type="button" data-ranking-metric="${id}" aria-pressed="${metric===id}">${label}</button>`).join('')}</div>
    <section class="pit-block">${body}</section></div>`;
}

export function renderLeague({league,page='home',tracks=[],ready=true,selection=null,message='',rankingMetric='xp',rankingTrack='all',garageFilter='owned',roadId=null,journey={},flat=false}) {
  const s=league.state, car=selection?.startsWith('car:') && byId(selection.slice(4));
  const e=selection&&!car ? league.event(selection):null;
  const content=car?carDetail(car,league):e?eventDetail(e,league,tracks,ready)
    :page==='collection'?garage(league,garageFilter)
    :page==='events'?eventsPage(league)
    :page==='rankings'?rankings(league,tracks,rankingMetric,rankingTrack)
    :page==='profile'?profile(league,roadId,journey):duel(league,ready,tracks);
  const garageActive=page==='collection'||!!car;
  const status=!league.saved?`<p class="pit-alert" role="status">Solo esta sesión. ${esc(league.error||'Exporta el progreso en Perfil y recompensas.')}</p>`:'';
  return `<section id="playground-form" class="pit-hub" data-world="${clubOverview(league).level.id}" data-pit-page="${page}" aria-label="${garageActive?'Garaje':'Ligas IA'}">
    ${header(league,page,car||e)}
    ${status}${message?`<p class="pit-alert" role="status">${esc(message)}</p>`:''}
    ${content}
    <details class="pit-info"><summary>Cómo funciona el progreso</summary>
      <p>Créditos, cartas, licencias y mejoras pertenecen a las carreras IA.</p>
      <p>En Crono conduces un Truck Classic prestado de serie. Las mejoras no cambian el contrarreloj.</p>
      <p>Una carrera gratis te da dos cartas para tu objetivo. Cada cinco finales con premio recibes cuatro cartas extra. Ganas dominio en los duelos.</p>
    </details>
    <p class="pit-local">${flat?'Vista 2D · ':''}${league.saved?'Progreso en este dispositivo':'Solo esta sesión'}</p>
  </section>${renderJourneyNavigation({active:garageActive?'garage':'leagues',club:clubOverview(league)})}<div id="club-setup" class="hidden"></div>`;
}
export function renderReward(r){if(!r)return '';return `<section class="league-reward" aria-label="Premio guardado"><strong>${r.qualifying?(r.qualified?'CORTE SUPERADO':'REINTENTA GRATIS'):`${signed(r.net??r.credits)} CR netos · +${r.xp||0} XP`}</strong><p>${r.entry?`Premio ${cr(r.credits)} CR · entrada −${cr(r.entry)} CR`:'Premio '+cr(r.credits)+' CR'}${r.mastery?' · +'+r.mastery+' dominio':''}</p>${awardTotals(r.cards).map(c=>`<p>+${c.count} cartas · ${esc(c.id?carName(c.id):'Reserva '+c.reserve)}</p>`).join('')||''}${r.contract?`<p>${esc(carName(r.contract))} listo para desbloquear en Garaje</p>`:''}${r.license?`<p>Licencia ${r.license} desbloqueada</p>`:''}${r.eligible===false?'<p>Configuración de entrenamiento: sin premios económicos.</p>':''}</section>`;}

// The first finish, a paddock box and a contract can all award the same car.
// Present a single progress meter without altering the ledger.
function awardTotals(cards=[]) {
  const totals=new Map();
  for(const {id,reserve,count} of cards){
    const key=id||'reserve-'+reserve;
    const item=totals.get(key)||{id,reserve,count:0};
    item.count+=count;
    totals.set(key,item);
  }
  return [...totals.values()];
}

export function finishPrize(league,r) {
  const e=league.event(r.eventId), s=league.state;
  const cards=awardTotals(r.cards);
  const targets=cards.filter(c=>c.id&&byId(c.id)).map(c=>({...c,...carGoal(league,c.id)}));
  const pick=targets.find(g=>g.actionable&&!g.owned)||targets.find(g=>g.actionable)||targets[0];
  const tie=e?.kind==='duel'&&r.finished&&r.rank===null;
  const title=r.license?'Licencia '+r.license:tie?'Empate':e?.kind==='challenge'?(r.medal?'Reto superado':'Inténtalo de nuevo')
    :r.rank===1?'¡Victoria!':r.rank?'Puesto '+r.rank+'.º':r.position===1?'¡Victoria!':'Puesto '+r.position+'.º';
  const progress=targets.map(g=>{
    const how=g.actionable?(g.owned?'Mejora disponible':'Desbloqueo gratis')
      :g.missing?('Faltan '+g.missing+(g.missing===1?' carta':' cartas'))
      :g.blocked?'En competición':!g.need?'Nivel máximo':'Faltan '+cr(g.price-s.credits)+' CR';
    return `<section class="pit-award">
      <div><b>${esc(carName(g.id))}</b><strong class="celebration-card-count">+${g.count} cartas</strong></div>
      ${g.need?bar('Cartas de '+carName(g.id),g.cards,g.need):''}
      <div><span>${how}</span><b>${g.need?g.cards+' / '+g.need:''}</b></div>
    </section>`;
  }).join('');
  const unlocked=LEAGUES.filter(l=>r.leagues?.includes(l.id));
  const chips=`<div class="pit-prize-stats">
    <strong class="celebration-net">${signed(r.net??r.credits)} CR</strong>
    ${r.xp?'<b>+'+r.xp+' XP</b>':''}${r.mastery?'<b>+'+r.mastery+' dominio</b>':''}
  </div>`;
  const level=e?.kind==='duel'?LEAGUES.find(l=>l.id===e.league):null;
  let mastery='';
  if(level){
    const goal=level.masteryCap, points=s.mastery[level.id]||0;
    const prize=trophyPrize(s,level), nextLevel=LEAGUES[level.index+1];
    const reward=prize.claimed?'Liga dominada':points===goal?'Recoge '+awardName(prize):
      'Faltan '+(goal-points)+' para '+awardName(prize);
    const bridge=level.id==='club'&&s.owned.length===3&&prize.gift?'Tu cuarto coche abre la liga Bosque.':'';
    mastery=`<section class="pit-award pilot-mastery">
      <div><b>Dominio · ${esc(level.name)}</b><strong>${points} / ${goal}</strong></div>
      ${bar('Dominio de '+level.name,points,goal)}
      <div><span>${esc(reward)}</span>${nextLevel&&!prize.claimed?'<b>→ '+esc(nextLevel.name)+'</b>':''}</div>
      ${bridge?'<p>'+bridge+'</p>':''}
    </section>`;
  }
  const body=`${chips}
    ${r.entry?'<p>Premio '+cr(r.credits)+' CR · Entrada −'+cr(r.entry)+' CR</p>':''}
    ${r.record?'<p>Récord personal · '+r.record.time.toFixed(2)+' s</p>':''}
    ${unlocked.map(l=>'<p>Liga '+esc(l.name)+' abierta</p>').join('')}
    ${mastery}
    ${level&&progress?`<details class="pilot-more-cards"><summary>+${targets.reduce((total,g)=>total+g.count,0)} cartas · Ver colección</summary>${progress}</details>`:progress}
    ${cards.filter(c=>!c.id).map(c=>'<p>+'+c.count+' cartas en reserva · '+esc(c.reserve)+'</p>').join('')}`;
  const next=pick?.actionable?pick.id:null;
  const fee=e?league.quote(e.id).fee:0;
  const action=next?(pick.owned?'Ver mejora':'Ver desbloqueo')
    :!e?'Otra carrera gratis':s.run?.eventId===e.id?'Siguiente manga'
    :fee?(fee>s.credits?'Ver ligas':'Ver salida · '+cost(fee)):'Volver a competir';
  return {title,body,next,action};
}
