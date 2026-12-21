import {exportSize,movieFormat} from '../studio/p2/film-export.js';


// Read the composited WebGL buffer immediately after drawCar. No DOM, second
// camera stream or preserveDrawingBuffer is needed for photos or movies.
export function copyFrame(source,ctx){
  const {width:w,height:h}=ctx.canvas;
  const scale=Math.min(w/source.width,h/source.height);
  const width=source.width*scale,height=source.height*scale;
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,w,h);
  ctx.drawImage(source,(w-width)/2,(h-height)/2,width,height);
}

function sheet(blob){
  const isPhoto=blob.type.startsWith('image/');
  const ext=isPhoto?'jpg':blob.type.includes('mp4')?'mp4':'webm';
  const file=new File([blob],'PRL-AR-'+Date.now()+'.'+ext,{type:blob.type});
  const url=URL.createObjectURL(file);
  const dialog=document.createElement('dialog');
  dialog.className='ar-take';
  dialog.innerHTML=`<h2>${isPhoto?'Foto lista':'Vídeo listo'}</h2>
    ${isPhoto?'<img alt="Foto del taller">':'<video controls playsinline></video>'}
    <button type="button" class="ar-share">Compartir o guardar</button>
    <a download="${file.name}" href="${url}">Descargar ${ext.toUpperCase()}</a>
    <button type="button" class="ar-dismiss">Cerrar</button>`;
  dialog.querySelector('video,img').src=url;
  const share=dialog.querySelector('.ar-share');
  share.hidden=!navigator.canShare?.({files:[file]});
  share.onclick=async()=>{
    try{await navigator.share({files:[file]});}
    catch(e){if(e.name!=='AbortError')share.hidden=true;}
  };
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.querySelector('.ar-dismiss').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    dialog.querySelector('video')?.pause();
    dialog.remove();
    URL.revokeObjectURL(url);
  };
  document.body.append(dialog);
  dialog.showModal();
}

export function videoRecorder(source,audio,done,fail){
  const output=document.createElement('canvas');
  [output.width,output.height]=exportSize(source.width,source.height,true);
  const ctx=output.getContext('2d',{alpha:false});
  copyFrame(source,ctx);
  const stream=output.captureStream(30),chunks=[];
  let recorder,destination,ended=false;
  function release(){
    if(ended)return;
    ended=true;
    if(destination)audio.master.disconnect(destination);
    for(const track of stream.getTracks())track.stop();
    output.width=output.height=1;
  }
  try{
    const sound=audio?.enabled&&audio.master&&audio.context?.state==='running'&&movieFormat(true);
    if(sound){
      destination=audio.context.createMediaStreamDestination();
      audio.master.connect(destination);
      stream.addTrack(destination.stream.getAudioTracks()[0]);
    }
    const mimeType=sound||movieFormat();
    recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:8000000});
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onerror=()=>{release();fail();};
    recorder.onstop=()=>{
      if(ended)return;
      release();
      const blob=new Blob(chunks,{type:mimeType.split(';')[0]});
      if(blob.size)done(blob);else fail();
    };
    recorder.start();
    return {
      frame(){if(!ended)copyFrame(source,ctx);},
      stop(){if(recorder.state==='recording')recorder.stop();}
    };
  }catch(e){release();throw e;}
}

