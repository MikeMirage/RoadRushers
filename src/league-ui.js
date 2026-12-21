import {againstDebut,lapLabel} from './first-week.js';
import {openInProgress,welcomeRounds} from './rally-welcome.js';
import {raceGridVehicles} from './race.js';
import {rivalPilots} from './rival-identity.js';
import {garageIcon} from './garage-icons.js';
import {modelCards,partPrice} from './garage-price-ui.js';
import {packExtras} from './season.js';
import {scoreLabel,carTone,carBand,aura,parts,starterMotor} from './car-progression.js';
import {competitionCrest,duelShot,leagueArt,leagueCrest as crest,leagueLabel} from './league-art.js';
import {rankCard,promotion} from './driver-rank.js';
import {teamPicker,teamMark} from './team-liveries.js';
import {driverHeader,separateEntry,entryFor,activeEntries} from './driver-home.js';
import { trophyDue,awardName,nextDrive,modelName } from './driver-journey.js';
import { trophyPrize } from './club-calendar.js';
import { VEHICLES } from './game-catalog.js';
import {carPhoto,factoryShot,eventAngle,eventArt} from './car-shots.js';
import { EVENTS, eventById, duelTrack, raceSeed, standaloneClock, LICENSES, licenseTier, LEAGUES, acquisition } from './league.js';
import { usefulCardsLeft, upgradeCardsFor, UPGRADE_COSTS, freeRacePrizes, garageProgress, garageHint } from './economy-config.js';
import { vehiclePowerClass,eligibleScore,garageScore,opponentVehicles,rangeLabel as labelClass } from './vehicle-regulations.js';
import { clubIcon } from './club-ui.js';
import { renderJourneyNavigation } from './time-attack-journey-ui.js';

export const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const cr = x => Number(x || 0).toLocaleString('es');
const signed = x => `${x>0?'+':''}${cr(x)}`;
const byId = id => VEHICLES.find(v => v.id === id);
const carName = id => byId(id) ? modelName(id) : id;
const factoryImage=id=>factoryShot(id,'vertice');
const image = (id, label='',stock=false) => `<img data-league-thumbnail="${esc(id)}" ${carPhoto(id,'portada',stock)} alt="${esc(label)}" loading="lazy"><span hidden class="pit-shadow" aria-hidden="true">${clubIcon('car-profile')}</span>`;
const tag = text => `<span class="pit-tag">${text}</span>`;
const btn = (text, attr, primary=false, icon='') => `<button type="button" class="pit-btn${primary?' pit-go':''}" ${attr}>${icon?clubIcon(icon):''}<span>${text}</span>${clubIcon(primary?'arrow-right':'caret-right')}</button>`;
const pair = (key,value) => `<div><small>${key}</small><b>${value}</b></div>`;
const bar = (label,current,total) => `<progress aria-label="${esc(label)}" max="${total}" value="${Math.min(current,total)}"></progress>`;
export const carMeter=(label,current,total,start=0)=>`<span class="car-meter" style="--to:${Math.min(1,current/total)};--from:${Math.max(0,Math.min(1,start/total))}">
  ${bar(label,current,total)}<i></i><i></i></span>`;

const heading = (name,aside='') => `<div class="pit-heading"><h2>${name}</h2>${aside}</div>`;
const cost = n => n ? `${cr(n)} CR` : 'Gratis';
const shortCredits = n => n===1?'Falta 1 CR':`Faltan ${cr(n)} CR`;
const stageName = (event,run) => {
  if(event.kind==='duel')return 'Duelo · 1 contra 1';
  const heats = run.qualifying ? event.qualifiers : event.tracks;
  return `${run.qualifying?'Clasificación':'Manga'} ${run.stage+1} de ${heats.length}`;
};

export function carGoal(league,id) {
  const s=league.state, owned=league.owns(id), n=league.level(id), a=acquisition(id);
  const need=owned ? upgradeCardsFor(s,id)[n-1] || 0 : a.cards;
  const complimentary=starterMotor(s,id);
  const price=owned&&!complimentary ? UPGRADE_COSTS[vehiclePowerClass(byId(id))][n-1] || 0 : 0;
  const cards=s.cards[id]||0, missing=complimentary?0:Math.max(0,need-cards);
  const blocked=owned && activeEntries(league).some(run=>run.vehicleId===id);
  const gate=owned?null:garageProgress(s);
  const actionable=need>0 && !missing && s.credits>=price && !blocked && !gate?.remaining;
  const part=owned&&parts[n-1],name=part?part.name+' '+part.names[1]:'';
  const quote=complimentary?'Gratis':need+' cartas + '+cr(price)+' CR';
  return {owned,n,name,quote,need,price,cards,missing,blocked,actionable,gate,source:LEAGUES.find(l=>l.id===a.league)};
}

// The garage meter is per model. The grid preview is the total across all models.
export function freeRaceCards(s) {
  return 2+(s.claims.firstContract?0:4)+((s.validFinishes+1)%5===0?4:0);
}

export function clubOverview(league) {
  const s=league.state, level=LEAGUES.filter(l=>s.opened.includes(l.id)).at(-1) || LEAGUES[0];
  const run=separateEntry(league)?entryFor(league,'duel-'+level.id):s.run;
  const event=league.event(run?.eventId || 'duel-'+level.id);
  const available=VEHICLES.filter(v=>carGoal(league,v.id).actionable);
  return {level, available, run, event, fee:league.quote(event.id).fee, prizes:freeRacePrizes(s), cards:freeRaceCards(s), focus:carName(s.focus)};
}

function focusCard(league) {
  const s=league.state, id=s.focus, g=carGoal(league,id);
  const hint = !g.need ? g.cards+' cartas para el taller'
    : g.actionable ? (g.owned ? g.name+' · '+g.quote : 'Desbloquear gratis')
    : g.blocked && !g.missing ? 'Termina la competición'
    : g.gate?.remaining&&!g.missing ? garageHint(g.gate)
    : !g.missing ? shortCredits(g.price-s.credits)
    : id==='borough'&&!s.claims.firstContract ? 'Primera carrera gratis · +6 cartas' : '+2 cartas por carrera gratis terminada';
  return `<button type="button" class="pit-target" data-league-car="${id}">
    <span class="pit-mini">${image(id)}</span><span class="pit-target-text">
    ${tag(g.owned?'Mejora':'Próximo coche')}<strong>${esc(carName(id))}</strong>
    ${g.need?`<span class="pit-line">${bar('Cartas',g.cards,g.need)}<b>${g.cards} / ${g.need}</b></span>`:''}
    <small>${hint}</small></span>${clubIcon('caret-right')}</button>`;
}

