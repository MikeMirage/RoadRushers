import {clubIcon} from './club-ui.js';
import {emblem} from './club-motion.js';
import {awardName,modelName,nextDrive,starterMotor} from './driver-journey.js';
import {LEAGUES,LICENSES,licenseTier} from './league.js';
import {vehiclePowerClass} from './vehicle-regulations.js';
import {trophyPrize} from './club-calendar.js';
import {VEHICLES,TRACKS} from './config.js';

const base=import.meta.env?.BASE_URL??'/';
const art=file=>base+'assets/prl/'+file;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const car=id=>`<span class="pilot-mini"><img data-league-thumbnail="${esc(id)}" alt="" hidden><span>${emblem('garage',42)}</span></span>`;
const line=(title,value,total)=>`<progress aria-label="${esc(title)}" value="${Math.min(value,total)}" max="${total}"></progress>`;
const meter=(title,value,total)=>`<div class="pilot-progress"><div><b>${esc(title)}</b><span>${value} / ${total}</span></div>${line(title,value,total)}</div>`;
const rewardIcon=p=>p.gift?'garage':p.cards?'card':'coin';
const rewardLabel=p=>p.gift?'Coche':p.cards?'×'+p.cards:p.credits;
const badge=label=>`<span class="pilot-kicker">${esc(label)}</span>`;
const launch=(label,attrs)=>`<button type="button" class="pilot-launch" ${attrs}>${esc(label)}${clubIcon('arrow-right')}</button>`;
const heroArt=m=>m.kind==='school'?'meta/category-p1.jpg':
  m.kind==='unlock'||m.kind==='trophy'||m.kind==='target'?'club/collectors-workshop.webp':
  m.kind==='collect'?'club/collectors-workshop.webp':m.kind==='quick'?'club/coastal-paddock.webp':
  ['meta/category-p2.jpg','meta/home-suzuka.jpg','meta/category-p1.jpg'][m.level.index%3];

export function routeSummary(league,m){
  const s=league.state;
  if(!m.next)return 'Última liga · '+m.points+' / '+m.level.masteryCap+' de dominio';
  const qualifies=s.owned.some(id=>vehiclePowerClass(VEHICLES.find(c=>c.id===id))===m.next.category);
  return [s.owned.length+' / '+m.next.owned+' coches',m.points+' / '+m.next.previousMastery+' dominio',
    licenseTier(s)<m.next.tier?'Licencia '+LICENSES[m.next.tier]:'',!qualifies?'Coche '+m.next.category.toUpperCase():''].filter(Boolean).join(' · ');
}

export function motorCard(league,{primary=false,showMeter=true}={}){
  const motor=starterMotor(league);
  if(!motor)return '';
  const {kind,cards,need,cost}=motor;
  const prompt={
    target:'Elige Truck Classic para recibir sus cartas, aunque conduzcas el Borough.',
    collect:'Suma cartas al terminar. Puedes conducir el Borough mientras mejoras el Truck.',
    fund:'Te faltan '+(cost-league.state.credits)+' CR. Termina una carrera gratis.',
    upgrade:'Motor N2 · +1,5 % de aceleración. Cuesta '+cost+' CR y '+need+' cartas.'
  }[kind];
  const action=primary?launch:secondary;
  const button=kind==='target'?action('Elegir Truck como objetivo','data-motor-target'):
    kind==='upgrade'?action('Ver mejora · '+cost+' CR','data-motor-detail'):
    action('Correr gratis con el Borough','data-free-drive="borough"');
  return `<section class="pilot-motor">${showMeter?meter('Truck Classic · Motor N2',cards,need):''}
    <p>${prompt}</p>${button}</section>`;
}

function milestone(league,m){
  const {trophy,level,next}=m;
  if(m.kind==='school')return `<div class="pilot-next">${car('borough')}<div>${badge('Primer objetivo')}<strong>Gana el Borough Cooper</strong><small>Termina 3 carreras gratis. Cuenta cualquier puesto.</small></div></div>`;
  if(m.kind==='collect')return `<div class="pilot-next">${emblem('cup',52)}<div>${badge('A continuación')}<strong>${esc(m.then)}</strong><small>${m.level.index?'Suma coches para ascender.':'Compite contra un rival y gana dominio.'}</small></div></div>`;
  if(m.kind==='unlock'||m.kind==='target')return `<div class="pilot-next">${car(m.car)}<div>${badge(m.then||'En tu garaje')}<strong>${m.kind==='unlock'?'Listo para conducir':m.kind==='target'?'Elige tu próximo coche':modelName(m.car)}</strong><small>${'Recoge tus premios en el garaje.'}</small></div></div>`;
  if(m.kind==='duel'&&!trophy.claimed)return `<div class="pilot-next">${trophy.gift?car(trophy.gift):emblem('cup',56)}<div>${badge(m.then)}<strong>${awardName(trophy)}</strong><small>Premio de la liga ${level.name}</small></div></div>`;
  return `<div class="pilot-next">${emblem('cup',54)}<div>${badge(next?'Próxima liga':'Tu trayectoria')}<strong>${m.destination}</strong><small>${routeSummary(league,m)}</small></div></div>`;
}

