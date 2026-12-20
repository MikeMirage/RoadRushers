import {EngineAudio} from './audio.js';
import {VEHICLES} from './game-catalog.js';
import {garageClass, garageClasses} from './garage-order.js';
import {workshopLiveryThumb} from './workshop-thumbs.js';
import {createDrive} from './rally-drive.js';
import {provingGround} from './proving-ground.js';

const root=document.querySelector('#driving-audio-lab');
if(root){
  const $=key=>root.querySelector('[data-driving-'+key+']');
  const bench=key=>root.querySelector('[data-bench-'+key+']');
  const audio=new EngineAudio(),button=$('toggle'),status=$('status');
  const speed=$('speed'),slip=$('slip'),throttle=$('throttle'),surface=$('surface'),rain=$('rain');
  const edge=$('edge'),side=$('contact-side'),volume=document.querySelector('#volume');
  const selector=bench('vehicle'),launch=bench('toggle'),phase=bench('phase'),time=bench('time');
  const gauge=root.querySelector('.bench-bar i'),gear=bench('gear'),kmh=bench('speed'),rpm=bench('rpm');
  const live=document.querySelector('#status'),led=document.querySelector('#led');
  const straight={...provingGround,config:{}},dt=1/120;
  let mode=null,car,vehicle,frame,last,ticks,split;

  for(const category of garageClasses){
    const group=document.createElement('optgroup');
    group.label=category;
    for(const v of VEHICLES.filter(v=>garageClass(v)===category)){
      group.append(new Option(v.name,v.id));
    }
    selector.append(group);
  }

  function show(speed,box){
    kmh.textContent=String(Math.round(speed*3.6)).padStart(3,'0');
    rpm.textContent=Math.round(box.rpm).toLocaleString('es-ES');
    gear.textContent=box.electric?'D':'A'+box.gear;
    gauge.style.setProperty('--rpm',Math.min(100,100*box.rpm/box.limit)+'%');
  }
  function select(){
    stop();
    vehicle=VEHICLES.find(v=>v.id===selector.value);
    const p=vehicle.powertrain;
    audio.selectCar(p);
    bench('car').src=workshopLiveryThumb(vehicle.model,0,'meta');
    bench('spec').textContent=[p.engine==='EV'?'Eléctrico':p.engine,p.drive,
      p.gears===1?'Marcha única':p.gears+' marchas',p.mass+' kg'].join(' · ');
    show(0,createDrive(straight,vehicle).transmission);
    phase.textContent='Recta en seco';
    time.textContent='0–100 km/h';
  }
  const levels=()=>audio.setOptions({soundEnabled:true,musicVolume:0,masterVolume:Number(volume.value)*.8});
  const manualState=()=>({
    edgeScrape:Number(speed.value)>3?Number(edge.value)/100:0,edgePan:Number(side.value),
    speed:Number(speed.value)/3.6,slip:Number(slip.value)/100,throttle:Number(throttle.value)/100,
    surface:surface.value,weather:rain.checked?'rain':'clear',wetness:rain.checked?.8:0
  });
  function update(){
    const now=audio.context.currentTime,delta=Math.max(0,Math.min(.1,now-last));
    last=now;
    let state;
    if(mode==='manual'){
      state=manualState();
      car.transmission.step(delta,state.speed,state.throttle);
    }else{
      // Run the race solver at its fixed rate. Start braking a second
      // after 100 km/h and stop before the held brake engages reverse.
      const end=Math.round((now-started)/dt);
      while(ticks<end){
        const braking=split&&ticks-split>=144;
        car.step(dt,0,'asphalt','clear','normal',!!braking);
        ticks++;
        if(!split&&car.speed*3.6>=100){
          split=ticks;
          time.textContent='0–100 en '+(ticks*dt).toFixed(2).replace('.',',')+' s';
        }
        if(braking&&car.speed<.01){stop('Prueba completa');return;}
        if(ticks*dt>22){stop();return;}
      }
      state={speed:car.speed,slip:car.slip,braking:car.braking,surface:'asphalt',weather:'clear'};
      phase.textContent=car.braking?'Frenando':'Acelerando';
    }
    audio.update({...state,transmission:car.transmission,running:true,grounded:true,scene:{screen:'loading'}});
    show(state.speed,car.transmission);
    frame=requestAnimationFrame(update);
  }
  let started;
  function stop(note='Prueba detenida'){
    for(const source of audio.activeImpacts)source.stop();
    cancelAnimationFrame(frame);
    audio.update({running:false,speed:0,scene:{screen:'loading'}});
    if(mode){
      show(0,createDrive(straight,vehicle).transmission);
      live.textContent='Audio detenido';led.classList.remove('on');
    }
    mode=null;
    button.textContent='Escuchar mezcla del coche';
    launch.textContent='Acelerar y frenar';
    for(const control of [launch,button])control.setAttribute('aria-pressed','false');
    phase.textContent=status.textContent=note;
  }
  function play(next){
    if(mode===next){stop();return;}
    stop();
    document.querySelectorAll('audio').forEach(player=>player.pause());
    levels();
    if(!audio.unlock()){phase.textContent=status.textContent='Audio no disponible en este navegador';return;}
    mode=next;
    car=createDrive(straight,vehicle);
    ticks=split=0;
    started=last=audio.context.currentTime;
    live.textContent=vehicle.name;led.classList.add('on');
    const manual=mode==='manual';
    const control=manual?button:launch;
    control.textContent=manual?'Detener mezcla del coche':'Detener prueba';
    control.setAttribute('aria-pressed','true');
    status.textContent=manual?'Motor, neumáticos, suelo y ambiente · sin música':'Recta en seco';
    if(manual)phase.textContent='Mezcla manual';
    time.textContent=manual?'':'0–100 km/h';
    update();
  }
  selector.value=VEHICLES.find(v=>v.model==='julia').id;
  select();
  selector.addEventListener('change',select);
  launch.addEventListener('click',()=>play('run'));
  button.addEventListener('click',()=>play('manual'));
  root.querySelector('details').addEventListener('toggle',e=>{
    if(!e.target.open&&mode==='manual')stop();
  });
  for(const hit of root.querySelectorAll('[data-contact-hit]'))hit.addEventListener('click',async()=>{
    document.querySelectorAll('audio').forEach(player=>player.pause());levels();if(!audio.unlock())return;
    await Promise.all(['contact-hit-a','contact-hit-b'].filter(name=>!audio.buffers.has(name)).map(name=>audio.load(name)));
    if(document.hidden)return;audio.contactHit(Number(hit.dataset.contactHit),Number(side.value));status.textContent=Number(hit.dataset.contactHit)>.5?'Golpe fuerte · mezcla del juego':'Golpe leve · mezcla del juego';
  });
  for(const input of [speed,slip,throttle,edge]){
    const label=()=>{input.closest('label').querySelector('output').textContent=input.value+(input===speed?' km/h':'%');};
    input.addEventListener('input',label);label();
  }
  volume.addEventListener('input',levels);
  document.querySelector('#stop').addEventListener('click',()=>stop());
  document.addEventListener('play',e=>{if(e.target.matches('audio'))stop();},true);
  document.addEventListener('visibilitychange',()=>{audio.setHidden(document.hidden);if(document.hidden)stop();});
}
