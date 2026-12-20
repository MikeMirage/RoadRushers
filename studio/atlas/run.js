import {atlasPracticeSection} from '../../src/sahara-stages.js'
import {World} from '../../src/world.js'
import {Circuit} from '../../src/circuit.js'
import {createDrive,scoringProgress} from '../../src/rally-drive.js'
import {formatTime} from '../../src/physics.js'
import {updateStageNotice} from '../../src/rally-stage.js'
import {VEHICLES} from '../../src/config.js'
import {playgroundTracks} from '../../src/playground.js'
import {TestPilot} from '../../src/test-pilot.js'
import {FIXED_STEP as dt} from '../../src/timing.js'
import {applyDirection} from '../tramos/direccion.js'
import {useStudioCar} from '../tramos/vehiculo.js'
import {studioCatalog as catalog} from '../p2/cars.js'
import {VEHICLES as approved} from '../../src/game-catalog.js'
import {fitPowertrain} from '../../src/powertrain.js'
import {styleFlags,styleName} from '../p2/anime.js'
import {readKit,validateKit} from '../p2/fitment.js'
import {variants} from './pistas.js'
const el=s=>document.getElementById(s)
const params=new URLSearchParams(location.search)
const carStyle=styleFlags(params.get('estilo'))
let lakeTest=false,impactRun=false,flagTime=Infinity
// Compare two approaches to the same boulder at exactly the same speed.
// These are initial poses only. The physics step decides the outcome.
const approaches=new Map([
  ['duna',   {start:.21,turn:.74,speed:27}],
  ['roce',   {start:.533,  turn:-.27,speed:23}],
  ['golpe',  {start:.533,  turn:-.32,speed:23}],
  ['lateral',{start:.458064516129,turn:1.21,speed:27}],
  ['vuelco', {start:.615,turn:.60,speed:27}]
])
const id=Object.hasOwn(variants,params.get('tipo'))?params.get('tipo'):'sahara'
const choices=['a','b','c']
const chosen={"sahara":"b","norway":"a","reunion":"a","woodland":"a","grandprix":"a","amalfi":"b","tokyo":"a","bund":"c","pyrenees":"b"}
let v=Math.max(0,choices.indexOf(params.get('v')||chosen[id]))
const canvas=el('canvas')
const world=new World(canvas,{maximum:Math.min(2,devicePixelRatio),shadowSize:1536,shadowHz:30,samples:2,effects:true})
const resize=()=>{
  const {clientWidth:w,clientHeight:h}=canvas
  world.renderer.setSize(w,h)
  world.camera.aspect=w/h;world.camera.updateProjectionMatrix()
  world.cameraReady=false;draw()
}
const routeId=demo=>id==='sahara'&&['palmeral','macizo','cumbre'].includes(demo)?'sahara-'+demo:'world-'+id
const track=playgroundTracks().find(t=>t.id===routeId(params.get('demo')))
const circuit=new Circuit(track),guide=new TestPilot(circuit)
const section=el('section')
el('sectors').hidden=!track.pointToPoint
section.value=atlasPracticeSection(circuit,params.get('sector'))?params.get('sector'):'salida'
section.onchange=()=>{restart();showMenu(false)}
let elapsed=0,finished=false
el('again').onclick=()=>{section.value='salida';restart()}

