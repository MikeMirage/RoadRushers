import {seasonProgress} from './season.js';
import {weekRace} from './first-week.js';
import {driverRank,rankIcon} from './driver-rank.js';
import {teamMark} from './team-liveries.js';
import {duelShot,leagueCrest} from './league-art.js';
import {workshopThumb} from './workshop-thumbs.js';
import {clubIcon} from './club-ui.js';
import {formatTime} from './physics.js';
import {garageIcon} from './garage-icons.js';
import {emblem} from './club-motion.js';
import {renderWeekRoute} from './week-route-ui.js';
import {awardName,modelName,driverPlan,starterMotor} from './driver-journey.js';
import {LEAGUES,LICENSES,licenseTier,duelTrack} from './league.js';
import {eligibleScore,rangeLabel,garageScore} from './vehicle-regulations.js';
import {scoreLabel,carBand} from './car-progression.js';
import {trophyPrize} from './club-calendar.js';
import {VEHICLES} from './game-catalog.js';
import {racePosterInfo} from './circuit-preview.js';
import {playerCourses} from './course-roster.js';
import {FINISH_CARDS,DUEL_MASTERY,usefulCardsLeft} from './economy-config.js';

const base=import.meta.env?.BASE_URL??'/';
const art=file=>base+'assets/prl/'+file;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const car=id=>`<span class="pilot-mini"><img data-league-thumbnail="${esc(id)}" src="${esc(workshopThumb(id,'meta'))}" alt=""><span hidden>${emblem('garage',42)}</span></span>`;
const line=(title,value,total)=>`<progress aria-label="${esc(title)}" value="${Math.min(value,total)}" max="${total}"></progress>`;
const meter=(title,value,total)=>`<div class="pilot-progress"><div><b>${esc(title)}</b><span>${value} / ${total}</span></div>${line(title,value,total)}</div>`;
const rewardIcon=p=>p.gift?'garage':p.cards?'card':'coin';
const rewardLabel=p=>p.gift?'Coche':p.cards?'×'+p.cards:p.credits;
const badge=label=>`<span class="pilot-kicker">${esc(label)}</span>`;
const launch=(label,attrs)=>`<button type="button" class="pilot-launch" ${attrs}>${esc(label)}${clubIcon('arrow-right')}</button>`;

export function routeSummary(league,m){
  const s=league.state;
  if(!m.next)return 'Última liga · '+m.points+' / '+m.level.masteryCap+' de dominio';
  if(s.welcome)return [m.points+' / '+m.next.previousMastery+' dominio',
    licenseTier(s)<m.next.tier?'Licencia '+LICENSES[m.next.tier]:''].filter(Boolean).join(' · ');
  const qualifies=s.owned.some(id=>eligibleScore(s,VEHICLES.find(c=>c.id===id),m.next.category));
  return [s.owned.length+' / '+m.next.owned+' coches',m.points+' / '+m.next.previousMastery+' dominio',
    licenseTier(s)<m.next.tier?'Licencia '+LICENSES[m.next.tier]:'',!qualifies?'Coche '+rangeLabel(m.next.category):''].filter(Boolean).join(' · ');
}

export function motorCard(league,{primary=false,showMeter=true}={}){
  const motor=starterMotor(league);
  if(!motor)return '';
  const {kind,cards,need,cost}=motor;
  const prompt={
    target:'Consigue cartas para el Badlands R en una carrera gratis.',
    collect:'Suma cartas al terminar. Puedes conducir tu nuevo coche mientras mejoras el Badlands.',
    fund:'Te faltan '+(cost-league.state.credits)+' CR. Termina una carrera gratis.',
    upgrade:'Motor N2 · +1,5 % de aceleración. Cuesta '+cost+' CR y '+need+' cartas.'
  }[kind];
  const action=primary?launch:secondary;
  const button=kind==='target'?action('Correr por cartas','data-motor-target data-training'):
    kind==='upgrade'?action('Ver mejora · '+cost+' CR','data-motor-detail'):
    action('Correr gratis','data-free-drive="borough"');
  return `<section class="pilot-motor">${showMeter?meter('Badlands R · Motor N2',cards,need):''}
    <p>${prompt}</p>${button}</section>`;
}

