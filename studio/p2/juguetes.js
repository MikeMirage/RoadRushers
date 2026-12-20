// P27. Toy racers, deliberately overscale in the same local metres as P2.
// Body, optics and axles all use +Z as the direction of travel.
import * as T from 'three'
const {sin,cos,PI}=Math

export function toyCars(model){
 model('landau','Landau 36','Carricoche','7ddccf fff1cd db9d50 e33c3d','NAN036',
  [-1.24,1.225,1.943,.299,.139,.791,.551],[-.765,.82],
  [[-1.24,.478,1.137,1.138],[-1.195,.523,1.161,1.161],[-1.05,.586,1.16,1.168],[-.842,.609,1.121,1.139],[-.526,.617,1.058,1.083],[-.159,.624,1.004,1.044],[.155,.622,.997,1.033],[.513,.61,1.022,1.05],[.822,.584,1.072,1.099],[1.013,.556,1.088,1.108],[1.158,.498,1.062,1.089],[1.225,.441,1.043,1.079]],
  [-1.013,.692,.539,-.813,.146,.519,.048,.067],
  {street:'service',toy:true,pram:true,poster:true,round:true,open:true,exposed:true,
   description:'Carricoche bóxer con capota de fuelle, chasis de tijera y un oso aviador al volante.',
   cockpit:[-.786,.486,.803],wellFloor:.739,floorWidth:1.011,doors:0,spokes:16,bank:[2,1],
   arc:.015,plateY:.821,outletY:.638,outletX:.287,tip:[.079,.081],
   rearRadius:.378,rearArch:.395,rearAxle:.812,rearWidth:.157})
 model('axol','Axol Giro','Esfera giroscópica','16bdb4 fff6cc 425170 ff6645','AXO106',
  [-1.483,1.465,1.972,.255,.169,1.121,.155],[-1.118,1.118],
  [[-1.483,.55,.531,.575],[-1.384,.659,.592,.609],[-1.182,.714,.583,.599],[-.986,.774,.511,.537],[-.769,.917,.492,.494],[-.406,1.095,.569,.557],[0,1.162,.639,.648],[.409,1.094,.532,.544],[.785,.916,.47,.497],[.99,.794,.504,.556],[1.118,.725,.547,.597],[1.326,.643,.562,.595],[1.465,.527,.508,.547]],
  [-.957,.924,.821,-.024,.025,.159,.056,.064],
  {street:'service',toy:true,orb:.986,poster:true,round:true,open:true,exposed:true,
   description:'Un ajolote en una esfera de tracción eléctrica con cabina nivelada y cuatro estabilizadores.',
   cockpit:[-1.019,1.019,1.048],wellFloor:.155,doors:0,spokes:5,bank:[0,1],electric:true,
   arc:.036,plateY:.337,outletY:.228,outletX:.416,tip:[.088,.094],
   rearAxle:1.121,rearRadius:.262,rearArch:.297,rearWidth:.178})
 model('pipo','Pipo 07','Correpasillos','f03829 fff1c8 f3bc46 037e87','PIP007',
  [-1.278,1.265,1.946,.274,.19,.711,.153],[-.884,.884],
  [[-1.278,.415,.603,.599],[-1.225,.452,.669,.635],[-1.07,.49,.727,.692],[-.883,.486,.744,.719],[-.638,.438,.703,.667],[-.426,.337,.53,.51],[-.175,.28,.504,.487],[.134,.292,.527,.495],[.339,.34,.607,.563],[.559,.432,.753,.702],[.804,.485,.796,.763],[1.041,.491,.77,.724],[1.201,.462,.71,.69],[1.265,.411,.649,.644]],
  [-.592,.63,.382,-.38,.31,.329,.049,.068],
  {street:'service',toy:true,rideOn:true,poster:true,round:true,open:true,exposed:true,
   description:'Correpasillos con casco de competición, chupete y propulsión eléctrica asistida por los pies.',
   cockpit:[-.536,.296,.75],wellFloor:.448,floorWidth:.565,doors:0,spokes:5,bank:[0,1],electric:true,
   arc:.038,plateWidth:.372,plateY:.364,outletY:.202,outletX:.333,tip:[.082,.088]})
}

function plush(c){
  // Ellipsoids retain real depth under close lenses, just like the bodywork.
  return (label,mat,x,y,z,w,h,d,parent=c.body)=>{
    const fine=Math.max(w,h,d)>.18
    const geo=new T.SphereGeometry(1,(c.service?16:10)+(fine?6:0),(c.service?10:7)+(fine?3:0))
    const piece=new T.Mesh(geo.scale(w,h,d),mat)
    piece.name=label
    piece.position.set(x,y,z)
    piece.castShadow=piece.receiveShadow=true
    parent.add(piece)
    return piece
  }
}

