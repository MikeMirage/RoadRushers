import './ar-capture.css';
import {captureTools} from './ar-capture.js';
import * as T from 'three';
import {tableHit,trackTable} from './table-tracking.js';

const clamp=T.MathUtils.clamp;
const stop=stream=>stream?.getTracks().forEach(track=>track.stop());

export function chooseAR(garage,signal,notify,audio){
  const dialog=document.createElement('dialog');
  dialog.className='bay-ar-menu';
  dialog.setAttribute('aria-labelledby','ar-heading');
  dialog.innerHTML=`<button class="ar-close" aria-label="Cerrar">×</button>
    <small>REALIDAD AUMENTADA</small><h2 id="ar-heading">Tu taller en la mesa</h2>
    <p>Apunta a una mesa con textura y buena luz. Toca donde quieras colocar el garaje. Acércate para ver a los mecánicos trabajar.</p>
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
  panel.innerHTML='<button aria-label="Recentrar el garaje">◎ Centrar</button><span></span><button aria-label="Salir de AR">Salir AR</button>';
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
  let pitch=.68,roll=0,yaw=.75,height=12,anchor=null,last,pose,stamp=0,locked=false,closed=false;
  const pointers=new Map();
  function place(x=.5,y=.56){
    if(!pose)return;
    const hit=tableHit(x*pose.w,y*pose.h,pose);
    if(!hit){output.textContent='Apunta hacia abajo';return;}
    anchor=hit;last=null;locked=true;
    output.textContent='Pellizca para ajustar';
  }
  function reset(){
    yaw=.75;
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
    const before=gesture();
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const after=gesture();
    if(after&&before&&after[0]>10){
      height=clamp(height*before[0]/after[0],2,44);
      yaw+=before[1]-after[1];
    }else if(!after){
      const r=surface.getBoundingClientRect();
      place((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
    }
  }
  on(surface,'pointerdown',e=>{surface.setPointerCapture(e.pointerId);move(e);});
  on(surface,'pointermove',e=>{if(pointers.has(e.pointerId))move(e);});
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
      last=null;
      if(!anchor){reset();locked=false;}
    }
    const now=performance.now();
    if(now-stamp>52&&video.readyState>=2){
      ctx.drawImage(video,(width-cw)/2,(h-crop)/2,cw,crop,0,0,w,rows);
      const rgba=ctx.getImageData(0,0,w,rows).data;
      const data=new Uint8Array(w*rows);
      for(let i=0;i<data.length;i++)data[i]=(rgba[4*i]+2*rgba[4*i+1]+rgba[4*i+2])>>2;
      pose={w,h:rows,f,pitch,roll,data};
      if(!locked){
        height=clamp(16*Math.sin(pitch)/aspect,7,24);
        anchor=tableHit(w*.5,rows*.56,pose)||anchor;
        output.textContent='Toca la mesa para colocar';
      }else if(last&&!pointers.size&&now-stamp<300){
        const m=trackTable(last,pose);
        if(m){
          const [x,z]=anchor;
          anchor=[m.a*x-m.b*z+m.x,m.b*x+m.a*z+m.y];
          height=clamp(height/m.scale,2,44);
          yaw+=m.angle;
        }
        output.textContent=m?'Pellizca para ajustar':'Busca una zona con textura';
      }
      last=pose;stamp=now;
    }
    const [x,z]=anchor,c=Math.cos(yaw),s=Math.sin(yaw);
    view.position.set(-x*c-z*s,1,x*s-z*c).multiplyScalar(height);
    view.rotation.set(-pitch,yaw,roll,'YXZ');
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