function milestone(league,m){
  const {trophy,level,next}=m;
  if(m.garage&&['duel','quick','event','week'].includes(m.kind)){
    const {target}=m;
    return `<button type="button" data-league-page="collection" class="pilot-next pilot-target">${emblem('garage',46)}<div>
      ${badge('Coche '+(league.state.owned.length+1)+' · Garaje')}
      ${target?meter(modelName(target.id)+' · Cartas',target.count,target.need):''}
      <small>${target&&!target.missing?'Cartas completas':'Ver modelos y cartas'}</small>
    </div></button>`;
  }
  if(m.target&&['duel','quick','week'].includes(m.kind)){
    const {id,count,need,finishes}=m.target;
    return `<div class="pilot-next pilot-target">${car(id)}<div>
      ${badge(league.state.owned.length===1?'Tu segundo coche':'Objetivo de garaje')}
      ${meter(modelName(id),count,need)}
      <small>+${FINISH_CARDS} cartas · ${finishes===1?'Última carrera':finishes+' carreras o menos'}</small>
    </div></div>`;
  }
  if(m.second)return `<div class="pilot-next">${leagueCrest(level)}<div>${badge('Colección')}<strong>Tu segundo coche</strong><small>Se usarán ${m.target.need} cartas de ${esc(m.title)}. Conservas tus CR.</small></div></div>`;
  if(m.kind==='school')return `<div class="pilot-next">${car('borough')}<div>${badge('Primer objetivo')}<strong>Gana el ${esc(modelName('borough'))}</strong><small>Termina 3 carreras en cualquier puesto.</small></div></div>`;
  if(m.kind==='collect')return `<div class="pilot-next">${emblem('cup',52)}<div>${badge('A continuación')}<strong>${esc(m.then)}</strong><small>${m.level.index?'Suma coches para ascender.':'Compite contra un rival y gana dominio.'}</small></div></div>`;
  if(m.kind==='unlock'||m.kind==='target')return `<div class="pilot-next">${car(m.car)}<div>${badge(m.then||'En tu garaje')}<strong>${m.kind==='unlock'?'Listo para conducir':m.kind==='target'?'Consigue sus cartas':modelName(m.car)}</strong><small>${'Recoge tus premios en el garaje.'}</small></div></div>`;
  if(m.kind==='duel'&&!trophy.claimed)return `<div class="pilot-next">${trophy.gift?car(trophy.gift):emblem('cup',56)}<div>${badge(m.then)}<strong>${awardName(trophy)}</strong><small>Premio de la liga ${level.name}</small></div></div>`;
  return `<div class="pilot-next">${emblem('cup',54)}<div>${badge(next?'Próxima liga':'Tu trayectoria')}<strong>${m.destination}</strong><small>${routeSummary(league,m)}</small></div></div>`;
}

