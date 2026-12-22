import * as T from 'three'
import {paintTeam} from '../../src/team-art.js'
import {rivalTeam} from '../../src/rival-identity.js'
import {studioCatalog} from '../p2/cars.js'
import {curva} from './fantasma.js'
import {lectura,anticipacion,PODIO,FIRMA,FIN_GALA} from './llegada.js'

const rango=['/assets/prl/ranks/24-oro-3.webp','/assets/prl/ranks/28-profesional-1.webp',
             '/assets/prl/ranks/21-plata-3.webp','/assets/prl/ranks/26-platino-2.webp']
const equipo={name:'Tramuntana',primary:'#e21933',secondary:'#06224e',band:'#029fee',symbol:'Águila'}
const nombres=Object.fromEntries(studioCatalog.map(m=>[m.id,m.name]))
export function identidad(e,c,key){
  const estreno=['debut','revancha'].includes(e.id)
  const [nombre,id,insignia]={
    yo:[c.piloto,'c992',0],rival:[estreno?'NOVA.7':'VOLT',e.id==='revancha'?'c992':'apex',1],
    tercero:['MIKA','p1',2],cuarto:['RÍO','c992',3]
  }[key]
  const alias=key==='yo'?c.alias|| (nombre==='MIQUEL'?'Miquel':nombre):({MIKA:'Mika',RÍO:'Río'})[nombre]||nombre
  return {nombre,alias,id,modelo:nombres[id],equipo:key==='yo'?equipo:rivalTeam(insignia===2?'Mika':insignia===3?'Río':nombre),insignia}
}

// Los rótulos siguen el corte del piloto, sin inundar la primera fila de etiquetas.
export function grafismos(e,t,c){
  if(c.led||c.rotulos===false)return []
  const fichas=[]
  function mostrar(key,etiqueta,desde,hasta,pos=0,podio=false){
    const a=curva(desde,desde+.24,t)*(1-curva(hasta-.21,hasta,t))
    if(a>0)fichas.push({...identidad(e,c,key),etiqueta,pos,podio,a})
  }
  if(c.final){
    const r=lectura(e,c)
    if(r.podio&&t>=PODIO){
      for(const i of [0,1,2])mostrar(r.orden[i],(i+1)+'º',PODIO+1.78+i*.11,FIN_GALA+.33,[0,-1,1][i],true)
    }else if(t>=FIRMA){
      const foco=e.id==='duelo'&&c.otro?'rival':'yo'
      mostrar(foco,e.coches===1?'PILOTO':foco==='rival'?'P1':'P'+r.puesto,FIRMA+.08,PODIO,-1)
    }
  }else{
    const limite=e.duracion-anticipacion-.1
    const pase=(k,v,a,b,pos)=>mostrar(k,v,a,Math.min(b,limite),pos)
    if(e.id==='fantasma')pase('yo','TÚ',5.4,7.62,1)
    else if(e.id==='duelo'||e.id==='debut'){
      pase('rival','RIVAL',0,2.35,1)
      pase('yo','TÚ',2.35,4.7,-1)
    }else if(e.id==='revancha'){
      pase('yo','TÚ',0,2.3,-1)
      pase('rival','RIVAL',4.1,limite,1)
    }else if(e.id==='intervalos'){
      pase('rival','TURNO 02',0,2.1,-1)
      pase('yo','TURNO 03',2.1,4.9,-1)
    }else if(e.id==='manga'){
      pase('yo','TÚ',.15,2.84,-1)
      pase('rival','LÍDER',2.97,5.4,1)
    }else if(e.coches>1){
      const desde=e.id==='final'?5.1:e.id==='parrilla'?2.7:.21
      pase('rival',e.id==='final'?'ASPIRANTE':'RIVAL',desde,desde+3.33,-1)
      pase('yo','TÚ',desde+.12,desde+3.44,1)
    }else pase('yo','TÚ',.16,3.08,-1)
  }
  return fichas
}

