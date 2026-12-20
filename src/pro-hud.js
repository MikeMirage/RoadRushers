import {pitDistance,proPower,PRO_CRITICAL,requestPit} from './pro-course.js';
import './pro-hud.css';

export function bindPitButton(getDrive){
  const button=document.createElement('button');
  button.type='button';
  button.id='pro-pit';
  button.hidden=true;
  button.innerHTML='<strong></strong><span></span><b></b>';
  document.querySelector('main').appendChild(button);
  const [label,health,action]=button.children;
  button.onclick=()=>{
    if(!button.hidden)requestPit(getDrive());
    button.blur();
  };
  const show=(el,msg)=>{if(el.textContent!==msg)el.textContent=msg;};
  return (drive,running)=>{
    const pit=drive?.pit;
    button.hidden=!running||!pit;
    if(button.hidden)return;
    const {phase,requested}=pit;
    const damage=drive.wear?.total||0;
    const critical=damage>=PRO_CRITICAL;
    const kmh=drive.circuit.config.pro.pit.limit;
    button.disabled=phase!=='track';
    button.classList.toggle('critical',critical&&!requested);
    button.setAttribute('aria-pressed',String(requested));
    const yielding=phase==='service'&&!pit.remaining&&pit.hold;
    const queued=(phase==='entry'||phase==='exit')&&pit.trafficLimit<.5;
    show(label,yielding?'Cediendo paso':queued?'En cola':phase==='service'?'Reparando':phase==='exit'?'Reincorporación':phase==='entry'?'En boxes':
      requested?'Parada solicitada':critical?'¡Daño crítico!':'Daño '+Math.floor(100*damage)+' %');
    show(health,yielding?'Carril ocupado':phase==='service'?pit.remaining.toFixed(1)+' s':
      phase!=='track'?Math.round(drive.speed*3.6)+' / '+kmh+' km/h':
      requested||critical?Math.ceil(pitDistance(drive))+' m':
      damage?'Potencia '+Math.round(100*proPower(damage))+' %':'Punta '+Math.round(pit.peak*3.6)+' km/h');
    show(action,phase!=='track'?'AUTO':requested?'Cancelar · B':'Boxes · B');
  };
}
