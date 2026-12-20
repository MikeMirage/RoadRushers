import {GPUProbe} from './render-probe-gpu.js';

const MAX_PHASES=32;
const frameSlot=()=>({times:new Float64Array(MAX_PHASES)});
const nowMs=()=>performance.now();
const validTarget=fps=>Number.isFinite(fps)&&fps>0;

// Nearest-rank percentiles. Only snapshot() sorts, never a live frame.
function stats(frames,read,scratch,empty=0){
  let samples=0,total=0;
  for(const f of frames){
    const value=read(f);
    if(value==null)continue;
    scratch[samples++]=value;
    total+=value;
  }
  const values=scratch.subarray(0,samples).sort();
  const at=q=>values[Math.ceil(samples*q)-1]??empty;
  return {samples,mean:samples?total/samples:empty,p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)};
}

function phaseHint(name){
  if(/fís|fis|simul|piloto|rival|coche/i.test(name))return 'Revisa búsquedas repetidas por coche y reutiliza los cálculos comunes.';
  if(/hud|mapa|interfaz|ui\b/i.test(name))return 'Agrupa escrituras del HUD y evita recalcular el mapa estático.';
  if(/sombra|shadow/i.test(name))return 'Comprueba qué objetos regeneran el mapa de sombras.';
  if(/render|dibujo|escena|webgl/i.test(name))return 'Revisa las llamadas por material y las pasadas de escena.';
  if(/efecto|vfx|partícula/i.test(name))return 'Reutiliza buffers y actualiza solo las partículas activas.';
  return 'Divide esta fase en tareas menores y compara el p95 en el mismo tramo.';
}

function diagnose({samples,budgetMs,fps,targetFPS,cpu,phases,gpu,frame,jank}){
  if(samples<20)return {id:'warming',title:'Midiendo',detail:'Recogiendo fotogramas de carrera.',hint:'Mantén la cámara en el tramo que quieres comparar.'};
  const cpuHigh=cpu.p95>=budgetMs*.9;
  const gpuHigh=gpu.available&&gpu.samples>=4&&gpu.p95>=budgetMs*.9;
  const cpuText='CPU p95 '+cpu.p95.toFixed(1)+' ms';
  const gpuText=gpuHigh?'GPU p95 '+gpu.p95.toFixed(1)+' ms':'';
  if(cpuHigh&&gpuHigh)return {id:'mixed',title:'CPU y GPU al límite',detail:cpuText+' · '+gpuText,
    hint:'Aísla las pasadas de dibujo y comprueba si la CPU espera a la GPU.'};
  if(gpuHigh)return {id:'gpu',title:'GPU al límite',detail:gpuText+' en las pasadas medidas.',
    hint:'Compara sombras, transparencias y coste por píxel en la misma curva.'};
  if(cpuHigh){
    const name=phases[0]?.name??'Otros';
    return {id:'cpu',title:'CPU · '+name,detail:cpuText+' en el hilo principal.',hint:phaseHint(name)};
  }
  if(fps<targetFPS*.92||frame.p95>budgetMs*1.2){
    return {id:'pacing',title:'Cadencia irregular',detail:gpu.samples>=4?'Las fases medidas no explican la demora.':'Faltan tiempos de GPU para aislar la causa.',
      hint:'Comprueba la frecuencia de pantalla, las tareas del navegador y el compositor.'};
  }
  if(jank.count)return {id:'spikes',title:'Picos aislados',detail:'Máximo de '+frame.max.toFixed(1)+' ms entre fotogramas.',
    hint:'Busca compilación de shaders, cargas y pausas de memoria en esos instantes.'};
  return {id:'ok',title:'Ritmo estable',detail:'Los fotogramas mantienen el objetivo.',
    hint:'Compara este tramo con más rivales y clima activo.'};
}

// Three can automatically reset per draw. GameplayRenderer also resets
// manually after the separate car-shadow pass. Observe those boundaries
// without changing autoReset or the counters that PerformanceStats sees.
function accumulate(f,r,sign=1){
  f.calls+=sign*(r.calls||0);
  f.triangles+=sign*(r.triangles||0);
  f.points+=sign*(r.points||0);
  f.lines+=sign*(r.lines||0);
}

function workload(f){
  return {calls:f?.calls??0,triangles:f?.triangles??0,points:f?.points??0,lines:f?.lines??0,passes:f?.passes??0,
    geometries:f?.geometries??0,textures:f?.textures??0,programs:f?.programs??0,width:f?.width??0,height:f?.height??0,dpr:f?.dpr??1};
}

/** Opt in for the race renderer only. beginFrame uses the actual rAF timestamp;
 * mark(name) ends that CPU phase. Call beginGPU immediately before dispatching
 * the first rendering pass and endFrame after the last one. */
