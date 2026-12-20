import {voicing} from '../studio/p2/film-audio.js';
import {parts,gain} from './car-progression.js';
import {mechanicalArt} from './garage-card-art.js';
import {prepareCelebration} from './reveal-audio.js';
import {packSound} from './pack-sound.js';

const percent=n=>(n?'+' : '')+(n/10).toLocaleString('es-ES')+' %';
const stat=i=>i===1?'Fuerza de motor':parts[i].stat;
export function compareUpgrade(i,from,to){
  const a=percent(gain(i,from)),b=percent(gain(i,to));
  return '<span>'+stat(i)+' '+(from===to?a:a+' → <b>'+b+'</b>')+'</span>';
}

function revMotor(audio,car){
  const c=audio?.context,buffer=audio?.buffers.get('v8-steady');
  if(!c||!buffer||!car||audio.hidden||!audio.enabled||!audio.options.engineVolume||!audio.options.masterVolume)return;
  const {pitch,pipe}=voicing(car.slot.model,car.kit);
  const motor=c.createBufferSource(),gain=c.createGain(),t=c.currentTime;
  motor.buffer=buffer;motor.loop=true;
  motor.playbackRate.setValueAtTime(.51*pitch,t);
  motor.playbackRate.linearRampToValueAtTime(1.14*pitch,t+.24);
  motor.playbackRate.linearRampToValueAtTime(.54*pitch,t+.79);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(.67+.25*pipe,t+.18);
  gain.gain.linearRampToValueAtTime(0,t+.78);
  motor.connect(gain);gain.connect(audio.engineBus);
  motor.onended=()=>{motor.disconnect();gain.disconnect();};
  motor.start(t);motor.stop(t+.8);
  return ()=>motor.stop(c.currentTime+.01);
}

function tools(audio,step){
  const c=audio?.context;
  if(!c||!audio.enabled||audio.hidden||!audio.options.effectsVolume||!audio.options.masterVolume)return ()=>{};
  const bus=c.createGain();
  bus.connect(audio.fxBus);
  const start=c.currentTime;
  function pulse(when,hz,end,duration,volume,type='sine'){
    const t=start+when,o=c.createOscillator(),g=c.createGain();
    o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.004);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+duration+.01);
  }
  const air=c.createBuffer(1,Math.ceil(c.sampleRate*.55),c.sampleRate);
  const samples=air.getChannelData(0);
  for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
  function spray(at,hz,duration,volume){
    const source=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();
    source.buffer=air;
    filter.type='bandpass';filter.Q.value=.84;
    filter.frequency.setValueAtTime(hz,start+at);
    filter.frequency.exponentialRampToValueAtTime(hz*.55,start+at+duration);
    g.gain.setValueAtTime(0,start+at);
    g.gain.linearRampToValueAtTime(volume,start+at+.002);
    g.gain.exponentialRampToValueAtTime(.0001,start+at+duration);
    source.connect(filter);filter.connect(g);g.connect(bus);
    source.start(start+at,Math.random()*.07,duration);
  }
  const strikes=[[.53,.84,1.19,1.52,1.86],[.59,.76,1.04,1.23,1.41,1.72],[.54,.69,1.58,1.8],[.57,1.05,1.67]][step];
  for(const t of strikes){
    spray(t,1360,.138,.68);
    spray(t+.012,6100,.102,.38);
    pulse(t,181,89,.076,.17);
    const ring=1480+step*194;
    pulse(t,ring,ring,.16,.066);
    pulse(t,ring*1.61,ring*1.61,.097,.036);
    if(step===0||step===2){
      for(let j=0;j<6;j++)spray(t+j*.018,step===2?1560:3640,.034,.39);
      if(step===2)spray(t+.012,5400,.32,.35);
    }
    if(step===1)spray(t+.052,2850,.08,.48);
    if(step===3)spray(t+.076,6300,.42,.39);
  }
  pulse(2.03,173,52,.32,.39);
  return ()=>{bus.disconnect();};
}

function meter(label,value,from,to,max){
  return '<div class="fit-meter"><span>'+label+'</span><strong>'+value+'</strong>'+
    '<div style="--old:'+100*from/max+'%;--new:'+100*to/max+'%"><i></i><b></b></div></div>';
}
export async function showUpgrade({host,garage,audio,step,from,grade,before,after,reduced}){
  const part=parts[step],job=part.key==='tires'?'tool':part.key;
  const title=part.name+' '+part.names[grade];
  const voice=reduced?null:prepareCelebration(audio,false,true);
  const modal=document.createElement('dialog');
  modal.className='fit-show';
  modal.setAttribute('aria-label',title);
  modal.innerHTML=`<div class="fit-working"><small>PRL &nbsp; / &nbsp; TALLER</small><h2>Instalando</h2>
    <div>${title}</div></div>
    <header><small>¡Mejora instalada!</small><h2>${title}</h2></header>
    <section><div class="fit-stats"><div class="fit-art">${mechanicalArt(part.key,grade)}</div>
      <div>${meter('Nivel','NV. '+before+' → '+after,before,after,101)}
      ${meter(stat(step),percent(gain(step,from))+' → '+percent(gain(step,grade)),gain(step,from),gain(step,grade),gain(step,3))}</div></div>
      <button type="button" class="fit-accept">Aceptar <span>»</span></button></section>
    <button type="button" class="fit-skip">Omitir »</button>`;
  const skip=modal.querySelector('.fit-skip'),accept=modal.querySelector('.fit-accept');
  let frame,timer,stopTools,stopRev,finished=false;
  const sound=packSound(audio);
  try{
    host.classList.add('fitting');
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
        }else{stopTools?.();stopRev?.();}
        const ready=()=>{accept.hidden=false;accept.focus({preventScroll:true});};
        if(instant)ready();else timer=setTimeout(ready,930);
      }
      accept.hidden=true;
      accept.onclick=resolve;
      skip.onclick=()=>reveal(true);
      modal.oncancel=e=>{e.preventDefault();if(finished)resolve();else reveal(true);};
      if(reduced||!garage.service){reveal(true);return;}
      stopTools=tools(audio,step);
      const start=performance.now();
      let detail=false,returning=false;
      function tick(){
        if(finished)return;
        const t=garage.serviceTime;
        if(!garage.service||performance.now()-start>6000){reveal(false);return;}
        if(!detail&&t>1.36){
          detail=true;
          garage.focusPiece(step===1?'gearbox':part.key);
        }
        if(!returning&&t>3.36){
          returning=true;garage.focusPiece('hero');
          garage.previewRev=.65;
          stopRev=revMotor(audio,garage.modelData.get(garage.selectedId));
        }
        frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    });
  }finally{
    clearTimeout(timer);cancelAnimationFrame(frame);
    stopTools?.();stopRev?.();voice?.cancel();sound('close');
    garage.finishService?.();
    modal.close();modal.remove();host.classList.remove('fitting');
  }
}
