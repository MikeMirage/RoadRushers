import {passwordIssue,minLength,openRecovery,changePassword} from './password.js';
import {auth,database,temporaryAuth} from './client.js';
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
  same_password:'Elige una contraseña distinta de la actual.',
  over_email_send_rate_limit:'Espera unos minutos antes de pedir otro correo.',
  reauthentication_needed:'Vuelve a iniciar sesión para cambiar la contraseña.',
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
function secretFields(form,current=false){
  form.insertAdjacentHTML('beforeend',`
    ${current?'<label>Contraseña actual<input type="password" name="current" autocomplete="current-password" required></label>':''}
    <label>${current?'Nueva contraseña':'Contraseña'}<input type="password" name="password" autocomplete="new-password" minlength="${minLength}" required></label>
    <label>Repetir contraseña<input type="password" name="repeat" autocomplete="new-password" required></label>
    <label class="beta-import"><input type="checkbox" name="show"> Mostrar contraseñas</label>
    <p class="beta-hint" role="status">Usa al menos ${minLength} caracteres.</p>`);
  const {password,repeat,show}=form.elements;
  show.onchange=()=>{
    for(const input of [form.elements.current,password,repeat])if(input)input.type=show.checked?'text':'password';
  };
  form.addEventListener('input',()=>{
    const issue=passwordIssue(password.value,repeat.value,form.elements.current?.value);
    const hint=form.querySelector('.beta-hint');
    hint.textContent=!repeat.value&&password.value.length>=minLength?'Repite la contraseña para confirmarla.':issue||'Contraseñas válidas y coincidentes.';
    hint.classList.toggle('ok',!issue);
    repeat.setCustomValidity(repeat.value?issue:'');
  });
}
function passwordDialog(title,action){
  const d=modal(title),form=element('form',''),notice=element('p','');
  notice.role='status';
  d.append(form,notice);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(d.hasAttribute('aria-busy'))return;
    const values=Object.fromEntries(new FormData(form));
    const controls=d.querySelectorAll('button,input');
    d.setAttribute('aria-busy','true');
    controls.forEach(c=>c.disabled=true);
    notice.textContent='Conectando…';
    try{await action(values,form,notice);}
    catch(error){notice.textContent=msg(error);}
    finally{controls.forEach(c=>c.disabled=false);d.removeAttribute('aria-busy');}
  };
  return {d,form,notice};
}
function emailHelp(){
  const d=modal('Encontrar mi correo');
  d.append(element('p','Si sigues conectado en otro dispositivo, abre Perfil y pulsa «Mi cuenta» para ver tu correo.'),
    element('p','También puedes buscar «Pocket Racing League» en tus buzones. Si jugaste como invitado, la partida solo está en ese dispositivo.'));
  button(d,'Volver',()=>d.close());
  const link=element('a','Contactar con soporte');
  link.href='mailto:support@pocketracingleague.com';
  link.className='beta-help';
  d.append(link,element('p','Nunca compartas contraseñas ni enlaces de recuperación.'));
}
function forgot(email=''){
  const {d,form}=passwordDialog('Recuperar contraseña',async({email},form,notice)=>{
    const {error}=await auth.resetPasswordForEmail(email.trim(),{redirectTo:location.origin+location.pathname});
    if(error&&error.code!=='user_not_found')throw error;
    form.remove();
    d.querySelector('.beta-help')?.remove();
    notice.textContent='Si existe una cuenta con ese correo, recibirás un enlace de un solo uso. Revisa también el spam.';
    button(d,'Volver al inicio de sesión',()=>{d.close();account();});
  });
  form.innerHTML='<label>Correo<input type="email" name="email" autocomplete="email" required></label><button class="beta-action" type="submit">Enviar enlace</button>';
  form.elements.email.value=email;
  button(d,'No recuerdo mi correo',emailHelp).classList.add('beta-help');
  form.elements.email.focus();
  return d;
}
function editPassword(user,recovery){
  const {d,form}=passwordDialog(recovery?'Nueva contraseña':'Cambiar contraseña',async({password,repeat,current},form,notice)=>{
    const issue=passwordIssue(password,repeat,current);
    if(issue){notice.textContent=issue;return;}
    if(recovery){
      const {error}=await recovery.updateUser({password});
      if(error){
        if(error.status===401||error.status===403||error.code==='session_not_found'){
          form.remove();
          notice.textContent='La sesión ha caducado.';
          button(d,'Solicitar otro enlace',()=>forgot(user.email).addEventListener('close',()=>d.close(),{once:true}));
          return;
        }
        throw error;
      }
    }else{
      const check=temporaryAuth();
      try{await changePassword(check,user,current,password);}
      finally{await check.signOut({scope:'local'}).catch(()=>{});}
    }
    form.remove();
    notice.textContent='Contraseña actualizada.';
    button(d,recovery?'Continuar':'Volver a mi cuenta',()=>{
      d.close(recovery?'login':'');
      if(!recovery)account();
    });
  });
  form.append(element('p',user.email));
  secretFields(form,!recovery);
  form.insertAdjacentHTML('beforeend','<button class="beta-action" type="submit">Guardar contraseña</button>');
  return d;
}
async function recover(tokens){
  document.body.classList.add('beta-recovery');
  document.getElementById('game-loading-style')?.remove();
  const client=temporaryAuth();
  try{
    const user=await openRecovery(client,tokens);
    const d=editPassword(user,client);
    await new Promise(resolve=>d.addEventListener('close',resolve,{once:true}));
    if(d.returnValue==='login')return user.email;
  }catch(error){
    const d=modal('Recuperar contraseña');
    d.append(element('p',error.status===0?'Sin conexión. Vuelve a abrir el enlace desde tu correo.':'El enlace ya se ha usado o ha caducado.'));
    button(d,'Solicitar otro enlace',()=>forgot().addEventListener('close',()=>d.close(),{once:true}));
    await new Promise(resolve=>d.addEventListener('close',resolve,{once:true}));
  }finally{
    document.body.classList.remove('beta-recovery');
    await client.signOut({scope:'local'}).catch(()=>{});
  }
}

