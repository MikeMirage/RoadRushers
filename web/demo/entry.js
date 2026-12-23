import {advance,build,carId,configure,fresh,jobs,collection,stages,topics,valid} from './tour.js';
import {url,key} from '../public-api.js';
import logo from '../../studio/identity/PRL-Azul.svg';
import poster from '../beta/pursuit.jpg';
import './style.css';

const saveKey='prl.demo.tour.v1';
const number=i=>String(i).padStart(2,'0');
const button=(text,action='next')=>`<button type="button" class="dt-action" data-act="${action}">${text}<span aria-hidden="true">❯❯</span></button>`;
const rail=n=>`<div class="dt-rail" aria-label="Carrera ${Math.min(n+1,6)} de 6">${stages.map((s,i)=>`<i class="${i<n?'done':i===n?'current':''}"></i>`).join('')}</div>`;
function memory(){
  const data=new Map();
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}
function read(){
  try{const state=JSON.parse(sessionStorage.getItem(saveKey));if(valid(state))return state;}catch{}
  return fresh();
}
function save(state){
  sessionStorage.setItem(saveKey,JSON.stringify(state));
}
function message(panel,text){
  const el=panel.querySelector('[role=status]');
  if(el)el.textContent=text;
}
function survey(panel,s,move){
  panel.innerHTML=`<small>PRL / DEMO · 06 DE 06</small><h1>Tu opinión</h1>
    <p>Antes de volver a correr, valora la demo. 1 es la nota más baja y 5 la más alta.</p>
    <form>${topics.map((topic,i)=>`<fieldset><legend>${number(i+1)} · ${topic}</legend>
      <div>${[1,2,3,4,5].map(n=>`<label><input type="radio" name="q${i}" value="${n}" required aria-label="${n} de 5"><span aria-hidden="true">★</span></label>`).join('')}</div></fieldset>`).join('')}
    <label class="dt-notes">¿Qué cambiarías? <small>Opcional</small><textarea name="notes" maxlength="1500" rows="4" placeholder="Cuéntanos qué te ha gustado o qué te ha fallado."></textarea></label>
    <p>El equipo de PRL guardará tus respuestas para mejorar el juego. El borrador se conserva en esta pestaña hasta enviarlo. Evita incluir datos personales.</p>
    <p role="status"></p><button class="dt-action" type="submit">Enviar valoración</button></form>`;
  const form=panel.querySelector('form');
  const draftKey=saveKey+'.draft';
  const collect=()=>{
    const values=new FormData(form);
    return {submission_id:s.id,scores:topics.map((_,i)=>Number(values.get('q'+i))),notes:values.get('notes')};
  };
  try{
    const draft=JSON.parse(sessionStorage.getItem(draftKey));
    if(draft?.submission_id===s.id&&Array.isArray(draft.scores)){
      topics.forEach((_,i)=>{
        const score=draft.scores[i];
        if(Number.isInteger(score)&&score>=1&&score<=5)form.elements['q'+i].value=String(score);
      });
      if(typeof draft.notes==='string')form.elements.notes.value=draft.notes.slice(0,1500);
    }
  }catch{ /* Ignore a corrupt or unavailable draft. */ }
  form.oninput=()=>{
    try{sessionStorage.setItem(draftKey,JSON.stringify(collect()));}
    catch{message(panel,'El borrador no se pudo guardar. Mantén esta página abierta.');}
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    const submit=form.querySelector('button');
    if(submit.disabled)return;
    const payload=collect();
    payload.notes=payload.notes.trim();
    const controls=[...form.elements];
    for(const control of controls)control.disabled=true;
    message(panel,'Enviando…');
    try{
      const response=await fetch(url+'/rest/v1/rpc/prl_demo_feedback_v1',{
        method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
        body:JSON.stringify(payload),signal:AbortSignal.timeout(15000),credentials:'omit',referrerPolicy:'no-referrer'
      });
      if(!response.ok)throw Error();
      sessionStorage.removeItem(draftKey);
      move('sent');
    }catch{
      message(panel,'No se ha podido confirmar el envío. Revisa la conexión y vuelve a intentarlo.');
      for(const control of controls)control.disabled=false;
    }
  };
}
function garage(panel,s,move){
  panel.innerHTML=`<small>03 / 06 · GARAJE</small><h1>Silver S15</h1>
  <div class="dt-stage"></div><div class="dt-job"></div>`;
  const box=panel.querySelector('.dt-job');
  const stage=panel.querySelector('.dt-stage');
  const preview=new Image();
  preview.alt='Silver S15';
  preview.src=new URL('../../src/workshop-thumbs/s15-0.webp',import.meta.url).href;
  stage.append(preview);
  stage.setAttribute('aria-busy','true');
  let draw;
  function refreshCar(){
    if(!draw)return;
    try{
      draw(build(s.installed).kit,s.installed);
      preview.remove();
    }catch{
      draw=null;
      stage.replaceChildren(preview);
    }
  }
  function step(){
    const n=s.installed,job=jobs[n];
    refreshCar();
    box.innerHTML=`<small>${n<3?'Mecánica':n<6?'Estética':'Preparado'} · ${n}/6</small>
      <h2>${job?.[0]??'Listo para el Atlas'}</h2><p>${job?.[1]??'Tres tramos largos con tu nueva configuración.'}</p>
      <div class="dt-parts">${jobs.map(([name],i)=>`<span class="${i<n?'done':''}">${i<n?'✓ ':''}${name}</span>`).join('')}</div>
      ${button(job?'Instalar':'Correr · 04 / 06')}`;
    const action=box.querySelector('button');
    action.onclick=()=>{
      if(!job)return move('play');
      action.disabled=true;
      Object.assign(s,advance(s,'install'));save(s);step();
      const next=box.querySelector('button');
      next.disabled=true;
      setTimeout(()=>{next.disabled=false;next.focus({preventScroll:true});},450);
    };
  }
  step();
  // Installing is independent of the 3D download. Render the latest kit once,
  // even when the player has already advanced several steps on a slow link.
  import('./studio.js').then(({studio})=>{
    if(!stage.isConnected||s.screen!=='garage')return;
    draw=studio(stage);
    refreshCar();
  }).catch(()=>stage.replaceChildren(preview)).finally(()=>stage.removeAttribute('aria-busy'));
}
async function prizes(panel,s){
  const {owned,credits,gems}=collection(s);
  const {VEHICLES}=await import('../../src/game-catalog.js');
  const {workshopLiveryThumb}=await import('../../src/workshop-thumbs.js');
  globalThis.prlLoading?.warmGarage(()=>panel.isConnected,()=>import('./studio.js'));
  panel.innerHTML=`<small>PRL / DEMO · 06 DE 06</small><h1>¡Cinco coches nuevos!</h1>
    <div class="dt-fleet">${owned.slice(1).map((id,i)=>{
      const v=VEHICLES.find(c=>c.id===id);
      return `<button class="dt-prize" style="--i:${i}" data-model="${v.model}" type="button"><img src="${workshopLiveryThumb(v.model,0)}" alt=""><span>${v.name}</span></button>`;
    }).join('')}</div>
    <h2>${credits.toLocaleString("es-ES")} CR · ${gems} gemas</h2><p>Toca un coche para verlo. Premios exclusivos de esta partida de demo.</p>
    ${button('Volver a jugar','replay')}
    <dialog class="dt-inspect"><h2></h2><div class="dt-stage"></div><button class="dt-action" type="button">Cerrar</button></dialog>`;
  const dialog=panel.querySelector('dialog'),host=dialog.querySelector('.dt-stage');
  let draw,selection=0;
  dialog.querySelector('button').onclick=()=>dialog.close();
  for(const prize of panel.querySelectorAll('.dt-prize'))prize.onclick=async()=>{
    const ticket=++selection;
    dialog.querySelector('h2').textContent=prize.textContent;
    // Reuse the already loaded card while the 3D module travels over the network.
    host.querySelector('img')?.remove();
    const preview=prize.querySelector('img').cloneNode();
    host.append(preview);
    host.setAttribute('aria-busy','true');
    dialog.showModal();
    try{
      const {studio}=await import('./studio.js');
      if(!dialog.open||ticket!==selection)return;
      draw??=studio(host);
      draw({},0,prize.dataset.model);
      preview.remove();
    }catch{
      // The card stays usable offline and on devices without WebGL.
    }finally{
      if(ticket===selection)host.removeAttribute('aria-busy');
    }
  };
}
export async function prepare(){
  history.replaceState(null,'',location.pathname);
  document.title='Demo · Pocket Racing League';
  document.body.dataset.tour='true';
  const s=read(),n=s.results.length;
  let moving=false;
  function move(event,data){
    if(moving)return;
    const next=advance(s,event,data);
    save(next);moving=true;location.reload();
  }
  if(s.screen==='drive'){
    const storage=memory();
    storage.setItem('prl.p2.garage.1.'+carId,JSON.stringify({...build(s.installed).kit,model:'s15'}));
    window.prlDemo={storage,
      get stage(){return stages[s.results.length];},
      prepareRace(create,vehicles,upgrade){
        const stage=this.stage;
        return configure(create(stage.track,carId,Math.max(3,stage.count-1),stage.qualifying),vehicles,upgrade,s);
      },
      exit:()=>move('exit'),
      result(host,report,retry,continueRace){
        const n=s.results.length,stage=this.stage;
        const place=report.position,seconds=report.totalTime;
        const next=n===2?'Abrir garaje':n===5?'Recoger premios':'Siguiente · '+stages[n+1].title;
        host.innerHTML=`<section class="dt-result"><small>${number(n+1)} / 06 · ${stage.mode}</small>
          <h2 tabindex="-1">${stage.title}</h2>${rail(n+1)}
          <strong>${place}º / ${stage.count} · ${Math.floor(seconds/60)}:${(seconds%60).toFixed(2).padStart(5,'0')}</strong>
          ${button(next)}<button class="dt-retry">Repetir carrera</button></section>`;
        host.querySelector('.dt-action').onclick=async e=>{
          if(moving)return;
          const upcoming=advance(s,'finish',{seconds,place});
          if(upcoming.screen!=='drive')return move('finish',{seconds,place});
          // Checkpoint before swapping scenes. A reload resumes the next grid.
          save(upcoming);
          moving=true;
          Object.assign(s,upcoming);
          e.currentTarget.textContent='Preparando '+this.stage.title+'…';
          for(const b of host.querySelectorAll('button'))b.disabled=true;
          const loading=globalThis.prlLoading;
          const done=loading?.begin('Preparando '+this.stage.title,document.body,0);
          try{
            await loading?.paint();
            await continueRace();
            moving=false;
          }catch{
            location.reload();
          }finally{done?.();}
        };
        host.querySelector('.dt-retry').onclick=retry;
      }};
    return;
  }
  document.getElementById('game-loading-style')?.remove();
  for(const node of document.body.children)node.inert=true;
  const root=document.createElement('main');
  root.id='dt-screen';
  root.innerHTML='<section></section>';
  document.body.append(root);
  const panel=root.firstElementChild;
  try{save(s);}catch{
    panel.innerHTML='<h1>Activa el almacenamiento</h1><p>La demo necesita guardar el progreso en esta pestaña.</p>';
    return new Promise(()=>{});
  }
  if(s.screen==='survey')survey(panel,s,move);
  else if(s.screen==='garage')garage(panel,s,move);
  else if(s.screen==='prizes'){
    const loaded=globalThis.prlLoading?.begin('Preparando premios',root,0);
    try{await prizes(panel,s);}finally{loaded?.();}
  }
  else if(s.screen==='thanks')panel.innerHTML=`<img class="dt-logo" src="${logo}" alt="PRL"><h1>¡Gracias por jugar!</h1><p>Hemos recibido tu valoración. Nos ayudará a mejorar Pocket Racing League.</p>${button('Nueva demo','restart')}`;
  else{
    const stage=stages[n];
    root.style.setProperty('--poster',`url("${poster}")`);
    root.className='dt-cover';
    panel.innerHTML=`<img class="dt-logo" alt="Pocket Racing League" src="${logo}">
      <small>DEMO · SILVER S15</small><h1>${n?stage.title:'Solo una<br> vuelta más.'}</h1>
      ${rail(n)}<p>${n?stage.mode+' · '+stage.count+' coches':'6 carreras · 6 mejoras · 5 coches de premio'}</p>
      ${button(s.screen==='intro'?'Jugar':'Continuar · '+number(n+1)+' / 06','play')}`;
  }
  panel.onclick=e=>{const action=e.target.closest('[data-act]')?.dataset.act;if(action&&action!=='next')move(action);};
  return new Promise(()=>{});
}
