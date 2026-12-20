import {liveView} from './autotest-view.js'
const sum=(run,key)=>run.rows.reduce((total,row)=>total+row[key],0)
const clock=t=>t==null?'Sin meta':Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')
function renderResults(dialog,ed,runs){
  const [race,solo]=runs
  const passed=runs.every(r=>r.finished===r.count&&!sum(r,'respawns')&&!sum(r,'stalls'))
  const container=dialog.querySelector('article')
  const heading=dialog.querySelector('h2')
  heading.textContent=passed?'Todos completaron la vuelta':'Hay incidencias que revisar'
  const subtitle=document.createElement('p')
  subtitle.textContent=ed.document.value.name+' · '+Math.round(race.length)+' m · 1 vuelta · Seco · Ritmo normal'
  container.replaceChildren(subtitle)
  const cards=document.createElement('div')
  cards.className='ai-cards'
  for(const [i,run] of runs.entries()){
    const card=document.createElement('section')
    const title=i?'Sin contacto':'Carrera con contacto'
    card.innerHTML='<b>'+title+'</b><strong>'+run.finished+' / '+run.count+' en meta</strong>'+
      '<span>'+sum(run,'stalls')+' bloqueos · '+sum(run,'respawns')+' reapariciones</span>'+
      '<span>'+sum(run,'hits')+' golpes contra el borde</span>'
    cards.append(card)
  }
  container.append(cards)
  const advice=document.createElement('p')
  advice.textContent=solo.clean&&!race.clean?'Sin tráfico físico la vuelta sale limpia. Revisa los tramos marcados para dar más espacio a los adelantamientos.':
    solo.clean?'Ambas pruebas terminaron sin bloqueos, reapariciones ni golpes contra los bordes.':
    'Hay incidencias incluso sin contacto. Selecciona un tramo para inspeccionarlo en el editor.'
  container.append(advice)
  const sectionList=document.createElement('div')
  sectionList.className='ai-sections'
  const sections=new Set(runs.flatMap(run=>run.rows.flatMap(r=>r.sections)))
  for(const index of [...sections].sort((a,b)=>a-b)){
    const button=document.createElement('button')
    button.textContent='Tramo '+index
    button.title=ed.compiled.sections[index-1]?.spec.name||''
    button.onclick=()=>{
      dialog.close()
      ed.pcPage='edit'
      ed.host.querySelector('[data-editor-section="'+(index-1)+'"]')?.click()
      ed.fit(true)
    }
    sectionList.append(button)
  }
  container.append(sectionList)
  const table=document.createElement('table')
  table.innerHTML='<thead><tr><th>Coche</th><th>Con contacto</th><th>Sin contacto</th><th>Golpes¹</th></tr></thead><tbody></tbody>'
  for(const r of race.rows){
    const tr=table.tBodies[0].insertRow()
    const other=solo.rows.find(row=>row.name===r.name)
    for(const value of [(r.place||'–')+'  '+r.car,clock(r.time),clock(other.time),r.hits+' / '+other.hits]){
      tr.insertCell().textContent=value
    }
  }
  const caption=document.createElement('small')
  caption.textContent='¹ Golpes contra el borde con y sin contacto entre coches. Un bloqueo son 6 s sin avanzar 2 m. Prueba local sin premios ni récords.'
  container.append(table,caption)
  dialog.querySelector('button[data-end]').textContent='Volver al editor'
}

export function installAutotest(Workbench){
  const proto=Workbench.prototype
  const mount=proto.mount,hide=proto.hide,status=proto.status
  const update=proto.update
  proto.update=function(dt){if(!this.aiLive)update.call(this,dt)}
  function sync(ed){
    const btn=ed.host?.querySelector('[data-autotest]')
    if(!btn)return
    btn.disabled=!ed.compiled?.closed||!!ed.compiled.errors.length
    btn.title=btn.disabled?'Cierra el circuito y resuelve los errores para probarlo':'8 coches IA · 1 vuelta con contacto y otra sin contacto'
  }
  proto.status=function(){status.call(this);sync(this)}
  proto.hide=function(){this.aiDialog?.close();hide.call(this)}
  proto.mount=function(host){
    mount.call(this,host)
    const button=document.createElement('button')
    button.dataset.autotest=''
    button.textContent='Autotestear circuito'
    host.querySelector('[data-editor-action="test"]').before(button)
    sync(this)
    button.onclick=()=>{
      this.finish()
      if(button.disabled||this.aiDialog?.open)return
      const dialog=document.createElement('dialog')
      this.aiDialog=dialog
      dialog.className='ai-report'
      dialog.setAttribute('aria-labelledby','ai-title')
      dialog.innerHTML='<header>PRL / PRUEBA IA</header><h2 id="ai-title">Simulando la carrera</h2><article aria-live="polite"><p>Preparando la parrilla…</p><progress max="200" value="0"></progress></article><footer><button data-end>Cancelar</button></footer>'
      document.body.append(dialog)
      let worker,view
      const block=e=>{if(dialog.open&&e.key!=='Tab'){
        e.stopImmediatePropagation()
        view?.key(e)
        if(e.key==='Escape'){e.preventDefault();dialog.close()}
      }}
      window.addEventListener('keydown',block,true)
      dialog.onclose=()=>{
        window.removeEventListener('keydown',block,true)
        view?.dispose();view=null
        worker?.terminate()
        dialog.remove()
        if(this.aiDialog===dialog)this.aiDialog=null
      }
      dialog.querySelector('[data-end]').onclick=()=>dialog.close()
      dialog.showModal()
      const fail=message=>{
        view?.dispose();view=null
        worker?.terminate()
        dialog.querySelector('h2').textContent='No se pudo terminar la prueba'
        dialog.querySelector('article').textContent=message
        dialog.querySelector('[data-end]').textContent='Volver al editor'
      }
      try{
        worker=new Worker(new URL('./autotest-worker.js',import.meta.url),{type:'module'})
        worker.onerror=e=>fail(e.message||'No se pudo iniciar el simulador.')
        worker.onmessage=({data})=>{
          if(!dialog.open)return
          if(data.error)return fail(data.error)
          if(data.runs){
            view?.dispose();view=null
            worker.terminate()
            renderResults(dialog,this,data.runs)
            return
          }
          view?.receive(data.state)
        }
        view=liveView(this,dialog,worker,fail)
        worker.postMessage({doc:this.document.value})
      }catch(error){fail(error.message)}
    }
  }
}
