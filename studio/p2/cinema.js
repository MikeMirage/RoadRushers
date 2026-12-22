import {crossingX,journeyFade,journeyAt,journeyCuts,journeySeconds} from './film-journey.js'
import {flagUrl} from '../../src/flag-countries.js'
import * as T from 'three'
import {FilmAudio,theme} from './film-audio.js'
import {FlyingLap} from './film-lap.js'
import {badges,crest,locations,filmPrefs,paintCard,animateFilmFlag,filmCardFrame,filmSignature,saveFilmPrefs} from './film-card.js'
import {captureFilm,fileName,movieFormat} from './film-export.js'
import {outroSeconds,prepareOutro} from './film-outro.js'

// A cut is a change of lens, not a flight through the car. Each shot is
// parameterised in body metres, then transformed by the actual display rig.
const durations=[4.2,2.6,2.85,3.5,2.8,3.05,3.8]
export const loopSeconds=durations.reduce((a,b)=>a+b,0)

const radians=T.MathUtils.degToRad
const mix=T.MathUtils.lerp

// Start/end yaw, pitch, camera distance and frame width, then aim height.
const coastShots=[
  [-74,-50,2,-2,6.1,7,10.1,8.1,1.62],
  [55,67,25.5,3,12.6,5.7,11.9,5.6,.91],
  [61,94,11,4,2.8,2.3,1.85,1.36,.42],
  [119,141,17,10,9.5,7,9.4,6.9,1.13],
  [-146,-171,10,5,9,7,9,7,.87],       // Ascent
  [-151,-132,24,14,29,25,34,28,2.75],    // Ridge
  [-43,-74,3,5,11,17,12,20,1.25],        // Parked at the lookout
  [-76,284,16,27,33,36,40,46,5.15],     // Albercutx orbit
  [130,104,17,9,11,9,12,9,1.35],       // Platja de Formentor
  [86,105,3,2,9,11,10,13,1.72],        // Sunset
  [-157,-149,22,18,8,7,10,9,.94],       // Descent
  [51,111,5,1,6.5,6.2,9.8,8.9,1.53],   // Arches on the return
  [151,172,8,9,8,13,8,15,1.1],         // Yield at the zebra crossing
  [162,168,20,16,12,10,13,11,1.05],     // Over the roof
  [-4,4,-4.6,-4,6.4,6,8.6,8.6,1.02],   // Two hands on the kayak, two waving
  [134,110,15,10,12,12,13,12,1.02],     // Follow them into the lane
  [156,172,8,6,9,26,9,19,1.1]          // Departure
]

export function shotAt(seconds) {
  let t=((seconds%loopSeconds)+loopSeconds)%loopSeconds
  let shot=0
  while(shot<durations.length-1&&t>=durations[shot])t-=durations[shot++]
  return {shot,progress:t/durations[shot]}
}