function aviator(c,gold){
 const {sides,bar,body,white,ink,frame,red,seat,finish,box}=c
 const fur=finish('Felpa','#c97b3c',.98),leather=finish('Vaqueta','#6d382d',.84)
 const part=plush(c)
 box('Cojín',seat,0,.81,-.119,.879,.137,.712,.065)
 box('Respaldo',leather,0,1.05,-.361,.81,.599,.174,.086,body,-.21)
 part('Mono de vuelo',seat,0,1.064,-.039,.281,.292,.235)
 part('Pañuelo',red,0,1.191,-.008,.291,.074,.244)
 part('Nudo',red,.23,1.19,.186,.073,.072,.072)
 part('Cabeza del piloto',fur,0,1.436,.026,.338,.305,.289)
 part('Hocico',white,0,1.354,.289,.148,.097,.07)
 part('Trufa',ink,0,1.391,.354,.062,.038,.026)
 part('Brillo',white,.019,1.408,.374,.015,.007,.007)
 bar('Costura',leather,[0,1.382,.36],[0,1.331,.36],.006,body,7)
 // The strap follows the back half of the head. Open goggles sit above
 // the eyes and have real inset lenses, a bridge and stitched leather pads.
 part('Correa',leather,0,1.55,.02,.326,.061,.278)
 bar('Puente de gafas',gold,[-.083,1.613,.264],[.083,1.613,.264],.019,body,9)
 for(const s of sides){
   part('Oreja',fur,s*.274,1.634,-.009,.127,.124,.09)
   part('Interior de oreja',leather,s*.291,1.649,.053,.076,.076,.035)
   part('Ojo',ink,s*.134,1.445,.29,.031,.043,.024)
   part('Brillo',white,s*.128,1.462,.309,.01,.011,.006)
   bar('Sonrisa',leather,[0,1.333,.36],[s*.042,1.342,.357],.006,body,7)
   const glass=(name,m,d,w,h)=>{
     const obj=part(name,m,s*(.135+d*.302),1.611+.55*d,.232+d,w,h,.032)
     obj.rotation.set(-.495,s*.311,0)
   }
   glass('Gafa acolchada',leather,0,.135,.103)
   glass('Montura',gold,.021,.115,.089)
   glass('Cristal ahumado',frame,.033,.098,.071)
   part('Destello',white,s*.144+.026,1.648,.298,.027,.008,.009).rotation.z=.54
   bar('Manga',seat,[s*.222,1.106,.023],[s*.294,1.071,.263],.095,body,12,.07)
   part('Manopla',fur,s*.261,1.108,.301,.087,.088,.091)
   bar('Radio del volante',gold,[0,1.102,.328],[s*.243,1.102,.304],.015)
 }
 bar('Columna de dirección',frame,[0,.805,.462],[0,1.11,.313],.036)
 bar('Claxon',gold,[0,1.11,.337],[0,1.11,.271],.058)
 const wheel=new T.Mesh(new T.TorusGeometry(.247,.025,7,28),leather)
 wheel.name='Volante'
 wheel.position.set(0,1.106,.309)
 wheel.rotation.x=.954
 wheel.castShadow=wheel.receiveShadow=true
 body.add(wheel)
 return leather
}

