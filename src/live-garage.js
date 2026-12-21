import './ar-capture.css';
import {captureTools} from './ar-capture.js';
import * as T from 'three';
import {tableHit,tableQuality,tableFollower} from './table-tracking.js';

const clamp=T.MathUtils.clamp;
const stop=stream=>stream?.getTracks().forEach(track=>track.stop());

export function chooseAR(garage,signal,notify,audio){
  const dialog=document.createElement('dialog');
  dialog.className='bay-ar-menu';
  dialog.setAttribute('aria-labelledby','ar-heading');
  dialog.innerHTML=`<button class="ar-close" aria-label="Cerrar">×</button>
    <small>REALIDAD AUMENTADA</small><h2 id="ar-heading">Tu taller en la mesa</h2>
    <p>Toca la imagen para fijar el garaje en pantalla. Pellizca para ajustar el tamaño. Pulsa Seguir para moverte alrededor de una mesa con textura y buena luz.</p>
    <button class="ar-live">Abrir cámara del taller</button>
    <p class="ar-help" role="status">Seguimiento experimental. La cámara y el movimiento se procesan en este dispositivo. Sin micrófono.</p>
    <button class="ar-port">Maqueta de Pollença · Stelva QV</button>`;
  document.body.append(dialog);
  dialog.showModal();
  const close=()=>dialog.close();
  const cancel=new AbortController();
  signal.addEventListener('abort',close,{once:true});
  dialog.onclose=()=>{
    cancel.abort();signal.removeEventListener('abort',close);
    dialog.remove();
  };
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.querySelector('.ar-close').onclick=close;
  const go=dialog.querySelector('.ar-live'),status=dialog.querySelector('.ar-help');
  dialog.querySelector('.ar-port').onclick=async()=>{
    try{
      const {openTable}=await import('./garage-ar.js');
      if(dialog.open){close();openTable(signal);}
    }catch{status.textContent='No se pudo cargar la maqueta.';}
  };
  go.onclick=async()=>{
    go.disabled=true;
    let stream,video;
    const valid=()=>!signal.aborted&&dialog.open&&garage.visible&&garage.mode==='customize'&&!garage.film.active;
    try{
      if(!navigator.mediaDevices?.getUserMedia)throw Error('camera');
      // Safari requires the orientation prompt within a user gesture.
      const orientation=window.DeviceOrientationEvent;
      const permission=orientation?.requestPermission?.().catch(()=>'denied');
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
      if(!valid()){stop(stream);close();return;}
      cancel.signal.addEventListener('abort',()=>stop(stream),{once:true});
      video=document.createElement('video');
      video.muted=true;video.playsInline=true;video.srcObject=stream;
      video.style.cssText='position:absolute;width:1px;height:1px;pointer-events:none';
      video.setAttribute('aria-hidden','true');
      dialog.append(video);
      await video.play();
      await permission;
      if(!valid()||document.hidden){stop(stream);close();return;}
      garage.live=liveCamera(garage,video,signal,notify,audio);
      // The running session now owns the stream, independently of the menu.
      stream=null;
      close();
    }catch(error){
      stop(stream);
      video?.remove();
      go.disabled=false;
      status.textContent=error.name==='NotAllowedError'?'Activa la cámara para este sitio en Safari y vuelve a intentarlo.':'Cámara no disponible. Abre el juego en Safari con conexión segura y comprueba los permisos.';
    }
  };
}