function header(league,page,detail) {
  const tabs=[['home','Duelos','Ligas IA'],['events','Copas','Copas y torneos'],['chrono','Crono','Retos de tiempo'],['profile','Perfil','Perfil IA'],['rankings','Marcas','Marcas IA']];
  const top=driverHeader(league)+(detail?detailHeader('Volver',detail.kind?'Cerrar competición':'Cerrar ficha del coche'):'');
  return `${top}${!detail && page!=='collection'?`<nav class="pit-tabs" aria-label="Ligas y trayectoria">
    <button type="button" data-section-back aria-label="Volver a la pantalla anterior">${clubIcon('caret-right','icon-back')}</button>
    ${tabs.map(([id,label,title])=>`<button type="button" aria-label="${label} · ${title}" data-league-page="${id}" ${page===id?'aria-current="page"':''}>${label}</button>`).join('')}</nav>`:''}`;
}

function freeCard(s) {
  const prizes=freeRacePrizes(s);
  return `<button type="button" class="pit-free" data-league-quick>${clubIcon('flag-checkered')}<span><strong>Carrera gratis</strong><small>${prizes[3]}–${prizes[0]} CR · +${freeRaceCards(s)} cartas al terminar</small></span>${clubIcon('caret-right')}</button>`;
}

function eventCar(state,event){
  if(state.run?.eventId===event.id&&state.run.vehicleId)return state.run.vehicleId;
  const matches=id=>eligibleScore(state,byId(id),event.category);
  return event.loaner||state.owned.find(matches)||event.gift||VEHICLES.find(v=>matches(v.id))?.id;
}

// Read the same seeded field as the starting grid without building a circuit
// or reserving an entry. The tournament cover advertises the final. An active
// solo qualifying stage only shows the driver attempting the cut.
function poster(s,e,run){
  const welcome=e.id==='club-open'&&openInProgress(s.welcome);
  const id=welcome?s.welcome.starter:run?.vehicleId||eventCar(s,e);
  const track=welcome?welcomeRounds[s.welcome.step].trackId:run&&(run.qualifying?e.qualifiers:e.tracks)?.[run.stage];
  const rivals=[];
  if(id&&!run?.qualifying&&(e.kind==='cup'||e.kind==='tournament')){
    const vehicle=byId(id),size=e.kind==='cup'?1:2;
    const vehiclePool=opponentVehicles(VEHICLES,welcome?'same-model':e.category,vehicle);
    const seed=welcome?38171:raceSeed(s,e,run);
    const field=raceGridVehicles(vehicle,{count:4,seed,vehiclePool}).slice(0,-1);
    const candidates=field.map((v,i)=>({id:v.id,paint:rivalPilots[i].color}));
    // Prefer distinct silhouettes where possible. Repeat a chassis when
    // the grid really is a one-make race, preserving each pilot's colour.
    const used=new Set([id]);
    for(const car of candidates){
      if(!used.has(car.id)){rivals.push(car);used.add(car.id);}
      if(rivals.length===size)break;
    }
    for(const car of candidates){
      if(rivals.length===size)break;
      if(!rivals.includes(car))rivals.push(car);
    }
  }
  return eventArt(e,id,{stock:!!e.loaner||!!run?.loan||!s.owned.includes(id),track:track||e.tracks[0],rivals});
}

function duel(league,ready,tracks) {
  const s=league.state,{level:l,event:e,run,fee}=clubOverview(league);
  const circuit=run&&e.kind!=='duel' ? (run.qualifying?e.qualifiers:e.tracks)[run.stage] : duelTrack(s,e);
  const route=tracks.find(t=>t.id===circuit),name=route?.name||circuit;
  const duelLeague=LEAGUES.find(v=>v.id===e.league), badge=duelLeague || l;
  const title=duelLeague ? 'Liga '+duelLeague.name : e.name;
  const bonus=duelLeague ? `Ganas <b>+${cr(e.fee)} CR</b> · Pierdes <b>−${cr(e.fee)} CR</b>` :
    run?.qualifying?'Clasifícate sin pagar entrada':run?.paid?'Inscripción guardada':'Entrada al iniciar la final';
  const under=s.credits<fee;
  const due=!run&&trophyDue(s), award=trophyPrize(s,due||l);
  const next=LEAGUES[l.index+1];
  const collect=due?'Recoger '+awardName(award):null;
  return `<div class="pit-split"><section class="pit-feature">
    <div class="pit-photo">
      ${duelLeague?duelShot(badge):`<img alt="" ${carPhoto(eventCar(s,e),eventAngle(e),!!e.loaner)} class="duel-car">`}
      <div>${duelLeague?crest(badge):competitionCrest(e)}<div>${tag(run?'En curso · '+stageName(e,run):'Tu liga · Duelo 1 contra 1 · IA')}<h1>${esc(title)}</h1></div></div>
    </div>
    <div class="pit-copy">
      <div class="pit-location">${clubIcon('map-pin')}<span>${esc(name)}</span><b>${labelClass(e.category)} · ${route?.pointToPoint?'Tramo':'1 vuelta'}</b></div>
      ${!run&&duelLeague&&!under?'':`<div class="pit-stakes">${pair('Entrada',run?.paid?'Pagada':cost(fee))}${pair(duelLeague?'Victoria':'Primer premio',e.prizes?cr(e.prizes[0])+' CR':'Medallas')}</div>
      <p class="pit-net">${bonus}</p>`}
      ${due?btn(collect,`data-claim-trophy="${due.id}"`,true,'garage'):under?`<p class="pit-alert">${shortCredits(fee-s.credits)} para inscribirte.</p>${btn('Ganar créditos gratis','data-league-quick',true)}`:
      btn(run?'Continuar competición':'Preparar duelo · '+cost(fee),`data-league-launch="${e.id}" ${ready?'':'disabled'}`,true)}
      <button class="pit-link" type="button" data-league-event="${e.id}">Premios y reglas${run?' · Retirada':''}${clubIcon('caret-right')}</button>
    </div></section>
    <aside class="pit-stack">
      <button type="button" class="pit-mastery pit-goal" data-league-page="profile" ${next&&!run?'data-pit-league="'+next.id+'"':''}>
        ${!run&&!award.claimed&&award.gift?`<span class="pilot-mini">${image(award.gift,'',true)}</span>`:''}
        <span class="pit-goal-body">
          <span class="pit-between">${tag(due?'Premio listo':!run&&!award.claimed?'Premio de liga':'Dominio · '+badge.name)}<b>${s.mastery[badge.id]||0} / ${badge.masteryCap}</b></span>
          ${!run&&!award.claimed?`<strong>${esc(awardName(award))}</strong>`:''}
          ${bar('Dominio de '+badge.name,s.mastery[badge.id]||0,badge.masteryCap)}
        </span>${clubIcon('caret-right')}
      </button>
      ${under?'':`<details class="pilot-options"><summary>Otras formas de progresar</summary>${freeCard(s)}${focusCard(league)}</details>`}
    </aside></div>`;
}

