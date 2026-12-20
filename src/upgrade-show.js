import {voicing} from '../studio/p2/film-audio.js';
import {motorLoops} from './engine-voice.js';
import {garageIcon} from './garage-icons.js';
import {parts,gain,scoreLabel,scoreMax} from './car-progression.js';
import {mechanicalArt} from './garage-card-art.js';
import {prepareCelebration} from './reveal-audio.js';
import {packSound} from './pack-sound.js';

const percent=n=>(n?'+' : '')+(n/10).toLocaleString('es-ES')+' %';
const stat=i=>i===1?'Fuerza de motor':parts[i].stat;
export function compareUpgrade(i,from,to){
  const a=percent(gain(i,from)),b=percent(gain(i,to));
  const symbol=garageIcon(['force','force','grip','steer'][i],19);
  return `<span class="bay-compare" title="${stat(i)}">${symbol}<span class="sr-only">${stat(i)} </span>${a}${from===to?'':garageIcon('arrow',15)+'<span class="sr-only"> a </span><b>'+b+'</b>'}</span>`;
}

// Use the same crank loop as Cinema and driving, including the electric motor.
export function revMotor(audio,car){
  const c=audio?.context;
  if(!c||!car||audio.hidden||!audio.enabled||!audio.options.engineVolume||!audio.options.masterVolume)return;
  const {signature,powertrain}=voicing(car.slot.model,car.kit);
  const [buffer]=motorLoops(c,signature);
  const motor=c.createBufferSource(),gain=c.createGain(),t=c.currentTime;
  const rate=signature.electric?4.4:powertrain.limit/3600;
  motor.buffer=buffer;motor.loop=true;
  motor.playbackRate.setValueAtTime(.18*rate,t);
  motor.playbackRate.linearRampToValueAtTime(.72*rate,t+.25);
  motor.playbackRate.linearRampToValueAtTime(.19*rate,t+.77);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(.36*signature.pipe,t+.19);
  gain.gain.linearRampToValueAtTime(0,t+.78);
  motor.connect(gain);gain.connect(audio.engineBus);
  motor.onended=()=>{motor.disconnect();gain.disconnect();};
  motor.start(t);motor.stop(t+.8);
  return ()=>{
    if(c.currentTime>=t+.8)return;
    gain.gain.cancelScheduledValues(c.currentTime);
    gain.gain.setTargetAtTime(0,c.currentTime,.005);
    motor.stop(c.currentTime+.025);
  };
}

function meter(label,value,from,to,max){
  return '<div class="fit-meter"><span>'+label+'</span><strong>'+value+'</strong>'+
    '<div style="--old:'+100*from/max+'%;--new:'+100*to/max+'%"><i></i><b></b></div></div>';
}
export async function showUpgrade({host,garage,audio,guided=false,step,from,grade,before,after,reduced}){
  const part=parts[step],job=part.key==='differential'?'tool':part.key;
  const title=part.name+' '+part.names[grade];
  const voice=reduced?null:prepareCelebration(audio,false,true);
  const modal=document.createElement('dialog');
  modal.className=guided?'fit-show guided-motor':'fit-show';
  modal.setAttribute('aria-label',title);
  modal.innerHTML=`<div class="fit-working"><small>PRL &nbsp; / &nbsp; TALLER</small><h2>Instalando</h2>
    <div>${title}</div></div>
    <header><small>¡Mejora instalada!</small><h2>${title}</h2></header>
    <section><div class="fit-stats"><div class="fit-art">${mechanicalArt(part.key,grade)}</div>
      <div>${meter('Puntos',scoreLabel(before)+' → '+scoreLabel(after),before,after,scoreMax)}
      ${meter(stat(step),percent(gain(step,from))+' → '+percent(gain(step,grade)),gain(step,from),gain(step,grade),gain(step,3))}</div></div>
      <button type="button" class="fit-accept">Aceptar ${guided?'<i class="coach-tap" aria-hidden="true"></i>':''}<span>»</span></button></section>
    <button type="button" class="fit-skip">Omitir »</button>`;
  const skip=modal.querySelector('.fit-skip'),accept=modal.querySelector('.fit-accept');
  let frame,timer,stopRev,finished=false;
  const sound=packSound(audio);
  try{
    host.classList.add('fitting');
    if(guided)skip.hidden=true;
    document.body.append(modal);modal.showModal();
    garage.resize?.();
    if(!reduced)garage.startService(job,null,true);
    await new Promise(resolve=>{
      function reveal(instant){
        if(finished)return;
        finished=true;
        cancelAnimationFrame(frame);
        garage.finishService?.();
        garage.focusPiece?.('hero');
        modal.classList.toggle('fit-instant',instant);
        modal.classList.add('fit-complete');
        skip.hidden=true;
        if(!instant){
          voice?.play();sound('final');
        }else stopRev?.();
        const ready=()=>{accept.hidden=false;accept.focus({preventScroll:true});};
        if(instant)ready();else timer=setTimeout(ready,voice?1320:930);
      }
      accept.hidden=true;
      accept.onclick=resolve;
      skip.onclick=()=>reveal(true);
      modal.oncancel=e=>{e.preventDefault();if(guided)return;if(finished)resolve();else reveal(true);};
      if(reduced||!garage.service){reveal(true);return;}
      const start=performance.now();
      let detail=false,returning=false;
      function tick(){
        if(finished)return;
        const t=garage.serviceTime;
        if(!garage.service||performance.now()-start>6000){reveal(false);return;}
        frame=requestAnimationFrame(tick);
        if(!detail&&t>1.36){
          detail=true;
          garage.focusPiece(step===1?'gearbox':part.key);
        }
        if(!returning&&t>3.36){
          returning=true;garage.focusPiece('hero');
          garage.previewRev=.65;
          stopRev=revMotor(audio,garage.modelData.get(garage.selectedId));
        }
      }
      frame=requestAnimationFrame(tick);
    });
  }finally{
    clearTimeout(timer);cancelAnimationFrame(frame);
    stopRev?.();voice?.cancel();sound('close');
    garage.finishService?.();
    modal.close();modal.remove();host.classList.remove('fitting');
  }
}