export function captureTools(garage,panel,surface,audio,notify){
  const host=garage.host,editor=host.closest('#garage-content');
  const source=garage.renderer.domElement;
  const ui=document.createElement('div');
  ui.className='ar-camera';
  ui.innerHTML=`<div class="ar-top">
      <button data-ar="back" aria-label="Volver al garaje">‹ Garaje</button>
      <button data-ar="pin">Seguir</button>
      <button data-ar="table" aria-pressed="false">Solo mesa</button>
      <button data-ar="hide">Ocultar</button>
    </div>
    <div class="ar-bottom">
      <div class="ar-quality" role="status"></div>
      <div class="ar-hint">Pellizca para acercar</div>
      <div class="ar-crew"><span>Ensayo</span>
        <button data-ar="wash">Lavado</button><button data-ar="engine">Motor</button>
      </div>
      <div class="ar-shutters">
        <button data-ar="photo"><i></i>Foto</button>
        <button data-ar="video"><i></i><span>Grabar</span></button>
      </div>
      <button data-ar="arm">Grabar el próximo trabajo del taller</button>
    </div>`;
  host.append(ui);
  const button=key=>ui.querySelector('[data-ar="'+key+'"]');
  const open=document.createElement('button');
  open.textContent='Capturar';
  open.className='ar-open';
  panel.lastChild.before(open);
  const hint=ui.querySelector('.ar-hint'),timer=button('video').querySelector('span');
  const supported=!!movieFormat();
  let active=false,bare=false,armed=false,auto=false,preview=null,clean=false;
  let pending=false,started=0,recording,photo=false,closing=false,finishing=false;
  function show(){
    clean=false;
    ui.classList.remove('ar-hidden');
  }
  function full(on){
    show();
    active=on;
    editor.classList.toggle('ar-full',on);
    if(!on)pending=photo=false;
    if(!on&&preview&&garage.service===preview)garage.finishService();
    garage.resize();
    if(on)hint.textContent='Pellizca para acercar';
  }
  function arm(value){
    armed=value;
    open.textContent=armed?'Cancelar REC':'Capturar';
    open.classList.toggle('armed',armed);
  }
  open.onclick=()=>armed?arm(false):full(true);
  button('back').onclick=()=>full(false);
  button('hide').onclick=()=>{
    clean=true;
    ui.classList.add('ar-hidden');
  };
  button('table').onclick=()=>{
    bare=!bare;
    button('table').setAttribute('aria-pressed',String(bare));
    button('table').textContent=bare?'Ver taller':'Solo mesa';
  };
  button('photo').onclick=()=>{photo=true;};
  button('arm').onclick=()=>{
    full(false);arm(true);
    notify('La grabación empezará al trabajar los mecánicos.');
  };
  button('video').onclick=()=>{
    if(recording)stop();
    else if(!pending&&!finishing)pending=true;
  };
  function rehearse(job){
    if(garage.service||garage.trial||garage.reducedMotion||document.body.dataset.clubMotion==='off'){
      hint.textContent='Termina el trabajo y activa las animaciones para ensayar.';
      return;
    }
    const id=garage.selectedId,model=garage.modelData.get(id);
    if(job==='wash'){
      const dirt=garage.readDust(id),snow=garage.readSnow(id);
      if(!garage.playWash(id,Math.max(.48,dirt),()=>{},()=>model.setDust(dirt,snow)))return;
    }else garage.startService(job);
    preview=garage.service;
    hint.textContent='Ensayo sin coste · No cambia tu coche';
  }
  button('wash').onclick=()=>rehearse('wash');
  button('engine').onclick=()=>rehearse('engine');
  function stop(){
    if(!recording||finishing)return;
    finishing=true;
    recording.stop();
  }
  function finish(blob){
    recording=null;pending=false;finishing=false;
    if(auto){
      auto=false;
      editor.classList.remove('ar-auto');
      if(!closing)full(false);
    }
    show();
    ui.classList.remove('ar-recording');
    timer.textContent='Grabar';
    button('back').disabled=false;
    button('arm').hidden=!supported;
    if(blob)sheet(blob);
    else notify('No se pudo grabar el vídeo. Prueba con una foto.');
  }
  function frame(){
    if(!active)return;
    if(!garage.service)preview=null;
    if(photo){
      photo=false;
      source.toBlob(blob=>blob?sheet(blob):notify('No se pudo guardar la foto.'),'image/jpeg',.95);
    }
    if(pending){
      pending=false;
      try{
        recording=videoRecorder(source,audio,finish,()=>finish(null));
        started=performance.now();
        ui.classList.add('ar-recording');
        hint.textContent='Toca la imagen para ocultar o mostrar los controles';
        button('back').disabled=true;button('arm').hidden=true;
      }catch{finish(null);}
    }
    if(!recording||finishing)return;
    recording.frame();
    const seconds=Math.floor((performance.now()-started)/1000);
    timer.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    if(seconds>=120||(auto&&!garage.service))stop();
  }
  button('video').hidden=button('arm').hidden=!supported;
  function toggle(e){
    if(!active||auto||(!clean&&!recording))return;
    e.stopImmediatePropagation();
    if(clean)show();else button('hide').click();
  }
  surface.addEventListener('pointerdown',toggle,true);
  function escape(e){
    if(e.key!=='Escape'||!active||document.querySelector('.ar-take[open]'))return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if(clean)show();else if(recording)stop();else full(false);
  }
  window.addEventListener('keydown',escape,true);
  return {
    frame,
    get bare(){return bare;},
    serviceStarted(){
      if(!armed)return;
      arm(false);
      auto=true;
      editor.classList.add('ar-auto');
      full(true);
      pending=true;
    },
    dispose(){
      closing=true;
      stop();
      if(preview&&garage.service===preview)garage.finishService();
      editor.classList.remove('ar-full','ar-auto');
      window.removeEventListener('keydown',escape,true);
      surface.removeEventListener('pointerdown',toggle,true);
      ui.remove();
    }
  };
}