export function driverHeader(league,{wallet}={}){
  const s=league.state,{invitation,canClaim}=league.calendar();
  const hasInvitation=s.validFinishes>0&&!invitation.completed;
  const tier=licenseTier(s),{rank,next,progress}=driverRank(s.xp);
  return `<header class="journey-header driver-strip">
      <button type="button" class="driver-pass" data-open-driver data-league-page="profile"
        aria-label="Perfil de ${esc(s.name)}. ${rank.title}. Licencia ${LICENSES[tier]}, ${s.xp} XP. Ver progreso">
        <span data-current-team>${teamMark()}</span>
        ${rankIcon(rank)}
        <span class="prl-id" style="--metal:${rank.tint}"><b>${esc(s.name)}</b><small>${rank.title}</small>
          ${next?line('Progreso hacia '+next.title,progress,100):''}
        </span>
      </button>
      <span class="pilot-balances"><span class="pilot-wallet" data-economy-wallet>${emblem('coin',20)}${s.testBalance!=null?'∞ CR':wallet===undefined?'<span data-credit-balance>'+s.credits+' CR</span>':'<span data-prize-wallet>'+wallet+' CR</span>'}</span>
        <span class="pilot-gems"><i class="lilac-gem" aria-hidden="true"></i><span><span data-gem-balance>${s.gems}</span> G</span></span>
      </span>
      <button type="button" class="pilot-gift" data-pilot-today aria-label="${canClaim?'Recoger premio diario':hasInvitation?'Ver invitación de hoy':'Ver premios diarios'}">
        ${emblem(canClaim?'gift':'invite',30)}<span>Hoy</span>${canClaim||hasInvitation&&!invitation.seen?'<i></i>':''}</button>
      <button type="button" class="journey-settings" data-play-action="preferences" aria-label="Abrir ajustes">${clubIcon('gear-six')}</button>
    </header>`;
}

function careerFeed(league){
  const {canClaim,reward,index,invitation}=league.calendar();
  const pass=seasonProgress(league.state,league.today());
  const tile=(label,cover,route,note,progress='')=>`<button type="button" class="career-mode" ${route}>
    <img alt="" src="${art('crests/'+cover+'.webp')}"><strong>${label}</strong>
    <small>${note}</small>${progress||clubIcon('arrow-right')}</button>`;
  const series=(label,cover,kind,route)=>{
    const run=activeEntries(league).find(r=>league.event(r.eventId)?.kind===kind);
    const e=run&&league.event(run.eventId);
    const total=e&&(run.qualifying?e.qualifiers:e.tracks).length;
    return tile(label,cover,`data-league-page="${route}"`,
      run?(run.qualifying?'Corte ':'Manga ')+(run.stage+1)+'/'+total:kind==='cup'?'Por puntos':'Eliminatorias',
      run?line('Etapas completadas',run.stage,total):'');
  };
  const bonus=`<button type="button" class="career-bonus" data-pilot-today>
    ${emblem(canClaim?'gift':'check',36)}<span><b>Bono diario</b>
    <span class="career-stamps" aria-label="Día ${index+1} de 7">${Array.from({length:7},(_,i)=>`<i class="${i<index||!canClaim&&i===index?'done':i===index?'today':''}"></i>`).join('')}</span></span>
    <strong>${canClaim?esc(awardName(reward)):'Recogido'}</strong>${clubIcon('caret-right')}</button>`;
  const passCard=`<button type="button" class="career-season" data-journey-nav="pass">
    <img alt="" src="${art('pass/neun.webp')}"><span><b>Pase de temporada</b>
    <small>${pass.progress} / ${pass.max} carreras</small>${line('Progreso del pase',pass.progress,pass.max)}</span>
    <strong>${pass.due.length?'Recoger · '+pass.due.length:'Turbo'}</strong>${clubIcon('caret-right')}</button>`;
  return `<nav class="career-choices" aria-label="Pruebas de Carrera">
    ${tile('Diarias','challenge-tokyo','data-journey-nav="daily"',invitation.completed?'Completada':'+'+invitation.bonus+' CR',invitation.completed?clubIcon('check'):'')}
    ${series('Copas','cup-club','cup','cups')}
    ${series('Torneos','tournament-pyrenees','tournament','tournaments')}
    </nav>${pass.due.length?passCard+bonus:bonus+passCard}`;
}

export function posterBand(vehicle,state){
  const band=carBand(garageScore(state,vehicle));
  return `<span class="poster-band" style="--band:${band.color}" aria-label="Clase ${band.name}">${band.name}</span>`;
}

