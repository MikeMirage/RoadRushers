// Detail pass over the continuous loft. All trim is fitted in panel space.
// Hinge, mirror, wing and spot assemblies are separate for service and damage.
import {hybridBody} from './hibridos.js'
import {homologation} from './homologacion.js'
const {PI,sin,cos,abs,sqrt,min,max}=Math
export function coachwork(c){
 const {opt:o,body,cabin,finish,sides,paint,ink,coal,accent:A,frame,voidM:black,metal,white,amber,rotor,guide,ruby,lamp,tail,red,glass,seat,visor,repeater,
  box,bar,pipe,graphic,surface,relief,roofPaint,mirror,detachable,light,roundLight,stops,group,flaps,
  nose:N,back:B,top,sill,deckPt,sidePt,capAt,rearPt,mix,width,strip,face}=c
 const {id,base,front,rear,arch}=o
 const D=finish('Decoración',o.detail,.41,.15)
 const up=[0,1,0],fwd=[0,0,1],aft=[0,0,-1]
 const frontPt=(x,y,d)=>capAt(N,x/width(N),y,d)
 const ell=(t,n=.88)=>sqrt(1-n*t*t)
 const z1=front-arch*1.14,z0=rear+arch*1.14
 const [,start]=o.cabin.low
 const hood=(x,z,d=0)=>deckPt(z,x/width(z),d)
 const disk=(name,m,x,y,z,r,l,dir=1,p=body)=>bar(name,m,[x,y,z],[x,y,z+dir*l],r,p,20)
 const decal=(m,pts,d=.009)=>graphic('Pintura de capó',m,pts,(z,t)=>deckPt(z,t,d),10)
 const roof=(m,a=-1,b=1,d=.006)=>cabin&&surface('Pintura de techo',m,17,16,(u,v)=>cabin.crown(mix(a,b,u),v,d),up)
 const band=(m,a,b,rear=true)=>{
   strip(m,start-.026,N,a,b)
   roof(m,a,b,.009)
   if(rear&&!o.bed)strip(m,B,o.cabin.low[0]+.026,a,b)
 }
 function flank(s,m,pts,d=.013,name='Pintura lateral'){
   return graphic(name,m,pts,(u,v)=>sidePt(mix(z0,z1,u),mix(base+.047,top(mix(z0,z1,u),1)-.042,v),s,d),7,[s,0,0])
 }
 function slot(s,y,x0,x1,h,m=black,d=.016,taper=0,z=N,name='Conducto'){
   return surface(name,m,12,3,(u,v)=>{
     const a=mix(x0,x1,u)+(v-.5)*(1-u*2)*taper
     return (z===N?frontPt:rearPt)(s*a,y+h*(v-.5)*ell(2*u-1,.18),d)
   },z===N?fwd:aft)
 }
 function grille(w,y,h,count=3,ed=frame,curve=.04){
   for(const [m,k,d] of [[ed,.021,.009],[black,0,.016]])
     slot(1,y,-w-k,w+k,h+2*k,m,d,curve)
   for(let i=1;i<=count;i++)slot(1,y+h*(i/(count+1)-.5),-.96*w,.96*w,.014,ed,.025)
 }
 function ring(s,x,y,r,aux=false){
   const z=frontPt(x,y,0)[2]
   disk('Pozo de faro',ink,s*x,y,z-.102,r*1.19,.136)
   disk('Cerquillo',metal,s*x,y,z+.033,r*1.1,.022)
   disk('Junta óptica',frame,s*x,y,z+.053,r,.014)
   light(disk('Proyector',lamp,s*x,y,z+.066,r*.89,.016),s,aux?.49:1)
 }
 function blade(s,x0,x1,y,h,k,round=.54){
   // The projector and DRL use the exact same aperture as the surround.
   const lens=(u,v,d)=>{
     const t=2*u-1
     return frontPt(s*mix(x0,x1,u),y+h*(v-.5)*ell(t,round)+k*(u-.5),d)
   }
   relief('Óptica delantera',frame,18,5,lens,fwd,.024,-.008,ink)
   const tile=(n,m,a,b,j,l,d)=>surface(n,m,10,2,(u,v)=>lens(mix(a,b,u),mix(j,l,v),d),fwd)
   tile('Cámara de luz',black,.036,.969,.079,.917,.027)
   light(tile('Luz de día',lamp,.047,.951,.155,.312,.034),s,.53)
   for(let j=0;j<2;j++){
     const a=.235+.346*j
     tile('Cerco de lupa',metal,a-.137,a+.137,.31,.863,.031)
     light(tile('Proyector',lamp,a-.104,a+.104,.377,.793,.039),s,j?.79:1)
   }
   tile('Indicador',amber,.888,.956,.346,.811,.038)
 }
 function lensTop(s,x,z,rx,rz,slant=0){
   function at(u,v,d){
     const a=2*u-1,b=2*v-1
     return hood(s*(x+a*rx*ell(b,.6)-slant*b),z+b*rz*ell(a,.63),d)
   }
   relief('Óptica sobre aleta',ink,12,9,at,up,.021,-.012)
   surface('Lente clara',rotor,12,6,(u,v)=>at(.04+u*.92,.055+v*.89,.025),up)
   for(let i=0;i<2;i++){
     const panel=(u,v)=>at(.262+.445*i+.19*(2*u-1)*ell(2*v-1,.6),.5+.246*(2*v-1)*ell(2*u-1,.6),.034)
     light(surface('Lupa',lamp,7,5,panel,up),s,i?.65:1)
   }
   light(surface('Guía de luz',lamp,12,2,(u,v)=>at(.093+.813*u,.822+.066*v,.032),up),s,.48)
 }
 function lift(s,x,dist){
   const z=N-dist,y=hood(x,z)[1]-.014
   const pivot=group(body,'Faro escamoteable',s*x,y,z)
   flaps.push(pivot);Object.assign(pivot.userData,{openX:0,closedX:.78})
   for(const j of sides)graphic('Testero',paint,[[0,-.02],[.242,-.132],[.242,.126]],(a,b)=>[j*.138,b,a],1,[j,0,0],pivot)
   box('Tapa',paint,0,.06,.128,.289,.026,.298,.011,pivot,-.449)
   box('Cazoleta',ink,0,.003,.235,.272,.226,.037,.012,pivot)
   box('Bisel',metal,0,.017,.256,.229,.158,.01,.004,pivot)
   if(id==='rotor'){
     box('Panel de lupas',black,0,.017,.264,.239,.145,.011,.004,pivot)
     for(const k of sides){
       disk('Bisel de lupa',rotor,k*.057,.014,.268,.056,.014,1,pivot)
       light(disk('Proyector abatible',lamp,k*.057,.014,.281,.046,.008,1,pivot),s,s===k?1:.52)
     }
   }else{
     box('Junta de vidrio',black,0,.017,.263,.217,.141,.01,.003,pivot)
     light(box('Proyector',lamp,0,.017,.271,.194,.117,.018,.007,pivot),s)
     for(let j=-3;j<=3;j++)box('Estrías de faro',metal,j*.025,.017,.282,.004,.109,.003,0,pivot)
   }
 }
 function tailPair(s,x,y,r,scale=1){
   const z=rearPt(x,y,0)[2]
   disk('Alojamiento trasero',ink,s*x,y,z+.075,r*1.14,.103,-1)
   disk('Tulipa',ruby,s*x,y,z-.027,r,.017,-1)
   disk('Aro de posición',guide,s*x,y,z-.041,r*.856,.012,-1)
   disk('Óptica de freno',tail,s*x,y,z-.052,r*.68,.011,-1)
   disk('Núcleo',scale===1?ruby:white,s*x,y,z-.063,r*.281,.006,-1)
   stops.push([s*x,y,z-.077])
 }
 function stripTail(s,x0,x1,y,h,k=0,cells=3){
   const p=(u,v,d)=>rearPt(s*mix(x0,x1,u),y+(v-.5)*h*ell(u*2-1,id==='julia'?.69:.321)+k*(u-.4)+(id==='julia'?.036*(1-u)**2:0),d)
   relief('Tulipa de pilotos',ruby,20,5,p,aft,.022,-.004)
   const band=(name,m,a,b,j,l,d)=>surface(name,m,10,1,(u,v)=>p(mix(a,b,u),mix(j,l,v),d),aft)
   band('Firma de posición',guide,.03,.968,.756,.908,.029)
   band('Reversa',white,.047,.217,.242,.532,.031)
   band('Intermitente',amber,.844,.956,.18,.615,.031)
   for(let i=0;i<cells;i++)band('Freno',tail,.247+.586*i/cells,.247+.586*(i+.875)/cells,.19,.63,.033)
   stops.push(p(.558,.481,.048))
 }
 function bumper(z,y,m=metal,h=.063,w=.878){
   const dir=z===B?-1:1
   const p=(u,v,d)=>capAt(z,(2*u-1)*w,y+h*(v-.5),d)
   relief('Paragolpes',m,32,3,p,[0,0,dir],.069,-.013)
 }
 function vents(s,x,z,w,l,count=3){
   const panel=(a,b,d)=>hood(s*(x+w*(a-.5)),z+l*(b-.5),d)
   surface('Conducto de capó',black,6,9,(u,v)=>panel(.08+.84*u+(u-.5)*.098*v,v,id==='delta'?.022:.013),up)
   for(let i=0;i<count;i++)surface('Lama de ventilación',frame,5,1,(u,v)=>panel(.05+.9*u,(i+.43+v*.18)/count,.028+.012*v),up)
 }
 function wing(h,w,chord,m=paint,arch=0,mount=.597,back=.217){
   const z=B+back,y=hood(mount,z)[1],p=detachable('Alerón',0,y,z)
   const path=(u,v,d)=>{
     const x=2*u-1
     return [w*x,h-arch*x*x+.017*sin(PI*v)+d,(v-.5)*chord+.046*x*x-.031]
   }
   for(const j of [0,1]){
     surface('Plano',m,24,5,(u,v)=>path(u,v,-.046*j),[0,j?-1:1,0],p)
     surface('Labio de fuga',j?m:ink,24,1,(u,v)=>path(u,j,-.046*v),[0,0,j?1:-1],p)
     surface('Cierre',m,4,1,(u,v)=>path(j,u,-.046*v),[2*j-1,0,0],p)
   }
   for(const s of sides){
     const x=s*mount
     const h0=h-arch*(mount/w)**2
     box('Pie del ala',ink,x,.005,0,.113,.063,chord*.975,.013,p)
     box('Montante',m,x,h0*.462,-.014,.073,h0+.012,chord*.705,.015,p,.087)
     if(h>.215&&arch===0)box('Deriva',m,s*w,h-.017,0,.034,.153,chord+.031,.012,p,.098)
   }
 }
 if(o.sculpted||o.street)return hybridBody(c,{D,hood,frontPt,highStop,ductPanel,popEighties})
 if(o.homologation)return homologation(c,{D,hood,frontPt,disk,slot,highStop,ductPanel})
 // Lower shell, handles, panel gaps, body-colour mirrors and exhaust closures.
 for(const s of sides){
   const edge=top(start,.98)
   if(id==='buggy')mirror(s,.731,.801,.511)
   else if(id!=='titan')mirror(s,width(start-.15)-.067,edge,start-.162)
   if(!o.open){
     const points=[.026,.047,.928,.958]
     const lines=points.map((t,j)=>{
       const z=mix(z0,z1,t)
       return sidePt(z,j===0||j===3?top(z,1)-.008:base+.105,s,.009)
     })
     for(const j of [0,1,2]){
       const [x,y,z]=lines[j],[X,Y,Z]=lines[j+1]
       surface('Junta de puerta',frame,18,1,(u,v)=>sidePt(mix(z,Z,u)+.007*v*(j!==1),mix(y,Y,u)+.007*v*(j===1),s,.007),[s,0,0])
     }
     if(o.doors){
       const t=id==='julia'?.282:.449
       flank(s,frame,[[t,.098],[t+.004,.098],[t+.032,1],[t+.028,1]],.013,'Pilar central')
     }
     for(const t of o.doors?[.164,.594]:[.174]){
       const z=mix(z0,z1,t),y=top(z,1)-.083
       const [x]=sidePt(z,y,s)
       box('Hueco del tirador',ink,x,y,z,.019,.039,.157,.008)
       box('Tirador',o.square?metal:paint,x+s*.011,y+.01,z,.022,.028,.145,.01)
     }
   }
   if(!o.open&&id!=='titan'&&!o.square){
     const length=N-start-.15
     surface('Cierre de capó',frame,32,1,(u,v)=>{
       const z=start+u*length
       return deckPt(z,s*(.553-.174*u*u+.008*v),.006)
     },up)
   }
   if(!o.raid)surface('Faldón de estribo',ink,20,3,(u,v)=>sidePt(mix(z0,z1,u),base-.019+.073*v,s,.046-.029*v),[s,0,0])
   const y=o.outletY
   for(const dx of id==='volt'||id==='viper'?[]:id==='julia'||id==='vier'?[-.067,.067]:[0]){
     const x=s*(.467+dx),r=dx?.057:.074,z=rearPt(x,y,.062)[2]
     disk('Embellecedor',metal,x,y,z+.195,r,.195,-1)
     disk('Cola de escape',black,x,y,z+.012,r*.811,.02,-1)
   }
 }
 if(!o.raid){
   const lip=(u,v,d)=>capAt(N,(u*2-1)*.969,base+.009+v*.033,d)
   relief('Labio delantero',ink,32,1,lip,fwd,.046,-.017)
   slot(1,base+.072,-.624,.624,.118,ink,.012,.043,B,'Difusor')
 }
 if(o.open){
   const y=top(start,0)-.022,back=o.cabin.high[1],h=o.h
   const glassAt=(t,v,d)=>[(.744-.06*v)*t,mix(y-.04,h,v)-.052*t*t,mix(start,back,v)-.061*t*t+d]
   surface('Marco de luna',ink,14,5,(u,v)=>glassAt(2*u-1,v,0),fwd)
   surface('Parabrisas',glass,14,5,(u,v)=>glassAt((2*u-1)*.953,.083+.856*v,.012),fwd)
   if(c.solar)surface('Banda solar',visor,14,3,(u,v)=>glassAt((2*u-1)*.953,.739+.20*v,.016),fwd)
   for(const s of sides){
     box('Butaca',seat,s*.337,y-.155,-.27,.482,.127,.53,.05)
     box('Respaldo',seat,s*.337,y+.023,-.513,.459,.481,.159,.062,body,-.17)
     box('Reposacabezas',ink,s*.337,y+.291,-.558,.282,.17,.133,.051)
     for(const k of sides)box('Arnés',A,s*.337+k*.118,y+.051,-.412,.052,.393,.038,.012,body,-.174)
     pipe('Arco antivuelco',id==='buggy'?A:metal,[[s*.613,y-.15,-.687],[s*.57,y+.314,-.687],[s*.311,y+.397,-.687],[s*.101,y+.311,-.687],[s*.085,y-.13,-.687]],.033)
   }
   box('Salpicadero',ink,0,y-.059,start-.134,1.312,.097,.276,.027)
   pipe('Volante',ink,Array.from({length:19},(_,j)=>[.34+.14*cos(j*PI/9),y+.14*sin(j*PI/9),start-.321]),.023)
   box('Freno elevado',repeater,0,top(-.938,0)+.013,-.94,.295,.038,.067,.014)
   stops.push([0,top(-.938,0)+.013,-.974])
 }
 // A lamp can turn the corner from either end panel to the side wing.
 // The last part of the curve runs along the skin, with a short rolled edge.
 const fromCorner=(s,z,x,y,d)=>{
   const w=width(z),t=x-w,dir=Math.sign(z)
   if(t<-.003)return capAt(z,s*x/w,y,d)
   const a=capAt(z,s*(w-.003)/w,y,d)
   const b=sidePt(z-dir*max(.029,t),y,s,d)
   if(t>=.029)return b
   const u=(t+.003)/.032
   return a.map((v,i)=>mix(v,b[i],u))
 }
 // Cubic curves give the cut line and the thickness independent tangents.
 const cubic=(t,a,b,c,d)=>mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t)
 const layer=(p,dir)=>(name,m,a,b,lo,hi,d,n=17,h=1)=>surface(name,m,n,h,(u,v)=>{
   const t=mix(a,b,u),y=typeof lo==='number'?lo:lo(u),z=typeof hi==='number'?hi:hi(u)
   return p(t,mix(y,z,v),d)
 },dir)
 const jewel=(p,hint,label,m,x,y,r,w,d,n=7)=>surface(label,m,n,4,(u,v)=>{
   const a=2*u-1,b=2*v-1
   return p(x+r*a*ell(b,.58),y+w*b*ell(a,.58),d+.003*(1-a*a)*(1-b*b))
 },hint)
 // Clipped staggered hexes remain aligned even where the grille tapers.
 const meshGrille=(p,dir,w,h,nx,ny,inside,d)=>{
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const x=(i+.28+.5*(j%2))/nx,y=(j+.5)/ny
     if(!inside(x,y))continue
     surface('Celdilla',rotor,6,1,(u,v)=>{
       const a=u*2*PI+PI/6,r=v?1:.76
       return p(x+cos(a)*w*r/nx,y+sin(a)*h*r/ny,d+v*.002)
     },dir)
   }
 }
 const each=fn=>sides.forEach(fn)
 const swoop=(s,m=A)=>flank(s,m,[[.015,.713],[.393,.49],[.308,.629],[.992,.108],[.593,.229],[.68,.141],[.024,.28]])
 const stripe=(s,m,a,b)=>flank(s,m,[[.015,a],[.988,a],[.987,b],[.015,b]])
 const duct=(s,m=black)=>flank(s,m,[[.04,.154],[.296,.386],[.07,.841],[.005,.789]],.019,'Toma lateral')
 const stopCells=(s,y=.64,w=.332)=>stripTail(s,.797-w,.797,y,.13,.033)
 const barLights=(y,span,z,size=.093,n=4)=>{
   const rack=detachable('Batería de largo alcance',0,y,z)
   box('Travesaño',ink,0,-size-.015,0,span+.195,.073,.127,.016,rack)
   for(let i=0;i<n;i++){
     const x=(i/(n-1)-.5)*span
     roundLight(rack,x,0,.061,size,Math.sign(x),.42)
   }
 }
 // Map a sculpted lamp to its end panel, then continue over the wing.
 // Each row is a cubic control polygon, in metres from the vehicle centre.
 const sweep=(s,z,[x0,x1,x2,x3],lower,upper,taper=0)=>(u,v,d)=>
   fromCorner(s,z,cubic(u,x0,x1,x2,x3)+taper*(1-v)*(1-u),mix(cubic(u,...lower),cubic(u,...upper),v),d)
 function cavity(name,p,hint,m=frame,n=20){
   const band=layer(p,hint)
   relief(name,m,n,3,p,hint,.016,-.007,ink)
   band('Cubeta de lámpara',black,.035,.966,.093,.899,.021,n,3)
   return band
 }
 const projector=(p,s,x,y,w,h,k=1)=>{
   jewel(p,fwd,'Cerquillo elíptico',metal,x,y,w,h,.027,6)
   jewel(p,fwd,'Nido óptico',visor,x,y,w*.835,h*.873,.032,6)
   light(jewel(p,fwd,'Lente lenticular',lamp,x,y,w*.529,h*.622,.036,7),s,k)
 }
 const arcLED=(p,s,x,w,y,r,h,k=.5)=>{
   const arc=(u,v)=>p(x+w*(2*u-1),y+r*(2*u-1)**4+h*v,.043)
   light(surface('Guía LED',lamp,13,1,arc,fwd),s,k)
 }
 const brightTrim=(p,s,key,points,d=.033,m=guide,thick=.083)=>{
   for(let i=1;i<points.length;i++){
     const [a,b]=points[i-1],[c,e]=points[i]
     const slope=abs(a-c)<.025
     surface(key,m,5,1,(t,k)=>p(mix(a,c,t)+(slope?.019*k:0),mix(b,e,t)+(slope?0:k*thick),d),[s*.16,0,key==='Guía de día'?1:-1])
   }
 }
 function rearPanel(s,p,reverse,tip,stop){
   const band=cavity('Tulipa trasera',p,aft,ink)
   band('Cámara rubí',ruby,.056,.944,.128,.86,.024,20,2)
   if(reverse)band('Reversa',white,...reverse,.031,8)
   if(tip)band('Intermitente',amber,...tip,.03,5)
   band('Freno',tail,...stop,.029,14,2)
   stops.push(p((stop[0]+stop[1])/2,(stop[2]+stop[3])/2,.046))
   return band
 }
 function hatch(s,x,low,high,thickness=.009){
   surface('Unión de chapa',frame,2,9,(u,v)=>rearPt(s*(x+thickness*u),mix(low,high,v),.008),aft)
 }
 function deckLip(name,m,xw,z,h,chord,k=.026){
   const g=detachable(name,0,0,z)
   const point=(u,v,q)=>{
     const x=2*u-1, [a,b,c]=deckPt(z+chord*v,x*xw)
     return [a,b+(1-v)*h*(1-.46*x*x)-.004-q*.023,c-z-(1-v)*k]
   }
   for(const t of [0,1]){
     surface('Borde pegado',m,21,2,(u,v)=>point(u,v,t),[0,1-2*t,0],g)
     surface('Remate de extremo',m,2,1,(u,v)=>point(t,u,v),[2*t-1,0,0],g)
   }
   surface('Filo',m,21,1,(u,v)=>point(u,0,v),aft,g)
 }
 function horizontalFins(p,hint,n,mat=frame,a=.084,b=.921){
   for(let j=0;j<n;j++)layer(p,hint)('Lama inclinada',mat,a,b,.129+j*.716/n,.129+(j+.34)*.716/n,.033,9)
 }
 function ribs(s,y,x0,x1,z,m,h,n){
   for(let j=1;j<n;j++)slot(s,y,x0+(x1-x0)*j/n,x0+(x1-x0)*j/n+.006,h,m,.05,0,z,'Estrías de lente')
 }
 function pocket(s,z,x1,x2,y,h,rake=.006,slant=.008){
   return (u,v,d)=>fromCorner(s,z,mix(x1,x2,u)+slant*(v-.5)*(1-2*u),y+rake*(u-.5)+h*(v-.5)*ell(2*u-1,.193),d)
 }
 // Period ribbed glass, separately wired stop and reversing sections.
 function blockTail(s,p,amberTop=true){
   const band=rearPanel(s,p,amberTop?[.085,.454,.139,.358]:[.057,.447,.68,.839],
     amberTop?[.079,.928,.681,.867]:[.498,.938,.681,.839],[.081,.919,.377,.624])
   band('Catadióptrico',guide,.462,.916,.165,.304,.032,9)
   for(const y of [.342,.646])band('Filete de tulipa',ink,.042,.96,y,y+.028,.034,9)
   for(let j=1;j<10;j++)band('Nervio translúcido',ruby,j*.092+.032,j*.092+.047,.389,.617,.034,1)
 }
 function squaredArch(s,axle,rise,inset){
   const p=(u,v)=>{
     const cut=axle===rear?(o.rearArch??arch):arch
     const z=axle+cut*1.157*(2*u-1)
     const low=sill(z)+.013
     const high=mix(low+.022,top(z,1)-rise,min(1,5.2*(1-abs(2*u-1))))
     return sidePt(z,mix(low,high,v),s,.008+inset*(1-v**6)*min(1,7*(1-abs(2*u-1))))
   }
   surface('Hombro ensanchado',paint,40,5,p,[s,0,0])
   surface('Retorno interior',ink,40,1,(u,v)=>{const [x,y,z]=p(u,0);return [x-s*v*(inset+.02),y-.012*v,z]},[0,-1,0])
 }
 function rearPillars(s,foot,reach,t0,w,high){
   const ridge=(u,v)=>{
     const a=hood(s*(reach+u*w),foot,-.012),b=cabin.screen(0,s*mix(t0,1,u),high,.003)
     return [mix(a[0],b[0],v),mix(a[1],b[1],v)+.008*sin(PI*v),mix(a[2],b[2],v)]
   }
   for(const j of [0,1])surface('Contrafuerte de luneta',paint,16,2,(u,v)=>{
     const [x,y,z]=ridge(j,u)
     return [x,mix(hood(x,z)[1]-.024,y,v),z]
   },[s,0,0])
   surface('Cresta de pilar',paint,5,16,ridge,up)
 }

 // Four P8 shells. Sample the deck, glass and each side panel in their own
 // coordinates so the fitted parts keep a stable seat after a skin change.
 function shutterBank(z0,z1,w,n,material=frame){
   const f=(u,v,d)=>hood(w*(u*2-1),mix(z0,z1,v),d)
   surface('Rejilla de motor',black,16,8,(u,v)=>f(u,v,.009),up)
   for(let i=0;i<n;i++)surface('Persiana de motor',material,12,2,
     (u,v)=>f(.016+.968*u,(i+.06+.74*v)/n,.017+.02*(1-v)),up)
 }
 function slattedGlass(n,material){
   for(let i=0;i<n;i++){
     const face=(u,v,d)=>cabin.screen(0,(2*u-1)*.906,.084+.867*(i+v*.858)/n,d+.036*(1-v))
     surface('Lama de luneta',material,14,2,(u,v)=>face(u,v,.026),[0,1,-1])
     surface('Borde de lama',ink,14,1,(u,v)=>face(u,0,.026-.014*v),aft)
   }
 }
 function highStop(y,z=B-.008){
   stops.push([0,y,z-.016])
   box('Alojamiento de freno',ink,0,y,z,.341,.039,.028,.005)
   box('Freno elevado',repeater,0,y,z-.014,.315,.021,.012,.003)
 }
 function ductPanel(s,outline,offset,name='Conducto lateral',m=black,n=6){
   return graphic(name,m,outline,(z,y)=>sidePt(z,y,s,offset),n,[s,0,0])
 }
 function popEighties(s,x,z,w){
   const y=hood(s*x,z)[1]-.004,p=group(body,'Faro escamoteable',s*x,y,z)
   const single=id==='sakura-na',closed=single?.96:.78,r=cos(closed),t=sin(closed)
   flaps.push(p);Object.assign(p.userData,{openX:0,closedX:closed})
   // Inverse hinge transform of the real bonnet. In the down position its
   // surface and the surrounding panel have the same slope at all 4 edges.
   const lid=(u,v,d)=>{
     const X=(2*u-1)*w*.5*(1-.042*v)
     const point=hood(s*x+X,z+.295*v,d)
     const Y=point[1]-y,Z=point[2]-z
     return [X,Y*r+Z*t,Z*r-Y*t]
   }
   surface('Párpado abatible',paint,10,8,(u,v)=>lid(u,v,.011),up,p)
   // A continuous return helps read the lid even under strong reflections.
   for(const edge of [0,1])for(const along of [false,true]){
     surface('Junta de tapa',ink,12,1,(u,v)=>{
       const t=edge===0?.015*v:1-.015*v
       return along?lid(t,single?.015+.97*u:u,.013):lid(u,t,.013)
     },up,p)
   }
   // All four edges of the sloped front share their vertices with the
   // cheeks, the lid return and the recessed floor. The optical sockets
   // sit on the flat part below the reveal, inside the swept envelope.
   const seat=single?.233:id==='cuneo'?.254:.243,baseY=-.18
   function section(u,v,row){
     const [X,Y,Z]=lid(u,v,.011)
     const frontZ=mix(lid(u,0,.011)[2],seat,v)
     if(row===0)return [X,Y,Z]
     if(row===1)return [X,Y-.022,Z]
     if(row===2)return [X,Y-.026-.70*max(0,Z-frontZ),frontZ]
     return [X,mix(-.078,baseY,v),frontZ]
   }
   surface('Cejilla',paint,10,1,(u,v)=>section(u,1,v),fwd,p)
   surface('Fondo óptico',ink,10,2,(u,v)=>section(u,1,1+Math.round(2*v)),fwd,p)
   for(const j of [0,1]){
     surface('Costado de faro',paint,8,3,
       (u,v)=>section(j,u,Math.round(3*v)),[2*j-1,0,0],p)
   }
   surface('Suelo de faro',black,10,8,(u,v)=>section(u,v,3),[0,-1,0],p)
   surface('Cierre de bisagra',black,10,3,(u,v)=>section(u,0,Math.round(3*v)),aft,p)

   // Separate tapered rubber seat, spun retaining bezel and convex glass.
   // Raise the outer lamp with the shoulder so the bonnet clears both rims.
   for(const k of single?[s]:sides){
     const outer=s===k,dx=single?0:k*w*.226,R=w*(single?.323:.201)
     const cy=single?.036:id==='cuneo'?(outer?.022:.019):(outer?.027:.02)
     const radial=(name,m,profile)=>surface(name,m,32,profile.length-1,(u,v)=>{
       const [radius,h]=profile[Math.round(v*(profile.length-1))]
       return [dx+cos(2*PI*u)*R*radius,cy+sin(2*PI*u)*R*radius,seat+h]
     },fwd,p)
     radial('Aro de retención',black,[[1.05,-.003],[1.018,.006],[.961,.009],[.815,.007]])
     radial('Bisel de foco',metal,[[.959,.007],[.923,.012],[.868,.012],[.817,.007]])
     const lens=surface('Faro de largo alcance',lamp,12,12,(u,v)=>{
       const a=2*u-1,b=2*v-1,U=a*sqrt(1-b*b*.5),V=b*sqrt(1-a*a*.5)
       return [dx+U*R*.839,cy+V*R*.839,seat+.008+.011*(1-U*U-V*V)]
     },fwd,p)
     lens.userData.circuit=outer?'low':'high'
     light(lens,s,outer?1:.71)
   }
 }
 function deltaWing(){
   const z=B+.269,y=hood(.514,z)[1]
   const p=detachable('Alerón',0,y,z)
   const path=(u,v,h)=>{
     const t=u*2-1,k=abs(t)
     return [.967*t,.272-.038*k+.046*Math.pow(k,8)+.026*sin(PI*v)-.035*h,
       -.181+.241*k+v*(.361-.183*k)]
   }
   for(const j of [0,1]){
     surface('Ala en delta',paint,28,5,(u,v)=>path(u,v,j),[0,1-2*j,0],p)
     surface('Borde de ataque',paint,28,1,(u,v)=>path(u,j,v),[0,0,j*2-1],p)
     surface('Extremo',paint,5,1,(u,v)=>path(j,u,v),[j*2-1,0,0],p)
   }
   for(const s of sides){
     const x=s*.514
     box('Base de ala',ink,x,0,.058,.118,.052,.224,.016,p)
     for(const j of sides)surface('Soporte inclinado',paint,2,3,(u,v)=>
       [x+s*(.098*v+.036*j),-.019+.267*v,-.041+.15*v+u*(.208-.096*v)],[s*j,0,0],p)
     for(const j of [0,1])surface('Canto del soporte',paint,2,3,(u,v)=>
       [x+s*(.098*v+.036*(2*u-1)),-.019+.267*v,-.041+.15*v+j*(.208-.096*v)],[0,0,2*j-1],p)
   }
 }
 const litSlot=(s,x0,x1,y,h,k=1)=>light(slot(s,y,x0,x1,h,lamp,.037,.01,N,'Luz de alcance'),s,k)

 switch(id){
 case 'miura':{
   // The SV's lens sits nearly flat on the curved wing, without eyelash trim.
   highStop(.685)
   slattedGlass(8,ink)
   grille(.602,.27,.129,1,ink,.038)
   each(s=>{
     const lens=(a,b,d)=>hood(s*(.641+.136*a-.009*b),1.744+.193*b,d)
     const ellipse=(name,m,r,h,off)=>{
       const point=(u,v)=>{
         const a=2*u-1,b=2*v-1
         const q=a*ell(b,.5),w=b*ell(a,.5)
         return lens(q*r,w*r+off,h+.011*(1-q*q-w*w))
       }
       return surface(name,m,10,9,point,up)
     }
     ellipse('Cuenco ovalado',ink,1.072,.012,0)
     ellipse('Fondo de faro',black,.998,.019,0)
     ellipse('Bisel de faro',metal,.795,.026,.09)
     ellipse('Junta de lámpara',rotor,.738,.031,.09)
     light(ellipse('Óptica oval',lamp,.689,.041,.056),s)
     slot(s,.269,.398,.589,.084,metal,.022,.014)
     litSlot(s,.417,.522,.269,.067,.42)
     slot(s,.269,.528,.59,.063,amber,.039)
     const vent=(u,v,d)=>hood(s*(.081+.264*u),1.492+.281*v-.018*u,d)
     surface('Boca de capó',ink,7,8,(u,v)=>vent(u,v,.012),up)
     for(let j=0;j<7;j++)surface('Branquia',rotor,6,1,(u,v)=>vent(.038+.928*u,(j+.25+.34*v)/7,.018+.009*v),up)
     strip(A,start-.013,N-.054,s*.012,s*.062,s*.014,s*.046)
     roof(A,s*.012,s*.068)
     strip(A,B,o.cabin.low[0]+.012,s*.014,s*.056)
     flank(s,D,[[.005,.004],[.992,.007],[.988,.146],[.028,.24]],.02,'Pintura de estribo')
     flank(s,black,[[.053,.037],[.133,.097],[.057,.193],[.034,.17]],.028,'Respiración de estribo')
     const rear=pocket(s,B,.327,.793,.55,.163,.008,.017)
     const band=cavity('Bisel de piloto',rear,aft,metal,14)
     band('Máscara de piloto',ink,.037,.97,.113,.91,.026,12,2)
     band('Freno',tail,.074,.668,.188,.833,.031,9,2)
     band('Reversa',white,.094,.261,.262,.734,.037,4)
     band('Intermitente',amber,.718,.937,.188,.847,.032,4)
     for(let k=1;k<=5;k++)band('Prisma',ruby,.257+.064*k,.268+.064*k,.216,.8,.034,1)
     stops.push(rear(.478,.56,.043))
   })
   slot(1,.381,-.689,.689,.044,ink,.026,.022,B,'Paragolpes')
   shutterBank(-2.02,-1.734,.509,4)
   break
 }
 case 'cuneo':{
   // Two covered lamps per side, a low separate sidelight and pyramidal
   // quarter intakes with an open leading face.
   highStop(.682)
   deltaWing()
   shutterBank(-1.69,-1.083,.436,7)
   grille(.735,.255,.119,0,ink,.062)
   slot(1,.338,-.798,.798,.024,ink,.018,.001)
   slot(1,.184,-.797,.797,.034,paint,.043,.025)
   each(s=>{
     popEighties(s,.59,1.35,.353)
     const screen=(u,v,d)=>hood(s*(.423+.307*u-.014*v),1.731+.213*v-.02*u,d)
     const lens=cavity('Recuadro de posición',screen,up,ink,10)
     lens('Reflector de posición',metal,.056,.947,.124,.869,.024,10)
     const marker=lens('Luz de posición',lamp,.07,.921,.158,.832,.027,10,3)
     marker.userData.circuit='marker'
     light(marker,s,.09)
     lens('Indicador',amber,.491,.865,.161,.829,.032,8,5)
     for(let i=0;i<6;i++)lens('Nervio de indicador',white,.51+.064*i,.516+.064*i,.18,.81,.034,1,5)
     slot(s,.257,.302,.518,.144,ink,.024,.012,N,'Marco de antiniebla')
     slot(s,.257,.319,.501,.119,rotor,.029,.008,N,'Cubeta de antiniebla')
     const fog=litSlot(s,.331,.491,.257,.094,.48)
     Object.assign(fog.userData,{circuit:'fog',dipped:true})
     for(const y of [.222,.255,.288])slot(s,y,.532,.723,.009,rotor,.026,0,N,'Lama de rejilla')
     squaredArch(s,front,.022,.041)
     squaredArch(s,rear,.026,.048)
     ductPanel(s,[[.383,.425],[-.105,.57],[-.236,.694],[-.612,.752],[-.612,.411],[-.266,.412]],.013,'Conducto NACA',frame)
     ductPanel(s,[[.308,.437],[-.096,.534],[-.264,.65],[-.57,.716],[-.564,.443]],.021)
     ductPanel(s,[[-.399,.577],[-.564,.7],[-.564,.443],[-.454,.448]],.028,'Garganta NACA')
     const shoulder=(u,v,d)=>{
       const x=.659+(.264-.029*v)*u+.019*v
       return hood(s*x,-.567-.785*v,d)
     }
     const scoop=(u,v)=>shoulder(u,v,.134*(1-v)+.026-.014*u)
     surface('Cubierta de toma',paint,6,10,scoop,up)
     for(const k of [0,1])surface('Pared de toma',paint,9,2,(u,v)=>shoulder(k,u,mix(-.016,.134*(1-u)+.026-.014*k,v)),[s*(2*k-1),0,0])
     surface('Boca del colector',black,8,3,(u,v)=>shoulder(u,0,v*(.147-.013*u)),fwd)
     for(const v of [.34,.67])surface('Rejilla de toma',rotor,7,1,(u,d)=>shoulder(u,-.004,.144*v+d*.007),fwd)
     surface('Pintura lateral',A,24,1,(u,v)=>sidePt(mix(z0,z1,u),base+.096+.023*v,s,.02),[s,0,0])
     slot(s,.575,.283,.847,.216,black,.013,.048,B)
     const p=sweep(s,B,[.315,.496,.701,.834],[.513,.461,.487,.55],[.648,.675,.68,.649],.014)
     const lamps=rearPanel(s,p,[.058,.211,.18,.805],[.691,.934,.167,.831],[.244,.662,.211,.818])
     for(const x of [.216,.665])lamps('Tabique',ink,x,x+.022,.096,.919,.037,2)
     for(let j=0;j<3;j++)lamps('Prisma de cola',ruby,.283,.628,.267+.142*j,.298+.142*j,.038,8)
     slot(s,.344,.336,.83,.087,frame,.037,.046,B)
   })
   break
 }
 case 'testa':{
   // Wide rear haunches. The five horizontal strakes fan out in depth
   // and in height as they feed the two side radiators.
   highStop(.754)
   shutterBank(-2.024,-1.121,.55,12,ink)
   slot(1,.59,-.885,.885,.205,black,.012,.023,B)
   grille(.749,.314,.192,4,frame,.021)
   for(let i=-3;i<=3;i++)slot(1,.314,.092*i-.006,.092*i+.006,.175,rotor,.027)
   const inlet=(u,v)=>hood(.819*(u-.5),1.232+.096*v,.012)
   surface('Rejilla de capó',ink,22,3,inlet,up)
   each(s=>{
     popEighties(s,.617,1.652,.39)
     const f=pocket(s,N,.418,.757,.329,.138,-.013,.017)
     const optic=cavity('Bloque de cruce',f,fwd,frame,11)
     optic('Fondo blanco',white,.067,.727,.151,.856,.028,8)
     optic('Intermitente',amber,.742,.935,.123,.865,.031,5)
     const fixed=light(optic('Lámpara inferior',lamp,.093,.681,.202,.777,.034,9,3),s,.81)
     Object.assign(fixed.userData,{circuit:'fixed',dipped:true})
     for(let i=1;i<=6;i++)optic('Costilla óptica',rotor,.068+.129*i,.074+.129*i,.124,.848,.036,1)
     const scoop=(u,v,d)=>{
       const z=mix(.714-.144*v,-.812+.034*v,u)
       return sidePt(z,.426+.046*u*u+(v-.5)*(.083+.392*u**1.37),s,d)
     }
     surface('Admisión de radiador',black,26,5,(u,v)=>scoop(u,v,.019),[s,0,0])
     for(let j=0;j<5;j++){
       const p=(u,v,d)=>scoop(u,(j+.086+.536*v)/5,d+.008*v)
       surface('Lama de puerta',paint,20,2,(u,v)=>p(u,v,.026+.031*u),[s,0,0])
       surface('Retorno de lama',paint,20,1,(u,v)=>p(u,1,.012+v*(.014+.031*u)),up)
     }
     surface('Cierre de admisión',paint,2,6,(u,v)=>scoop(1,v,.06*u+.01),[0,0,-1])
     rearPillars(s,-1.992,.585,.793,.184,.908)
     const p=pocket(s,B,.352,.853,.589,.167,.002,.003)
     const b=rearPanel(s,p,[.083,.306,.125,.841],[.727,.936,.129,.854],[.326,.711,.146,.833])
     b('Línea de posición',guide,.348,.69,.31,.421,.034,8)
     for(let j=0;j<11;j++)b('Estría de piloto',ruby,.329+.032*j,.335+.032*j,.186,.806,.033,1)
     graphic('Pintura de aleta',A,[[.817,.965],[.059,.816],[-1.052,.826],[-1.516,.879],[-.818,.946]],
       (z,x)=>deckPt(z,s*x,.013),14,up)
   })
   for(let j=0;j<6;j++)slot(1,.503+j*.034,-.876,.876,.013,ink,.047,0,B,'Lama de pilotos')
   for(let j=-5;j<=5;j++)slot(1,.589,.061*j-.005,.061*j+.005,.19,rotor,.027,0,B)
   break
 }
 case 'vector':{
   highStop(.755)
   slattedGlass(5,frame)
   deckLip('Alerón',paint,.97,B+.008,.111,.202,.021)
   const hatch=(u,v,d)=>cabin.crown((u*2-1)*.57,.158+.686*v,d)
   surface('Junta de escotilla',black,12,8,(u,v)=>hatch(u,v,.01),up)
   surface('Escotilla de cristal',glass,12,8,(u,v)=>hatch(.029+.942*u,.039+.922*v,.015),up)
   slot(1,.244,-.817,.817,.131,black,.019,.024)
   slot(1,.171,-.831,.831,.023,frame,.029)
   slot(1,.591,-.844,.844,.228,black,.018,.027,B)
   shutterBank(-1.958,-1.658,.704,3,frame)
   each(s=>{
     const lid=(u,v,d)=>hood(s*(.399+.356*u-.018*v),1.693+.311*v-.059*u,d)
     surface('Contorno de escudo',frame,9,9,(u,v)=>lid(u,v,.012),up)
     surface('Panel de faro',paint,10,10,(u,v)=>lid(.034+.933*u,.033+.934*v,.017),up)
     const a=pocket(s,N,.416,.823,.245,.128,.009,.016)
     const f=cavity('Óptica frontal',a,fwd,frame,12)
     f('Reflector de aluminio',metal,.059,.921,.123,.871,.028,8)
     for(const i of [0,1])light(f('Foco rectangular',lamp,.075+i*.332,.379+i*.332,.18,.829,.033,8,2),s,i?.58:1)
     f('Indicador',amber,.755,.932,.17,.873,.036,5,2)
     ductPanel(s,[[1.89,.313],[2.045,.313],[2.045,.359],[1.89,.359]],.017,'Marcador',amber,3)
     const pipe=[[-.155,.261],[-.252,.683],[-.813,.769],[-.529,.326]]
     ductPanel(s,pipe,.016,'Bisel de admisión',frame)
     ductPanel(s,[[-.197,.296],[-.283,.653],[-.772,.734],[-.509,.36]],.026)
     ductPanel(s,[[-.394,.582],[-.753,.722],[-.493,.367]],.032,'Canal',ink)
     const color=[D,red,A]
     for(let j=0;j<3;j++){
       const y=.243+.101*j
       ductPanel(s,[[.737,y],[.677,y+.082],[-.132-j*.016,y+.125],[-.092-j*.016,y+.044]],.021,'Pintura lateral',color[j])
     }
     for(let j=0;j<4;j++){
       const z=-.637-.123*j
       surface('Pintura de aleta',j<2?A:j===2?red:D,7,2,(u,v)=>
         hood(s*mix(.684+.033*j,.904,u),z-.103*v+.101*u,.014),up)
     }
     const p=pocket(s,B,.329,.897,.607,.191,.019,.046)
     const bar=cavity('Piloto doble',p,aft,frame,13)
     bar('Freno',tail,.06,.914,.553,.839,.034)
     bar('Luz inferior',guide,.067,.927,.154,.421,.036)
     bar('Reversa',white,.082,.24,.174,.391,.039,5)
     bar('Intermitente',amber,.73,.915,.155,.412,.041,6)
     stops.push(p(.555,.712,.044))
   })
   for(let j=-3;j<=3;j++)box('Difusor',ink,.131*j,.194,B-.015,.016,.129,.199,0,body,.122)
   break
 }
 case 'julia':{
   // Scudetto, rolled surround and a recessed grille clipped to the curved V.
   const spread=v=>.014+.226*v**.68+.017*sin(PI*v)
   const shield=(u,v,d)=>{
     const t=2*u-1
     return frontPt(t*spread(v),.215+.445*v-.038*v*t*t+.009*t*t,d+.018*(1-t*t))
   }
   relief('Escudo triangular',metal,18,9,shield,fwd,.039,-.007,ink)
   const cell=(u,v,d)=>frontPt((2*u-1)*.231,.244+.393*v,d+.018*(1-(2*u-1)**2))
   layer(shield,fwd)('Garganta del escudo',ink,.032,.968,.052,.964,.04,12,7)
   layer(shield,fwd)('Malla de escudo',black,.055,.945,.082,.941,.042,14,6)
   meshGrille(cell,fwd,.55,.62,9,9,(x,y)=>abs(x-.5)*.462<spread(y)*.9-.023&&y<.94-.24*(x-.5)**2,.045)
   disk('Bisel del medallón',metal,0,.657,N+.035,.058,.019)
   disk('Medallón esmaltado',ink,0,.657,N+.054,.046,.009)
   disk('Corazón del medallón',D,0,.657,N+.063,.026,.004)
   // Body-colour tail with a black diffuser, two reflector blades and a floating lip.
   const aftLine=(u,v,d)=>rearPt(.744*(2*u-1),.169+.164*v-.048*(2*u-1)**4,d)
   relief('Difusor de cola',ink,23,3,aftLine,aft,.025,-.004,frame)
   for(const a of [-.291,-.145,0,.145,.291])box('Aleta de difusor',frame,a,.216,B-.042,.017,.144,.105,0,body,.13)
   const inset=(u,v,d)=>rearPt((.385-.075*v)*(2*u-1),.403+.22*v+.011*(2*u-1)**2,d)
   layer(inset,aft)('Hueco de matrícula',frame,.014,.986,.025,.979,.009,18,4)
   layer(inset,aft)('Soporte de matrícula',ink,.036,.964,.058,.926,.013,18,4)
   disk('Cierre del maletero',metal,0,.733,B-.017,.053,.008,-1)
   disk('Tapón esmaltado',ink,0,.733,B-.026,.042,.007,-1)
   const flap=detachable('Alerón',0,0,B)
   const lip=(u,v,t)=>{
     const x=2*u-1,z=B+.018+.056*v
     const [a,b,c]=deckPt(z,.893*x)
     return [a,b+.05*(1-v)*(1-.62*x*x)-.003-.018*t,c-B-.051*(1-v)]
   }
   for(const k of [0,1])surface('Labio de carbono',ink,32,2,(u,v)=>lip(u,v,k),[0,1-k*2,0],flap)
   surface('Canto del labio',frame,32,1,(u,v)=>lip(u,0,v),aft,flap)
   each(s=>{
     const intake=(u,v,d)=>{
       const x=.128+.102*v+.623*u-.18*u*v-.023*(2*u-1)**2*(1-v)
       return frontPt(s*x,.223+.175*v-.022*(2*u-1)**4+.022*u,d)
     }
     relief('Boca lateral',ink,15,3,intake,fwd,.024,-.009)
     layer(intake,fwd)('Toma de freno',black,.036,.965,.092,.917,.027,14,3)
     meshGrille(intake,fwd,.538,.633,12,4,(x,y)=>x>.061&&x<.948&&y<.903,.031)
     layer(intake,fwd)('Nervio de toma',frame,.035,.972,.409,.486,.042)
     const eye=(u,v,d)=>{
       const x=cubic(u,.246,.43,.698,.881)+.035*(v-.5)*(1-u)
       const low=cubic(u,.519,.472,.441,.674)
       const high=cubic(u,.574,.658,.688,.683)
       return fromCorner(s,N,x,mix(low,high,v),d)
     }
     const front=layer(eye,fwd)
     relief('Óptica italiana',ink,24,2,eye,fwd,.017,-.009,frame)
     front('Bisel de faro',rotor,.018,.96,.063,.921,.02,24,3)
     front('Fondo ahumado',black,.031,.941,.116,.862,.023,25,3)
     front('Filo superior',metal,.081,.91,.852,.896,.026,18)
     for(let j=0;j<3;j++){
       const x=[.202,.408,.61][j],w=[.097,.101,.092][j]
       const lower=t=>.169+.426*(2*t-1)**4
       const upper=t=>lower(t)+.127+.059*(2*t-1)**2
       jewel(eye,fwd,'Cerco de proyector',rotor,x,.551,w*.711,.218,.028,5)
       jewel(eye,fwd,'Cristal de proyección',visor,x,.55,w*.554,.167,.033,5)
       const lens=jewel(eye,fwd,'Lupa de cruce',j===1?lamp:white,x+.007,.554,w*(j===1?.428:.313),j===1?.129:.067,.039,5)
       if(j===1)light(lens,s)
       light(front('Arco diurno',lamp,x-w,x+w,lower,upper,.043,14),s,.42)
     }
     front('Ámbar lateral',amber,.756,.886,.354,.49,.03,6)
     const backLens=(u,v,d)=>{
       const x=cubic(u,.174,.378,.694,.965)+.046*(1-v)*(1-u)
       const low=cubic(u,.722,.729,.549,.801)
       const high=cubic(u,.756,.825,.866,.811)
       return fromCorner(s,B,x,mix(low,high,v),d)
     }
     const tailLayer=layer(backLens,aft)
     relief('Óptica envolvente',ink,28,2,backLens,aft,.018,-.01)
     tailLayer('Tulipa granate',ruby,.014,.978,.06,.941,.022,30,3)
     tailLayer('Interior de piloto',black,.042,.897,.181,.808,.025,25,2)
     tailLayer('Guía superior',guide,.04,.946,.728,.852,.031,25)
     tailLayer('Codo de luz',guide,.75,.937,t=>.092+.634*t*t,t=>.222+.632*t*t,.032,11)
     tailLayer('Guía inferior',guide,.147,.752,t=>.106+.286*(1-t)**4,t=>.232+.296*(1-t)**4,.032,22)
     tailLayer('Reversa',white,.203,.433,.435,.57,.029,9)
     tailLayer('Freno',tail,.473,.827,.32,.638,.03,12,2)
     tailLayer('Unión del portón',frame,.423,.438,.016,.98,.035,2)
     stops.push(backLens(.658,.493,.047))
     const glassLine=(u,v,d)=>rearPt(s*(.527+.202*u),.37+.018*u+v*.032*ell(u*2-1),d)
     relief('Catadióptrico',ruby,10,1,glassLine,aft,.022,-.002)
     slot(s,.405,.384,.745,.007,frame,.012,.008,B,'Cierre de paragolpes')
     vents(s,.373,1.509,.149,.317,4)
     flank(s,A,[[.05,.485],[.87,.283],[.693,.205],[.823,.043],[.655,.056],[.527,.21]])
     flank(s,D,[[.06,.507],[.96,.321],[.906,.291]],.022)
     flank(s,ink,[[.813,.605],[.927,.747],[.953,.767],[.913,.646]],.021,'Branquia')
     flank(s,metal,[[.838,.636],[.927,.722],[.917,.688]],.026,'Nervio lateral')
   })
   strip(A,start,N,-.223,.071);strip(D,start,N,.086,.115)
   roof(ink)
   break}
 case 'vier':{
   each(s=>{
     const kidney=(u,v,d)=>{
       const k=2*v-1,t=2*u-1,w=.318+.015*k-.056*k**6
       return frontPt(s*(.017+.021*k**4+w*u+.018*(1-v)),.191+.49*v-.018*t*t*k-.036*u*v,d+.023*(1-u))
     }
     const insert=cavity('Riñón independiente',kidney,fwd,ink)
     insert('Bisel satinado',rotor,.034,.972,.032,.97,.024,15,6)
     insert('Canal vertical',black,.061,.94,.063,.942,.028,15,7)
     horizontalFins(kidney,fwd,8,frame)
     for(let k=0;k<3;k++)insert('Listón tricolor',[D,A,red][k],.58+k*.085,.649+k*.085,.735,.786,.04,2)
     const head=sweep(s,N,[.346,.527,.707,.953],[.547,.509,.532,.706],[.606,.672,.707,.713],.024)
     const glass=cavity('Faro láser',head,fwd)
     glass('Ceja',metal,.12,.853,.827,.879,.026)
     for(let i=0;i<2;i++){
       const x=.216+.298*i
       projector(head,s,x,.59,.119,.222,i?.65:1)
       light(surface('Garfio de día',lamp,9,1,(u,v)=>head(x+(u-.5)*.274,.164+.541*abs(2*u-1)**2.53+.118*v-.057*u,.044),fwd),s,.41)
     }
     const duct=(u,v,d)=>frontPt(s*(.364+.067*v+u*(.395-.132*v)),.205+.243*v-.036*u*u+.057*u,d)
     const throat=cavity('Freno delantero',duct,fwd,frame,12)
     horizontalFins(duct,fwd,3)
     throat('Perfil de carbono',ink,.615,.747,.09,.93,.046,3,3)
     slot(s,.389,.743,.802,.244,black,.018,.022)
     const back=sweep(s,B,[.204,.401,.771,.967],[.739,.729,.613,.787],[.797,.819,.875,.808],.012)
     const band=rearPanel(s,back,[.237,.453,.381,.53],null,[.454,.809,.301,.667])
     brightTrim(back,s,'Sable exterior',[[.059,.622],[.351,.64],[.701,.699],[.869,.651],[.736,.363],[.648,.236],[.408,.187]],.033,guide,.134)
     band('Límite de tapa',frame,.41,.428,.02,.952,.037,2)
     slot(s,.363,.544,.787,.024,ruby,.023,.017,B)
     slot(s,.373,.748,.786,.277,ink,.031,.036,B)
     for(let i=0;i<2;i++){
       const t=.265+i*.214
       flank(s,A,[[t,.061],[t+.147,.061],[t+.063,.764],[t-.073,.728]])
     }
     flank(s,ink,[[.822,.708],[.942,.818],[.963,.785],[.887,.344],[.847,.275],[.88,.698]],.021,'Respiradero')
     stripe(s,D,.007,.076)
     surface('Surco longitudinal',ink,7,19,(u,v)=>hood(s*(.193+.084*u+.129*v),1.103+.744*v,.011),up)
   })
   disk('Medallón',metal,0,.676,N+.025,.048,.019)
   disk('Núcleo',D,0,.676,N+.044,.036,.005)
   slot(1,.247,-.67,.67,.171,ink,.024,.144,B)
   deckLip('Alerón',ink,.896,B+.009,.073,.107)
   break}
 case 'delta':
   grille(.794,.643,.279,0,frame,.005)
   grille(.239,.642,.244,5,metal,.018)
   slot(1,.622,-.018,.018,.218,metal,.053,0,N,'Nervio de calandra')
   disk('Sello HF',D,0,.656,N+.062,.052,.013)
   grille(.303,.304,.153,4,frame,.024)
   slot(1,.632,-.464,.464,.216,ink,.021,.01,B,'Panel de portón')
   for(let i=0;i<4;i++)slot(1,.851+i*.019,-.597,.597,.009,frame,.014,0,B,'Rejilla de luna')
   each(s=>{
     ring(s,.374,.643,.092,true);ring(s,.638,.643,.118)
     slot(s,.382,.586,.79,.046,amber,.046,.003,N,'Gálibo')
     slot(s,.798,.334,.642,.019,metal,.019,.003,B,'Tirador')
     squaredArch(s,front,.038,.048);squaredArch(s,rear,.035,.054)
     slot(s,.321,.379,.789,.136,ink)
     slot(s,.321,.434,.7,.072,white,.028)
     vents(s,.32,1.166,.229,.288,6)
     blockTail(s,pocket(s,B,.473,.818,.668,.277,.006,.008))
     hatch(s,.453,.497,.908)
     const vent=pocket(s,N,.396,.679,.318,.104)
     cavity('Antiniebla',vent,fwd,metal,9)
     layer(vent,fwd)('Cristal acanalado',white,.096,.902,.225,.835,.031,12)
     ribs(s,.321,.437,.682,N,metal,.051,6)
     swoop(s,D)
     flank(s,A,[[.03,.833],[.268,.636],[.111,.654],[.652,.258],[.519,.532],[.562,.437],[.093,.986]],.023)
     decal(D,[[start,s*.782],[1.687,0],[1.478,0],[start,s*.646]])
     decal(A,[[start,s*.694],[1.617,0],[1.463,0],[start,s*.481]],.016)
   })
   bumper(N,.463,ink,.074);bumper(B,.454,ink,.096)
   {
     const g=detachable('Alerón',0,1.445,-1.51)
     box('Plano de techo',D,0,.021,-.043,1.522,.051,.236,.022,g,.204)
     for(const s of sides)box('Cartela de ala',ink,s*.691,-.032,-.016,.043,.116,.219,.012,g,.232)
   }
   break
 case 'turbine':
   grille(.392,.638,.194,4,frame,.003)
   grille(.532,.293,.131,2)
   slot(1,.719,-.511,.511,.271,frame,.013,.008,B,'Máscara trasera')
   for(let i=0;i<7;i++)slot(1,.633+.029*i,-.474,.474,.014,black,.025,.004,B,'Rejilla de motor')
   slot(1,.484,-.327,.327,.192,ink,.023,.016,B,'Alojamiento de placa')
   const g=detachable('Alerón',0,1.393,-1.673)
   box('Ala Grupo B',white,0,.115,-.027,1.617,.069,.325,.023,g,.236)
   box('Gurney',ink,0,.167,-.182,1.592,.051,.032,.012,g)
   for(const s of sides)box('Soporte lateral',white,s*.762,-.078,.042,.059,.473,.31,.025,g,.17)
   each(s=>{
     const head=pocket(s,N,.426,.841,.649,.237,.016,.016)
     const lens=cavity('Óptica trapezoidal',head,fwd)
     lens('Cerco de vidrio',metal,.067,.719,.113,.862,.027)
     light(lens('Lámpara estriada',lamp,.113,.666,.163,.823,.032,14,4),s)
     lens('Piloto angular',amber,.757,.968,.103,.876,.03,6)
     ribs(s,.642,.48,.694,N,rotor,.148,7)
     squaredArch(s,front,.045,.04);squaredArch(s,rear,.02,.067)
     slot(s,.439,.601,.818,.064,amber)
     blockTail(s,pocket(s,B,.538,.842,.726,.243,0,.012),false)
     hatch(s,.506,.601,.883)
     const mech=(u,v,d)=>cabin.side(s,.052+.179*u+.038*v,.117+.751*v,d)
     relief('Admisión del motor central',ink,7,5,mech,[s,0,0],.048,-.007)
     for(let j=0;j<5;j++)surface('Lama de admisión',rotor,4,1,(u,v)=>mech(.117+.798*u,.125+j*.172+v*.051,.055),[s,0,0])
     slot(s,.317,.616,.82,.126,white,.029,.012)
     vents(s,.249,1.286,.164,.269,3)
     swoop(s)
     duct(s)
     for(let i=0;i<4;i++)flank(s,frame,[[.046,.313+i*.095],[.183,.352+i*.091],[.162,.398+i*.088],[.049,.361+i*.09]],.027,'Lamas de toma')
   })
   decal(A,[[start,-.313],[1.342,-.251],[1.26,-.076],[1.78,.178],[1.447,.167],[1.576,.353],[start,.173]])
   roof(A,-.19,.19)
   roofPaint(A,1,[[0,-.358],[.325,-.407],[.543,.003],[.525,-.257],[1,.33],[.597,.277],[.636,.471],[.181,.275]],.014)
   bumper(N,.193,white,.079);break
 case 'hakone':
   grille(.325,.618,.172,2,frame,.029);grille(.437,.314,.203,7,rotor,.023)
   slot(1,.419,-.402,.402,.023,frame,.025)
   slot(1,.67,-.751,.751,.259,ink,.01,0,B,'Panel de pilotos')
   slot(1,.488,-.304,.304,.183,frame,.021,.039,B)
   slot(1,.298,-.529,.529,.067,ink,.023,.071,B)
   slot(1,.621,-.061,.067,.087,D,.037)
   slot(1,.596,-.032,.057,.022,red,.044)
   wing(.261,.843,.297,paint,0,.589,.237)
   each(s=>{
     const optic=sweep(s,N,[.333,.515,.804,.895],[.531,.522,.506,.6],[.66,.695,.71,.696],.027)
     const beams=cavity('Óptica de xenón',optic,fwd)
     beams('Lente satinada',rotor,.127,.399,.238,.796,.026)
     beams('Intermitente de esquina',amber,.817,.958,.222,.839,.029,7)
     projector(optic,s,.564,.521,.156,.335)
     light(beams('Larga',lamp,.15,.347,.327,.676,.041,7,2),s,.47)
     beams('Filo inferior',metal,.071,.715,.118,.181,.032)
     slot(s,.492,.298,.726,.035,black,.015,.033)
     slot(s,.334,.624,.683,.139,frame,.028)
     slot(s,.354,.515,.699,.064,red,.018,0,B,'Antiniebla trasero')
     hatch(s,.288,.603,.875)
     squaredArch(s,rear,.06,.032)
     squaredArch(s,front,.053,.028)
     slot(s,.342,.513,.78,.156,black,.018,.026)
     slot(s,.425,.572,.767,.04,amber,.026)
     band(A,s*.071,s*.293)
     tailPair(s,.646,.741,.135)
     tailPair(s,.375,.742,.097,.72)
     slot(s,.68,.101,.216,.029,white,.018,.004,B)
     stripe(s,A,.016,.082)
   })
   break
 case 'aichi':
   const mouth=(u,v,d)=>frontPt((2*u-1)*(.461-.046*v),.192+.215*v-.012*(u-.5)**2,d)
   cavity('Óvalo de radiador',mouth,fwd,ink)
   horizontalFins(mouth,fwd,5,rotor)
   slot(1,.469,-.262,.261,.031,frame,.024,.018)
   slot(1,.459,-.312,.312,.171,ink,.019,.078,B)
   wing(.371,.791,.233,paint,.101,.729,.239)
   each(s=>{
     const lens=(u,v,d)=>{
       const x=.299+.514*u-.049*v
       return hood(s*x,2.032-.238*u-.127*ell(2*u-1,.86)*(2*v-1)+.017*sin(u*PI),d)
     }
     const bezel=cavity('Lágrima de tres lupas',lens,up,ink,24)
     for(let j=0;j<3;j++){
       const x=.214+.263*j,y=.514+.023*j
       jewel(lens,up,'Cazoleta',metal,x,y,.121,.354,.027,7)
       jewel(lens,up,'Cristal tintado',visor,x,y,.103,.307,.032)
       light(jewel(lens,up,'Proyector',lamp,x,y,.079,.242,.046),s,j===1?1:.47)
     }
     bezel('Borde de faro',metal,.121,.816,.814,.863,.031)
     const pod=pocket(s,N,.493,.793,.334,.21,.018,-.007)
     cavity('Entrada de freno',pod,fwd,ink)
     horizontalFins(pod,fwd,2)
     slot(s,.343,.549,.759,.144,ink,.021,-.038)
     slot(s,.43,.617,.77,.042,amber,.016)
     const back=sweep(s,B,[.16,.322,.704,.88],[.589,.548,.535,.692],[.699,.806,.83,.762])
     cavity('Caja redondeada de pilotos',back,aft,ink,23)
     hatch(s,.218,.56,.772)
     slot(s,.32,.549,.732,.048,ruby,.023,.018,B)
     for(let i=0;i<4;i++)tailPair(s,.287+i*.137,.674,.064,i<3?1:.36)
     swoop(s,D);flank(s,A,[[.019,.747],[.283,.693],[.156,.669],[.947,.148],[.554,.301]],.02)
     duct(s)
     decal(A,[[start,s*.597],[1.414,s*.213],[1.765,s*.14],[1.236,s*.653],[1.244,s*.456]])
   })
   break
 case 'rotor':
   grille(.407,.301,.184,2,black,.082)
   wing(.114,.714,.179,paint,.067,.621,.19)
   slot(1,.619,-.757,.757,.242,black,.016,0,B)
   slot(1,.626,-.274,.274,.036,guide,.021,.004,B,'Puente de pilotos')
   slot(1,.399,-.319,.319,.18,frame,.018,.063,B)
   disk('Emblema',metal,0,.621,B-.027,.037,.012,-1)
   each(s=>{
     lift(s,.579,.613)
     const park=sweep(s,N,[.363,.552,.688,.831],[.382,.384,.296,.391],[.412,.477,.43,.411])
     const tip=cavity('Luz de aleta',park,fwd)
     tip('Posición',white,.102,.616,.317,.698,.028)
     tip('Indicador',amber,.668,.896,.216,.737,.03,7)
     const back=sweep(s,B,[.167,.322,.611,.884],[.546,.491,.468,.629],[.732,.739,.799,.682])
     cavity('Máscara ahumada',back,aft,ink)
     layer(back,aft)('Marcha atrás',white,.804,.943,.322,.698,.034,7)
     slot(s,.321,.518,.687,.098,black)
     tailPair(s,.568,.632,.093);tailPair(s,.358,.632,.087)
     flank(s,A,[[.046,.944],[.175,.863],[.811,.016],[.428,.046]])
     flank(s,D,[[.195,.872],[.247,.863],[.91,.012],[.809,.014]])
     vents(s,.32,1.262,.116,.303,2)
     flank(s,ink,[[.83,.692],[.967,.827],[.941,.511],[.896,.371]],.022,'Respiradero de aleta')
   })
   band(A,.166,.313);band(D,.063,.143);break
 case 'midori':
   wing(.139,.836,.138,paint,.028,.782,.13)
   grille(.447,.27,.134,3)
   slot(1,.652,-.834,.834,.195,ink,.011,0,B)
   slot(1,.664,-.837,.837,.156,ruby,.018,0,B)
   slot(1,.705,-.785,.785,.031,guide,.024,0,B)
   slot(1,.447,-.313,.313,.189,frame,.014,.044,B)
   disk('Sello de cola',metal,0,.65,B-.031,.037,.013,-1)
   each(s=>{
     lift(s,.591,.658)
     const lampFace=pocket(s,N,.392,.842,.359,.102,.034,.021)
     const f=cavity('Gálibo de morro',lampFace,fwd)
     f('Vidrio',white,.071,.664,.194,.783,.032)
     f('Giro',amber,.716,.916,.129,.823,.031)
     slot(s,.238,.527,.782,.102,ink,.024,-.041)
     const b=pocket(s,B,.223,.939,.656,.169,.004,0)
     rearPanel(s,b,[.063,.269,.181,.47],[.773,.916,.432,.812],[.318,.748,.201,.689])
     layer(b,aft)('Línea de posición',guide,.014,.937,.7,.84,.033)
     rearPillars(s,-1.823,.589,.915,.118,.837)
     duct(s);flank(s,frame,[[.071,.21],[.277,.372],[.091,.635]],.024,'Fondo de admisión');stripe(s,A,.054,.173)
   })
   band(A,-.246,-.072)
   for(let i=0;i<5;i++)strip(ink,-1.703+i*.09,-1.653+i*.09,-.548,.548)
   break
 case 'mustang':
   grille(.786,.624,.291,0,metal,.027)
   grille(.486,.622,.219,5,frame,.077)
   slot(1,.327,-.282,.282,.076,ink,.013,.024)
   slot(1,.684,-.817,.817,.264,ink,.013,.017,B)
   disk('Tapón de gasolina',metal,0,.682,B-.023,.111,.021,-1)
   disk('Anillo trasero',ink,0,.682,B-.044,.094,.014,-1)
   disk('Sello grabado',metal,0,.682,B-.057,.056,.009,-1)
   bumper(N,.401);bumper(B,.507)
   each(s=>{
     ring(s,.649,.63,.121);ring(s,.343,.622,.081,true)
     slot(s,.304,.574,.737,.071,metal,.023,.005)
     slot(s,.305,.582,.731,.048,amber,.031,.007)
     flank(s,metal,[[.015,.297],[.096,.225],[.767,.27],[.092,.295],[.162,.654],[.753,.731],[.08,.702]],.019,'Cintura')
     flank(s,ink,[[.039,.315],[.171,.418],[.071,.681]],.023,'Toma trasera')
     band(A,s*.041,s*.24)
     for(let j=0;j<3;j++){
       const x=.383+j*.126
       slot(s,.667,x,x+.099,.196,metal,.025,.009,B)
       slot(s,.667,x+.014,x+.089,.17,ruby,.031,.011,B)
       slot(s,.667,x+.023,x+.083,.141,tail,.036,.009,B,'Freno')
     }
     stops.push(rearPt(.565*s,.669,.045))
     for(let j=0;j<3;j++)slot(s,.669,.396+.126*j,.404+.126*j,.146,guide,.04,.003,B,'Filete luminoso')
     hatch(s,.319,.582,.825)
     stripe(s,A,.041,.127);stripe(s,A,.146,.171)
     for(let k=0;k<6;k++)surface('Persiana',ink,6,1,(u,v)=>cabin.side(s,.116+.159*u+.009*k,.276+.097*k+.048*v,.031),[s,0,0])
   })
   box('Toma de aire',paint,0,.944,1.233,.542,.111,.495,.041,body,.071)
   box('Rejilla de toma',ink,0,.945,1.483,.427,.051,.019,.009)
   break
 case 'charger':
   grille(.837,.642,.291,7,metal,.026)
   slot(1,.637,-.024,.024,.285,metal,.043,.011)
   slot(1,.742,-.827,.827,.241,ink,.021,.003,B)
   slot(1,.691,-.121,.121,.071,rotor,.023,.009,B)
   bumper(N,.446);bumper(B,.507)
   each(s=>{
     ring(s,.493,.634,.087,true);ring(s,.715,.634,.089)
     const panel=pocket(s,B,.118,.809,.736,.159,.008,.01)
     const lights=rearPanel(s,panel,[.064,.151,.239,.752],null,[.177,.945,.257,.711])
     for(const y of [.167,.724])lights('Guía acanalada',guide,.152,.95,y,y+.095,.034)
     for(let k=1;k<8;k++)lights('Corte de prisma',ruby,.136+k*.101,.148+k*.101,.219,.742,.033,1)
     slot(s,.33,.463,.789,.078,black,.022,.017)
     slot(s,.331,.557,.747,.054,amber,.027,.009)
     for(let j=0;j<2;j++)flank(s,frame,[[.148+j*.077,.184],[.173+j*.077,.216],[.206+j*.077,.635],[.167+j*.077,.579]],.019,'Estampación de puerta')
     rearPillars(s,-2.051,.687,.857,.088,.912)
     stripe(s,A,.052,.099)
     if(s===1)for(const z of [B+.103,B+.326])strip(A,z,z+.147,-.981,.981)
   })
   {
     box('Compresor original',rotor,0,.978,1.319,.483,.317,.531,.037)
     box('Admisión original',ink,0,1.119,1.39,.532,.195,.532,.071)
     for(let i=-1;i<2;i++){
       disk('Boca original',metal,i*.156,1.127,1.608,.073,.062)
       disk('Mariposa original',red,i*.156,1.127,1.665,.057,.011)
     }
   }
   break
 case 'viper':
   grille(.524,.319,.205,2,ink,.035)
   slot(1,.413,-.311,.311,.194,ink,.023,.037,B)
   slot(1,.768,-.334,.334,.029,guide,.018,0,B)
   box('Tabique',paint,0,.298,N+.025,.038,.201,.042,.014)
   each(s=>{
     const lens=(u,v,d)=>{
       const q=2*u-1,r=2*v-1
       const x=.547+.257*q*ell(r,.325)-.033*r
       return hood(s*x,1.924-.153*q-.145*r*ell(q,.821),d)
     }
     const b=cavity('Faro de serpiente',lens,up,frame)
     for(let i=0;i<2;i++){
       const x=.329+.353*i
       jewel(lens,up,'Cúpula de vidrio',metal,x,.501,.156,.313,.028)
       light(jewel(lens,up,'Dicroica',lamp,x,.501,.107,.217,.036),s,i?.62:1)
     }
     b('Indicador',amber,.815,.924,.353,.633,.028,6)
     const fog=frontPt(s*.689,.328,.016)
     disk('Túnel antiniebla',ink,...fog,.097,.021)
     disk('Cerco antiniebla',metal,...frontPt(s*.689,.328,.04),.076,.015)
     disk('Vidrio antiniebla',visor,...frontPt(s*.689,.328,.056),.065,.01)
     band(A,s*.048,s*.225)
     const kidney=sweep(s,B,[.289,.447,.795,.965],[.618,.542,.519,.693],[.697,.817,.79,.731])
     const f=rearPanel(s,kidney,[.091,.278,.345,.597],null,[.316,.837,.318,.738])
     f('Cordón de luz',guide,.172,.899,t=>.14+.63*(t-.5)**2,t=>.298+.69*(t-.5)**2,.032,22)
     f('Filo rojo',guide,.132,.879,.743,.816,.032)
     for(let i=0;i<4;i++)vents(s,.523,1.068+.111*i,.179,.062,1)
     box('Carenado lateral',frame,s*.905,.244,-.193,.14,.198,1.33,.039)
     box('Pilar de arco',paint,s*.663,.938,-.765,.129,.498,.243,.054,body,-.12)
     bar('Escape lateral',metal,[s*.933,.209,z0],[s*.933,.209,z1],.083,body,20)
     disk('Embellecedor',metal,s*.956,.209,z0+.038,.084,.067,-1)
     disk('Cola de escape',black,s*.956,.209,z0-.027,.066,.012,-1)
     for(let j=0;j<3;j++)flank(s,black,[[.686+j*.103,.263],[.734+j*.102,.275],[.828+j*.088,.856],[.788+j*.089,.733]],.016,'Branquia')
   })
   box('Arco continuo',paint,0,1.178,-.766,1.379,.113,.157,.042)
   break
 case 'superbird':
   {
     const g=detachable('Alerón',0,0,B+.257)
     box('Ala de óvalo',A,0,1.649,-.045,1.679,.064,.283,.023,g,.047)
     for(const s of sides)for(const k of sides)surface('Deriva alta',A,3,12,(u,v)=>
       [s*(.821-.073*v+.016*k),.902+.783*v,.158-.084*v-u*(.488-.207*v)], [s,0,0],g)
     for(const s of sides)for(const k of [0,1])surface('Canto de deriva',A,2,12,(u,v)=>
       [s*(.805-.073*v+.032*u),.902+.783*v,.158-.084*v-k*(.488-.207*v)],fwd,g)
   }
   slot(1,.726,-.823,.823,.232,frame,.018,.016,B)
   slot(1,.746,-.156,.156,.031,metal,.026,0,B)
   grille(.562,.307,.117,1)
   each(s=>{
     const p=(u,v,d)=>hood(s*(.374+.339*u),1.869+.227*v+.017*(2*u-1)**2,d)
     relief('Trampilla del cono',frame,11,4,p,up,.013,-.011)
     layer(p,up)('Tapa aerodinámica',paint,.027,.973,.039,.962,.019,9,4)
     const eye=pocket(s,N,.383,.684,.386,.07,.004)
     const glass=cavity('Luz del cono',eye,fwd,metal,12)
     light(glass('Lente del cono',lamp,.056,.697,.138,.847,.031,12,3),s)
     glass('Ámbar lateral',amber,.727,.918,.186,.801,.032)
     vents(s,.643,1.305,.184,.258,1)
     slot(s,.322,.588,.788,.052,amber,.024,0,B)
     slot(s,.711,.234,.749,.132,ink,.021,0,B)
     const tailLens=pocket(s,B,.201,.776,.722,.149,0)
     const b=rearPanel(s,tailLens,[.077,.214,.311,.729],null,[.231,.929,.175,.869])
     for(let j=0;j<4;j++)b('Prisma horizontal',guide,.259+.164*j,.395+.164*j,.324,.725,.033,6)
     flank(s,A,[[.05,.323],[.685,.323],[.685,.182],[.979,.476],[.685,.731],[.685,.587],[.049,.581]])
   })
   bumper(B,.553)
   strip(A,start,1.897,-.199,.199)
   roof(A,-.241,.241)
   decal(A,[[1.894,-.2],[1.894,.2],[2.227,0]])
   break
 case 'buggy':
   pipe('Defensa tubular',A,[[-.798,.372,1.415],[-.643,.327,1.797],[0,.381,1.846],[.643,.327,1.797],[.798,.372,1.415]],.046)
   box('Esquí delantero',metal,0,.348,1.678,.724,.049,.329,.009,body,-.22)
   box('Cárter trasero',frame,0,.411,-1.758,.582,.181,.152,.047)
   slot(1,.584,-.316,.316,.19,black,.013,.019,B)
   for(const s of sides)bar('Cruz de jaula',A,[s*.612,1.518,-.701],[-s*.544,.923,-1.266],.026)
   decal(A,[[.597,-.031],[.912,-.147],[.999,-.058],[1.208,-.266],[1.129,-.054],[1.64,.007],[1.123,.054],[1.226,.273],[.994,.071],[.883,.139]])
   each(s=>{
     const [x,y,z]=hood(s*.545,1.537)
     roundLight(body,x,y+.096,z,.122,s)
     bar('Soporte de faro',ink,[x,y-.035,z-.03],[x,y+.093,z-.03],.039)
     pipe('Jaula',A,[[s*.718,.739,.51],[s*.659,1.498,.284],[s*.633,1.514,-.688],[s*.565,.866,-1.431]],.037)
     bar('Brazo de suspensión',metal,[s*.551,.436,1.119],[s*.978,.446,1.119],.044)
     bar('Protector lateral',metal,[s*.77,.416,z0],[s*.77,.416,z1],.039)
     decal(A,[[.579,s*.352],[1.076,s*.779],[1.011,s*.366],[1.664,s*.184],[.671,s*.152]])
     tailPair(s,.514,.619,.114)
     const a=frontPt(s*.42,.516,.021)
     disk('Intermitente',amber,...a,.041,.033)
     for(let k=0;k<3;k++){
       const z=1.72-.186*k
       decal(A,[[z,s*.298],[z-.078,s*.447],[z-.098,s*.216]],.025)
     }
     for(let j=0;j<5;j++)bar('Tubo del bóxer',metal,[s*.14,.421,-1.778+j*.038],[s*.428,.432,-1.819+j*.038],.022)
     bar('Refuerzo longitudinal',ink,[s*.731,.655,-.758],[s*.739,.528,.612],.025)
     bar('Tirante',A,[s*.665,1.503,.286],[-s*.625,1.494,-.681],.024)
     bar('Protector de faros',metal,[x-.104,y+.096,z+.036],[x+.104,y+.096,z+.036],.008)
   })
   for(const z of [.282,-.688])bar('Travesaño de jaula',A,[-.661,1.504,z],[.661,1.504,z],.035)
   for(let j=0;j<4;j++)box('Refrigeración',ink,0,.826+.019*j,-1.54+.081*j,.64,.055,.042,.011)
   break
 case 'titan':
   grille(.567,.801,.389,6,ink,.021)
   for(let i=-3;i<=3;i++)slot(1,.783,i*.119-.011,i*.119+.011,.326,frame,.035)
   box('Escudo protector',metal,0,.409,N+.021,.875,.168,.137,.019,body,-.116)
   for(let i=-2;i<=2;i++)box('Ventana de esquí',black,i*.157,.411,N+.093,.103,.05,.01,0)
   box('Travesaño de repuesto',ink,0,.987,B-.05,1.783,.083,.098,0)
   box('Escotilla',frame,0,2.201,-1.327,1.47,.013,1.186,0)
   for(let j=0;j<7;j++)box('Nervadura de caja',rotor,0,2.214,-1.828+j*.166,1.383,.026,.019,0)
   box('Caja del equipo',paint,0,1.61,-1.194,1.912,1.14,1.959,.102)
   box('Cubierta estanca',paint,0,2.163,-1.203,1.894,.093,1.902,.038)
   box('Registro posterior',frame,0,1.592,-2.177,1.323,.926,.021,.009)
   box('Portezuela de servicio',paint,0,1.592,-2.192,1.286,.884,.018,.006)
   for(let k=0;k<4;k++)box('Panel de acceso',ink,0,1.667+.09*k,-2.207,.934,.035,.019)
   each(s=>{
     const head=pocket(s,N,.565,.872,.697,.236,.004,.007)
     const h=cavity('Batería de esquina',head,fwd,metal,14)
     light(h('Faro de raid',lamp,.083,.561,.177,.861,.034,9,3),s)
     h('Ámbar',amber,.657,.89,.179,.829,.034,6)
     for(let j=0;j<3;j++)h('Reja protectora',frame,.036,.949,.198+.259*j,.236+.259*j,.05,6)
     blockTail(s,pocket(s,B,.533,.894,.744,.173,.003))
     const pane=(u,v)=>cabin.screen(1,s*(.162+.713*u),.183+.126*u+.019*v,.033)
     surface('Escobilla de raid',ink,14,1,pane,fwd)
     const mirror=detachable('Retrovisor',s*.888,1.837,1.498)
     bar('Brazo de espejo',ink,[0,0,0],[s*.257,-.044,.06],.024,mirror)
     box('Carcasa vertical',ink,s*.255,-.196,.068,.142,.337,.106,.023,mirror)
     box('Espejo',glass,s*.255,-.19,.011,.109,.291,.018,.007,mirror)
     bar('Barra de cabina',ink,[s*.924,2.247,-.113],[s*.924,2.247,1.483],.033)
     bar('Vierteaguas de caja',A,[s*.974,1.169,-2.088],[s*.974,1.168,-.27],.026)
     box('Faldilla',ink,s*.891,.398,-1.986,.377,.528,.047,0)
     for(let k=0;k<3;k++)box('Cierre rápido',metal,s*.969,1.224+k*.312,-.348,.018,.082,.051,0)
     stripe(s,A,.295,.427)
     for(let j=0;j<3;j++)box('Cierre de carga',metal,s*.655,1.246+j*.347,-2.208,.103,.048,.048,.009)
     bar('Cantonera',frame,[s*.924,1.114,-2.121],[s*.924,2.141,-2.121],.028)
     box('Estribo superior',frame,s*.972,.795,.427,.175,.049,.475,.014)
     for(let j=0;j<3;j++)box('Cinta de depósito',ink,s*1.067,.681,-.463+j*.242,.022,.373,.019)
     bar('Barra de peldaño',metal,[s*.973,.41,-.503],[s*.973,.41,.683],.056)
     box('Depósito',metal,s*.965,.684,-.221,.193,.384,.629,.037)
     box('Cierre de puerta',ink,s*.981,1.364,-.16,.062,.379,.064)
     const side=(u,v)=>[s*.966,1.193+.86*v,-2.079+1.703*u]
     graphic('Pintura de caja',A,[[0,.687],[.694,.321],[.491,.549],[1,.24],[1,.039],[.258,.518],[.406,.302],[0,.613]],side,4,[s,0,0])
     for(let j=0;j<3;j++)box('Persiana de caja',frame,s*.958,1.847+j*.068,-1.714,.024,.027,.578)
     decal(A,[[1.651,s*.615],[2.239,s*.153],[2.023,s*.4],[2.152,s*.47]])
     bar('Soporte de focos',ink,[s*.62,2.195,1.455],[s*.62,2.355,1.455],.035)
   })
   box('Freno elevado',repeater,0,2.085,-2.204,.446,.051,.029,.009)
   stops.push([0,2.085,-2.227])
   barLights(2.444,1.287,1.455,.104,6)
   bumper(N,.48,frame,.147)
   break
 case 'dune':
   bumper(N,.387,ink,.082)
   slot(1,.724,-.785,.785,.155,ruby,.018,0,B)
   slot(1,.761,-.754,.754,.039,guide,.026,0,B)
   slot(1,.516,-.318,.318,.184,ink,.017,.012,B)
   for(let k=0;k<4;k++)strip(ink,-1.966+.059*k,-1.943+.059*k,-.516,.516)
   strip(ink,1.018,1.062,-.278,.278)
   each(s=>{
     const optic=(u,v,d)=>{
       const a=2*u-1,b=2*v-1
       return hood(s*(.577+.14*a*ell(b,.595)+.022*b),1.802+.191*b*ell(a,.63),d)
     }
     const glass=cavity('Faro de resistencia',optic,up,metal)
     jewel(optic,up,'Aro negro',ink,.5,.503,.464,.46,.027,9)
     jewel(optic,up,'Lente cóncava',rotor,.5,.503,.421,.417,.033,9)
     light(jewel(optic,up,'Óptica ovalada',lamp,.5,.508,.348,.366,.044,9),s)
     glass('Filo de óptica',white,.294,.683,.834,.863,.046,9)
     slot(s,.475,.456,.701,.055,amber,.022,.016)
     for(let k=0;k<3;k++)slot(s,.402+.058*k,.555,.79,.029,ink,.025,.014,B)
     surface('Filete de capó',D,22,1,(u,v)=>hood(s*(.397+.242*u),.787+u*1.178+.049*v,.018),up)
     stripe(s,D,.508,.569)
     ring(s,.224,.482,.077,true)
     stripe(s,A,.014,.494)
     surface('Pintura inferior',A,22,3,(u,v)=>capAt(N,s*u,.269+v*.094,.009),fwd)
     stripe(s,D,.545,.597)
     const b=pocket(s,B,.241,.86,.72,.153,.01)
     rearPanel(s,b,[.057,.269,.187,.498],[.782,.926,.196,.719],[.33,.704,.24,.667])
     layer(b,aft)('Banda continua',guide,.019,.943,.717,.899,.034)
     bar('Cincha',D,[s*.257,1.318,-.566],[s*.233,1.607,-.213],.027)
     bar('Cincha',D,[s*.233,1.607,-.213],[s*.268,1.329,.166],.027)
   })
   bar('Repuesto',coal,[0,1.324,-.219],[0,1.565,-.219],.381,body,32)
   bar('Llanta de repuesto',rotor,[0,1.56,-.219],[0,1.571,-.219],.237,body,28)
   for(let j=0;j<5;j++)bar('Orificio',ink,[.138*cos(j*PI*.4),1.566,-.219+.138*sin(j*PI*.4)],[.138*cos(j*PI*.4),1.58,-.219+.138*sin(j*PI*.4)],.056)
   wing(.157,.901,.232,paint,.056,.794,.145)
   break
 case 'trailmaster':
   grille(.713,.76,.392,0,white,.016)
   slot(1,.762,-.713,.713,.382,white,.029,.018)
   slot(1,.739,-.367,.367,.257,black,.035,.016)
   for(let i=-2;i<=2;i++)slot(1,.731+i*.044,-.352,.352,.017,frame,.043)
   slot(1,.914,-.197,.197,.042,black,.036)
   box('Cabrestante',frame,0,.492,N+.123,.407,.174,.199,.021)
   bar('Carrete',metal,[-.167,.52,N+.216],[.167,.52,N+.216],.031)
   for(const s of sides)bar('Tirador',metal,[s*.524,.838,B-.021],[s*.521,.966,B-.021],.016)
   roof(white)
   bumper(N,.437,metal,.112)
   each(s=>{
     ring(s,.537,.766,.14)
     box('Aleta plana',paint,s*.878,.965,1.413,.278,.107,.809,.032)
     slot(s,.876,.713,.821,.098,amber,.036,.017)
     box('Piloto de punta',amber,s*.885,1.052,1.718,.135,.097,.096,.014)
     for(let k=0;k<3;k++)box('Bisagra de portón',metal,s*.713,.741+.193*k,B+.019,.144,.061,.055,.009)
     blockTail(s,pocket(s,B,.492,.829,.649,.183,.001))
     hatch(s,.44,.601,1.052)
     box('Estribo tubular',metal,s*.951,.378,.067,.161,.071,.94,.018)
     for(const a of [.24,.509])flank(s,A,[[a,.201],[a+.209,.514],[a,.911],[a+.171,.904],[a+.392,.521],[a+.167,.199]])
     for(const z of [-1.387,.258])bar('Pie de baca',ink,[s*.606,1.773,z],[s*.606,1.963,z],.027)
     box('Canal longitudinal',ink,s*.663,1.946,-.549,.054,.058,1.907,.013)
     bar('Parachoques',ink,[s*.707,.431,N],[s*.707,.431,N+.183],.054)
   })
   for(let i=0;i<6;i++)bar('Barra portaequipajes',metal,[-.655,1.937,-1.413+i*.346],[.655,1.937,-1.413+i*.346],.031)
   barLights(2.041,1.021,.335,.09,5)
   pipe('Defensa',metal,[[-.521,.433,N+.11],[-.381,.761,N+.131],[0,.781,N+.131],[.381,.761,N+.131],[.521,.433,N+.11]],.043)
   disk('Repuesto',coal,0,1.047,B+.035,.389,.244,-1)
   disk('Llanta de repuesto',metal,0,1.047,B-.205,.234,.019,-1)
   disk('Buje de repuesto',ink,0,1.047,B-.223,.106,.061,-1)
   for(let i=0;i<6;i++)disk('Aligerado',ink,.167*cos(i*PI/3),1.047+.167*sin(i*PI/3),B-.225,.044,.016,-1)
   break
 case 'borough':
   roof(white);grille(.446,.562,.296,8,metal,.043)
   slot(1,.669,-.417,.417,.018,metal,.035)
   slot(1,.554,-.334,.334,.212,ink,.019,.022,B)
   disk('Cierre del capó',metal,0,.723,N+.018,.052,.02)
   disk('Insignia',A,0,.723,N+.04,.035,.01)
   slot(1,.732,-.316,.316,.047,metal,.028,0,B)
   for(const z of [N,B])for(const s of sides)box('Tope cromado',metal,s*.428,.311,z+Math.sign(z)*.061,.077,.214,.085,.014,body,-.114)
   bumper(N,.289,metal,.062);bumper(B,.318)
   barLights(.574,.734,N+.14,.096)
   each(s=>{
     ring(s,.581,.639,.135)
     strip(white,start,N,s*.258,s*.409)
     swoop(s)
     const b=pocket(s,B,.557,.734,.619,.312,.002,.004)
     const led=rearPanel(s,b,[.123,.886,.154,.313],[.119,.893,.68,.844],[.117,.892,.364,.628])
     led('Luz inferior',guide,.103,.93,.328,.382,.034,4)
     hatch(s,.456,.354,.824)
     slot(s,.388,.234,.36,.036,metal,.027,.005,B)
     for(const t of [.189,.712])box('Bisagra vista',metal,s*.825,mix(.255,.859,t),.556,.041,.058,.099,.008)
     surface('Canalón cromado',metal,21,1,(u,v)=>cabin.side(s,u,.924+.035*v,.021),[s,0,0])
     box('Vierteaguas',white,s*.671,1.385,-.349,.021,.041,1.691,.007)
     bar('Soporte de focos',frame,[s*.239,.343,N+.021],[s*.239,.52,N+.156],.027)
     slot(s,.397,.511,.647,.055,amber)
   })
   break
 case 'kafer':
   band(A,-.242,.242)
   for(let i=0;i<6;i++)strip(ink,-1.814+i*.031,-1.803+i*.031,-.474,.474)
   disk('Pulsador',metal,0,.589,B-.025,.033,.018,-1)
   slot(1,.56,-.275,.275,.037,metal,.025,0,B)
   each(s=>{
     band(D,s*.266,s*.305)
     const eye=(u,v,d)=>{
       const a=2*u-1,b=2*v-1
       return hood(s*(.623+.139*a*ell(b,.559)),1.687+.159*b*ell(a,.589),d)
     }
     cavity('Cazoleta de aleta',eye,up,metal,14)
     jewel(eye,up,'Cerco cromado',metal,.5,.499,.441,.456,.026,9)
     light(jewel(eye,up,'Lente circular',lamp,.5,.504,.384,.381,.036,9),s)
     const [x,y,z]=hood(s*.716,1.275)
     box('Gálibo',metal,x,y+.027,z,.127,.061,.186,.022)
     box('Ámbar de aleta',amber,x,y+.028,z+.077,.097,.041,.05,.012)
     surface('Filete de capó',metal,28,1,(u,v)=>hood(s*(.389-.167*u+.009*v),.874+.979*u,.015),up)
     flank(s,metal,[[.014,.755],[.993,.734],[.992,.769],[.013,.787]],.029,'Cintura de cromo')
     for(const zz of [B,N])box('Tope de paragolpes',metal,s*.448,.324,zz+Math.sign(zz)*.076,.07,.212,.091,.021)
     tailPair(s,.522,.481,.097)
     disk('Piloto ámbar',amber,s*.522,.512,rearPt(.522,.481,.071)[2],.038,.012,-1)
     for(let i=0;i<5;i++)for(let j=0;j<2;j++)if((i+j)%2===0){
       const a=.04+i*.181,b=.159+j*.346
       flank(s,D,[[a,b],[a+.18,b],[a+.18,b+.345],[a,b+.345]])
     }
     bar('Estribo',ink,[s*.834,.199,z0],[s*.834,.199,z1],.058)
   })
   bumper(N,.29);bumper(B,.311);break
 case 'classic':
   grille(.524,.633,.369,0,metal,.049)
   for(let i=0;i<4;i++)slot(1,.508+i*.081,-.487,.487,.044,metal,.034,.018,N,'Barra cromada')
   slot(1,.834,-.178,.178,.056,metal,.02)
   slot(1,.718,-.545,.545,.336,frame,.01,0,B,'Caja estampada')
   slot(1,.721,-.517,.517,.294,paint,.016,0,B,'Portón')
   slot(1,.81,-.147,.147,.043,metal,.026,.009,B)
   bumper(N,.351);bumper(B,.369);roof(D)
   strip(A,start,N,-.211,.211)
   for(let i=-4;i<=4;i++)box('Tabla de caja',i%2?rotor:seat,i*.163,.806,-1.322,.152,.06,1.239,.011)
   each(s=>{
     ring(s,.626,.746,.134)
     tailPair(s,.715,.701,.11)
     const boxFront=pocket(s,N,.558,.732,.543,.061)
     layer(boxFront,fwd)('Giro',amber,.023,.944,.057,.978,.026)
     for(const z of [B,N])box('Tope de acero',metal,s*.423,.356,z+Math.sign(z)*.07,.084,.178,.064,.013)
     box('Base de caja',frame,s*.878,.949,-1.41,.075,.034,1.346,.006)
     box('Escalón de acceso',metal,s*.965,.288,.003,.213,.073,1.025,.018)
     slot(s,.451,.103,.31,.048,metal,.022,0,B,'Bisagra')
     for(let k=0;k<4;k++)surface('Respiradero',metal,5,1,(u,v)=>hood(s*(.457+.14*u),1.228+k*.067+v*.025,.014),up)
     stripe(s,D,.46,.55);stripe(s,D,.599,.716)
     flank(s,A,[[.024,.091],[.513,.083],[.364,.979],[.173,.946]],.022)
     bar('Guía superior',metal,[s*.786,1.042,-1.98],[s*.786,1.042,-.731],.037)
   })
   break
 case 'hachiro':
   grille(.571,.315,.132,3,ink,.008)
   bumper(N,.415,ink,.112);bumper(B,.307,ink,.091)
   slot(1,.513,-.78,.78,.064,ink,.017,.01)
   slot(1,.68,-.779,.779,.224,ink,.017,.012,B)
   slot(1,.478,-.286,.286,.191,frame,.016,.036,B)
   slot(1,.646,-.174,.174,.022,metal,.022,0,B)
   deckLip('Alerón',ink,.977,B+.012,.11,.149,.072)
   each(s=>{
     lift(s,.606,.571)
     const arc=pocket(s,B,.181,.849,.689,.206,.003)
     const lenses=rearPanel(s,arc,[.097,.273,.234,.526],[.697,.911,.569,.841],[.316,.91,.161,.495])
     lenses('Filete de posición',guide,.043,.93,.549,.642,.033)
     lenses('Ámbar interior',amber,.122,.656,.686,.86,.032)
     lenses('Tirador',metal,.063,.111,.153,.809,.037)
     slot(s,.511,.417,.768,.05,white,.023)
     slot(s,.283,.432,.557,.091,white,.023)
     stripe(s,ink,.037,.206)
     stripe(s,ink,.414,.476)
     hatch(s,.201,.558,.823)
     slot(s,.401,.589,.765,.06,amber,.084)
     swoop(s,D)
     flank(s,A,[[.098,.818],[.831,.274],[.441,.417],[.511,.236]],.024)
   })
   decal(D,[[start,-.681],[1.58,-.164],[1.38,-.243],[1.929,.581],[1.911,.091],[1.037,-.554],[1.322,-.456],[start,-.916]])
   decal(A,[[start,-.643],[1.283,0],[1.274,-.169],[1.916,.716],[1.9,.381],[1.123,-.416],[1.129,-.276],[start,-.82]],.017)
   roofPaint(A,1,[[.003,.33],[.449,-.491],[.472,-.273],[.999,-.719],[.742,.136],[.659,-.185],[.177,.671]])
   break
 case 'rosso':{
   grille(.477,.262,.139,3)
   const g=detachable('Alerón',0,0,B)
   box('Plano fijo',paint,0,1.277,.195,1.827,.092,.321,.033,g,.056)
   for(const s of sides)for(const k of [0,1]){
     surface('Pared exterior',paint,6,12,(u,v)=>[s*(.853+.056*k-.02*v),.758+.552*v,.019+.043*v+u*(.674-.381*v)],[s,0,0],g)
     surface('Cierre de aleta',paint,2,9,(u,v)=>[s*(.853+.056*u-.02*v),.758+.552*v,.019+.043*v+k*(.674-.381*v)],aft,g)
   }
   slot(1,.644,-.858,.858,.227,black,.016,.009,B)
   for(let j=-8;j<=8;j++)slot(1,.632,j*.044-.004,j*.044+.004,.16,frame,.028,0,B)
   slot(1,.404,-.323,.323,.173,ink,.014,.024,B)
   slot(1,.255,-.831,.831,.04,ink,.017,.006,B)
   each(s=>{
     lift(s,.61,.642);duct(s)
     const cover=(u,v,d)=>hood(s*(.464+.338*u-.029*v),1.863+.211*v,d)
     const glaze=cavity('Cubierta rectangular',cover,up)
     glaze('Óptica de ráfagas',white,.079,.644,.349,.824,.033)
     glaze('Giro de esquina',amber,.691,.926,.29,.86,.032)
     slot(s,.27,.579,.811,.096,ink)
     flank(s,ink,[[.008,.651],[.207,.88],[.279,.857],[.101,.711]],.028,'Toma NACA')
     stripe(s,ink,.299,.346)
     rearPillars(s,-1.993,.646,.856,.138,.891)
     tailPair(s,.508,.654,.084);tailPair(s,.719,.654,.084)
     vents(s,.273,1.534,.107,.247,0)
     flank(s,D,[[.169,.07],[.629,.963],[.846,.951],[.421,.076]])
   })
   for(let j=0;j<5;j++)strip(frame,-2.018+j*.078,-1.972+j*.078,-.553,.553)
   for(let j=0;j<5;j++)surface('Rejilla de luneta',ink,14,1,(u,v)=>cabin.screen(0,.78*(2*u-1),.158+.112*j+.034*v,.024),aft)
   band(A,.153,.357);band(D,-.026,.132);break}
 case 'enduro':
   band(A,-.168,.168);grille(.436,.233,.132,4)
   for(let j=0;j<7;j++)strip(ink,-1.9+.093*j,-1.856+.093*j,-.538,.538)
   slot(1,.565,-.788,.788,.25,ink,.013,.019,B)
   slot(1,.341,-.308,.308,.18,frame,.019,.034,B)
   for(let j=-4;j<=4;j++)slot(1,.589,j*.061-.01,j*.061+.01,.13,rotor,.021,.025,B)
   deckLip('Alerón',paint,.947,B+.017,.084,.188,.061)
   each(s=>{
     const p=(u,v,d)=>{
       const a=2*u-1,b=2*v-1
       return hood(s*(.612+.153*a*ell(b,.585)+.021*b),1.717+.245*b*ell(a,.378),d)
     }
     const glass=cavity('Burbuja de resistencia',p,up,metal)
     jewel(p,up,'Fondo de reflector',visor,.5,.47,.425,.411,.028)
     jewel(p,up,'Bisel de proyector',metal,.495,.356,.344,.229,.032)
     light(jewel(p,up,'Óptica de resistencia',lamp,.498,.347,.272,.168,.042),s)
     light(jewel(p,up,'Largo alcance',lamp,.51,.716,.224,.117,.038),s,.52)
     glass('Reflejo de mica',white,.146,.183,.152,.721,.042,3,6)
     slot(s,.26,.534,.774,.102,black,.019)
     slot(s,.269,.584,.718,.051,white,.027)
     rearPillars(s,-1.788,.551,.816,.128,.819)
     stripe(s,ink,.207,.265)
     vents(s,.243,1.258,.293,.487,1)
     flank(s,ink,[[.044,.857],[.271,.821],[.256,.744],[.066,.666]],.033,'Toma alta')
     duct(s);stripe(s,A,.018,.179)
     tailPair(s,.665,.561,.106);tailPair(s,.409,.567,.066,.8)
     surface('Pintura de dorsal',white,13,11,(u,v)=>sidePt(.143+.249*(2*u-1)*ell(2*v-1,.67),.464+.204*(2*v-1)*ell(2*u-1,.67),s,.017),[s,0,0])
   })
   break
 case 'volt':
   grille(.478,.263,.158,0)
   slot(1,.589,-.778,.778,.185,ink,.014,.039,B)
   slot(1,.617,-.524,.524,.021,guide,.024,.002,B)
   slot(1,.247,-.756,.756,.181,black,.024,.086,B)
   for(let j=-4;j<=4;j++)box('Aleta de difusor',frame,.142*j,.213+.003*j*j,B-.058,.026,.141,.164,0,body,.1)
   deckLip('Alerón',ink,.94,B+.034,.076,.091)
   each(s=>{
     const eye=(u,v,d)=>{
       const a=2*u-1,b=2*v-1
       return hood(s*(.566+.224*a*ell(b,.445)+.026*b),1.913-.117*b*ell(a,.528)-.174*a,d)
     }
     const beam=cavity('Faro de matriz',eye,up)
     for(const k of [0,1])light(beam('Barra de diodos',lamp,.122,.877,.133+k*.621,.232+k*.607,.038),s,.36)
     for(let i=0;i<3;i++){
       const x=.219+.272*i
       jewel(eye,up,'Caja de proyector',rotor,x,.488,.119,.18,.029,4)
       light(jewel(eye,up,'Matriz',lamp,x,.483,.091,.123,.038,5),s,i===1?1:.46)
     }
     const ch=sweep(s,N,[.429,.591,.737,.831],[.199,.154,.181,.312],[.364,.319,.511,.383],.07)
     const port=cavity('Conducto de freno',ch,fwd)
     port('Aleta aerodinámica',A,.162,.846,.152,.263,.032)
     flank(s,ink,[[.01,.146],[.402,.254],[.699,.513],[.248,.819],[.017,.729]],.021,'Entrada lateral')
     flank(s,frame,[[.053,.216],[.253,.331],[.184,.757],[.108,.712]],.027,'Canal de batería')
     const back=sweep(s,B,[.13,.492,.677,.956],[.593,.58,.491,.636],[.649,.734,.752,.657])
     const lens=rearPanel(s,back,[.192,.31,.49,.659],null,[.321,.797,.362,.613])
     brightTrim(back,s,'Haz de posición',[[.025,.389],[.37,.637],[.637,.743],[.943,.677],[.734,.331],[.562,.122]],.037,guide,.142)
     rearPillars(s,-1.973,.626,.88,.156,.78)
     flank(s,A,[[.043,.178],[.921,.165],[.329,.397],[.013,.661]])
   })
   decal(A,[[start,-.641],[start,.641],[2.071,.194],[2.071,-.194]])
   break
 }
 // Multi-lens clusters share one glint per side. The third socket is central.
 const outer=sides.map(s=>stops.filter(p=>p[0]*s>0).sort((a,b)=>abs(b[0])-abs(a[0]))[0])
 const high=stops.find(p=>p[0]===0)
 stops.splice(0,stops.length,...outer,...(high?[high]:[]))
}
