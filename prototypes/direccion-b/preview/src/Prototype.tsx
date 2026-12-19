import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Cross2Icon, MagnifyingGlassIcon, CheckIcon, ReloadIcon } from '@radix-ui/react-icons'
import confetti from 'canvas-confetti'
import { useKeyboard } from './mobile'

const art = ['/B1-estudio.png','/B2-coleccion.png','/B3-iconos.png']
type Cut = [number, number, number, number]

// Measured regions of the original 2K Nano Banana plates. Preserve the car's proportions.
function sprite(plate:number, [x,y,w,h]:Cut, units=1000): CSSProperties {
  return {
    backgroundImage:'url('+art[plate]+')',
    backgroundSize: (100*units/w)+'% '+(100*units/h)+'%',
    backgroundPosition:(100*x/(units-w))+'% '+(100*y/(units-h))+'%',
    backgroundRepeat:'no-repeat', aspectRatio:w+' / '+h
  }
}

const glyphs:Record<string,Cut>={
  Inicio:[44,52,184,184], Crono:[285,45,198,198], Ligas:[538,52,186,186],
  Garaje:[38,283,195,195], Modos:[276,278,216,216], regalo:[539,294,186,186],
  dinero:[51,549,170,170], cartas:[290,540,188,188], taller:[536,533,192,192]
}
function Icon({name, extra=''}:{name:string,extra?:string}){
  return <span className={'prl-icon '+extra} style={sprite(2,glyphs[name],768)} aria-hidden="true"/>
}
const tabs=['Inicio','Crono','Ligas','Garaje','Modos']
type Page = 'inicio' | 'premio' | 'estudio' | 'ficha' | 'estreno'
type Layer = 'Regalo' | 'Crono' | 'Ligas' | 'Garaje' | 'Modos' | 'Cartas' | 'Detalle'
const details:Record<Layer,{icon:string,title:string,copy:string,action:string}>={
  Regalo:{icon:'regalo',title:'Regalo diario',copy:'Hoy te esperan 80 créditos para el garaje.',action:'Recoger 80 CR'},
  Crono:{icon:'Crono',title:'Contrarreloj',copy:'Completa tu primera vuelta en Curvas del Puerto para guardar un tiempo y correr contra tu fantasma.',action:'Ir al circuito'},
  Ligas:{icon:'Ligas',title:'Liga Club',copy:'Tu liga actual. Termina una vuelta en Curvas del Puerto para ganar las dos últimas cartas del Cooper.',action:'Ir al circuito'},
  Garaje:{icon:'Garaje',title:'Borough Cooper',copy:'Tienes 8 de 10 cartas. Termina la vuelta de Club para conseguir las dos que faltan.',action:'Volver a Club'},
  Modos:{icon:'Modos',title:'Carrera de Club',copy:'Empieza con una vuelta en el puerto. Después podrás mejorar tu tiempo en Crono.',action:'Ir a Club'},
  Cartas:{icon:'cartas',title:'A dos cartas',copy:'Completa una vuelta en Curvas del Puerto. Con las diez cartas desbloqueas el Borough Cooper.',action:'Entendido'},
  Detalle:{icon:'taller',title:'Borough Cooper',copy:'Dorsal 10 · Serie Club',action:'Volver al estudio'},
}
type ActionProps={label:string; onClick:()=>void; disabled?:boolean; flag?:boolean}
function Action({label,onClick,disabled=false,flag=false}:ActionProps){
  return <button type="button" className="cta" disabled={disabled} onClick={onClick}>
    <span className="skin" aria-hidden="true">
      <i style={sprite(0,[flag?542:42,795,81,82])}/>
      <i style={sprite(0,[132,795,8,82])}/>
      <i style={sprite(0,[373,795,85,82])}/>
    </span>
    <span className="cta-label">{label}</span>
  </button>
}
function Credits({claimed}:{claimed:boolean}){
  return <span className="credits"><Icon name="dinero"/><span key={Number(claimed)}>{claimed?760:680} CR</span></span>
}
function Burst(){
  const host=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const c=host.current
    if(!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const launch=confetti.create(c,{resize:true,disableForReducedMotion:true})
    const timer=window.setTimeout(()=>{
      for (const side of [0,1]) launch({particleCount:52,spread:63,angle:side?119:61,gravity:0.95,
        startVelocity:32,decay:0.958,ticks:132,scalar:0.73,origin:{x:side?1.03:-.03,y:0.62},
        colors:side?['#ff1f86','#feeaf1','#ffe62b']:['#11f9fd','#fbffb7','#37ccc6']})
    },100)
    return ()=>{window.clearTimeout(timer);launch.reset()}
  },[])
  return <canvas className="burst" ref={host} aria-hidden="true"/>
}