function liveCamera(garage,video,signal,notify,audio){
  const host=garage.host,stream=video.srcObject;
  const events=new AbortController(),on=(node,event,fn)=>node.addEventListener(event,fn,{signal:events.signal});
  const panel=document.createElement('div');
  panel.className='bay-tracking';
  panel.innerHTML='<button aria-label="Recentrar el garaje">◎</button><button class="bay-pin">Seguir</button><span role="status"></span><button aria-label="Salir de AR">Salir AR</button>';
  const output=panel.querySelector('span');
  const surface=document.createElement('div');
  surface.className='bay-surface';
  host.prepend(video);
  host.append(surface,panel);
  host.closest('#garage-content').classList.add('live-bay');
  const captures=captureTools(garage,panel,surface,audio,notify);
  const previous=garage.scene.background;
  const texture=new T.VideoTexture(video);
  texture.colorSpace=T.SRGBColorSpace;
  garage.scene.background=texture;
  const view=new T.PerspectiveCamera(45,1,.06,160);
  const sample=document.createElement('canvas'),ctx=sample.getContext('2d',{willReadFrequently:true,alpha:false});
  let pitch=.68,roll=0,yaw=.75,height=12,anchor=null,pose,stamp=0,closed=false;
  let tilt={pitch,roll},manual=true,placed=false,quality='',multi=false;
  const follower=tableFollower(),pointers=new Map();
  const pins=[panel.querySelector('.bay-pin'),host.querySelector('[data-ar="pin"]')];
  const badge=host.querySelector('.ar-quality');
  function status(){
    const label=manual?(placed?'Fijo':'Toca para fijar'):quality?'En pausa':'Siguiendo';
    const message=quality?label+' · '+quality:label;
    for(const el of [output,badge]){
      if(el.textContent!==message)el.textContent=message;
      el.dataset.signal=quality?'weak':manual?'fixed':'good';
    }
  }
  function mode(fixed){
    manual=fixed;placed=true;
    follower.reset();
    for(const pin of pins){
      pin.textContent=fixed?'Seguir':'Fijar';
      pin.setAttribute('aria-label',fixed?'Seguir la mesa':'Fijar en pantalla');
    }
    quality=fixed?'':'Buscando';
    status();
  }
  for(const pin of pins)pin.onclick=()=>mode(!manual);
  function place(x=.5,y=.56){
    if(!pose)return;
    const hit=tableHit(x*pose.w,y*pose.h,{...pose,...tilt});
    if(!hit){quality='Apunta hacia abajo';status();return;}
    anchor=hit;
    if(!manual||!placed)mode(true);
  }
  function reset(){
    yaw=.75;
    tilt={pitch,roll};
    height=clamp(16*Math.sin(pitch)/view.aspect,7,24);
    place();
  }
  panel.firstChild.onclick=reset;
  panel.lastChild.onclick=close;
  on(window,'deviceorientation',e=>{
    if(e.beta==null||e.gamma==null)return;
    const beta=T.MathUtils.degToRad(e.beta),gamma=T.MathUtils.degToRad(e.gamma);
    const rot=T.MathUtils.degToRad(screen.orientation?.angle??window.orientation??0);
    const upX=-Math.cos(beta)*Math.sin(gamma),upY=Math.sin(beta);
    const next=Math.asin(clamp(Math.cos(beta)*Math.cos(gamma),-1,1));
    pitch=clamp(next,.23,1.51);
    if(next<1.44)roll=Math.atan2(upX*Math.cos(rot)-upY*Math.sin(rot),upX*Math.sin(rot)+upY*Math.cos(rot));
  });
  const gesture=()=>{
    const [a,b]=pointers.values();
    return b?[Math.hypot(b.x-a.x,b.y-a.y),Math.atan2(b.y-a.y,b.x-a.x)]:null;
  };
  function move(e){
    if(!pointers.has(e.pointerId))return;
    const before=gesture();
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const after=gesture();
    if(after&&before&&after[0]>10&&before[0]>10){
      height=clamp(height*before[0]/after[0],2,44);
      yaw+=before[1]-after[1];
    }else if(!multi){
      const r=surface.getBoundingClientRect();
      place((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    }
  }
  on(surface,'pointerdown',e=>{
    surface.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    multi=pointers.size>1;
    if(multi&&!placed)mode(true);
    follower.reset();
  });
  on(surface,'pointermove',move);
  on(surface,'pointerup',e=>{if(!multi)move(e);pointers.delete(e.pointerId);});
  on(surface,'lostpointercapture',e=>pointers.delete(e.pointerId));

  function update(aspect){
    const width=video.videoWidth,h=video.videoHeight;
    if(!width||!h)return view;
    const crop=Math.min(width/aspect,h),cw=crop*aspect;
    const w=Math.round(220*Math.min(1,aspect)),rows=Math.round(220/Math.max(1,aspect));
    const f=.79*Math.max(width,h)*rows/crop;
    if(!pose||w!==pose.w||rows!==pose.h||f!==pose.f){
      sample.width=w;sample.height=rows;
      texture.repeat.set(cw/width,crop/h);
      texture.offset.set((1-cw/width)/2,(1-crop/h)/2);
      view.aspect=aspect;
      view.fov=T.MathUtils.radToDeg(2*Math.atan(rows/(2*f)));
      view.updateProjectionMatrix();
      pose={w,h:rows,f,pitch,roll};
      follower.reset();
      if(!anchor){reset();placed=false;status();}
    }
    const now=performance.now();
    if(!placed){
      tilt={pitch,roll};
      height=clamp(16*Math.sin(pitch)/aspect,7,24);
      anchor=tableHit(w*.5,rows*.56,{...pose,...tilt})||anchor;
    }
    if(!manual&&now-stamp>280&&video.readyState<2){
      follower.reset();
      quality='Sin imagen';status();
    }
    if(now-stamp>(manual?350:52)&&video.readyState>=2){
      ctx.drawImage(video,(width-cw)/2,(h-crop)/2,cw,crop,0,0,w,rows);
      const rgba=ctx.getImageData(0,0,w,rows).data;
      const data=new Uint8Array(w*rows);
      for(let i=0;i<data.length;i++)data[i]=(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])>>2;
      const frame={w,h:rows,f,pitch,roll,data};
      if(manual||pointers.size)quality=tableQuality(frame);
      else{
        const result=follower.step(frame,tilt,now);
        quality=result.quality;
        if(result.motion){
          const {motion:m,gain}=result;
          const [x,z]=anchor;
          anchor=[x+gain*((m.a-1)*x-m.b*z+m.x),z+gain*(m.b*x+(m.a-1)*z+m.y)];
          height=clamp(height/(1+gain*(m.scale-1)),2,44);
          yaw+=gain*m.angle;
          tilt=result.tilt;
        }
      }
      status();stamp=now;
    }
    const [x,z]=anchor,c=Math.cos(yaw),s=Math.sin(yaw);
    view.position.set(-x*c-z*s,1,x*s-z*c).multiplyScalar(height);
    view.rotation.set(-tilt.pitch,yaw,tilt.roll,'YXZ');
    view.updateMatrixWorld();
    return view;
  }
  function close(){
    if(closed)return;
    closed=true;
    events.abort();signal.removeEventListener('abort',close);
    stop(stream);video.srcObject=null;video.remove();
    captures.dispose();
    garage.scene.background=previous;
    texture.dispose();
    garage.live=null;
    panel.remove();surface.remove();
    host.closest('#garage-content')?.classList.remove('live-bay');
  }
  signal.addEventListener('abort',close,{once:true});
  on(window,'pagehide',close);
  on(document,'visibilitychange',()=>{if(document.hidden)close();});
  on(stream.getVideoTracks()[0],'ended',()=>{close();notify('La cámara se ha desconectado.');});
  return {update,close,frame:captures.frame,serviceStarted:captures.serviceStarted,get bare(){return captures.bare;}};
}
