import {driverUniform,uniformOptions,uniformMode,setUniformMode} from '../../src/team-liveries.js';
import {allowsPart} from './power.js'
import {createCharacter} from '../../src/team-character.js'
import {pitService,podium,serviceDuration,jobs,serviceFor,serviceCamera,crewCount,isCompleteKit} from '../../src/team-service.js'

export function teamShow({scene,camera,studio,model,colors,draw,setView,restore,prepare,reduced,previousAssembly}){
  const $=id=>document.getElementById(id)
  const panel=$('team'),skip=$('skipService')
  const menu={photo:'Con el coche',idle:'Piloto',win:'Victoria',podium:'Podio'}
  let donor=null,finishFit=null
  let action='photo',active=null,t=0,length=4,playing=false,once=false,slow=false,returnMode
  const isJob=key=>Object.hasOwn(jobs,key)
  const move=key=>key==='photo'?'wave':key
  const allowed=key=>allowsPart(model().opt.id,key)
  const choices=(options)=>Object.entries(options).filter(([id])=>allowed(id)).map(([id,label])=>
    '<button type="button" data-act="'+id+'" aria-pressed="'+(action===id)+'">'+label+'</button>').join('')
  function ui(){
    panel.innerHTML='<small>PILOTO &nbsp; / &nbsp; '+(model().skin?.name||model().opt.name)+'</small>'+
     '<div class="teamRow">'+choices(menu)+'</div>'+
     '<div class="teamTime"><button id="teamPlay"></button><input type="range" step=".01" min="0" max="'+length+'" aria-label="Momento de la animación"><button id="slow" aria-pressed="'+slow+'">× 0,5</button></div>'+
     '<small>EQUIPACIÓN DEL PILOTO</small><div class="teamRow" style="grid-template-columns:repeat(2,minmax(0,1fr))">'+
     uniformOptions.map(([key,name,hint])=>`<button type="button" data-uniform="${key}" aria-pressed="${uniformMode()===key}">${name}<br>${hint}</button>`).join('')+'</div>'+
     '<small>BOXES &nbsp; / &nbsp; '+(isJob(action)?crewCount(action)+' MECÁNICOS · '+jobs[action]:'ELIGE UNA OPERACIÓN')+'</small>'+
     '<div class="teamRow ops">'+choices(jobs)+'</div>'+
     '<p>Arrastra el tiempo para ver cada movimiento. El equipo monta las piezas al equiparlas.</p>'
    panel.querySelector('input').oninput=e=>{
      playing=false;t=+e.target.value;update();sync();draw()
    }
    sync()
  }
  function sync(){
    $('teamPlay').textContent=playing?'Pausa':t>=length?'Repetir':'Seguir'
    const input=panel.querySelector('input')
    input.value=t
    input.style.setProperty('--fill',100*t/length+'%')
  }
  function stop(completed=false){
    if(!active)return
    active.dispose();active=null
    donor?.dispose();donor=null
    const car=model()
    car.root.visible=true
    studio.carShadow(true)
    scene.background.set(colors().floor)
    skip.hidden=true;playing=once=false
    $('stage').classList.remove('team-view')
    $('compare').disabled=false;$('camera').disabled=false
    const settled=finishFit;finishFit=null
    settled?.(completed)
    draw()
  }
  function stage(key,automatic=false,previous=null){
    if(!allowed(key))key='photo'
    if(!isJob(key)&&!Object.hasOwn(menu,key))return
    stop();prepare()
    const car=model(),s=colors(),skin=car.skin
    const tones=isJob(key)?{paint:s.paint,accent:s.accent,foil:skin?.foil||s.rim||car.opt.rim}:driverUniform(car)
    const palette={...tones,team:skin?.team||'PRL',number:skin?.number||'01'}
    once=automatic;action=key
    const fullKit=previous&&isCompleteKit(previous,car.kit)
    const carOn=key==='photo'||isJob(key)
    car.root.visible=carOn;studio.carShadow(carOn)
    $('compare').disabled=$('camera').disabled=!automatic
    $('stage').classList.toggle('team-view',!automatic)
    if(isJob(key)){
      if(previous)donor=previousAssembly(previous)
      active=pitService(palette,car.opt,key,car,donor?.car)
    }else if(key==='podium'){
      active=podium([palette,{paint:'#d92a57',accent:'#fff0d4',number:'02'},{paint:'#018e8b',accent:'#ffd33e',number:'03'}])
    }else{
      active=createCharacter(palette)
      if(carOn)active.root.position.set(car.opt.axle+.767,0,car.opt.front-.24)
      active.root.rotation.y=key==='photo'?.45:-.17
      active.step=t=>active.pose(move(key),t)
    }
    scene.add(active.root)
    const maxZoom=(camera.top-camera.bottom)*.735/2.04
    const framing=key==='photo'?[37,20,.94,[.15,.81,0]]:
      isJob(key)?serviceCamera(key,car.opt,fullKit):
      key==='podium'?[6,9,.995,[0,1.13,0]]:
      [key==='win'?3:11,7,Math.min(maxZoom,2.25),[0,.91,0]]
    setView(...framing)
    if(!carOn)scene.background.set(key==='podium'?'#355278':'#505068')
    length=isJob(key)?serviceDuration:key==='win'||key==='podium'?3.6:4.12
    playing=!reduced.matches;t=playing?0:isJob(key)?2.21:1.76
    if(once){
      skip.hidden=false
      skip.textContent=(fullKit?'Kit completo':jobs[key])+'  ·  Omitir'
    }else ui()
    update();draw()
  }
  function update(){active?.step(t)}
  function done(){
    stop(true)
    if(returnMode!=null)restore(returnMode)
  }
  skip.onclick=done
  panel.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.uniform){
      const saved=setUniformMode(b.dataset.uniform)
      stage(isJob(action)?'idle':action)
      panel.querySelector('[data-uniform="'+b.dataset.uniform+'"]').focus({preventScroll:true})
      if(!saved)panel.querySelector('p').textContent='Equipación aplicada solo durante esta sesión.'
      return
    }
    if(b.dataset.act)return stage(b.dataset.act)
    if(b.id==='slow'){slow=!slow;b.setAttribute('aria-pressed',slow)}
    if(b.id==='teamPlay'){
      if(t>=length)t=0
      playing=!playing;sync();draw()
    }
  }
  return {
    stop,
    show(key=action){stage(key)},
    fit(previous,kit,mode,piece,settled){
      const job=serviceFor(previous,kit,piece)
      if(reduced.matches||!allowed(job))return false
      returnMode=mode
      stage(job,true,previous)
      finishFit=settled
      return true
    },
    get displayedCar(){return active?.displayedCar||model()},
    shadePrevious(view,time,night,bay){
      if(donor&&active?.displayedCar===donor.car)donor.shade(view,time,night,bay)
    },
    step(dt){
      if(!active)return false
      if(!playing){if(isJob(action))update();return false}
      t=Math.min(length,t+(slow&&!once?.5:1)*dt)
      update()
      if(t>=length){
        playing=false
        if(once){done();return false}
      }
      if(!once)sync()
      return playing
    },
    freeCamera(){returnMode=null},
    get rev(){return active?.powerPulse?.(t)||0},
    get lightTest(){return active&&action==='lights'&&t>.9&&t<3.67?(Math.sin(17*t)+.54*Math.sin(31*t)>.16):undefined},
    get active(){return !!active}
  }
}
