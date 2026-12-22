// Silver S15 in game, additional body styles in the study only. Cut the named panels before batching, rig after batching.
import * as T from 'three'
import {buildCar} from './cars.js'
import {drivingCabin} from './pilot-fit.js'

function cut(mesh,polygons){
  const c=document.createElement('canvas')
  c.width=c.height=1024
  const ctx=c.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,1024,1024)
  ctx.fillStyle='black'
  ctx.beginPath()
  for(const path of polygons){
    ctx.moveTo(path[0][0]*1024,(1-path[0][1])*1024)
    for(const [x,y] of path)ctx.lineTo(x*1024,(1-y)*1024)
    ctx.closePath()
  }
  ctx.fill()
  mesh.material=mesh.material.clone()
  mesh.material.alphaMap=new T.CanvasTexture(c)
  mesh.material.alphaTest=.5
  mesh.material.side=T.DoubleSide
}
export function openSilver({body,materials},layout=null){
  const masks=[],paint=[]
  const panes=[]
  const box=(l,r,b,t)=>[[l,b],[r,b],[r,t],[l,t]]
  const windows=layout?[]:[[[.154,.285],[.203,.542],[.27,.766],[.348,.858],[.371,.86],[.384,.216]],
    [[.419,.208],[.428,.869],[.871,.861],[.952,.191]]]
  // The pane and frame share the same UV domain on both sides.
  if(layout)body.traverse(o=>{
    if(o.name!=='Ventanilla'||o.material.name!=='Cristal')return
    const {index,attributes:{uv,position}}=o.geometry
    if(position.getX(0)<0)return
    for(let i=0;i<index.count;i+=3){
      windows.push([0,1,2].map(j=>{
        const n=index.getX(i+j)
        return [uv.getX(n),uv.getY(n)]
      }))
    }
  })
  body.traverse(o=>{
    if(!o.isMesh)return
    const name=o.name,base=o.material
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
      const uv=o.geometry.attributes.uv.clone()
      o.geometry.setAttribute('uv1',uv)
      for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/3,.5+p.getZ(i)/6)
      const w=layout?layout.windows.left[0]-.07:.68
      const rear=layout?layout.windows.rear[2]+.16:-1.17
      const front=layout?layout.windows.front[2]-.09:.62
      cut(o,[box(.5-w/3,.5+w/3,.5+rear/6,.5+front/6)])
      o.material.alphaMap.channel=1
    }
    if(base!==o.material){
      masks.push(o.material)
      if(base===materials.Esmalte)paint.push(o.material)
    }
    if(['Ventanilla','Parabrisas','Luneta'].includes(name)&&o.material.name==='Cristal'){
      o.material=o.material.clone()
      o.material.transparent=true;o.material.depthWrite=false
      o.material.color.setHex(0x6885a6)
      o.material.roughness=.17;o.material.opacity=.42
      panes.push(o)
    }
  })
  return {panes,masks,paint}
}

export function mountDriver(car,{panes,masks,paint}){
  const {body}=car,rig=drivingCabin(car.cockpit),{cabin,pilot}=rig
  const liners=new T.Group()
  body.add(liners)
  // Temporary liners cover the painted inside of the deck in this study.
  const lining=new T.MeshStandardMaterial({color:0x151a29,roughness:.89})
  function panel(x,y,z,w,h,d){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),lining)
    o.position.set(x,y,z)
    liners.add(o)
  }
  if(car.cockpit.study){
    const {driverSeat:[,y,z],windows:{left,front,rear},scale:k}=car.cockpit
    const w=left[0]-.05,base=y-.23*k,top=front[1]-.02
    const back=z-.43*k,nose=front[2]-.08
    for(const s of [-1,1])panel(s*w,(base+top)/2,(rear[2]+nose)/2,.056,top-base,nose-rear[2])
    panel(0,(base+top)/2,back,2*w,top-base,.06)
    panel(0,top,(back+rear[2])/2,2*w,.04,back-rear[2])
    panel(0,(base+top)/2,nose,2*w,top-base,.05)
  }else{
    for(const s of [-1,1])panel(s*.701,.674,-.26,.056,.525,1.79)
    panel(0,.698,-.82,1.4,.53,.085)
    panel(0,.954,-1.15,1.39,.043,.66)
    panel(0,.621,.557,1.39,.46,.075)
  }
  body.add(cabin)
  function syncPaint(){
    const base=car.materials.Esmalte
    for(const panel of paint){
      panel.color.copy(base.color)
      panel.map=base.map
      panel.onBeforeCompile=base.onBeforeCompile
      panel.customProgramCacheKey=base.customProgramCacheKey
      panel.needsUpdate=true
    }
  }
  syncPaint()
  function dispose(){
    pilot.dispose()
    for(const mat of masks){mat.alphaMap.dispose();mat.dispose()}
    for(const pane of panes)pane.material.dispose()
    const owned=new Set([lining])
    cabin.traverse(o=>{if(o.isMesh)owned.add(o.material)})
    for(const mat of owned)mat.dispose()
  }
  return {...rig,car,panes,syncPaint,dispose}
}

export const studyIds=['s15','b95','stelva','cuneo','titan']

export function studyLayout(id,layout){
  if(id==='s15')return layout
  // Keep the windscreen rim fixed. Translate the front row and its controls
  // together, with the lever closer to the driver in the two widest cabins.
  const c={...layout,study:true}
  const dy=id==='titan'?.165:id==='cuneo'?-.032:0
  const dz=id==='cuneo'?-.11:id==='titan'?-.14:0
  for(const key of ['driverSeat','passengerSeat','head','eyes','steeringWheel','dashboard','shifter']){
    const [x,y,z]=layout[key]
    c[key]=[x,y+dy,z+dz]
  }
  c.shifter[0]=Math.max(0,c.driverSeat[0]-.302*c.scale)
  return c
}

export function pilotStudy(id='s15'){
  if(!studyIds.includes(id))throw new Error('Unsupported pilot study model')
  const car=buildCar(id,{batch:false})
  car.cockpit=studyLayout(id,car.cockpit)
  return mountDriver(car,openSilver(car,car.cockpit.study?car.cockpit:null))
}