function bellows(c,gold,leather){
 const {body,sides,surface,bar,pipe,white,seat,top,sidePt}=c
 // Seven cloth gores share their rim with both side fans. Each rib starts
 // at the same brass hinge. The pivot cap hides the short inner radius.
 const n=7,angle=1.884,hingeZ=-.168,hingeY=1.009
 const point=(t,v,r=1,d=0)=>{
   const a=v*angle,wave=sin(PI*n*v)**2
   const radius=r*(.902-.128*t**10-.043*t*t+.023*wave)+d
   return [.575*t,hingeY+radius*sin(a),hingeZ-radius*cos(a)]
 }
 surface('Fuelle de lona',seat,24,n*6,(u,v)=>point(u*2-1,v),[0,1,-1])
 for(let i=0;i<=n;i++){
   const v=i/n
   const mat=i===n||i===0?white:gold
   surface('Ballena de capota',mat,24,2,(u,f)=>point(u*2-1,v-.005+.01*f,1,-.003+.013*sin(PI*f)),[0,1,-1])
 }
 const brow=Array.from({length:13},(_,i)=>point(i/6-1,1))
 pipe('Vivo de capota',white,brow,.022)
 for(const s of sides){
   const side=(r,v,d=0)=>{
     const [,y,z]=point(s,v,r)
     return [s*(.575+.047*r*(1-r)+d),y,z]
   }
   surface('Abanico',seat,4,n*6,(u,v)=>side(.043+.957*u,v),[s,0,0])
   for(let i=1;i<=n;i++)surface('Varilla de capota',i===n?white:gold,4,1,(u,v)=>{
     const r=.052+.948*u
     return side(r,i/n+(v-.5)*(i===n?.015:.008)/r,.003)
   },[s,0,0])
   bar('Eje de capota',gold,[s*.536,hingeY,hingeZ],[s*.673,hingeY,hingeZ],.082,body,20)
   bar('Remache',leather,[s*.671,hingeY,hingeZ],[s*.686,hingeY,hingeZ],.052,body,16)
   bar('Tornillo',gold,[s*.679,hingeY,hingeZ],[s*.695,hingeY,hingeZ],.022,body,12)
   const foot=sidePt(-.827,.943,s,-.036)
   const elbow=[s*.648,1.446,-1.426],end=[s*.534,1.481,-1.502]
   pipe('Manillar de paseo',gold,[foot,[s*.658,1.069,-.984],elbow,end,[s*.397,1.481,-1.502]],.028)
   bar('Contera',gold,[s*.442,1.481,-1.502],[s*.496,1.481,-1.502],.049,body,12)
   bar('Casquillo',gold,foot,sidePt(-.827,.943,s,.037),.057)
   const rail=Array.from({length:16},(_,i)=>{
     const z=-1.2+2.393*i/15
     return sidePt(z,top(z,1)-.021,s,.004)
   })
   pipe('Ribete de capazo',white,rail,.023)
 }
 bar('Empuñadura de cuero',leather,[-.461,1.481,-1.502],[.461,1.481,-1.502],.043,body,16)
}

export function toyTrim(c,a){
 if(c.opt.orb)return gyro(c,a)
 if(c.opt.rideOn)return rideOn(c,a)
 const {body,opt:o,white,metal,paint,visor,glass,guide,tail,ruby,amber,ink,sides,stops,bar,pipe,finish,detachable,sidePt}=c
 const {front,rear,fore,aft,insert,dir,projector,ring,oval,highStop,outlet,patch,hood}=a
 const gold=finish('Latón','#e7ad58',.335,.36)
 const leather=aviator(c,gold)
 bellows(c,gold,leather)
 const screen=(t,v,d=0)=>[t*(.489-.047*v),1.005+v*(.226-.067*t*t),.729-.143*t*t-.119*v+d]
 patch('Parabrisas',glass,screen,fore,-1,1,0,1,0,20,5)
 if(c.solar)patch('Banda solar',visor,screen,fore,-.959,.959,.578,.942,.006,20,4)
 pipe('Cerco de luna',gold,Array.from({length:9},(_,i)=>screen(i/4-1,1)),.013)
 const ball=plush(c)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   bar('Montante de luna',gold,screen(s,0),screen(s,1),.015)
   const g=detachable('Retrovisor',...hood(s*.511,.511))
   bar('Soporte',gold,[0,-.042,0],[s*.172,.157,-.045],.016,g,9)
   ball('Cazoleta de espejo',paint,s*.174,.163,-.049,.093,.092,.047,g)
   ball('Espejo',metal,s*.174,.163,-.077,.077,.076,.026,g)
   oval('Cerco de faro',gold,p,fore,.308,.849,.115,.115,.041,7,.017,body,-.008)
   projector(p,s,.308,.849,.072,1,.066)
   oval('Intermitente',amber,p,fore,.305,.691,.048,.032,.035,5,.013,body,-.007)
   oval('Bisel de piloto',gold,q,aft,.386,.845,.081,.081,.038,7,.014,body,-.01)
   oval('Cuerpo de piloto',ruby,q,aft,.386,.845,.069,.069,.052,6,.011,body,.032)
   oval('Freno',tail,q,aft,.386,.845,.051,.051,.067,5,.015)
   ring('Posición',guide,q,aft,.386,.845,.064,.064,.068,.174,16)
   oval('Intermitente',amber,q,aft,.386,.962,.041,.024,.029,5,.016,body,-.01)
   stops.push(q(.386,.845,.08))
   outlet(s*o.outletX,o.outletY,.034)
   insert('Filete de latón',gold,side,axis,-1.177,1.179,.661,.679,.012,36,1,-.009)
   insert('Franja marfil',white,side,axis,-1.178,1.177,.689,.727,.011,36,1,-.009)
 }
 oval('Radiador',gold,front,fore,0,.834,.161,.163,.018,9,.012,body,-.009)
 oval('Panal',ink,front,fore,0,.834,.142,.141,.035,8,.009,body,.013)
 for(let i=-3;i<=3;i++){
   const h=Math.sqrt(.14**2-(i*.036)**2)
   insert('Lama de radiador',gold,front,fore,i*.036-.006,i*.036+.006,.834-h,.834+h,.049,1,5,.031)
 }
 highStop(1.041)
}

