import {Group,CircleGeometry,Mesh,MeshBasicMaterial,buildVehicle,VEHICLES,animateVehicle} from './autotest-models.js'

const colors=['#46c4ff','#ff766d','#9ee370','#ffa852','#b69cff','#f472b6','#5be4ce','#ffe16a']
const modes=['Persecución','Capó','Aérea','Lateral','Circuito']
const time=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0')

export function liveView(ed,dialog,worker,fail){
  const article=dialog.querySelector('article'),title=dialog.querySelector('h2')
  const renderer=ed.renderer,canvas=renderer.domElement,home=canvas.parentNode
  const camera=ed.camera.clone(),scene=ed.scene,ratio=renderer.getPixelRatio()
  const group=new Group(),models=[],hidden=[]
  const initialFocus=ed.focusSection
  let selected=0,mode=0,paused=false,rate=1,state=null,raf,last=0,debt=0,busy=true,disposed=false,skip=false
  let heading=null,previousRound=-1
  const points=ed.compiled.points
  const bounds=points.reduce((b,p)=>[Math.min(b[0],p.x),Math.max(b[1],p.x),Math.min(b[2],p.z),Math.max(b[3],p.z),Math.max(b[4],p.y)],[Infinity,-Infinity,Infinity,-Infinity,0])
  article.setAttribute('aria-live','off')
  dialog.classList.add('ai-live')
  title.textContent='Autotest en directo'
  article.innerHTML=`<div class="live-stage">
    <div class="live-info"><span>Preparando parrilla…</span><b>0:00.0</b></div>
    <div class="live-driver"></div><canvas class="live-map" width="360" height="234"></canvas>
    <div class="live-dots"></div></div>
    <aside><div class="live-label">Seguir coche · 1–8</div><div class="live-grid"></div></aside>
    <nav><div class="live-cams"></div><div class="live-play">
    <button data-pause>Pausa</button><select aria-label="Velocidad de simulación"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select>
    <button data-skip>Ir al informe</button></div></nav>`
  const $=s=>article.querySelector(s)
  const stage=$('.live-stage'),grid=$('.live-grid'),dots=$('.live-dots')
  const context=$('.live-map').getContext('2d')
  const buttons=[],markers=[],cams=[]
  const [xmin,xmax,zmin,zmax,top]=bounds,cx=(xmin+xmax)/2,cz=(zmin+zmax)/2
  const scale=Math.min(318/(xmax-xmin||1),196/(zmax-zmin||1))
  const mapX=x=>180+(x-cx)*scale,mapZ=z=>117+(z-cz)*scale
  const outline=new Path2D()
  for(const p of points)outline.lineTo(mapX(p.x),mapZ(p.z))
  function choose(slot){
    selected=slot;heading=null
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===slot)))
    if(state)paint(0)
  }
  function setMode(i){
    mode=i;heading=null
    cams.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    if(state)paint(0)
  }
  modes.forEach((label,i)=>{
    const b=document.createElement('button')
    b.textContent=label;b.title='Cambiar de cámara · C';b.onclick=()=>setMode(i);cams.push(b);$('.live-cams').append(b)
  })
  setMode(0)
  function spawn(data){
    for(const car of data.cars){
      const vehicle=VEHICLES.find(v=>v.id===car.vehicle)
      const model=buildVehicle(vehicle),root=new Group()
      const paint=model.materials?.paint
      if(paint?.color)paint.color.set(colors[car.slot])
      const shade=new Mesh(new CircleGeometry(1,24),new MeshBasicMaterial({color:0x121b24,transparent:true,opacity:.28,depthWrite:false}))
      shade.rotation.x=-Math.PI/2;shade.scale.set(1.08,1.84,1)
      root.add(model.group,shade);group.add(root)
      models.push({root,model,shade})
      const b=document.createElement('button')
      b.style.setProperty('--car',colors[car.slot])
      b.innerHTML='<i></i><span><b></b><small></small></span><em></em>'
      b.querySelector('b').textContent=(car.slot+1)+' · '+car.name
      b.querySelector('small').textContent=vehicle.name
      b.title='Seguir a '+car.name+' · '+(car.slot+1)
      b.onclick=()=>choose(car.slot);buttons.push(b);grid.append(b)
      const dot=document.createElement('button')
      dot.style.background=colors[car.slot];dot.textContent=car.slot+1;dot.title=b.title
      dot.onclick=()=>choose(car.slot);markers.push(dot);dots.append(dot)
    }
    choose(0)
  }
  let prevW=0,prevH=0
  const projected=camera.position.clone()
  function paint(dt){
    const car=state.cars[selected],w=stage.clientWidth,h=stage.clientHeight
    if(!w||!h)return
    prevW=w;prevH=h
    if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
    for(const p of state.cars){
      const {root,model,shade}=models[p.slot]
      root.position.set(p.x,p.y+.075,p.z);root.rotation.y=p.heading
      root.visible=!(mode===1&&p.slot===selected)
      shade.position.y=p.ground-p.y+.028
      animateVehicle(model,p,dt,true,p.distance)
      const b=buttons[p.slot]
      b.style.order=p.rank
      b.firstChild.textContent=p.rank
      b.lastChild.textContent=p.time!=null?'✓':Math.round(p.speed*3.6)
    }
    if(heading==null||mode===1)heading=car.heading
    const turn=car.heading-heading
    heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*dt))
    const sx=Math.sin(heading),sz=Math.cos(heading),{x,y,z}=car
    camera.aspect=w/h;camera.near=.09;camera.far=10000;camera.fov=[53,68,44,48,45][mode]
    camera.up.set(0,1,0)
    const road=ed.circuit.at(car.progress+7/ed.circuit.length)
    const rear=ed.circuit.at(car.progress-8/ed.circuit.length)
    if(mode===4){
      const altitude=Math.max((xmax-xmin+28)/camera.aspect,zmax-zmin+28)*1.3
      camera.up.set(0,0,-1);camera.position.set(cx,top+altitude,cz);camera.lookAt(cx,0,cz)
    }else if(mode===2){
      camera.up.set(0,0,-1);camera.position.set(x,y+56,z);camera.lookAt(x,y,z)
    }else if(mode===3){
      camera.position.set(x+sz*10-sx*3,y+3.2,z-sx*10-sz*3)
      camera.lookAt(x+sx*1.4,y+.75,z+sz*1.4)
    }else if(mode===1){
      camera.position.set(x+sx*.7,y+1.35,z+sz*.7)
      camera.lookAt(x+sx*9,road.y+1.05,z+sz*9)
    }else{
      camera.position.set(x-sx*8,Math.max(y+3.9,rear.y+3.6),z-sz*8)
      camera.lookAt(x+sx*3.1,y+.75+(road.y-y)*.32,z+sz*3.1)
    }
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    context.clearRect(0,0,360,234)
    context.strokeStyle='#a6b8ca';context.lineWidth=5;context.lineJoin='round';context.stroke(outline)
    for(const p of [...state.cars.filter(p=>p.slot!==selected),car]){
      const active=p.slot===selected
      const dot=markers[p.slot]
      projected.set(p.x,p.y+1.8,p.z).project(camera)
      dot.hidden=mode!==4||Math.abs(projected.x)>1||Math.abs(projected.y)>1
      if(!dot.hidden){
        dot.style.left=(projected.x+1)*50+'%';dot.style.top=(1-projected.y)*50+'%'
        dot.style.zIndex=active?2:1;dot.style.outline=active?'3px solid white':'none'
      }
      context.fillStyle=colors[p.slot];context.beginPath();context.arc(mapX(p.x),mapZ(p.z),active?10:6,0,Math.PI*2);context.fill()
      if(active){context.lineWidth=3;context.strokeStyle='#fff';context.stroke()}
    }
    $('.live-map').hidden=mode===4
    $('.live-info span').textContent=(state.round?'2/2 · Sin contacto':'1/2 · Con contacto')+'  ·  '+state.finished+'/8 en meta'
    $('.live-info b').textContent=time(state.elapsed)
    $('.live-driver').textContent=car.rank+'º  ·  '+car.name+'  ·  '+(car.time==null?Math.round(car.speed*3.6)+' km/h':'Meta '+time(car.time))
    $('.live-driver').style.borderColor=colors[selected]
  }
  function tick(now){
    if(disposed||skip)return
    const dt=last?Math.min((now-last)/1000,.5):0
    last=now
    if(state&&!paused&&!document.hidden)debt+=dt*120*rate
    if(paused&&state&&(stage.clientWidth!==prevW||stage.clientHeight!==prevH))paint(0)
    if(!busy&&debt>=1&&!paused){
      const ticks=Math.floor(debt);debt-=ticks
      busy=true;worker.postMessage({ticks})
    }
    raf=requestAnimationFrame(tick)
  }
  $('[data-pause]').title='Pausar o continuar · Espacio'
  const pause=()=>{paused=!paused;$('[data-pause]').textContent=paused?'Continuar':'Pausa';last=0}
  $('[data-pause]').onclick=pause
  $('select').onchange=e=>rate=Number(e.target.value)
  $('[data-skip]').onclick=()=>{
    skip=true;worker.postMessage({finish:true})
    $('[data-skip]').textContent='Calculando…';$('[data-skip]').disabled=true
  }
  function key(e){
    if(e.target.tagName==='SELECT'&&e.code!=='KeyC'&&!/^[1-8]$/.test(e.key))return
    if(/^[1-8]$/.test(e.key)&&state)choose(Number(e.key)-1)
    else if(e.code==='KeyC')setMode((mode+1)%modes.length)
    else if(e.code==='Space')pause()
    else if(e.code==='ArrowRight'||e.code==='ArrowLeft')choose((selected+(e.code==='ArrowRight'?1:7))%8)
    else return
    e.preventDefault()
  }
  ed.aiLive=true
  scene.add(group)
  for(const obj of [ed.insertionPreview,ed.selectionBox,ed.grid])if(obj?.visible){obj.visible=false;hidden.push(obj)}
  ed.focusSection=null;ed.recolorRoad()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  stage.prepend(canvas)
  dialog.querySelector('[data-end]').textContent='Salir del autotest'
  raf=requestAnimationFrame(tick)
  return {key,receive(data){
    if(skip||disposed)return
    try{
      const dt=state&&previousRound===data.round?data.elapsed-state.elapsed:0
      if(!models.length)spawn(data)
      if(previousRound!==data.round){heading=null;previousRound=data.round;last=0;debt=0}
      state=data;busy=false;paint(dt)
    }catch(e){fail(e.message)}
  },dispose(){
    if(disposed)return
    disposed=true;cancelAnimationFrame(raf);ed.aiLive=false
    group.removeFromParent()
    for(const {model,shade} of models){
      shade.geometry.dispose();shade.material.dispose()
      if(model.dispose)model.dispose()
      else model.group.traverse(o=>{
        o.geometry?.dispose()
        for(const m of [o.material].flat())m?.dispose()
      })
    }
    home.append(canvas);renderer.setPixelRatio(ratio)
    hidden.forEach(o=>o.visible=true)
    ed.focusSection=initialFocus;ed.recolorRoad();ed.resize()
    article.setAttribute('aria-live','polite')
    dialog.classList.remove('ai-live')
  }}
}
