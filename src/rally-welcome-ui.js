import {welcomeHeat,foundersPack} from './rally-welcome.js';
import {catalogSlot} from './catalog-slot.js';
import {workshopLiveryThumb} from './workshop-thumbs.js';
import {trophyDesign} from './league-art.js';
import {clubIcon} from './club-ui.js';
import {mechanicalArt} from './garage-card-art.js';
import {FINISH_CARDS,leagueById} from './economy-config.js';
import {lapLabel} from './first-week.js';
import {carTone,gain,scoreLabel} from './car-progression.js';
import {rivalPilots} from './rival-identity.js';
import {gridThumbnail} from './grid-banners.js';
import {teamMark} from './team-liveries.js';

const cup=trophyDesign({id:'club',kind:'cup'}).key;
const open=trophyDesign({id:'club-open',kind:'tournament'}).key;
const assets=(import.meta.env?.BASE_URL??'/')+'assets/prl/';
const courses=new Set(['fuji-lake','fuji-pass','fuji-train','sweden-skog','sweden-mill',
  'norway-eight','norway-sunrise','norway-cascade','world-norway','world-sahara']);
const desert=new Set(['sahara-cumbre','sahara-palmeral','sahara-macizo']);
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count=value=>Number.isFinite(value)?Math.max(0,Math.floor(value)):0;
const renderCar=(id,index=0)=>workshopLiveryThumb(catalogSlot(id).model,index,'meta');
function duelRival(vm){
  const rival=rivalPilots[0];
  const model=escape(vm.rivalName||catalogSlot(vm.rivalId).name);
  const thumbnail=gridThumbnail({id:vm.rivalId,paint:rival.color});
  if(!vm.gridKey)return `<span class="rw-rival" role="img" aria-label="Rival · ${model}">${thumbnail}</span>`;
  const league=leagueById(rival.leagueId);
  return `<span class="sr-only">Ver parrilla</span>${teamMark(rival.team)}
    <span><strong>${escape(rival.name)}</strong><small>${league?'Liga '+escape(league.name):'Sin liga'}</small></span>
    <span class="rw-specs"><strong>${model}</strong>
      <b class="car-rating" style="--band:${carTone(vm.rivalScore)}">${scoreLabel(vm.rivalScore)}</b>
    </span>
    <span class="rw-rival" aria-hidden="true">${thumbnail}</span>`;
}
const delta=n=>(n>0?'+':n<0?'−':'')+Math.abs(n);
function openBalance(vm,entry){
  const final=vm.step==='done';
  if(!final&&(vm.paid||!vm.prizes))return '';
  const prize=count(vm.prize);
  const cells=final?[['Premio',prize],['Entrada',-entry],['Neto',prize-entry]]:
    vm.prizes.map((value,i)=>['P'+(i+1),count(value)-entry]);
  return `<div class="rw-net">
    ${final?'':'<small>Resultado neto por puesto · CR</small>'}
    <div>${cells.map(([name,value])=>`<span>${name}<b class="${value<0?'cost':'gain'}">${delta(value)}${final?' CR':''}</b></span>`).join('')}</div>
  </div>`;
}
function rivalProgress(vm){
  const goal=vm.target;
  if(vm.rivalOwned||!goal)return '';
  const need=count(goal.need),cards=count(goal.count);
  const name=escape(vm.rivalName);
  const hint=cards>=need?'Cartas completas · Ver precio en el garaje':vm.step!=='done'?'+'+FINISH_CARDS+' cartas por manga':
    'Faltan '+(need-cards)+' cartas';
  return `<div class="rw-target"><img src="${renderCar(goal.id)}" alt="">
    <div><strong>${name} <span>${cards} / ${need}</span></strong>
    <progress value="${Math.min(cards,need)}" max="${need}" aria-label="Cartas de ${name}"></progress>
    <small>${hint}</small></div>
  </div>`;
}

