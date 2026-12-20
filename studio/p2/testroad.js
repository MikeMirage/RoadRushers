// Inspection rig. Velocities in m/s, loads in g, steering and body angles in radians.
// All motion remains relative to the chassis origin. Never translate the orbit camera.
import * as T from 'three'
const {clamp,degToRad}=T.MathUtils
const {sin,cos,abs,min,max,tan,atan,PI}=Math
const ease=(v,target,k,dt)=>v+(target-v)*(1-Math.exp(-k*dt))
const rad=PI/180
const layouts={
 bends:'Enlazadas', straight:'Recta', braking:'Frenada', rough:'Baches', manual:'Manual'
}
export function driverState(){
 return {on:false,paused:false,slow:false,mode:'bends',t:0,speed:0,distance:0,advance:0,
  accel:0,lateral:0,steer:0,brake:false,bumpAt:-99,limit:64,manualSteer:0,
  manualSpeed:0,road:[0,0,0,0],travel:[0,0,0,0],inputs:new Map()}
}
export function simulate(d,opt,dt,settings){
 const keys=d.inputs
 const has=k=>{for(const v of keys.values())if(v===k)return true;return false}
 const l=opt.front-opt.rear
 const total=d.paused?0:dt*(d.slow?.25:1)
 d.advance=0
 const steps=Math.ceil(total*120)
 const h=steps?total/steps:0
 for(let k=0;k<steps;k++){
  d.t+=h
  const t=d.t, manual=d.mode==='manual'
  let turn=0,goal=d.limit/3.6
  if(d.mode==='bends'){
    // Lift before turn-in and unwind on the exit of each alternating hairpin.
    const angle=(t-1.45)*.97
    turn=sin(angle)*clamp((t-.5)*.85,0,1)
    const entry=sin(angle+.43)
    goal*=1-.65*entry*entry
  }else if(d.mode==='braking'){
    goal=t%7.5<4.45?goal:0
  }else if(d.mode==='rough'){
    goal*=.63
  }else if(manual){
    if(has('gas')||has('stop'))d.manualSpeed=clamp(d.manualSpeed+(has('stop')?-43:20)*h,0,180)
    goal=d.manualSpeed/3.6
    turn=has('left')||has('right')?Number(has('left'))-Number(has('right')):d.manualSteer/29
  }
  if(settings.brakes||has('stop'))goal=0
  const a=goal===0?max(-10.7,-d.speed/h):clamp((goal-d.speed)*2.65,-10.7,5.92)
  d.accel=ease(d.accel,a/9.81,19,h)
  d.brake=a<-1.5||has('stop')||settings.brakes
  const step=max(0,d.speed+.5*a*h)*h
  d.speed=max(0,d.speed+a*h)
  if(d.speed<.004&&goal===0)d.speed=0
  d.distance+=step;d.advance+=step
  const lock=min(degToRad(29),atan(10.9*l/max(d.speed*d.speed,1)))
  d.steer=ease(d.steer,turn*lock,11,h)
  d.lateral=ease(d.lateral,clamp(d.speed*d.speed*tan(d.steer)/(l*9.81),-1.08,1.08),13,h)
 }
 // Sample one longitudinal road field per tyre. Both axles traverse the same
 // crest at different times. The left and right tracks have different profiles.
 for(let i=0;i<4;i++){
  const side=i%2===0?1:-1
  const s=d.distance+(i<2?opt.front:opt.rear)
  const dist=s-d.bumpAt+side*.39
  const crest=abs(dist)<1.24?.108*(1+cos(PI*dist/1.24))*.5:0
  const rough=d.mode==='rough'||settings.bumps
  const r=rough?.015*sin(1.63*s+side*.4)+.011*sin(3.3*s+side)+.04*max(0,cos(.94*s+side*.63))**8:0
  d.road[i]=clamp(crest+r,-.043,.118)
 }
 return total
}

