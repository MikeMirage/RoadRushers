import {driverUniform} from '../../src/team-liveries.js';
// Cut the named panels before batching. Mount the moving insert afterwards.
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {carreraWindowUV} from './carrera.js'
import {catalog,buildCar} from './cars.js'
import {drivingCabin} from './pilot-fit.js'

// One small atlas per player. UV0 remains available for paint and damage.
// UV1 lets the frames and deck with the same finish share a draw call.
function apertureAtlas(){
  const c=document.createElement('canvas'),cells=new Map(),layers=new Map()
  c.width=c.height=512
  const ctx=c.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,512,512)
  ctx.fillStyle='black'
  const atlas=new T.CanvasTexture(c)
  atlas.channel=1
  return (mesh,polygons,key=mesh.name)=>{
    const i=cells.get(key)??cells.size,x=(i%3)*170+2,y=Math.floor(i/3)*170+2
    if(!cells.has(key)){
      cells.set(key,i)
      ctx.beginPath()
      for(const path of polygons){
        ctx.moveTo(x+path[0][0]*166,y+(1-path[0][1])*166)
        for(const [u,v] of path)ctx.lineTo(x+u*166,y+(1-v)*166)
        ctx.closePath()
      }
      ctx.fill()
    }
    const g=mesh.geometry,uv=g.attributes.uv1??g.attributes.uv.clone()
    for(let j=0;j<uv.count;j++)uv.setXY(j,(x+uv.getX(j)*166)/512,1-(y+(1-uv.getY(j))*166)/512)
    g.setAttribute('uv1',uv)
    const base=mesh.material
    if(!layers.has(base)){
      const mat=base.clone()
      mat.alphaMap=atlas;mat.alphaTest=.5;mat.side=T.DoubleSide
      layers.set(base,mat)
    }
    mesh.material=layers.get(base)
  }
}

// The open cars already own seats and gauges. Preserve those meshes and turn
// the original steering assembly as one rigid object, including its spokes.
export function openControls(car){
  const {body,opt,cockpit:c}=car,id=opt.id
  const formula=!!opt.formula
  const tilt=({velo:.408,cyber:.58,speed56:.622,'sakura-na':.328,'sen-2':.328})[id]??0
  const k=formula?.81:1
  const grip=({velo:.148,cyber:.155,speed56:.158,spyder:.127,viper:.14,buggy:.14})[id]??.133
  const [x,y,z]=c.steeringWheel
  const wheel=new T.Group(),lever=new T.Group(),stock=new T.Group()
  wheel.position.set(x,y,z)
  wheel.rotation.x=tilt
  const knob=body.getObjectByName('Pomo')
  const shifter=knob?knob.getWorldPosition(new T.Vector3()).toArray():[x,y-.12,z]
  lever.position.fromArray(shifter);lever.position.y-=.088
  body.add(wheel,lever,stock)
  for(const mesh of [...body.children]){
    if(/^(Volante( de competición)?|Radio del? volante|Brazo de volante|Centro del volante|Cuadro de luces)$/.test(mesh.name))wheel.attach(mesh)
    if(/^(Pomo|Palanca de cambios)$/.test(mesh.name))lever.attach(mesh)
    if(formula&&/^(Casco integral|Franja de casco|Junta de visera|Visera de casco|Reflejo de visera|Pivote de visera|Hombrera)$/.test(mesh.name))stock.attach(mesh)
  }
  const seat=[...c.driverSeat]
  // Keep the seat fixed and telescope the column to suit the arm reach.
  if(formula){
    seat[1]=c.head[1]-.49*k
    seat[2]=-.067
  }
  const reach=seat[2]+(id==='buggy'||id==='viper'?.267:id==='spyder'?.321:.34)*k
  const wheelZ=Math.min(reach,z)
  if(z>reach+.012){
    const column=new T.Mesh(new T.CylinderGeometry(.022,.022,z-reach,8),car.materials.Grafito)
    column.rotation.x=Math.PI/2
    column.position.set(x,y,(z+reach)/2)
    body.add(column)
  }
  wheel.position.z=wheelZ
  const layout={...c,driverSeat:seat,steeringWheel:[x,y,wheelZ],shifter,scale:k,tilt,grip,
    rightHand:x<0,stick:.088,paddles:!knob}
  return {wheel,lever,stock,layout}
}