export function renderDriverHome(league,journey,{ready=true,touchMode='buttons',flat=false}={}){
  const s=league.state, m=nextDrive(league,journey),calendar=league.calendar();
  const {invitation,canClaim}=calendar,hasInvitation=s.validFinishes>0&&!invitation.completed;
  const why=m.kind==='school'&&touchMode==='trackpad'?'El coche acelera solo. Desliza para girar y vuelve al centro para ir recto.':m.why;
  const club=m.kind==='duel'&&m.ref==='duel-club';
  const note=club?'1 contra 1 · IA · 1 vuelta':m.reward;
  const invite=club&&!m.points;
  const action=club?(invite?'Ver invitación de Club':'Ver ruta y premios'):m.action;
  const goal=m.kind==='collect'?meter('Cartas · '+modelName(m.car),m.count,m.need):m.kind==='duel'?meter('Dominio · '+m.level.name,m.points,m.level.masteryCap):'';
  const showCar=['trophy','unlock','target','collect'].includes(m.kind)&&m.car;
  const tier=licenseTier(s),target=[240,850][tier];
  const quiet=league.saved?'':'<p class="pilot-hint" role="status">El progreso solo se guardará en esta sesión.</p>';
  return `<section id="playground-form" class="journey-home pilot-home" data-journey-content data-journey-view="guide" aria-label="Tu próximo paso">
    <header class="journey-header driver-strip">
      <button type="button" class="driver-pass" data-open-driver data-league-page="profile"
        aria-label="Perfil de ${esc(s.name)}. Licencia ${LICENSES[tier]}, ${s.xp} XP. Ver progreso">
        <img alt="" width="44" height="44" src="${art('helmet-thumb.webp')}">
        <span><b>${esc(s.name)}</b><small>${LICENSES[tier]} · ${s.xp} XP</small>
          ${target?line('XP para '+LICENSES[tier],s.xp,target):''}
        </span>
      </button>
      <span class="pilot-wallet">${emblem('coin',20)}${s.credits} CR</span>
      <button type="button" class="pilot-gift" data-pilot-today aria-label="${canClaim?'Recoger premio diario':hasInvitation?'Ver invitación de hoy':'Ver premios diarios'}">
        ${emblem(canClaim?'gift':'invite',30)}<span>Hoy</span>${canClaim||hasInvitation&&!invitation.seen?'<i></i>':''}</button>
      <button type="button" class="journey-settings" data-play-action="preferences" aria-label="Abrir ajustes">${clubIcon('gear-six')}</button>
    </header>
    ${quiet}<div class="pilot-body">
    <section class="pilot-mission" data-mission="${m.kind}">
      <div class="pilot-scene"><img alt="" src="${art(heroArt(m))}">${showCar?car(m.car):''}
        <div class="pilot-tag">${emblem(m.kind==='school'?'flag':m.kind==='duel'?'cup':m.car?'card':'bolt',23)}${esc(m.badge)}</div>
        <h1>${esc(m.title)}</h1>
      </div>
      <div class="pilot-brief">
        <p>${esc(invite?'Te invitamos a Liga Club. Suma dominio en duelos y reclama tu trofeo.':why)}</p>${goal}
        <div class="pilot-value">${emblem(m.fee?'coin':m.kind==='school'?'star':m.car?'card':'flag',20)}${esc(note)}</div>
        ${launch(ready?action:'Preparando…','data-pilot-go'+(ready?'':' disabled'))}
      </div>
    </section>
    <aside class="pilot-follow">
      ${milestone(league,m)}
      ${['duel','quick'].includes(m.kind)?motorCard(league):''}
      ${hasInvitation?`<button class="pilot-invite" type="button" data-pilot-today data-invite>
        <img alt="" src="${art(invitation.art)}"><span>${badge('Reto diario')}<strong>${invitation.title}</strong><small>1 vuelta gratis · +${invitation.bonus} CR extra</small></span>${emblem('invite',40)}</button>`:''}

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
    ${canClaim&&reward.cards?`<p>Cartas para tu objetivo · ${esc(modelName(league.state.focus))}</p>`:''}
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
    ${badge('Colección · P1')}<h2 id="pilot-title">${esc(modelName(id))}</h2>
    <div data-prize-art class="pilot-car-art">${car(id)}</div>
    <div class="lineup">${others.map(v=>`<span class="bay" aria-label="${esc(modelName(v))}"><img hidden data-bay="${v}" alt="${esc(modelName(v))}"></span>`).join('')}
      <span class="bay latest"><img hidden data-bay="${id}" alt="${esc(modelName(id))}"><b>Nuevo</b></span></div>
    <strong class="added">En tu garaje · ${total-1} → ${total} coches</strong>
    <div class="club-ticket">${emblem('invite',40)}<div>${badge('Invitación de piloto')}<b>Te espera Liga Club</b><p>Consulta el premio y el coste antes de correr.</p></div></div>
    ${launch('Ver Liga Club y premios','data-club-pass')}
    ${secondary('Probar el Borough gratis','data-free-drive="borough"')}
    ${secondary('Ver mi colección','data-prize-garage')}
  </div>`;
}