export function renderDriverHome(league,journey,{ready=true,touchMode='buttons',flat=false}={}){
  const s=league.state, m=driverPlan(league,journey);
  const why=m.kind==='school'&&touchMode==='trackpad'?'El coche acelera solo. Desliza para girar y vuelve al centro para ir recto.':m.why;
  const club=m.kind==='duel'&&m.ref==='duel-club';
  const note=m.kind==='school'?'':m.reward;
  const invite=club&&!m.points&&!s.welcome;
  const rallyDuel=s.welcome&&m.kind==='duel';
  const action=m.kind==='event'?'Ver etapa':rallyDuel?'Preparar duelo · '+m.fee+' CR':club?(invite?'Ver invitación de Club':'Ver ruta y premios'):m.action;
  const primary=launch(ready?action:'Preparando…','data-pilot-go'+(ready?'':' disabled'));
  const short=m.week?.short;
  const raceAction=short?`<div class="pilot-race-choice">${primary}
    <button type="button" class="pilot-short" data-week-action="short" aria-label="Rally corto gratis · 1 vuelta en ${esc(short.track)}"${ready?'':' disabled'}>
      <span>${garageIcon('speed',17)}Rally corto</span><small>Gratis · 1 vuelta</small>
    </button>
  </div>`:primary;
  const goal=m.kind==='collect'||m.second?meter('Cartas · '+modelName(m.car),m.second?m.target.count:m.count,m.second?m.target.need:m.need):
    m.kind==='duel'?meter('Dominio · '+m.level.name,m.points,m.level.masteryCap):'';
  const stakes=rallyDuel?`<div class="pilot-risk" aria-label="Balance del duelo sin extras">
    <span>Victoria <b>+${m.fee} CR</b></span><span>Derrota <b>−${m.fee} CR</b></span>
    </div>`:'';
  const heroCar=m.car||s.run?.vehicleId||(m.kind==='school'?'coda':s.owned[0]);
  const event=m.kind==='event'&&league.event(m.ref);
  const eventTrack=event&&((s.run?s.run.qualifying:event.qualifiers)?event.qualifiers:event.tracks)[s.run?.stage??0];
  const weekly=m.kind==='week'&&weekRace(s,m.ref,league.calendar().invitation);
  const cover=eventTrack||weekly?.trackId||'world-sahara';
  const stage=(eventTrack||weekly?.trackId)&&playerCourses().find(t=>t.id===cover);
  const background=cover?.startsWith('sahara-')?'world-sahara':cover;
  const quiet=league.saved?'':'<p class="pilot-hint" role="status">El progreso solo se guardará en esta sesión.</p>';
  return `<section id="playground-form" class="journey-home pilot-home" data-journey-content data-journey-view="guide" aria-label="Tu próximo paso">
    ${driverHeader(league)}
    ${quiet}<div class="pilot-body">
    <section class="pilot-mission" data-mission="${m.kind}">
      <div class="pilot-scene">${m.kind==='duel'?duelShot(m.level):`
        <img class="career-landscape" src="${art('courses/'+background+'.webp')}" alt="">
        ${heroCar?`<img class="career-hero-car" data-featured-car="${esc(heroCar)}" src="${esc(workshopThumb(heroCar))}" alt="">`:''}`}
        ${m.kind==='week'?`<button type="button" data-open-grid="${esc(m.ref)}" class="pilot-tag" aria-label="Ver parrilla · ${esc(m.badge)}" aria-haspopup="dialog" ${ready?'':'disabled'}>${clubIcon('users-three')} ${esc(m.badge.split(' · ')[0])} · Parrilla ${clubIcon('caret-right')}</button>`:
          `<div class="pilot-tag">${m.kind==='duel'?leagueCrest(m.level):emblem(m.kind==='school'?'flag':m.car?'card':'bolt',23)}${esc(invite?'Invitación · 1 carrera':m.badge)}</div>`}
        <button type="button" class="pilot-modes" data-journey-nav="modes" aria-label="Ver todos los modos de carrera">Modos ${clubIcon('caret-right')}</button>
        <h1><i class="poster-brand" role="img" aria-label="PRL"></i>${esc(m.title)}</h1>
        ${stage?posterBand(VEHICLES.find(v=>v.id===heroCar),s)+racePosterInfo(stage):''}
      </div>
      <div class="pilot-brief">
        ${club&&!rallyDuel?'':'<p>'+esc(why)+'</p>'}${goal}
        ${m.loaner?'<small>'+esc(modelName(m.loaner))+' · Préstamo de serie</small>':''}
        ${stakes||(note?`<div class="pilot-value">${emblem(m.fee?'coin':m.kind==='school'?'star':m.car?'card':'flag',20)}${esc(note)}</div>`:'')}
        ${raceAction}
      </div>
    </section>
    <aside class="pilot-follow">
      ${careerFeed(league)}
      ${renderWeekRoute(m.week)}
      ${s.welcome?.parked&&!s.run?'<nav class="pad-links" aria-label="Invitación de rally"><button type="button" data-welcome="resume">'+(s.welcome.paid?'Retomar Club Open · '+esc(s.welcome.step.at(-1))+'/3 · Pagado':'Volver al Club Open de rally')+'</button></nav>':''}
      ${m.week?.step===2&&m.target&&m.kind!=='unlock'?'':milestone(league,m)}
      <nav class="pad-links" aria-label="Más pruebas"><button data-league-page="home">Duelos</button><button data-league-page="chrono">Cronos</button><button data-league-quick>Carrera gratis</button></nav>
      ${['duel','quick'].includes(m.kind)&&starterMotor(league)?`<details class="pilot-options motor-options"><summary>Mejorar motor</summary>${motorCard(league)}</details>`:''}
      ${flat?'<small class="pilot-hint">Vista 2D</small>':''}
    </aside></div>
  </section>`;
}

