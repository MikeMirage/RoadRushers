import {clubIcon,clubWordmark} from './club-ui.js';
import {emblem} from './club-motion.js';
import {awardName,modelName,nextDrive} from './driver-journey.js';
import {LEAGUES,LICENSES,licenseTier} from './league.js';
import {vehiclePowerClass} from './vehicle-regulations.js';
import {VEHICLES} from './config.js';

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
const heroArt=m=>m.kind==='school'?'club/coastal-paddock.webp':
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

function milestone(league,m){
  const {trophy,level,next}=m;
  if(m.kind==='school')return `<div class="pilot-next">${car('borough')}<div>${badge('Después de la vuelta')}<strong>Gana el Borough Cooper</strong><small>Completa 3 carreras gratis</small></div></div>`;
  if(m.kind==='collect')return `<div class="pilot-next">${emblem('cup',52)}<div>${badge('A continuación')}<strong>${esc(m.then)}</strong><small>${m.level.index?'Suma coches para ascender.':'Compite contra un rival y gana dominio.'}</small></div></div>`;
  if(m.kind==='unlock'||m.kind==='target')return `<div class="pilot-next">${car(m.car)}<div>${badge(m.then||'En tu garaje')}<strong>${m.kind==='unlock'?'Listo para conducir':m.kind==='target'?'Elige tu próximo coche':modelName(m.car)}</strong><small>${'Recoge tus premios en el garaje.'}</small></div></div>`;
  if(m.kind==='duel'&&!trophy.claimed)return `<div class="pilot-next">${trophy.gift?car(trophy.gift):emblem('cup',56)}<div>${badge(m.then)}<strong>${awardName(trophy)}</strong><small>${level.id==='club'&&next&&!league.state.opened.includes(next.id)&&league.state.owned.length===3&&trophy.gift?'Tu cuarto coche abre la liga '+next.name:'Premio de la liga '+level.name}</small></div></div>`;
  return `<div class="pilot-next">${emblem('cup',54)}<div>${badge(next?'Próxima liga':'Tu trayectoria')}<strong>${m.destination}</strong><small>${routeSummary(league,m)}</small></div></div>`;
}

export function renderDriverHome(league,journey,{ready=true,selected=null,touchMode='buttons',flat=false}={}){
  const s=league.state, m=nextDrive(league,journey),calendar=league.calendar();
  const {invitation,canClaim}=calendar,hasInvitation=s.validFinishes>0&&!invitation.completed;
  const why=m.kind==='school'&&touchMode==='trackpad'?'El coche acelera solo. Desliza para girar y vuelve al centro para ir recto.':m.why;
  const note=m.kind==='school'?'Óvalo de bienvenida · Gana la pintura Coral':m.kind==='collect'?m.trackName+' · +'+m.bonus+' cartas':m.reward;
  const goal=m.kind==='collect'?meter('Cartas · '+modelName(m.car),m.count,m.need):m.kind==='duel'?meter('Dominio · '+m.level.name,m.points,m.level.masteryCap):'';
  const duelCar=m.kind==='duel'&&[selected,...s.owned].find(id=>id&&league.owns(id)&&vehiclePowerClass(VEHICLES.find(v=>v.id===id))===m.level.category);
  const hero=m.kind==='school'?'coda':duelCar||m.car;
  const quiet=league.saved?'':'<p class="pilot-hint" role="status">El progreso solo se guardará en esta sesión.</p>';
  return `<section id="playground-form" class="journey-home pilot-home" data-world="${m.level.id}" data-journey-content data-journey-view="guide" aria-label="Tu próximo paso">
    <header class="journey-header">${clubWordmark()}
      <span class="pilot-wallet">${emblem('coin',20)}${s.credits} CR</span>
      <button type="button" class="pilot-gift" data-pilot-today aria-label="${canClaim?'Recoger premio diario':hasInvitation?'Ver invitación de hoy':'Ver premios diarios'}">
        ${emblem(canClaim?'gift':'invite',30)}<span>Hoy</span>${canClaim||hasInvitation&&!invitation.seen?'<i></i>':''}</button>
      <button type="button" class="journey-settings" data-play-action="preferences" aria-label="Abrir ajustes">${clubIcon('gear-six')}</button>
    </header>
    ${quiet}<div class="pilot-body">
    <section class="pilot-mission" data-mission="${m.kind}">
      <div class="pilot-scene"><img alt="" src="${art(heroArt(m))}">${hero?car(hero):''}
        <div class="pilot-tag">${emblem(m.kind==='school'?'flag':m.kind==='duel'?'cup':m.car?'card':'bolt',23)}${esc(m.badge)}</div>
        <h1>${esc(m.title)}</h1>
      </div>
      <div class="pilot-brief">
        <p>${esc(why)}</p>${goal}
        <div class="pilot-value">${emblem(m.fee?'coin':m.kind==='school'?'star':m.car?'card':'flag',20)}${esc(note)}</div>
        ${launch(ready?m.action:'Preparando…','data-pilot-go'+(ready?'':' disabled'))}
      </div>
    </section>
    <aside class="pilot-follow">
      ${milestone(league,m)}
      ${hasInvitation?`<button class="pilot-invite" type="button" data-pilot-today data-invite>
        <img alt="" src="${art(invitation.art)}"><span>${badge('Invitación de hoy')}<strong>${invitation.title}</strong><small>1 vuelta gratis · +${invitation.bonus} CR extra</small></span>${emblem('invite',40)}</button>`:''}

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
  const featureCar=r.gift&&!newLevel&&!level;
  const debut=r.gift&&league.owns(r.gift)&&m.kind==='duel'&&vehiclePowerClass(VEHICLES.find(v=>v.id===r.gift))===m.level.category;
  const title=newLevel?'¡Liga '+newLevel.name+' abierta!':level?'Trofeo de '+level.name:r.gift?'¡Nuevo coche!':'¡Premio recogido!';
  const cars=r.cards?.map(c=>'+'+c.count+' cartas · '+(c.id?modelName(c.id):'Reserva')).join(' · ');
  return `<div class="pilot-opening">
    ${badge(r.type==='daily'?'Día '+(r.index+1)+' de 7':r.gift?'Premio de colección':'Dominio completo')}
    <h2 id="pilot-title">${esc(title)}</h2><div data-prize-art class="${featureCar?'pilot-car-art':''}">${featureCar?car(r.gift):''}</div>
    ${r.gift?`<div class="pilot-award-car">${featureCar?'':car(r.gift)}<div><b>${esc(modelName(r.gift))}</b><p>Ya está en tu garaje</p></div></div>`:''}
    ${cars?`<strong data-prize-cards>${esc(cars)}</strong>`:''}
    ${r.credits?`<strong>+${r.credits} CR</strong>`:''}
    <p class="pilot-upnext">Siguiente paso · ${esc(m.title)}</p>
    ${debut?launch('Estrenar en '+m.level.name,'data-debut-car="'+esc(r.gift)+'"'):launch('Ver siguiente paso','data-close-to-home')}
    ${r.gift?'<button type="button" data-prize-garage>Ver en el garaje</button>':''}
  </div>`;
}
