import {paintPRL} from '../../src/feather-flags.js'
import {eventos,buscar,tomaActual} from './programas.js'
import {duracionPase} from './planos.js'
import {estudio} from './escena.js'
import {banda} from './sonido.js'
import {anticipacion,estados,conRival,lectura,RESULTADO,PODIO,FOTO_GALA} from './llegada.js'
import {mensaje} from './led.js'
const id=k=>document.getElementById(k)
const cfg={final:false,otro:false,piloto:'MIQUEL',marca:2378,led:false,rotulos:true,paso:'solo',maniobra:''}
const tiempo=t=>t.toFixed(2).replace('.',',')+' s'
const svg=(path,relleno=false)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"'+(relleno?' fill="currentColor"':'')+'/></svg>'
const botones={play:svg('M7 4l12 8-12 8z',true),pause:svg('M7 5h3v14H7zM14 5h3v14h-3z',true),
  on:svg('M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14'),off:svg('M3 9h4l5-5v16l-5-5H3zM16 9l6 6M16 15l6-6')}
const reducido=matchMedia('(prefers-reduced-motion: reduce)').matches
const verPodio=['#podio','#premio'].includes(location.hash),verDerrape=location.hash==='#derrape'
if(verPodio||verDerrape)cfg.final=true
let evento=buscar(verDerrape?'parrilla':verPodio?(location.hash==='#premio'?'parrilla':'final'):location.hash.substring(1)),dibujar,seg=0,activo=false,escuchar=true
let contexto,fuente,base=0,version=0,cache,clave,raf,actual
function crear(tag,texto,padre){
  const o=document.createElement(tag);o.textContent=texto;padre.append(o);return o
}
function grupo(){
  const lista=id('menu'),selector=id('selector')
  let categoria,grupo
  eventos.forEach((e,i)=>{
    if(categoria!==e.grupo){
      categoria=e.grupo
      crear('h2',categoria,lista)
      grupo=crear('optgroup','',selector);grupo.label=categoria
    }
    crear('option',e.nombre,grupo).value=e.id
    const boton=crear('button','',lista)
    boton.dataset.id=e.id
    crear('i',String(i+1).padStart(2,'0'),boton)
    boton.append(e.nombre)
    boton.onclick=()=>seleccionar(e)
  })
  selector.onchange=()=>seleccionar(buscar(selector.value))
}
function iconos(){
  id('play').innerHTML=activo?botones.pause:botones.play
  id('play').setAttribute('aria-label',activo?'Pausa':'Reproducir')
  id('audio').innerHTML=escuchar?botones.on:botones.off
  for(const [k,v] of Object.entries({audio:escuchar,led:cfg.led,meta:cfg.final,entrada:!cfg.final}))
    id(k).setAttribute('aria-pressed',String(v))
}
function parar(){
  version++;activo=false
  cancelAnimationFrame(raf)
  if(fuente){fuente.stop();fuente.disconnect();fuente=null}
  iconos()
}
function actualizar(t){
  const total=duracionPase(evento,cfg)
  seg=Math.max(0,Math.min(t,total))
  id('tiempo').textContent=tiempo(seg)
  id('reloj').value=seg
  id('reloj').style.setProperty('--paso',seg/total*100+'%')
  const index=guion().findLastIndex(k=>k.inicio<=seg)
  if(index!==actual){
    actual=index
    const toma=guion()[index]
    for(const [i,b] of [...id('capitulos').children].entries())b.setAttribute('aria-current',String(i===index))
    id('accion').textContent=toma.accion
  }
  const texto=mensaje(evento,seg,cfg).lineas.join(' · ')
  id('plano').setAttribute('aria-label',evento.nombre+' · '+(cfg.final?'Meta':'Salida')+' · '+texto)
  dibujar(evento,seg,cfg)
}
function avanzar(){
  if(!activo)return
  const ahora=fuente?contexto.currentTime:performance.now()/1000
  actualizar(ahora-base)
  if(seg>=duracionPase(evento,cfg))parar()
  else raf=requestAnimationFrame(avanzar)
}
async function reproducir(t=seg){
  parar()
  const epoca=version
  activo=true;iconos()
  if(escuchar&&window.AudioContext&&window.OfflineAudioContext){
    try{
      contexto??=new AudioContext()
      const k=[evento.id,cfg.final,cfg.otro,cfg.doblete,!!cfg.marca,cfg.paso,cfg.maniobra].join('-')
      if(clave!==k){cache=banda(evento,{...cfg});clave=k}
      const [_,sonido]=await Promise.all([contexto.resume(),cache])
      if(version!==epoca)return
      fuente=contexto.createBufferSource()
      fuente.buffer=sonido
      fuente.connect(contexto.destination);fuente.start(0,t)
    }catch{
      if(version!==epoca)return
      fuente=null;escuchar=false;iconos()
    }
  }
  base=(fuente?contexto.currentTime:performance.now()/1000)-t
  avanzar()
}
function guion(){
  if(cfg.final)return estados(evento,cfg)
  let planos=evento.tomas
  if(evento.id==='fantasma'&&!cfg.marca)planos=evento.tomas.map((v,i)=>({...v,
    accion:['La LED te da la bienvenida. El primer paso válido establecerá la referencia.','El carril contiguo queda libre hasta que exista una vuelta válida.','Llegas en solitario. El coche se coloca en el centro de la línea.','Sales a fijar tu primera marca. Esa vuelta cuenta entre las diez.'][i],
    nombre:['Sin récord','Carril libre','Tu coche','Primera vuelta'][i]}))
  return [...planos,{inicio:evento.duracion-anticipacion,nombre:'A pista',
    accion:'Corte a la cámara alta. Las cartelas se retiran y el encuadre queda fijo antes de arrancar.'},
    {inicio:evento.duracion,nombre:'Salida',accion:evento.coches>1?'GO GO GO. Semáforos verdes, humo de color y cuatro descargas que acompañan la aceleración.':evento.señal+'. El piloto ya ve la trazada.'}]
}
function describir(){
  const e=evento,total=duracionPase(e,cfg)
  actual=-1
  id('titulo').textContent=e.nombre
  id('regla').textContent=e.regla
  id('selector').value=e.id
  for(const b of id('menu').querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.id===e.id))
  id('reloj').max=total
  id('total').textContent=tiempo(total)
  id('capitulos').replaceChildren()
  id('lista').replaceChildren()
  id('notas').querySelector('summary').textContent=cfg.final?'Guion de meta':'Guion de salida'
  for(const p of guion()){
    const boton=crear('button','',id('capitulos'))
    crear('b',tiempo(p.inicio),boton)
    boton.append(p.nombre)
    boton.onclick=()=>{parar();portada=p.nombre==='Podio'||p.nombre==='Frenada';actualizar(p.inicio+(p.nombre==='Firma PRL'?.41:p.nombre==='Frenada'?2.65:p.nombre==='Podio'?FOTO_GALA-PODIO:.055))}
    const linea=crear('li','',id('lista'))
    crear('b',p.nombre,linea)
    crear('span',p.accion,linea)
  }
  id('sonido').textContent=cfg.final?(lectura(e,cfg).fiesta?(lectura(e,cfg).primero?'Tu cruce enciende las bengalas.':'La celebración empezó al pasar el primero.'):'La pantalla da prioridad al resultado de esta prueba.'):'Señal de salida · '+e.señal+'. '+(e.id==='fantasma'&&!cfg.marca?'Se oye tu motor en solitario.':e.sonido)
  id('ajustes').hidden=cfg.final||e.id!=='fantasma'
  id('eleccion').hidden=!cfg.final
  id('resultado').hidden=e.id==='fantasma'&&!cfg.marca
  id('proximidad').hidden=!conRival(e,cfg)
  id('paso').value=cfg.paso
  id('maniobra').value=cfg.maniobra
  id('variante').replaceChildren()
  e.meta.etiquetas.forEach((texto,i)=>{crear('option',texto,id('variante')).value=i})
  if(e.id==='final')crear('option','Gana carrera y copa',id('variante')).value=2
  id('variante').value=cfg.doblete?2:Number(cfg.otro)
  id('cierre').textContent=e.meta.texto
  id('extra').textContent=e.id==='fantasma'?'La primera vuelta válida crea tu referencia si llegas sin marca. Al cerrar la vuelta 10 se conserva la mejor válida. En un tramo lineal solo hay una pasada.':'La identidad de cada piloto se retira antes de tomar el control. La entrada en la cámara de conducción precede a la señal de salida.'
  iconos()
}
let portada=true
function cambio(t=0){
  parar();portada=false;describir()
  actualizar(t)
  if(!reducido)reproducir(t)
}
function seleccionar(e){
  evento=e;cfg.final=cfg.doblete=cfg.otro=false;cfg.paso='solo';cfg.maniobra=''
  cambio(reducido?evento.tomas.at(-1).inicio+.25:0)
}
function alternar(){
  if(activo){parar();return}
  const t=portada&&cfg.final&&seg>=PODIO&&lectura(evento,cfg).podio?PODIO:portada||seg>=duracionPase(evento,cfg)-.01?0:seg
  portada=false;reproducir(t)
}
function acciones(){
  id('play').onclick=alternar;id('plano').onclick=alternar
  id('entrada').onclick=()=>{cfg.final=false;cambio()}
  id('meta').onclick=()=>{cfg.final=true;cambio(reducido?RESULTADO+.36:0)}
  id('variante').onchange=()=>{cfg.otro=id('variante').value==='1';cfg.doblete=id('variante').value==='2';cambio(reducido?RESULTADO+.36:0)}
  for(const k of ['paso','maniobra'])id(k).onchange=()=>{cfg[k]=id(k).value;cambio(reducido?1.29:0)}
  id('rotulos').onchange=()=>{cfg.rotulos=id('rotulos').checked;actualizar(seg)}
  id('reinicio').onclick=()=>{portada=false;reproducir(0)}
  id('led').onclick=()=>{cfg.led=!cfg.led;iconos();actualizar(seg)}
  id('nombre').oninput=()=>{
    cfg.alias=id('nombre').value.trim().slice(0,12)||'Piloto'
    cfg.piloto=cfg.alias.toLocaleUpperCase('es')
    parar();actualizar(1.8);portada=true
  }
  id('marca').onchange=()=>{cfg.marca=Number(id('marca').value);cfg.otro=false;cambio(reducido?1.8:0)}
  id('reloj').oninput=()=>{portada=false;parar();actualizar(id('reloj').valueAsNumber)}
  id('audio').onclick=()=>{
    const seguir=activo
    parar();escuchar=!escuchar;iconos()
    if(seguir)reproducir(seg)
  }
  id('formato').onclick=()=>{
    const vertical=document.body.classList.toggle('retrato')
    const accion=vertical?'Cambiar a horizontal':'Cambiar a vertical'
    id('formato').title=accion
    id('formato').setAttribute('aria-label',accion)
    id('formato').setAttribute('aria-pressed',String(vertical))
    actualizar(seg)
  }
  id('ampliar').onclick=async()=>{
    const el=id('visor')
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(el.requestFullscreen)try{await el.requestFullscreen();return}catch{}
    el.classList.toggle('expandido')
  }
  window.onkeydown=ev=>{
    if(ev.key==='Escape')id('visor').classList.remove('expandido')
    if(ev.code==='Space'&&ev.target===document.body){ev.preventDefault();alternar()}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)parar()})
  window.addEventListener('hashchange',()=>{
    const h=location.hash.slice(1)
    const gala=h==='podio'||h==='premio'
    parar()
    evento=buscar(h==='derrape'?'parrilla':gala?h==='premio'?'parrilla':'final':h)
    cfg.final=gala||h==='derrape';cfg.led=false;cfg.doblete=cfg.otro=false;cfg.maniobra='';cfg.paso='solo';portada=true
    describir()
    actualizar(gala?FOTO_GALA:h==='derrape'?3.93:evento.id==='final'?6.33:evento.tomas.at(-1).inicio+.84)
  })
  new ResizeObserver(()=>actualizar(seg)).observe(id('pantalla'))
}
async function iniciar(){
  paintPRL(id('logo').getContext('2d'),160,48,310)
  await Promise.all([document.fonts.load('italic 800 32px Parrilla'),document.fonts.load('500 32px Piloto')])
  dibujar=estudio(id('plano'))
  grupo();describir();acciones()
  actualizar(verPodio?FOTO_GALA:verDerrape?3.93:evento.id==='final'?6.33:evento.id==='fantasma'?8.08:evento.tomas.at(-1).inicio+.96)
  id('cargando').hidden=true
}
iniciar().catch(error=>{
  console.error(error)
  id('cargando').textContent='Activa WebGL 2 en tu navegador para ver los planos en 3D.'
})
