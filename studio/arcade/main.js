import {stage} from './stage.js'
import {race} from './race.js'
import {schemes} from '../p2/surface.js'
const $=id=>document.getElementById(id)
const icons={
  night:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun:'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M20 4l-1.5 1.5m-13 13L4 20M17 12a5 5 0 1 0-10 0 5 5 0 0 0 10 0',
  camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 0 1-8 0 4 4 0 0 1 8 0',
  rotate:'M10 5 5 9l5 4M6 9h9c4 0 6 2 6 5s-2 5-6 5H9c-3 0-6-1-6-5',
  back:'M10 4 2 12l8 8M3 12h18',
  restart:'M3 5v6h6M3 11a9 9 0 1 1 3 7',
  pause:'M8 5v14M16 5v14',
  audio:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6',
  on:'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6M19 5q6 7 0 14',
  left:'M19 12H4l7-7m-7 7 7 7',right:'M5 12h15l-7-7m7 7-7 7',
  play:'M6 4 20 12 6 20Z'
}
function icon(id,name=id){
  const b=$(id)
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
  b.title=b.getAttribute('aria-label')
}
for(const id of ['night','camera','rotate','back','restart','audio','pause','left','right'])icon(id)
icon('angle','camera')
const pressed=(id,on)=>$(id).setAttribute('aria-pressed',String(on))
const colors=[
  {paint:'#f83b1b',accent:'#fff2ce',rim:'#ffb32f'},
  {paint:'#0fd5bd',accent:'#fbf6de',rim:'#14ccb9'},
  {paint:'#7742cf',accent:'#ffcd54',rim:'#ffeebc'}
]
const model=$('model')
let booth,track,paints=colors[0],angle=35,elev=17,night=false,turn=!matchMedia('(prefers-reduced-motion: reduce)').matches
let running=false,paused=false,last=0,view=0,lens=0,drag=null,audible=false,auto=true
const held=new Map()
const opts={sun:205,power:91,sky:73,rimPower:79,edge:'#ffe6ca',reflections:28,glow:12}
function studioLight(){
  booth.light({...(night?{...schemes.dark,sky:26,power:41,rimPower:115,glow:49,reflections:19}:{...schemes.white,...opts}),...paints})
}
function paint(i){
  paints=colors[i]
  document.querySelectorAll('.paint button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  studioLight()
  track?.paint(paints)
}
function rotate(on){
  turn=on;icon('rotate',on?'pause':'rotate');pressed('rotate',on)
}
function resized(){
  if(!booth)return
  if(running)track?.resize()
  else booth.size(innerWidth,innerHeight,Math.min(2,devicePixelRatio))
}
function draw(dt){
  if(turn)angle+=11*dt
  booth.step(dt)
  const aspect=model.width/model.height
  const wide=aspect>1.25,short=innerHeight<=590
  const tilt=Math.sin(elev*Math.PI/180)
  const d=Math.max(2.126,(short?1.421:1.495)*aspect+.678*tilt**2*aspect)
  const y=.839+.071*tilt
  booth.pose(angle,elev,d,y,0,0,wide?-.053:0)
}
model.onpointerdown=e=>{
  if(drag)return
  model.setPointerCapture(e.pointerId);rotate(false)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle,elev}
}
model.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  angle=drag.angle-(e.clientX-drag.x)*.39
  elev=Math.max(3,Math.min(88,drag.elev+(e.clientY-drag.y)*.235))
}
model.onlostpointercapture=()=>{drag=null}
$('rotate').onclick=()=>rotate(!turn)
$('night').onclick=()=>{
  night=!night;pressed('night',night);icon('night',night?'sun':'night')
  $('studio').classList.toggle('night',night);studioLight()
}
$('camera').onclick=()=>{
  const views=[[36,17],[140,21],[90,5],[0,7],[180,10],[174,81]]
  view=(view+1)%views.length;rotate(false)
  ;[angle,elev]=views[view]
}
document.querySelectorAll('.paint button').forEach((b,i)=>b.onclick=()=>paint(i))
function lensTo(i){lens=i;track.setLens(i)}
function pilot(on){
  auto=on;pressed('auto',auto);$('auto').textContent=auto?'Auto':'Manual'
  if(!auto&&lens===1)lensTo(0)
}
function input(){
  const state=new Set(held.values())
  for(const id of ['left','right','brake'])$(id).classList.toggle('down',state.has(id))
  if(state.size)pilot(false)
}
function clear(){held.clear();input()}
function audio(){
  pressed('audio',audible);icon('audio',audible?'on':'audio')
  track?.audio(audible&&running&&!paused).catch(()=>{audible=false;icon('audio')})
}
function pause(toggle){
  paused=toggle;clear();last=0
  $('go').hidden=!paused;icon('pause',paused?'play':'pause');audio()
}
function launch(){
  running=true
  $('studio').hidden=true;$('race').hidden=false
  if(!track)track=race($('road'))
  track.paint(paints);track.reset();lensTo(0);pilot(true);pause(false);resized()
  $('loading').hidden=true
}
function back(){
  running=false;pause(false)
  $('studio').hidden=false;$('race').hidden=true;resized()
}
function fail(error){
  console.error(error)
  $('loading').hidden=false
  $('loading').textContent='No se pudo iniciar la vista 3D. Abre el archivo con WebGL 2 en Chrome o Safari.'
}
$('start').onclick=()=>{
  $('loading').hidden=false
  requestAnimationFrame(()=>requestAnimationFrame(()=>{try{launch()}catch(error){fail(error)}}))
}
$('back').onclick=back
$('go').onclick=()=>pause(false)
$('pause').onclick=()=>pause(!paused)
$('audio').onclick=()=>{audible=!audible;audio()}
$('angle').onclick=()=>{
  if(!auto)lensTo(lens===0?2:0)
  else lensTo((lens+1)%3)
}
$('restart').onclick=()=>{track.reset();pause(false)}
$('auto').onclick=()=>{clear();pilot(!auto)}
for(const id of ['left','right','brake']){
  const b=$(id)
  b.onpointerdown=e=>{
    if(paused)return
    b.setPointerCapture(e.pointerId);held.set(e.pointerId,id);input()
  }
  b.onlostpointercapture=e=>{held.delete(e.pointerId);input()}
}
const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'brake',ArrowDown:'brake',KeyS:'brake'}
addEventListener('keydown',e=>{
  if(!running)return
  if(e.code==='Escape'){back();return}
  if(e.code==='KeyP'&&!e.repeat)pause(!paused)
  if(!keys[e.code]||paused)return
  e.preventDefault();held.set(e.code,keys[e.code]);input()
})
addEventListener('keyup',e=>{if(held.delete(e.code))input()})
addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause(true);last=0})
addEventListener('resize',resized)
function tick(t){
  const dt=last?Math.min(.08,(t-last)/1000):1/60;last=t
  if(!running)draw(dt)
  else if(!paused){
    const h=new Set(held.values())
    const p=track.step(dt,auto?null:{steer:Number(h.has('right'))-Number(h.has('left')),brake:h.has('brake')})
    $('kph').textContent=Math.round(p.speed*3.6)
    $('gear').textContent=p.reversing?'R':p.transmission.gear
    $('rpm').style.transform='scaleX('+Math.min(1,p.transmission.rpm/p.transmission.limit)+')'
  }
  requestAnimationFrame(tick)
}
try{
  booth=stage(model,{preserve:false})
  resized();rotate(turn);studioLight();draw(0)
  $('loading').hidden=true
  requestAnimationFrame(tick)
}catch(error){fail(error)}