// Legacy workshop presets include .85 even when only the paint changed.
// The five explicit glass choices are .2, .4, .6, .8 and 1.
export function driverGlazing(glass,open,{glass:tint,glassOpacity}={}){
  if(!glass)return
  glass.color.set(!tint||tint==='#567681'||tint==='#91a0b7'?'#6885a6':tint)
  glass.opacity=Number.isFinite(glassOpacity)&&glassOpacity!==.85?
    Math.max(.2,Math.min(1,glassOpacity)):(open?.23:.36)
  const transparent=glass.opacity<1
  if(glass.transparent!==transparent)glass.needsUpdate=true
  glass.transparent=transparent
  glass.depthWrite=!transparent
  glass.forceSinglePass=true
}

export function prepareDriver(car,forFilm=false){
  const {body,materials}=car,layout=car.opt.id==='s15'?null:car.cockpit
  const open=car.cockpit.bespoke,rs=car.opt.id==='c992'
  const controls=open?openControls(car):null
  if(open)car.driverAnchors=[controls.wheel,controls.lever,controls.stock]
  const cut=apertureAtlas()
  let glass
  const masks=[],paint=[],originals=new Map()
  const panes=[]
  const box=(l,r,b,t)=>[[l,b],[r,b],[r,t],[l,t]]
  const windows=layout?[]:[[[.154,.285],[.203,.542],[.27,.766],[.348,.858],[.371,.86],[.384,.216]],
    [[.419,.208],[.428,.869],[.871,.861],[.952,.191]]]
  // The pane and frame share the same UV domain on both sides.
  const roof=[]
  if(!open&&layout)body.traverse(o=>{
    if(o.material!==materials.Cristal&&!(rs&&o.name==='Banda solar'))return
    const side=o.name==='Ventanilla'
    if(!side&&(!rs||!['Parabrisas','Luneta','Banda solar'].includes(o.name)))return
    const {index,attributes:{uv,position:p}}=o.geometry
    if(!rs&&p.getX(0)<0)return
    for(let i=0;i<index.count;i+=3){
      const path=[0,1,2].map(j=>{
        const n=index.getX(i+j)
        return rs?carreraWindowUV(p.getX(n),p.getY(n),p.getZ(n),false):[uv.getX(n),uv.getY(n)]
      })
      if(rs)roof.push(path)
      if(!rs)windows.push(path)
      else if(side&&p.getX(0)>0)windows.push([0,1,2].map(j=>{
        const n=index.getX(i+j)
        return carreraWindowUV(p.getX(n),p.getY(n),p.getZ(n),true)
      }))
    }
  })
  body.traverse(o=>{
    if(!o.isMesh)return
    const name=o.name,base=o.material
    if(open){
      if(name==='Marco de luna'||name==='Marco del parabrisas')cut(o,[box(.028,.972,.09,.925)])
      if(name==='Junta'&&car.opt.id==='velo')cut(o,[box(.016,.984,.036,.966)])
    }else{
      if(rs&&name==='Techo')cut(o,roof)
      if(name==='Montantes'||name==='Ventanilla'&&base===materials.Cerco)cut(o,windows,'side')
      if(name==='Marco frontal'||name==='Junta'){
        const front=o.geometry.attributes.position.getZ(0)>0
        const gasket=name==='Junta'
        const half=(front?.935:.879)*.5/(gasket?(front?.973:.917):1)
        const v=x=>gasket?(x-.082)/.893:x
        const rounded=(l,r,b,t)=>[[l+.02,b],[r-.02,b],[r,b+.05],[r,t-.05],[r-.02,t],[l+.02,t],[l,t-.05],[l,b+.05]]
        const hole=car.opt.id==='enduro'&&!front?(gasket?box(.027,.973,.052,.946):box(.182,.818,.115,.914)):car.opt.id==='kafer'?(gasket?rounded(.018,.982,.042,.958):
          front?rounded(.061,.939,.133,.855):rounded(.146,.854,.314,.841)):rs?box(.016,.984,.04,front?.96:.966):box(.5-half,.5+half,v(.132),v(front?.957:.917))
        cut(o,[hole],name+front)
      }
    }
    if(!open&&name==='Cubierta'){
      const p=o.geometry.attributes.position
      const uv=o.geometry.attributes.uv.clone()
      o.geometry.setAttribute('uv1',uv)
      for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/3,.5+p.getZ(i)/6)
      const w=layout?layout.windows.left[0]-.07:.68
      const rear=car.opt.id==='kafer'?-1.108:layout?layout.windows.rear[2]+.16:-1.17
      const front=layout?layout.windows.front[2]-.09:.62
      cut(o,[box(.5-w/3,.5+w/3,.5+rear/6,.5+front/6)])
    }
    if(base!==o.material&&!masks.includes(o.material)){
      originals.set(o.material,base.name)
      masks.push(o.material)
      if(base===materials.Esmalte)paint.push(o.material)
    }
    if(['Ventanilla','Parabrisas','Luneta','Parabrisas interior','Cristal interior'].includes(name)&&base===materials.Cristal){
      if(!glass){
        glass=o.material.clone()
        glass.roughness=.17
        driverGlazing(glass,open)
      }
      o.material=glass
      panes.push(o)
    }
  })
  // The damage editor needs each original pane (one crack map per pane).
  if(forFilm)car.driverAnchors=[...(car.driverAnchors??[]),...panes]
  // The cut deck still needs the exterior print before the driver LOD swaps materials.
  car.driverPaint=paint
  return {panes,masks,paint,controls,originals,glass}
}