export default function Prototype() {
  const start = new URLSearchParams(window.location.search).get('paso')
  const initial:Page=start==='premio'||start==='estudio' ? start : 'inicio'
  const [page,setPage]=useState<Page>(initial)
  const [layer,setLayer]=useState<Layer|null>(null)
  const [claimed,setClaimed]=useState(false)
  const [opened,setOpened]=useState(initial==='estudio')
  const [equipped,setEquipped]=useState(false)
  const [busy,setBusy]=useState(false)
  const [fromGarage,setFromGarage]=useState(false)
  const [repeatReveal,setRepeatReveal]=useState(false)
  const [collecting,setCollecting]=useState(false)
  const keyboard=useKeyboard()
  const delays=useRef<number[]>([])
  const game=useRef<HTMLDivElement>(null)
  const prev=useRef<HTMLElement|null>(null)
  function after(ms:number, fn:()=>void){
    delays.current.push(window.setTimeout(fn,ms))
  }
  useEffect(()=>{
    art.forEach(src=>{const img=new Image();img.src=src})
    return ()=>delays.current.forEach(window.clearTimeout.bind(window))
  },[])
  function go(next:Page){
    keyboard.hide()
    setLayer(null)
    setPage(next)
    requestAnimationFrame(()=>game.current?.querySelector<HTMLElement>('.scene')?.focus({preventScroll:true}))
  }
  function show(overlay:Layer){
    keyboard.hide()
    prev.current=document.activeElement as HTMLElement
    setLayer(overlay)
    requestAnimationFrame(()=>game.current?.querySelector<HTMLElement>('.overlay .cta')?.focus({preventScroll:true}))
  }
  function close(){
    setLayer(null)
    requestAnimationFrame(()=>prev.current?.focus({preventScroll:true}))
  }
  function run(){
    if(busy) return
    if(opened) {setFromGarage(false);go('estudio');return}
    setBusy(true)
    after(matchMedia('(prefers-reduced-motion: reduce)').matches?300:1350,()=>{
      setBusy(false)
      setFromGarage(false)
      go('premio')
    })
  }
  function unbox(){
    if(busy) return
    setBusy(true)
    after(matchMedia('(prefers-reduced-motion: reduce)').matches?0:270,()=>{
      setBusy(false)
      setOpened(true)
      go('estudio')
    })
  }
  function equip(){
    setEquipped(true)
    go('estreno')
  }
  function replay(){
    setEquipped(false)
    setOpened(false)
    setFromGarage(false)
    setRepeatReveal(false)
    go('inicio')
  }
  function onTab(name:string){
    if(name==='Inicio'){if(page==='estreno')go('inicio');return}
    if(name==='Garaje' && opened){setFromGarage(true);go('ficha');return}
    show(name as Layer)
  }
  function onLayerAction(){
    if(layer==='Regalo'&&!claimed){
      setCollecting(true)
      after(700,()=>{setClaimed(true);setCollecting(false)})
    }
    close()
  }
  function back(){
    if(layer){close();return}
    if(page==='ficha'&&!fromGarage){setRepeatReveal(true);go('estudio');return}
    if(page==='premio'){setOpened(true);setRepeatReveal(false)}
    go('inicio')
  }
  const pack=page==='premio', garage=page==='ficha', win=page==='estreno'
  const isHome=page==='inicio'||win
  const info=layer?details[layer]:null
  const label=win?'Listo para correr':page==='inicio'?'Inicio':pack?'Premio de Club':garage?'Garaje':'Coche desbloqueado'
  return <div className="prl" ref={game} onKeyDown={e=>{
      if(e.key==='Escape'&&!busy){e.preventDefault();back()}
    if(layer && e.key==='Tab'){
      const first=game.current?.querySelector<HTMLButtonElement>('.overlay .exit')
      const last=game.current?.querySelector<HTMLButtonElement>('.overlay .cta')
      if(e.shiftKey && document.activeElement===first){e.preventDefault();last?.focus({preventScroll:true})}
      else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus({preventScroll:true})}
    }
    }}>
    <main className={'scene '+page+(busy?' busy':'')} key={page} tabIndex={-1}
      aria-label={label} inert={!!layer}>
      {isHome ? <>
        <div className="harbour" role="img" aria-label="Borough Cooper rojo de rally en el puerto de noche, con reflejos en el asfalto mojado." style={sprite(0,[27,251,446,452])}/>
        <header className="topline">
          <span className="brand" style={sprite(0,[41,53,118,64])} role="img" aria-label="PRL"/>
          <Credits claimed={claimed}/>
          <button className={'gift '+(claimed?'claimed':'')} disabled={busy||collecting} onClick={()=>show('Regalo')} aria-label={claimed?'Regalo diario recogido':'Regalo diario'}>
            <Icon name="regalo"/>{claimed&&<CheckIcon/>}
          </button>
        </header>
        <div className="event">
          <h1>Curvas del Puerto</h1>
          <p>Liga Club <span>·</span> 1 vuelta</p>
        </div>
        <footer className="lower">
          {!opened ?
          <button className="goal" onClick={()=>show('Cartas')} disabled={busy} aria-label={busy?'Borough Cooper, 10 de 10 cartas. Coche conseguido':'Borough Cooper, 8 de 10 cartas. Gana 2 cartas en esta carrera'}>
            <Icon name="cartas"/>
            <span className="stats">
              <span className="stat"><strong>Borough Cooper</strong><b>{busy?'¡Meta!':'+2 cartas'}</b></span>
              <span className="meter"><span className="rail"><span/></span><span aria-live="polite">{busy?'10/10':'8/10'}</span></span>
            </span>
          </button>:
          <div className="goal equipped"><Icon name={equipped?'Garaje':'Ligas'}/><span className="stats">
            <b>{equipped?'Coche equipado':'Coche desbloqueado'}</b><strong>Borough Cooper</strong></span><CheckIcon/></div>}
          <Action label={busy?'¡2 cartas ganadas!':win?'Repetir demo':opened?'Ver coche':'Correr gratis'}
            flag={win} onClick={win?replay:run} disabled={busy}/>
          <nav aria-label="Secciones">{tabs.map(name=>
            <button aria-current={name==='Inicio'?'page':undefined} key={name} disabled={busy} onClick={()=>onTab(name)}>
              <Icon name={name}/>{name}
            </button>)}</nav>
        </footer>
        {busy&&<span className="flycards"><Icon name="cartas"/></span>}
        {collecting&&<div className="coinflight">{[0,1,2,3,4].map(i=><Icon key={i} name="dinero"/>)}</div>}
      </>:<>
        <div className="luminaire" aria-hidden="true" style={sprite(1,[552,5,374,146])}/>
        <button type="button" className="exit" disabled={busy} onClick={back} aria-label={garage?'Cerrar garaje':'Volver al inicio'}><Cross2Icon/></button>
        <header className="prize-title">
          <p>{pack?'¡Colección completa!':garage?'Mi garaje':'¡Coche desbloqueado!'}</p>
          <h1>Borough Cooper</h1>
        </header>
        {pack?
          <button aria-label="Sacar el coche del blíster" className="blister" style={sprite(1,[502,248,496,438])} disabled={busy} onClick={unbox}/>:
          <div role="img" aria-label="Borough Cooper rojo con dorsal 10 sobre la plataforma del estudio" className="studio" style={sprite(0,[527,311,446,343])}/>}
        <footer className="prize-controls">
          {pack?<div className="complete"><Icon name="cartas"/>10/10 cartas</div>:
          garage?<div className="car-data">Serie Club <span>·</span> Dorsal 10</div>:
          <button className="inspect" onClick={()=>show('Detalle')}><MagnifyingGlassIcon/>Ver detalle</button>}
          <Action label={pack?'Abrir premio':equipped?'Volver a Club':'Estrenar en Club'} flag={!pack} disabled={busy} onClick={pack?unbox:equip}/>
          {pack?<button className="quiet" onClick={back} disabled={busy}>Guardar en garaje</button>:
            garage?<button className="quiet" onClick={back}>{fromGarage?'Ir a inicio':'Volver al estudio'}</button>:
            <button className="garage-link" onClick={()=>{setFromGarage(false);go('ficha')}}><Icon name="taller"/>Ver en garaje</button>}
        </footer>
        {page==='estudio'&&!repeatReveal&&<Burst/>}
      </>}
    </main>
    {info&&layer&&<div className="overlay" role="dialog" aria-modal="true" aria-labelledby="layer-heading" onClick={close}>
      <section className="brief" onClick={e=>e.stopPropagation()}>
        <button className="exit" onClick={close} aria-label="Cerrar"><Cross2Icon/></button>
        {layer==='Detalle'?<div className="macro" role="img" aria-label="Detalle de los faros y la parrilla" style={sprite(0,[555,423,266,216])}/>:<Icon name={info.icon}/>}
        <h2 id="layer-heading">{info.title}</h2>
        <p>{layer==='Regalo'&&claimed?'Ya has recogido los 80 créditos de hoy.':opened&&layer==='Ligas'?'Tu liga actual. Ya has conseguido el Borough Cooper de Club.':opened&&layer==='Crono'?'Mejora tu mejor vuelta en Curvas del Puerto.':info.copy}</p>
        <Action label={layer==='Regalo'&&claimed?'Volver':info.action} onClick={onLayerAction}/>
      </section>
    </div>}
  </div>
}