export function dailyContents(league){
  const {day,index,canClaim,rewards,reward,invitation,visits}=league.calendar();
  const row=rewards.map((p,i)=>{
    const done=i<index||i===index&&!canClaim;
    return `<li class="${done?'done':i===index?'current':''}" aria-label="Día ${i+1} · ${done?'Recogido':p.gift?'Coche':awardName(p)}"><span>${i+1}</span>${emblem(done?'check':rewardIcon(p),24)}<b>${done?'✓':rewardLabel(p)}</b></li>`;
  }).join('');
  return `<div class="pilot-daily">
    ${badge('Premios de visita · Día '+(index+1)+' de 7')}
    <h2 id="pilot-title">${canClaim?'Tu regalo de hoy':'Regalo recogido'}</h2>
    <ol class="pilot-stamps">${row}</ol>
    <p>${canClaim?'Si te saltas un día, conservas tu progreso.':visits%7?'Vuelve mañana para el siguiente regalo.':'Mañana empieza una nueva semana de premios.'}</p>
    ${canClaim?launch('Recoger '+awardName(reward),'data-get-gift="'+day+'"'):''}
    ${canClaim&&reward.cards?`<p>${league.state.welcome&&usefulCardsLeft(league.state,league.state.focus)<reward.cards?'Las cartas sobrantes se reparten entre modelos de la misma rareza o pasan a la reserva.':'Cartas para '+esc(modelName(league.state.focus))}</p>`:''}
  </div><section class="pilot-event">
    <img src="${art(invitation.art)}" alt="">${emblem(invitation.completed?'check':'invite',36)}${badge(invitation.completed?'Evento completado':'Invitación · Solo hoy')}
    <h3>${invitation.title}</h3>
    <p>${invitation.track} · 1 vuelta · 3 rivales IA</p>
    <b>${invitation.completed?'Ya has ganado el extra de hoy.':'Termina y gana '+invitation.bonus+' CR extra.'}</b>
    ${invitation.completed?'':launch('Aceptar · Gratis','data-enter-invite="'+day+'"')}
  </section><p class="pilot-hint">Se renueva a medianoche, hora local.</p>`;
}

