import {auth,database} from './client.js';
import {snapshot} from './save.js';
import {syncPilot,profileKey} from './sync.js';
import {VEHICLES} from '../../src/game-catalog.js';
import './style.css';
import film from './pursuit.mp4';
import poster from './pursuit.jpg';
import logo from '../../studio/identity/PRL-Pocket-Racing-League.svg';

let sync,active,status='Invitado · Solo en este dispositivo';
const update=text=>{
  status=text;
  document.querySelectorAll('[data-cloud-status]').forEach(el=>el.textContent=text);
};
const msg=e=>({
  invalid_credentials:'Correo o contraseña incorrectos.',
  over_request_rate_limit:'Demasiados intentos. Espera un minuto.',
  user_already_exists:'Prueba a iniciar sesión con ese correo.',
  weak_password:'Usa una contraseña más fuerte.',
  email_address_invalid:'Revisa tu dirección de correo.',
  email_not_confirmed:'Confirma el correo antes de entrar.'
}[e.code]||'No se pudo conectar. Revisa la conexión y vuelve a intentarlo.');
const element=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
function button(parent,label,action){
  const b=element('button',label);
  b.type='button';
  b.className='beta-action';
  b.onclick=event=>{event.stopPropagation();action(b);};
  parent.append(b);
  return b;
}
function modal(title){
  const d=document.createElement('dialog');
  d.className='beta-sheet';
  d.setAttribute('aria-label',title);
  d.append(element('small','PRL   /   BETA'),element('h2',title));
  button(d,'Cerrar',()=>d.close()).classList.add('beta-close');
  d.onclose=()=>d.remove();
  d.addEventListener('keydown',e=>e.stopPropagation());
  d.addEventListener('cancel',e=>{if(d.querySelector('button:disabled'))e.preventDefault();});
  document.body.append(d);
  d.showModal();
  return d;
}
function home(){
  const url=new URL(location.href);
  url.search='';
  if(window.top!==window||new URLSearchParams(location.search).get('vista')==='libre')url.searchParams.set('vista','libre');
  if(location.href===url.href)location.reload();
  else location.replace(url.href);
}
async function logout(){
  const {error}=await auth.signOut({scope:'local'});
  if(error)throw error;
  home();
}
function account(register=false,copyGuest=false){
  const d=modal(active?'Mi cuenta':register?'Crear cuenta':'Iniciar sesión');
  const alert=element('p','');
  alert.role='status';
  async function busy(fn){
    const controls=d.querySelectorAll('button,input');
    controls.forEach(b=>b.disabled=true);
    alert.textContent='Conectando…';
    try{await fn();}catch(e){alert.textContent=msg(e);}
    finally{controls.forEach(b=>b.disabled=false);}
  }
  if(active){
    d.append(element('p',active.email),element('p',status));
    if(sync.conflict){
      d.append(element('p','Otro dispositivo ha cambiado tu partida. Al cargar la nube se conserva una copia local de respaldo.'));
      button(d,'Cargar la nube',()=>busy(async()=>{await sync.recover();home();}));
      button(d,'Descargar mi copia local',()=>{
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot(sync.store))],{type:'application/json'}));
        a.download='PRL-partida.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
      });
    }else button(d,'Guardar ahora',()=>busy(async()=>{await sync.flush();alert.textContent=status;}));
    button(d,'Cerrar sesión',()=>busy(async()=>{
      if(!await sync.flush()&&!confirm('Quedan cambios locales sin sincronizar. ¿Salir y conservarlos en este dispositivo?')){alert.textContent=status;return;}
      await logout();
    }));
  }else{
    const form=document.createElement('form');
    form.innerHTML=`
      ${register?'<label>Alias público<input name="pilot" autocomplete="nickname" minlength="2" maxlength="20" required></label>':''}
      <label>Correo<input type="email" name="email" autocomplete="username" required></label>
      <label>Contraseña<input type="password" name="password" autocomplete="${register?'new':'current'}-password" minlength="8" required></label>
      ${register&&localStorage.getItem(profileKey)?`<label class="beta-import"><input type="checkbox" name="copy" ${copyGuest?'checked':''}> Copiar mi partida de invitado</label>`:''}
      <p>Tu progreso es privado. En Libre se comparten tu alias, coche y mejor tiempo. Durante la beta el correo no se verifica.</p>
      <button class="beta-action" type="submit">${register?'Crear cuenta':'Entrar'}</button>`;
    d.append(form);
    form.onsubmit=event=>{
      event.preventDefault();
      const f=new FormData(form),name=f.get('pilot')?.trim();
      if(register&&(!name||name.length<2||/[<>@\x00-\x1f]/.test(name))){alert.textContent='Elige un alias de 2 a 20 caracteres sin correo.';return;}
      busy(async()=>{
        const copy=f.has('copy')?snapshot(localStorage):null;
        const credentials={email:f.get('email').trim(),password:f.get('password')};
        const {data,error}=register?await auth.signUp(credentials):await auth.signInWithPassword(credentials);
        if(error)throw error;
        if(!data.session){alert.textContent='Revisa tu correo para confirmar el registro.';return;}
        const pilot=syncPilot(localStorage,data.user.id,database(data.user.id),update);
        if(register){
          const initial=copy??{version:1,values:{}};
          if(initial.values[profileKey]){
            const state=JSON.parse(initial.values[profileKey]);
            state.name=name||state.name;
            initial.values[profileKey]=JSON.stringify(state);
          }else{
            const {League}=await import('../../src/league.js');
            const fresh=new League(null,{welcome:true});
            fresh.state.name=name||'Piloto';
            initial.values[profileKey]=JSON.stringify(fresh.state);
          }
          pilot.store.restore(initial,0);
          pilot.store.markDirty();
          await pilot.flush();
        }
        home();
      });
    };
    button(d,register?'Ya tengo cuenta':'Crear cuenta',()=>{d.close();account(!register,copyGuest);});
  }
  d.append(alert);
}
async function ranking(track){
  if(!active)return account();
  const d=modal('Récords de Libre');
  const note=element('p','Cargando…');
  d.append(note);
  try{
    await sync.flush();
    const rows=await sync.board(track.id);
    note.textContent=rows.length?'Marcas de beta sin verificar · Mejor tiempo por piloto':'Todavía no hay marcas. ¡Abre la clasificación!';
    for(const r of rows){
      const line=element('div','');
      line.className='beta-row'+(r.mine?' mine':'');
      const car=VEHICLES.find(v=>v.id===r.car);
      const time=Math.floor(r.ms/60000)+':'+(r.ms%60000/1000).toFixed(3).padStart(6,'0');
      line.append(element('b',r.place+'º'),element('strong',r.nickname),element('span',car?.modelName||car?.name||r.car),element('b',time));
      d.append(line);
    }
  }catch(e){note.textContent=msg(e);}
}
function welcome(hub,step){
  if(active){
    const header=hub.querySelector('.rw-stage header');
    if(header)button(header,'Mi cuenta',()=>account()).classList.add('beta-welcome');
    return;
  }
  if(step!=='cup1'||localStorage.getItem('prl.beta.invited'))return;
  localStorage.setItem('prl.beta.invited','1');
  const d=modal('Pilotos fundadores');
  d.append(element('p','Gracias por probar Pocket Racing League. Crea tu cuenta para guardar el coche que acabas de recibir y seguir jugando en otro dispositivo.'));
  button(d,'Crear cuenta y guardar',()=>{d.close();account(true,true);});
  button(d,'Seguir como invitado',()=>d.close());
}
async function landing(){
  const url=new URL(location.href);
  if([...url.searchParams.keys()].some(k=>!['vista','v','utm_source','utm_campaign','utm_medium'].includes(k)))return;
  document.getElementById('game-loading-style')?.remove();
  const hidden=[...document.body.children].filter(el=>!el.inert);
  hidden.forEach(el=>el.inert=true);
  const panel=element('section','');
  panel.className='beta-start';
  panel.innerHTML=`<video class="beta-film" poster="${poster}" muted loop playsinline preload="none" aria-hidden="true"></video>
    <img class="beta-logo" src="${logo}" alt="Pocket Racing League">
    <div class="beta-controls"><h1>Solo una <span>vuelta más.</span></h1></div>`;
  const video=panel.querySelector('video');
  video.muted=true;
  const toggle=button(panel,'▶',()=>{
    if(video.paused)play();else video.pause();
  });
  toggle.classList.add('beta-toggle');
  function label(){
    toggle.textContent=video.paused?'▶':'Ⅱ';
    toggle.setAttribute('aria-label',video.paused?'Reproducir vídeo':'Pausar vídeo');
  }
  function play(){
    if(!video.hasAttribute('src'))video.src=film;
    video.play().catch(label);
  }
  label();
  video.onplay=video.onpause=label;
  video.onerror=()=>{toggle.hidden=true;};
  const controls=panel.querySelector('.beta-controls');
  document.body.append(panel);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData)play();
  await new Promise(resolve=>{
    button(controls,localStorage.getItem(profileKey)?'Continuar':'Jugar',()=>{
      hidden.forEach(el=>el.inert=false);
      video.pause();
      video.removeAttribute('src');
      video.load();
      panel.remove();
      resolve();
    }).classList.add('beta-play');
    button(controls,'Iniciar sesión',()=>account());
    button(controls,'Crear cuenta',()=>account(true));
  });
}
function mount(hub,track){
  const title=hub.querySelector('.pit-driver-profile .prl-name');
  if(title){
    const card=element('div','');
    card.className='beta-card';
    const label=element('span',status);
    label.dataset.cloudStatus='';
    card.append(label);
    button(card,active?'Mi cuenta':'Iniciar sesión',()=>account());
    if(!active)button(card,'Crear cuenta',()=>account(true));
    title.after(card);
  }
  const pit=hub.querySelector('.free-pit');
  if(track&&!track.savedEditor&&pit?.querySelector('.free-cover'))
    button(pit,active?'Clasificación online ›':'Entrar para ver récords online ›',()=>ranking(track));
}
export async function prepare(){
  try{
    if(sessionStorage.getItem('prl.cheats.v1/active')==='1')return;
    const {data:{session}}=await auth.getSession();
    if(session){
      active=session.user;
      sync=syncPilot(localStorage,active.id,database(active.id),update);
      auth.onAuthStateChange((event,next)=>{
        if(event==='SIGNED_OUT'||(next&&next.user.id!==active?.id))location.reload();
      });
      let loaded;
      try{loaded=await sync.pull();}
      catch{
        if(!sync.store.read())throw Error('offline');
        update('Sin conexión · Copia local');
      }
      if(loaded===false)sync.store.restore({version:1,values:{}},0);
      if(!sync.conflict)sync.flush();
      addEventListener('online',sync.flush);
      document.addEventListener('visibilitychange',()=>sync.flush());
      setInterval(()=>{if(sync.store.read()?.dirty||status.includes('Reintentar'))sync.flush();},30000);
    }
    window.prlBeta={mount,welcome,store:sync?.store};
    if(!active)await landing();
  }catch{
    active=null;
    update('Sin conexión · Invitado');
    window.prlBeta={mount};
  }
}
