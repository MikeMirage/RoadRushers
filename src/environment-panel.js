import {CAMERA_VIEWS} from './camera-views.js';
import {controls,colors} from './environment-look.js';
import './environment-panel.css';

const groups={
  Cámara:[],
  Luz:['sun','exposure','ambient','key','sky','azimuth','elevation'],
  Sombras:['shadows','softness','shadow','bounce'],
  Aire:['haze','mist','clouds','cloudSpeed','direction'],
  Arena:['wind','windSpeed','direction','sand'],
  Nieve:['flurry','spindrift','windSpeed','direction'],
  Lente:['vignette','focus','motionBlur']
};

export function mountEnvironmentPanel(host,look,notify,camera){
  const root=document.createElement('section');
  root.className='env-panel';root.hidden=true;
  root.setAttribute('aria-label','Cámara y entorno');
  root.innerHTML=`
    <header><button type="button" data-env="back" aria-label="Descartar y volver a pausa">‹</button>
      <div><small>PAUSA</small><strong>Cámara y entorno</strong></div>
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
  let draft,original=false,tab,savedView,view;
  function preview(before){
    original=before;
    compare.setAttribute('aria-pressed',String(original));
    compare.textContent=original?'Ver ajuste':'Ver original';
    camera?.preview(original?savedView:view);
    look.apply(original?(tab==='Cámara'?look.saved:look.original):draft);
  }
  function show(id){
    tab=id;
    for(const button of nav.children)button.setAttribute('aria-pressed',String(button.textContent===id));
    if(tab==='Cámara'){
      const zoom=view.zoom[view.id];
      list.innerHTML=`<div class="env-views">${CAMERA_VIEWS.map(v=>
        `<button type="button" data-view="${v.id}" aria-pressed="${v.id===view.id}">${v.label}</button>`).join('')}</div>
        <label><span>Zoom</span><input type="range" min="85" max="125" step="1" data-zoom value="${zoom}" aria-label="Zoom de cámara"><output>${zoom}%</output></label>`;
      list.scrollTop=0;
      return;
    }
    list.innerHTML=groups[tab].map(key=>{
      if(key==='focus'&&(!look.base.aperture||!look.world.renderPipeline.composer||!look.world.effectsEnabled))return '';
      if(key==='motionBlur'){
        if(look.world.cameraRig.reducedMotionQuery?.matches)return '<p>El desenfoque de velocidad está desactivado por el ajuste de movimiento reducido del dispositivo.</p>';
        if(!look.world.renderPipeline.motion)return '<p>Para activar el desenfoque de velocidad, usa Equilibrado o Nitidez con efectos y antialiasing.</p>';
      }
      const v=draft[key],label=colors[key];
      if(label)return `<label class="env-color"><span>${label}</span><output>${v}</output><input type="color" data-value="${key}" value="${v}" aria-label="${label}"></label>`;
      const [name,min,max,,unit='%']=controls[key];
      return `<label><span>${name}</span><input type="range" min="${min}" max="${max}" step="1" data-value="${key}" value="${v}" aria-label="${name}"><output>${v}${unit}</output></label>`;
    }).join('');
    if(tab==='Aire')list.insertAdjacentHTML('beforeend','<p>En vista cenital verás la sombra de las nubes sobre la pista.</p>');
    if(tab==='Lente'&&list.querySelector('[data-value="motionBlur"]'))
      list.insertAdjacentHTML('beforeend','<p>El efecto aumenta al acelerar. Ponlo al 0 % para desactivarlo en esta pista.</p>');
    list.scrollTop=0;
  }
  function close(save=false){
    if(root.hidden)return;
    camera?.preview(save?view:savedView);
    if(save&&camera&&(savedView.id!==view.id||CAMERA_VIEWS.some(v=>savedView.zoom[v.id]!==view.zoom[v.id])))camera.apply(view);
    if(!save)look.apply(look.saved);
    else if(!Object.keys(draft).some(key=>draft[key]!==look.saved[key]))look.apply(look.saved);
    else if(!look.save(draft))notify('Entorno aplicado solo en esta sesión');
    root.hidden=true;
    delete document.body.dataset.environment;
    host.classList.remove('editing-environment');
    document.getElementById('environment-btn').focus({preventScroll:true});
  }
  list.addEventListener('click',event=>{
    const id=event.target.dataset.view;
    if(!id)return;
    view.id=id;show(tab);preview(false);
    list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  });
  root.addEventListener('input',event=>{
    const target=event.target,key=target.dataset.value;
    if(target.hasAttribute('data-zoom')){
      view.zoom[view.id]=target.valueAsNumber;
      target.parentElement.querySelector('output').textContent=target.value+'%';
      preview(false);
      return;
    }
    if(!key)return;
    const color=target.type==='color',v=color?target.value:target.valueAsNumber;
    target.parentElement.querySelector('output').textContent=color?v:v+(controls[key][4]||'%');
    draft[key]=v;
    preview(false);
  });
  nav.onclick=event=>{if(event.target.tagName==='BUTTON')show(event.target.textContent);};
  action('back').onclick=()=>close();
  action('reset').onclick=()=>{
    if(tab==='Cámara')view.zoom[view.id]=100;
    else draft={...look.original};
    show(tab);preview(false);
  };
  action('apply').onclick=()=>close(true);
  compare.onclick=()=>preview(!original);
  return {
    get open(){return !root.hidden;},close,
    show(){
      savedView=camera?.read();
      view=savedView&&{id:savedView.id,zoom:{...savedView.zoom}};
      draft={...look.saved};
      nav.innerHTML=Object.keys(groups).filter(key=>(key!=='Cámara'||camera)&&(key!=='Arena'||look.sandy)&&(key!=='Nieve'||look.snowy)).map(k=>`<button type="button">${k}</button>`).join('');
      root.hidden=false;
      root.querySelector('header small').textContent=look.world.circuit.config.name?.replace('Sáhara · ','')||'PAUSA';
      host.classList.add('editing-environment');
      document.body.dataset.environment='edit';
      show(camera?'Cámara':'Luz');preview(false);
      action('back').focus({preventScroll:true});
    }
  };
}