// Preview the actual next draw. Only the existing vehicle confirmation can debit a fee.
export function clubPass(league){
  const s=league.state,e=league.event('duel-club'),level=LEAGUES[0],next=LEAGUES[1];
  const points=s.mastery.club||0, cap=level.masteryCap;
  const trophy=trophyPrize(s,level),cost=league.quote(e.id).fee,profit=e.prizes[0]-cost;
  const track=e.tracks[s.stats.races%e.tracks.length];
  const due=trophy.earned&&!trophy.claimed;
  const practice=starterMotor(league);
  const name=TRACKS.find(t=>t.id===track)?.name;
  const remaining=cap-points;
  const low=Math.ceil(remaining/12),high=Math.ceil(remaining/6);
  const distance=low===high?(low===1?'1 duelo':low+' duelos'):low+'–'+high+' duelos';
  return `<div class="pilot-opening club-pass">
    <div class="club-banner">${badge(points?'Tu ruta · 1 contra 1':'Invitación · 1 contra 1')}
    <h2 id="pilot-title">Liga Club</h2><b>${esc(name)} · 1 vuelta contra IA</b></div>
    <div class="route-map">${meter('Dominio',points,cap)}
      <div class="route-steps">${[0,cap/2,cap].map((n,i)=>`<span class="${points>=n?'reached':''}">${['Debut',n+' puntos','Trofeo'][i]}</span>`).join('')}</div>
    </div>
    <div class="club-ticket">${trophy.gift&&!trophy.claimed?car(trophy.gift):emblem('cup',54)}<div>
      ${badge(trophy.claimed?'Trofeo recogido':'Premio a los '+cap+' puntos')}
      <b>${trophy.claimed?'Club completado':esc(awardName(trophy))}</b>
      <p>${s.opened.includes(next.id)?'Liga Bosque abierta':'Para abrir Bosque · '+next.previousMastery+' puntos, '+next.owned+' coches y uno P1.'}</p></div></div>
    ${remaining>0?`<p class="club-distance">${distance} para el trofeo · Los puntos se conservan</p>`:''}
    <div class="club-terms"><b>Entrada por duelo · ${cost} CR</b>
      <p><b class="win-terms">Ganas</b> · +12 puntos y ${e.prizes[0]} CR (+${profit} netos)<br><b class="loss-terms">Pierdes</b> · +6 puntos y −${cost} CR<br>Empatas · +6 puntos y recuperas la entrada</p>
    </div>
    ${due?launch('Recoger trofeo','data-take-club'):cost>s.credits?
      `<p>Te faltan ${cost-s.credits} CR. Conservas tus ${points} puntos.</p>${launch('Correr gratis','data-free-drive')}`:
      launch('Elegir coche','data-club-setup')}
    <p class="pilot-hint">Solo pagas al confirmar la inscripción.</p>
    ${!due&&cost<=s.credits?(practice?.kind==='target'?secondary('Entrenar gratis · Cartas para el Truck','data-motor-target data-training'):secondary('Entrenar gratis','data-free-drive="'+(league.owns('borough')?'borough':'coda')+'"')):''}
  </div>`;
}

export function prizeActions(league,m,r){
  if(m.kind==='unlock'&&m.ref==='borough')
    return launch('Desbloquear Borough gratis','data-collect-borough');
  const motor=starterMotor(league);
  const club=m.kind==='duel'&&m.ref==='duel-club';
  const training=club&&r.eventId==='quick'&&motor&&motor.kind!=='target';
  const same=r.cards?.some(c=>c.id==='coda');
  const garage=motorCard(league,{primary:training,showMeter:!same});
  if(training)return garage+secondary('Ver Liga Club','data-club-pass');
  const title=club?(m.points?'Continuar en Club':'Ver invitación de Club'):m.action+(m.fee?' · '+m.fee+' CR':'');
  const hint=m.kind==='collect'||m.kind==='quick'?m.why:club?
    `Dominio · ${m.points} / ${m.level.masteryCap}`:'Siguiente paso · '+m.title;
  return `<p class="pilot-upnext">${esc(hint)}</p>`+launch(title,'data-prize-next')+
    (['quick','duel'].includes(m.kind)?garage:'');
}