export function entryProgress(league,e){
  if(e.kind==='challenge'){
    const medal=league.state.medals[e.id]||0;
    const target=medal>=3?'Mejora tu marca':medalName[medal+1]+' · '+e.targets[medal]+' s';
    return `<div class="entry-progress"><span>Crono · ${esc(e.name)}</span><small>${target}</small>${bar('Medallas conseguidas',medal,3)}</div>`;
  }
  const run=entryFor(league,e.id);
  const level=LEAGUES.find(l=>l.id===e.league);
  const qualifying=run?run.qualifying:!!e.qualifiers;
  const total=level?level.masteryCap:(qualifying?e.qualifiers:e.tracks).length;
  const done=level?(league.state.mastery[level.id]||0):(run?.stage||0);
  const label=level?'Dominio':qualifying?'Clasificación':'Carreras completadas';
  const limit=level&&e.cap<5?` <small>· N${e.cap} máx.</small>`:'';
  return `<div class="entry-progress"><span>${esc(level?'Liga '+level.name:e.name)}${limit}</span>
    <small>${label} · ${done}/${total}</small>${bar(label,done,total)}</div>`;
}

const medalName=['Sin medalla','Bronce','Plata','Oro'];
function savedOpen(s,e){
  if(e.id!=='club-open'||!openInProgress(s.welcome))return '';
  const step=s.welcome.step.at(-1);
  return `<button type="button" data-welcome="resume" data-livery="club-open" class="pit-event is-active"${s.run?' disabled':''}>
    ${poster(s,e)}${competitionCrest(e)}<span>${tag('Entrada pagada')}<strong>Club Open · ${step}/3</strong>
    <small>${s.run?'Termina primero la competición en curso':'Retomar la manga'}</small></span>${clubIcon('caret-right')}</button>`;
}

function eventsPage(league,chrono=false) {
  const s=league.state;
  const belongs=e=>(e.kind==='challenge')===chrono;
  const entries=activeEntries(league).filter(run=>belongs(league.event(run.eventId)));
  const paused=!chrono&&openInProgress(s.welcome);
  const rows=EVENTS.filter(e=>belongs(e)&&e.kind!=='duel'&&!(paused&&e.id==='club-open')&&!entries.some(run=>run.eventId===e.id)).map(e=>league.event(e.id));
  const groups=chrono?[
    ['Crono','Badlands R prestado',e=>e.chrono],
    ['Otros retos','Una vuelta contra el reloj',e=>!e.chrono]
  ]:[
    ['Copas','Gratis · Suma puntos',e=>e.kind==='cup'],
    ['Torneos','Clasifica gratis · Final de pago',e=>e.kind==='tournament']
  ];
  const best={};
  if(chrono)for(const r of Object.values(s.recordDetails)){
    if(r?.chrono&&Number.isFinite(r.time))best[r.chrono]=Math.min(best[r.chrono]??Infinity,r.time);
  }
  const tile=e=>{
    const saved=savedOpen(s,e);
    if(saved)return saved;
    const run=entryFor(league,e.id), locked=licenseTier(s)<e.tier;
    const detail=locked?'Licencia '+LICENSES[e.tier]:e.kind==='challenge'?medalName[s.medals[e.id]||0]+(best[e.id]?' · Marca '+best[e.id].toFixed(2)+' s':' · Oro en '+e.targets[2]+' s'):
      e.qualifiers?`${e.qualifiers.length} cortes · Final ${cost(e.fee)}`:`${e.tracks.length} mangas · ${cost(e.fee)}`;
    const category=e.kind==='challenge'?(e.chrono?'Coche de serie':e.loaner?carName(e.loaner):'Tu coche'):labelClass(e.category);
    const status=run&&(run.paid&&e.fee?'Entrada pagada':run.qualifying?'Corte gratis':cost(league.quote(e.id).fee));
    return `<button type="button" data-league-event="${e.id}" data-livery="${e.id}" class="pit-event${locked?' is-locked':''}${run?' is-active':''}">
      ${poster(s,e,run)}${e.league?crest(LEAGUES.find(level=>level.id===e.league)):competitionCrest(e)}
      ${run?`<span>${tag(stageName(e,run)+' · '+status)}${entryProgress(league,e)}</span>`:`<span>${tag(esc(category)+(e.prizes?' · 1.º '+cr(e.prizes[0])+' CR':''))}<strong>${esc(e.name)}</strong><small>${detail}</small></span>`}${clubIcon('caret-right')}</button>`;
  };
  return `<div class="pit-events">
    ${entries.length||paused?`<section class="active-entries">${heading('En curso',String(entries.length+Number(paused)))}${entries.map(run=>tile(league.event(run.eventId))).join('')}${paused?savedOpen(s,league.event('club-open')):''}</section>`:''}
    ${groups.map(([name,rule,accept])=>{
      const group=rows.filter(accept);
      return group.length?`<section>${heading(name,'<small>'+rule+'</small>')}${group.map(tile).join('')}</section>`:'';
    }).join('')}</div>`;
}

function detailHeader(label,close) {
  return `<header class="pit-detail">${btn(label,`data-league-back aria-label="${close}"`,false,'caret-right')}</header>`;
}