export function giftContents(league,r,m){
  const newLevel=LEAGUES.find(l=>r.leagues?.includes(l.id));
  const level=LEAGUES.find(l=>l.id===r.levelId);
  if(r.gift==='borough'&&r.type==='vehicle_unlocked'&&!newLevel&&m.ref==='duel-club')
    return delivery(league,r.gift);
  const featureCar=r.gift&&!newLevel&&!level;
  const title=newLevel?'¡Liga '+newLevel.name+' abierta!':level?'Trofeo de '+level.name:r.gift?'¡Nuevo coche!':'¡Premio recogido!';
  const cars=r.cards?.map(c=>'+'+c.count+' cartas · '+(c.id?modelName(c.id):'Reserva')).join(' · ');
  return `<div class="pilot-opening">
    ${badge(r.type==='daily'?'Día '+(r.index+1)+' de 7':r.gift?'Premio de colección':'Dominio completo')}
    ${newLevel||level?leagueCrest(newLevel||level):''}
    <h2 id="pilot-title">${esc(title)}</h2><div data-prize-art class="${featureCar?'pilot-car-art':''}">${featureCar?car(r.gift):''}</div>
    ${r.gift?`<div class="pilot-award-car">${featureCar?'':car(r.gift)}<div><b>${esc(modelName(r.gift))}</b><p>Ya está en tu garaje</p></div></div>`:''}
    ${cars?`<strong data-prize-cards>${esc(cars)}</strong>`:''}
    ${r.credits?`<strong>+${r.credits} CR</strong>`:''}
    <p class="pilot-upnext">Siguiente paso · ${esc(m.title)}</p>
    ${launch('Ver siguiente paso','data-close-to-home')}
    ${r.gift?'<button type="button" data-prize-garage>Ver en el garaje</button>':''}
  </div>`;
}

const secondary=(label,attrs)=>`<button type="button" class="pilot-alt" ${attrs}>${esc(label)}</button>`;

function delivery(league,id){
  const others=league.state.owned.filter(v=>v!==id).slice(-2);
  const total=league.state.owned.length;
  return `<div class="pilot-opening new-arrival">
    ${badge('Colección · '+scoreLabel(garageScore(league.state,VEHICLES.find(v=>v.id===id))))}<h2 id="pilot-title">${esc(modelName(id))}</h2>
    <div data-prize-art class="pilot-car-art">${car(id)}</div>
    <div class="lineup">${others.map(v=>`<span class="bay" aria-label="${esc(modelName(v))}"><img hidden data-bay="${v}" alt="${esc(modelName(v))}"></span>`).join('')}
      <span class="bay latest"><img hidden data-bay="${id}" alt="${esc(modelName(id))}"><b>Nuevo</b></span></div>
    <strong class="added">En tu garaje · ${total-1} → ${total} coches</strong>
    <div class="club-ticket">${leagueCrest(LEAGUES[0])}<div>${badge('Invitación de piloto')}<b>Te espera Liga Club</b></div></div>
    ${launch('Ver Liga Club y premios','data-club-pass')}
    ${secondary('Probar gratis','data-free-drive="borough"')}
    ${secondary('Ver mi colección','data-prize-garage')}
  </div>`;
}

// A single-run save can only charge at launch. Never report a reservation as paid.
export const separateEntry=league=>typeof league.activeRuns==='function'&&typeof league.enroll==='function';
export const activeEntries=league=>separateEntry(league)?league.activeRuns():[league.state.run].filter(Boolean);
export const entryFor=(league,id)=>activeEntries(league).find(run=>run.eventId===id);

