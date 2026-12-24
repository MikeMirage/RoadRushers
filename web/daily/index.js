import {encodeReplay,rivalsFrom} from './replay.js';
import {leader,rankingRow} from './leader.js';
import {VEHICLES} from '../../src/game-catalog.js';
import {garageClass,garageClasses,garageClassLabel} from '../../src/garage-order.js';
import {globe,flag} from './globe.js';
const cars=new Map(VEHICLES.map(car=>[car.id,car]));
const categoryName=id=>id==='all'?'General':garageClassLabel(id);
import {sameAudience,countdown,challenge,utcDay,levels,areas,scopes,localScope,clock,standings} from './calendar.js';
import './style.css';

const photo=c=>'url("'+import.meta.env.BASE_URL+'assets/prl/courses/'+c.photo+'.webp")';
const logo=new URL('../../studio/identity/PRL-Nieve.svg',import.meta.url).href;
const privateMode=()=>({scope:'private',zones:{}});
export function createDaily(rpc,login){
  let run,dialog,course=challenge(utcDay()),profile=privateMode(),online=false;
  let board='world',last=null,busy=false,version=0;
  const queue=new Map();
  let best=0,names={},balance=()=>0;
  let car=cars.get('fairwind'),category='all',alerts=[],checkAt=0;
  const scopeName=id=>names[id]||levels[id];
  function updateAlerts(){
    const node=dialog?.querySelector('.dw-alert');
    if(node){
      node.hidden=!alerts.length;
      node.textContent=alerts.length?'Han superado tu récord · '+alerts.map(a=>scopeName(a.scope)+' / '+categoryName(a.category)).join(' · '):'';
    }
    const badge=document.querySelector('.dw-tile small');
    if(badge)badge.textContent=alerts.length?'Récord superado · '+alerts.length:'3 vueltas · 100 CR';
  }
  async function checkAlerts(force=false){
    if(!rpc||(!force&&Date.now()<checkAt))return;
    checkAt=Date.now()+60000;
    const token=checkAt;
    try{
      const data=await rpc('prl_daily_alerts');
      if(token!==checkAt||!Array.isArray(data))return;
      alerts=data.filter(a=>Object.hasOwn(levels,a.scope)&&[...garageClasses,'all'].includes(a.category));
      updateAlerts();
    }catch{/* Standings remain available independently. */}
  }
  function mount(hub){
    const choices=hub.querySelector('.career-choices');
    if(!choices||hub.querySelector('.dw-tile'))return;
    const tile=document.createElement('button');
    tile.type='button';
    tile.className='dw-tile';
    tile.style.setProperty('--shot',photo(challenge(utcDay())));
    tile.innerHTML='<div class="dw-orbit">'+globe('world',{})+'</div><div class="dw-title">Reto mundial<small>3 vueltas · 100 CR</small></div><b>❯❯</b>';
    tile.onclick=e=>{e.stopPropagation();open();};
    choices.before(tile);updateAlerts();void checkAlerts();
  }
  let timer,offset=0,claim,winnings=[],prizeError=false,showGarage;
  function tick(){
    const node=el('.dw-clock');
    if(!node||!dialog.open){clearInterval(timer);return;}
    const counter=countdown(course.day,Date.now()+offset);
    node.textContent=counter;
    node.classList.toggle('urgent',counter.startsWith('00:'));
    if(counter==='00:00:00'){
      clearInterval(timer);
      el('.dw-run').textContent='Ver nuevo circuito';
      el('.dw-run').disabled=busy;
      el('.dw-run').onclick=open;
    }
  }
  function bind(fn,getBalance,claimDailyPrizes,openDailyGarage){
    showGarage=openDailyGarage;
    claim=claimDailyPrizes;
    balance=getBalance;
    run=fn;
    if(new URLSearchParams(location.search).get('abrir')==='mundial')queueMicrotask(open);
  }
  const el=sel=>dialog.querySelector(sel);
  function close(){clearInterval(timer);version++;dialog?.close();dialog?.remove();}
  function shell(){
    if(dialog?.open)return;
    dialog=document.createElement('dialog');
    dialog.className='dw';
    dialog.setAttribute('aria-label','Reto mundial');
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.oncancel=e=>{e.preventDefault();if(!busy)close();};
    document.body.append(dialog);
    dialog.showModal();
  }
  function notice(msg){el('.dw-status').textContent=msg;}
  function lock(value){
    busy=value;
    for(const node of dialog.querySelectorAll('button,select'))node.disabled=value||(node.matches('.dw-run')&&balance()<course.fee);
  }
  function header(){
    dialog.style.setProperty('--shot',photo(course));
    return '<header><img src="'+logo+'" alt="PRL"><strong>Reto mundial</strong><button type="button" aria-label="Cerrar" class="dw-close">×</button></header>';
  }
  function render(msg=''){
    const pending=queue.values().next().value;
    const publicRun=online&&profile.scope!=='private';
    const available=scopes(profile);
    if(!available.includes(board))board='world';
    dialog.classList.toggle('dw-ranked',publicRun);
    dialog.innerHTML=header()+`
      <section class="dw-hero"><div class="dw-orbit">${globe(board,profile.zones)}</div><small>${course.region} · 3 vueltas</small>
      <h2>${course.name}</h2><p>Cuenta tu mejor vuelta</p></section>
      <div class="dw-meta"><span>${course.day.split('-').reverse().join('/')}</span><b>Termina en <time class="dw-clock" role="timer"></time></b></div>
      <section class="dw-body">
        ${publicRun?`<div class="dw-pole"></div><div class="dw-options"><div class="dw-flag">${flag(board,profile.zones)}</div><select class="dw-scope" aria-label="Clasificación">${available.map(key=>'<option value="'+key+'" '+(board===key?'selected':'')+'>'+levels[key]+'</option>').join('')}</select><select aria-label="Categoría" class="dw-category">${['all',...garageClasses].map(id=>'<option value="'+id+'">'+categoryName(id)+'</option>').join('')}</select><button class="dw-refresh" aria-label="Actualizar">↻</button></div>
        <p class="dw-alert" hidden></p><div class="dw-table" aria-live="polite"></div><nav class="dw-pages" aria-label="Puestos"></nav><p class="dw-gap"></p>`:
        '<p>Completa tres vueltas. Cada salida cuesta 100 CR, aunque abandones.</p>'}
        ${publicRun?'<div class="dw-purse"><strong>★ Nº 1 mundial</strong> 25.000 CR + 100 gemas<small>Por clase · 10.000 CR + 40 gemas · Un premio al cierre</small></div>':''}
        ${winnings.map(w=>'<div class="dw-crown">★ Campeón mundial · '+categoryName(w.category)+'<br>+'+w.credits+' CR · +'+w.gems+' gemas</div>').join('')}
        ${prizeError?'<p>Premios sin confirmar. Vuelve a abrir el reto para consultarlos.</p>':''}
        <p role="status" class="dw-status"></p>

        ${publicRun&&pending?'<button class="dw-resend">Reenviar marca · '+clock(pending.millis)+'</button>':''}
        <div class="dw-stats"><div><small>Último intento</small><strong>${last&&!last.valid?'No válido':clock(last?.ms)}</strong></div>
        <div><small>Sesión</small><strong>${clock(best||null)}</strong></div><div><small>Posición</small><strong class="dw-place">—</strong></div></div>
        ${last?.laps?'<div class="dw-laps">'+last.laps.map((ms,i)=>'<span class="'+(ms&&ms===last.ms?'dw-fast':'')+'">V'+(i+1)+' · '+clock(ms)+'</span>').join('')+'</div>':''}
        <button class="dw-settings"></button>
        <p class="dw-help">${publicRun?'Alfa · Marcas provisionales. Hasta dos fantasmas por delante y dos por detrás. Tu mejor vuelta por clase también compite en la general. Abandonar consume la entrada.':online?'Al entrar al mundial se publican tu alias, coche y tiempo. Tus vecinos de clasificación pueden correr contra tu fantasma. GPS opcional.':'Práctica privada · Inicia sesión o crea una cuenta para competir.'}</p>
      </section>
      <footer>
        <div class="dw-choice">
          <button type="button" class="dw-garage">
            <img alt="" src="${import.meta.env.BASE_URL}assets/prl/shots/${car.model}/ataque.webp">
            <span><small>Ir al garaje ›</small><strong></strong></span>
          </button>
          <small class="dw-wallet">Saldo<strong>${balance()} CR</strong></small>
        </div>
        <button class="dw-run">${balance()<course.fee?'Faltan '+(course.fee-balance())+' CR':(!publicRun?'Entrenar':last?'Repetir':'Correr')+' · 100 CR'}<span>❯❯</span></button></footer>`;
    el('.dw-close').onclick=close;
    el('.dw-run').onclick=start;
    el('.dw-run').disabled=balance()<course.fee;
    if(publicRun&&pending){
      const message=el('.dw-status');
      el('.dw-table').before(message);
      message.after(el('.dw-resend'));
    }
    const garage=el('.dw-garage');
    garage.querySelector('strong').textContent=car.modelName;
    garage.onclick=chooseCar;
    // Load the saved livery only after the game and workshop storage are ready.
    const chosen=car;
    import('../../src/workshop-thumbs.js').then(({workshopThumb})=>{
      if(garage.isConnected&&chosen===car)garage.querySelector('img').src=workshopThumb(chosen.id,'meta');
    }).catch(()=>{});
    el('.dw-settings').textContent=!rpc?'Iniciar sesión para competir':!online?'Reconectar':publicRun?'Mi zona y privacidad':'Entrar al mundial';
    el('.dw-settings').onclick=!rpc?()=>{close();login();}:!online?()=>open():publicRun?settings:()=>choose('world',{});
    notice(msg);
    if(publicRun){
      if(pending)el('.dw-resend').onclick=submit;
      updateAlerts();void checkAlerts(true);
      for(const option of el('.dw-scope').options){
        if(names[option.value])option.textContent=names[option.value];
      }
      el('.dw-category').value=category;
      el('.dw-category').onchange=e=>{category=e.target.value;refresh();};
      el('.dw-scope').onchange=e=>{
        board=e.target.value;
        el('.dw-flag').innerHTML=flag(board,profile.zones);
        el('.dw-orbit').innerHTML=globe(board,profile.zones);
        refresh();
      };
      el('.dw-refresh').onclick=()=>open();
      refresh();
    }
    clearInterval(timer);timer=setInterval(tick,1000);tick();
    dialog.scrollTop=0;
  }
  async function refresh(){
    const token=++version;
    const table=el('.dw-table'),pole=el('.dw-pole'),nav=el('.dw-pages');
    pole.replaceChildren();nav.replaceChildren();el('.dw-gap').textContent='';
    table.textContent='Consultando tiempos…';
    el('.dw-place').textContent='—';
    try{
      const data=await rpc('prl_daily_board',{day_id:course.day,scope_id:board,class_id:category});
      if(token!==version)return;
      const {me,gap}=standings(data);
      table.replaceChildren();
      if(me)el('.dw-place').textContent='#'+me.place;
      if(!data.length){
        table.textContent=localScope(board)?'Se necesitan cinco pilotos con marca en esta zona.':'Aún no hay marcas. Abre la clasificación.';
        return;
      }
      const first=data[0];
      pole.append(leader(first,cars.get(first.car)));
      if(gap||localScope(board))el('.dw-gap').textContent=gap?'Recorta '+(gap/1000).toFixed(3)+' s para adelantar.':'La tabla local oculta los tiempos ajenos.';
      const total=Number(first.total)||data.length;
      const mine=me?Number(me.seq)||data.indexOf(me)+1:0;
      const home=Math.max(0,Math.min(mine-5,total-8));
      const initial=new Map(data.map((r,i)=>[Number(r.seq)||i+1,r]));
      async function page(start){
        const count=Math.min(8,total-start);
        let rows=Array.from({length:count},(_,i)=>initial.get(start+i+1));
        if(rows.some(row=>!row)){
          for(const button of nav.children)button.disabled=true;
          try{
            const more=await rpc('prl_daily_board',{day_id:course.day,scope_id:board,class_id:category,page_start:start});
            if(token!==version)return;
            if(!more.length||Number(more[0].total)!==total)return refresh();
            rows=more.slice(0,count);
          }catch{
            if(token===version){
              for(const button of nav.children)button.disabled=false;
              notice('No se pudo cargar esa página. Vuelve a intentarlo.');
            }
            return;
          }
        }
        table.replaceChildren(...rows.map(row=>rankingRow(row,cars.get(row.car))));
        nav.replaceChildren();
        const control=(name,label,target)=>{
          const button=document.createElement('button');
          button.textContent=name;button.setAttribute('aria-label',label);
          button.onclick=()=>page(target);
          nav.append(button);
        };
        if(start>0)control('‹','Anteriores',Math.max(0,start-8));
        if(start>0)control('Top 8','Primeros puestos',0);
        const range=document.createElement('small');
        range.textContent=(start+1)+'–'+(start+count)+' / '+total;
        nav.append(range);
        if(mine&&!rows.some(row=>row.mine))control('#'+me.place,'Mi posición',home);
        if(start+count<total)control('›','Siguientes',start+count);
      }
      await page(home);
    }catch{if(token===version)table.textContent='No se pudo consultar la clasificación.';}
  }
  async function open(){
    shell();
    const previous=course.day;
    winnings=[];prizeError=false;offset=0;clearInterval(timer);
    const token=++version;
    online=false;
    const oldZones=profile.zones;
    profile=privateMode();
    let day=utcDay();
    if(rpc){
      dialog.innerHTML=header()+'<section class="dw-body" role="status">Comprobando jornada…</section>';
      el('.dw-close').onclick=close;
      try{
        const [date,privacy,now]=await Promise.all([rpc('prl_daily_today'),rpc('prl_daily_get_profile'),rpc('prl_daily_now')]);
        if(Number.isSafeInteger(now)&&utcDay(now)===date)offset=now-Date.now();
        if(token!==version)return;
        challenge(date);
        day=date;profile=privacy;online=true;
        if(claim){
          try{
            const receipts=await rpc('prl_daily_prizes');
            if(token!==version)return;
            if(Array.isArray(receipts)&&receipts.length){
              const paid=await claim(receipts);
              if(token!==version)return;
              winnings=paid;
            }
          }catch{if(token!==version)return;prizeError=true;}
        }
      }catch{if(token!==version)return;}
    }
    if(Object.keys(profile.zones).some(key=>profile.zones[key]!==oldZones[key]))names={};
    course=challenge(day);
    if(day!==previous){last=null;best=0;queue.clear();}
    if(online&&profile.scope==='private'){
      queue.clear();alerts=[];checkAt=0;updateAlerts();
    }
    if(online&&queue.size&&!sameAudience(queue.values().next().value.audience,profile))queue.clear();
    render(rpc&&!online?'Sin conexión al reto. Puedes entrenar.':
      previous!==day?'Nueva jornada. Comprueba el recorrido antes de salir.':'');
  }
  function settings(){
    version++;
    dialog.innerHTML=header()+`<section class="dw-body">
      <h2>Tu clasificación</h2>
      <p>El mundial muestra alias, coche y tiempo. Si compartes el país, también se verá tu bandera. Pasar a privado oculta tus marcas y elimina la zona. Al volver a competir se mostrará tu marca publicada de hoy.</p>
      <p>Al competir compartes tu mejor vuelta con los pilotos cercanos en la tabla. Pueden reproducir tu trazada del juego y conocer tu tiempo, incluso en las zonas con seudónimo. La práctica privada desactiva este intercambio.</p>
      <button data-level="world">Participar y compartir fantasma · Mundo</button>
      <button class="dw-locate">Elegir zona con GPS</button>
      <p class="dw-help">Una lectura en este dispositivo. Solo guardamos códigos de zona si confirmas. Pueden identificar la calle. Puedes elegir zona una vez al día. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></p>
      <div class="dw-zones"></div>
      <p role="status" class="dw-status"></p>
      <button data-level="private">Solo práctica privada</button>
      <button class="dw-back">Volver</button></section>`;
    el('.dw-close').onclick=el('.dw-back').onclick=()=>render();
    for(const b of dialog.querySelectorAll('[data-level]'))b.onclick=()=>choose(b.dataset.level,{});
    const geo=import('./coverage.js');
    const locateButton=el('.dw-locate');
    locateButton.disabled=true;
    locateButton.textContent='Preparando mapa…';
    geo.then(()=>{locateButton.disabled=false;locateButton.textContent='Elegir zona con GPS';},()=>{locateButton.textContent='Mapa no disponible';});
    locateButton.onclick=async()=>{
      const token=++version;
      notice('Buscando zonas disponibles…');
      el('.dw-zones').replaceChildren();
      try{
        const {locate}=await geo;
        const result=await locate();
        if(token!==version||!el('.dw-zones'))return;
        if(!Object.keys(result.zones).length)return notice('Sin cobertura en esta zona. El mundial sigue disponible.');
        const labels=result.labels;
        const box=el('.dw-zones');box.replaceChildren();
        for(const [key,name] of Object.entries(levels)){
          if(!result.zones[key])continue;
          const b=document.createElement('button');
          b.textContent=name===labels[key]?name:name+' · '+labels[key];
          b.onclick=()=>{
            const confirm=document.createElement('button');
            confirm.textContent='Compartir fantasma · '+labels[key];
            confirm.onclick=()=>choose(key,areas(key,result.zones),labels);
            box.replaceChildren(confirm);
            notice('Se incluirán las clasificaciones superiores. Tu elección afectará también a la marca de hoy. Puedes retirarla cuando quieras.');
            confirm.focus();
          };
          box.append(b);
        }
        notice('Elige hasta dónde compartir. Se incluyen los niveles superiores y el mundial.');
      }catch{if(token===version&&el('.dw-zones'))notice('No hay zona disponible con esta ubicación o precisión. Puedes competir en el mundo.');}
    };
  }
  async function choose(scope,zones,labels={}){
    version++;
    lock(true);
    try{
      const share_replay=scope!=='private';
      await rpc('prl_daily_profile',{scope_id:scope,zones,share_replay});
      if(!sameAudience(profile,{scope,zones,share_replay}))queue.clear();
      profile={scope,zones,share_replay};board=scope;
      names=Object.fromEntries(Object.keys(zones).map(key=>[key,labels[key]]));
      if(scope==='private'){queue.clear();alerts=[];checkAt=0;updateAlerts();}
      render(scope==='private'?'Modo privado activado.':'Competirás a partir del próximo intento.');
    }catch(error){notice(error?.message==='daily_zone_locked'?'Solo puedes elegir una zona al día.':'No se confirmó el cambio. Comprueba tu conexión.');}
    finally{lock(false);}
  }
  async function chooseCar(){
    if(busy||!showGarage)return;
    const from=dialog.scrollTop;
    busy=true;
    close();
    let error='';
    try{
      const selected=await showGarage(car.id);
      if(cars.has(selected))car=cars.get(selected);
    }catch{error='No se pudo abrir el garaje. Vuelve a intentarlo.';}
    finally{busy=false;}
    if(utcDay(Date.now()+offset)!==course.day)return open();
    shell();render(error);
    if(from)dialog.scrollTop=from;
  }
  async function start(){
    if(busy||!run||balance()<course.fee)return;
    const ranked=online&&profile.scope!=='private';
    lock(true);
    try{
      // A second tab or device may have withdrawn participation since opening.
      const [day,current]=online?await Promise.all([rpc('prl_daily_today'),rpc('prl_daily_get_profile')]):[utcDay(),profile];
      if(day!==course.day||!sameAudience(profile,current)){
        lock(false);
        return open();
      }
      const share=ranked&&current.share_replay===true;
      let rivals=[];
      if(share){
        notice('Preparando fantasmas…');
        try{
          const rows=await rpc('prl_daily_ghosts',{day_id:course.day,scope_id:board,class_id:category});
          rivals=rivalsFrom(rows);
        }catch{
          notice('No se pudieron cargar los fantasmas. No se han cobrado créditos.');
          el('.dw-run').before(el('.dw-status'));
          el('.dw-run').textContent='Reintentar · 100 CR';
          return;
        }
        if(utcDay(Date.now()+offset)!==course.day){lock(false);return open();}
      }
      close();
      const done=globalThis.prlLoading?.begin('Preparando '+course.name,document.body,0);
      try{
        await run(course.id,car.id,result=>finish(result,ranked),{rivals,share});
      }finally{done?.();}
    }catch{
      const checking=dialog?.open;
      shell();
      if(online&&checking){online=false;render('Sin conexión. Puedes entrenar en privado.');}
      else render('No se pudo iniciar el reto. Vuelve a intentarlo.');
    }finally{lock(false);}
  }
  async function finish(result,ranked){
    shell();last=result?{ms:result.ms,valid:result.valid,laps:result.laps}:null;
    if(!result)return render('Intento abandonado.');
    if(!result.valid)return render('Intento no válido. Evita rescates y pasa por todos los controles.');
    const improved=!best||result.ms<best;
    if(improved)best=result.ms;
    if(!ranked)return render(improved?'Mejor tiempo de esta sesión.':'Intento completado.');
    const entry={day_id:course.day,track_id:course.id,model:car.id,millis:result.ms,laps_ms:result.laps};
    if(result.record&&profile.share_replay)entry.replay=encodeReplay(result.record,result.ms);
    const key=garageClass(car);
    if(!queue.has(key)||result.ms<queue.get(key).millis)queue.set(key,{...entry,audience:profile});
    return submit();
  }
  async function submit(){
    const pending=queue.values().next().value;
    if(!pending||busy)return;
    version++;
    dialog.innerHTML=header()+'<section class="dw-body" role="status">Confirmando marca…</section>';
    lock(true);
    let status;
    try{
      // A player can revoke sharing on a different device during a race or
      // between retries. Never transfer a replay if that choice has changed.
      const {audience,...payload}=pending;
      const current=await rpc('prl_daily_get_profile');
      if(!sameAudience(audience,current))throw Error('daily_opt_in_required');
      const changed=await rpc('prl_daily_submit',payload);
      queue.delete(garageClass(cars.get(pending.model)));
      if(queue.size){lock(false);return submit();}
      status=changed?'¡Nueva mejor vuelta de tu clase!':'Se mantiene tu mejor marca.';
    }catch(error){
      if(['daily_opt_in_required','daily_replay_opt_in_required'].includes(error?.message)){
        queue.clear();
        lock(false);
        await open();
        if(dialog?.open&&el('.dw-status'))notice('Tu privacidad ha cambiado. Se descartó la marca pendiente.');
        return;
      }
      if(error?.message==='invalid_daily_challenge'){
        queue.clear();
        status='Jornada cerrada. Vuelve a salir para ver el nuevo reto.';
      }else status='Marca sin confirmar. Reenvíala antes del cierre sin recargar la página.';
    }
    finally{lock(false);}
    render(status);
  }
  return {bind,mount};
}
