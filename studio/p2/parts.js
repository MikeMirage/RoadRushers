import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

export const partLabels={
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
  const truck=opt.id==='raptor'||opt.raid,road=opt.id==='velo'
  const r=w.radius,width=w.width,f=width/2,R=w.rimRadius??r*(truck?.546:road?.654:.692)
  const rubber=m.Caucho,dark=m.Interior,silver=m.Aluminio,alloy=m.Llantas
  const shaft=(name,mat,x0,x1,rad,n=28,tip=rad)=>
    tube(spin,name,mat,[s*f*x0,0,0],[s*f*x1,0,0],rad*R,n,tip*R)
  const turn=(name,mat,profile,scale=R,n=32)=>{
    const points=profile.map(([radius,x])=>new T.Vector2(radius*scale,x*f))
    const g=new T.LatheGeometry(points,n)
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
      patch(spin,'Radio forjado',alloy,2,3,path,[s,0,0])
      for(const side of sides)patch(spin,'Canto de radio',rims===3?m.Grafito:alloy,1,3,(u,v)=>path(side>0?1:0,v,u*.105),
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
  const micro=opt.id==='burbuja'||opt.tricycle||opt.pram||opt.rideOn
  const zSeat=micro?fit.back+.099:opt.bed?fit.back+.062:fit?fit.back+.16:truck?-1.907:road?-1.558:-1.749
  const small=opt.street==='europe'||opt.tricycle||opt.rideOn||!!opt.orb
  const mount=opt.rideOn?.272:opt.pram?.326:opt.formula?.159:small?Math.min(fit.width(zSeat)-.099,twin?.356:.39):opt.bed?.601:fit?(twin?.456:.499):truck?.926:road?.509:twin?.425:.589
  const ray=new T.Raycaster(new V(mount,3,zSeat),new V(0,-1,0))
  const seat=ray.intersectObjects(deck,false)[0].point.y
  const zCenter=opt.pram?fit.back-.004:opt.tricycle?fit.back-.116:micro?fit.back+.021:fit?fit.back+.111:back.z+(truck?.222:road?.145:.117)
  const height=seat+(opt.pram?(twin?.251:.17):fit?(twin?.37:.25):twin?.532:.32)+(truck?.064:0)
  const node=detachable(car,twin?'Doble plano':'Puente GT',0,height,zCenter)
  const span=opt.rideOn?.591:opt.pram?.493:opt.formula?(twin?.6:.558):small?Math.max(...opt.hull.map(r=>r[1]))*(twin?.996:.924):fit?(twin?.939:.861):(truck?1.131:road?.942:1.043)+(twin?.075:-.057)
  const rake=twin?.054:.034
  function plane(z,y,chord,depth,mat){
    const section=(u,v,t)=>{
      const x=2*u-1
      const camber=.034*sin(PI*v)
      return [x*span,y+.041*x*x+camber-rake*v-t*depth*(.6+.4*sin(PI*v)),z+chord*(v-.5)+.067*x*x]
    }
    for(const k of [0,1])patch(node,'Ala',k?ink:mat,24,7,(u,v)=>section(u,v,k),[0,k?-1:1,0])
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
  // The nose of an open fork ends well above the projecting front tyre.
  // Follow the raised edge while keeping the passenger steps down low.
  const sillY=base-(aero?.039:.024)
  const chin=opt.tricycle?.619:base,y=chin-(aero?.039:.024)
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
    const path=u=>u<=.75?capAt(nose,s*u/.75,chin+.014):sidePt(lerp(nose,end,4*u-3),chin+.014,s)
    fold(lip,'Plano',40,(u,v,h)=>{
      const [x,,z]=path(u),a=path(max(u-.0125,0)),b=path(min(1,u+.0125))
      const angle=u===0?0:Math.atan2(a[2]-b[2],s*(b[0]-a[0]))
      const d=lerp(-.029,v===0?0:(aero?.082:.047)*(1-.42*u**3),v)
      return [x+s*sin(angle)*d,h*(chin+.023-y),z+cos(angle)*d-nose]
    },s)
    const z0=rear+rearArch*1.081,z1=opt.tricycle?.45:front-arch*1.081
    fold(body,'Talonera',28,(u,v,h)=>{
      const d=lerp(-.048,(aero?.077:.043)*(.68+.32*sin(PI*u)),v)
      const [x,,z]=sidePt(lerp(z0,z1,u),base+.018,s,d)
      return [x,lerp(sillY,base+.041-.015*v,h),z]
    },s)
    if(aero){
      for(let k=0;k<2;k++)patch(lip,'Canard',k?trim:mat,14,3,(u,v)=>{
        const z=lerp(nose-.054,end+.05,u),h=chin+.107+.105*k+.076*u*u-.021*v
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

function fitBodykit(car,level){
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
    const y=opt.tricycle?opt.h+.112:opt.rideOn?base+.137:opt.pram?base+.126:fit?base+.207:truck?.444:evo?.366:road?.316:.371
    const pod=detachable(car,'Rampa de faros',0,y,opt.tricycle?opt.cabin.high[1]-.031:nose+(fit?.12:truck?.231:.136))
    const factor=opt.rideOn?.672:opt.orb?.804:opt.pram?.698:opt.tricycle?.75:opt.formula?.625:opt.street==='europe'?Math.min(1,fit.width(nose)/.717):1
    const size=fit?.092*factor:truck?.131:road?.094:.109
    const cross=-size-.024
    const half=fit?.717*factor:.896
    tube(pod,'Traviesa',ink,[-half,cross,0],[half,cross,0],.033,12)
    for(const s of sides){
      if(opt.tricycle){
        // Crossbar and saddles straddle the two canopy rails above the visor.
        const x=s*.328
        box(pod,'Zapata de capota',ink,x,-.188,-.091,.107,.054,.214,.015)
        tube(pod,'Soporte',ink,[x,-.182,-.149],[x,cross,0],.022)
        tube(pod,'Tirante',m.Aluminio,[x,-.173,-.014],[s*.482,cross,0],.016)
      }else if(fit){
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
        tube(pod,'Cazoleta',ink,[x,0,z-.116],[x,0,z+.012],size*.7,20,size)
        tube(pod,'Bisel',m.Aluminio,[x,0,z+.012],[x,0,z+.037],size,20,size*.915)
        const lamp=tube(pod,'Luz de tramo',m.Faros,[x,0,z+.037],[x,0,z+.052],size*.83,20,size*.797)
        lights.push({o:lamp,s,amplitude:.28})
      }
      for(const z of opt.tricycle?[rear]:[rear,front]){
        const top=base+.169,at=z-(z===rear?opt.rearArch??arch:arch)*1.075
        const x=s*((z===rear?opt.rearAxle??axle:axle)+(fit?0:.029))
        const w=z===rear?opt.rearWidth??width:width
        if(opt.toy){
          const [px,py,pz]=fit.sidePt(at,top-.021,s,-.035)
          tube(body,'Tirante de faldilla',m.Aluminio,[px,py,pz],[x,py,at+.006],.021)
        }
        box(body,'Faldilla',m.Bermellon,x,top*.5+.036,at,w*1.049,top-.072,.039).rotation.x=.132
        box(body,'Remache',ink,x,top-.021,at+.006,w*1.1,.067,.067,.013)
        box(body,'Banda de faldilla',m.Marfil,x,.128,at-.026-.132*(top*.5+.036-.128),w*.91,.032,.014).rotation.x=.132
      }
    }
    return
  }
  const aero=level===3
  if(evo||opt.id==='c7-sport'||opt.id==='s15')unmount(body,['Labio delantero','Canto del splitter'])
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

export function installParts(car,kit={}){
  const moving=[]
  if(kit.wing)fitWing(car,kit.wing)
  if(kit.bodykit===2)unmount(car.body,['Batería frontal'])
  if(kit.bodykit)fitBodykit(car,kit.bodykit)
  if(kit.rims||kit.tires||kit.brakes)for(const w of car.wheels)fitWheel(car,w,kit,moving)
  return moving
}