// A suspended axolotl pod hangs between two fixed trunnions. The outer
// polycarbonate shell and all of its tread markings rotate as one assembly.
function gyro(c,a){
 const {opt:o,body,group,finish,service,bar,sides,paint,accent,metal,seat,ink,white,frame,
        glass,visor,amber,tail,guide,ruby,box,stops,surface,pipe,detachable,sidePt}=c
 const {front,rear,fore,aft,insert,dir,projector,ring,oval,highStop,patch,hood,D}=a
 const orb=group(body.parent,'Esfera rodante',0,o.orb,0)
 const clear=finish('Policarbonato','#72dfef',.204,.146)
 clear.side=T.FrontSide
 clear.opacity=.109;clear.transparent=true;clear.depthWrite=false
 // Grazing reflections stay in view space as the clear shell rolls.
 clear.userData.carAnime=true
 clear.customProgramCacheKey=()=>'orb-rim-1'
 clear.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     float edgeOrb=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),2.2);
     float flashOrb=dot(normal,normalize(vec3(-.42,.74,.51)));
     float bandOrb=smoothstep(.973,.994,flashOrb);
     outgoingLight=mix(outgoingLight,vec3(.67,.96,1.),edgeOrb*.73+bandOrb*.83);
     diffuseColor.a+=.48*edgeOrb+.52*bandOrb;
     #include <opaque_fragment>
   `)
 }
 const shell=new T.Mesh(new T.SphereGeometry(o.orb-.013,service?48:32,service?32:24),clear)
 shell.name='Burbuja transparente'
 orb.add(shell)
 const bore=(x,u,lift=0)=>{
   const r=Math.sqrt((o.orb+lift)**2-x*x)
   return [x,r*cos(u),r*sin(u)]
 }
 function band(name,m,lo,hi,start=0,span=2*PI,d=-.009,n=service?56:36,rows=1,skew=0){
   // Turn the edges back into the lens. Every rib and inlay is seated,
   // including the narrow registration marks seen in close-ups.
   surface(name,m,n,rows+2,(u,v)=>{
     const t=Math.max(0,Math.min(1,(v*(rows+2)-1)/rows))
     const w=lo+(hi-lo)*t
     return bore(w,start+span*u+skew*(t-.5),v===0||v===1?-.021:d)
   },null,orb)
 }
 // Clear central viewing zone. Narrow asymmetric slashes make distance and
 // reverse visible even when there are no reflections on the acrylic.
 for(const s of sides){
   band('Carril de rodadura',ink,s*.516,s*.593,0,2*PI,-.008)
   band('Cinta luminosa',accent,s*.532,s*.551,0,2*PI,-.003)
   band('Filete de seguridad',D,s*.472,s*.485,0,2*PI,-.006)
   band('Casquete lateral',paint,s*.728,s*.934,0,2*PI,-.008,32,8)
   band('Aro de cierre',white,s*.721,s*.751,0,2*PI,-.003,36,2)
   for(let i=0;i<10;i++){
     const t=.62831853*i+.09
     band('Testigo de giro',D,s*.557,s*.589,t,.245,-.004,3,1,.05)
     band('Aleta radial',i%2?white:accent,s*.592,s*.727,t+.069,.058,-.006,2,3,.099)
     band('Diente de corona',ink,s*.787,s*.865,t+.162,.21,-.004,3,3,-.042)
     band('Señal de flanco',D,s*.758,s*.784,t+.179,.196,-.002,3,1,-.038)
   }
   bar('Núcleo orbital',frame,[s*.913,0,0],[s*.975,0,0],.303,orb,24,.157)
 }
 // A clear tread at the equator defines the actual contact patch.
 // The small registry marks sit away from the pilot's face at rest.
 for(const s of sides)band('Junta transparente',clear,s*.018,s*.041,0,PI*2,0)
 for(const t of [0,PI]){
   band('Banda de índice',white,-.139,.139,t-.008,.016,-.006,1,6)
   band('Índice naranja',D,-.052,.052,t+.019,.026,-.005,1,4)
 }
 const coral=finish('Coral','#ff8a9a',.716)
 const berry=finish('Branquias','#dc3656',.663)
 const ball=plush(c)
 for(const s of sides){
   // Fixed support, inboard seat spindle, bearing cup and replaceable
   // outer cover. Only the spindle passes through the spherical fairing.
   bar('Muñón',metal,[s*.416,o.orb,0],[s*1.091,o.orb,0],.058)
   bar('Tambor',ink,[s*.953,o.orb,0],[s*1.112,o.orb,0],.203,body,24,.264)
   bar('Aro de cojinete',paint,[s*.991,o.orb,0],[s*1.136,o.orb,0],.248,body,24,.222)
   bar('Anillo cerámico',white,[s*1.133,o.orb,0],[s*1.155,o.orb,0],.199,body,24,.185)
   bar('Sello',frame,[s*1.15,o.orb,0],[s*1.168,o.orb,0],.164,body,24)
   bar('Luneta de eje',D,[s*1.166,o.orb,0],[s*1.181,o.orb,0],.131,body,20,.113)
   for(const t of [-1,1]){
     const foot=[s*1.039,.493,t*.418]
     bar('Horquilla de cuna',paint,foot,[s*1.067,.98,t*.132],.086,body,10,.093)
     bar('Tirante de cuna',metal,[s*1.106,.587,t*.384],[s*1.139,.863,t*.144],.024)
     bar('Mordaza',frame,[s*1.095,.531,t*.414],[s*1.159,.537,t*.414],.067)
   }
   for(let i=0;i<3;i++){
     const k=i-1
     const arc=ball('Branquia',berry,s*(.503-.036*k*k),1.291+k*.143,-.01,.181,.053,.057)
     arc.rotation.z=s*k*.591
     ball('Punta de branquia',coral,s*(.645-.057*k*k),1.291+k*.22,-.005,.051,.049,.05)
   }
 }
 box('Consola suspendida',ink,0,.637,.079,1.01,.202,.484,.079)
 ball('Asiento de resina',frame,0,.946,-.167,.524,.469,.321)
 ball('Traje de buceo',accent,0,.915,.064,.326,.337,.286)
 ball('Pechera',D,0,.902,.29,.213,.226,.081)
 ball('Insignia',white,0,.92,.369,.077,.081,.021)
 ball('Cabeza de ajolote',coral,0,1.309,.053,.486,.367,.365)
 ball('Barbilla',white,0,1.191,.296,.351,.153,.119)
 for(const s of sides){
   ball('Ojo de cristal',ink,s*.194,1.328,.389,.062,.084,.047)
   ball('Brillo de pupila',white,s*.194+.014,1.364,.425,.019,.02,.012)
   ball('Mejilla',berry,s*.303,1.23,.332,.064,.032,.024).rotation.y=s*.47
   ball('Aleta',coral,s*.335,.928,.277,.114,.133,.132).rotation.z=s*.48
   bar('Control',ink,[s*.341,.731,.283],[s*.328,.95,.34],.031)
   ball('Pomo',D,s*.325,.988,.369,.052,.054,.049)
   ball('Bota',frame,s*.179,.694,.318,.118,.089,.109)
   for(let j=0;j<3;j++)ball('Peca',white,s*(.116+.054*j),1.515+.018*sin(j*2.7),.328-j*.016,.018,.014,.012)
 }
 pipe('Sonrisa',ink,[[-.104,1.244,.409],[-.059,1.222,.417],[0,1.213,.417],[.059,1.222,.417],[.104,1.244,.409]],.009)
 // Rear instrument pack reads from the high chase camera.
 box('Mochila',paint,0,.978,-.461,.558,.421,.159,.068)
 box('Panel de carga',ink,0,.983,-.539,.373,.227,.051,.024)
 for(let i=0;i<3;i++)box('Celda de carga',i===2?D:accent,.097*(i-1),.987,-.572,.069,.131,.02,.008)
 const screen=(t,v,d=0)=>[t*(.557-.072*v),.502+v*(.218-.068*t*t),1.21-.111*t*t-.117*v+d]
 patch('Parabrisas',glass,screen,fore,-1,1,0,1,0,20,5)
 if(c.solar)patch('Banda solar',visor,screen,fore,-.948,.948,.563,.934,.008,20,4)
 pipe('Arco del parabrisas',ink,Array.from({length:11},(_,i)=>screen(i/5-1,1)),.016)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s)
   const side=(z,y,d)=>sidePt(z,y,s,d)
   bar('Montante',ink,screen(s,0),screen(s,1),.017)
   const mirror=detachable('Retrovisor',...hood(s*.628,1.172))
   bar('Pie',frame,[0,-.035,0],[s*.129,.12,-.029],.019,mirror,9)
   ball('Visera de espejo',paint,s*.162,.147,-.054,.116,.068,.069,mirror)
   ball('Espejo',metal,s*.162,.147,-.101,.098,.053,.026,mirror)
   oval('Alojamiento óptico',ink,p,fore,.359,.392,.129,.084,.029,8,.012,body,-.012)
   projector(p,s,.359,.392,.054,1,.054,.84)
   ring('Aro de posición',white,p,fore,.359,.392,.103,.071,.052,.185,20)
   oval('Intermitente',amber,p,fore,.456,.337,.029,.017,.045,5,.008,body,-.012)
   insert('Canal frontal',ink,p,fore,.024,.216,.268,.385,.012,6,3,-.01)
   insert('Costilla frontal',D,p,fore,.051,.174,.301,.319,.022,5,1,.009)
   oval('Tobera de piloto',ink,q,aft,.423,.369,.118,.107,.023,7,.014,body,-.009)
   oval('Piloto',ruby,q,aft,.423,.369,.094,.079,.045,6,.018,body,.017)
   oval('Freno',tail,q,aft,.423,.369,.057,.045,.067,6,.014,body,.026)
   ring('Posición',guide,q,aft,.423,.369,.091,.076,.05,.213,18)
   oval('Intermitente',amber,q,aft,.457,.465,.049,.015,.037,6,.006,body,-.007)
   stops.push(q(.423,.369,.074))
   insert('Canal del aro',ink,side,[s,0,0],-.835,.84,.213,.319,.014,34,2,-.019)
   insert('Línea de energía',D,side,[s,0,0],-.803,.803,.248,.269,.024,34,1,.011)
   for(let j=0;j<3;j++)insert('Barra de carga',white,side,[s,0,0],-.179+j*.129,-.09+j*.129,.354,.391,.016,3,1,-.004)
 }
 highStop(.488)
}

// A vinyl pilot in a one-piece suit. Each shoe has its own level sole and
// bends at the ankle. The hip pivots are also the attachment points in P2.
function rookie(c,D){
 const {finish,service,body,group,box,bar,sides,surface,seat,ink,red,white,frame,metal,accent}=c
 const skin=finish('Vinilo melocotón','#ffbf8f',.655)
 const blush=finish('Colorete','#f98070',.744)
 const gold=finish('Miel','#ffb62f',.461)
 const ball=plush(c)
 const hoop=(name,m,r,d,parent,x,y,z,tilt=0)=>{
   const mesh=new T.Mesh(new T.TorusGeometry(r,d,service?9:6,service?36:22),m)
   mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.x=tilt
   mesh.castShadow=mesh.receiveShadow=true
   parent.add(mesh)
 }
 box('Base de asiento',ink,0,.478,-.132,.565,.087,.661,.041)
 ball('Sillín',seat,0,.522,-.143,.334,.093,.409)
 box('Respaldo',seat,0,.742,-.485,.612,.48,.122,.059,body,-.127)
 ball('Peto',D,0,.845,-.164,.333,.363,.301)
 ball('Babero',white,0,.942,.05,.221,.177,.103)
 ball('Botón a presión',gold,0,.943,.151,.041,.041,.023)
 ball('Cuello',red,0,1.108,-.155,.274,.063,.225)
 const head=group(body,'Casco y cabeza',0,1.126,-.173)
 const part=(label,m,x,y,z,w,h,d)=>ball(label,m,x,y,z,w,h,d,head)
 part('Cabeza de vinilo',skin,0,.319,.014,.411,.375,.388)
 part('Nariz',skin,0,.275,.399,.041,.029,.022)
 part('Escudo del chupete',red,0,.17,.383,.134,.089,.048)
 part('Disco del chupete',white,0,.172,.417,.095,.072,.041)
 part('Botón del chupete',gold,0,.167,.455,.052,.047,.026)
 hoop('Anilla del chupete',gold,.057,.012,head,0,.11,.475,.221)
 for(const s of sides){
   part('Oreja',skin,s*.401,.272,.007,.065,.099,.084)
   part('Oreja interior',blush,s*.443,.269,.045,.027,.051,.031)
   part('Ojo',ink,s*.163,.344,.367,.046,.066,.029).rotation.y=s*.41
   part('Luz de pupila',white,s*.162+.011,.367,.391,.012,.015,.009)
   part('Mejilla',blush,s*.257,.245,.309,.073,.038,.019).rotation.y=s*.738
   part('Cejita',frame,s*.168,.443,.342,.061,.013,.019).rotation.set(-.334,s*.399,-s*.132)
   part('Taladro de chupete',ink,s*.108,.179,.406,.009,.013,.008)
 }
 // The brow sweeps up above the eyes. The two racing stripes follow the
 // meridians from the brow to the nape instead of using a flat decal.
 const dome=(a,t,d=0)=>{
   const shade=.5-.5*cos(a)
   const angle=.012+t*(1.084+1.047*(shade*shade*(3-2*shade)))
   return [(.457+d)*sin(a)*sin(angle),.368+(.452+d)*cos(angle),-.018+(.46+d)*cos(a)*sin(angle)]
 }
 const n=service?54:36
 surface('Casco integral',D,n,service?18:12,(u,v)=>dome(u*PI*2,v),null,head)
 surface('Borde acolchado',ink,n,4,(u,v)=>dome(u*PI*2,.967+.068*v,.011*sin(v*PI)-.004),null,head)
 surface('Retorno de casco',ink,n,2,(u,v)=>dome(u*PI*2,1.035,-.004-.115*v),null,head)
 part('Botón de casco',white,0,.815,-.018,.065,.018,.065)
 for(const s of sides){
   for(const a of [0,PI]){
     surface('Banda del casco',white,3,service?18:12,(u,v)=>dome(a+s*(.028+.142*u),.037+.957*v,.003),null,head)
     surface('Filete del casco',gold,1,service?18:12,(u,v)=>dome(a+s*(.196+.029*u),.067+.923*v,.003),null,head)
   }
   bar('Protección lateral',ink,[s*.384,.451,-.031],[s*.467,.451,-.031],.121,head,20,.115)
   bar('Remache del casco',white,[s*.464,.451,-.031],[s*.479,.451,-.031],.094,head,20,.087)
   bar('Botón del casco',gold,[s*.477,.451,-.031],[s*.489,.451,-.031],.056,head,16,.049)
   bar('Manga',D,[s*.245,.971,-.106],[s*.331,.853,.104],.118,body,12,.088)
   ball('Codo',D,s*.33,.852,.103,.092,.092,.088)
   bar('Antebrazo',D,[s*.335,.855,.113],[s*.245,.932,.292],.084,body,12,.073)
   bar('Puño',white,[s*.275,.91,.246],[s*.246,.934,.296],.085)
   ball('Manopla',red,s*.241,.956,.304,.081,.087,.084)
   ball('Pulgar',red,s*.18,.975,.318,.047,.048,.05)
   // Keep the trouser cuffs, laces and outsole attached to the same
   // joint so they survive batching, even on the low-detail rival.
   ball('Pantalón',D,s*.331,.738,-.174,.172,.132,.156)
   const thigh=group(body,'Muslo '+s,s*.463,.726,-.181)
   const knee=group(thigh,'Rodilla '+s,0,-.396,0)
   const boot=group(knee,'Bota '+s,0,-.375,0)
   bar('Pernera',D,[0,0,0],[0,-.395,0],.12,thigh,12,.092)
   ball('Pliegue',D,0,-.021,0,.121,.105,.106,thigh)
   ball('Rodillera',white,0,0,.019,.103,.103,.105,knee)
   bar('Pantalón bajo',D,[0,0,0],[0,-.349,0],.098,knee,12,.078)
   bar('Calcetín',white,[0,-.259,0],[0,-.357,0],.086,knee,12)
   bar('Ribete de calcetín',red,[0,-.267,0],[0,-.286,0],.089,knee,12)
   ball('Zapatilla',red,0,-.014,.045,.115,.092,.166,boot)
   box('Suela',white,0,-.093,.048,.221,.051,.304,.024,boot)
   ball('Puntera',white,0,-.031,.16,.108,.053,.065,boot)
   bar('Parche de tobillo',white,[s*.086,-.016,.011],[s*.118,-.016,.011],.046,boot,12,.039)
   bar('Estampado de bota',D,[s*.114,-.016,.011],[s*.121,-.016,.011],.021,boot,10)
   for(let i=0;i<2;i++)bar('Cordón',white,[-.067,.054-i*.016,.084+i*.04],[.067,.054-i*.016,.084+i*.04],.01,boot,7)
   bar('Radio del volante',metal,[0,.965,.304],[s*.221,.965,.304],.021)
 }
 bar('Columna de dirección',frame,[0,.477,.472],[0,.974,.304],.04)
 hoop('Volante',ink,.237,.034,body,0,.965,.304,.841)
 bar('Botón de claxon',gold,[0,.931,.34],[0,1,.271],.081,body,18)
}

// Foot-to-floor runabout. The waist is narrow enough for both full strides.
// Tall push hoop behind the saddle doubles as the carrying handle.
function rideOn(c,a){
 const {body,box,bar,pipe,sides,ink,metal,frame,paint,white,accent,glass,visor,tail,ruby,guide,amber,stops,sidePt,detachable}=c
 const {front,rear,fore,aft,patch,dir,oval,ring,projector,insert,hood,highStop,D}=a
 rookie(c,D)
 const ball=plush(c)
 const screen=(t,v,d=0)=>[t*(.401-.026*v),.69+v*(.212-.057*t*t)-.032*t*t,.718-.093*t*t-.087*v+d]
 patch('Parabrisas',glass,screen,fore,-1,1,0,1,0,18,6)
 if(c.solar)patch('Banda solar',visor,screen,fore,-.964,.964,.564,.952,.008,20,4)
 pipe('Burlete',accent,Array.from({length:11},(_,i)=>screen(i/5-1,1)),.015)
 bar('Asa de paseo',D,[-.281,1.259,-.947],[.281,1.259,-.947],.051,body,18)
 bar('Empuñadura',ink,[-.203,1.259,-.947],[.203,1.259,-.947],.058,body,18)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   const start=hood(s*.333,-.779,-.036)
   pipe('Arco de paseo',D,[start,[s*.334,.887,-.852],[s*.329,1.17,-.941],[s*.292,1.244,-.947],[s*.242,1.259,-.947]],.044)
   bar('Pie de arco',white,start,[s*.332,.792,-.818],.068)
   bar('Manguito',white,[s*.197,1.259,-.947],[s*.24,1.259,-.947],.054)
   bar('Pilar de luna',D,screen(s,0),screen(s,1),.019)
   const g=detachable('Retrovisor',...hood(s*.367,.603,-.023))
   bar('Pie de espejo',ink,[0,0,0],[s*.162,.142,-.062],.019,g)
   ball('Cazoleta de espejo',paint,s*.162,.156,-.069,.103,.081,.052,g)
   ball('Espejo',metal,s*.162,.156,-.105,.082,.062,.029,g)
   oval('Bisel de faro',accent,p,fore,.251,.481,.123,.123,.037,8,.018,body,-.009)
   oval('Pozo del faro',ink,p,fore,.251,.481,.107,.107,.05,7,.009,body,.02)
   projector(p,s,.251,.481,.069,1,.062)
   ring('Aro de luz',white,p,fore,.251,.481,.099,.099,.056,.112,20)
   oval('Intermitente',amber,p,fore,.333,.332,.043,.023,.037,6,.013,body,-.007)
   oval('Soporte trasero',ink,q,aft,.296,.449,.091,.107,.024,8,.018,body,-.01)
   oval('Lente posterior',ruby,q,aft,.296,.449,.08,.094,.04,7,.016,body,.011)
   ring('Posición',guide,q,aft,.296,.449,.075,.085,.06,.177,18)
   oval('Freno',tail,q,aft,.296,.449,.048,.055,.063,6,.012,body,.034)
   oval('Intermitente',amber,q,aft,.315,.315,.044,.021,.037,5,.013,body,-.008)
   stops.push(q(.296,.449,.079))
   insert('Listón lateral',accent,side,axis,-1.224,1.202,.27,.32,.012,48,2,-.011)
   insert('Vivo inferior',D,side,axis,-1.219,1.193,.237,.256,.009,47,1,-.012)
   insert('Paso de mano',frame,side,axis,-.934,-.698,.547,.589,.016,6,2,-.009)
   for(let i=0;i<3;i++){
     const z=.613+i*.085
     insert('Respiradero',D,side,axis,z,z+.044,.523,.618,.019,2,3,-.008)
   }
   // Rounded contrasting rails follow the crown of the nose.
   pipe('Nervio de capó',accent,Array.from({length:9},(_,i)=>hood(s*(.117+.021*i),.748+.053*i,-.004)),.018)
 }
 oval('Emblema delantero',accent,front,fore,0,.538,.065,.061,.027,6,.012,body,-.015)
 oval('Botón de arranque',D,front,fore,0,.538,.042,.039,.045,6,.008,body,.016)
 const smile=(t,v,d)=>front(.174*t,.334+.06*t*t+(.101-.043*t*t)*v,d)
 patch('Toma inferior',ink,smile,fore,-1,1,0,1,.009,16,3)
 patch('Filete de parrilla',white,smile,fore,-.922,.922,.121,.286,.013,14,1)
 highStop(.552)
}