// Preview the actual next draw. Only the existing vehicle confirmation can debit a fee.
export function clubPass(league){
  const s=league.state,e=league.event('duel-club'),level=LEAGUES[0],next=LEAGUES[1];
  const points=s.mastery.club||0, cap=level.masteryCap;
  const trophy=trophyPrize(s,level),cost=league.quote(e.id).fee,profit=e.prizes[0]-cost;
  const track=duelTrack(s,e);
  const due=trophy.earned&&!trophy.claimed;
  const practice=starterMotor(league);
  const name=playerCourses().find(t=>t.id===track)?.name;
  const remaining=cap-points;
  const win=Math.min(remaining,DUEL_MASTERY.win),finish=Math.min(remaining,DUEL_MASTERY.finish);
  const low=Math.ceil(remaining/DUEL_MASTERY.win),high=Math.ceil(remaining/DUEL_MASTERY.finish);
  const distance=low===high?(low===1?'1 duelo':low+' duelos'):low+'–'+high+' duelos';
  const enroll=separateEntry(league)&&!entryFor(league,e.id);
  const prize=trophy.claimed?'Club completado':awardName(trophy);
  const training=practice?.kind==='target'?'data-motor-target data-training aria-label="Entrenar gratis · Cartas para el Badlands"':'data-free-drive="'+esc(s.welcome?.starter||(league.owns('borough')?'borough':'coda'))+'"';
  return `<div class="pilot-opening club-pass">
    <div class="club-banner">${duelShot(level)}<div class="duel-caption">${leagueCrest(level)}${badge(points?'Duelo · 1 carrera':'Invitación · 1 carrera')}
      <h2 id="pilot-title">Liga Club</h2></div></div>
    <details class="club-rules">
      <summary class="club-ticket" aria-label="${esc(prize)} · Ver premio y reglas de la liga">
        ${trophy.gift&&!trophy.claimed?car(trophy.gift):emblem('cup',54)}
        <span>${badge(trophy.claimed?'Trofeo recogido':due?'Premio listo':'Premio de liga')}<b>${esc(prize.replace(/ #\d+$/,''))}</b></span>
        <span class="club-info" aria-hidden="true">i</span>
      </summary>
      <div class="route-map">${meter('Dominio',points,cap)}
        <div class="route-steps">${[0,cap/2,cap].map((n,i)=>`<span class="${points>=n?'reached':''}">${['Debut',n+' puntos',n+' puntos'][i]}</span>`).join('')}</div>
        <p>${esc(prize)} · ${remaining>0?distance+' para el trofeo':'Trofeo alcanzado'}</p>
        <p>${s.opened.includes(next.id)?'Liga Bosque abierta':'Para abrir Bosque · '+next.previousMastery+(s.welcome?' de dominio.':' puntos, '+next.owned+' coches y uno de '+rangeLabel(next.category)+'.')}</p>
      </div>
      <div class="club-terms"><b>Entrada por duelo · ${cost} CR</b>
        <p>${esc(name)} · 1 vuelta contra IA. ${enroll?'La inscripción se cobra una sola vez.':'Solo pagas al confirmar.'}</p>
        <p><b class="win-terms">Ganas</b> · +${win} puntos y ${e.prizes[0]} CR (+${profit} netos)<br><b class="loss-terms">Pierdes</b> · +${finish} puntos y −${cost} CR<br>Empatas · +${finish} puntos y recuperas la entrada</p>
      </div>
    </details>
    ${s.welcome&&!due&&cost>0&&s.credits>=cost?`<p class="club-stake">${esc(name)} · 1 vuelta<br>Al salir te quedarán <b>${s.credits-cost} CR</b>. Si ganas, cobras ${e.prizes[0]} CR.</p>`:''}
    ${due?launch('Recoger trofeo','data-take-club'):cost>s.credits?
      `<p>Te faltan ${cost-s.credits} CR. Conservas tus ${points} puntos.</p>${launch('Correr gratis','data-free-drive')}`:
      enroll?launch('Inscribirme · '+cost+' CR',`data-club-setup data-league-enroll="${e.id}" data-revision="${s.revision}"`):
      launch('Ver inscripción · '+cost+' CR','data-club-setup')}
    ${!due&&cost<=s.credits?secondary('Entrenar gratis',training):''}
  </div>`;
}