function eventDetail(e,league,tracks,ready) {
  const s=league.state,run=entryFor(league,e.id);
  const saved=savedOpen(s,e);
  if(saved)return saved;
  const qualifies=run ? run.qualifying : !!e.qualifiers;
  const list=qualifies?e.qualifiers:e.tracks;
  const names=list.map(id=>esc(tracks.find(t=>t.id===id)?.name||id));
  const price=league.quote(e.id).fee;
  const paid=run?.paid?(run.entryPaid??e.fee):0;
  const allowed=!!e.loaner || s.owned.some(id=>eligibleScore(s,byId(id),e.category));
  const locked=licenseTier(s)<e.tier || e.league&&!s.opened.includes(e.league);
  const short=s.credits<price;
  const enroll=separateEntry(league)&&!run;
  let choice=enroll?btn('Inscribirme · '+cost(price),`data-league-enroll="${e.id}" data-revision="${s.revision}" ${ready?'':'disabled'}`,true):
    btn(qualifies?'Clasificar gratis':price?'Ver salida · '+cost(price):run?(run.vehicleId?'Continuar competición':'Elegir coche'):'Entrar gratis',`data-league-launch="${e.id}" ${ready?'':'disabled'}`,true);
  if(!separateEntry(league)&&s.run&&!run&&!standaloneClock(e))choice=`<p>Ya tienes una competición en curso.</p>${btn('Volver a '+esc(league.event(s.run.eventId).name),'data-league-page="home"',true)}`;
  else if(locked)choice=`<p>${e.league?'Completa los requisitos de esta liga.':'Necesitas la licencia '+LICENSES[e.tier]+'.'}</p>${btn('Ver tu ruta','data-league-page="profile"',true)}`;
  else if(!allowed)choice=`<p>Necesitas un coche ${labelClass(e.category)}.</p>${btn('Buscar en el garaje','data-league-page="collection"',true)}`;
  else if(short)choice=`<p>${shortCredits(price-s.credits)} para inscribirte.</p>${btn('Ganar créditos gratis','data-league-quick',true)}`;
  return `<div class="pit-split"><section class="pit-block" data-livery="${e.id}">
    ${tag(run?stageName(e,run):e.kind==='challenge'?'Crono · '+(e.loaner?'Coche prestado':'Tu coche'):labelClass(e.category)+' · '+(e.loaner?'Coche prestado':'Rivales IA'))}
    <div class="event-cover">${poster(s,e,run)}${competitionCrest(e)}</div>
    ${run?entryProgress(league,e):`<h1>${esc(e.name)}</h1>`}
    <p>${e.kind==='duel'?'Ganas o pierdes '+cost(e.fee)+'. Si empatas recuperas la entrada.':e.qualifiers?e.qualifiers.length+' cortes gratis. Una entrada para las '+e.tracks.length+' mangas de la final.':e.kind==='cup'?e.tracks.length+' mangas gratis. Gana quien sume más puntos.':'Una vuelta. Bate el tiempo de cada medalla.'}</p>
    ${price||run?.paid&&e.fee?`<div class="pit-stakes">${pair(run?.paid?'Ya pagada':'Entrada ahora',run?.paid?cost(e.fee):cost(price))}${pair('Saldo después',short?'Insuficiente':cr(s.credits-price)+' CR')}</div>`:''}
    ${e.qualifiers && qualifies?`<p>Finales · Entrada ${cost(e.fee)}</p>`:''}
    ${e.kind==='cup'&&!s.cups[e.id]?.completions?'<p>+100 XP al completarla por primera vez</p>':''}
    ${paid?'<p class="pit-risk">Puedes salir y volver sin pagar otra vez.</p>':price?'<p class="pit-risk">Pagas al confirmar la salida.</p>':''}
    ${choice}
    ${run?btn(paid?'Retirarme · Pierdo '+cost(paid):'Cancelar participación',`data-league-retire="${e.id}" data-revision="${s.revision}"`):''}
  </section><aside class="pit-stack">
    <section class="pit-block">${heading(e.prizes?'Premios':'Objetivos')}
    ${e.kind==='challenge'?e.targets.map((seconds,i)=>`<div class="pit-between"><span>${medalName[i+1]}</span><b>${seconds} s</b></div>`).join(''):''}
    ${e.prizes?`<table><thead><tr><th>Puesto</th><th>Premio</th><th>Neto</th></tr></thead><tbody>${e.prizes.map((p,i)=>`<tr><td>${i+1}.º</td><td>${cr(p)} CR</td><td>${signed(p-e.fee)} CR</td></tr>`).join('')}</tbody></table>`:'<p>150 CR por medalla nueva y 50 CR por intento con medalla.</p>'}
    ${e.gift&&!s.owned.includes(e.gift)&&!s.claims['contract-'+e.gift]?`<p>Primer podio · Cartas para ${esc(carName(e.gift))}</p>`:''}
    ${run?.legacyRules?'<p>Conservas los premios originales de tu inscripción.</p>':''}
    </section><section class="pit-block">${heading(qualifies?'Clasificación':'Circuitos')}
    ${names.map((name,i)=>`<div class="pit-between"><span>${name}</span><b>${qualifies?e.targets[i]+' s':tracks.find(t=>t.id===list[i])?.pointToPoint?'Tramo':e.laps+(e.laps===1?' vuelta':' vueltas')}</b></div>`).join('')}
    ${e.loaner||e.stock?`<p>${esc(carName(e.loaner||e.stock))} · Préstamo de serie</p>`:''}
    </section></aside></div>`;
}

function vehicleCard(v,league,index,level) {
  const band=carBand(level);
  const foil=({'S+':'gold',S:'silver',A:'silver'})[band.name]||'pearl';
  const g=carGoal(league,v.id);
  const style=aura(league.state,v.id);
  const tagName=g.actionable?'article':'button';
  // Keep the inventory separate from the price, even when the action replaces the meter.
  const counter=g.missing?`${g.cards} / ${g.need} cartas`:modelCards(g.cards);
  const install=g.owned?g.name:'Desbloquear';
  const actionCost=g.owned?g.quote:modelCards(g.need);
  const state=g.actionable ? install+' · '+actionCost
    : !league.available(v.id)?'Liga '+g.source.name
    : g.gate?.remaining&&!g.missing?garageHint(g.gate)
    : !g.need?'Taller'
    : !g.missing&&g.blocked?'En competición'
    : !g.missing&&g.price>league.state.credits?shortCredits(g.price-league.state.credits)
    : '';
  const surface=g.owned||g.actionable
    ?`<prl-car-foil aria-hidden="true" data-tone="${band.color}" data-order="${index}"></prl-car-foil>`:'';
  return `<${tagName} ${g.actionable?'':'type="button"'} class="pit-car${g.actionable?' is-ready':''}" style="--shine-delay:${(index%8)*.45}s;--car-tone:${g.owned||g.actionable?carTone(level):'#000'}" data-league-car="${v.id}" ${g.actionable?'data-charge-full':''} data-foil="${foil}" aria-label="${esc(carName(v.id))} · ${scoreLabel(level)} · ${counter}${state?' · '+state:''}">
    <span class="pit-car-art"${g.owned||g.actionable?'':' data-locked'}>${surface}<b class="car-class">${band.name}</b><b class="car-rating">${level}</b>${style?'<em>Aura +'+style+' %</em>':''}${image(v.id,'',!g.owned&&!g.actionable)}</span>
    <strong>${esc(carName(v.id))}</strong>
    <small class="${g.missing?'card-progress':'pit-inventory'}">${garageIcon('card',18)}<span data-card-count>${g.missing?g.cards+'/'+g.need:counter}</span></small>
    ${g.need?carMeter('Cartas '+carName(v.id),g.cards,g.need):''}
    ${state&&!g.actionable?`<small class="pit-card-reason">${!league.available(v.id)?garageIcon('lock',13):''}${state}</small>`:''}
    ${g.actionable?`<button type="button" class="pit-inspect" aria-label="Ver ${esc(carName(v.id))} en el taller · ${modelCards(g.cards)}"></button>
      <button type="button" class="pit-collect" aria-label="${install} · ${actionCost}" data-economy-${g.owned?'upgrade':'unlock'}="${v.id}">
      <span>${install}</span><em>${g.owned&&!g.price?'Gratis':partPrice(g.need,g.price,16)}</em></button>`:''}
  </${tagName}>`;
}
import {garageClass,garageSections} from './garage-order.js';

