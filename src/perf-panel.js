import {RenderProfiler} from './render-profiler.js';
import {CAMERA_VIEWS} from './camera-views.js';
import {GRAPHICS_PRESETS} from './preferences.js';
import './perf-panel.css';

const REFRESH_MS=300;
const fixed=(value,places=1)=>Number.isFinite(value)?value.toFixed(places).replace('.',','):'—';
const integer=n=>n.toLocaleString('es-ES');
const text=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const ms=n=>Number.isFinite(n)?fixed(n)+' ms':'—';

function capture(probe,context){
  const snapshot=probe.snapshot({history:'full'});
  let peak=null;
  for(const {id,frame,metres} of snapshot.history){
    if(frame!=null&&(!peak||frame>peak.ms))peak={id,ms:frame,metres};
  }
  return {...snapshot,context:{...context()},peak,capturedAt:new Date().toISOString()};
}

// The live trace has room for 24 columns. Preserve each group's worst
// interval so a single long frame remains visible between HUD repaints.
function plot(svg,s,mini=false){
  const capacity=mini?24:240,height=mini?20:72;
  const history=s.history,n=Math.min(capacity,history.length);
  const scale=height/Math.max(s.budgetMs*1.7,s.frame.max*1.08);
  const y=value=>(height-value*scale).toFixed(1);
  let normal='',slow='';
  for(let i=0;i<n;i++){
    let max=0;
    const end=Math.floor((i+1)*history.length/n);
    for(let j=Math.floor(i*history.length/n);j<end;j++)max=Math.max(max,history[j].frame);
    if(!max)continue;
    const bar=`M${i+capacity-n+.5} ${height}V${y(max)}`;
    if(max>s.jank.thresholdMs)slow+=bar;
    else normal+=bar;
  }
  svg.children[0].setAttribute('d',normal);
  svg.children[1].setAttribute('d',slow);
  svg.children[2].setAttribute('d',`M0 ${y(s.budgetMs)}H${capacity}`);
}

function diagram(mini=false){
  return `<svg viewBox="0 0 ${mini?'24 20':'240 72'}" preserveAspectRatio="none" class="perf-trace"
    aria-hidden="true"><path/><path/><path/></svg>`;
}

function timeRow(label,s){
  return `<tr><th scope="row">${label}</th><td>${fixed(s.p50)}</td><td>${fixed(s.p95)}</td><td>${fixed(s.p99)}</td></tr>`;
}

function timing(s){
  const gpu=s.gpu.available?`La GPU tiene ${s.gpu.samples} ${s.gpu.samples===1?'lectura válida':'lecturas válidas'}.`
    :s.gpu.supported?'Aún no hay lecturas válidas de GPU.':'Este navegador no ofrece tiempo de GPU.';
  const max=Math.max(s.budgetMs,...s.phases.map(p=>p.p95));
  return `<h3>Tiempos en milisegundos</h3>
    <table aria-label="Tiempos en milisegundos"><thead><tr><th>Medición</th><th>Mediana</th><th>p95</th><th>p99</th></tr></thead>
    <tbody>${timeRow('Fotograma',s.samples?s.frame:{})}${timeRow('CPU',s.cpu.samples?s.cpu:{})}${timeRow('GPU',s.gpu)}</tbody></table>
    <p>El 95 % de los tiempos queda en el p95 o por debajo. La CPU mide el trabajo del hilo principal y la GPU mide las pasadas de dibujo. ${gpu}</p>
    ${s.phases.length?`<h3>Fases de CPU <small>p95 en ms</small></h3>
    <dl class="perf-phases">${s.phases.map(p=>`<div><dt>${text(p.name)}</dt><dd>
      <i aria-hidden="true" style="--fill:${(100*p.p95/max).toFixed(2)}%"></i>${fixed(p.p95)}</dd></div>`).join('')}</dl>`:''}`;
}