function account(register=false,copyGuest=false,email=''){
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
    button(d,'Cambiar contraseña',()=>{d.close();editPassword(active);});
    button(d,'Cerrar sesión',()=>busy(async()=>{
      if(!await sync.flush()&&!confirm('Quedan cambios locales sin sincronizar. ¿Salir y conservarlos en este dispositivo?')){alert.textContent=status;return;}
      await logout();
    }));
  }else{
    const form=document.createElement('form');
    form.innerHTML=`
      ${register?'<label>Alias público<input name="pilot" autocomplete="nickname" minlength="2" maxlength="20" required></label>':''}
      <label>Correo<input type="email" name="email" autocomplete="username" required></label>
      ${register?'':'<label>Contraseña<input type="password" name="password" autocomplete="current-password" required></label>'}`;
    if(register){
      form.prepend(element('p','Únete a la alfa y recibirás The Founders Edition, un pack exclusivo para los primeros pilotos.'));
      secretFields(form);
    }
    form.insertAdjacentHTML('beforeend',`
      ${register&&localStorage.getItem(profileKey)?`<label class="beta-import"><input type="checkbox" name="copy" ${copyGuest?'checked':''}> Copiar mi partida de invitado</label>`:''}
      <p>Tu progreso es privado. En Libre se comparten tu alias, coche y mejor tiempo. Durante la beta el correo no se verifica.</p>
      <button class="beta-action" type="submit">${register?'Crear cuenta':'Entrar'}</button>`);
    form.elements.email.value=email;
    d.append(form);
    form.onsubmit=event=>{
      event.preventDefault();
      const f=new FormData(form),name=f.get('pilot')?.trim();
      if(register&&(!name||name.length<2||/[<>@\x00-\x1f]/.test(name))){alert.textContent='Elige un alias de 2 a 20 caracteres sin correo.';return;}
      if(register){
        const issue=passwordIssue(f.get('password'),f.get('repeat'));
        if(issue){alert.textContent=issue;return;}
      }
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
    if(!register)button(d,'¿Olvidaste la contraseña?',()=>{d.close();forgot(form.elements.email.value);});
    if(!register)button(d,'No recuerdo mi correo',emailHelp).classList.add('beta-help');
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
async function landing(loginEmail){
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
    if(loginEmail)account(false,false,loginEmail);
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
export async function prepare(recovery){
  const loginEmail=recovery?await recover(recovery):null;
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
    if(!active)await landing(loginEmail);
  }catch{
    active=null;
    update('Sin conexión · Invitado');
    window.prlBeta={mount};
  }
}