// The report is a separate action from accepting the next race. Keep it
// with the finish time, above the variable number of reward cards.
export function prizeHeading(receipt,title,report){
  const label=receipt.eventBonus?'Evento completado':receipt.rank&&receipt.finished?'Clasificación final':'';
  const time=report?.complete&&Number.isFinite(report.totalTime)?formatTime(report.totalTime):null;
  return `${label?badge(label):''}<h2 id="pilot-title">${esc(title)}</h2>
    ${report?`<button type="button" data-prize-result>
      ${time?`<strong>${clubIcon('timer')}<span class="sr-only">Tiempo </span>${time}</strong>`:''}
      <span>Ver resultados ${clubIcon('caret-right')}</span>
    </button>`:''}`;
}

// The home screen lists affordable parts. At the finish only call attention
// to a part that just became affordable, accounting for an entry refund.
export function earnedUpgrade(league,m,r){
  const shop=m.week?.options.find(o=>o.id==='shop');
  if(!r||!shop||m.second||r.final||activeEntries(league).some(run=>run.vehicleId===shop.car))return null;
  const {car,cards,cost}=shop,s=league.state;
  if(!league.owns(car)||s.credits<cost||(s.cards[car]||0)<cards)return null;
  const gained=(r.cards||[]).reduce((sum,c)=>c.id===car?sum+c.count:sum,0);
  const newCards=s.cards[car]-gained<cards;
  const newCredits=r.balanceAfter>=cost&&r.balanceAfter-r.net<cost;
  return newCards||newCredits?shop:null;
}

export function prizeActions(league,m,r,shop=earnedUpgrade(league,m,r)){
  if(m.second)return launch('Desbloquear '+m.title,'data-collect-car="'+esc(m.ref)+'"');
  if(m.kind==='unlock'&&m.ref==='borough')
    return launch('Desbloquear gratis','data-collect-car="borough"');
  const motor=starterMotor(league);
  const club=m.kind==='duel'&&m.ref==='duel-club';
  const training=club&&r.eventId==='quick'&&motor&&motor.kind!=='target';
  const same=r.cards?.some(c=>c.id==='coda');
  const garage=motorCard(league,{primary:training,showMeter:!same});
  if(training)return garage+secondary('Ver Liga Club','data-club-pass');
  if(r.final)return launch('Ver mi ruta','data-week-home')+secondary('Repetir la final','data-week-final');
  const detour=shop?secondary(esc(shop.label)+' · '+esc(modelName(shop.car))+' · '+esc(shop.hint),'data-week-shop="'+esc(shop.car)+'"'):
    m.week?secondary('Ver mi ruta','data-week-home'):'';
  const tomorrow=r.eventBonus&&m.week?.tomorrow?'<p class="pilot-upnext">Mañana · '+esc(m.week.tomorrow)+'</p>':'';
  if(m.kind==='week')return '<p class="pilot-upnext">'+esc(m.title)+' · '+esc(m.reward)+'</p>'+
    launch(m.action,'data-prize-next')+detour+tomorrow;
  const title=club?(m.points?'Continuar en Club':'Ver invitación de Club'):m.action+(m.fee?' · '+m.fee+' CR':'');
  const hint=m.kind==='collect'||m.kind==='quick'?m.why:club?
    `Dominio · ${m.points} / ${m.level.masteryCap}`:'Siguiente paso · '+m.title;
  return `<p class="pilot-upnext">${esc(hint)}</p>`+launch(title,'data-prize-next')+
    detour+tomorrow+
    (['quick','duel'].includes(m.kind)?garage:'');
}