function rendering({render:r,context:c}){
  const camera=CAMERA_VIEWS.find(v=>v.id===c.camera)?.label??c.camera;
  const preset=GRAPHICS_PRESETS[c.quality]?.name??c.quality;
  return `<h3>Último fotograma</h3>
    <dl class="perf-raster">
      <div><dt>Resolución</dt><dd>${r.width} × ${r.height} px</dd></div>
      <div><dt>DPR / MSAA</dt><dd>${fixed(r.dpr,2)}× / ${c.samples?text(c.samples)+'×':'Sin MSAA'}</dd></div>
      <div><dt>Pasadas / llamadas</dt><dd>${r.passes} / ${integer(r.calls)}</dd></div>
      ${c.cars>1&&Number.isFinite(c.visibleRivals)?`<div><dt>Rivales dibujados / con LOD lejano</dt><dd>${fixed(c.visibleRivals,0)} / ${fixed(c.distantRivals,0)}</dd></div>`:''}
      <div><dt>Triángulos / puntos</dt><dd>${integer(Math.round(r.triangles))} / ${integer(r.points)}</dd></div>
      <div><dt>Geometrías / texturas</dt><dd>${integer(r.geometries)} / ${integer(r.textures)}</dd></div>
      <div><dt>Programas de shader</dt><dd>${r.programs}</dd></div>
    </dl><p>${[camera,preset].filter(Boolean).map(text).join(' · ')}</p>`;
}

function compare(a,b){
  const row=(label,x,y,up=false)=>{
    const d=Number.isFinite(x)&&Number.isFinite(y)?Math.round((y-x)*10)/10:null;
    const tone=!d?'':(d>0)===up?'better':'worse';
    return `<tr><th scope="row">${label}</th><td>${fixed(x)}</td><td>${fixed(y)}</td>
      <td class="${tone}">${d>0?'+':''}${fixed(d)}</td></tr>`;
  };
  return `<section class="perf-compare">
    <h3>Comparación <button type="button" data-perf-action="clear">Quitar A</button></h3>
    <p>A · ${text(a.context.track)} · ${text(a.context.vehicle)} · ${a.samples} intervalos</p>
    <table aria-label="Comparación de mediciones A y B">
      <thead><tr><th>Medición</th><th>A</th><th>B</th><th>B − A</th></tr></thead>
      <tbody>${row('FPS',a.fps,b.samples?b.fps:null,true)}
        ${row('p95 en ms',a.frame.p95,b.samples?b.frame.p95:null)}
        ${row('CPU p95',a.cpu.p95,b.cpu.samples?b.cpu.p95:null)}
        ${row('GPU p95',a.gpu.p95,b.gpu.p95)}
        ${row('Tirones %',a.jank.percent,b.samples?b.jank.percent:null)}</tbody>
    </table>
  </section>`;
}

function details(s,reference){
  const c=s.context,p=s.peak,d=s.diagnosis;
  const location=p?.metres==null?'':` a los ${integer(Math.round(p.metres))} m`;
  const label=[c.track,c.sector,c.vehicle,c.cars>1?c.cars+' coches':''].filter(Boolean).map(text).join(' · ');
  return `<p class="perf-route">${label}</p>
    <div class="perf-reading">
      <strong>${s.samples?fixed(s.fps):'—'} <small>FPS</small></strong>
      <span>Objetivo de ${s.targetFPS} FPS<b>${ms(s.budgetMs)}</b></span>
    </div>
    <figure>
      ${diagram()}
      <figcaption>${p?`<strong>Pico de ${ms(p.ms)}${location}</strong>`:'Esperando datos'}
        <span>${s.samples} ${s.samples===1?'intervalo':'intervalos'}</span></figcaption>
    </figure>
    <p class="perf-jank"><b>${s.jank.count} ${s.jank.count===1?'tirón':'tirones'}</b>${s.samples?` (${fixed(s.jank.percent)} %)`:''} por encima de ${ms(s.jank.thresholdMs)}</p>
    <section class="perf-diagnosis" data-status="${d.id}"><h3>${text(d.title)}</h3><p>${text(d.detail)} ${text(d.hint)}</p></section>
    ${reference?compare(reference,s):''}
    ${timing(s)}
    ${rendering(s)}`;
}