// The factory render depends only on the welcome car, never on the player's garage save.
export function foundersProgress(completed){
  return `<div class="founders-progress" role="status"><div><b>Carrera ${completed} de 3</b><strong>${completed===3?'¡Founders Pack conseguido!':'Founders Pack'}</strong></div>
    <div class="founders-track" aria-hidden="true">${[1,2,3].map(n=>`<i class="${n<=completed?'earned':''}"></i>`).join('')}</div></div>`;
}
function foundersIntro(vm){
  const done=vm.step==='gift',first=vm.number===1;
  const title=done?'Founders Edition':first?'Tu primer duelo':vm.number===2?'En parrilla':'La gran final';
  const location=vm.trackId==='sahara-palmeral'?'sahara-palmeral.jpg':vm.trackId+'.webp';
  return `<section id="playground-form" class="rally-welcome founders-intro" aria-labelledby="rw-title">
    <div class="rw-stage">
      <img class="rw-scenery" alt="" src="${assets}courses/${location}">
      <header><div class="rw-tag">${done?'Premio conseguido':'Carrera '+vm.number+' de 3'}</div>
        <h1 id="rw-title">${title}</h1>
        <div class="rw-track">${done?'Tu primer coche':escape(vm.trackName)+' · '+(first?'1 contra 1':'8 coches')}</div>
      </header>
      <div class="rw-podium">
        <img class="rw-car" alt="" fetchpriority="high" src="${done?foundersImage:renderCar(vm.carId)}">
        <div class="rw-model">${escape(vm.carName)} <small>${scoreLabel(vm.rating)}</small></div>
        ${vm.showProfile?'<button type="button" class="rw-profile" data-open-driver>Perfil</button>':''}
      </div>
    </div>
    <div class="rw-panel">
      <div class="founders-prize">
        <img src="${foundersImage}" alt="">
        <div><b>Founders Pack</b><span>Evo Rally · Founders Edition</span><strong>+10.000 CR <em>+${foundersPack.gems} G</em></strong></div>
      </div>
      <div class="founders-track" aria-hidden="true">${[1,2,3].map(n=>`<i class="${done||n<vm.number?'earned':n===vm.number?'current':''}"></i>`).join('')}</div>
      <p>${done?'El coche y las monedas ya son tuyos.':first?'Termina las tres carreras en cualquier posición.':vm.number===2?'Una completada. Termina dos más para conseguir el pack.':'Cruza la meta en cualquier posición y el pack es tuyo.'}</p>
      ${vm.message?`<p role="status">${escape(vm.message)}</p>`:''}
      <button type="button" data-welcome="${done?'reveal':'play'}" class="primary-button rw-go"${vm.ready?'':' disabled'}>${done?'Ver mi coche':first?'Empezar tutorial':'Correr'}</button>
      ${done?'<button type="button" data-welcome="play" class="rw-secondary"'+(vm.ready?'':' disabled')+'>Entrar al juego</button>':''}
    </div></section>`;
}
const foundersImage=new URL('./founders-meta.webp',import.meta.url).href;
export function renderRallyWelcome(vm){
  if(vm.founders)return foundersIntro(vm);
  const {step,trackId,ready,canLeave,paid,qualified,challengeDone}=vm;
  const credits=count(vm.credits),cards=count(vm.cards),place=count(vm.place),entry=count(vm.entry??300);
  const challenge=()=>action('challenge',`<img src="${renderCar('woking')}" alt="">Duelo · Woking F1 prestado`);
  const grid=count(vm.grid),points=count(vm.points);
  const course=desert.has(trackId)?'world-sahara':courses.has(trackId)?trackId:null;
  const car=vm.carId||'fairwind';
  const carName=escape(vm.carName||catalogSlot(car).name);
  const action=(key,label,style='rw-secondary',allowed=true)=>
    `<button type="button" data-welcome="${key}" class="${style}"${ready===false||!allowed?' disabled':''}>${label}</button>`;
  const main=(key,label,allowed)=>action(key,label,'primary-button rw-go',allowed);
  const fact=(icon,text)=>`<span>${clubIcon(icon)}${text}</span>`;
  const balance=`<strong class="rw-wallet"><small>Saldo</small><span class="rw-total">${credits} CR</span></strong>`;
  const start=grid?`Sales en P${grid}`:'En parrilla';
  const score=`${points} ${points===1?'punto':'puntos'}`;
  let tag,title,summary,details='',primary,options='',crest='',progress='',showTrack=false;
  switch(step){
    case 'duel':
      tag=vm.gridKey?'1 contra 1 · IA':'1 contra 1 · NOVA.7';
      title='Tu primer duelo';
      summary='En la segunda carrera sales en P3 si ganas y en P6 si pierdes. Termínala y el coche será tuyo.';
      details=`<fieldset class="rw-pick"><legend>Elige tu coche de préstamo</legend><div>
        ${vm.choices.map(id=>`<button type="button" data-welcome="${escape(id)}" aria-pressed="${car===id}"${ready===false?' disabled':''}>
          <span aria-hidden="true">${car===id?'✓':''}</span>${escape(catalogSlot(id).name)}
        </button>`).join('')}
      </div></fieldset>`;
      primary=main('play','Correr con '+carName);
      showTrack=true;
      break;
    case 'grid':
      tag=place===1?'¡Duelo ganado!':'Duelo completado';
      title='A por tu coche';
      summary=`Termina la carrera en cualquier posición para llevarte el ${carName}.`;
      details=fact('users-three','8 coches')+fact('flag-checkered',start);
      primary=main('play','Correr');
      showTrack=true;
      break;
    case 'gift':
      // The delivery dialog covers this recovery surface synchronously.
      // Do not show the car or another celebration before or after the film.
      return `<section id="playground-form" class="rally-welcome rw-gift" aria-labelledby="rw-title">
        <div class="rw-panel">
          <h1 id="rw-title">Tu primer coche</h1>
          <p>Tu ${carName} ya está en el garaje.</p>
          ${main('reveal','Ver mi coche')}${action('play','Ir a la copa · Gratis')}
        </div>
      </section>`;
    case 'cup1':case 'cup2':
      tag='Copa de bienvenida · '+(step==='cup1'?'1/2':'2/2');
      title=step==='cup1'?'Primera manga':'Última manga';
      crest=cup;
      summary=step==='cup1'?`Completa las dos mangas para ganar ${2*welcomeHeat.credits} CR y ${2*welcomeHeat.cards} cartas de tu ${carName}.`: `Termina la copa para ganar otros ${welcomeHeat.credits} CR y ${welcomeHeat.cards} cartas.`;
      details=fact('users-three','4 coches')+fact('flag-checkered',start)+(step==='cup2'?balance:'');
      primary=main('play','Correr gratis');
      showTrack=true;
      break;
    case 'upgrade':{
      tag='¡Copa completada!';
      title='Motor Sport';
      summary='Tu primer motor es gratis. Ganas un '+(gain(0,1)/10).toLocaleString('es-ES')+' % de aceleración y conservas tus cartas y créditos.';
      details=`<div class="rw-part">${mechanicalArt('engine',1)}<span>${carName}${vm.rating?` · ${scoreLabel(vm.rating)}`:''}<small>${cards} cartas</small></span>${balance}</div>`;
      primary=main('upgrade','Ir al taller<i class="coach-tap" aria-hidden="true"></i>');
      break;
    }
    case 'invite':
      tag=paid?'Inscripción confirmada':'Invitación';
      title='Club Open';
      crest=open;
      summary=qualified?`Clasificación${Number.isFinite(vm.time)?' · '+lapLabel(vm.time):''}. ${start}.`:
        `Sales en P4. Clasifica gratis para salir en P3 o mejor. Pole en ${count(vm.poleTime)} s o menos.`;
      details=fact('flag-checkered','3 mangas')+fact('users-three','4 coches')+balance;
      progress=openBalance(vm,entry);
      if(vm.target&&!vm.rivalOwned)progress+=`<small class="rw-per-heat">+${FINISH_CARDS} cartas de ${escape(vm.rivalName)} por manga</small>`;
      primary=main('enter',paid?'Continuar':credits<entry?`Faltan ${entry-credits} CR`:'Inscribirme · '+entry+' CR',paid||credits>=entry);
      if(!qualified&&vm.debut&&!paid){
        tag='Motor Sport · Club Open';
        title='Prueba tu motor';
        details=fact('timer','Tu debut · '+lapLabel(vm.debut))+balance;
        summary='Vuelve al oasis. Clasifica para salir en P3 o mejor. Pole en '+count(vm.poleTime)+' s.';
        primary=main('qualify','Clasificar gratis');
        const paidAction=action('enter',credits<entry?'Faltan '+(entry-credits)+' CR':'Salir en P4 · '+entry+' CR','rw-secondary',credits>=entry);
        options+='<details class="rw-entry"><summary>Ir al Open sin clasificar · '+entry+' CR</summary>'+
          '<div>'+fact('flag-checkered','3 mangas · 4 coches')+progress+paidAction+'</div></details>';
        progress='';
      }else if(!qualified)options+=action('qualify',clubIcon('timer')+'Clasificar gratis');
      if(qualified&&vm.comparison)summary+=' '+vm.comparison+'.';
      if(!challengeDone)options+=challenge();
      if(canLeave)options+=action('home',vm.debut?'Explorar mi ruta':'Dejarlo para más tarde','rw-home');
      break;
    case 'open1':case 'open2':case 'open3':
      tag='Club Open · '+step.at(-1)+'/3';
      title=step==='open3'?'Última manga':'Manga '+step.at(-1);
      crest=open;
      summary=place&&step!=='open1'?`Terminaste la manga anterior en P${place}.`:'Suma puntos en las tres mangas del torneo.';
      if(step==='open3'&&vm.finalGoal){
        const goal=vm.finalGoal;
        const result=goal.place===1?'Gana la final':goal.place===4?'Termina la final':'Acaba en P'+count(goal.place)+' o mejor';
        summary=result+' para asegurar '+(goal.rank===1?'el título y ':'al menos ')+count(goal.prize)+' CR.';
      }else if(step==='open3'&&vm.finalGoal===null){
        summary='El podio depende también de cómo terminen tus rivales.';
      }
      details=fact('flag-checkered',start)+fact('users-three','4 coches')+`<strong>${score}</strong>`;
      progress=rivalProgress(vm);
      primary=main('play',step==='open1'?'Reanudar':step==='open2'?'Correr manga':'Correr la final');
      if(paid&&canLeave)options=action('home',
        '<span>Pausar el torneo<small>Conservas la inscripción y los puntos</small></span>','rw-secondary rw-pause');
      showTrack=true;
      break;
    case 'done':
      tag='Club Open · Resultado final';
      title='P'+count(vm.rank)+' en la general';
      crest=open;
      summary='';
      details=fact('flag-checkered',score)+balance;
      progress=openBalance(vm,entry)+rivalProgress(vm);
      primary=main('play','Seguir en Club');
      if(challengeDone===false)options+=challenge();
      break;
    default:throw new RangeError('Paso de bienvenida desconocido');
  }
  const loan=step==='grid';
  const track=showTrack&&course&&vm.trackName?clubIcon('map-pin')+escape(vm.trackName):'';
  const celebration=step==='done'&&vm.rank<=3;
  const opponent=step==='duel'?duelRival(vm):'';
  const roster=vm.gridKey?`<button type="button" class="rw-field" data-open-grid="${escape(vm.gridKey)}" aria-haspopup="dialog" ${ready?'':'disabled'}>
    ${opponent||`${clubIcon('users-three')}<span>Parrilla</span>`}
    ${clubIcon('caret-right')}</button>`:'';
  return `<section id="playground-form" class="rally-welcome rw-${step}" aria-labelledby="rw-title">
    <div class="rw-stage">
      ${course?`<img class="rw-scenery${course==='world-sahara'?' rw-dunes':''}" src="${assets}courses/${course}.webp" alt="">`:''}
      <header>
        <div class="rw-tag">${tag}</div>
        <h1 id="rw-title">${title}</h1>
        ${track?`<div class="rw-track">${track}</div>`:''}
        ${crest?`<img class="rw-crest" src="${assets}crests/${crest}.webp" alt="">`:''}
      </header>
      <div class="rw-podium">
        ${celebration?'<i class="rw-confetti" aria-hidden="true"></i>':''}
        ${opponent?roster||opponent:''}
        <img class="rw-car" src="${renderCar(car)}" alt="${roster?carName+(loan?' · Préstamo':''):''}" fetchpriority="high">
        ${step==='duel'&&vm.choices?.includes(vm.rivalId)?`<img hidden alt="" src="${renderCar(vm.rivalId)}" decoding="async" fetchpriority="low">`:''}
        ${opponent?'':roster||`<div class="rw-model">${carName}${loan?'<small>Préstamo</small>':''}</div>`}
        ${vm.showProfile&&step!=='upgrade'?`<button type="button" class="rw-profile" data-open-driver aria-label="Perfil de piloto" aria-haspopup="dialog"${ready?'':' disabled'}>${clubIcon('user-circle')}Perfil</button>`:''}
      </div>
    </div>
    <div class="rw-panel">
      <div class="rw-facts">${details}</div>
      ${summary?`<p>${summary}</p>`:''}
      ${progress}
      ${vm.message?`<p role="status">${escape(vm.message)}</p>`:''}
      ${primary}${options}
    </div>
  </section>`;
}

