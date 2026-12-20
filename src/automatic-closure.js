// Cache only the current geometry. A change of connector or height cancels
// the previous search, including a pending one-click request.
export function installAutomaticClosure(Workbench,compileLayout){
  const proto=Workbench.prototype
  const status=proto.status, click=proto.click, hide=proto.hide
  const button=ed=>ed.host.querySelector('[data-editor-action="close-circuit"]')
  const key=ed=>JSON.stringify([ed.document.value.pieces,ed.document.value.startHeight||0])
  function cancel(ed){
    clearTimeout(ed.closureJob?.timer)
    ed.closureJob?.worker?.terminate()
    ed.closureJob=null
  }
  function show(ed,job){
    const el=button(ed),data=job.data
    el.disabled=job.requested
    el.hidden=false
    el.textContent='Cerrar circuito'
    const adjustments=data?.changes?.length?'Ajustar tramo '+data.changes.join(', ')+' · ':''
    const note=!data?(job.requested?'Cerrando…':'Analizando…'):data.error?'Ver obstáculo':
      data.fallback?'':adjustments+(data.extra?'+'+data.extra+' tramos':'')
    if(note){
      const detail=document.createElement('small')
      detail.textContent=note
      detail.style.cssText='display:block;font-size:11px;line-height:1.3;color:inherit'
      el.append(detail)
    }
    el.title=data?.error||adjustments+(!data?.extra?'Busca una unión segura y la aplica con un clic':
      'Añadir '+data.metres+' m'+(data.elevated?' con paso elevado':'')+' · Deshacer con ⌘ / Ctrl + Z')
  }
  function apply(ed,job){
    if(ed.closureJob!==job||!ed.visible||job.key!==key(ed))return
    const data=job.data
    if(!data){job.requested=true;show(ed,job);return}
    job.requested=false
    show(ed,job)
    if(data.error){
      ed.error(new Error(data.error))
      return
    }
    try{
      ed.finish()
      if(job.key!==key(ed))return
      if(data.fallback)ed.document.closeCircuit()
      else{
        const layout=compileLayout(data.result,10,ed.document.value.startHeight||0)
        if(!layout.closed||layout.errors.length)throw Error(layout.errors[0]||'No se pudo verificar el cierre.')
        ed.document.change(doc=>{doc.pieces=structuredClone(data.result)})
      }
      ed.focusSection=ed.document.value.pieces.length-1
      ed.pcPage='edit'
      ed.refresh({fit:true})
      ed.save()
      if(data.extra)ed.$('editor-validation').textContent+=' · Añadidos '+data.metres+' m'+(data.elevated?' con paso elevado':'')
    }catch(error){ed.error(error)}
  }
  function analyze(ed){
    const el=button(ed)
    if((ed.compiled?.closed&&Math.abs(ed.compiled.endWidth-10)<.01&&!ed.compiled.errors.length)||!ed.document.value.pieces.length){
      cancel(ed);el.hidden=false;el.disabled=true;el.textContent='Cerrar circuito'
      el.title=ed.compiled?.closed?'El circuito ya está cerrado':'Añade el primer tramo'
      return
    }
    const id=key(ed)
    if(ed.closureJob?.key===id){show(ed,ed.closureJob);return}
    cancel(ed)
    const job=ed.closureJob={key:id,requested:false}
    show(ed,job)
    function done(data){
      job.worker?.terminate()
      if(ed.closureJob!==job||key(ed)!==id)return
      job.data=data
      if(job.requested)apply(ed,job)
      else show(ed,job)
    }
    job.timer=setTimeout(()=>{
      try{
        const worker=job.worker=new Worker(new URL('./closure-worker.js',import.meta.url),{type:'module'})
        worker.onmessage=e=>done(e.data)
        worker.onerror=()=>done({fallback:true})
        const {pieces,startHeight=0}=ed.document.value
        worker.postMessage({pieces,startHeight})
      }catch{done({fallback:true})}
    },120)
  }
  proto.status=function(){
    status.call(this)
    if(this.visible&&this.host)analyze(this)
  }
  proto.click=function(event){
    if(event.target.closest('button')?.dataset.editorAction!=='close-circuit')return click.call(this,event)
    this.finish()
    analyze(this)
    if(this.closureJob)apply(this,this.closureJob)
  }
  proto.hide=function(){cancel(this);hide.call(this)}
}
