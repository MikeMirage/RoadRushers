// Isolated Silver S15 study, no changes to production batching or save data.
import * as T from 'three'
import {buildCar} from './cars.js'
import {seatedPilot,pedalBox,seatInsert} from './pilot-fit.js'
import {cockpitGeometry} from '../../src/garage-cutaway.js'

function cut(mesh,polygons){
  const c=document.createElement('canvas')
  c.width=c.height=1024
  const ctx=c.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,1024,1024)
  ctx.fillStyle='black'
  for(const path of polygons){
    ctx.beginPath()
    for(const [x,y] of path)ctx.lineTo(x*1024,(1-y)*1024)
    ctx.closePath();ctx.fill()
  }
  mesh.material=mesh.material.clone()
  mesh.material.alphaMap=new T.CanvasTexture(c)
  mesh.material.alphaTest=.5
  mesh.material.side=T.DoubleSide
}
export function pilotStudy(){
  const car=buildCar('s15',{batch:false}),{body,cockpit:c}=car
  const pilot=seatedPilot(c)
  const cabin=new T.Group()
  cabin.add(seatInsert(c),pedalBox(pilot,c),pilot.root,new T.Mesh(cockpitGeometry(c),new T.MeshStandardMaterial({vertexColors:true,roughness:.56})))
  const panes=[]
  const box=(l,r,b,t)=>[[l,b],[r,b],[r,t],[l,t]]
  const windows=[[[.154,.285],[.203,.542],[.27,.766],[.348,.858],[.371,.86],[.384,.216]],
    [[.419,.208],[.428,.869],[.871,.861],[.952,.191]]]
  body.traverse(o=>{
    if(!o.isMesh)return
    const name=o.name
    if(name==='Montantes'||name==='Ventanilla'&&o.material.name==='Cerco')cut(o,windows)
    if(name==='Marco frontal'||name==='Junta'){
      const front=o.geometry.attributes.position.getZ(0)>0
      const gasket=name==='Junta'
      const half=(front?.935:.879)*.5/(gasket?(front?.973:.917):1)
      const v=x=>gasket?(x-.082)/.893:x
      cut(o,[box(.5-half,.5+half,v(.132),v(front?.676:.917))])
    }
    if(name==='Cubierta'){
      const p=o.geometry.attributes.position
      const uv=o.geometry.attributes.uv
      for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/3,.5+p.getZ(i)/6)
      cut(o,[box(.5-.68/3,.5+.68/3,.5-1.17/6,.5+.62/6)])
    }
    if(['Ventanilla','Parabrisas','Luneta'].includes(name)&&o.material.name==='Cristal'){
      o.material=o.material.clone()
      o.material.transparent=true;o.material.depthWrite=false
      o.material.color.setHex(0x6885a6)
      o.material.roughness=.17
      panes.push(o)
    }
  })
  // Temporary liners cover the painted inside of the deck in this study.
  const lining=new T.MeshStandardMaterial({color:0x151a29,roughness:.89})
  function panel(x,y,z,w,h,d){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),lining)
    o.position.set(x,y,z)
    body.add(o)
  }
  for(const s of [-1,1])panel(s*.701,.674,-.26,.056,.525,1.79)
  panel(0,.698,-.82,1.4,.53,.085)
  panel(0,.954,-1.15,1.39,.043,.66)
  panel(0,.621,.557,1.39,.46,.075)
  body.add(cabin)
  return {car,cabin,panes,pilot}
}