// A read-only turntable after the first delivery. Both exits return to the
// cup briefing. No shopping or changes to the player's loadout in this view.
export function renderStarterGarage(vm,flat=false){
  const rival=vm.target&&!vm.rivalOwned&&vm.target.id===vm.rivalId&&vm.target.need>0;
  return `<div class="tour-head">
      <strong>${clubIcon('garage')} Tu garaje</strong>
      <button type="button" data-tour-exit>Omitir ${clubIcon('caret-right')}</button>
    </div>
    <div class="tour-stage">
      <div id="garage-stage" class="garage-stage"></div>
      <div class="tour-model"><span>Tu primer coche</span>
        <h2>${escape(vm.carName)} <b style="--band:${carTone(vm.rating)}">${scoreLabel(vm.rating)}</b></h2>
      </div>
      ${flat?'':`<div class="tour-drag">${clubIcon('arrows-horizontal')} Arrastra para girar</div>`}
    </div>
    <div class="bay-tray">
      ${rival?`<div class="tour-next">
        <img src="${renderCar(vm.rivalId)}" alt="">
        <div><small>Tu próximo coche</small>
          <strong>${escape(vm.rivalName)}</strong>
          <progress value="${count(vm.target.count)}" max="${count(vm.target.need)}" aria-label="Cartas de ${escape(vm.rivalName)}"></progress>
        </div>
        <span>${count(vm.target.count)} / ${count(vm.target.need)} cartas</span>
      </div>`:''}
      <p>En la copa ganarás cartas para mejorar tu ${escape(vm.carName)}.</p>
      <div class="bay-actions"><button type="button" class="bay-go" data-tour-exit>Elegir para la copa</button></div>
    </div>`;
}