export class CarFilm {
  camera=new T.PerspectiveCamera(45,1,.045,100)
  target=new T.Vector3()
  offset=new T.Vector3()
  time=0
  active=false
  blur=true
  paused=false
  location='garaje'
  get chill(){return this.location==='pollenca'}
  get onTrack(){return this.active&&this.location!=='garaje'}
  dark(garageNight){return this.onTrack?(this.chill?this.shot>=10:this.location==='noche'):garageNight}
  get period(){return this.chill?journeySeconds:loopSeconds}
  get cut(){return this.chill?journeyAt(this.time):shotAt(this.time)}
  get shot(){return this.cut.shot}
  next(){
    if(this.chill){
      this.time=journeyCuts[(this.shot+1)%(journeyCuts.length-1)]
      return
    }
    const end=(this.shot+1)%durations.length
    this.time=durations.slice(0,end).reduce((a,b)=>a+b,0)+.00001
  }
  advance(car,dt){
    car.driverRig?.show(this.active)
    if(!this.active)return
    if(this.recording?.video)this.time=this.recording.time()
    else if(!this.paused&&this.audio?.source&&this.audio.ready)this.time=this.audio.time()%this.period
    else if(!this.paused)this.time=(this.time+Math.min(.08,Math.max(0,dt)))%this.period
    if(!this.onTrack){this.lap=null;car.driverRig?.update({},dt);return}
    this.lap??=new FlyingLap()
    const lap=this.lap.pose(car,this.time,this.period,this.paused?0:dt,this.chill)
    Object.assign(lap.state,{time:this.time,shot:this.shot,blur:this.blur})
    return lap
  }
  update(car,aspect){
    const {opt:o,body,plateMount}=car
    const {camera,target,offset}=this
    const {shot,progress:p}=this.cut
    // Leave a little momentum on both sides of an edit.
    const t=.35*p+.65*p*p*(3-2*p)
    const tall=1-T.MathUtils.smoothstep(aspect,.47,1.38)
    const length=-plateMount.z, scale=length/2, h=o.h
    let yaw,pitch,distance,width,vertical,bank=0
    body.updateWorldMatrix(true,false)
    if(this.chill){
      // The drone aims at the tower in car coordinates. The road
      // rig and all other cameras stay centred on the actual chassis.
      const [a,b,c,d,e,f,g,i,y]=coastShots[shot]
      yaw=mix(a,b,t);pitch=mix(c,d,t);distance=mix(e,f,t)
      width=mix(g,i,t)
      if(shot===0){
        // Descend from offshore through the gap between the lamp and
        // the palm. Keep the path independent of wheelbase.
        const crane=Math.pow(1-p,5.5)
        distance+=11*crane
        yaw+=37*crane
        pitch+=8*crane
        width+=9*crane
      }
      // See the two kayaks between the lamps before dropping to wheel
      // height. Leave enough room for the longer cars as the lens closes.
      if(shot===1)width=mix(g,Math.max(i,2.54*length),t)
      if(shot===7)yaw=mix(a,b,p)
      if(shot===16)distance=mix(e,f,p)
      vertical=width*.56
      if(shot===2)target.set(o.axle+o.width*.44,o.radius+.035,o.front+mix(.115,-.16,t))
      else{
        target.set(0,y*T.MathUtils.clamp(h/1.25,.88,1.17),0)
        if(shot===1)target.y+=.97*(1-t)
        if(shot===5)target.set(0,y,4)
        if(shot===6)target.set(mix(.26,1.4,t),mix(1.04,2.05,t),0)
        if(shot===7)target.set(7.4,y,0)
        if(shot===12)target.set(2.4*t,1.13,2.6*t)
        if(shot===13)target.set(mix(2.6,2,t),1.02,4.4)
        if(shot===14)target.set(2-crossingX(this.time),.94,5.87)
        if(shot===15)target.set(mix(-3,-8.9,t),1.06,4.9+2.2*t)
        if(shot===16)target.z=1.5*p
        // Keep the tyres above the single row of landscape phone controls.
        if(aspect>1.2&&globalThis.innerHeight<=540){
          vertical*=shot===7?1.28:1.12
          target.y-=shot===7?.8:shot===0?.27:.09
        }
      }
    }else if(shot===0){
      yaw=mix(49,17,t);pitch=mix(13,5,t)+tall*mix(18,3,t)
      distance=mix(8.7,6.15,t); width=mix(5.15,3.8,t);vertical=2.58
      target.set(-.1,h*.46,.08+.42*t)
    }else if(shot===1){
      // Follow the actual lamp, including the pop-up pods of the HF.
      yaw=mix(-9,33,t);pitch=mix(7,18,t)
      distance=mix(2.25,1.66,t);width=mix(1.35,.85,t);vertical=.8
      const lamp=car.lights.find(l=>l.amplitude===1&&l.s>0)?.o
      if(lamp){
        if(!lamp.geometry.boundingSphere)lamp.geometry.computeBoundingSphere()
        lamp.localToWorld(target.copy(lamp.geometry.boundingSphere.center))
        body.worldToLocal(target)
      }else target.set(o.axle*.74,h*.39,length*.94)
      target.x+=mix(-.23,.075,t)
      bank=mix(-2,1,t)
    }else if(shot===2){
      yaw=mix(58,103,t);pitch=mix(13,3,t)
      distance=mix(2.26,2.76,t);width=mix(1.05,1.49,t);vertical=1.08
      target.set(o.axle+o.width*.44,o.radius+.035,o.front+mix(.115,-.16,t))
    }else if(shot===3){
      yaw=mix(126,162,t);pitch=mix(7,20,t)+12*tall
      distance=mix(7,8.9,t);width=mix(5.24,4.35,t);vertical=2.7
      target.set(.08,h*.47,-.19)
    }else if(shot===4){
      yaw=mix(169,203,t);pitch=mix(6,12,t)
      distance=mix(2.7,2.1,t);width=mix(1.57,1.1,t);vertical=.75
      target.set(mix(.07,-o.axle*.84,t),plateMount.y+mix(.05,.19,t),plateMount.z+.09)
    }else if(shot===5){
      yaw=mix(-145,-87,t);pitch=mix(70,52,t)
      distance=mix(6.25,5.3,t);width=mix(3.8,2.9,t);vertical=2.53
      target.set(0,h*.73,mix(-.68,.71,t))
      bank=mix(-8,4,t)
    }else{
      yaw=mix(-61,-21,t);pitch=mix(4.5,16,t)+tall*mix(5,18,t)
      distance=mix(6.45,8.6,t);width=mix(5.75,4.5,t);vertical=2.52
      target.set(.1,h*.48,.19)
    }
    if(this.onTrack&&!this.chill){
      const load=this.lap?.state.lateral||0
      // Tracking crane, wheel camera, chase car and the overhead pass.
      if(shot===0){
        pitch=mix(12,4,t)+tall*mix(9,2,t); yaw=mix(43,11,t)
      }else if(shot===3){
        yaw=mix(140,187,t)+8*load
        pitch=mix(7,16,t)+tall*4;distance=mix(6.9,9.4,t)
        width=mix(5.1,5.7,t);vertical=3.1;target.y+=.22*t
      }else if(shot===4){
        yaw=mix(171,213,t);width=mix(2.7,1.32,t);distance=mix(4.1,2.25,t)
        target.y+=mix(-.075,.035,t)
      }else if(shot===5){
        pitch=mix(63,42,t);yaw=mix(-153,-196,t)
        width=mix(6.8,4.65,t);vertical=4.7;distance=9.55
        target.z+=.54
      }else if(shot===6){pitch=mix(4,11,t)+tall*4}
      bank-=load*(shot===5?3.6:1.65)
    }
    const zoom=shot===2||!this.chill&&(shot===1||shot===4)
    if(!zoom&&!this.chill)vertical*=1+.29*T.MathUtils.smoothstep(aspect,1.14,1.93)
    const size=this.chill&&shot!==2?1:zoom?o.radius/.394:scale
    distance*=size
    offset.setFromSphericalCoords(distance,radians(90-pitch),radians(yaw))
    camera.position.copy(target).add(offset).applyMatrix4(body.matrixWorld)
    target.applyMatrix4(body.matrixWorld)
    if(this.chill&&this.lap?.state.slope){
      // Level the horizon while the road climbs under the wheels.
      camera.position.sub(target).applyAxisAngle(offset.set(1,0,0),this.lap.state.slope).add(target)
    }
    if(this.onTrack){
      // A sprung camera stays closer to the horizon than the body.
      camera.position.y+=body.rotation.x*offset.z*.68-body.rotation.z*offset.x*.78
    }
    camera.lookAt(target)
    camera.rotateZ(radians(bank))
    camera.far=this.chill?500:100
    camera.aspect=aspect
    // Fixed sensor coverage at the subject plane, with room for the
    // roof in landscape and the mirrors on a tall phone.
    const aperture=Math.max(vertical,width/aspect)*size
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(aperture/(2*distance)))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.focus=camera.position.distanceTo(target)
    this.detail=zoom
    return camera
  }
}

