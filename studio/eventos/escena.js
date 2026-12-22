import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {buildCar} from '../p2/cars.js'
import {construirPista,halo,mancha} from './pista.js'
import {construirFantasma} from './voxeles.js'
import {bloqueo,curva} from './fantasma.js'
import {camara} from './planos.js'
import {FIRMA,PODIO,rodaje,avanceSalida} from './llegada.js'
import {celebracion} from './celebracion.js'
import {rotulos} from './rotulos.js'

function modelo(id,color,mapa){
  const coche=buildCar(id,{service:false})
  const {root,materials:m}=coche
  m.Esmalte.color.set(color);m.Esmalte.roughness=.245;m.Esmalte.metalness=.41
  m.Cristal.roughness=.14;m.Cristal.color.set('#445984');m.Cristal.metalness=.63
  m.Llantas.color.set('#a7b6cd');m.Llantas.metalness=.6
  m.Faros.emissive.set('#a7ddff')
  m.Faros.emissiveIntensity=2.65
  const grupo=new T.Group()
  grupo.add(root)
  mancha(mapa,grupo,0,.018,0,4.4,7.3,'#000000',.99,false)
  mancha(mapa,grupo,0,.02,0,3,6.5,'#000003',.93,false)
  for(const s of [-1,1]){
    const gt=id==='c992',x=gt?.655:.72
    for(const eje of [coche.opt.front,coche.opt.rear])
      mancha(mapa,grupo,s*coche.opt.axle,.026,eje,.95,1.54,'#010009',.97,false)
    const b=halo(mapa,'#aee4ff',.98,.53)
    b.position.set(s*x,gt?.642:.664,gt?1.98:1.99)
    grupo.add(b)
    mancha(mapa,grupo,s*.9,.025,3.65,2.4,5.41,'#b4dcff',.31)
    mancha(mapa,grupo,s*.8,.015,-2.42,1.72,2.76,'#ff1426',.48)
  }
  return {grupo,coche}
}
function colocar(modelo,x,z,angulo=0,apoyo=0){
  const {grupo,coche}=modelo
  grupo.scale.setScalar(1);grupo.visible=true;grupo.position.set(x,0,z);grupo.rotation.y=angulo
  coche.body.rotation.set(apoyo,0,0)
  for(const w of coche.wheels){w.spin.rotation.x=z/w.radius;w.pivot.rotation.y=0}
}
// Las filas del fondo reutilizan la carrocería con un único material por coche.
function grupoFondo(scene,coche){
  coche.updateMatrixWorld(true)
  const partes=[],pintura=[]
  coche.traverse(o=>{
    if(!o.isMesh||!o.visible)return
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    for(const k in g.attributes)if(!['normal','position'].includes(k))g.deleteAttribute(k)
    g.applyMatrix4(o.matrixWorld)
    const col=o.material.color.clone()
    if(o.material.name==='Faros')col.set('#efffff')
    if(o.material.name==='Esmalte'){pintura.push(g);return}
    const c=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<c.length;i+=3)col.toArray(c,i)
    g.setAttribute('color',new T.BufferAttribute(c,3));partes.push(g)
  })
  const mate=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
  const base=mergeGeometries(partes),chapa=mergeGeometries(pintura)
  const tonos=['#ffa01a','#20d9d0','#f5fdff','#cc4646','#7447fa','#315ebf','#f49ad2']
  return Array.from({length:14},(_,i)=>{
    const g=new T.Group()
    g.add(new T.Mesh(base,mate),new T.Mesh(chapa,new T.MeshStandardMaterial({color:tonos[i%7],roughness:.38,side:T.DoubleSide})))
    scene.add(g)
    return g
  })
}
export function estudio(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,16/9,.065,210)
  const pista=construirPista(scene,renderer)
  const circuito=scene.children.filter(o=>!o.isLight),niebla=scene.fog
  const piloto=modelo('c992','#f12c18',pista.mapa)
  const rival=modelo('apex','#0875ff',pista.mapa)
  const gemelo=modelo('c992','#1764ff',pista.mapa)
  const fantasma=construirFantasma(piloto.coche.root)
  const luz=mancha(pista.mapa,fantasma.root,0,.016,0,4.22,6.82,'#0cd7ff',.6)
  const filas=grupoFondo(scene,rival.coche.root)
  const ceremonia=celebracion(scene,pista.mapa),cartelas=rotulos()
  const coches={yo:piloto,rival,cuarto:gemelo,tercero:modelo('p1','#ffad0c',pista.mapa)}
  scene.add(coches.tercero.grupo)
  scene.add(piloto.grupo,rival.grupo,gemelo.grupo,fantasma.root)
  function encuadre(e,t,config){
    const [x,y,z,mx,my,mz,fov]=camara(e,t,config)
    camera.position.set(x,y,z);camera.lookAt(mx,my,mz)
    camera.fov=config.vertical?fov:2*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,1.68/camera.aspect))*180/Math.PI
    camera.updateProjectionMatrix()
  }
  function dibujar(e,t,config){
    const {final,marca}=config
    const ancho=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio))
    const alto=Math.round(canvas.clientHeight*Math.min(2,devicePixelRatio))
    if(ancho&&alto&&(canvas.width!==ancho||canvas.height!==alto)){
      renderer.setSize(ancho,alto,false)
      camera.aspect=ancho/alto
    }
    config={...config,aspecto:camera.aspect,vertical:camera.aspect<.95}
    encuadre(e,t,config)
    pista.actualizar(e,t,config)
    coches.tercero.grupo.visible=piloto.grupo.visible=rival.grupo.visible=gemelo.grupo.visible=fantasma.root.visible=false
    const segundo=e.id==='revancha'?gemelo:rival
    const ataque=avanceSalida(e,t)
    const esFantasma=e.id==='fantasma'
    const mostrarPar=e.coches>1||(esFantasma&&!!marca)

    for(const [i,fila] of filas.entries()){
      fila.visible=i<e.coches-2&&!final
      if(fila.visible)fila.position.set(i%2===0?1.68:-1.68,0,-(1+Math.floor(i/2))*6.25+ataque*.88)
    }
    const ponerFantasma=(x,z,avance)=>{
      fantasma.root.visible=true;fantasma.root.position.set(x,0,z)
      fantasma.actualizar(avance,piloto.coche.wheels,z);luz.material.opacity=.54*avance
    }
    const rodar=final?rodaje(e,config,t):null
    if(final){
      if(t<FIRMA){
        colocar(piloto,rodar.x,rodar.z,rodar.yaw,.048*rodar.freno)
        piloto.coche.body.rotation.z=rodar.balanceo
        for(const w of piloto.coche.wheels)if(w.front)w.pivot.rotation.y=rodar.direccion
        if(rodar.rival){
          if(esFantasma)ponerFantasma(-1.68,rodar.zRival,1)
          else colocar(segundo,-1.68,rodar.zRival)
        }
      }
    }else if(esFantasma){
      const b=bloqueo(t,!!marca)
      if(b.visible)ponerFantasma(-1.68,b.zFantasma+ataque*.96,b.avance)
      if(b.piloto)colocar(piloto,marca?1.68:0,b.zPiloto+ataque,0,.026*Math.sin(curva(6.97,7.77,t)*Math.PI))
    }else if(e.id==='intervalos'){
      if(t<2.1)colocar(rival,0,3+t*11)
      else colocar(piloto,0,-3*(1-curva(2.1,3.67,t))+ataque)
    }else if(e.id==='libre'){
      const u=curva(.9,3.6,t)
      colocar(piloto,2.65*(1-u),-2+2*u+ataque,-.27*(1-u))
    }else{
      colocar(piloto,mostrarPar?1.68:0,ataque)
      if(mostrarPar)colocar(segundo,-1.68,ataque*.92-(e.id==='debut'?.82*(1-curva(0,1.35,t)):0))
    }
    const gala=rodar?.podio&&t>=PODIO&&!config.led
    if(gala)for(const parte of circuito)parte.userData.oculta=parte.visible
    if(gala)for(const parte of circuito)parte.visible=false
    scene.fog=gala?null:niebla
    ceremonia(e,t,config,rodar,coches,colocar)
    renderer.render(scene,camera)
    if(gala)for(const parte of circuito)parte.visible=parte.userData.oculta
    cartelas(renderer,e,t,config)
  }
  return dibujar
}