export function mountDriver(car,{panes,masks,paint,controls,glass},simple=false,exterior=false,uniform=driverUniform(car)){
  const layout=controls?.layout??studyLayout(car.opt.id,car.cockpit)
  const {body}=car,rig=drivingCabin(layout,{simple,controls,exterior,uniform}),{cabin,pilot}=rig
  const liners=new T.Group()
  body.add(liners)
  // Dark liners cover the painted underside of the deck.
  const lining=new T.MeshStandardMaterial({color:0x151a29,roughness:.89})
  function panel(x,y,z,w,h,d){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),lining)
    o.position.set(x,y,z)
    liners.add(o)
  }
  if(!controls&&layout.study){
    const {driverSeat:[,y,z],windows:{left,front,rear},scale:k}=layout
    const w=left[0]-.05,base=y-.23*k,top=front[1]-(car.opt.id==='kafer'?.116:.02)
    const back=z-.43*k,nose=front[2]-.08
    const shelfEnd=car.opt.id==='kafer'?-1.108:rear[2]
    for(const s of [-1,1])panel(s*w,(base+top)/2,(shelfEnd+nose)/2,.056,top-base,nose-shelfEnd)
    panel(0,(base+top)/2,back,2*w,top-base,.06)
    panel(0,top,(back+shelfEnd)/2,2*w,.04,back-shelfEnd)
    panel(0,(base+top)/2,nose,2*w,top-base,.05)
  }else if(!controls){
    for(const s of [-1,1])panel(s*.701,.674,-.26,.056,.525,1.79)
    panel(0,.698,-.82,1.4,.53,.085)
    panel(0,.954,-1.15,1.39,.043,.66)
    panel(0,.621,.557,1.39,.46,.075)
  }
  cabin.userData.driverInterior=liners.userData.driverInterior=true
  body.add(cabin)
  if(controls)controls.stock.visible=false
  if(exterior){
    const parts=liners.children.map(o=>o.geometry.translate(...o.position.toArray()))
    liners.clear()
    if(parts.length){
      liners.add(new T.Mesh(mergeGeometries(parts),lining))
      for(const g of parts)g.dispose()
    }
    cabin.traverse(o=>{o.castShadow=false})
  }
  function syncPaint(){
    const base=car.materials.Esmalte
    for(const panel of paint){
      panel.color.copy(base.color)
      panel.roughness=base.roughness
      panel.metalness=base.metalness
      panel.map=base.map
      panel.onBeforeCompile=base.onBeforeCompile
      panel.customProgramCacheKey=base.customProgramCacheKey
      panel.needsUpdate=true
    }
  }
  syncPaint()
  function releaseInterior(){
    pilot.dispose()
    const owned=new Set([lining])
    cabin.traverse(o=>{if(o.isMesh)owned.add(o.material)})
    for(const mat of owned)mat.dispose()
  }
  function dispose(){
    releaseInterior()
    masks[0]?.alphaMap.dispose()
    for(const mat of masks)mat.dispose()
    glass?.dispose()
  }
  return {...rig,car,layout,liners,panes,syncPaint,releaseInterior,dispose}
}

export const studyIds=catalog.map(car=>car.id)

