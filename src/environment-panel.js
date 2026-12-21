import {cameraView,CAMERA_VIEWS,CAMERA_CONTROLS,cameraProfile} from './camera-views.js';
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
      <div class="env-scroll">
        <div class="env-views" role="group" aria-label="Cámara de conducción"></div>
        <div class="env-values"></div>
      </div>
      <footer><button type="button" data-env="reset">Restablecer</button><button type="button" data-env="apply">Aplicar</button></footer>
    </section>`;
  host.append(root);
  const action=id=>root.querySelector('[data-env="'+id+'"]');
  const list=root.querySelector('.env-values'),nav=root.querySelector('nav'),compare=action('compare');
  const views=root.querySelector('.env-views'),scroll=root.querySelector('.env-scroll');
  let draft,original=false,tab,savedView,view;
  function preview(before){
    original=before;
    compare.setAttribute('aria-pressed',String(original));
    compare.textContent=original?'Ver ajuste':'Ver original';
    camera?.preview(original?{...savedView,id:view.id}:view);
    look.apply(original?(tab==='Cámara'?look.saved:look.original):draft);
  }
  function autoFov(){return Math.round(look.world.automaticFov??look.world.camera.fov);}
  let fovFrame;
  function watchFov(){
    cancelAnimationFrame(fovFrame);
    if(root.hidden||tab!=='Cámara'||view.profiles[view.id].fov!==null)return;
    const input=list.querySelector('#cam-fov'),value=autoFov();
    if(input.nextElementSibling.textContent!==value+'°'){
      input.value=value;
      input.nextElementSibling.textContent=value+'°';
    }
    fovFrame=requestAnimationFrame(watchFov);
  }
  function show(id){
    if(original)preview(false);
    tab=id;
    root.classList.toggle('editing-camera',id==='Cámara');
    root.querySelector('header strong').textContent=id==='Cámara'?cameraView(view.id).label:'Cámara y entorno';
    action('reset').textContent=id==='Cámara'?'Restablecer vista':'Restablecer';
    for(const button of nav.children)button.setAttribute('aria-pressed',String(button.textContent===id));
    if(tab==='Cámara'){
      const profile=view.profiles[view.id];
      views.innerHTML=CAMERA_VIEWS.map(v=>
        `<button type="button" data-view="${v.id}" aria-pressed="${v.id===view.id}">${v.label}</button>`).join('');
      list.innerHTML=Object.entries(CAMERA_CONTROLS).map(([key,{label,min,max,unit}])=>{
          const v=profile[key]??autoFov();
          const auto=key==='fov'?`<button type="button" data-auto aria-label="FOV automático" aria-pressed="${profile.fov===null}">Auto</button>`:'';
          return `<div class="env-slider"><label for="cam-${key}">${label}</label>${auto}
            <input id="cam-${key}" type="range" min="${min}" max="${max}" step="1" data-camera-setting="${key}" value="${v}">
            <output for="cam-${key}">${v}${unit}</output></div>`;
        }).join('');
      watchFov();
      scroll.scrollTop=list.scrollTop=0;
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
    scroll.scrollTop=list.scrollTop=0;
  }
  // Mobile range thumbs don't reliably match :active during native drags.
  let adjusting;
  function endDrag(event){
    if(event?.pointerId!=null&&event.pointerId!==adjusting?.id)return;
    adjusting?.input.classList.remove('adjusting');
    adjusting=null;
    window.removeEventListener('pointerup',endDrag,true);
    window.removeEventListener('pointercancel',endDrag,true);
    window.removeEventListener('blur',endDrag);
  }
  list.addEventListener('pointerdown',event=>{
    if(!event.target.matches('input[type=range]')||!event.isPrimary)return;
    adjusting={id:event.pointerId,input:event.target};
    event.target.classList.add('adjusting');
    window.addEventListener('pointerup',endDrag,true);
    window.addEventListener('pointercancel',endDrag,true);
    window.addEventListener('blur',endDrag);
  });
  function close(save=false){
    if(root.hidden)return;
    endDrag();
    camera?.preview(save?view:savedView);
    if(save&&camera&&(savedView.id!==view.id||CAMERA_VIEWS.some(v=>savedView.profiles[v.id]!==view.profiles[v.id])))camera.apply(view);
    cancelAnimationFrame(fovFrame);
    if(!save)look.apply(look.saved);
    else if(!Object.keys(draft).some(key=>draft[key]!==look.saved[key]))look.apply(look.saved);
    else if(!look.save(draft))notify('Entorno aplicado solo en esta sesión');
    root.hidden=true;
    delete document.body.dataset.environment;
    host.classList.remove('editing-environment');
    document.getElementById('environment-btn').focus({preventScroll:true});
  }
  scroll.addEventListener('click',event=>{
    if(event.target.hasAttribute('data-auto')){
      const input=list.querySelector('#cam-fov');
      const fov=view.profiles[view.id].fov===null?input.valueAsNumber:null;
      if(fov!==null)input.nextElementSibling.textContent=fov+'°';
      view.profiles[view.id]={...view.profiles[view.id],fov};
      event.target.setAttribute('aria-pressed',String(fov===null));
      preview(false);watchFov();
      return;
    }
    const id=event.target.dataset.view;
    if(!id)return;
    view.id=id;show(tab);preview(false);
    views.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  });
  root.addEventListener('input',event=>{
    const target=event.target,key=target.dataset.value;
    const setting=target.dataset.cameraSetting;
    if(setting){
      view.profiles[view.id]={...view.profiles[view.id],[setting]:target.valueAsNumber};
      if(setting==='fov')list.querySelector('[data-auto]').setAttribute('aria-pressed','false');
      target.nextElementSibling.textContent=target.value+CAMERA_CONTROLS[setting].unit;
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
    if(tab==='Cámara')view.profiles[view.id]=cameraProfile();
    else draft={...look.original};
    show(tab);preview(false);
  };
  action('apply').onclick=()=>close(true);
  compare.onclick=()=>preview(!original);
  return {
    get open(){return !root.hidden;},close,
    show(){
      savedView=camera?.read();
      view=savedView&&{id:savedView.id,profiles:{...savedView.profiles}};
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
