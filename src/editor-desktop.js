// Desktop controls use the same commands and history as the touch editor.
const previews = new Map()
function thumbnail(sample,id){
  if(previews.has(id))return previews.get(id)
  const {spec:s,points,advance}=sample(id)
  const profile=['ramp','bumps','gap-jump'].includes(s.kind)
  const path=points.map(p=>profile?[p.z,-p.y*2]:[-p.x,-p.z])
  const xs=path.map(p=>p[0]),ys=path.map(p=>p[1])
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
  const scale=Math.min(98/(w||1),46/(h||1),s.kind==='straight'?1.35:Infinity)
  const coords=path.map(([a,b])=>[(60+(a-x-w/2)*scale).toFixed(1),(32+(b-y-h/2)*scale).toFixed(1)])
  const isGap=i=>s.kind==='gap-jump'&&points[i].z>s.launchLength+.001&&points[i].z<s.launchLength+s.gapLength-.001
  const d=coords.map((p,i)=>isGap(i)?'':(i&&!isGap(i-1)?'L':'M')+p).join('')
  const dot=(p,color)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.4" fill="'+color+'"/>'
  const info=s.kind==='curve'?Math.round(s.angle)+'° · R'+s.radius+' m':Math.round(advance)+' m'+(s.rise?' · '+(s.rise>0?'+':'')+s.rise+' m':s.widthFactorTo?' · ↔ '+10*s.widthFactorTo+' m':'')
  const width=s.widthFactorTo?Math.round(10*s.widthFactorTo):0
  const shape=width?'<path fill="#456279" stroke="currentColor" d="M52 55 L'+(60-width)+' 9 H'+(60+width)+' L68 55Z"/>':''
  const svg='<svg viewBox="0 0 120 64" aria-hidden="true">'+shape+'<g fill="none" stroke-linejoin="round"><path d="'+d+'" stroke="currentColor" stroke-width="12"/><path d="'+d+'" stroke="#303e4e" stroke-width="9"/><path d="'+d+'" stroke="#ecf3fc" stroke-width="1.2" stroke-dasharray="4 3"/></g>'+dot(coords[0],'#ff83b6')+dot(coords.at(-1),'#78e2ff')+'</svg>'
  const result={svg,info,description:s.description}
  previews.set(id,result)
  return result
}

