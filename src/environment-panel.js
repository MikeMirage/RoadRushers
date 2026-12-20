import {controls,colors} from './environment-look.js';
import './environment-panel.css';
import {motionAvailability} from './preferences.js';

const groups={
  Luz:['sun','exposure','ambient','key','sky','azimuth','elevation'],
  Sombras:['shadows','softness','shadow','bounce'],
  Aire:['haze','mist','clouds','cloudSpeed','direction'],
  Arena:['wind','windSpeed','direction','sand'],
  Nieve:['flurry','spindrift','windSpeed','direction'],
  Lente:['vignette','focus','motionBlur']
};

export function mountEnvironmentPanel(host,look,notify,camera=()=>look.world.cameraRig.mode){
  const root=document.createElement('section');
  root.className='env-panel';root.hidden=true;
  root.setAttribute('aria-label','Entorno');
  root.innerHTML=`
    <header><button type="button" data-env="back" aria-label="Descartar y volver a pausa">‹</button>
      <div><small>PAUSA</small><strong>Entorno</strong></div>
      <button type="button" data-env="compare" aria-pressed="false">Ver original</button>
    </header>
    <section class="env-sheet">
      <nav aria-label="Ajustes del entorno"></nav>
      <div class="env-values"></div>
      <footer><button type="button" data-env="reset">Restablecer</button><button type="button" data-env="apply">Aplicar</button></footer>
    </section>`;
  host.append(root);
  const action=id=>root.querySelector('[data-env="'+id+'"]');
  const list=root.querySelector('.env-values'),nav=root.querySelector('nav'),compare=action('compare');
  let draft,original=false,tab;
  function preview(before){
    original=before;
    compare.setAttribute('aria-pressed',String(original));
    compare.textContent=original?'Ver ajuste':'Ver original';
    look.apply(original?look.original:draft);
  }
  function show(id){
    tab=id;
    for(const button of nav.children)button.setAttribute('aria-pressed',String(button.textContent===id));
    if(tab==='Sombras'&&!look.world.renderer.shadowMap.enabled){
      list.innerHTML='<p>Para ajustar la intensidad, la suavidad y el color, activa Sombras en Opciones → Gráficos.</p>';
      return;
    }
    list.innerHTML=groups[tab].map(key=>{
      const w=look.world;
      let reason='';
      if(key==='focus'){
        if(!look.base.aperture)reason='Esta pista no usa desenfoque lejano.';
        else if(!w.effectsEnabled||!w.renderPipeline.composer)reason='Activa Efectos visuales y MSAA en Opciones → Gráficos.';
        else if(camera()!=='chase-high')reason='Selecciona la cámara 3ª persona cenital para ver el desenfoque lejano.';
      }
      if(key==='motionBlur'){
        reason=motionAvailability({effects:w.effectsEnabled,samples:w.renderPipeline.samples},
          {reduced:w.cameraRig.reducedMotionQuery?.matches,maxSamples:w.renderer.capabilities.maxSamples}).reason;
        if(look.globalBlur!=null)reason='Valor global de '+look.globalBlur+' %. '+reason+' Para cambiarlo, abre Opciones → Gráficos.';
        else if(reason)reason+=' Revisa Opciones → Gráficos.';
      }
      if(reason)return `<p class="env-blocked"><strong>${colors[key]||controls[key][0]}</strong> · ${reason}</p>`;
      const v=draft[key],label=colors[key];
      if(label)return `<label class="env-color"><span>${label}</span><output>${v}</output><input type="color" data-value="${key}" value="${v}" aria-label="${label}"></label>`;
      const [name,min,max,,unit='%']=controls[key];
      return `<label><span>${name}</span><input type="range" min="${min}" max="${max}" step="1" data-value="${key}" value="${v}" aria-label="${name}"><output>${v}${unit}</output></label>`;
    }).join('');
    if(tab==='Aire')list.insertAdjacentHTML('beforeend','<p>En vista cenital verás la sombra de las nubes sobre la pista.</p>');
    if(tab==='Lente'&&list.querySelector('[data-value="motionBlur"]'))
      list.insertAdjacentHTML('beforeend','<p>Solo para esta pista y clima. Para todas las pistas, usa Opciones → Gráficos.</p>');
    list.scrollTop=0;
  }
  function close(save=false){
    if(root.hidden)return;
    if(!save)look.apply(look.saved);
    else if(!look.save(draft))notify('Entorno aplicado solo en esta sesión');
    root.hidden=true;
    delete document.body.dataset.environment;
    host.classList.remove('editing-environment');
    document.getElementById('environment-btn').focus({preventScroll:true});
  }
  root.addEventListener('input',event=>{
    const target=event.target,key=target.dataset.value;
    if(!key)return;
    const color=target.type==='color',v=color?target.value:target.valueAsNumber;
    target.parentElement.querySelector('output').textContent=color?v:v+(controls[key][4]||'%');
    draft[key]=v;
    preview(false);
  });
  nav.onclick=event=>{if(event.target.tagName==='BUTTON')show(event.target.textContent);};
  action('back').onclick=()=>close();
  action('reset').onclick=()=>{draft={...look.original};show(tab);preview(false);};
  action('apply').onclick=()=>close(true);
  compare.onclick=()=>preview(!original);
  return {
    get open(){return !root.hidden;},close,
    show(){
      draft={...look.saved};
      nav.innerHTML=Object.keys(groups).filter(key=>(key!=='Arena'||look.sandy)&&(key!=='Nieve'||look.snowy)).map(k=>`<button type="button">${k}</button>`).join('');
      root.hidden=false;
      root.querySelector('header small').textContent=look.world.circuit.config.name?.replace('Sáhara · ','')||'PAUSA';
      host.classList.add('editing-environment');
      document.body.dataset.environment='edit';
      show('Luz');preview(false);
      action('back').focus({preventScroll:true});
    }
  };
}