export class RenderProfiler {
  constructor(renderer,{targetFPS=60,capacity=240,now=nowMs}={}){
    this.renderer=renderer;
    this.targetFPS=validTarget(targetFPS)?targetFPS:60;
    this.now=now;
    this.capacity=Number.isInteger(capacity)?Math.min(1200,Math.max(1,capacity)):240;
    this.frames=Array.from({length:this.capacity},frameSlot);
    this.current=frameSlot();
    this.scratch=new Float64Array(this.capacity);
    this.gpu=new GPUProbe(renderer);
    this.names=new Map();
    this.onReset=()=>{
      accumulate(this.current,this.info.render);
      return this.originalReset.call(this.info);
    };
    this.reset();
  }

  beginFrame(timestamp,targetFPS=this.targetFPS){
    if(this.disposed)return;
    if(this.open)this.pause();
    if(validTarget(targetFPS)&&targetFPS!==this.targetFPS){
      this.targetFPS=targetFPS;
      this.reset(); // Do not judge old frames against a new refresh budget.
    }
    const f=this.current;
    f.id=this.count+1;
    this.gpu.poll(f.id);
    this.open=true;
    f.frame=this.previous!=null&&Number.isFinite(timestamp)&&timestamp>this.previous?timestamp-this.previous:null;
    this.previous=Number.isFinite(timestamp)?timestamp:null;
    f.gpu=null;
    f.times.fill(0);
    f.calls=f.triangles=f.points=f.lines=0;
    this.info=this.renderer.info;
    const r=this.info?.render;
    f.passes=-(r?.frame||0);
    if(r){
      accumulate(f,r,-1);
      if(typeof this.info.reset==='function'){
        this.originalReset=this.info.reset;
        this.info.reset=this.onReset;
      }
    }
    this.start=this.last=this.now();
  }

  mark(name){
    if(!this.open)return;
    const end=this.now();
    let index=this.names.get(name);
    if(index===undefined){
      index=0;
      if(typeof name==='string'&&name.length&&name.length<=64&&this.names.size<MAX_PHASES){
        index=this.names.size;
        this.names.set(name,index);
      }
    }
    this.current.times[index]+=end-this.last;
    this.last=end;
  }

  beginGPU(){
    if(this.open)this.gpu.begin(this.current);
  }

  close(){
    this.open=false;
    if(this.info?.reset===this.onReset)this.info.reset=this.originalReset;
    this.originalReset=null;
    this.gpu.end();
  }

  endFrame(metres){
    if(!this.open)return;
    this.mark('Otros');
    this.close();
    const f=this.current,r=this.info?.render;
    f.cpu=this.last-this.start;
    f.metres=Number.isFinite(metres)?metres:null;
    if(r)accumulate(f,r);
    f.passes+=r?.frame||0;
    f.geometries=this.info?.memory?.geometries??0;
    f.textures=this.info?.memory?.textures??0;
    f.programs=this.info?.programs?.length??0;
    const canvas=this.renderer.domElement;
    f.width=canvas?.width??0;
    f.height=canvas?.height??0;
    f.dpr=this.renderer.getPixelRatio?.()??1;
    const slot=this.count++%this.capacity;
    this.current=this.frames[slot];
    this.frames[slot]=f;
  }

  // Leave pauses, hidden tabs and menus out of the next rAF interval.
  pause(){
    if(this.open)this.close();
    this.previous=null;
    this.gpu.clear();
  }

  reset(){
    this.pause();
    this.count=0;
    this.names.clear();
    this.names.set('Otros',0);
  }

  dispose(){
    if(this.disposed)return;
    this.pause();
    this.gpu.dispose();
    this.info=this.renderer=null;
    this.disposed=true;
  }

  snapshot({history=false}={}){
    const frames=[];
    for(let i=Math.max(0,this.count-this.capacity);i<this.count;i++)frames.push(this.frames[i%this.capacity]);
    const frame=stats(frames,f=>f.frame,this.scratch);
    const cpu=stats(frames,f=>f.cpu,this.scratch);
    const gpu=stats(frames,f=>f.gpu,this.scratch,null);
    gpu.supported=this.gpu.supported;
    gpu.available=gpu.samples>0;
    const phases=[];
    for(const [name,index] of this.names){
      const phase=stats(frames,f=>f.times[index],this.scratch);
      if(phase.max>0)phases.push({name,...phase});
    }
    phases.sort((a,b)=>b.p95-a.p95||b.mean-a.mean);
    const budgetMs=1000/this.targetFPS,thresholdMs=budgetMs*1.5;
    let count=0;
    for(const f of frames)if(f.frame>thresholdMs)count++;
    const result={samples:frame.samples,targetFPS:this.targetFPS,budgetMs,fps:frame.mean?1000/frame.mean:0,
      frame,cpu,phases,gpu,render:workload(frames.at(-1)),jank:{count,percent:frame.samples?100*count/frame.samples:0,thresholdMs}};
    result.diagnosis=diagnose(result);
    if(history)result.history=frames.map(f=>{
      const row={id:f.id,metres:f.metres,frame:f.frame,cpu:f.cpu,gpu:f.gpu,...workload(f)};
      if(history==='full'){
        row.phases={};
        for(const {name} of phases)row.phases[name]=f.times[this.names.get(name)];
      }
      return row;
    });
    return result;
  }
}