// Cámara ortográfica en el mismo lienzo para que el MP4 conserve la realización.
// Solo se rasteriza una cartela si cambia la identidad.
export function rotulos(){
  const galones=rango.map(url=>{const img=new Image();img.src=url;return img})
  const escena=new T.Scene(),cam=new T.OrthographicCamera(0,1600,900,0,.01,3)
  cam.position.z=1
  const slots=[0,1,2].map(()=>{
    const lienzo=document.createElement('canvas')
    lienzo.width=1100;lienzo.height=272
    const tex=new T.CanvasTexture(lienzo)
    tex.colorSpace=T.SRGBColorSpace
    const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,toneMapped:false}))
    escena.add(m)
    return {m,g:lienzo.getContext('2d'),tex}
  })
  function pintar(g,p,insignia,compacto,vertical){
    g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,550,136)
    g.save()
    if(p.podio){
      g.textAlign='center'
      g.shadowColor='#000916';g.shadowBlur=13;g.shadowOffsetY=4
      g.fillStyle=p.pos===0?'#ffdf8e':'#ffffff'
      g.font=vertical?'italic 800 80px Parrilla':'italic 800 66px Parrilla'
      g.fillText(p.etiqueta+' '+p.alias,275,67,491)
      g.font=vertical?'500 48px Piloto':'500 38px Piloto';g.fillStyle='#deebff'
      g.fillText(p.modelo,275,117,488)
      g.restore()
      return
    }
    g.beginPath();g.moveTo(24,5);g.lineTo(548,5);g.lineTo(521,131);g.lineTo(0,131);g.closePath();g.clip()
    const tinta=p.insignia===0?'#ff2645':'#16aaff'
    g.fillStyle='#041022f5';g.fillRect(0,0,550,136)
    g.save()
    g.beginPath();g.moveTo(0,0);g.lineTo(153,0);g.lineTo(125,136);g.lineTo(0,136);g.clip()
    paintTeam(g,p.equipo,10,1,135,true,68)
    g.restore()
    g.fillStyle=tinta;g.fillRect(0,126,550,6)
    g.fillStyle='#ffffff';g.font=compacto?'italic 800 63px Parrilla':'italic 800 56px Parrilla'
    g.fillText(p.nombre.toUpperCase(),161,65,226)
    g.fillStyle='#ceebff';g.font=compacto?'italic 800 42px Parrilla':'500 31px Piloto';g.fillText(p.modelo,151,110,239)
    g.fillStyle='#fff';g.font='italic 800 37px Parrilla'
    g.fillText(p.etiqueta,398,75,55)
    if(insignia.complete&&insignia.naturalWidth)g.drawImage(insignia,451,25,78,78)
    g.restore()
  }
  return (renderer,e,t,c)=>{
    const lista=grafismos(e,t,c)
    if(!lista.length)return
    const compacto=renderer.domElement.clientWidth<670
    for(const [i,slot] of slots.entries()){
      const p=lista[i],{m,g,tex}=slot
      m.visible=!!p
      if(!p)continue
      const img=galones[p.insignia],clave=p.nombre+p.alias+p.modelo+p.etiqueta+img.naturalWidth+compacto+c.vertical
      if(clave!==slot.clave){pintar(g,p,img,compacto,c.vertical);tex.needsUpdate=true;slot.clave=clave}
      if(c.vertical){
        // La proyección ortográfica aquí está en unidades de diseño. El eje
        // vertical se corrige para conservar la proporción física del texto.
        const centro=p.podio&&!p.pos
        const ancho=p.podio?centro?583:528:lista.length>1?755:1100
        const x=800+(p.podio?p.pos*512:lista.length>1?p.pos*386:0)
        const y=p.podio?(centro?566:p.pos<0?517:491):(lista.length>1?139:147)
        m.scale.set(ancho,ancho*136/550*c.aspecto*900/1600,1)
        m.position.set(x,y-14*(1-p.a),0)
        m.material.opacity=p.a
        continue
      }
      const ancho=p.podio?(compacto?518:489):compacto?720:575
      const x=p.podio?800+p.pos*465:p.pos===1?1550-ancho/2:50+ancho/2
      m.scale.set(ancho,ancho*(compacto&&p.podio?.29:136/550),1)
      m.position.set(x,p.podio?99-23*(1-p.a):(compacto?112:111)-54*(1-p.a),0)
      m.material.opacity=p.a
    }
    renderer.autoClear=false
    renderer.render(escena,cam)
    renderer.autoClear=true
  }
}