// Match the shear and parallel hairpin of PRL. Only the material changes
// between classes. Stretch the racing line to leave space for the count.
const shelfLivery=`<svg class="pit-livery" aria-hidden="true" viewBox="0 0 400 60" preserveAspectRatio="none">
  <g transform="skewX(-20)">
    <path opacity=".11" d="M121 0H241L147 60H88Z M340 0H354V60H340Z M359 0H365V60H359Z"/>
    <path opacity=".35" d="M20 0H33V13H20ZM33 13H46V26H33ZM20 26H33V39H20ZM7 39H20V52H7Z"/>
    <path opacity=".14" d="M46 0H59V13H46ZM59 13H72V26H59ZM46 26H59V39H46ZM33 39H46V52H33ZM20 52H33V65H20Z"/>
    <path opacity=".28" d="M314 5H326V17H314ZM302 17H314V29H302ZM290 29H302V41H290ZM278 41H290V53H278ZM278 17H290V29H278ZM302 41H314V53H302ZM290 53H302V65H290Z"/>
    <g fill="none">
      <path d="M82 63H150Q177 63 192 33Q206 5 231 5H263C295 5 295 48 263 48H237Q219 48 210 70" stroke="currentColor" stroke-width="10" opacity=".62"/>
      <path d="M63 51H150Q170 51 180 29Q197-8 231-8H263C312-8 312 61 263 61H236" stroke="#fff" stroke-width="8" opacity=".21"/>
      <path d="M24 58H151Q174 58 186 31Q202-2 231-2H263C303-2 303 54 263 54H237Q225 54 218 68" stroke="#fff" stroke-width="1.5" opacity=".56"/>
    </g>
  </g>
</svg>`;

function garageGroup({name,cars},league,favorites,folds,points){
  // Favorites still count toward their original category totals.
  const groupId=name.replaceAll(' ','-');
  const members=name==='Favoritos'||name==='Mis coches'?cars:VEHICLES.filter(v=>garageClass(v)===name);
  const count=members.filter(v=>league.owns(v.id)).length;
  const due=members.filter(v=>!league.owns(v.id)&&carGoal(league,v.id).actionable).length;
  const closed=folds.has(name);
  return `<section class="pit-group" data-pit-group="${name}">
    <h2 class="pit-group-title"><button type="button" class="pit-fold" data-pit-fold="${name}" aria-expanded="${!closed}" aria-controls="garage-${groupId}">
      ${shelfLivery}<span class="pit-label">${({Standard:'Estándar',Sports:'Deportivos',Offroad:'Todoterreno',Supersports:'Superdeportivos'})[name]||name}</span>
      ${due?`<span class="pit-due">${due} con cartas</span>`:''}
      <span class="pit-total" aria-label="${count} de ${members.length} desbloqueados">${count} <i>/ ${members.length}</i></span>
      ${clubIcon('caret-right')}
    </button></h2>
    <div class="pit-grid" id="garage-${groupId}"${closed?' hidden':''}>${cars.map((v,i)=>`<div class="pit-entry">
      ${vehicleCard(v,league,i,points.get(v))}
      <button type="button" class="pit-star" aria-label="Favorito · ${esc(v.name)}" aria-pressed="${favorites.has(v.id)}" data-pit-favorite="${v.id}">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 3.06 6.52 7.17.97-5.25 5.05L18.3 22 12 18.44 5.7 22l1.32-7.46L1.77 9.5l7.17-.97Z"/></svg>
      </button>
    </div>`).join('')}</div>
  </section>`;
}
function garage(league,favorites,folds) {
  const points=new Map(VEHICLES.map(v=>[v,garageScore(league.state,v)]));
  const s=league.state;
  const pool=VEHICLES.filter(v=>league.available(v.id)), box=pool[s.boxIndex%pool.length];
  const extras=Object.keys(packExtras).filter(k=>s.packItems?.[k]===true);
  return `<div class="pit-heading"><h1>Garaje</h1>${tag(s.owned.length+' / '+VEHICLES.length+' coches')}</div>
    ${extras.length?`<div class="garage-drops"><small>Disponibles en Customizar</small>
      ${extras.map(k=>`<span data-pack-part="${k}">${packExtras[k]}</span>`).join('')}</div>`:''}
    <div class="pit-garage">
    <section>
      <div class="pit-groups">${garageSections(VEHICLES,league,favorites,{ownedFirst:true,score:v=>points.get(v)}).map(s=>garageGroup(s,league,favorites,folds,points)).join('')}</div>
      <details class="pit-info pit-paddock"><summary>Caja de paddock · ${s.validFinishes%5} / 5</summary>
      <small>${!s.claims.firstContract?'Primera carrera gratis · +6 cartas':'Carrera gratis · +2 cartas'}</small>
      <div class="pit-box"><span class="pit-box-icon">${clubIcon('garage')}</span>
        <div><span class="pit-between"><b>Caja de paddock</b><b>${s.validFinishes%5} / 5</b></span>
        ${bar('Progreso de caja de paddock',s.validFinishes%5,5)}
        <small>${!usefulCardsLeft(s,box.id)?'+4 cartas al completar la caja':'+4 cartas de '+esc(carName(box.id))} · Cada 5 finales</small></div></div>
      </details>
    </section></div>`;
}
function carDetail(v,league) {
  const s=league.state,id=v.id,g=carGoal(league,id);
  const {owned,n,need,price,cards,missing,blocked,actionable,source}=g;
  const has=league.available(id), focused=id===s.focus;
  let prompt='',action='';
  const workshop=btn('Taller',`data-league-inspect="${id}" aria-label="${owned?'Personalizar en garaje':'Ver en taller'}"`,false,'wrench');
  if(actionable)action=owned?btn(`Ver ${g.name} · ${g.quote}`,`data-economy-upgrade="${id}"`,true):btn('Desbloquear coche · Gratis',`data-economy-unlock="${id}"`,true);
  else if(owned&&n===5){
    prompt='Has abierto las cuatro familias. Tienes '+cards+' cartas de este modelo para el taller.';
    action=btn('Carrera gratis con este coche',`data-league-quick data-pit-drive="${id}"`,true);
  }else if(!has){
    prompt=`Abre la liga ${esc(source.name)} para ganar sus cartas.`;
    action=btn('Ver requisitos de liga',`data-league-page="profile" data-pit-league="${source.id}"`,true);
  }else if(g.gate?.remaining&&!missing){
    prompt='Cartas completas. '+garageHint(g.gate)+' con premio para el siguiente coche.';
    action=btn('Seguir compitiendo','data-league-page="home"',true);
  }else if(missing){
    const bonus=focused&&id==='borough'&&!s.claims.firstContract;
    const hint='Gana '+(bonus?6:2)+' en la próxima carrera gratis.';
    prompt=`${missing===1?'Te falta 1 carta':'Te faltan '+missing+' cartas'}. ${hint}`;
    action=btn(focused?'Correr para conseguir cartas':'Correr por cartas',`data-league-quick data-earn-cards="${id}"${owned?' data-pit-drive="'+id+'"':''}`,true);
  }else if(blocked){
    prompt='Termina la competición antes de mejorar este coche.';
    action=btn('Continuar competición','data-league-page="home"',true);
  }else{
    prompt=`${shortCredits(price-s.credits)} para mejorar.`;
    action=btn('Carrera gratis · ganar CR',`data-league-quick data-pit-drive="${id}"`,true);
  }
  return `<div class="pit-split">
    <section class="pit-car-view"${owned?'':' data-locked'}>
      ${workshop}
      ${tag(scoreLabel(garageScore(s,v))+' · '+(owned?'En tu garaje':'Liga '+source.name))}${image(id)}
      <h1>${esc(carName(v.id))}</h1>
    </section>
    <section class="pit-block">
      ${heading(owned?(need?g.name:'Piezas de rendimiento'):'Desbloqueo gratis','')}
      ${owned&&need?`<p>${['Motor · Aceleración +1,5 %','Transmisión · Fuerza de motor +0,5 %','Diferencial · Agarre +1,5 %','Suspensión · Respuesta +1,5 %'][n-1]}</p>`:''}
      ${need?`<div class="pit-between"><span>Cartas</span><b>${Math.min(cards,need)} / ${need}</b></div>${bar('Cartas para '+esc(carName(v.id)),cards,need)}`:''}
      ${need&&cards>need?`<p>Conservas ${cards-need} cartas para mejoras.</p>`:''}
      ${g.gate?.remaining?`<div class="pit-between"><span>Carreras con premio</span><b>${g.gate.count} / ${g.gate.goal}</b></div>${bar('Carreras',g.gate.count,g.gate.goal)}`:''}
      ${price?`<div class="pit-stakes">${pair(g.name,g.quote)}${pair('Saldo después',s.credits>=price?cr(s.credits-price)+' CR':'Saldo insuficiente')}</div>`:''}
      ${prompt?`<p role="status">${prompt}</p>`:''}
      ${action}
      ${owned&&need&&!action.includes('data-league-quick')?btn('Carrera gratis con este coche',`data-league-quick data-pit-drive="${id}"`,false,'flag-checkered'):''}
    </section></div>`;
}