// A moving test strip is drawn behind the original shadow catcher. It adds a
// speed reference without moving the car, the lights or any external assets.
function testStrip(scene){
 const u={distanceM:{value:0},curve:{value:0},ridge:{value:-99},tint:{value:new T.Color()}}
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 p;
   void main(){p=position.xy*vec2(1.,-1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;
   uniform float distanceM,curve,ridge;
   uniform vec3 tint;
   float stroke(float x,float w){float aa=max(.002,fwidth(x));return 1.-smoothstep(w-aa,w+aa,abs(x));}
   void main(){
    float z=p.y+distanceM, x=p.x-curve*p.y*p.y/(2.+abs(p.y)*.38);
    float fade=1.-smoothstep(3.4,9.8,length(p*.85));
    float tyre=stroke(abs(x)-.92,.21);
    float t=abs(x);
    float line=stroke(t-2.08,.035);
    float lane=stroke(t-2.38,.13)*(1.-smoothstep(1.13,1.17,abs(mod(z,4.2)-2.1)));
    float grain=sin(x*45.+sin(z*1.7))*.012+sin(z*3.31+x*2.)*.012;
    float j=z-ridge+.39*clamp(x,-1.,1.);
    float bump=(1.-smoothstep(.25,1.24,abs(j)))*stroke(t,1.57);
    vec3 base=mix(tint,vec3(.055,.061,.079),.71);
    vec3 c=base*(1.-tyre*.098+grain);
    c=mix(c,vec3(.83,.79,.68),line*.65);
    c=mix(c,vec3(1.,.54,.08),lane*.84);
    c=mix(c,vec3(.38,.28,.14),bump*.63);
    c+=.13*stroke(j+.56,.025)*stroke(t,1.57);
    gl_FragColor=vec4(c,fade*(1.-smoothstep(2.74,4.64,t)));
    #include <colorspace_fragment>
   }`})
 const pad=new T.Mesh(new T.PlaneGeometry(28,28),mat)
 pad.rotation.x=-PI/2;pad.position.y=-.024;pad.renderOrder=-4;pad.visible=false
 scene.add(pad)
 return (d,opt,s)=>{
   pad.visible=d.on
   if(!d.on)return
   u.tint.value.set(s.floor)
   u.distanceM.value=d.distance%420
   u.curve.value=tan(d.steer)/(opt.front-opt.rear)
   u.ridge.value=d.bumpAt-d.distance+u.distanceM.value
 }
}
export function drivePanel(){
 return `<section class="driveBench">
   <div class="driveReadout"><strong id="km">000</strong><small>KM/H</small>
    <span id="degrees">0°</span><button type="button" id="hold">Pausa</button><button type="button" id="slow">¼×</button></div>
   <div class="driveProgram"><label for="program">Prueba</label><select id="program">${Object.entries(layouts).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select>
   <button type="button" id="strike">+ Bache</button></div>
   <div class="driveKeys" role="group" aria-label="Mandos manuales">
    <button data-drive="left" aria-label="Girar a la izquierda">❮</button><button data-drive="right" aria-label="Girar a la derecha">❯</button>
    <button data-drive="stop">Freno</button><button data-drive="gas">Gas</button>
   </div>
   <div class="loadReadout"><span id="gLat"></span><span id="gLong"></span></div>
   <div id="loadMeter">${['Del. izq.','Del. der.','Tras. izq.','Tras. der.'].map((label,i)=>'<div><span>'+label+'</span><i><b></b></i><output></output></div>').join('')}</div>
   <small>Mantén los mandos o usa WASD o las flechas. Al soltar el gas mantienes la velocidad. Los indicadores miden la compresión de cada rueda en milímetros.</small>
  </section>`
}
export function driveBench({scene,draw,prepare,settings,model,render,reset}){
 const d=driverState(),strip=testStrip(scene),$=id=>document.getElementById(id)
 const actions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyS:'stop',ArrowDown:'stop',ArrowUp:'gas',KeyW:'gas'}
 let last=-1
 function clear(){d.inputs.clear();d.manualSteer=0;highlight()}
 function highlight(){
  const buttons=document.querySelectorAll('[data-drive]')
  for(const b of buttons)b.classList.toggle('pressed',[...d.inputs.values()].includes(b.dataset.drive))
 }
 function changeMode(mode){
  clear();d.mode=mode;d.t=0;d.paused=false;d.bumpAt=-99
  d.manualSpeed=d.speed*3.6;last=-1;draw()
 }
 function toggle(on=true){
  if(on){
    prepare()
    if(!d.on){Object.assign(d,driverState(),{on:true});d.limit=settings().speed||64}
    render('drive')
  }else{
    d.on=false;clear();strip(d)
    if($('km'))render('ride')
    reset()
  }
  $('testDrive').setAttribute('aria-pressed',on)
  $('testDrive').querySelector('span').textContent=on?'Salir':'Conducir'
  draw()
 }
 function move(id,direction){
  if(!d.on)return
  if(d.mode!=='manual')changeMode('manual')
  d.inputs.set(id,direction);d.paused=false
  highlight();draw()
 }
 const release=id=>{if(d.inputs.delete(id))highlight()}
 $('testDrive').onclick=()=>toggle(!d.on)
 const panel=$('controls')
 panel.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-drive]');if(!b||e.button!==0)return
  b.setPointerCapture(e.pointerId);move(e.pointerId,b.dataset.drive)
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])panel.addEventListener(event,e=>release(e.pointerId))
 function bump(){
  d.bumpAt=d.distance+model().opt.front+1.25
  if(d.mode==='manual')d.manualSpeed=max(d.manualSpeed,12)
  d.paused=false;draw()
 }
 panel.addEventListener('click',e=>{
  if(!d.on)return
  const b=e.target.closest('button');if(!b)return
  if(b.id==='hold'){d.paused=!d.paused;clear();last=-1;telemetry(performance.now()/1000,d.travel)}
  if(b.id==='slow')d.slow=!d.slow
  if(b.id==='strike')bump()
  if(b.dataset.drive&&e.detail===0&&!(e instanceof PointerEvent&&e.pointerType)){
    move('tap',b.dataset.drive)
    setTimeout(()=>release('tap'),260)
  }
  draw()
 })
 panel.addEventListener('change',e=>{if(e.target.id==='program')changeMode(e.target.value)})
 window.addEventListener('keydown',e=>{
  if(!d.on||e.metaKey||e.ctrlKey||e.altKey||$('library').open||e.target.matches('input,select,textarea'))return
  if(e.code in actions){e.preventDefault();if(!e.repeat)move(e.code,actions[e.code])}
  else if(!e.repeat&&e.code==='KeyB')bump()
  else if(!e.repeat&&e.code==='KeyP'){d.paused=!d.paused;clear();last=-1;telemetry(performance.now()/1000,d.travel);draw()}
 })
 window.addEventListener('keyup',e=>release(e.code))
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',clear)
 function telemetry(time,values){
  if(!d.on||!$('km')||last>=0&&time-last<.041&&!d.paused&&$('km').textContent!=='000')return
  last=time
  $('km').textContent=String(Math.round(d.speed*3.6)).padStart(3,'0')
  $('degrees').textContent=Math.round(abs(d.steer)/rad)+'° '+(abs(d.steer)<.007?'':d.steer>0?'I':'D')
  if($('program').value!==d.mode)$('program').value=d.mode
  $('hold').textContent=d.paused?'Seguir':'Pausa'
  $('hold').setAttribute('aria-pressed',d.paused)
  $('slow').setAttribute('aria-pressed',d.slow)
  $('gLat').textContent='Lateral '+d.lateral.toFixed(2)+' g'
  $('gLong').textContent='Longitudinal '+d.accel.toFixed(2)+' g'
  for(const [i,row] of Array.from($('loadMeter').children).entries()){
    const n=Math.round(values[i]*1000),end=clamp(n/2.55,-50,50),bar=row.querySelector('b')
    row.querySelector('output').textContent=(n>0?'+':'')+n
    bar.style.left=min(50,50+end)+'%';bar.style.width=abs(end)+'%'
    bar.style.background=n<0?'var(--mint)':'var(--hot)'
  }
 }
 return {d,toggle,telemetry,bump,clear,changeMode,
  step(dt){const h=simulate(d,model().opt,dt,settings());strip(d,model().opt,settings());return h}}
}

