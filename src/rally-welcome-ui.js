import {catalogSlot} from './catalog-slot.js';
import {workshopLiveryThumb} from './workshop-thumbs.js';
import {trophyDesign} from './league-art.js';
import {clubIcon} from './club-ui.js';
import {mechanicalArt} from './garage-card-art.js';

const cup=trophyDesign({id:'club',kind:'cup'}).key;
const open=trophyDesign({id:'club-open',kind:'tournament'}).key;
const assets=(import.meta.env?.BASE_URL??'/')+'assets/prl/';
const courses=new Set(['fuji-lake','fuji-pass','fuji-train','sweden-skog','sweden-mill',
  'norway-eight','norway-sunrise','norway-cascade','world-norway','world-sahara']);
const desert=new Set(['sahara-cumbre','sahara-palmeral','sahara-macizo']);
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const count=value=>Number.isFinite(value)?Math.max(0,Math.floor(value)):0;
const renderCar=(id,index=0)=>workshopLiveryThumb(catalogSlot(id).model,index,'meta');

// The factory render depends only on the welcome car, never on the player's garage save.
export function renderRallyWelcome(vm){
  const {step,trackId,ready,canLeave,paid,qualified,challengeDone}=vm;
  const credits=count(vm.credits),cards=count(vm.cards),place=count(vm.place),entry=count(vm.entry??300);
  const challenge=()=>action('challenge',`<img src="${renderCar('woking')}" alt="">Duelo · Woking F1 prestado`);
  const grid=count(vm.grid),points=count(vm.points);
  const course=desert.has(trackId)?'world-sahara':courses.has(trackId)?trackId:null;
  const car=step==='gift'?'kafer':vm.carId||'kafer';
  const carName=escape(step==='gift'?'Käffa 63':vm.carName||catalogSlot(car).name);
  const action=(key,label,style='rw-secondary',allowed=true)=>
    `<button type="button" data-welcome="${key}" class="${style}"${ready===false||!allowed?' disabled':''}>${label}</button>`;
  const main=(key,label,allowed)=>action(key,label,'primary-button rw-go',allowed);
  const fact=(icon,text)=>`<span>${clubIcon(icon)}${text}</span>`;
  const balance=`<strong class="rw-wallet"><small>Saldo</small>${credits} CR</strong>`;
  const start=grid?`Sales en P${grid}`:'En parrilla';
  const score=`${points} ${points===1?'punto':'puntos'}`;
  let tag,title,summary,details='',primary,options='',crest='',showTrack=false;
  switch(step){
    case 'duel':
      tag='Rally · 1 contra 1';
      title='Tu primer duelo';
      summary='Termina el duelo para avanzar. En la siguiente carrera sales en P3 si ganas y en P6 si pierdes.';
      details=fact('steering-wheel','Aprende a girar y frenar');
      primary=main('play','Correr el duelo');
      showTrack=true;
      break;
    case 'grid':
      tag=place===1?'¡Duelo ganado!':'Duelo completado';
      title='A por tu coche';
      summary='Termina la carrera en cualquier posición para llevarte el Käffa 63.';
      details=fact('users-three','8 coches')+fact('flag-checkered',start);
      primary=main('play','Correr');
      showTrack=true;
      break;
    case 'gift':
      tag='¡Coche desbloqueado!';
      title='Käffa 63';
      summary='Tu primer coche ya está en el garaje. Estrénalo en la Copa de iniciación.';
      details=fact('flag-checkered','2 mangas')+fact('users-three','4 coches');
      primary=main('play','Ir a la copa · Gratis');
      break;
    case 'cup1':case 'cup2':
      tag='Copa de iniciación · '+(step==='cup1'?'1/2':'2/2');
      title=step==='cup1'?'Primera manga':'Última manga';
      crest=cup;
      summary=step==='cup1'?'Completa las dos mangas para ganar 700 CR y 12 cartas de tu Käffa 63.':'Termina la copa para ganar otros 350 CR y 6 cartas.';
      details=fact('users-three','4 coches')+fact('flag-checkered',start);
      primary=main('play','Correr gratis');
      showTrack=true;
      break;
    case 'upgrade':{
      tag='¡Copa completada!';
      title='Mejora el motor';
      summary='Has ganado 700 CR y 12 cartas. La mejora consume las 12 cartas y 200 CR.';
      details=`<div class="rw-part">${mechanicalArt('engine',1)}<span>Käffa 63${vm.level?` · Nv. ${count(vm.level)}`:''}<small>${cards} / 12 cartas</small></span>${balance}</div>`;
      primary=main('upgrade','Mejorar · 200 CR',credits>=200&&cards>=12);
      options=action('later','Guardar para después');
      break;
    }
    case 'invite':
      tag=paid?'Inscripción confirmada':'Invitación';
      title='Club Open';
      crest=open;
      summary=qualified?`Clasificación${Number.isFinite(vm.time)?' · '+vm.time.toFixed(2).replace('.',',')+' s':''}. ${start}.`:
        'Sin clasificar sales en P4. Una vuelta gratis te da P3 o mejor. Con 29 s o menos sales primero.';
      details=fact('flag-checkered','3 mangas')+fact('users-three','4 coches')+balance;
      primary=main('enter',paid?'Continuar':credits<entry?`Faltan ${entry-credits} CR`:'Inscribirme · '+entry+' CR',paid||credits>=entry);
      if(!qualified)options+=action('qualify',clubIcon('timer')+'Clasificar gratis');
      if(!challengeDone)options+=challenge();
      break;
    case 'open1':case 'open2':case 'open3':
      tag='Club Open · '+step.at(-1)+'/3';
      title=step==='open3'?'Última manga':'Manga '+step.at(-1);
      crest=open;
      summary=place&&step!=='open1'?`Terminaste la manga anterior en P${place}.`:'Suma puntos en las tres mangas del torneo.';
      details=fact('flag-checkered',start)+fact('users-three','4 coches')+`<strong>${score}</strong>`;
      primary=main('play',step==='open1'?'Reanudar':step==='open2'?'Correr manga':'Correr la final');
      showTrack=true;
      break;
    case 'done':
      tag='Club Open';
      title='¡Torneo completado!';
      crest=open;
      summary='Tu Käffa 63 te espera en el garaje.';
      details=fact('flag-checkered',score)+balance;
      primary=main('play','Ir al juego');
      if(challengeDone===false)options+=challenge();
      break;
    default:throw new RangeError('Paso de bienvenida desconocido');
  }
  if(canLeave&&step!=='done')options+=action('home','Dejarlo para más tarde','rw-home');
  const loan=step==='duel'||step==='grid';
  const track=showTrack&&course&&vm.trackName?clubIcon('map-pin')+escape(vm.trackName):'';
  const celebration=step==='gift'||step==='done';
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
        ${step==='duel'?`<img class="rw-rival" src="${renderCar(car,1)}" alt="">`: ''}
        <img class="rw-car" src="${renderCar(car)}" alt="" fetchpriority="high">
        ${step==='gift'?'':`<div class="rw-model">${carName}${loan?'<small>Préstamo</small>':''}</div>`}
      </div>
    </div>
    <div class="rw-panel">
      <div class="rw-facts">${details}</div>
      <p>${summary}</p>
      ${vm.message?`<p role="status">${escape(vm.message)}</p>`:''}
      ${primary}${options}
    </div>
  </section>`;
}