function download(current,reference){
  const data={schema:'prl.render-profiler/1',...current,
    units:{frame:'ms entre llamadas de animación',cpu:'ms en el hilo principal',
      gpu:'ms de dibujo en GPU, null sin lectura válida',metres:'m desde el inicio de la vuelta'},
    ...(reference?{measurement:'B',reference}:{})};
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const slug=String(current.context.trackId||'pista').replace(/[^a-z0-9-]/gi,'-');
  link.href=url;
  link.download=`prl-telemetria-${slug}-${current.capturedAt.replace(/[:.]/g,'-')}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function createPerfPanel(renderer,{pause,resume,context}){
  const probe=new RenderProfiler(renderer);
  const meter=document.createElement('button'),dialog=document.createElement('dialog');
  meter.type='button';meter.id='perf-meter';meter.hidden=true;
  meter.setAttribute('aria-label','Pausar y abrir telemetría');
  meter.setAttribute('aria-haspopup','dialog');
  meter.setAttribute('aria-controls','perf-report');
  meter.innerHTML=`<span><strong>—</strong> FPS</span>${diagram(true)}`;
  const fps=meter.querySelector('strong'),trace=meter.querySelector('svg');
  dialog.id='perf-report';
  dialog.setAttribute('aria-labelledby','perf-heading');
  dialog.innerHTML=`<header><h2 id="perf-heading">Telemetría</h2>
    <button type="button" autofocus data-perf-action="resume" aria-label="Cerrar y reanudar">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3L17 17M17 3L3 17" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>
    </button></header>
    <div class="perf-scroll" role="region" tabindex="0" aria-label="Análisis de rendimiento"></div>
    <footer><button type="button" data-perf-action="measure">Guardar A y medir B</button>
      <button type="button" data-perf-action="export">Exportar JSON</button>
      <button type="button" data-perf-action="resume">Volver a pista</button></footer>`;
  document.body.append(meter,dialog);
  const scroll=dialog.querySelector('.perf-scroll');
  const measure=dialog.querySelector('[data-perf-action=measure]');
  let gameState='',lastPaint=-Infinity,current=null,reference=null,owned=false,disposed=false;

  function paint(now){
    if(disposed||gameState!=='running'||now-lastPaint<REFRESH_MS)return;
    lastPaint=now;
    const s=probe.snapshot({history:true});
    const reading=s.samples?fixed(s.fps,0):'—';
    if(reading!==fps.textContent){
      fps.textContent=reading;
      meter.setAttribute('aria-label',(s.samples?reading+' FPS. ':'')+'Pausar y abrir telemetría');
    }
    plot(trace,s,true);
  }

  function state(next){
    if(disposed)return;
    gameState=next;
    meter.hidden=next!=='running';
    if(next==='ready')probe.reset();
    else if(next!=='running')probe.pause();
    lastPaint=-Infinity;
    if(next!=='paused'&&dialog.open){
      owned=false;
      dialog.close();
    }
  }

  function showData(){
    scroll.innerHTML=details(current,reference);
    plot(scroll.querySelector('svg'),current);
    scroll.scrollTop=0;
    measure.textContent=reference?'Volver a medir B':'Guardar A y medir B';
    measure.disabled=!current.samples;
  }

  function finish(){
    if(dialog.open)dialog.close();
    if(!owned||disposed||gameState!=='paused')return;
    owned=false;
    resume();
  }

  meter.addEventListener('click',()=>{
    if(disposed||gameState!=='running'||dialog.open)return;
    pause();
    if(gameState!=='paused'||disposed)return;
    current=capture(probe,context);
    showData();
    owned=true;
    dialog.showModal();
  });
  dialog.addEventListener('cancel',event=>{event.preventDefault();finish();});
  dialog.addEventListener('close',()=>{if(!dialog.open)finish();});
  dialog.addEventListener('click',event=>{
    const action=event.target.closest('button')?.dataset.perfAction;
    if(action==='resume')finish();
    if(action==='export')download(current,reference);
    if(action==='measure'){
      reference??=current;
      meter.dataset.measurement='B';
      probe.reset();
      finish();
    }
    if(action==='clear'){
      reference=null;
      delete meter.dataset.measurement;
      showData();
      measure.focus({preventScroll:true});
    }
  });
  function dispose(){
    if(disposed)return;
    owned=false;disposed=true;
    if(dialog.open)dialog.close();
    meter.remove();dialog.remove();
    probe.dispose();
    current=reference=null;
  }
  return {probe,state,paint,dispose};
}
