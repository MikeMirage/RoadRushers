// Street cars. All dimensions in local metres, +Z forward. Fit glass and
// door cuts to the same continuous rails as the paint, including at the B post.
import {coupeTrim,coupeHeight,coupeGlass} from './cupes.js'
import {saloonTrim,saloonHeight,saloonGlass} from './berlinas.js'
import {suvSpoke,suvTrim,suvHeight,suvGlass} from './suv.js'
import {classicTrim,classicHeight,classicGlass} from './clasicos.js'
import {evSpoke,evTrim,evHeight,evGlass} from './electricos.js'
import {europeTrim,europeHeight,europeGlass} from './europa.js'
import {americanSpoke,americanTrim,americanHeight,americanGlass} from './america.js'
import {stageSpoke,stageTrim,stageHeight,stageGlass} from './tramo.js'
import {jdmSpoke,jdmTrim,jdmHeight,jdmGlass} from './japon.js'
import {grandSpoke,grandTrim,grandHeight,grandGlass} from './turismo.js'
import {asiaSpoke,asiaTrim,asiaHeight,asiaGlass} from './oriente.js'
import {paddockSpoke,paddockTrim,paddockHeight,paddockGlass} from './paddock.js'
import {toyTrim} from './juguetes.js'
import {serviceGlass,serviceHeight,serviceTrim} from './servicio.js'
import {conceptSpoke,conceptTrim,conceptHeight,conceptGlass} from './laboratorio.js'
import {compactTrim} from './compactos.js'
const {PI,sin,cos,abs,max,min,exp}=Math
const clamp=k=>max(0,min(1,k))
const smooth=k=>clamp(k)**2*(3-2*clamp(k))
const bell=k=>exp(-k*k)
export function streetHeight(o,z,t,y,f){
  if(o.street==='saloon')return saloonHeight(o,z,t,y,f)
  if(o.grand)return grandHeight(o,z,t,y,f)
  if(o.asia)return asiaHeight(o,z,t,y,f)
  if(o.street==='suv')return suvHeight(o,z,t,y,f)
  if(o.street==='classic')return classicHeight(o,z,t,y,f)
  if(o.street==='ev')return evHeight(o,z,t,y,f)
  if(o.street==='europe')return europeHeight(o,z,t,y,f)
  if(o.street==='american')return americanHeight(o,z,t,y,f)
  if(o.street==='stage')return stageHeight(o,z,t,y,f)
  if(o.street==='jdm')return jdmHeight(o,z,t,y,f)
  if(o.street==='paddock')return paddockHeight(o,z,t,y,f)
  if(o.street==='service')return serviceHeight(o,z,t,y,f)
  if(o.street==='concept')return conceptHeight(o,z,t,y,f)
  if(o.street==='coupe')return coupeHeight(o,z,t,y,f)
  const baby=o.id==='b95',wide=o.id==='suzuka',classic=o.id==='gulf-gt'
  const q=clamp((z-o.cabin.low[1]+.15)/(o.nose-o.cabin.low[1]+.15)),u=1-q
  const rib=o.crease+(baby?.28:wide?.27:.237)*u
  const a=t*t
  const roll=baby?.036*a+.05*a**4:classic?.012*a+.042*a**6:.019*a+.043*a**5
  const crown=y+(f-y)*smooth((t-(classic?.344:.215))/(classic?.49:.64))
  // The shoulders blend continuously into the scuttle. Keep enough stock
  // above the wheel opening even on the centreline of the rounded arch.
  const swell=baby?.043*(1-a)**2:wide?.025*bell((t-.736)/.172):.009*(1-a)
  const fold=(wide?.021:classic?.008:baby?.005:.014)*bell((t-rib)/.074)
    -(classic?.013:baby?.004:.014)*bell((t-rib-.118)/.123)
  return crown-roll+(swell+fold)*(1-a**3)*sin(PI*q)**2
}
export function streetSpoke(o,surface,parent,m,s,x,R,i,black){
  if(o.pram){
    // A pair of spokes crosses on alternate sides of the hub flange.
    const point=(u,v,d=0)=>{
      const r=R*(.177+.76*v)
      return [s*x*(.875+.116*v+.072*(i%2)*(1-v)-.111*d),r,R*((i%2?1:-1)*(.086-.169*v)+.053*(u-.5))]
    }
    surface('Radio de alambre',m,1,2,point,[s,0,0],parent)
    for(const edge of [0,1])surface('Canto de radio',m,1,1,(u,v)=>point(edge,u,v),[0,0,edge*2-1],parent)
    return
  }
  if(o.id==='recreo'){
    // Deep stamped steel ring with genuine ventilation holes between the ribs.
    const point=(u,v,k=0)=>{
      const t=2*u-1,a=(PI/o.spokes)*t*(.656+.344*min(1,((v-.717)/.134)**2))
      const r=R*(.092+.912*v)
      return [s*x*(.992+.084*cos(PI*v)-.263*sin(PI*v)**3-.13*k),r*cos(a),r*sin(a)]
    }
    surface('Disco de acero',m,5,8,point,[s,0,0],parent)
    for(const e of [0,1])surface('Reborde',black,4,1,(u,v)=>point(e,.571+.296*u,v),[0,0,e*2-1],parent)
    return
  }
  if(o.street==='paddock')return paddockSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.street==='concept')return conceptSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.grand)return grandSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.asia)return asiaSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.street==='jdm')return jdmSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.street==='stage')return stageSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.street==='american')return americanSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.street==='ev')return evSpoke(o,surface,parent,m,s,x,R,i,black)
  if(o.id==='stelva')return suvSpoke(o,surface,parent,m,s,x,R)
  const paddle=o.id==='gulf-gt',hook=o.id==='suzuka',thin=o.id==='stern-a',sign=i%2?1:-1
  const point=(u,v,back=0)=>{
    const w=o.id==='ranger-sv'?.081+.041*v:o.id==='ursa-sv'?.029+.036*v:o.id==='munich'?.026:o.id==='crown'?.039+.02*v:o.id==='ingol'?.058+.049*v:o.id==='vantor'?.035+.021*v:paddle?.063+.184*v**1.35:thin?.023+.023*v:hook?.042+.021*v:.038+.03*(1-v)
    const twist=o.id==='ranger-sv'?.107*v:o.id==='cayen'||o.id==='ursa-sv'?sign*.086*(v-.29):o.id==='munich'?sign*.072*(1-v):o.id==='fiera'?sign*.063*v:o.id==='boxer-s'?.026*v:o.id==='ingol'?.192*v*v:o.id==='azur'||o.id==='fuji'?sign*.089*(v-.237):paddle?.227*v*v:hook?sign*.067*(v-.126):thin?-.072*v:.02*v
    return [s*x*(.895+.117*v-.124*sin(PI*v)+.024*sin(PI*u)-.121*back),R*(.172+.79*v),R*(w*(2*u-1)+twist)]
  }
  surface(paddle?'Pala pulida':'Radio forjado',m,2,5,(u,v)=>point(u,v),[s,0,0],parent)
  for(const k of [0,1])surface('Canto de radio',paddle?black:m,5,1,(u,v)=>point(k,u,v),[0,0,2*k-1],parent)
  if(paddle)surface('Vaciado de pala',black,2,3,(u,v)=>point(.109+.33*u,.452+.436*v,-.159),[s,0,0],parent)
}
function pillar(o){return o.post??(o.id==='b95'?.414:o.id==='gulf-gt'?.388:o.id==='suzuka'?.597:.548)}
export function streetGlass(o,pane,frame,glass,surface,flank,s,accent){
  if(o.street==='saloon')return saloonGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.grand)return grandGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.asia)return asiaGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='suv')return suvGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='classic')return classicGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='ev')return evGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='europe')return europeGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='american')return americanGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='stage')return stageGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='jdm')return jdmGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='paddock')return paddockGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='service')return serviceGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='concept')return conceptGlass(o,pane,frame,glass,surface,flank,s,accent)
  if(o.street==='coupe')return coupeGlass(o,pane,frame,glass,surface,flank,s,accent)
  const baby=o.id==='b95',fast=o.id==='suzuka',post=pillar(o)
  const q=baby?.118:fast?.145:.073, y=baby?.305:fast?.398:.246
  pane(frame,[[q-.032,y],[q,.586],[q+.057,.818],[q+.15,.93],[.838,.944],[.928,.83],[.983,.118],[.601,.122],[q+.099,y-.07]],.009)
  pane(glass,[[q+.003,y+.057],[q+.028,.583],[q+.077,.774],[q+.158,.863],[post+.002,.871],[post-.032,.183],[q+.131,y-.004]],.016)
  pane(glass,[[post+.005,.182],[post+.04,.871],[.832,.876],[.901,.795],[.956,.171],[.74,.171]],.016)
  if(o.doors===4)surface('Montante de custodia',frame,1,5,(u,v)=>flank(q+.155+.02*u+.031*v,y-.061+(.957-y)*v,.02),[s,0,0])
}
// Face and returns of a moulded part. Depth is measured from the bearing
// panel. Keep the lenses and light guides separately addressable by optics.
export function streetBody(c,a){
  const {opt:o,body,sides,paint,ink,accent:A,frame,voidM:black,metal,white,glass,lamp,
    box,bar,surface,relief,detachable,light,cabin,back:B,nose:N,sidePt,mix,width,top}=c
  const {hood,front,rear,up,fore,aft,patch,span,insert,oval,ring,well,seam}=a
  const baby=o.id==='b95',stern=o.id==='stern-a',sport=o.id==='suzuka',gulf=o.id==='gulf-gt'
  const [low,start,w]=o.cabin.low
  const from=o.rear+(o.rearArch??o.arch)+.075,to=o.front-o.arch-.075
  const post=mix(low+o.cabin.rearBend[0],start-o.cabin.frontBend[0],pillar(o)-.014)
  const map=(p,left,right,bottom,ceiling,taper=0,bow=0)=>(u,v,d)=>{
    const i=u*2-1
    return p(mix(left,right,u)-i*taper*(v-.5),mix(bottom,ceiling,v)+bow*(1-i*i),d)
  }
  const dir=(at,s)=>(x,y,d)=>at(s*x,y,d)
  function projector(p,s,x,y,r,power=1,base=.025,ratio=1,axis=fore){
    const n=c.service?7:4
    oval('Cazoleta',frame,p,axis,x,y,r*1.357,r*1.357*ratio,base,n,.002,body,base-.013)
    ring('Reflector de aluminio',metal,p,axis,x,y,r*1.237,r*1.237*ratio,base+.003,.19,c.service?24:12)
    oval('Sombra de la lupa',black,p,axis,x,y,r,r*ratio,base+.005,n,.002)
    const eye=oval('Lupa de cruce',lamp,p,axis,x,y,r*.852,r*.852*ratio,base+.008,n,r*.236,body,base+.002)
    eye.userData.projector=true
    light(eye,s,power)
  }
  function diode(p,s,fn,power=.32,d=.03,n=12,axis=fore){
    const led=relief('Guía diurna',lamp,n,1,(u,v,z)=>p(...fn(u,v),z),axis,d,d-.013,frame)
    led.userData.runningStrip=true
    light(led,s,power)
  }
  function roofLip(length,wid,height,mat=ink){
    const origin=cabin.crown(0,0),g=detachable('Alerón',...origin)
    const point=(u,v,d)=>{
      const t=2*u-1,[x,y,z]=cabin.crown(t*wid,.019)
      return [x,y-origin[1]+height+.022*sin(PI*v)-.022*t*t-d*(.026+.012*sin(PI*v)),z-origin[2]-v*length*(1-.21*t*t)]
    }
    for(const j of [0,1]){
      surface('Visera de portón',j?ink:mat,20,4,(u,v)=>point(u,v,j),[0,1-2*j,0],g)
      surface('Canto de visera',mat,20,1,(u,v)=>point(u,j,v),[0,0,1-2*j],g)
      surface('Punta de visera',mat,4,1,(u,v)=>point(j,u,v),[2*j-1,0,0],g)
    }
    if(height>.032)for(const s of sides){
      const [x,y,z]=point(.5+.353*s,.259,1)
      box('Soporte de visera',ink,x,y-height*.5,z,.035,height+.009,.121,.005,g)
    }
  }
  if(o.toy)return toyTrim(c,{...a,map,dir,projector,diode})
  if(o.street==='service')return serviceTrim(c,{...a,map,dir,projector,diode})
  if(o.street==='paddock')return paddockTrim(c,{...a,map,dir,projector,diode})
  if(o.street==='europe')return europeTrim(c,{...a,map,dir})
  if(o.street==='classic')return classicTrim(c,{...a,map,dir})
  for(const s of sides){
    const dir=[s,0,0],p=(z,y,d)=>sidePt(z,y,s,d)
    const ahead=o.id==='kaze240'||o.id==='hako71'
    const root=ahead?hood(s*.652,o.front+.131):o.street==='jdm'&&o.open?hood(s*w,.287):hood(s*(w-.018),start-o.cabin.frontBend[0]-.183)
    const g=detachable('Retrovisor',...root),x=ahead?.052:baby?.163:o.street==='suv'?.204:.184,h=baby?.153:.137
    bar('Pie de retrovisor',ink,[0,-.024,0],[s*(x-.041),h-.019,-.036],.021,g,8,.015)
    const mirror=(t,y,d)=>[s*(x+t),h+y-.016*(t/.1)**2,-.026+d-.22*t]
    oval('Coquilla',ahead?ink:baby?A:o.id==='ingol'?metal:stern||sport?ink:paint,mirror,fore,0,0,.101,.054,.002,8,.084,g)
    oval('Junta de espejo',ink,mirror,aft,0,0,.101,.054,.002,7,-.011,g)
    oval('Espejo',glass,mirror,aft,0,0,.086,.041,-.012,6,-.007,g)
    // The copper door skin has its own perimeter and a flush release.
    if(o.id==='onix-h')continue
    const belt=z=>top(z,1)-.027,lo=o.base+.131
    const z1=min(to-.019,start-.211)
    // Shut lines meet the pillar centre, then follow the arch tangencies.
    const cut=(z,f)=>[[z,belt(z)],[z+.023*f,.624],[z+.083*f,lo+.089],[z+.156*f,lo+.015]]
    const exit=o.doors===4?from:post
    const rearCut=o.street==='suv'?[[o.rear+.124,belt(o.rear+.124)],[o.rear+.287,.813],[from-.001,.608],[from+.055,lo+.014]]:o.street==='saloon'?[[o.rear+.105,belt(o.rear+.105)],[o.rear+.249,.756],[from-.024,.553],[from+.062,lo+.014]]:cut(exit,1)
    seam('Junta de puerta',frame,p,dir,[...rearCut,...cut(z1,-1).reverse()],.007,.008)
    if(o.doors===4)seam('Pilar de puerta',frame,p,dir,[[post,belt(post)],[post+.01,.623],[post-.013,lo+.025]],.007,.008)
    for(const z of o.id==='sangue'?[post+.161,post-.159]:o.doors===4?[post+.172,o.street==='saloon'||o.street==='suv'?from+.027:from+.173]:[post+.195]){
      const y=belt(z)-.086
      oval('Cazoleta del tirador',frame,p,dir,z,y,.094,.024,.009,4,.001)
      box('Tirador',baby?metal:paint,...p(z,y+.007,.013),.026,.029,.146,.011)
    }
    const sill=(u,v,d)=>p(mix(from-.026,to+.026,u),o.base+.014+.084*v+.039*(1-u)**4,d)
    relief('Talonera',stern||sport?ink:paint,12,2,sill,dir,.026,-.011,frame)
    if(stern||sport)patch('Vivo de estribo',A,sill,dir,.049,.997,.15,.406,.03,14,1)
    if(gulf||baby){
      const line=(u,v,d)=>p(mix(from,to,u),lo-.017+.095*v+.023*(1-u)**2,d)
      patch('Banda lateral',baby?A:ink,line,dir,0,1,0,.113,.009,15,1)
      patch('Trazo de estribo',baby?A:ink,line,dir,.403,1,.227,.893,.011,14,2)
      for(let i=0;i<8;i++)patch('Damero',baby?A:ink,line,dir,.05*i,.05*i+.049,.23+.327*(i%2),.557+.327*(i%2),.01,2,1)
    }else if(stern){
      const band=(u,v,d)=>p(mix(from+.014,.22,u),lo-.023+(.092+.023*v)*(1-u)+v*.056,d)
      for(const [a,b] of [[0,.098],[.127,.196],[.223,1]])insert('Ráfaga lateral',A,band,dir,a,b,0,1,.004,9,1,-.002)
      patch('Carril de techo',ink,cabin.crown,up,s*.893,s*.943,.042,.955,.008,2,16)
    }
    const f=width(N)
    if(o.id==='sakura-na'||o.id==='kaze240'){
      seam('Cierre de capó',frame,hood,up,[[s*.456,start+.041],[s*.382,1.152],[s*.319,N-.194],[s*.261,N-.117],[s*.108,N-.105],[0,N-.108]],.006,.006)
      continue
    }
    if(o.id==='selene4'){
      seam('Cierre de capó',frame,hood,up,[[s*.65,start-.155],[s*.601,1.475],[s*.483,1.742],[s*.394,1.848],[s*.349,1.918],[s*.251,1.955],[s*.156,2.027],[s*.118,2.155],[0,2.162]],.005,.006)
      continue
    }
    seam('Cierre de capó',frame,hood,up,[[s*.64,start-.19],[s*(baby?.475:.563),mix(start,N,.41)],[s*f*.486,N-.071],[s*f*.4,N-.028],[0,N-.028]],.005,.006)
  }
  const tools={...a,map,dir,projector,diode,roofLip}
  if(o.street==='coupe')return coupeTrim(c,tools)
  if(o.street==='saloon')return saloonTrim(c,tools)
  if(o.grand)return grandTrim(c,tools)
  if(o.asia)return asiaTrim(c,tools)
  if(o.street==='suv')return suvTrim(c,tools)
  if(o.street==='ev')return evTrim(c,tools)
  if(o.street==='american')return americanTrim(c,tools)
  if(o.street==='stage')return stageTrim(c,tools)
  if(o.street==='jdm')return jdmTrim(c,tools)
  if(o.street==='concept')return conceptTrim(c,tools)
  if(o.street==='compact')return compactTrim(c,tools)
}