// Measured offsets in body millimetres. On steep windscreens move back first
// so the boots and the seat rails stay above the underside of the car.
const height={
  kafer:-23,titan:165,trailmaster:78,'ranger-sv':31,'paris-2':94,burbuja:-12,
  cuneo:-32,rotor:-14,enduro:-36,volt:-30,miura:-11,vector:-26,woking:-17,
  stern:-16,jag:-32,tridente:-15,p1:-26,zen:-20,alsace16:-11,'zeta-c':-24,
  iska:-17,serpe:-26,'stern-a':-11,suzuka:-13,azur:-13,'ursa-sv':-17,
  'silber-300':-15,'sovereign-e':-20,siete:-21,yang:-42,neyo:-49,
  'montane-110':-16,selene4:-13,sangue:-20,'stern-63':-19,'jade-y':-20,
  'zeta-7x':-21,'avatar-11':-34,kurz17:-22,marano49:-64,'onix-h':-56
}
const setback={titan:140,cuneo:110,vector:87,jag:115,p1:95,serpe:90,yang:115,
  neyo:205,kurz17:90,marano49:180,'onix-h':190}


export function studyLayout(id,layout){
  if(id==='s15'||layout.bespoke)return layout
  // Keep the windscreen rim fixed. Translate the front row and its controls
  // together, with the lever closer to the driver in the two widest cabins.
  const c={...layout,study:true}
  const dy=(height[id]??0)/1000
  const dz=-(setback[id]??0)/1000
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
  return mountDriver(car,prepareDriver(car))
}

// No skeleton on rivals, thumbnails or parked cars. Window surfaces have been
// batched by now, so resolve the surviving nodes by material, not by name.
export function driverController(car,prepared,race=false){
  const {glass,originals}=prepared,swaps=[]
  car.body.traverse(node=>{
    const active=node.material
    const name=active===glass&&glass?'Cristal':originals.get(active)
    if(name&&car.materials[name])swaps.push({node,active,rest:car.materials[name]})
  })
  // Only the parked damage editor needs separate crack maps. The film uses
  // a single laminated shell without changing any of those pane geometries.
  const panes=prepared.panes
  const combine=!race&&panes.length>1&&panes.every(o=>o.parent===car.body)
  let rig,visible,filmGlass,elapsed=0,far=false,uniform=driverUniform(car)
  function detachGeometry(){
    rig.cabin.traverse(o=>o.geometry?.dispose())
    rig.liners.traverse(o=>o.geometry?.dispose())
  }
  function show(value){
    if(visible===value)return
    car.activeGlass=value?glass:null
    elapsed=0
    for(const entry of swaps){
      if(value&&visible===false)entry.rest=entry.node.material
      entry.node.material=value?entry.active:entry.rest
    }
    if(combine){
      if(value&&!filmGlass)filmGlass=new T.Mesh(mergeGeometries(panes.map(o=>o.geometry)),glass)
      if(value)car.body.add(filmGlass)
      else filmGlass?.removeFromParent()
      for(const pane of panes)pane.visible=!value
    }
    visible=value
    // A cached garage car can outlive an edit to the team. Check only
    // when entering Cine, never in the animation loop or on camera cuts.
    if(value&&!race){
      const next=driverUniform(car)
      if(rig&&(uniform.paint!==next.paint||uniform.accent!==next.accent||uniform.foil!==next.foil)){
        detachGeometry()
        rig.releaseInterior()
        rig=null
      }
      uniform=next
    }
    if(value&&!rig)rig=mountDriver(car,prepared,race,true,uniform)
    else if(rig){
      if(value){
        car.body.add(rig.cabin,rig.liners)
        rig.syncPaint()
      }else car.body.remove(rig.cabin,rig.liners)
    }
    if(prepared.controls){
      const {stock,wheel,lever}=prepared.controls
      stock.visible=!value
      if(!value)wheel.rotation.z=lever.rotation.x=0
    }
  }
  function update(pose,dt){
    if(!visible)return
    elapsed+=dt
    if(far&&elapsed<1/24-1e-6)return
    rig.update(pose,elapsed)
    elapsed=0
  }
  show(race)
  return {
    show,update,get uniform(){return uniform},
    distance(metres){
      far=metres>6
      // An open cockpit must never lose its silhouette.
      if(!prepared.controls&&glass)show(metres<(visible?24:21))
    },
    dispose(){
      if(filmGlass&&!filmGlass.parent)filmGlass.geometry.dispose()
      if(rig){
        if(!rig.cabin.parent)detachGeometry()
        rig.dispose()
      }
      else{
        glass?.dispose()
        prepared.masks[0]?.alphaMap.dispose()
        for(const m of prepared.masks)m.dispose()
      }
    }
  }
}