const glyphs={
 music:'M9 17V6l11-3v11M9 10l11-3M9 17a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0M20 14a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 muted:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
 blur:'M2 8h8M4 12h5M2 16h8M22 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 pollenca:'M12 3v13H4l8-13ZM15 7l5 9h-5zM2 19q3 3 5 0 3 3 5 0 3 3 5 0 3 3 5 0',
 garaje:'M3 20V7l9-5 9 5v13M7 20V10h10v10M7 14h10M7 17h10',
 dia:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 noche:'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9ZM18 3v5m-2.5-2.5h5',
 edit:'M4 5l8-3 8 3v7c0 4-4 8-8 10-4-2-8-6-8-10zM14 7l-4 5h4l-4 5',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 photo:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 film:'M3 10h18v10H3z M3 10 2 6l17-4 1 4-17 4m3-5 3 3m3-5 3 3',
 next:'m6 5 10 7-10 7z M19 5v14',play:'m7 4 12 8-12 8z',
 pause:'M8 5v14m8-14v14',exit:'M5 5l14 14M5 19 19 5',
 light:'M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9ZM18 3v5m-2.5-2.5h5'
}
const symbol=key=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[key]+'"/></svg>'

// One controller for the workshop in the game and the standalone garage.
// Both reuse the animation clock and the WebGL renderer already on screen.
export function bindFilm(film,button,{host,model,open,close,light,draw}){
  button.type='button'
  button.innerHTML=symbol('film')+'<span>Cine</span>'
  button.title='Cámara cinematográfica'
  button.setAttribute('aria-label',button.title)
  button.setAttribute('aria-pressed','false')
  let ui,controller,prefs,request=new URLSearchParams(location.search).get('ubicacion')
  let release,frame,updateFlag
  function stop(){
    if(!film.active)return
    model()?.driverRig?.show(false)
    film.active=false
    controller.abort()
    release();release=null
    film.audio.dispose();film.audio=null
    ui.remove();ui=null;frame=null;updateFlag=null
    film.lap=null
    button.setAttribute('aria-pressed','false')
    close()
    if(button.isConnected)button.focus({preventScroll:true})
    draw()
  }
  function start(){
    if(film.active||button.disabled||open()===false)return
    const vehicle=model(),car=vehicle.opt
    function makeAudio(){
      const chill=film.chill
      return film.audio=new FilmAudio(vehicle,film.period,chill?journeyAt:shotAt)
    }
    const canvas=host.querySelector('canvas')
    prefs=filmPrefs(request)
    request=null
    film.active=true;film.time=0;film.paused=false;film.location=prefs.location;film.blur=prefs.blur
    let audio=makeAudio()
    controller=new AbortController()
    const {signal}=controller
    button.setAttribute('aria-pressed','true')
    ui=document.createElement('div');ui.className='film-ui'
    ui.setAttribute('role','group');ui.setAttribute('aria-label','Cámara de cine')
    host.append(ui)
    function part(parent,tag,cls,text){
      const item=document.createElement(tag)
      item.className=cls
      if(text)item.textContent=text
      parent.append(item)
      return item
    }
    function action(parent,id,label,fn,text){
      const b=part(parent,'button','film-'+id)
      b.type='button';b.title=label;b.setAttribute('aria-label',label)
      if(glyphs[id])b.innerHTML=symbol(id)
      if(text)part(b,'span','',text)
      b.onclick=fn
      return b
    }
    const shade=part(ui,'div','film-fade')
    const name=action(ui,'name','Editar rótulo',edit)
    const card=part(name,'canvas','film-card')
    const reduced=matchMedia('(prefers-reduced-motion: reduce)')
    const motion=prefs.motion
    const signature=filmSignature(ui,canvas,film,prefs,signal,draw)
    updateFlag=()=>{
      signature.update()
      shade.style.opacity=film.recording?.warming?1:film.chill&&!film.paused?journeyFade(film.time):0
      if(!prefs.visible)return
      const animated=motion&&!reduced.matches
      if(animated&&!name.hidden)animateFilmFlag(card,film.time)
      const layer=filmCardFrame(card,film.time,(film.period+outroSeconds),animated)
      if(name.hidden!==!layer)name.hidden=!layer
      if(layer&&name.firstChild!==layer)name.replaceChildren(layer)
    }
    const rankImage=new Image()
    rankImage.addEventListener('load',paint,{once:true,signal})
    const countryImage=prefs.identity.team.country?new Image():null
    if(countryImage){
      countryImage.addEventListener('load',paint,{once:true,signal})
      countryImage.src=flagUrl(prefs.identity.team.country)
    }
    rankImage.src=prefs.identity.rankUrl
    const exit=action(ui,'exit','Salir de cine',stop)
    const music=action(ui,'music','Música de fondo',()=>{
      prefs.music=!prefs.music
      if(prefs.music)prefs.monitor=true
      tip(prefs.music?theme.title+' · Música activa':'Solo coche y ambiente')
      listen();persist()
    })
    const dock=part(ui,'div','film-dock')
    const places=part(dock,'div','film-places')
    places.setAttribute('role','group');places.setAttribute('aria-label','Ubicación')
    const titles=['Garaje','Pista de día','Pista de noche','Pollença Chill']
    const options=locations.map((id,i)=>action(places,id,titles[i],()=>{
      const changeRoute=film.chill!==(id==='pollenca')
      prefs.location=film.location=id
      if(changeRoute){
        audio.dispose();audio=makeAudio();film.time=0
      }
      if(!film.onTrack)film.lap=null
      if(new URLSearchParams(location.search).has('ubicacion')){
        const link=new URL(location.href)
        link.searchParams.set('ubicacion',id)
        try{history.replaceState(history.state,'',link)}catch{}
      }
      listen();persist();update();draw()
    },['Garaje','Pista día','Pista noche','Pollença Chill'][i]))
    const bar=part(dock,'div','film-controls')
    const toggle=action(bar,'pause','Pausar cámara',()=>{
      film.paused=!film.paused;listen();update();draw()
    })
    const next=action(bar,'next','Plano siguiente',()=>{film.next();listen();draw()})
    const lamp=action(bar,'light','Cambiar día y noche',light)
    const blur=action(bar,'blur','Desenfoque de movimiento',()=>{
      film.blur=prefs.blur=!film.blur
      persist();update();draw()
    })
    const sound=action(bar,'sound','Activar sonido',()=>{
      prefs.monitor=!(audio.audible&&audio.ready)
      listen();persist()
    })
    action(bar,'edit','Editar rótulo de piloto',edit)
    action(bar,'save','Guardar foto o vídeo',save,'Guardar')
    const notice=part(ui,'div','film-tip')
    notice.setAttribute('role','status')
    const screen=part(ui,'div','film-screen')
    screen.hidden=true
    const sheet=part(screen,'div','film-sheet')
    sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true')
    const take=part(ui,'div','film-take');take.hidden=true
    const count=part(take,'span','')
    action(take,'cancel','Cancelar grabación',cancel,'Cancelar')
    let paused,time,back,objectURL,noticeTimer
    function tip(text){
      notice.textContent=text
      clearTimeout(noticeTimer)
      noticeTimer=setTimeout(()=>notice.textContent='',2300)
    }
    function persist(){
      if(!saveFilmPrefs(prefs)){
        notice.textContent='Preferencias solo para esta sesión'
        clearTimeout(noticeTimer)
        noticeTimer=setTimeout(()=>notice.textContent='',3200)
      }
    }
    let attempt=0,preparing
    function listen(){
      const now=++attempt
      audio.music=prefs.music
      audio.monitor(prefs.monitor&&audio.volume>0)
      audio.sync(film)
      update()
      if(!film.onTrack||!prefs.monitor||(audio.ready&&(!prefs.music||audio.scored))||document.hidden)return
      audio.unlock(prefs.music).then(ok=>{
        if(signal.aborted||attempt!==now||film.recording||!take.hidden)return
        if(ok)audio.sync(film)
        else if(prefs.music&&audio.ctx?.state==='running'){
          audio.music=prefs.music=false
          tip('Música no disponible')
          persist();audio.sync(film)
        }
        update()
      })
    }
    function update(){
      const audible=audio.ready&&audio.audible
      music.hidden=sound.hidden=!film.onTrack
      music.title=(prefs.music?'Desactivar música · ':'Activar música · ')+theme.title
      music.setAttribute('aria-label',music.title)
      music.setAttribute('aria-pressed',String(prefs.music))
      sound.innerHTML=symbol(audible?'sound':'muted')
      sound.title=audible?'Silenciar escucha':'Activar sonido'
      sound.setAttribute('aria-label',sound.title)
      sound.setAttribute('aria-pressed',String(audible))
      toggle.innerHTML=symbol(film.paused?'play':'pause')
      toggle.title=film.paused?'Reanudar cámara':'Pausar cámara'
      toggle.setAttribute('aria-label',toggle.title)
      lamp.hidden=film.onTrack
      blur.hidden=!film.onTrack
      blur.setAttribute('aria-pressed',String(film.blur))
      for(const [i,b] of options.entries())b.setAttribute('aria-pressed',String(film.location===locations[i]))
    }
    function paint(){
      if(signal.aborted)return
      name.hidden=!prefs.visible
      name.setAttribute('aria-label',paintCard(card,car,prefs,rankImage,countryImage)+'. Editar rótulo')
    }
    function show(title){
      if(screen.hidden&&take.hidden){
        back=document.activeElement
        paused=film.paused;time=film.time
      }
      film.paused=true;audio.stop()
      take.hidden=true;screen.hidden=false
      ui.classList.remove('is-clean','is-recording')
      dock.inert=name.inert=music.inert=exit.inert=true
      sheet.replaceChildren()
      sheet.onkeydown=null
      sheet.setAttribute('aria-label',title)
      part(sheet,'h2','',title)
      const dismiss=action(sheet,'exit','Cerrar panel',cancel)
      dismiss.focus({preventScroll:true})
    }
    function cleanup(){
      attempt++
      preparing?.abort();preparing=null
      sheet.querySelector("video")?.pause()
      film.recording?.dispose();film.recording=null;frame=null
      if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
      clearTimeout(noticeTimer)
    }
    release=cleanup
    function cancel(){
      cleanup()
      take.hidden=screen.hidden=true;sheet.replaceChildren()
      dock.inert=name.inert=music.inert=exit.inert=false
      ui.classList.remove('is-recording')
      film.time=time;film.paused=paused;listen()
      update();draw()
      if(back?.isConnected)back.focus({preventScroll:true})
    }
    screen.addEventListener('click',e=>{if(e.target===screen)cancel()})
    function edit(){
      show('Rótulo de carrera')
      function field(label,value,limit,placeholder){
        const row=part(sheet,'label','film-input',label)
        const input=part(row,'input','')
        input.value=value;input.maxLength=limit;input.placeholder=placeholder
        input.autocomplete='off';input.spellcheck=false
        return input
      }
      const pilot=field('Piloto',prefs.pilot,20,'Piloto')
      pilot.readOnly=prefs.profile
      if(prefs.profile)pilot.title='Nombre de tu perfil'
      const marks=part(sheet,'div','film-marks')
      if(prefs.identity.team.name||countryImage)marks.style.display='none'
      let chosen=prefs.badge
      const choices=badges.map((title,i)=>{
        const b=action(marks,'badge',title,()=>{chosen=i;render()})
        const icon=part(b,'canvas','')
        icon.width=icon.height=112
        crest(icon.getContext('2d'),0,0,112,i)
        return b
      })
      function render(){choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===chosen)))}
      render()
      let placement
      if(!countryImage&&!prefs.identity.team.name)marks.setAttribute('aria-label','Emblema del piloto')
      if(film.location!=='noche'){
        const row=part(sheet,'label','film-check','Logo PRL en vídeo')
        placement=part(row,'select','film-placement')
        for(const [value,text] of [['bottom','Abajo, centrado'],['left','Arriba, a la izquierda']]){
          const option=part(placement,'option','',text)
          option.value=value
        }
        placement.value=prefs.signature
      }
      const visibility=part(sheet,'label','film-check','Mostrar rótulo')
      const check=part(visibility,'input','')
      check.type='checkbox';check.checked=prefs.visible
      const apply=action(sheet,'primary','Guardar rótulo',()=>{
        prefs.badge=chosen
        if(!prefs.profile)prefs.pilot=pilot.value.trim()||'Piloto'
        if(placement)prefs.signature=placement.value
        prefs.visible=check.checked
        paint();cancel();persist()
      },'Guardar rótulo')
      sheet.onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.isComposing){e.preventDefault();apply.click()}}
    }
    function save(){
      show('Guardar toma')
      const filmOK=movieFormat(true)
      const label=(film.chill?'Con cierre PRL':film.onTrack?'Grabar vuelta':'Grabar vídeo')+' · '+(film.period+outroSeconds).toFixed(1).replace('.',',')+' s'
      if(filmOK&&film.chill)action(sheet,'loop','Guardar bucle sin cierre',()=>record(true,false),'Bucle sin cierre · '+film.period+' s')
      if(filmOK)action(sheet,'primary',label,()=>record(true),label)
      action(sheet,'photo','Guardar este plano',()=>record(false),'Foto del plano actual')
      part(sheet,'p','',filmOK?(film.onTrack?(prefs.music?'Sonido del coche y música de '+theme.title+'.':'Coche y ambiente. Activa la nota musical para incluir '+theme.title+'.'):'Garaje en silencio. El cierre de PRL lleva sonido.'):'Este navegador solo permite guardar fotos.')
    }
    function fail(message){
      cleanup()
      show('Toma interrumpida')
      part(sheet,'p','',message)
      action(sheet,'primary','Volver a Cine',cancel,'Volver a Cine')
    }
    function ready(blob,loop=false){
      cleanup()
      const video=blob.type.startsWith('video/')
      show(video?'Vídeo listo':'Foto lista')
      const preview=part(sheet,video?'video':'img','film-preview')
      if(video){preview.muted=!audio.audible;preview.playsInline=true;preview.controls=true;preview.loop=true}
      objectURL=URL.createObjectURL(blob)
      preview.src=objectURL
      const filename=fileName(car,loop?film.location+'-loop':film.location,blob.type)
      function download(){
        const link=document.createElement('a')
        link.href=objectURL;link.download=filename;link.target='_blank';link.rel='noopener'
        document.body.append(link);link.click();link.remove()
      }
      const file=new File([blob],filename,{type:blob.type})
      const native=navigator.canShare?.({files:[file]})&&navigator.share
      if(native)action(sheet,'primary','Guardar o compartir',async()=>{
        try{await navigator.share({files:[file]})}
        catch(e){if(e.name!=='AbortError'&&!signal.aborted)download()}
      },'Guardar o compartir')
      action(sheet,native?'photo':'primary','Descargar',download,'Descargar')
    }
    async function record(video,credits=true){
      sheet.replaceChildren()
      screen.hidden=true;take.hidden=false
      count.textContent=video?'Grabando…':'Preparando foto…'
      ui.classList.add('is-recording')
      const withSound=video&&film.onTrack
      const now=++attempt
      let outro
      if(withSound){
        count.textContent='Preparando sonido…'
        const ok=await audio.unlock(prefs.music)
        if(signal.aborted||attempt!==now)return
        if(!ok)return fail(prefs.music?'No se pudo preparar la música. Reintenta o desactiva la nota musical.':'No se pudo activar el audio. Pulsa el altavoz y vuelve a grabar.')
      }
      if(video&&credits){
        count.textContent='Preparando cierre…'
        preparing=new AbortController()
        try{outro=await prepareOutro(withSound?audio.ctx:null,preparing.signal)}
        catch{
          if(!signal.aborted&&attempt===now)fail('No se pudo cargar el cierre de PRL. Vuelve a guardar la toma.')
          return
        }
        if(signal.aborted||attempt!==now){outro.dispose();return}
        preparing=null
      }
      const warmup=film.chill&&video?[6,20,32,44,50,54,58,65,72]:[]
      if(warmup.length)count.textContent='Preparando planos…'
      const job=captureFilm({warmup,fade:film.chill?journeyFade:null,canvas,audio:withSound?audio:null,
        card:prefs.visible?card:null,video,outro,signature,seconds:film.period,
        motion:motion&&!reduced.matches,
        complete:blob=>ready(blob,!credits),error:fail,progress:(value,ending)=>{
          count.textContent=(ending?'Cierre PRL':'Grabando')+' · '+Math.max(0,Math.ceil((1-value)*(film.period+(credits?outroSeconds:0))))+' s'
        }})
      film.recording=job;frame=job.frame
      if(video){film.time=0;film.paused=false;film.lap=null}
      draw()
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&!take.hidden)fail('Mantén Cine en pantalla hasta que se complete el vídeo.')
      else if(take.hidden&&screen.hidden)listen()
    },{signal})
    let point
    canvas.addEventListener('pointerdown',e=>{point=[e.clientX,e.clientY]},{signal})
    canvas.addEventListener('pointermove',e=>{
      if(point&&e.buttons&&Math.hypot(e.clientX-point[0],e.clientY-point[1])>6&&!film.recording)stop()
    },{signal})
    canvas.addEventListener('pointerup',()=>{
      if(point&&!film.recording)ui.classList.toggle('is-clean')
      point=null
    },{signal})
    canvas.addEventListener('pointercancel',()=>{point=null},{signal})
    document.addEventListener('keydown',e=>{
      if(!screen.hidden||film.recording){
        e.stopImmediatePropagation()
        if(e.key==='Escape'){e.preventDefault();cancel()}
        return
      }
      if(!['Escape','ArrowRight',' '].includes(e.key)||e.key===' '&&ui.contains(e.target))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.key==='Escape')stop()
      else if(e.key==='ArrowRight')next.click()
      else toggle.click()
    },{signal,capture:true})
    listen();paint();draw()
    document.fonts?.ready.then(paint)
  }
  button.onclick=start
  return {start,stop,afterFrame(){updateFlag?.();frame?.()}}
}