function roadCard(league,l,mission) {
  const s=league.state,prev=LEAGUES[l.index-1],open=s.opened.includes(l.id);
  const mastery=prev?s.mastery[prev.id]||0:0;
  const collection=s.owned.length>=l.owned,expert=!prev||mastery>=l.previousMastery;
  const license=licenseTier(s)>=l.tier, car=s.owned.some(id=>eligibleScore(s,byId(id),l.category));
  const check=(ok,name,value)=>`<div class="pit-criterion${ok?' good':''}">${clubIcon(ok?'check':'info')}<span>${name}</span><b>${value}</b></div>`;
  // A locked destination describes its gates. Only the immediate destination
  // can recommend an action, using the same live mission as the home screen.
  const guided=l===mission.next||(!mission.next&&l===mission.level);
  let action;
  if(guided){
    const step=mission.kind==='duel'?'Duelo en '+mission.level.name:mission.title;
    const help=mission.kind==='duel'?'Entrada '+cost(mission.fee)+' · '+mission.why:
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
    <div class="pit-road-title">${leagueArt(l)}${crest(l,!open)}<div>${tag(open?'Abierta · Entrada '+cost(l.fee):guided?'Próximo ascenso':'Bloqueada')}<h2>${l.name}</h2><small>${leagueLabel(l)}</small></div></div>
    <div class="league-prize"><span>${s.claims['trophy-'+l.id]?'Trofeo recogido':'Premio a los '+l.masteryCap+' puntos'}</span><b>${s.claims['trophy-'+l.id]?'✓':esc(awardName(trophyPrize(s,l)))}</b></div>
    ${s.welcome?'':check(collection,'Coches',s.owned.length+' / '+l.owned)}
    ${prev?check(expert,'Dominio '+prev.name,mastery+' / '+l.previousMastery):''}
    ${check(license,'Licencia',LICENSES[l.tier])}
    ${check(car||s.welcome,'Coche '+labelClass(l.category),car?'Disponible':s.welcome?'Préstamo de serie':'Pendiente')}
    ${action}
  </section>`;
}

const deliveryButton=s=>s.welcome&&s.owned.includes(s.welcome.starter)?
  btn('Revive la entrega','data-replay-starter aria-haspopup="dialog"',false,'camera'):'';
const resetButton=()=>btn('Reiniciar progreso','data-reset-progress aria-haspopup="dialog"',false,'arrow-clockwise');
export function progressPrompt(s,confirm){
  const cars=s.owned.length,races=s.stats.races;
  const stats=`<div class="reset-totals"><span><b>${cars}</b>${cars===1?'coche':'coches'}</span>
    <span><b>${races}</b>${races===1?'carrera':'carreras'}</span><span><b>${cr(s.credits)}</b>CR</span></div>`;
  if(!confirm)return `<span class="pilot-kicker">Perfil de piloto</span><h2 id="pilot-title">${esc(s.name)}</h2>
    ${stats}<div class="reset-actions">${deliveryButton(s)}${resetButton()}</div>`;
  return `<span class="pilot-kicker">Partida local de ${esc(s.name)}</span>
    <h2 id="pilot-title">¿Reiniciar progreso?</h2>${stats}
    <div id="reset-description">
      <p>Volverás a elegir coche en el primer duelo. Se borrarán de este dispositivo tus coches, mejoras, cartas, monedas, ligas, pase, marcas y fantasmas.</p>
      <p>Conservarás tu nombre, equipo, ajustes, circuitos creados y perfil en línea.</p>
      <strong>Esta acción no se puede deshacer.</strong>
    </div>
    <div class="reset-actions"><button type="button" data-confirm-reset>Sí, reiniciar</button></div>`;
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
    <div class="prl-name">
      <h1><button type="button" data-edit-driver aria-expanded="false" aria-controls="driver-name-form">
        <span>${esc(s.name)}</span><span>Editar nombre</span>
      </button></h1>
      ${tag('Licencia '+LICENSES[tier])}
    </div>
    <form data-league-name id="driver-name-form" hidden>
      <label>Nombre de piloto<input name="driver" maxlength="20" value="${esc(s.name)}" autocomplete="nickname" enterkeyhint="done" required pattern=".*\\S.*" title="Escribe un nombre de piloto"></label>
      <button type="button" data-cancel-driver class="pit-btn">Cancelar</button>
      <button type="submit" class="pit-btn pit-go">Guardar</button>
    </form>
    ${rankCard(s)}
    ${teamPicker()}
    <div class="pit-stakes">${pair('Carreras',s.stats.races)}${pair('Victorias',s.stats.wins)}${pair('Experiencia',s.xp+' XP')}</div>
    ${s.firstWeek?.best?`<div class="pit-stakes">${pair('NOVA.7 · '+(s.firstWeek.gold?'Oro':'Plata'),lapLabel(s.firstWeek.best))}${s.run?'':btn('Revancha','data-week-action="final"',false,'flag-checkered')}</div>`:''}
    ${deliveryButton(s)}
    ${league.storage?.testMode?'<p>Sal del perfil de prueba para reiniciar tu partida.</p>':league.saved&&!league.readOnly?resetButton():''}
    ${targetXP ? `<section class="pit-block">
      ${heading('Licencia '+LICENSES[tier+1],tag(s.xp+' / '+targetXP+' XP'))}
      ${bar('Experiencia de licencia',s.xp,targetXP)}
      <p>${s.cups[cup.id]?.podium?'Podio conseguido':'Sube al podio'} · ${esc(cup.name)}</p>
      ${s.cups[cup.id]?.podium?btn('Ganar XP gratis','data-league-quick'):btn('Ver copa',`data-league-event="${cup.id}"`)}
    </section>` : '<p>Licencia máxima conseguida</p>'}
    <details class="pit-settings-sheet"><summary>Perfil y recompensas</summary>
      <label>Animación de premios<select data-economy-animations><option value="true" ${s.animations?'selected':''}>Activada</option><option value="false" ${s.animations?'':'selected'}>Reducida</option></select></label>
      ${btn('Exportar progreso de ligas IA','data-economy-export')}
      <h3>Últimos movimientos</h3>
      ${s.ledger.slice(-8).reverse().map(r=>`<p>${esc(r.type==='pass'?'Season Pass':r.type==='pack'?(r.pack?r.pack:'Pack diario'):r.type==='daily'?'Premio diario':r.type==='trophy'?'Trofeo de liga':r.type==='vehicle_unlocked'?'Nuevo · '+carName(r.gift):r.type==='workshop'?'Taller · '+carName(r.vehicleId):r.type==='vehicle_upgraded'?'Mejora · '+carName(r.vehicleId):eventById(r.eventId)?.name||'Carrera libre')}${r.credits||!r.gems?' · '+signed(r.credits)+' CR':''}${r.gems?' · '+signed(r.gems)+' gemas':''}${r.cards?.length?' · '+r.cards.reduce((n,c)=>n+c.count,0)+' cartas':''}</p>`).join('')||'<p>Tu primer premio aparecerá aquí.</p>'}
    </details>
  </section></div>`;
}

function rankings(league,tracks,metric,trackFilter) {
  const s=league.state;
  const tabs=[['xp','XP'],['times','Tiempos'],['cups','Copas'],['collection','Coches']];
  let body='';
  if(metric==='times'){
    const rows=Object.values(s.recordDetails).filter(r=>r&&tracks.some(t=>t.id===r.trackId)&&(trackFilter==='all'||r.trackId===trackFilter))
      .sort((a,b)=>a.trackId.localeCompare(b.trackId)||a.time-b.time);
    body=`<label>Circuito<select data-ranking-track><option value="all">Todos los circuitos</option>${tracks.map(t=>`<option value="${esc(t.id)}" ${trackFilter===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
      ${rows.map(r=>`<div class="pit-between"><span>${esc(tracks.find(t=>t.id===r.trackId)?.name||r.trackId)}<small>${esc(carName(r.vehicleId))} · N${r.level}</small></span><b>${r.time.toFixed(3)} s</b></div>`).join('')||'<p>Aún no tienes tiempos aquí.</p>'}${btn('Elegir circuito','data-league-practice')}`;
  }else if(metric==='cups'){
    body=Object.entries(s.cups).map(([id,c])=>`<p>${esc(eventById(id)?.name||id)} · Mejor puesto ${c.bestRank}.º · ${c.completions} finales</p>`).join('')||'<p>Completa tu primera copa para guardar tu puesto.</p>';
    body+=btn('Elegir copa','data-league-page="events"');
  }else if(metric==='collection'){
    body=`<h2>${s.owned.length} / ${VEHICLES.length} coches</h2>${bar('Coches',s.owned.length,VEHICLES.length)}<p>${Object.values(s.levels).filter(n=>n===5).length} con taller completo</p>${btn('Ver garaje','data-league-page="collection"')}`;
  }else body=`<div class="pit-driver"><span data-current-team>${teamMark()}</span><div>${tag(esc(s.name))}<h2>${s.xp} XP</h2></div></div><p>${s.stats.races?`${s.stats.races} carreras · ${s.stats.wins} victorias`:'Termina tu primera carrera gratis para sumar XP y guardar tu marca.'}</p>${freeCard(s)}`;
  return `<div class="pit-records">${heading('Tus marcas',tag('IA · Local'))}
    <div class="pit-tabs" role="group" aria-label="Categoría de clasificación">${tabs.map(([id,label])=>`<button type="button" data-ranking-metric="${id}" aria-pressed="${metric===id}">${label}</button>`).join('')}</div>
    <section class="pit-block">${body}</section></div>`;
}

export function renderLeague({league,page='home',tracks=[],ready=true,selection=null,message='',rankingMetric='xp',rankingTrack='all',favorites=new Set(),folds=new Set(),roadId=null,journey={},flat=false}) {
  const s=league.state, car=selection?.startsWith('car:') && byId(selection.slice(4));
  const e=selection&&!car ? league.event(selection):null;
  const content=car?carDetail(car,league):e?eventDetail(e,league,tracks,ready)
    :page==='collection'?garage(league,favorites,folds)
    :page==='chrono'?eventsPage(league,true)
    :page==='events'?eventsPage(league)
    :page==='rankings'?rankings(league,tracks,rankingMetric,rankingTrack)
    :page==='profile'?profile(league,roadId,journey):duel(league,ready,tracks);
  const garageActive=page==='collection'||!!car;
  const status=!league.saved?`<p class="pit-alert" role="status">Solo esta sesión. ${esc(league.error||'Exporta el progreso en Perfil y recompensas.')}</p>`:'';
  return `<section id="playground-form" class="pit-hub" data-pit-page="${page}" aria-label="${garageActive?'Garaje':'Ligas IA'}">
    ${header(league,page,car||e)}
    ${status}${message?`<p class="pit-alert" role="status">${esc(message)}</p>`:''}
    ${content}
    <details class="pit-info"><summary>Cómo funciona el progreso</summary>
      <p>Créditos, cartas, licencias y mejoras pertenecen a las carreras IA.</p>
      <p>En Crono de rally conduces un Badlands R prestado de serie. Las mejoras no cambian el contrarreloj.</p>
      <p>Una carrera gratis te da dos cartas para el coche indicado. Cada cinco finales con premio recibes cuatro cartas extra. Ganas dominio en los duelos.</p>
    <p class="pit-local">${flat?'Vista 2D · ':''}${league.saved?'Progreso en este dispositivo':'Solo esta sesión'}</p>
    </details>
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

function workshopAward(g,shop){
  const model=esc(carName(g.id));
  const balance=g.cards+(g.cards===1?' acumulada':' acumuladas');
  return `<section class="pit-award">
    <img class="prize-model" src="${esc(factoryImage(g.id))}" alt="">
    <div><b>${model}</b><strong class="celebration-card-count">+${modelCards(g.count)}</strong></div>
    <div class="award-balance">${carMeter('Cartas de '+carName(g.id),g.cards,g.need,g.cards-g.count)}<span>${balance}</span></div>
    <button type="button" data-week-shop="${esc(g.id)}" aria-label="${esc(shop.label)} · Vista previa de ${esc(g.name)} para ${model} · Instalar cuesta ${esc(g.quote)}">
      <span><small>Vista previa</small><strong>${esc(g.name)}</strong></span>
      ${partPrice(g.need,g.price)}${clubIcon('caret-right')}
    </button>
  </section>`;
}

export function finishPrize(league,r,shop=null) {
  if(r.final){
    const {won,best,debut,time,previous}=r.final;
    const diff=againstDebut(debut,time);
    const title=won?'¡Oro en el oasis!':previous?'Revancha completada':'¡Plata en el oasis!';
    const body='<strong>Mejor vuelta · '+lapLabel(best)+'</strong>'+(diff?'<p>'+diff+'</p>':'')+
      '<p>'+(won?'Has vencido a NOVA.7.':r.final.gold?'Conservas el oro.':'Vence a NOVA.7 para ganar el oro.')+'</p>';
    return {title,body,next:null,action:'Ver mi ruta',shopInCard:false};
  }
  const e=league.event(r.eventId), s=league.state;
  const cards=awardTotals(r.cards);
  const targets=cards.filter(c=>c.id&&byId(c.id)).map(c=>({...c,...carGoal(league,c.id)}));
  const preview=shop&&targets.find(g=>g.id===shop.car&&g.count>0&&g.owned&&g.actionable&&
    g.price===shop.cost&&g.need===shop.cards);
  const pick=preview||targets.find(g=>g.actionable&&!g.owned)||targets.find(g=>g.actionable)||targets[0];
  const tie=e?.kind==='duel'&&r.finished&&r.rank===null;
  const title=r.license?'Licencia '+r.license:tie?'Empate':e?.kind==='challenge'?(r.medal?'Reto superado':'Inténtalo de nuevo')
    :r.rank===1?'¡Victoria!':r.rank?'Puesto '+r.rank+'.º':r.position===1?'¡Victoria!':'Puesto '+r.position+'.º';
  const ordered=preview?[preview,...targets.filter(g=>g!==preview)]:targets;
  const progress=ordered.map(g=>{
    if(g===preview)return workshopAward(g,shop);
    const how=g.actionable?(g.owned?g.name+' · '+g.quote:'Desbloqueo gratis')
      :g.missing?('Faltan '+g.missing+(g.missing===1?' carta':' cartas'))
      :g.gate?.remaining?garageHint(g.gate)
      :g.blocked?'En competición':!g.need?'Cartas para el taller':shortCredits(g.price-s.credits);
    return `<section class="pit-award">
      <img class="prize-model" src="${esc(factoryImage(g.id))}" alt="">
      <div><b>${esc(carName(g.id))}</b><strong class="celebration-card-count">+${g.count} cartas</strong></div>
      ${g.need?carMeter('Cartas de '+carName(g.id),g.cards,g.need,g.cards-g.count):''}
      <div><span>${how}</span><b>${g.need?Math.min(g.cards,g.need)+' / '+g.need:''}</b></div>
      ${g.need&&g.cards>g.need?`<small>${g.cards-g.need} cartas más para mejoras</small>`:''}
    </section>`;
  }).join('');
  const unlocked=LEAGUES.filter(l=>r.leagues?.includes(l.id));
  const chips=`<div class="pit-prize-stats">
    <strong class="celebration-net">${signed(r.net??r.credits)} CR</strong>
    ${r.xp?'<b>+'+r.xp+' XP</b>':''}${r.mastery?'<b>+'+r.mastery+' dominio</b>':''}
  </div>`;
  const body=`${chips}${promotion(s,r)}
    ${r.auraBonus?'<p>Incluye +'+r.auraBonus+' CR de aura</p>':''}
    ${r.entry?'<p>Premio '+cr(r.credits)+' CR · Entrada −'+cr(r.entry)+' CR</p>':''}
    ${r.record?'<p>Récord personal · '+r.record.time.toFixed(2)+' s</p>':''}
    ${unlocked.map(l=>'<p>Liga '+esc(l.name)+' abierta</p>').join('')}
    ${progress}
    ${cards.filter(c=>!c.id).map(c=>'<p>+'+c.count+' cartas en reserva · '+esc(c.reserve)+'</p>').join('')}`;
  const next=pick?.actionable?pick.id:null;
  const fee=e?league.quote(e.id).fee:0;
  const action=next?(pick.owned?'Ver '+pick.name:'Ver desbloqueo')
    :!e?'Otra carrera gratis':s.run?.eventId===e.id?'Siguiente manga'
    :fee?(fee>s.credits?'Ver ligas':'Ver salida · '+cost(fee)):'Volver a competir';
  return {title,body,next,action,shopInCard:!!preview};
}
