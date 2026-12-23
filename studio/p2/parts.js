import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

export const partLabels={
  lacquer:['Original','Iridiscente','Carbono','Holográfico','Mate','Brillante','Metálico'],
  sticker:['Sin pegatina','Rayo','Doble banda','Damero'],
  lensTint:['Original','Azul hielo','Ámbar','Fucsia','Lima'],
  stopLed:['Original','LED de carrera'],
  wheelArt:['Original','Llantas XL','Aro LED','Spinners'],
  wing:['De serie','Cola de pato','Puente GT','Doble plano'],
  rims:['De serie','Seis palas','Doble radio','Turbina'],
  tires:['De serie','Lluvia','Slick','Offroad'],
  brakes:['De serie','Ventilados','Perforados','Carbonocerámicos'],
  bodykit:['De serie','Sport','Tramo nocturno','Ataque al crono'],
}

const {sin,cos,PI,abs,min,max}=Math, sides=[-1,1],tau=2*PI
const {lerp}=T.MathUtils
const V=T.Vector3
function mesh(parent,name,mat,geo,x=0,y=0,z=0){
  if(!geo.index){const raw=geo;geo=mergeVertices(raw);raw.dispose()}
  geo.clearGroups()
  const o=new T.Mesh(geo,mat)
  o.name=name;o.castShadow=o.receiveShadow=true
  o.position.set(x,y,z);parent.add(o)
  return o
}
function group(parent,name,x=0,y=0,z=0){
  const o=new T.Group()
  o.name=name;o.position.set(x,y,z);parent.add(o)
  return o
}
function unmount(parent,names){
  for(const child of [...parent.children]){
    if(!names.includes(child.name))continue
    child.traverse(o=>o.geometry?.dispose())
    child.removeFromParent()
  }
}
function detachable(car,name,...xyz){
  const o=group(car.body,name,...xyz)
  o.userData.breakable=true
  car.loose.push(o)
  return o
}
function trim(m,name,color,metalness=.24){
  if(!m[name]){
    const mat=new T.MeshStandardMaterial({color,metalness,roughness:.38,side:T.DoubleSide})
    mat.name=name;m[name]=mat
  }
  return m[name]
}
function box(p,name,m,x,y,z,w,h,l,b=0){
  const g=b?new RoundedBoxGeometry(w,h,l,1,min(w*.45,h*.45,l*.45,b)):new T.BoxGeometry(w,h,l)
  return mesh(p,name,m,g,x,y,z)
}
function tube(p,name,m,a,b,r,n=8,r1=r){
  const from=new V(...a),to=new V(...b)
  const o=mesh(p,name,m,new T.CylinderGeometry(r1,r,from.distanceTo(to),n))
  o.position.lerpVectors(from,to,.5)
  o.quaternion.setFromUnitVectors(new V(0,1,0),to.sub(from).normalize())
  return o
}
// Cut a transverse plate from a side elevation, in [height, depth].
function plate(p,name,m,x,thick,points){
  const path=new T.Shape(points.map(([y,z])=>new T.Vector2(-z,y)))
  const g=new T.ExtrudeGeometry(path,{depth:thick,bevelEnabled:false})
  return mesh(p,name,m,g.rotateY(PI/2),x-thick*.5)
}
// A ruled patch with its own UVs, including on the underside of a foil.
function patch(p,name,m,uCount,vCount,point,hint){
  const pos=[],uv=[],idx=[]
  for(let j=0;j<=vCount;j++)for(let i=0;i<=uCount;i++){
    const u=i/uCount,v=j/vCount
    pos.push(...point(u,v));uv.push(u,v)
    if(!i||!j)continue
    const k=j*(uCount+1)+i
    idx.push(k-uCount-2,k-uCount-1,k,k-uCount-2,k,k-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  let d=0
  const n=g.attributes.normal
  for(let i=0;i<n.count;i++)d+=n.getX(i)*hint[0]+n.getY(i)*hint[1]+n.getZ(i)*hint[2]
  if(d<0){g.setIndex(idx.reverse());g.computeVertexNormals()}
  return mesh(p,name,m,g)
}

// The wheel radius, contact patch and steering origin belong to the chassis.
// Tyre beads and the brake drum share the stock rim seat in every combination.
function fitWheel(car,w,kit,moving){
  const {spin,pivot,s,front}=w,{opt,materials:m}=car
  const {tires,rims,brakes}=kit
  const lightMesh=opt.wideKit&&!car.serviceable
  const truck=opt.id==='raptor'||opt.raid,road=opt.id==='velo'
  const r=w.radius,width=w.width,f=width/2,R=w.rimRadius??r*(truck?.546:road?.654:.692)
  const rubber=m.Caucho,dark=m.Interior,silver=m.Aluminio,alloy=m.Llantas
  const shaft=(name,mat,x0,x1,rad,n=28,tip=rad)=>
    tube(spin,name,mat,[s*f*x0,0,0],[s*f*x1,0,0],rad*R,lightMesh?min(n,16):n,tip*R)
  const turn=(name,mat,profile,scale=R,n=32)=>{
    const points=profile.map(([radius,x])=>new T.Vector2(radius*scale,x*f))
    const g=new T.LatheGeometry(points,lightMesh?min(n,20):n)
    // Rotate the whole solid for the left side, keeping normals outside.
    return mesh(spin,name,mat,g.rotateZ(-s*PI/2))
  }
  if(tires){
    unmount(spin,['Neumático','Taco','Banda blanca'])
    const bead=R/r
    if(tires===1){
      turn('Balón clásico',rubber,[[.5,-.82],[.82,-1],[.951,-.904],[1,-.44],[1,.44],[.97,.815],[.913,1]],r)
      turn('Banda blanca',trim(m,'Banda marfil',0xffefd4,0),[[.913,1],[.852,1.048],[.778,1.042]],r)
      turn('Talón',rubber,[[.778,1.042],[bead+.05,1.01],[bead,.967]],r)
    }else if(tires===2){
      turn('Semislick',rubber,[[.5,-.87],[.926,-1.019],[.988,-.89],[1,-.74],[1,-.42],[.972,-.38],[.972,-.3],
        [1,-.26],[1,.26],[.972,.30],[.972,.38],[1,.42],[1,.74],[.988,.89],[.946,1.032],[.902,1.046]],r)
      turn('Testigo de compuesto',trim(m,'Compuesto',0xffb916),[[.902,1.046],[.864,1.048]],r)
      turn('Talón deportivo',rubber,[[.864,1.048],[.796,1.041],[bead,.967]],r)
    }else{
      turn('Carcasa de tierra',rubber,[[.50,-.892],[.827,-1.036],[.925,-.85],[.925,.85],[.856,1.028],[.786,1.053],[bead,.971]],r)
      for(let i=0;i<20;i++){
        const a=i*tau/20
        for(const side of sides){
          const t=a+side*.03
          const block=box(spin,'Taco escalonado',rubber,side*f*.523,r*.949*cos(t),r*.949*sin(t),f*.977,r*.084,r*.196)
          block.rotation.x=t
          block.rotateY(side*.204)
        }
      }
    }
  }
  if(rims){
    if(opt.wideKit)unmount(spin,['Aro pulido','Tapón','Centro de bronce'])
    if(opt.shell||opt.id==='c992')unmount(spin,['Labio diamantado','Tapón','Centro de llanta'])
    unmount(spin,['Garganta','Radio','Acero prensado','Aligerado','Buje','Mariposa','Tuerca',
      'Plato de acero','Tapacubos','Palomilla','Radio cruzado','Copa de buje'])
    const edge=rims===2?alloy:silver
    turn('Barril',alloy,[[.87,.385],[.895,.787],[.925,.92]])
    turn('Labio pulido',edge,[[.925,.92],[.929,1.048],[1.03,1.053],[1.035,.915],[1,.57]])
    // A taper in both depth and width keeps the barrel open around the rotor.
    const blade=(angle,curve,width0,width1,rad0=.19,rad1=.934)=>{
      const path=(u,v,depth=0)=>{
        const a=angle+curve*v,rad=R*lerp(rad0,rad1,v)
        const tangent=R*(u*2-1)*lerp(width0,width1,v)
        return [s*f*(.786+.217*v*v+.052*sin(PI*u)-depth),rad*cos(a)-tangent*sin(a),rad*sin(a)+tangent*cos(a)]
      }
      patch(spin,'Radio forjado',alloy,2,lightMesh?2:3,path,[s,0,0])
      for(const side of sides)patch(spin,'Canto de radio',rims===3?m.Grafito:alloy,1,lightMesh?2:3,(u,v)=>path(side>0?1:0,v,u*.105),
        [0,-side*sin(angle),side*cos(angle)])
    }
    if(rims===1){
      for(let i=0;i<6;i++)blade(i*tau/6,.09*s,.122,.174)
    }else if(rims===2){
      for(let i=0;i<7;i++){
        const a=i*tau/7
        for(const side of sides)blade(a+side*.094,side*.155,.028,.05,.267)
      }
    }else{
      for(let i=0;i<9;i++)blade(i*tau/9,s*.515,.078,.195,.306)
      shaft('Plato de turbina',alloy,.694,.912,.423,24,.364)
    }
    shaft('Buje central',rims===2?silver:alloy,.643,.94,rims===2?.328:.264,20,.245)
    shaft('Cazoleta',dark,.94,.993,.192,16)
    shaft('Cierre central',edge,.993,1.104,.138,6,.113)
  }
  if(!brakes)return
  if(opt.shell||opt.id==='c992')unmount(pivot,['Pinza de serie'])
  unmount(spin,['Freno'])
  if(truck&&!rims){
    // The stock truck has painted holes. Punch through that same pressed
    // steel shape so a fixed caliper can be seen behind a turning wheel.
    unmount(spin,['Acero prensado','Aligerado'])
    const plate=new T.Shape()
    plate.absarc(0,0,R*.897,0,tau,false)
    for(let i=0;i<6;i++){
      const hole=new T.Path(),a=tau*i/6
      hole.absarc(R*.646*cos(a),R*.646*sin(a),R*.183,0,tau,true)
      plate.holes.push(hole)
    }
    const g=new T.ExtrudeGeometry(plate,{depth:f*.091,curveSegments:6,bevelEnabled:false})
    mesh(spin,'Acero perforado',alloy,g.rotateY(s*PI/2),s*f*.706)
  }
  const level=brakes,disc=level===3?m.Discos:silver
  const size=[0,.727,.784,.823][level]
  shaft('Rotor',disc,.395,.454,size,32)
  shaft('Campana central',m.Grafito,.454,.474,.403,20)
  if(level===1){
    turn('Pista ventilada',m.Discos,[[.663,.456],[.632,.456]])
  }else{
    const n=level===2?14:10
    for(let i=0;i<n;i++){
      const a=i*tau/n
      if(level===2){
        const track=R*(i%2?.577:.69)
        const g=new T.CircleGeometry(.042*R,6).rotateY(s*PI/2)
        mesh(spin,'Taladro',dark,g,s*f*.458,track*cos(a),track*sin(a))
      }else{
        patch(spin,'Ranura',dark,1,1,(u,v)=>{
          const t=a+u*.206+v*.057,d=R*(.481+u*.284)
          return [s*f*.46,d*cos(t),d*sin(t)]
        },[s,0,0])
      }
    }
  }
  // A caliper follows steering and suspension, never the rotating rim.
  const pin=group(pivot,'Pinza fija')
  pin.rotation.x=(front?-1:1)*(1.4-.095*level)
  moving.push(pin)
  const mat=trim(m,'Pinzas',[0,0xf42030,0xffbf1a,0x15e0dd][level])
  const half=.379+.106*level
  const line=[]
  for(const sign of [1,-1])for(let j=0;j<=7;j++){
    const angle=sign*half*(2*j/7-1),end=j===0||j===7
    const d=R*(sign>0?size+.039-(end?.054:0):.468+(end?.05:0))
    line.push([d*cos(angle),d*sin(angle)])
  }
  plate(pin,'Mordaza',mat,s*f*.514,f*.099,line)
  // A return round the disc edge joins the fixed knuckle, with a running
  // gap between the disc and the inner lip of the barrel.
  const arch=[]
  for(const sign of [1,-1])for(let i=0;i<=5;i++){
    const a=sign*(i/5-.5)*half*1.41,D=R*(size+(sign>0?.037:.009))
    arch.push([D*cos(a),D*sin(a)])
  }
  plate(pin,'Puente de pinza',mat,s*f*.434,f*.086,arch)
  for(let i=0;i<level;i++){
    const a=(i-(level-1)/2)*.282
    const slot=box(pin,'Corte',m.Grafito,s*f*.571,R*.655*cos(a),R*.655*sin(a),f*.024,R*.194,R*.065)
    slot.rotation.x=a
  }
}


// Seats measured against the live deck, including the pickup's narrow rails.
function fitWing(car,level){
  const {body,opt,materials:m,loose}=car
  for(let i=loose.length-1;i>=0;i--){
    const node=loose[i]
    if(node.name!=='Alerón'&&node.name!=='Cola de pato')continue
    node.traverse(o=>o.geometry?.dispose())
    node.removeFromParent();loose.splice(i,1)
  }
  const deck=body.children.filter(n=>n.name==='Cubierta')
  const {position:verts,uv}=deck[0].geometry.attributes
  let last=1
  while(last+1<uv.count&&uv.getY(last+1)===0)last++
  const edge=t=>{
    const u=(t*.5+.5)*last,i=Math.floor(u)
    return new V().fromBufferAttribute(verts,i).lerp(new V().fromBufferAttribute(verts,i+1),u-i)
  }
  const back=edge(0)
  const ink=m.Grafito,color=m.Esmalte,accent=m.Franjas
  const truck=opt.id==='raptor',road=opt.id==='velo',fit=car.panels
  if(level===1){
    const node=detachable(car,'Deflector deportivo',...back.toArray())
    // Pick up the exact curved trailing edge, rather than a flat insert.
    const skin=(u,v,forward)=>{
      const t=2*u-1,p=edge(t*(road?.858:.944)).sub(back)
      const rise=(fit?.128:road?.147:.187)+.064*t*t-(opt.id==='stratos'?.064:.031)*max(0,1-abs(t)*2.4)
      return [p.x,p.y-.035+rise*v+forward*v*.012,p.z-(fit?.036:.074)*v+.008+forward*lerp(truck?.077:.148,.044,v)]
    }
    for(const k of [0,1]){
      patch(node,'Deflector',color,32,4,(u,v)=>skin(u,v*.79,k),[0,0,k?1:-1])
      patch(node,'Franja de salida',accent,32,1,(u,v)=>skin(u,.79+v*.21,k),[0,0,k?1:-1])
    }
    patch(node,'Remate de carbono',ink,32,1,(u,v)=>skin(u,1,v),[0,1,0])
    for(const s of sides)patch(node,'Cierre de perfil',color,2,5,(u,v)=>skin(s>0?1:0,v===1?1:v*.9875,u),[s,0,0])
    return
  }
  const twin=level===3
  const micro=opt.id==='burbuja'||opt.id==='kafer'
  const zSeat=opt.id==='kafer'?fit.back+.21:micro?fit.back+.099:opt.bed?fit.back+.062:fit?fit.back+.16:truck?-1.907:road?-1.558:-1.749
  const small=opt.street==='europe'||opt.id==='kafer'
  const mount=opt.formula?.159:small?Math.min(fit.width(zSeat)-.099,twin?.356:.39):opt.bed?.601:fit?(twin?.456:.499):truck?(opt.wideKit?1.032:.926):road?.509:twin?.425:.589
  const ray=new T.Raycaster(new V(mount,3,zSeat),new V(0,-1,0))
  const seat=ray.intersectObjects(deck,false)[0].point.y
  const zCenter=opt.id==='kafer'?fit.back+.162:micro?fit.back+.021:fit?fit.back+.111:back.z+(truck?.222:road?.145:.117)
  const height=seat+(fit?(twin?.37:.25):twin?.532:.32)+(truck?.064:0)
  const node=detachable(car,twin?'Doble plano':'Puente GT',0,height,zCenter)
  const span=opt.formula?(twin?.6:.558):small?Math.max(...opt.hull.map(r=>r[1]))*(twin?.996:.924):fit?(twin?.939:.861):(truck?1.131:road?.942:1.043)+(twin?.075:-.057)
  const rake=twin?.054:.034
  const simpleWing=opt.wideKit&&!car.serviceable
  function plane(z,y,chord,depth,mat){
    const section=(u,v,t)=>{
      const x=2*u-1
      const camber=.034*sin(PI*v)
      return [x*span,y+.041*x*x+camber-rake*v-t*depth*(.6+.4*sin(PI*v)),z+chord*(v-.5)+.067*x*x]
    }
    for(const k of [0,1])patch(node,'Ala',k?ink:mat,24,simpleWing?3:7,(u,v)=>section(u,v,k),[0,k?-1:1,0])
    for(const k of [0,1])patch(node,'Labio de ataque',k?ink:accent,24,1,(u,v)=>section(u,k,v),[0,0,k?1:-1])
  }
  plane(0,0,twin?.286:.321,.056,twin?ink:color)
  if(twin)plane(-.109,.134,.177,.038,accent)
  for(const s of sides){
    const foot=seat-height,dz=zSeat-zCenter
    const x=s*mount
    // Sloping, triangulated legs meet the underside and a separate deck pad.
    if(fit){
      const pad=(u,v,t)=>{
        const a=x+.126*(u-.5),b=zSeat+(micro?.082:.195)*(v-.5)
        const [,y,z]=fit.deckPt(b,a/fit.width(b))
        return [a,lerp(y-.012,seat+.054,t)-height,z-zCenter]
      }
      patch(node,'Zapata',ink,4,6,(u,v)=>pad(u,v,1),[0,1,0])
      for(const j of [0,1]){
        patch(node,'Base de zapata',ink,6,1,(u,v)=>pad(j,u,v),[j?1:-1,0,0])
        patch(node,'Base de zapata',ink,4,1,(u,v)=>pad(u,j,v),[0,0,j?1:-1])
      }
    }else box(node,'Zapata',ink,x,foot+.017,dz,truck?.107:.157,.071,.229,.017)
    plate(node,'Pilar',ink,x,.061,[[foot+.031,dz-(micro?.04:.083)],[foot+.031,dz+(micro?.038:.09)],[-.042,.104],[-.022,-.025]])
    if(twin){
      tube(node,'Tirante',m.Aluminio,[x,foot+.049,dz-(micro?.033:.059)],[s*(mount-.214),-.027,-.074],.019)
      tube(node,'Montante',ink,[x,-.017,-.092],[x,.116,-.122],.026)
    }
    const outline=twin?
      [[-.107,-.127],[.04,-.176],[.223,-.172],[.241,-.119],[.155,.126],[.04,.24],[-.057,.207]]:
      [[-.081,-.102],[.073,-.122],[.129,-.036],[.062,.218],[-.012,.253],[-.078,.184]]
    plate(node,'Deriva',twin?color:ink,s*span,.039,outline)
    const flash=twin?[[.016,-.147],[.135,-.129],[.181,-.064],[.072,.119]]:[[-.011,-.055],[.087,-.035],[.047,.151]]
    plate(node,'Distintivo',accent,s*(span+.022),.006,flash)
  }
}


// Fold the lip and both rocker panels around the live shell. The inside
// edge is buried in the paint, so no camera can see through the joint.
function contourKit(car,aero){
  const {body,opt,materials:m,panels:{nose,capAt,sidePt}}=car
  const {base,front,rear,arch,rearArch=arch}=opt
  const mat=aero?m.Grafito:m.Esmalte,trim=aero?m.Franjas:m.Grafito
  unmount(body,['Labio delantero','Canto del splitter','Faldón de estribo','Perfil inferior'])
  const y=base-(aero?.039:.024)
  const lip=detachable(car,aero?'Divisor de competición':'Faldón deportivo',0,y,nose)
  function fold(group,name,n,point,sign){
    for(const k of [0,1]){
      patch(group,name,mat,n,2,(u,v)=>point(u,v,k),[0,k?1:-1,0])
      patch(group,'Cierre',mat,2,1,(u,v)=>point(k,u,v),[0,0,k?-1:1])
    }
    patch(group,'Retorno',mat,n,1,(u,v)=>point(u,0,v),[-sign,0,-1])
    for(const [lo,hi,finish] of [[0,.32,trim],[.32,1,mat]])
      patch(group,'Vivo lateral',finish,n,1,(u,v)=>point(u,1,lerp(lo,hi,v)),[sign,0,1])
  }
  for(const s of sides){
    const end=front+arch*1.105
    const path=u=>u<=.75?capAt(nose,s*u/.75,base+.014):sidePt(lerp(nose,end,4*u-3),base+.014,s)
    fold(lip,'Plano',40,(u,v,h)=>{
      const [x,,z]=path(u),a=path(max(u-.0125,0)),b=path(min(1,u+.0125))
      const angle=u===0?0:Math.atan2(a[2]-b[2],s*(b[0]-a[0]))
      const d=lerp(-.029,v===0?0:(aero?.082:.047)*(1-.42*u**3),v)
      return [x+s*sin(angle)*d,h*(base+.023-y),z+cos(angle)*d-nose]
    },s)
    const z0=rear+rearArch*1.081,z1=front-arch*1.081
    fold(body,'Talonera',28,(u,v,h)=>{
      const d=lerp(-.048,(aero?.077:.043)*(.68+.32*sin(PI*u)),v)
      const [x,,z]=sidePt(lerp(z0,z1,u),base+.018,s,d)
      return [x,lerp(y,base+.041-.015*v,h),z]
    },s)
    if(aero){
      for(let k=0;k<2;k++)patch(lip,'Canard',k?trim:mat,14,3,(u,v)=>{
        const z=lerp(nose-.054,end+.05,u),h=base+.107+.105*k+.076*u*u-.021*v
        const [x,,d]=sidePt(z,h,s,lerp(-.016,.032+.051*sin(u*PI),v))
        return [x,h-y,d-nose]
      },[0,1,0])
      patch(body,'Deriva lateral',mat,10,3,(u,v)=>{
        const z=z0+.259*u,h=base-.018+v*(.036+.126*(1-u)**2)
        return sidePt(z,h,s,.035-.045*v)
      },[s,0,0])
    }
  }
}

// Silver S15: the three existing purchases share the production shell,
// headlamps, rear outlet locations and wheel pivots. Dimensions in metres.
function silverAero(car,level){
  const {body,materials:m,opt}=car
  const race=level===3,stage=level===2
  const paint=m.Esmalte,black=m.Grafito,trim=m.Cerco,line=stage?m.Bermellon:m.Franjas
  const half=race?1.047:stage?.968:.988
  const low=race?.079:stage?.116:.095
  unmount(body,['Talonera','Perfil inferior','Labio delantero','Canto del splitter'])
  // A continuous folded section, including the returns into the stock shell.
  function fold(parent,name,n,rows,point,hint){
    for(let i=1;i<rows.length;i++){
      const [a,b]=[rows[i-1],rows[i]]
      patch(parent,name,b[2],n,1,(u,v)=>point(u,v?b:a),hint)
    }
  }
  const lip=detachable(car,race?'Divisor de competición':stage?'Protector de tramo':'Faldón deportivo',0,low,2.04)
  const reach=race?.185:stage?.066:.105
  fold(lip,'Perfil de morro',36,[
    [-.25,.04],[reach,0,black],[reach,.027,race?line:black],
    [reach-.012,.047,stage?m.Aluminio:trim],[.053,.052,race?black:paint],
    [.031,stage?.079:.112,stage?trim:paint],[-.17,.094,stage?trim:paint]
  ],(u,[z,y])=>{
    const t=2*u-1
    return [half*t,y+(.014+(stage?0:y*.59))*t**6,z-(race?.26:.216)*t**4]
  },[0,0,1])
  for(const s of sides){
    plate(lip,'Retorno de morro',race?black:stage?trim:paint,s*(half-.066),.131,
      [[.014,-.34],[.155,-.309],[.184,-.235],[.058,reach-.211],[.014,reach-.211]])
    if(race){
      plate(lip,'Deriva de morro',black,s*half,.022,
        [[.008,-.36],[.21,-.317],[.22,-.267],[.061,-.081],[.008,-.076]])
      tube(lip,'Tirante de splitter',m.Aluminio,[s*.487,.039,.149],[s*.531,.29,-.045],.009)
    }
    // Sweep the sill up into both arches. The graphite step is recessed
    // under the door and has a painted kick-up ahead of the back wheel.
    const x=race?1.099:stage?1.037:1.028
    fold(body,'Talonera',26,[
      [.86,.022],[x,0,black],[x,.026,race||stage?line:black],[x-.006,.048,black],
      [x-.038,.054,trim],[x-.049,.108,stage?trim:paint],[.881,.133,stage?trim:paint]
    ],(u,[w,y])=>{
      const end=(1-u)**5,front=u**6
      return [s*(w-.036*Math.sin(PI*u)),low+y+.012*front+end*(.023+y*.77),-.702+1.443*u+(opt.rearArch-opt.arch)*(1-u)]
    },[s,0,0])
    if(!stage){
      plate(body,'Entrada de talonera',black,s*(x-.052),.027,
        [[low+.066,-.556],[low+.164,-.556],[low+.154,-.495],[low+.068,-.301]])
    }
    // Spats join the rear bumper outside even the widest twin tips.
    fold(body,'Esquina de paragolpes',16,[
      [.804,.071],[.964,0,black],[.966,.028,race||stage?line:black],
      [.958,.061,trim],[.94,.152,stage?trim:paint],[.846,.229,stage?trim:paint]
    ],(u,[w,y])=>[s*(w+(.037+opt.rearAxle-.837)*u-.147*(1-u)**4),low+y+.042*u**4,
      -1.975+(.334-opt.rearArch+opt.arch)*u+.052*y],[s,0,-.55])
    if(race){
      plate(body,'Deriva lateral',black,s*(x-.008),.024,
        [[low+.013,-.592],[low+.241,-.59],[low+.232,-.55],[low+.015,-.366]])
    }
  }
  if(stage){
    box(body,'Protector de cárter',m.Aluminio,0,.127,1.924,1.19,.049,.424,.016)
    box(body,'Protector trasero',trim,0,.146,-1.92,.792,.094,.224,.022)
    for(let i=-2;i<=2;i++)box(body,'Nervio de protección',m.Aluminio,i*.134,.143,-2.032,.059,.054,.03,car.serviceable?.008:0)
    return
  }
  // The competition bumper replaces the fog lamp buckets. Leave the
  // production headlight and hood seam free.
  const replace=['Admisión central','Intercooler','Aleta de radiador']
  if(race)replace.push('Toma lateral','Fondo de toma','Cerco antiniebla','Cristal antiniebla')
  unmount(body,[...replace,...replace.map(n=>'Canto óptico · '+n)])
  const face=(x,y,d)=>[x,y,2.04+d-.167*(abs(x)/.851)**3.6]
  const grille=(u,v,d)=>{
    const t=u*2-1
    return face(t*((race?.537:.481)+.047*v-.022*(2*v-1)**6),
      .19+v*(race?.282:.241)+.021*(1-2*v)*t**8,d)
  }
  patch(body,'Boca de refrigeración',black,28,5,(u,v)=>grille(u,v,.011),[0,0,1])
  for(let i=0;i<8;i++)patch(body,'Núcleo de intercooler',race?m.Aluminio:trim,16,1,
    (u,v)=>grille(.111+u*.778,.113+i*.096+.042*v,.021),[0,0,1])
  for(const s of sides){
    if(race){
      const port=(u,v,d)=>face(s*(.611+.2*u+.037*v-.017*(2*u-1)*(2*v-1)**6),.224+.216*v+.029*u,d)
      patch(body,'Conducto de freno',black,8,5,(u,v)=>port(u,v,.016),[0,0,1])
      for(const h of [.31,.66]){
        fold(body,'Canard',10,[[-.018,0],[.094,.019,black],[.093,.037,line],[-.018,.039,black]],
          (u,[d,y])=>port(.05+1.17*u,h+y/.216+.22*u,d+.05*u),[0,1,1])
      }
    }else{
      patch(body,'Bigote Sport',black,12,2,(u,v)=>face(s*(.513+.315*u),.192+.023*v+.045*u**4,.027),[0,0,1])
    }
  }
  // Limit the diffuser to the central bay between exhausts.
  box(body,'Difusor central',black,0,low+.068,-1.948,.719,.105,.232,.023)
  for(const x of (race?[-.343,-.172,0,.172,.343]:[-.31,0,.31])){
    plate(body,'Canal de extracción',trim,x,.022,
      [[low,-1.743],[low,-2.082],[low+(race?.178:.119),-2.082],[low+.064,-1.743]])
  }
  if(!race)return
  // The tub and flares share the new wheel opening. Place fixings directly on the flare.
  for(const o of body.children){
    if(o.name!=='Ensanche')continue
    const p=o.geometry.attributes.position
    const n=p.count/7 // six vertical subdivisions in the stock flare
    for(const f of [.09,.2,.34,.5,.66,.8,.91]){
      const i=3*n+Math.round(f*(n-1)),x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=Math.sign(x)
      tube(body,'Fijación de aleta',trim,[x-.008*s,y,z],[x+.009*s,y,z],.013,8)
    }
  }
}

function fitBodykit(car,level){
  if(car.opt.id==='s15'){
    silverAero(car,level)
    if(level!==2)return
  }
  const {body,opt,materials:m,lights}=car
  const {front,rear,arch,axle,width,base}=opt
  const road=opt.id==='velo',truck=opt.id==='raptor',evo=opt.id==='apex'
  const fit=car.panels
  if(fit&&level!==2)return contourKit(car,level===3)
  const nose=fit?.nose??body.getObjectByName('Morro').geometry.attributes.position.getZ(21)
  const accent=m.Franjas,ink=m.Grafito
  if(level===2){
    // Leave the centre inlet and the main lamp sightlines clear. The lamp
    // rack unbolts in one piece on impact, including all four reflectors.
    const y=fit?base+.207:truck?.444:evo?.366:road?.316:.371
    const pod=detachable(car,'Rampa de faros',0,y,nose+(fit?.12:truck?.231:.136))
    const factor=opt.formula?.625:opt.street==='europe'?Math.min(1,fit.width(nose)/.717):1
    const size=fit?.092*factor:truck?.131:road?.094:.109
    const cross=-size-.024
    const half=fit?.717*factor:.896
    const segments=opt.wideKit&&!car.serviceable?12:20
    tube(pod,'Traviesa',ink,[-half,cross,0],[half,cross,0],.033,12)
    for(const s of sides){
      if(fit){
        const anchor=(x,dy)=>{
          const [px,,z]=fit.capAt(nose,s*x*(opt.formula?.287:1)/fit.width(nose),y+cross+dy,-.041)
          return [px,cross+dy,z-pod.position.z]
        }
        tube(pod,'Soporte',ink,anchor(.424*factor,0),[s*.424*factor,cross,0],.027)
        tube(pod,'Tirante',m.Aluminio,anchor(.556*factor,.063),[s*.691*factor,cross,0],.018)
      }else{
      tube(pod,'Soporte',ink,[s*.67,cross,truck?-.39:-.31],[s*.67,cross,0],.032)
      tube(pod,'Tirante',m.Aluminio,[s*.874,cross,0],[s*.752,cross+.071,-.293],.021)
      }
      for(let i=0;i<2;i++){
        const x=s*((fit?.34*factor:.453)+size*(1.01+i*2.14)),z=-i*.031
        tube(pod,'Pie',ink,[x,cross,0],[x,-.06,z],.029)
        tube(pod,'Cazoleta',ink,[x,0,z-.116],[x,0,z+.012],size*.7,segments,size)
        tube(pod,'Bisel',m.Aluminio,[x,0,z+.012],[x,0,z+.037],size,segments,size*.915)
        const lamp=tube(pod,'Luz de tramo',m.Faros,[x,0,z+.037],[x,0,z+.052],size*.83,segments,size*.797)
        lights.push({o:lamp,s,amplitude:.28})
      }
      for(const z of [rear,front]){
        const top=base+.169,at=z-(z===rear?opt.rearArch??arch:arch)*1.075
        const x=s*((z===rear?opt.rearAxle??axle:axle)+(fit?0:.029))
        const w=z===rear?opt.rearWidth??width:width
        box(body,'Faldilla',m.Bermellon,x,top*.5+.036,at,w*1.049,top-.072,.039).rotation.x=.132
        box(body,'Remache',ink,x,top-.021,at+.006,w*1.1,.067,.067,.013)
        box(body,'Banda de faldilla',m.Marfil,x,.128,at-.026-.132*(top*.5+.036-.128),w*.91,.032,.014).rotation.x=.132
      }
    }
    return
  }
  const aero=level===3
  if(evo||opt.id==='c7-sport')unmount(body,['Labio delantero','Canto del splitter'])
  if(truck)unmount(body,['Estribo'])
  const lipY=base-(aero?.06:.039)
  const half=(road?.913:truck?1.069:.981)+(aero?.093:0)
  const splitter=detachable(car,aero?'Divisor de competición':'Faldón deportivo',0,lipY,nose)
  const reach=truck?.222:aero?.181:.089
  const outline=(t,v,h)=>{
    const curve=(truck?.176:road?.197:.182)*t**4
    const yOffset=(road?.018:.012)*t*t
    return [t*half,yOffset+h,lerp(max(front+arch+.033-nose,-.254-curve),reach-curve,v)]
  }
  const mat=aero?ink:m.Esmalte
  const cap=aero?.061:.092
  for(const top of [0,1])patch(splitter,'Plano',mat,28,3,(u,v)=>outline(u*2-1,v,top*cap),[0,top?1:-1,0])
  patch(splitter,'Remate',mat,28,1,(u,v)=>outline(2*u-1,0,v*cap),[0,0,-1])
  for(const [a,b,finish] of [[0,.32,aero?accent:ink],[.32,1,mat]]){
    patch(splitter,'Labio',finish,28,1,(u,v)=>outline(2*u-1,1,lerp(a,b,v)*cap),[0,0,1])
  }
  for(const s of sides){
    patch(splitter,'Cierre',mat,2,1,(u,v)=>outline(s,u,v*cap),[s,0,0])
    const x=s*(half-.021)
    const points=aero?[[.018,road?-.296:-.397],[.205,-.284],[.216,-.256],[.127,-.073],[.044,reach-.163]]:
      [[.018,road?-.298:-.361],[.131,-.279],[.112,-.182],[.04,reach-.178]]
    plate(splitter,'Deriva de morro',mat,x,.043,points)
    if(aero){
      for(const k of [0,1]){
        const span=k?.212:.149
        const blade=[.15,.283][k]
        patch(splitter,'Canard',k?accent:ink,6,4,(u,v)=>{
          const side=(road?.692:truck?.89:.785)+u*(road?.296:.233)
          return [s*side,blade+.068*u-.081*v,-.284+span*v+.117*(1-u)+.07*u*v]
        },[0,1,0])
      }
    }
    // Keep the V8 roadster's lateral exhaust visible and clear.
    const height=road?.126:base-.019
    const length=front-rear-arch*2.33
    const z=(front+rear)*.5
    const inner=road?.618:.816,outer=road?.916:truck?1.152:aero?1.081:1.006
    const depth=road?.069:truck?.143:.101
    box(body,'Talonera',mat,s*(inner+outer)/2,height+.016,z,outer-inner,depth,length,.024)
    box(body,'Vivo lateral',aero?accent:ink,s*(outer-.002),height+.009,z,.019,.028,length*.961,.008)
    if(aero&&!road){
      const a=z-length/2
      plate(body,'Deriva lateral',ink,s*(outer-.028),.041,[[height,a],[height+.187,a],[height+.172,a+.058],[height+.02,a+.316]])
    }
  }
  if(!aero)return
  // Widen the existing fenders in place. Match their inner returns to the
  // lip at the very same longitudinal stations, including the pickup flare.
  for(const node of body.children){
    if(!['Ensanche','Guardabarros interior'].includes(node.name))continue
    const {position,uv}=node.geometry.attributes
    if(node.name==='Ensanche')node.material=m.Cerco
    for(let i=0;i<position.count;i++){
      const z=position.getZ(i),distance=min(abs(z-front),abs(z-rear))/arch
      const blend=T.MathUtils.clamp((1.16-distance)/.126,0,1)
      const delta=(truck?.047:.078)*blend*(1-uv.getY(i))**1.6
      position.setX(i,position.getX(i)+Math.sign(position.getX(i))*delta)
    }
    node.geometry.computeVertexNormals()
  }
}

function wheelAccessory(car,w,style,moving){
  const {s,spin,pivot,width,radius}=w,m=car.materials
  const r=w.rimRadius??radius*(car.opt.id==='raptor'||car.opt.raid?.546:car.opt.id==='velo'?.654:.692)
  const x=s*width*.544
  if(style===1){
    // Widen the metal face and lower the tyre profile without changing contact.
    const face=group(spin,'Cara XL')
    for(const o of [...spin.children])if(o!==face&&o.material===m.Llantas)face.add(o)
    face.scale.y=face.scale.z=1.135
    mesh(spin,'Labio XL',m.Aluminio,new T.TorusGeometry(1.135*r,r*.041,6,28).rotateY(PI/2),x)
  }else if(style===2){
    const glow=trim(m,'Aro LED',0x2bebff,.12)
    glow.emissive.set(0x00dfff);glow.emissiveIntensity=1.5
    mesh(spin,'Aro LED',glow,new T.TorusGeometry(r*.98,r*.036,6,28).rotateY(PI/2),x)
  }else{
    const rotor=w.spinner=group(pivot,'Spinner',x+s*.018)
    moving.push(rotor)
    tube(rotor,'Eje',m.Aluminio,[-s*.043,0,0],[s*.017,0,0],.18*r,12)
    for(let i=0;i<5;i++){
      const a=i*tau/5
      plate(rotor,'Aspa',m.Aluminio,0,.013,[[.09,-.1],[.85,.04],[.72,.24],[.14,.11]].map(([u,v])=>
        [r*(u*cos(a)-v*sin(a)),r*(u*sin(a)+v*cos(a))]))
    }
  }
}

function roofGear(car,kind){
  const {opt,body,materials:m,roofPoint,lights}=car
  if(!roofPoint)return
  const w=opt.id==='raptor'?.58:.48
  const [x,y,z]=roofPoint(0,kind===2?.78:.51)
  const pod=detachable(car,['','Admisión superior','Faros de techo','Baca de raid'][kind],x,y,z)
  const dark=m.Grafito,alloy=m.Aluminio
  if(kind===1){
    const W=w*.53
    // Taper the inlet to the crown, with a solid mouth and a recessed grille.
    plate(pod,'Toma de techo',m.Esmalte,0,W*2,[[-.041,-.26],[.008,-.25],[.102,.024],[.118,.182],[.004,.145],[-.04,.123]])
    box(pod,'Rejilla de techo',dark,0,.056,.17,W*1.76,.083,.025,.01).rotation.x=.29
    for(const s of [-1,0,1])box(pod,'Nervio de admisión',alloy,s*W*.52,.056,.184,.014,.078,.016).rotation.x=.29
    return
  }
  for(const s of sides)for(const d of kind===2?[0]:sides)
    box(pod,'Anclaje de techo',dark,s*(w-.087),.019,d*.28,.076,.133,.107,.014)
  if(kind===2){
    tube(pod,'Puente óptico',dark,[-w,.082,0],[w,.082,0],.033,10)
    for(const s of sides)for(let i=0;i<2;i++){
      const a=s*w*(i?.736:.245),h=.174,r=w*.215
      tube(pod,'Carcasa',dark,[a,h,-.086],[a,h,.023],r*.7,16,r)
      tube(pod,'Aro',alloy,[a,h,.023],[a,h,.052],r,16,r*.93)
      const lamp=tube(pod,'Proyector',m.Faros,[a,h,.052],[a,h,.069],r*.83,16,r*.74)
      lamp.userData.beam=.28;lights.push({o:lamp,s,amplitude:.28})
    }
    return
  }
  for(const d of sides){
    tube(pod,'Travesaño',dark,[-w,.078,d*.28],[w,.078,d*.28],.028,10)
    for(const h of [.097,.205]){
      tube(pod,'Larguero',dark,[d*w,h,-.37],[d*w,h,.37],.019,8)
      tube(pod,'Baranda',dark,[-w,h,d*.37],[w,h,d*.37],.019,8)
    }
    for(const s of sides)tube(pod,'Montante',alloy,[s*w,.097,d*.37],[s*w,.205,d*.37],.017,8)
  }
  for(let i=-2;i<=2;i++)box(pod,'Listón',alloy,i*w*.36,.105,0,.054,.024,.72)
  for(const s of sides){
    const a=s*w*.465
    box(pod,'Maleta estanca',s<0?m.Franjas:dark,a,.214,0,w*.85,.197,.604,.044)
    box(pod,'Tapa reforzada',dark,a,.298,0,w*.88,.045,.617,.019)
    for(const d of sides)box(pod,'Cincha',s<0?dark:m.Franjas,a,.222,d*.177,w*.89,.218,.042,.011)
  }
}

function signatureAero(car){
  const {body,opt:o,materials:m}=car
  const raid=o.id==='raptor',drift=o.id==='s15',q=o.id==='julia'
  const dark=m.Grafito,metal=m.Aluminio
  for(const s of sides){
    if(raid||o.id==='apex'){
      const x=s*o.rearAxle,z=o.rear-o.rearArch-.046
      const flap=detachable(car,'Faldilla de tramo',x,o.base+.066,z)
      box(flap,'Goma',dark,0,0,0,o.rearWidth,.364,.035,.01)
      box(flap,'Refuerzo',m.Franjas,0,-.124,-.023,o.rearWidth*.92,.05,.016)
      for(const d of sides)tube(flap,'Remache',metal,[d*.116,.1,0],[d*.116,.1,-.027],.014,8)
    }
    if(raid){
      tube(body,'Defensa tubular',metal,[s*.95,.42,2.38],[s*.55,.704,2.48],.042,10)
      tube(body,'Soporte de defensa',dark,[s*.55,.704,2.48],[s*.55,.465,2.31],.036,10)
      tube(body,'Jaula de caja',m.Franjas,[s*.69,1.58,-.54],[-s*.67,1.1,-1.13],.038,10)
    }else{
      const a=s*(o.axle+o.width*.5-.028)
      const z=q?1.885:1.807
      for(let j=0;j<(drift?2:3);j++){
        const y=.268+j*.071
        patch(body,'Plano de ataque',j===0?m.Franjas:dark,7,2,(u,v)=>
          [lerp(s*.76,a,u),y+.063*u-.052*v,z+.153*v-.073*u-.022*j],[0,1,0])
      }
      if(q||drift){
        const x=s*(o.rearAxle+o.rearWidth*.5-.025)
        plate(body,'Deriva lateral',dark,x,.036,[[.124,-.691],[.336,-.686],[.145,-.399]])
        tube(body,'Canto de talonera',m.Franjas,[s*.897,.131,.672],[x,.131,-.659],.021,8)
      }
    }
  }
  if(raid){
    tube(body,'Arco Safari',metal,[-.55,.704,2.48],[.55,.704,2.48],.042,12)
    box(body,'Patín de aluminio',metal,0,.365,2.271,1.14,.044,.48,.015).rotation.x=-.37
    for(let i=-3;i<=3;i++)box(body,'Ranura de patín',dark,.131*i,.365,2.313,.064,.021,.267,.008).rotation.x=-.37
    for(const s of sides)tube(body,'Protección de umbral',metal,[s*1.058,.44,.72],[s*1.058,.44,-.68],.048,10)
  }else if(o.id==='apex'){
    const pod=detachable(car,'Batería Rally Max',0,.535,2.092)
    box(pod,'Cuna de carbono',dark,0,-.015,-.047,.973,.278,.154,.069)
    for(const i of [-1.5,-.5,.5,1.5]){
      const x=i*.225
      tube(pod,'Aro de largo alcance',metal,[x,0,.002],[x,0,.064],.11,18)
      const lamp=tube(pod,'Óptica de largo alcance',m.Faros,[x,0,.064],[x,0,.085],.092,16,.088)
      lamp.userData.beam=.27;car.lights.push({o:lamp,s:Math.sign(x),amplitude:.27})
    }
  }
}

export function installParts(car,kit={}){
  const moving=[]
  const m=car.materials
  if(kit.lensTint){
    const color=[0,0x24cdff,0xff950a,0xff2a99,0x9cff21][kit.lensTint]
    m.Faros.color.set(color);m.Faros.emissive.set(color)
  }
  if(kit.stopLed&&car.stops.length){
    const [x,y,z]=car.stops[2]??car.stops[0]
    const cy=car.stops[2]?y:y+.074
    box(car.body,'Caja LED',m.Grafito,0,cy,z-.019,.39,.081,.067,.012)
    for(let j=-4;j<=4;j++)box(car.body,'LED de carrera',m.FrenoAlto,j*.04,cy,z-.056,.032,.052,.016)
    m.FrenoAlto.emissive.set(0xff1802)
  }
  if(kit.accessory)roofGear(car,kit.accessory)
  if(kit.bodykit===3&&car.opt.wideKit)signatureAero(car)
  if(kit.wing)fitWing(car,kit.wing)
  if(kit.bodykit===2)unmount(car.body,['Batería frontal'])
  if(kit.bodykit&&!(car.opt.id==='raptor'&&kit.bodykit===3))fitBodykit(car,kit.bodykit)
  if(kit.rims||kit.tires||kit.brakes)for(const w of car.wheels)fitWheel(car,w,kit,moving)
  if(kit.wheelArt)for(const w of car.wheels)wheelAccessory(car,w,kit.wheelArt,moving)
  return moving
}

