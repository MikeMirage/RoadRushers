import {teamUniform} from '../../src/team-liveries.js';
import {catalogSlot,slotKeys} from '../../src/catalog-slot.js'
import {loadCustomization} from '../../src/vehicle-customization.js'
import {prepareDriver,driverController,driverGlazing} from './pilot-study.js'
import {modelStrip} from './model-strip.js'
import {AutoBox} from './gearbox.js'
import {CarFilm,bindFilm} from './cinema.js'
import {animeEdges} from './edges.js'
import {styleFlags,styleName} from './anime.js'
import {driveBench} from './testroad.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {studioCatalog as catalog,setStopPower} from './cars.js'
import {skins} from './liveries.js'
import {wrapCar,customCar,validateKit,readKit,palette,options} from './fitment.js'
import {bindGarageLight,createHangar,garageNight} from './hangar.js'
import {teamShow} from './team.js'
import {createShop} from './workshop.js'
import {createStudio,finishCar} from './surface.js'
import {mechanics} from './dynamics.js'
import {WorkshopCrash} from './impact-audio.js'
import {withWheelMotion} from './wheel-motion.js'
import {putIcons,icon,defaultState,checked,pristine,inspector} from './panel.js'

const factoryThumb=id=>new URL(`../../src/workshop-thumbs/${id}-0.webp`,import.meta.url).href
const photos=Object.fromEntries(['apex','stratos','velo','raptor','c7-sport','s15','c992'].map(id=>[id,new URL(`./${id}.jpg`,import.meta.url).href]))
const el=id=>document.getElementById(id)
const degree=T.MathUtils.degToRad
const clamp=T.MathUtils.clamp
const modelById=id=>catalog.find(c=>c.id===id)
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const savekey='prl.p2.studio.1'
const stage=el('stage'),capture=el('capture')
let noticeId
function notify(message){
  clearTimeout(noticeId);el('notice').textContent=message;el('notice').hidden=false
  noticeId=setTimeout(()=>el('notice').hidden=true,2100)
}
function download(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

function start(){
  putIcons()
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2,-2,.06,120)
  camera.position.set(6,6,7)
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  renderer.outputColorSpace=T.SRGBColorSpace
  const canvas=renderer.domElement
  canvas.setAttribute('aria-label','Gira el coche arrastrando. Pellizca o usa la rueda para acercarte.')
  el('scene').appendChild(canvas)
  const orbit=new OrbitControls(camera,canvas)
  Object.assign(orbit,{minPolarAngle:.01,maxPolarAngle:Math.PI*.992,minZoom:.32,maxZoom:4,
    enableDamping:false,enablePan:false,rotateSpeed:.85,autoRotateSpeed:1.13,zoomSpeed:1})
  const studio=createStudio(renderer,scene)
  const hangar=createHangar(scene,renderer)
  const bayButton=el('hangar'),lightButton=el('bayLight')
  const override=new URLSearchParams(location.search).get('ambiente')
  let night=override==='noche'||(override!=='dia'&&garageNight())
  bindGarageLight(lightButton,night,value=>{
    night=value
    if(override){
      const link=new URL(location.href)
      link.searchParams.set('ambiente',night?'noche':'dia')
      try{history.replaceState(history.state,'',link)}catch{}
    }
    requestDraw()
  })
  let workshop=new URLSearchParams(location.search).get('fondo')!=='liso'
  function showWorkshop(){
    bayButton.setAttribute('aria-pressed',String(workshop))
    bayButton.title=workshop?'Usar fondo liso':'Mostrar taller'
    bayButton.setAttribute('aria-label',bayButton.title)
  }
  showWorkshop()
  bayButton.onclick=()=>{
    workshop=!workshop
    showWorkshop()
    if(!team.active&&!live.on&&!compare)positionView('hero')
    requestDraw()
  }
  const paintFrame=animeEdges(renderer,scene,camera)
  const settings=new Map(),kits=new Map()
  let power,releaseWrap,revTime=0,gas=0,gearbox
  const team=teamShow({scene,camera,studio,model:()=>car,colors:()=>s,draw:requestDraw,
    setView,restore:focus,reduced:reduceMotion,previousAssembly,prepare(){
      if(live.on)bench.toggle(false)
      if(compare)comparison(false)
      cancelTarget();halt()
    }})
  const shop=createShop({team,model:()=>car,style:()=>styleName(s),notify,edit,focus,draw:requestDraw,rev:()=>{
    revTime=.96;requestDraw()
  }})
  const shaderKeys=['anime','rimSize','rimHard','rimPink','rimBlue','rimTurn','animeGain','cel','celStrength','bands','vertical','ink']
  let car,s,finish,rig,dirty=true,clock=0,previous=0,compare=false,aiming=false,playing=false
  let width=1,height=1,lastTime=0,frameQueued=false,brakeTimer
  const panel=inspector({state:()=>s,car:()=>car,change,trigger})

  const bench=driveBench({scene,draw:requestDraw,settings:()=>s,model:()=>car,
    prepare:()=>{if(team.active){team.stop();positionView('hero')}if(compare)comparison(false);cancelTarget();halt()},render:tab=>{panel.render(tab);if(tab==='drive')shop.show('studio')},
    reset:()=>{previous=0;refresh(true)}})
  const live=bench.d
  const impacts=new WorkshopCrash()
  const film=new CarFilm()
  const cinema=bindFilm(film,el('cinema'),{
    host:stage,model:()=>car,draw:()=>{resize();requestDraw()},light:()=>lightButton.click(),
    open(){
      if(team.active||compare||live.on||aiming)return false
      impacts.reset()
      halt()
      document.body.classList.add('in-film')
    },
    close(){document.body.classList.remove('in-film')}
  })
  // One orbit and zoom shared with the orthographic material reference.
  // Match the frame at the target plane, with a real vanishing point
  // behind it so that the workbenches recede as the camera comes down.
  const lens=new T.PerspectiveCamera(42,1,.35,96)
  const inspection=new T.DirectionalLight('#ffeddb',3.95)
  inspection.position.set(3,-6,3)
  inspection.visible=false
  scene.add(inspection)
  function viewCamera(){
    if(film.active)return film.update(car,width/height)
    if(camera.position.y<0||!workshop||compare||live.on||!team.displayedCar.root.visible)return camera
    const distance=7.35
    lens.position.copy(camera.position).sub(orbit.target).setLength(distance).add(orbit.target)
    lens.quaternion.copy(camera.quaternion)
    const scale=lens.near/(camera.zoom*distance)
    lens.projectionMatrix.makePerspective(camera.left*scale,camera.right*scale,camera.top*scale,camera.bottom*scale,lens.near,lens.far)
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
    lens.updateMatrixWorld()
    return lens
  }
  function requestDraw(){
    dirty=true
    if(!frameQueued&&!document.hidden){frameQueued=true;requestAnimationFrame(animate)}
  }
  function prepareBay(){
    inspection.visible=!film.active&&camera.position.y<0
    const bay=!inspection.visible&&workshop&&!compare&&!live.on&&team.displayedCar.root.visible
    stage.classList.toggle('in-workshop',bay)
    lightButton.hidden=!bay
    el('cinema').hidden=!bay||team.active
    const stop=el('brakePreview')
    stop.hidden=compare||live.on||team.active||el('camera').value!=='rear'
    stop.classList.toggle('lit',s.brakes)
    const dark=bay&&film.dark(night)
    studio.night(dark,bay,s.sun,film.onTrack?film.lap?.state:null)
    return bay
  }
  function drawCar(view,bay,now){
    const shown=team.displayedCar
    shown.suspension?.update()
    team.shadePrevious(view,clock,bay&&film.dark(night),bay)
    hangar.update(view,bay,team.active,reduceMotion.matches?0:now*.001,bay&&film.dark(night),shown,film.active&&film.shot===1?{...s,glow:(s.glow??58)*.36,tilt:96}:s,film.onTrack?film.lap?.state:null)
    paintFrame(s,shown,view)
    cinema.afterFrame()
  }
  function animate(now){
    frameQueued=false
    if(document.hidden)return
    const dt=previous?Math.min(.05,(now-previous)/1000):1/60
    previous=now
    if(orbit.autoRotate)orbit.update(dt)
    const delta=live.on?bench.step(dt):dt
    clock+=delta
    if(dirty||playing){
      const state=rig.step(s,delta,clock,live.on?live:null)
      const inspect=el('camera').value==='spring'&&!live.on&&!film.active&&!team.active&&!reduceMotion.matches
      if(inspect){
        // A slow one-wheel bump demonstrates bump travel and steering lock.
        const hub=car.wheels.find(w=>w.front&&w.s>0).pivot
        hub.position.y+=.06*Math.sin(clock*2.95)
        hub.rotation.y=.28*Math.sin(clock*1.475)
        car.body.rotation.z+=.026*Math.sin(clock*2.95-.6)
        car.root.updateMatrixWorld(true)
      }
      const target=revTime>0?Math.min(1,revTime*7):0
      gas+=(target-gas)*(1-Math.exp(-dt*15))
      if(gas<.002&&!target)gas=0
      revTime=Math.max(0,revTime-dt)
      if(gas&&!reduceMotion.matches){
        car.body.rotation.x-=gas*.024
        car.body.rotation.z+=gas*Math.sin(clock*47)*.006
        car.body.updateMatrixWorld(true)
      }
      const throttle=live.on?clamp(live.accel*2,0,1):0
      if(!live.on)gearbox=null
      else (gearbox??=new AutoBox()).step(delta,live.speed,throttle,live.brake)
      const lap=film.advance(car,dt)
      const firing=power.update(lap?.input??{transmission:gearbox,time:clock,dt:delta,speed:live.on?live.speed*3.6:s.speed,benchStop:!live.on&&s.brakes,
        throttle,brake:live.on?live.brake:s.brakes,rev:Math.max(gas,team.rev)})
      const view=viewCamera()
      const bay=prepareBay()
      finish.update(team.lightTest==null?s:{...s,lights:team.lightTest,intensity:185},view,clock,state.up,bay&&film.dark(night),bay)
      if(lap&&lap.state.brake>.08)setStopPower(car.materials.Pilotos,2.94)
      if(live.on){
        setStopPower(car.materials.Pilotos,live.brake?3:.055)
        bench.telemetry(now/1000,live.travel)
      }
      const inService=team.step(dt)
      try{drawCar(view,bay,now)}finally{lap?.restore()}
      dirty=false
      playing=film.active?!film.paused:inspect||inService||(live.on?!live.paused:state.moving||firing)||orbit.autoRotate||revTime>0||gas>0
    }
    if(playing)requestDraw()
    else previous=0
  }

  function resize(){
    width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight)
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2.25))
    renderer.setSize(width,height)
    const size=framing(car.opt)
    const top=document.querySelector('.identity').getBoundingClientRect().bottom-stage.getBoundingClientRect().top
    const bottom=height>450?67:50
    const frame=Math.min(width*1.13,Math.max(124,height-top-bottom+12)*(car.opt.id==='raptor'&&height<375?1.63:1.79))
    const mid=height*.5+clamp((top-bottom)*.35,0,height*.07)-(height<245?3:0)
    const units=size.width/frame
    camera.left=-width*.5*units;camera.right=width*.5*units
    camera.top=mid*units;camera.bottom=(mid-height)*units
    camera.updateProjectionMatrix()
    stage.style.setProperty('--frame',frame+'px');stage.style.setProperty('--horizon',mid+'px')
    requestDraw()
  }

  // The plain reference view keeps the original orthographic proportions.
  function framing(opt){
    const [azimuth,elevation,width,target]={
      apex:[39.8,27.5,5.64,.59],stratos:[45,27,5.56,.59],
      velo:[40,29,5.63,.565],raptor:[43,30,6.08,.8],'c7-sport':[41,28,5.64,.56],s15:[43,25,5.56,.606],c992:[43,18,5.77,.584]
    }[opt.id]??[42,opt.raid?26:22,Math.max(5.16,opt.h>2?6.8:(opt.nose-opt.back)*1.315),opt.h*.46]
    return {azimuth,elevation,width,target}
  }
  function halt(){
    cinema.stop()
    orbit.autoRotate=false
    el('spin').setAttribute('aria-pressed',false)
  }
  function positionView(view){
    const c=car.opt,base=framing(c)
    if(view==='hall'&&!workshop){workshop=true;showWorkshop()}
    const [angle,tilt,zoom,x=0,y=base.target,z=0]={
      hero:workshop&&!compare&&!live.on?[37,17.5,.825,-.133,base.target+.26,.115]:[base.azimuth,base.elevation,1],
      hall:[42,23,.422,0,1.05,0],
      front:[0,9,1.22],side:c.id==='c992'?[90,0,1.02]:[90,7,.97],rear:[180,10,1.16],top:[90,89.4,.96],
      under:c.poster?[width>=height?88:12,-80,.96,0,.36,0]:[12,-76,1.38,0,.22,0],spring:[3,-39,4,.575,c.radius,c.front],
      low:[36,6,1.07],wheel:[66,15,2.45,c.axle,c.radius,c.front]
    }[view]
    halt();team.freeCamera()
    setView(angle,tilt,zoom,[x,y,z])
    el('camera').value=view
  }
  function setView(angle,tilt,zoom,target){
    const a=degree(angle),e=degree(tilt)
    orbit.target.fromArray(target)
    camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(10).add(orbit.target)
    camera.zoom=zoom;camera.updateProjectionMatrix()
    orbit.update();camera.updateMatrixWorld(true)
    el('fit').textContent=Math.round(camera.zoom*100)+' %'
    requestDraw()
  }
  function zoom(multiplier){
    team.freeCamera()
    camera.zoom=clamp(camera.zoom*multiplier,orbit.minZoom,orbit.maxZoom)
    camera.updateProjectionMatrix();orbit.update()
    el('fit').textContent=Math.round(camera.zoom*100)+' %';requestDraw()
  }
  orbit.addEventListener('change',()=>{
    el('fit').textContent=Math.round(camera.zoom*100)+' %'
    el('camera').value='free';requestDraw()
  })
  orbit.addEventListener('start',()=>{team.freeCamera();if(!film.active)halt()})
  el('spin').onclick=()=>{
    if(live.on)bench.toggle(false)
    orbit.autoRotate=!orbit.autoRotate
    el('spin').setAttribute('aria-pressed',orbit.autoRotate)
    requestDraw()
  }
  el('brakePreview').onclick=()=>trigger('brake')
  el('out').onclick=()=>zoom(1/1.2);el('in').onclick=()=>zoom(1.2)
  el('camera').onchange=e=>positionView(e.target.value)
  el('fit').onclick=()=>positionView('hero')
  function expand(){
    const big=el('studio').classList.toggle('big'),b=el('expand')
    b.innerHTML=icon(big?'shrink':'expand');b.setAttribute('aria-pressed',big)
    b.title=big?'Mostrar ajustes':'Ampliar visor';b.setAttribute('aria-label',b.title)
    resize()
  }
  el('expand').onclick=expand
  function cancelTarget(){
    aiming=false;orbit.enabled=!compare;el('cancelTarget').hidden=true
    document.body.classList.remove('targeting')
  }
  el('cancelTarget').onclick=cancelTarget
  function comparison(on){
    if(on&&live.on)bench.toggle(false)
    compare=on;cancelTarget()
    el('compare').setAttribute('aria-pressed',on);el('comparison').hidden=!on
    el('compare').querySelector('span').textContent=on?'Salir':'Comparar'
    if(on){
      positionView('hero');el('split').value=50
      el('comparison').style.setProperty('--cut','50%')
    }
    requestDraw()
  }
  el('compare').onclick=()=>comparison(!compare)
  el('split').oninput=e=>el('comparison').style.setProperty('--cut',e.target.value+'%')
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||el('library').open)return
    if(aiming)cancelTarget()
    else if(live.on)bench.toggle(false)
    else if(compare)comparison(false)
    else if(el('studio').classList.contains('big'))expand()
  })

  function refresh(baseline=false,onSound){
    studio.apply(s)
    const point=rig.apply(s,baseline||reduceMotion.matches,onSound)
    finish.apply(s,point)
    panel.sync()
    requestDraw()
  }
  function change(values,onSound){
    el('notice').hidden=true
    Object.assign(s,values)
    if('brakes' in values&&values.brakes)rig.impulse('brake')
    if('speed' in values)s.brakes=false
    if(live.on&&('speed' in values||'steer' in values)){
      if(live.mode!=='manual')bench.changeMode('manual')
      if('speed' in values)live.manualSpeed=s.speed
      if('steer' in values)live.manualSteer=s.steer
      live.paused=false
    }
    refresh(false,onSound)
  }
  function trigger(action){
    if(action==='drive'){bench.toggle(true);return}
    if(action==='bump'&&live.on){bench.bump();return}
    el('notice').hidden=true
    if(action==='target'){
      if(aiming){cancelTarget();return}
      comparison(false);halt()
      aiming=true;document.body.classList.add('targeting');orbit.enabled=false
      el('cancelTarget').hidden=false;return
    }
    cancelTarget()
    if(action==='repair'){impacts.reset();change(pristine);notify('Carrocería reparada')}
    if(action==='impact'){
      const pan=s.zone==='side'?.62:s.zone==='point'?s.hitX*.55:0
      const sound=impacts.hit(car.opt.id,.58+s.damage*.0036,pan,s.zone==='point'&&s.hitPane>=0&&s.crack<100)
      change({damage:Math.min(100,s.damage+34),crack:Math.min(100,s.crack+24),
        detach:Math.min(100,s.detach+28)},sound)
      rig.impulse('hit')
    }
    if(action==='brake'){
      clearTimeout(brakeTimer)
      change({brakes:true})
      brakeTimer=setTimeout(()=>{brakeTimer=0;change({brakes:false})},1050)
    }
    if(action==='bump'){rig.impulse('bump');requestDraw()}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!aiming)return
    const rect=canvas.getBoundingClientRect()
    const hit=rig.pick(viewCamera(),(e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
    if(!hit){notify('Marca un punto de la carrocería');return}
    const {point,pane,uv}=hit
    const sound=impacts.hit(car.opt.id,pane>=0?.42:.7,point.x*.55,pane>=0)
    cancelTarget()
    change({zone:'point',hitX:point.x,hitY:point.y,hitZ:point.z,
      hitPane:pane,hitU:uv?.x??.5,hitV:uv?.y??.5,
      damage:Math.max(s.damage,pane===-1?46:22),crack:pane===-1?s.crack:Math.max(s.crack,58)},sound)
    rig.impulse('hit')
  })
  function focus(part){
    if(aiming)cancelTarget()
    if(compare)comparison(false)
    halt()
    const c=car.opt
    const view={
      wing:[144,21,1.26,[0,c.h*.56,-.66]],
      visorMode:[4,17,2.15,[0,c.h-.14,c.id==='titan'?1.49:.36]],
      plateStyle:[177,6,2.45,[0,c.id==='raptor'?.78:.515,c.rear-.55]],
      lettering:[79,6,stage.clientHeight<420?3.06:3.6,[c.axle,c.radius,c.front]],
      exhaust:c.id==='velo'?[119,10,1.59,[.63,.32,-.28]]:[145,9,1.18,[0,c.base+.25,-.65]],
      flame:c.id==='velo'?[122,11,1.5,[.57,.31,-.39]]:[151,10,1.41,[0,.45,c.rear-.48]],
      engine:[29,35,1.28,[0,c.h*.58,.64]],
      turbo:[34,21,1.28,[0,c.h*.48,.7]],
      neon:[54,11,.96,[0,c.h*.43,0]],
      tires:[65,12,2.24,[c.axle,c.radius,c.front]],
      rims:[81,9,2.67,[c.axle,c.radius,c.front]],
      brakes:[82,7,2.98,[c.axle,c.radius,c.front]]
    }[part]
    if(view)setView(...view)
    else positionView('hero')
  }
  function edit(kit,colors){
    kits.set(car.opt.id,validateKit(car.opt.id,kit))
    Object.assign(s,colors)
    select(car.opt.id,undefined,false,true)
  }
  function disposeModel(){
    if(!car)return
    team.stop()
    releaseAssembly(car,power,releaseWrap,finish)
  }
  function releaseAssembly(car,power,releaseWrap,finish){
    car.root.removeFromParent()
    car.driverRig?.dispose()
    power?.dispose()
    releaseWrap?.()
    finish.dispose()
    const geometries=new Set(),materials=new Set(Object.values(car.materials))
    car.root.traverse(o=>{
      if(o.isMesh||o.isLine)geometries.add(o.geometry)
      if(o.material)materials.add(o.material)
    })
    for(const g of geometries)g.dispose()
    for(const m of materials)m.dispose()
  }
  // The viewer rebuilds previews on every edit, so reconstruct the saved
  // configuration once on confirmation. Use the same shaders on both cars.
  function previousAssembly(kit){
    const id=car.opt.id,old=customCar(id,kit)
    const look=kit.skin===car.kit.skin?s:{...s,...palette(id,kit)}
    const coat=finishCar(old,studio),release=wrapCar(old)
    const physics=mechanics(old)
    coat.apply(look,physics.apply(look,true))
    const {up}=physics.step(look,0,clock)
    const fx=old.power.mount()
    return {
      car:old,
      shade(view,time,dark,bay){
        coat.update(look,view,time,up,dark,bay)
      },
      dispose(){releaseAssembly(old,fx,release,coat)}
    }
  }
  function select(id,preset,forceFactory=false,keepCamera=false){
    const item=modelById(id)
    if(!item)return
    el('notice').hidden=true
    const index=catalog.indexOf(item)
    const wasComparing=compare
    if(live.on)bench.clear()
    if(preset&&live.on)bench.toggle(false)
    if(brakeTimer){clearTimeout(brakeTimer);s.brakes=false;brakeTimer=0}
    impacts.reset();halt();cancelTarget();disposeModel()
    const kit=preset?validateKit(id,preset.kit):forceFactory?validateKit(id):kits.get(id)||readKit(id)
    kits.set(id,kit)
    revTime=gas=0
    let prepared
    car=customCar(id,kit,{prepareCabin:model=>{prepared=prepareDriver(model,true)}})
    const slot=slotKeys.find(key=>catalogSlot(key).model===id)
    if(slot)driverGlazing(prepared.glass,car.cockpit?.bespoke,loadCustomization({id:slot}))
    car.driverRig=driverController(car,prepared)
    scene.add(car.root);studio.bind(car)
    const baseline={...defaultState(car),...palette(id,kit)}
    if(s&&!preset&&!settings.has(id)&&!forceFactory)for(const k of shaderKeys)baseline[k]=s[k]
    s=preset?checked(preset.values,baseline):(settings.get(id)||baseline)
    settings.set(id,s)
    hangar.suit(car,teamUniform())
    finish=finishCar(car,studio)
    releaseWrap=wrapCar(car)
    rig=mechanics(car)
    power=withWheelMotion(car,car.power.mount())
    el('name').textContent=item.name;el('type').textContent=item.type
    el('index').textContent=String(index+1).padStart(2,'0')
    el('reference').src=photos[id]??factoryThumb(id)
    el('comparison').style.setProperty('--bg',baseline.floor)
    for(const b of el('models').children)b.setAttribute('aria-pressed',b.dataset.id===id)
    showCar()
    panel.render();resize();refresh(true);shop.show()
    comparison(wasComparing&&!preset)
    if(!keepCamera&&shop.mode!=='team')focus(shop.mode==='tune'?shop.piece:'hero')
    const v=preset?.view
    if(v&&Array.isArray(v.target)&&v.target.length===3&&v.target.every(x=>Number.isFinite(x)&&Math.abs(x)<4)
       &&[v.azimuth,v.elevation,v.zoom].every(Number.isFinite)){
      setView(v.azimuth%360,clamp(v.elevation,.9,89.4),clamp(v.zoom,orbit.minZoom,orbit.maxZoom),v.target)
      if(Array.from(el('camera').options).some(o=>o.value===v.mode))el('camera').value=v.mode
    }
    el('state').hidden=true
  }
  for(const item of catalog){
    const b=document.createElement('button')
    b.type='button';b.dataset.id=item.id;b.setAttribute('aria-label',item.name)
    const img=document.createElement('img'),name=document.createElement('span')
    img.src=factoryThumb(item.id);img.alt='';img.draggable=false
    name.textContent=item.name;b.append(img,name)
    b.onclick=()=>{
      const rear=el('camera').value==='rear'&&!team.active&&!live.on
      select(item.id)
      if(rear)positionView('rear')
    }
    el('models').append(b)
  }
  const showCar=modelStrip(el('models'))
  el('reset').onclick=()=>{
    if(live.on)bench.toggle(false)
    settings.delete(car.opt.id);comparison(false);clock=0;select(car.opt.id,undefined,true)
    notify('Ajustes de fábrica')
  }

  // Export the live WebGL view only. No HTML, slider or reference image
  // can accidentally end up baked into the PNG.
  capture.onclick=()=>{
    if(capture.disabled)return
    capture.disabled=true
    const ratio=renderer.getPixelRatio()
    try{
      renderer.setPixelRatio(Math.min(3.5,2560/Math.max(width,height)))
      const {up}=rig.step(s,0,clock,live.on?{...live,advance:0}:null)
      const view=viewCamera()
      const bay=prepareBay()
      finish.update(s,view,clock,up,bay&&film.dark(night),bay)
      if(team.active)team.step(0)
      if(live.on)setStopPower(car.materials.Pilotos,live.brake?3:.055)
      drawCar(view,bay,performance.now())
      const name=car.opt.id+'-estudio.png'
      canvas.toBlob(blob=>{
        capture.disabled=false
        if(!blob){notify('No se pudo exportar la imagen');return}
        download(blob,name)
        notify('PNG del modelo 3D guardado')
      },'image/png')
    }catch{
      capture.disabled=false;notify('No se pudo exportar la imagen')
    }finally{
      renderer.setPixelRatio(ratio);requestDraw()
    }
  }

  const library=el('library'),status=el('message')
  function snapshot(){
    const d=T.MathUtils.radToDeg
    return {
      version:1,id:car.opt.id,title:el('title').value.trim().slice(0,44)||car.opt.name,
      kit:{...car.kit},values:{...s},view:{mode:el('camera').value,azimuth:d(orbit.getAzimuthalAngle()),elevation:90-d(orbit.getPolarAngle()),zoom:camera.zoom,target:orbit.target.toArray()}
    }
  }
  function valid(p){return p?.version===1&&modelById(p.id)&&typeof p.values==='object'&&p.values&&typeof p.title==='string'}
  function list(){
    try{return JSON.parse(localStorage.getItem(savekey)||'[]').filter(valid).slice(0,50)}
    catch{return []}
  }
  function store(records){
    try{localStorage.setItem(savekey,JSON.stringify(records));return true}
    catch{status.textContent='No se puede guardar en este navegador. Usa Exportar JSON.';return false}
  }
  function savedItems(){
    const rows=list()
    el('saved').replaceChildren()
    rows.forEach((row,i)=>{
      const div=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button')
      const title=document.createElement('span'),carName=document.createElement('small'),swatch=document.createElement('i')
      div.className='slot';del.className='square'
      title.textContent=row.title;carName.textContent=modelById(row.id).name
      if(/^#[0-9a-f]{6}$/i.test(row.values.paint))swatch.style.backgroundColor=row.values.paint
      title.append(carName);load.append(swatch,title)
      del.setAttribute('aria-label','Borrar '+row.title);del.innerHTML=icon('trash')
      load.onclick=()=>{library.close();select(row.id,row);notify('Ajustes aplicados')}
      del.onclick=()=>{
        if(!del.dataset.confirm){del.dataset.confirm='yes';del.textContent='¿Sí?';return}
        if(store(rows.filter((_,j)=>i!==j)))savedItems()
      }
      div.append(load,del);el('saved').append(div)
    })
  }
  el('presets').onclick=()=>{
    el('title').value=car.opt.name+' · '+String(list().length+1).padStart(2,'0')
    status.textContent='Los ajustes se guardan en este navegador.'
    savedItems();library.showModal()
  }
  el('close').onclick=()=>library.close()
  el('saveForm').onsubmit=e=>{
    e.preventDefault();const records=list()
    if(records.length>=50){status.textContent='Borra un ajuste o exporta a JSON. Hay 50 guardados.';return}
    if(store([snapshot(),...records])){library.close();notify('Ajuste guardado')}
  }
  el('export').onclick=()=>download(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),car.opt.id+'-ajustes.json')
  el('import').onclick=()=>el('file').click()
  el('file').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    e.target.value=''
    try{
      if(file.size>65536)throw Error()
      const p=JSON.parse(await file.text())
      if(!valid(p))throw Error()
      library.close();select(p.id,p);notify('Ajustes importados')
    }catch{status.textContent='Elige un JSON exportado desde este estudio.'}
  }

  const launch=new URLSearchParams(location.search)
  const id=modelById(launch.get('car'))?.id||catalog[0].id
  const setup=readKit(id)
  if(launch.has('taller'))try{Object.assign(setup,validateKit(id,JSON.parse(launch.get('taller'))))}catch{}
  for(const k of ['plate','label','visorPilot','visorTeam'])if(launch.has(k))setup[k]=launch.get(k)
  if(launch.has('skin')){
    const pick=launch.get('skin')
    setup.skin=skins[id].find(row=>row.id===pick||row.motif===pick)?.id||skins[id][Number(pick)-1]?.id||''
  }
  for(const k of ['visorMode',...Object.keys(options)])if(launch.has(k))setup[k]=Number(launch.get(k))
  kits.set(id,validateKit(id,setup))
  select(id)
  if(launch.has('faros')&&car.flaps.length)change({popup:launch.get('faros')==='1'})
  const style=launch.get('estilo')||(launch.get('rim')==='anime'?'rim':'')
  if(style){
    change(styleFlags(style))
    if(!launch.has('panel')){panel.render('light');shop.show('studio')}
  }
  if(launch.get('panel')==='hit'){shop.show('studio');panel.render('hit')}
  if(launch.get('panel')==='skins'||launch.get('panel')==='tune')shop.show(launch.get('panel'))
  if(launch.has('pieza'))shop.face(launch.get('pieza'))
  if(launch.get('panel')==='team'){
    shop.show('team')
    if(launch.has('act'))team.show(launch.get('act'))
  }
  if(launch.has('enfoque')||launch.has('polvo')){
    const edit={}
    if(launch.has('enfoque'))edit.tilt=Number(launch.get('enfoque'))
    if(launch.has('polvo'))edit.motes=Number(launch.get('polvo'))
    change(checked(edit,s))
  }
  if(launch.get('vista')==='nave'&&!team.active)positionView('hall')
  if(launch.get('vista')==='bajos'&&!team.active)positionView('under')
  if(launch.get('vista')==='suspension'&&!team.active)positionView('spring')
  if(launch.get('vista')==='trasera'&&!team.active)positionView('rear')
  if(launch.get('vista')==='frente'&&!team.active)positionView('front')
  if((id==='s15'||id==='c992'||car.opt.shell)&&!team.active){
    const view=launch.get('vista')
    const angles={perfil:'side',cenital:'top',bronce:'wheel',llanta:'wheel'}
    if(Object.hasOwn(angles,view))positionView(angles[view])
    if(id==='c992'&&view==='morro')setView(39,4,1.22,[0,framing(car.opt).target,0])
    if(car.opt.sculpted||car.opt.street){
      const {nose,back}=car.opt
      if(view==='capo')setView(23,28,1.74,[0,.57,nose*.75])
      if(view==='rasante')setView(58,10,1.81,[0,.57,nose*.75])
      if(view==='faros'){
        const lamp={
          tridente:[41,21,[.66,.633,1.886]],p1:[18,28,[.61,.49,2.08]],
          spyder:[29,27,[.667,.596,1.86]],zen:[22,28,[.624,.514,2.065]],
          alsace16:[18,22,[.598,.593,2.017]],'zeta-c':[28,24,[.68,.684,1.806]],
          iska:[31,26,[.715,.623,1.87]],serpe:[24,30,[.661,.554,2.125]],
          'stern-a':[21,9,[0.613,0.651,2.2]],
          'gulf-gt':[23,8,[0.565,0.703,2.111]],
          'b95':[26,14,[0.525,0.668,1.803]],
          'suzuka':[23,11,[0.635,0.635,2.258]],
          'ingol':[26,17,[0.599,0.641,2.026]],
          'fuji':[26,19,[0.619,0.637,2.026]],
          'azur':[29,23,[0.611,0.667,1.906]],
          'vantor':[25,19,[0.675,0.631,2.117]],
          'munich':[19,9,[0.531,0.643,2.358]],
          'crown':[24,10,[0.693,0.583,2.385]],
          'boxer-s':[23,11,[0.585,0.643,2.149]],
          'fiera':[26,12,[0.644,0.618,2.291]],
          'stelva':[25,12,[0.631,0.779,2.284]],
          'ursa-sv':[28,13,[0.678,0.751,2.451]],
          'cayen':[29,21,[0.684,0.814,2.275]],
          'ranger-sv':[25,9,[0.662,0.888,2.366]],
          'silber-300':[24,11,[0.647,0.593,2.22]],
          'sovereign-e':[28,23,[0.556,0.571,2.016]],
          'speed56':[32,22,[0.581,0.6,1.836]],
          'belle-57':[28,9,[0.74,0.781,2.513]],
          'siete':[29,23,[0.682,0.654,2.374]],
          'yang':[27,14,[0.701,0.538,2.349]],
          'neyo':[29,15,[0.747,0.511,2.301]],
          'cyber':[26,20,[0.663,0.682,2.07]],
          'paris-2':[27,12,[0.463,0.893,1.759]],
          'burbuja':[28,14,[0.569,0.644,1.059]],
          'montane-110':[25,16,[0.579,0.584,1.844]],
          'd21':[26,19,[0.678,0.61,2.331]],
          'rocoso':[22,11,[0.664,0.603,2.299]],
          'fenix77':[29,15,[0.585,0.608,2.446]],
          'stinger63':[20,15,[0.576,0.769,1.899]],
          'tempesta':[25,10,[0.692,0.709,2.554]],
          'boreal22':[17,13,[0.565,0.629,2.147]],
          'selene4':[24,17,[0.586,0.632,2.063]],
          'ingol-s':[26,15,[0.595,0.667,2.054]],
          'lago37':[23,14,[0.597,0.59,1.928]],
          'kaze240':[30,17,[0.61,0.63,1.93]],
          'sakura-na':[18,17,[0.529,0.675,1.7]],
          'hako71':[26,13,[0.565,0.63,2.115]],
          'sen-2':[26,18,[0.597,0.568,1.949]],
          'ingol-q':[26,11,[0.653,0.746,2.32]],
          'sangue':[27,14,[0.666,0.678,2.403]],
          'stern-63':[22,12,[0.651,0.836,2.405]],
          'levanto':[23,14,[0.656,0.776,2.43]],
          'jade-y':[30,16,[0.652,0.932,2.32]],
          'zeta-7x':[27,11,[0.636,0.717,2.333]],
          'neyo-el':[27,12,[0.679,0.731,2.47]],
          'avatar-11':[27,11,[0.678,0.717,2.391]],
          'flecha88':[24,10,[0.14,0.298,2.19]],
          'corsa04':[22,12,[0.132,0.316,2.25]],
          'kurz17':[25,14,[0.688,0.581,1.911]],
          'marano49':[28,12,[0.793,0.545,2.401]],
          'prisma74':[22,10,[0.619,0.603,2.446]],
          'onix-h':[27,14,[0.796,0.572,2.138]]
        }[id]
        if(lamp){
          change({lights:launch.get('luces')!=='0',sweep:false})
          setView(lamp[0],lamp[1],3.91,lamp[2])
        }
      }
      if(view==='pilotos'){
        setView(-164,12,1.9,[0,.508,back*.75-.19])
        if(launch.get('freno')==='1')el('brakePreview').click()
      }
    }
    if(view==='faros'&&car.opt.poster&&car.flaps.length){
      const {x,y,z}=car.flaps[1].position
      setView(20,car.opt.covers?23:8,3.91,car.opt.covers?[.673,.55,2.005]:[x,y+.012,z+.253])
    }
    if(view==='angulo')setView(223,6,1.16,[0,framing(car.opt).target,0])
    if(view==='zaga')setView(137,19,1.035,[0,framing(car.opt).target,0])
    if(view==='estudio'){
      if(workshop)bayButton.click()
      if(car.opt.sculpted||car.opt.street){
        change({cel:false,anime:false,paint:'#93959d',accent:'#93959d',coat:85,roughness:24,lights:false,sweep:false})
        setView(16,32,1.73,[0,.57,car.opt.nose*.75])
      }else positionView('hero')
    }
    if(view==='trasera'&&launch.get('freno')==='1')el('brakePreview').click()
  }
  if(launch.get('ampliar')==='1')expand()
  if(launch.get('conducir')==='1')bench.toggle(true)
  else if(launch.get('vista')==='cine'&&workshop&&!reduceMotion.matches)cinema.start()
  new ResizeObserver(resize).observe(stage)
  document.fonts.ready.then(resize)
  // Idle movement is intentionally slower than the 60 Hz service animation.
  setInterval(()=>{if(workshop&&!film.active&&!reduceMotion.matches&&!team.active&&!live.on&&!compare&&!document.hidden&&!playing)requestDraw()},100)
  document.addEventListener('visibilitychange',()=>{previous=0;if(document.hidden)impacts.reset();else requestDraw()})
  canvas.addEventListener('webglcontextlost',()=>{el('state').textContent='Recuperando el visor…';el('state').hidden=false})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
}

try{start()}catch(error){
  el('state').hidden=false
  el('state').textContent='No se pudo iniciar el estudio. Abre el visor en un navegador compatible con WebGL 2.'
  console.error(error)
}