const views={
  sahara:.235,norway:.363,reunion:.31,woodland:.064,grandprix:.169,amalfi:.225,tokyo:.781,bund:.544,pyrenees:.766
}
let blur=0,soft=0
let car,driver,timer=0,manual=false,last=0,acc=0,paused=false,exposure=1,bed=null,initialColor=null,animate
const keys=new Set(),fingers=new Map()
el('back').href='./index.html?ver='+(params.get('ver')==='motor'?'motor':'concept')+'#'+id
const library=location.pathname.endsWith('/advertising-library.html')
if(library){
  el('back').href='./advertising-library.html'
  el('back').title='Volver a las marcas'
}
const trial=!library&&params.has('taller')&&catalog.find(c=>c.id===params.get('coche'))
let demoKit
if(trial){
  try{demoKit=validateKit(trial.id,JSON.parse(params.get('taller')))}catch{demoKit=readKit(trial.id)}
  const back=location.pathname.includes('/studio/atlas/')?'../p2/':params.get('regreso')==='index'?'./index.html':'./coches.html'
  el('back').href=back+'?'+new URLSearchParams({car:trial.id,taller:JSON.stringify(demoKit),pieza:params.get('pieza')||'',panel:params.get('panel')==='tune'?'tune':'skins',estilo:styleName(carStyle)})
  el('back').title='Volver al taller'
}
world.cameraRig.timeAttack=true
const dustMode=el('sand-mode')
el('sand-tune').hidden=id!=='sahara'
dustMode.value=params.get('polvo')==='a'?'classic':'spray'
function applySpray(){
  if(world.driftEffects)world.driftEffects.sandMode=dustMode.value
}
dustMode.onchange=()=>{
  params.set('polvo',dustMode.value==='classic'?'a':'b')
  applySpray()
}
function appearance(n){
  v=n
  world.build(circuit,'track',track.weather)
  applySpray()
  animate=applyDirection(world,choices[v])
  blur=world.renderPipeline.aperture||0
  soft=world.penumbra||0
  el('blur').parentElement.hidden=!blur
  el('soft').parentElement.hidden=!soft
  applyLens()
  bed=null
  el('contrast').hidden=false
  const ground=world.environment.children.findLast(g=>g.visible&&g.getObjectByName('rally-terrain'))?.getObjectByName('rally-terrain')
  if(ground?.geometry.getAttribute('aTrail')){
    const prior=ground.material.onBeforeCompile
    ground.material.onBeforeCompile=shader=>{
      prior(shader)
      if(shader.uniforms.bedTint){
        bed=shader.uniforms.bedTint.value
        initialColor=bed.clone()
        bed.multiplyScalar(+el('tone').value/100)
      }
    }
  }else el('contrast').hidden=true
  exposure=world.renderer.toneMappingExposure
  world.renderer.toneMappingExposure=exposure*el('exposure').value/100
  el('variation').textContent=track.saharaRoute&&v===1?track.name:variants[id][v].name
  Array.from(el('abc').children).forEach((b,i)=>{b.classList.toggle('current',i===n);b.setAttribute('aria-pressed',n===i)})
  last=0;draw()
}
function applyLens(){
  if(blur)world.renderPipeline.setLens(blur*Number(el('blur').value)/100)
  if(soft){
    world.penumbra=Math.max(.001,soft*Number(el('soft').value)/100)
    world.shadowReady=false
  }
}
function draw(){
  if(!driver||!world.circuit)return
  const pose=driver.interpolated(Math.max(0,acc/dt))
  world.update(0,pose,'chase-high',false,false)
  updateStageNotice(el('notice'),driver,true)
}
function restart(){
  driver=createDrive(circuit,car)
  elapsed=0;finished=false;el('arrival').hidden=true
  lakeTest=params.get('demo')==='lago'&&id==='sahara'
  // Start on the timed route. Only the starting pose changes, so an
  // early manual turn can still avoid the boulder or the water entirely.
  const slopeTest=atlasPracticeSection(circuit,section.value)
  const approach=slopeTest||id==='sahara'&&approaches.get(params.get('demo'))
  impactRun=!!approach
  const flags=params.get('demo')==='banderas'&&id==='sahara'
  el('panel').classList.remove('intro')
  flagTime=flags&&v===1&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:Infinity
  const start=track.pointToPoint?(slopeTest?.progress??0):approach?approach.start:lakeTest?.746:flags?.963:track.saharaRoute?0:views[id]
  driver.reset(circuit,start,slopeTest?.offset??0);driver.y=driver.road.y
  if(lakeTest)driver.previousPose.heading=driver.heading+=Math.PI*.5
  if(approach)driver.previousPose.heading=driver.heading+=approach.turn
  driver.speed=track.pointToPoint&&start===0?0:approach?approach.speed:flags?5:18
  driver.vx=driver.speed*Math.sin(driver.heading);driver.vz=driver.speed*Math.cos(driver.heading)
  Object.assign(driver.previousPose,{speed:driver.speed,vx:driver.vx,vz:driver.vz})
  driver.pitch=Math.atan(driver.road.grade);driver.roll=driver.road.bank
  driveMode(false);keys.clear();fingers.clear();acc=last=0;world.cameraReady=false;world.resetDrivingEffects();draw()
}
function driveMode(value){
  manual=value
  if(!manual)guide.reset()
  el('auto').classList.toggle('active',!manual)
  el('speed').querySelector('i').textContent=manual?'MAN':'AUTO'
  el('hint').hidden=false
  el('hint').textContent=manual?'Mantén FRENO al parar para dar marcha atrás':'Piloto automático · Toca para conducir'
  clearTimeout(timer);timer=setTimeout(()=>el('hint').hidden=true,3000)
}
function pause(value){
  paused=value;last=0
  if(paused){keys.clear();fingers.clear()}
  el('pause').textContent=paused?'▶':'Ⅱ'
  el('pause').setAttribute('aria-label',paused?'Reanudar':'Pausa')
}
const press=e=>{
  if(paused)return
  const area=canvas.getBoundingClientRect()
  if(!manual)driveMode(true)
  e.currentTarget.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e.currentTarget===el('brake')?'Space':e.clientX<area.left+area.width/2?'ArrowLeft':'ArrowRight')
}
for(const control of [canvas,el('left'),el('right'),el('brake')]){
  control.onpointerdown=press
  control.onlostpointercapture=control.onpointerup=control.onpointercancel=e=>fingers.delete(e.pointerId)
}
window.onkeydown=e=>{
  if(e.target.matches('input,select'))return
  if(!paused&&['ArrowLeft','ArrowRight','KeyA','KeyD','Space','ArrowDown','KeyS'].includes(e.code)){e.preventDefault();if(!manual)driveMode(true);keys.add(e.code)}
  if(!e.repeat){
    if(e.code==='KeyP')pause(!paused)
    if(e.code==='KeyR')restart()
    if((paused||e.code!=='KeyA')&&choices.includes(e.key.toLowerCase()))appearance(choices.indexOf(e.key.toLowerCase()))
  }
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{keys.clear();fingers.clear();last=0}
window.addEventListener('resize',resize)
const showMenu=open=>{el('settings').hidden=!open;el('panel').classList.remove('light');el('tune').textContent='Ajustes'}
el('tune').onclick=()=>showMenu(el('settings').hidden)
el('done').onclick=()=>showMenu(false)
el('stage').hidden=id!=='sahara'
el('scene').value=params.get('demo')||'tramo'
el('scene').onchange=()=>{
  params.set('demo',el('scene').value)
  if(routeId(el('scene').value)!==track.id){
    params.set('v','b');params.set('car',car.id);location.search=params.toString();return
  }
  if(v!==1)appearance(1)
  restart();showMenu(false);pause(false)
}
el('clear').onclick=()=>{showMenu(false);el('panel').classList.add('light');el('tune').textContent='+'}
el('reset').onclick=()=>{for(const id of ['tone','exposure','blur','soft']){el(id).value=100;el(id).oninput()}restart();showMenu(false)}
for(const key of ['blur','soft'])el(key).oninput=()=>{
  applyLens()
  el(key).nextElementSibling.value=el(key).value+'%'
  draw()
}
el('tone').oninput=()=>{if(bed)bed.copy(initialColor).multiplyScalar(el('tone').value/100);el('tone').nextElementSibling.value=el('tone').value+'%';draw()}
el('exposure').oninput=()=>{world.renderer.toneMappingExposure=exposure*el('exposure').value/100;el('exposure').nextElementSibling.value=el('exposure').value+'%';draw()}
el('auto').onclick=el('speed').onclick=()=>{driveMode(!manual);showMenu(false)}
el('pause').onclick=()=>pause(!paused)
Array.from(el('abc').children).forEach((b,i)=>b.onclick=()=>{if(v!==i)appearance(i)})
for(const item of catalog)el('car').add(new Option(item.name,item.id))
el('car').value=trial?.id||'raptor'
// A workshop ID need not be a save ID. Drive the exact selected body.
const previewCars=catalog.map(o=>{
  const stock=approved.find(v=>v.model===o.id)
  if(stock)return {...stock,id:o.id}
  const v={...VEHICLES.find(c=>c.id==='c7-sport'),id:o.id,model:o.id,name:o.name,color:o.paint}
  fitPowertrain(v)
  v.handling.wheelbase=(o.front-o.rear)*o.scale
  v.handling.track=(o.axle+o.rearAxle)*o.scale
  return v
})
el('car').onchange=()=>{car=previewCars.find(v=>v.id===el('car').value);useStudioCar(world,car.id,catalog.find(o=>o.id===car.id)?.scale??.753,trial?(trial.id===car.id?demoKit:readKit(car.id)):null,carStyle);restart()}
const down=code=>keys.has(code)||Array.from(fingers.values()).includes(code)
// Two establishing shots for the flag review only. No simulated time passes
// during the insert. A steering input cuts straight to the normal chase rig.
function flagShot(delta){
  flagTime+=delta
  const {camera,renderer,renderPipeline}=world
  const first=flagTime<2.8
  const u=first?flagTime/2.8:(flagTime-2.8)/2.4
  if(first){
    camera.position.set(10.4-1.7*u,5.05-1.05*u,-7.75+.24*u)
    camera.lookAt(7.38,2.87,-.42)
  }else{
    camera.position.set(3.76+.78*u,4.75-.72*u,-17.27-.49*u)
    camera.lookAt(5.96,2.69,-11.61)
  }
  camera.fov=first?46:53
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  world.waveTime.value+=delta
  renderer.shadowMap.needsUpdate=true
  renderPipeline.render(delta,first?7:6.5)
}
function frame(now){
  const delta=last?Math.min(.08,(now-last)*.001):0;last=now
  requestAnimationFrame(frame)
  if(paused||document.hidden||finished)return
  const insert=flagTime<5.2&&!manual&&v===1
  if(insert){
    el('panel').classList.add('intro')
    flagShot(delta)
    return
  }
  if(flagTime!==Infinity){
    flagTime=Infinity
    el('panel').classList.remove('intro')
    world.cameraReady=false
  }
  acc+=delta
  const left=down('ArrowLeft')||down('KeyA'),right=down('ArrowRight')||down('KeyD')
  const brake=down('Space')||down('ArrowDown')||down('KeyS')||left&&right
  el('brake').classList.toggle('down',brake)
  el('left').classList.toggle('down',left);el('right').classList.toggle('down',right)
  while(acc>=dt){
    if(lakeTest&&(manual||driver.rally.penaltyLeft>0))lakeTest=false
    if(impactRun&&(manual||driver.contactPulse||driver.edgeHitId||driver.rally.penaltyLeft>0))impactRun=false
    const input=lakeTest||impactRun?{steer:0}:manual?{steer:Number(right)-Number(left),brake}:guide.input(dt,driver,{weather:track.weather})
    driver.step(dt,input.steer,'track',track.weather,'normal',input.brake)
    if(track.pointToPoint){
      elapsed+=dt
      if(scoringProgress(driver)>=1-1e-9){
        finished=true;acc=dt
        el('arrival').hidden=false
        el('arrival-time').textContent=formatTime(elapsed)
        el('finish-label').textContent=section.value==='salida'?'Paso del Atlas · Meta':'Fin de sector · Prueba'
        break
      }
    }
    if(driver.rally?.respawn){
      world.cameraReady=false;world.resetDrivingEffects(true);guide.reset()
    }
    acc-=dt
  }
  const pose=driver.interpolated(acc/dt)
  animate?.(delta,pose)
  world.update(delta,pose,'chase-high',true,true)
  if(track.pointToPoint){
    const metres=Math.round((1-scoringProgress(driver))*circuit.length)
    el('variation').textContent=formatTime(elapsed)+'   ·   Meta a '+metres+' m   ·   Alt. '+Math.max(0,Math.round(driver.y))+' m'
  }
  updateStageNotice(el('notice'),driver,true)
  el('speed').querySelector('i').textContent=pose.reversing?'R':pose.braking?'FRENO':(manual?'MAN':'AUTO')+' '+pose.transmission.gear
  el('speed').firstElementChild.textContent=String(Math.round(pose.speed*3.6)).padStart(3,'0')
}
;(async()=>{
  await world.loadCar(VEHICLES.find(v=>v.id==='raptor'))
  el('car').onchange();appearance(v);resize()
  requestAnimationFrame(frame)
})().catch(error=>{el('variation').textContent='Error al cargar la escena';console.error(error)})

