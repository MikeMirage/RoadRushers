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
