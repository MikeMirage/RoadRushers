import * as T from 'three'
import {eventJets} from '../../src/rally-jets.js'
import {halo,mancha} from './pista.js'
import {curva} from './fantasma.js'
import {gala} from './gala.js'
import {enPista,FIRMA,PODIO,CRUCE,rodaje} from './llegada.js'

// Seis bocas de color y cuatro pares de fuentes. Se rigen por la edad del
// primer cruce, no por el corte al jugador. El podio tiene su propio aplauso.
export function celebracion(scene,mapa){
  const derrape=huellas(scene,mapa)
  const root=new T.Group(),podium=gala(scene,mapa)
  scene.add(root)
  const ports=[-3.2,.4,4.5,9.2].flatMap((z,i)=>[-1,1].map(s=>({s,i,x:s*5.62,y:.14,z})))
  const luces=ports.map(p=>{
    const fuego=halo(mapa,'#ffbc54',2.48,1)
    fuego.position.set(p.x,.4,p.z);root.add(fuego)
    return [fuego,mancha(mapa,root,p.x,.047,p.z,5,6,'#ff9642',.68)]
  })
  const chorros=eventJets(root,ports,(grupo,color)=>{
    const foco=halo(mapa,color,1.4)
    grupo.add(foco);return foco
  })
  const lluvia=new T.InstancedMesh(new T.BoxGeometry(.026,.16,.024),
    new T.MeshBasicMaterial({color:'#fff2bd',transparent:true,opacity:.91,depthWrite:false,blending:T.AdditiveBlending}),432)
  lluvia.frustumCulled=false;root.add(lluvia)
  const matriz=new T.Object3D()
  return (e,t,c,r,coches,poner)=>{
    derrape(e,t,c,r,coches.yo.coche)
    const premiacion=r?.podio&&t>=PODIO&&!c.led
    podium(e,premiacion?t-PODIO:-1,r,coches,poner,c)
    // El mismo banco y la misma secuencia de cuatro bengalas del rally.
    const arranque=!c.final&&(e.coches>1||['corte','pole'].includes(e.id))
    root.position.z=arranque?7.6:0
    if(premiacion||c.led){root.visible=false;return}
    if(arranque){
      root.visible=enPista(e,t,c)
      lluvia.visible=false
      for(const par of luces)for(const m of par)m.visible=false
      if(root.visible)chorros(Math.max(0,e.duracion-t),t>=e.duracion?t-e.duracion:-1,-1,16)
      return
    }
    lluvia.visible=true
    const edad=r?.edad??-1
    root.visible=!!r?.fiesta&&edad>=0&&t<FIRMA
    if(!root.visible)return
    const fase=edad<2.5?edad:.78+(edad-2.5)%1.72
    chorros(0,-1,fase)
    for(const [j,par] of luces.entries()){
      const k=fase-.075-.36*ports[j].i
      for(const m of par){m.visible=true;m.material.opacity=k<0?0:.95*Math.exp(-2.88*k)}
    }
    for(let j=0;j<lluvia.count;j++){
      const p=ports[j%ports.length],a=.5+.5*Math.sin(81*j+.1),b=Math.cos(431*j),d=Math.cos(271*j+.12)
      const u=(edad-1.1-p.i*.28-.66*a)
      const s=u<0?-1:u%1.75
      const altura=6.56+.6*d-2.58*s-3.71*s*s
      matriz.position.set(p.s*(5.22+b*.91-s*(1.5+d)),altura,p.z+(a-.5)*4)
      matriz.rotation.z=-p.s*(.21+.16*d)
      const brillo=curva(0,.14,s)*curva(0,1.1,altura)*(.7+.37*b)
      matriz.scale.set(brillo,brillo*(.68+s*.86),brillo)
      matriz.updateMatrix();lluvia.setMatrixAt(j,matriz.matrix)
    }
    lluvia.instanceMatrix.needsUpdate=true
  }
}

// Se reconstruyen las dos rodadas a partir de los centros de los neumáticos.
// La distancia recorrida fija el punto de emisión, incluso al rebobinar.
function huellas(scene,mapa){
  const grupo=new T.Group()
  scene.add(grupo)
  const n=50
  const trazo=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:'#050916',transparent:true,opacity:.58,depthWrite:false}),n*2)
  trazo.frustumCulled=false;grupo.add(trazo)
  const humo=Array.from({length:34},()=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:mapa,depthWrite:false,transparent:true,color:0xd9e6ff}))
    grupo.add(s)
    return s
  })
  const m=new T.Object3D(),marcas=[]
  let clave
  return (e,t,c,r,coche)=>{
    grupo.visible=!!(r?.derrapa&&t>CRUCE+.44&&t<FIRMA&&!c.led)
    if(!grupo.visible)return
    if(e.id!==clave){
      clave=e.id
      const {x,y,z}=coche.wheels.find(w=>!w.front).pivot.position
      for(let i=0;i<=n;i++){
        const tiempo=CRUCE+.44+i*1.35/n
        const a=rodaje(e,c,tiempo)
        const cos=Math.cos(a.yaw),sin=Math.sin(a.yaw)
        for(const lado of [-1,1]){
          const j=2*i+(lado+1)/2
          const p=marcas[j]={x:a.x+x*lado*cos+z*sin,z:a.z+z*cos-x*lado*sin,tiempo}
          if(i===0)continue
          const q=marcas[j-2],dx=p.x-q.x,dz=p.z-q.z
          m.position.set((p.x+q.x)/2,.019,(p.z+q.z)/2)
          m.rotation.y=Math.atan2(dx,dz)
          m.scale.set(.205,1,Math.hypot(dx,dz)+.018)
          m.updateMatrix()
          trazo.setMatrixAt(j-2,m.matrix)
        }
      }
      trazo.instanceMatrix.needsUpdate=true
    }
    trazo.count=2*Math.min(n,Math.floor(n*(t-CRUCE-.44)/1.35))
    for(const [i,s] of humo.entries()){
      const p=marcas[2*Math.floor(i/2*2.7)+9+i%2]
      const edad=t-p.tiempo,b=Math.cos(47*i)
      s.visible=edad>0&&edad<1.46
      if(!s.visible)continue
      s.position.set(p.x+edad*(.93+b*.64),.22+edad*(.79+.31*b),p.z+edad*(1.56-.7*b))
      s.scale.setScalar(.78+edad*(2.49+.71*b))
      s.material.opacity=.53*curva(0,.14,edad)*(1-curva(.18,1.46,edad))
    }
  }
}