export function installDesktop(Workbench,sample){
  const proto=Workbench.prototype
  const panel=proto.renderPanel, mount=proto.mount, sequence=proto.renderSequence
  const update=proto.update
  proto.update=function(dt){
    update.call(this,dt)
    if(this.visible)this.positionHandle?.()
  }
  const desktop=matchMedia('(min-width: 960px) and (min-height: 560px) and (pointer:fine)')
  function draw(ed){
    const host=ed.host, root=ed.$('editor-panel'), catalog=root.querySelector('[data-editor-details="catalog"]')
    const active=desktop.matches&&!!catalog&&ed.tab==='track'
    host.classList.toggle('pc-editor',active)
    if(!active){
      host.querySelector('[data-editor-action="focus"]').disabled=false
      return
    }
    const [finish,preset,height,inspect]=root.children
    const page=ed.pcPage||'pieces'
    const selected=ed.focusSection!=null
    const count=ed.document.value.pieces.length
    const edit=host.querySelector('[data-edit-current]')
    if(edit)edit.disabled=!selected
    const focus=host.querySelector('[data-editor-action="focus"]')
    if(focus)focus.disabled=!selected
    const tabs=document.createElement('nav')
    tabs.className='pc-tabs'
    tabs.innerHTML=['Piezas','Editar','Circuito'].map((name,i)=>{
      const key=['pieces','edit','track'][i]
      return '<button data-page="'+key+'" aria-pressed="'+(page===key)+'">'+name+(i===1&&selected?' · '+(ed.focusSection+1):'')+'</button>'
    }).join('')
    tabs.onclick=e=>{
      if(!e.target.dataset.page)return
      ed.pcPage=e.target.dataset.page; ed.renderPanel()
      root.querySelector('[aria-pressed=true][data-page]').focus()
    }
    root.prepend(tabs)
    root.dataset.page=page
    catalog.open=true
    catalog.hidden=page!=='pieces'
    inspect.hidden=page!=='edit'
    for(const el of [preset,height,finish])el.hidden=page!=='track'
    root.append(preset,height,finish)
    if(!selected)inspect.innerHTML='<h3>Selecciona un tramo</h3><p>Haz clic en la pista o en la secuencia inferior para ajustar sus medidas, invertirlo o duplicarlo.</p>'
    const list=catalog.querySelector('.editor-piece-list')
    const search=catalog.querySelector('input')
    search.placeholder='Buscar pieza…'
    const family=catalog.querySelector('select')
    family.options[0].textContent='Todas ('+catalog.querySelectorAll('[data-editor-piece]').length+')'
    const chosen=catalog.querySelector('[aria-pressed=true]')
    const help=catalog.querySelector('.editor-help:last-of-type')
    help.textContent=selected?'Después del tramo '+(ed.focusSection+1):'Al final del circuito'
    const end=document.createElement('button')
    end.textContent='Ir al final'; end.hidden=!selected||ed.focusSection===count-1
    end.onclick=()=>{ed.focusSection=null;ed.recolorRoad();ed.renderSequence();ed.renderPanel()}
    help.append(end)
    for(const el of list.querySelectorAll('button')){
      const id=el.dataset.editorPiece,{svg,info,description}=thumbnail(sample,id)
      el.insertAdjacentHTML('afterbegin',svg)
      el.querySelector('small').textContent=info
      el.title=description+' · Arrastra sobre un tramo para insertar después'
      el.draggable=true
      el.ondragstart=e=>{
        ed.dragPiece=id
        e.dataTransfer.setData('text/plain',id)
        e.dataTransfer.effectAllowed='copy'
      }
      el.ondragend=()=>resetDrag(ed)
      el.onpointerenter=()=>{
        if(!ed.dragPiece)ed.hoverTimer=setTimeout(()=>{ed.hoverPiece=id;ed.syncInsertion()},110)
      }
      el.onpointerleave=()=>clearHover(ed)
    }
    list.scrollTop=ed.pcScroll||0
    if(chosen&&ed.revealPiece)chosen.scrollIntoView({block:'nearest'})
    ed.revealPiece=false
    root.scrollTop=0
    const badge=host.querySelector('.editor-live-badge')
    badge.textContent=count+' tramos  ·  '+Math.round(ed.compiled.length)+' m'
    const hint=ed.$('editor-scene-hint')
    hint.textContent=page==='pieces'?'Clic para seleccionar · Doble clic para editar · Arrastra una pieza a la pista':page==='edit'&&selected?'Arrastra ↔ para ajustar · F para encuadrar · A para ver todo':'Arrastra para girar · Botón derecho para mover · Rueda para acercar'
    ed.syncInsertion()
  }
  function clearHover(ed){
    clearTimeout(ed.hoverTimer)
    if(ed.hoverPiece){ed.hoverPiece=null;ed.syncInsertion()}
  }
  function resetDrag(ed){
    ed.dragPiece=null;ed.dropIndex=null;clearHover(ed);ed.syncInsertion()
    ed.host.querySelector('.pc-tip')?.setAttribute('hidden','')
  }
  proto.renderPanel=function(){
    const list=this.host.querySelector('.editor-piece-list')
    if(list&&list.clientHeight)this.pcScroll=list.scrollTop
    clearTimeout(this.hoverTimer);this.hoverPiece=null
    panel.call(this)
    draw(this)
  }
  proto.renderSequence=function(){
    sequence.call(this)
    if(!desktop.matches)return
    const row=this.$('editor-sequence')
    const current=row.querySelector('[aria-pressed=true]')
    if(current)row.scrollLeft=current.offsetLeft-row.firstElementChild.offsetLeft-(row.clientWidth-current.offsetWidth)/2
  }
  proto.mount=function(host){
    mount.call(this,host)
    const ed=this,canvas=ed.renderer.domElement,stage=ed.$('kit-stage')
    const enabled=()=>!ed.aiDialog?.open&&ed.visible&&host.classList.contains('pc-editor')
    const tip=document.createElement('div')
    tip.className='pc-tip';tip.hidden=true;stage.parentElement.append(tip)
    const action=name=>host.querySelector('[data-editor-action="'+name+'"]')?.click()
    const select=i=>host.querySelector('[data-editor-section="'+i+'"]')?.click()
    const hit=e=>{
      ed.setRay(e)
      return ed.raycaster.intersectObjects(ed.roadMeshes,false)[0]?.object.userData.sectionIndex
    }
    function label(e,text){
      const r=stage.getBoundingClientRect()
      tip.textContent=text;tip.hidden=false
      tip.style.left=Math.max(6,Math.min(e.clientX-r.left+14,r.width-tip.offsetWidth-8))+'px'
      tip.style.top=Math.max(6,e.clientY-r.top-40)+'px'
    }
    canvas.onpointermove=e=>{
      if(!enabled()||e.buttons){tip.hidden=true;return}
      const i=hit(e)
      canvas.style.cursor=i==null?'grab':'pointer'
      if(i==null){tip.hidden=true;return}
      label(e,(i+1)+' · '+ed.compiled.sections[i].spec.name)
    }
    canvas.onpointerleave=()=>tip.hidden=true
    canvas.ondblclick=e=>{
      if(!enabled())return
      const i=hit(e)
      if(i!=null){tip.hidden=true;ed.pcPage='edit';select(i);ed.fit(true)}
    }
    canvas.ondragover=e=>{
      if(!enabled()||!ed.dragPiece)return
      const i=hit(e)
      if(i==null&&ed.roadMeshes.length){tip.hidden=true;return}
      e.preventDefault();e.dataTransfer.dropEffect='copy'
      ed.dropIndex=i==null?0:i+1;ed.hoverPiece=ed.dragPiece;ed.syncInsertion()
      label(e,i==null?'Soltar para empezar':'Insertar después del tramo '+(i+1))
    }
    canvas.ondrop=e=>{
      if(!enabled()||!ed.dragPiece)return
      e.preventDefault()
      const i=hit(e)
      if(i==null&&ed.roadMeshes.length){resetDrag(ed);return}
      ed.revealPiece=true;ed.palettePiece=ed.dragPiece;ed.focusSection=i??null
      resetDrag(ed);action('add-piece')
    }
    const listReset=()=>{const list=host.querySelector('.editor-piece-list');if(list)list.scrollTop=0;ed.pcScroll=0}
    host.querySelector('.editor-sidebar').addEventListener('input',e=>{
      if(e.target.matches('[data-editor-search],[data-editor-family]'))listReset()
    },true)
    const row=ed.$('editor-sequence')
    row.onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();row.scrollLeft+=e.deltaY}}
    const bar=host.querySelector('.editor-view-tools')
    canvas.onpointerdown=()=>{tip.hidden=true}
    host.querySelector('[data-editor-action="fit"]').title='Ver todo · A'
    host.querySelector('[data-editor-action="focus"]').title='Encuadrar selección · F'
    bar.insertAdjacentHTML('beforeend','<button class="pc-only" data-edit-current>Editar tramo</button><button class="pc-only" data-keys aria-label="Controles y atajos">?</button>')
    bar.querySelector('[data-edit-current]').disabled=ed.focusSection==null
    bar.querySelector('[data-edit-current]').onclick=()=>{ed.pcPage='edit';ed.renderPanel()}
    const keys=document.createElement('div')
    keys.className='pc-keys';keys.hidden=true
    keys.innerHTML='<b>Controles</b><br>Arrastrar · Girar cámara<br>Botón derecho · Desplazar<br>Rueda · Acercar o alejar<br>← → · Recorrer tramos<br>F · Encuadrar selección<br>A · Ver todo<br>/ · Buscar piezas<br>Enter · Insertar pieza<br>D · Duplicar &nbsp; M · Reflejar<br>Supr · Eliminar<br>⌘ / Ctrl + Z · Deshacer'
    bar.after(keys)
    bar.querySelector('[data-keys]').onclick=()=>keys.hidden=!keys.hidden
    const handle=document.createElement('button')
    handle.className='pc-handle';handle.hidden=true
    stage.parentElement.append(handle)
    let drag=null
    const point=ed.camera.position.clone()
    ed.positionHandle=()=>{
      if(drag)return
      const section=ed.compiled?.sections[ed.focusSection]
      if(!enabled()||!section||!ed.circuit||ed.pcPage!=='edit'){
        handle.hidden=true;return
      }
      const spec=section.spec
      const pos=ed.circuit.at((section.from+section.to)/(2*ed.circuit.length))
      point.set(pos.x,pos.y,pos.z).project(ed.camera)
      const x=(point.x+1)*stage.clientWidth/2,y=(1-point.y)*stage.clientHeight/2
      handle.hidden=point.z>1||point.z< -1||x<0||x>stage.clientWidth||y<0||y>stage.clientHeight
      if(handle.hidden)return
      const key=spec.kind==='curve'?'radius':spec.kind==='gap-jump'?'gapLength':'length'
      const label=key==='radius'?'Radio':key==='gapLength'?'Hueco':'Longitud'
      handle.dataset.key=key
      const text='↔  '+label+' · '+Number(spec[key].toFixed(2))+' m'
      if(handle.textContent!==text)handle.textContent=text
      handle.style.left=Math.max(82,Math.min(stage.clientWidth-82,x))+'px'
      handle.style.top=Math.max(80,Math.min(stage.clientHeight-70,y-42))+'px'
    }
    handle.title='Arrastra en horizontal para ajustar la medida. Usa las flechas para afinar.'
    const measure=()=>host.querySelector('input[type=number][data-edit-scope=piece][data-edit-key="'+handle.dataset.key+'"]')
    function adjust(field,value){
      const spec=ed.compiled.sections[ed.focusSection].spec
      const arc=handle.dataset.key==='radius'?spec.angle*Math.PI/180:1
      const min=Math.max(+field.min,Math.ceil(2/arc*2)/2)
      const max=Math.min(+field.max,Math.floor(500/arc*2)/2)
      const next=Math.max(min,Math.min(max,Math.round(value*2)/2))
      if(+field.value===next)return
      field.value=next
      field.dispatchEvent(new Event('input',{bubbles:true}))
      handle.textContent=handle.textContent.split(' · ')[0]+' · '+next+' m'
    }
    handle.onpointerdown=e=>{
      if(e.button!==0||drag)return
      const field=measure()
      if(!field)return
      drag={x:e.clientX,field,initial:+field.value}
      handle.setPointerCapture(e.pointerId)
      tip.hidden=true
    }
    handle.onpointermove=e=>{
      if(drag&&Math.abs(e.clientX-drag.x)>=1)adjust(drag.field,drag.initial+(e.clientX-drag.x)/4)
    }
    handle.onlostpointercapture=()=>{
      if(!drag)return
      const {field,initial}=drag
      drag=null
      if(+field.value!==initial||ed.document.pending)field.dispatchEvent(new Event('change',{bubbles:true}))
    }
    handle.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.code))return
      e.preventDefault()
      const field=measure()
      adjust(field,+field.value+(e.code==='ArrowLeft'?-.5:.5))
      field.dispatchEvent(new Event('change',{bubbles:true}))
    }
    const controller=new AbortController()
    ed.pcEvents?.abort();ed.pcEvents=controller
    desktop.addEventListener('change',()=>{if(ed.visible){ed.renderPanel();ed.resize()}},{signal:controller.signal})
    window.addEventListener('keydown',e=>{
      if(e.target===handle||!enabled()||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,[contenteditable]'))return
      const i=ed.focusSection, n=ed.document.value.pieces.length
      const commands={KeyF:()=>ed.fit(true),KeyA:()=>ed.fit(),ArrowRight:()=>select(Math.min(n-1,(i??-1)+1)),ArrowLeft:()=>select(Math.max(0,(i??n)-1)),Slash:()=>{ed.pcPage='pieces';ed.renderPanel();host.querySelector('[data-editor-search]').focus()}}
      if(i!=null){commands.KeyD=()=>action('duplicate');commands.KeyM=()=>action('mirror')}
      if(!ed.pcPage||ed.pcPage==='pieces')commands.Enter=()=>action('add-piece')
      if(e.target.closest('button,summary')&&e.code==='Enter')return
      if(!keys.hidden&&e.code==='Escape')commands.Escape=()=>keys.hidden=true
      if(commands[e.code]){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat||e.code.startsWith('Arrow'))commands[e.code]()}
    },{capture:true,signal:controller.signal})
  }
}
