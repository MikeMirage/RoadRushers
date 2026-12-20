// P25. Functional studies, a fuel-cell coupe and a copper-clad diesel hybrid.
export function conceptCars(model){
 model('prisma74','Prisma 74','Cupé de pila de combustible','b0b6bf f0461e faf3de 7dc7e5','PR7450',
  [-2.476,2.476,1.331,.368,.282,.852,.153],[-1.396,1.509],
  [[-2.476,.899,.864,.901],[-2.291,.954,.937,.961],[-1.842,.982,.985,.987],[-1.399,.9975,.987,1.041],[-.944,.926,.958,.964],[-.474,.895,.91,.933],[.31,.893,.874,.912],[.948,.93,.83,.926],[1.508,.991,.787,.969],[1.962,.974,.749,.876],[2.283,.931,.714,.789],[2.476,.888,.675,.742]],
  [-1.919,1.137,.804,-.903,.438,.669,.039,.034],
  {street:'concept',poster:true,electric:true,square:true,bank:[0,1],blackTop:true,doors:2,
   description:'Cupé eléctrico de hidrógeno con aletas anchas, máscara de píxeles, llantas lenticulares y ala de doble apoyo.',
   arc:.034,spokes:10,plateY:.42,outletY:.253,outletX:.556,tip:[.046,.057],bend:[.087,.067,.097,.078]})
 // Wheelbase estimated from the concept side profile. Maximum width includes the hallmarks on the outer skins.
 model('onix-h','Ónix H8','Prototipo híbrido de motor central','1f2430 c56b3f 343638 f4af66','ON8068',
  [-2.325,2.325,1.13,.338,.278,.919,.124],[-1.363,1.417],
  [[-2.325,.904,.739,.722],[-2.173,1.018,.792,.821],[-1.868,1.068,.818,.871],[-1.367,1.1,.837,.949],[-.961,1.024,.773,.847],[-.534,.944,.714,.762],[.348,.934,.653,.72],[.806,.998,.644,.793],[1.412,1.063,.633,.855],[1.766,1.051,.583,.77],[2.109,.966,.501,.65],[2.325,.845,.434,.561]],
  [-1.628,1.312,.684,-.67,.251,.547,.079,.068],
  {street:'concept',poster:true,round:true,mid:true,bank:[8,1],doors:2,blackTop:true,rearWidth:.343,rearRadius:.356,rearArch:.391,rearAxle:.924,
   description:'V8 diésel híbrido, célula negra de carbono, flancos de cobre y tres garras de luz en cada piloto.',
   arc:.108,spokes:10,plateY:.342,outletY:.344,outletX:.581,tip:[.143,.116],bend:[.264,.118,.261,.117]})
}
const {sin,cos,PI,min,max,exp}=Math
const ease=t=>{const u=min(1,max(0,t));return u*u*(3-2*u)}
const bell=x=>exp(-x*x)
export function conceptHeight(o,z,t,y,f){
 const prism=o.id==='prisma74',k=ease((z-.46)/(o.nose-.46))
 const q=prism?.559-.064*k:.378+.037*k
 return y+(f-y)*ease((t-q)/(prism?.312:.461))-.011*t*t-(prism?.033:.053)*t**10
  +k*(prism?.014*bell((t-.296)/.05):.023*bell((t-.399)/.082)-.019*bell((t-.491)/.089)+.027*bell((t-.779)/.148))
}
export function conceptGlass(o,pane,frame,glass,surface,flank,s){
 const prism=o.id==='prisma74'
 const curve=(u,v,d)=>{
   const a=prism?.094+.191*v:.186+.19*v*v
   const b=prism?.936-.141*v:.963-.166*v**3
   const x=a+(b-a)*u,y=(prism?.172:.253+.168*(1-u)**3)*(1-v)+v*(prism?.853:.918-.114*u**5)
   return flank(x,y,d)
 }
 surface('Montante continuo',frame,16,7,(u,v)=>curve(1.073*u-.039,1.144*v-.068,.007),[s,0,0])
 surface('Ventanilla',glass,20,9,(u,v)=>curve(u,v,.016),[s,0,0])
 if(prism)surface('Parteluz',frame,1,6,(u,v)=>curve(.359+.049*u-.091*v,v,.022),[s,0,0])
}
export function conceptSpoke(o,surface,parent,m,s,x,R,i,black){
 const prism=o.id==='prisma74'
 const point=(u,v,d=0)=>{
   const t=(2*u-1)*(prism?.081+.201*v:.049+.026*v)
   return [s*x*(.981+.088*v-(prism?.049:.216)*sin(PI*v)+.032*sin(PI*u)-.089*d),R*(.122+.839*v),R*(t+(prism?.035:(i%2?1:-1)*.084)*(1-v))]
 }
 surface('Radio aerodinámico',m,3,5,point,[s,0,0],parent)
 for(const side of [0,1])surface('Retorno de radio',black,5,1,(u,v)=>point(side,u,v),[0,0,side?1:-1],parent)
 if(prism)surface('Ventilación de llanta',black,3,2,(u,v)=>point(.394+.424*u,.644+.144*v,-.113),[s,0,0],parent)
}

export function conceptTrim(c,a){
 const {opt:o,body,paint,ink,metal,accent:A,frame,voidM:black,sides,guide,ruby,tail,white,
   box,bar,cabin,back:B,nose:N,width,sidePt,relief,stops,mix}=c
 const {front,rear,hood,fore,aft,up,patch,insert,oval,well,highStop,spoiler,outlet,ribs,map,dir,projector,diode}=a
 const retro=o.id==='prisma74',b=o.base
 const edge=(u,v,d)=>front((2*u-1)*(width(N)-.013),b+.012+.046*v+.032*(2*u-1)**4,d+.057*(1-v))
 relief('Plano de ataque',ink,25,3,edge,fore,.066,-.019,frame)
 insert('Perfil de carbono',retro?A:ink,edge,fore,.073,.927,.283,.644,.073,23,1,.056)
 const entry=(u,v,d)=>{
   const t=2*u-1
   return front(t*(retro?.517-.059*v:.523-.141*v),b+.093+v*(retro?.183:.147)+(retro?.016:.068)*t*t,d)
 }
 well('Radiador central',entry,fore,.022,frame,18,5)
 if(retro){
   ribs(entry,fore,4,.139,.864,.038)
   insert('Visor negro',ink,front,fore,-.859,.859,.479,.644,.026,31,5,-.016)
   insert('Consola de píxeles',frame,rear,aft,-.869,.869,.588,.813,.021,32,5,-.013)
   const port=map(hood,-.41,.41,1.391,1.681,-.092)
   well('Salida del intercambiador',port,up,.012,frame,15,5)
   for(let i=0;i<4;i++)insert('Celosía frontal',ink,port,up,.068,.932,.126+.2*i,.213+.2*i,.024,13,1,.009)
   spoiler(.844,.207,.213,B+.13,ink)
 }else{
   const lip=(u,v,d)=>rear((2*u-1)*.807,b+.017+.115*v+.091*(2*u-1)**2,d)
   relief('Difusor térmico',ink,25,4,lip,aft,.047,-.017)
   for(let j=-2;j<=2;j++)insert('Aleta de difusor',frame,lip,aft,.49+j*.103,.51+j*.103,.013,.826,.111,1,4,.021)
   insert('Banda de motor',ink,rear,aft,-.871,.871,.491,.681,.024,36,4,-.015)
   spoiler(.694,.052,.138,B+.106,paint)
 }
 insert('Franja de techo',ink,cabin.crown,up,-.891,.891,.064,.961,.008,14,9,-.008)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),side=(z,y,d)=>sidePt(z,y,s,d),deck=dir(hood,s),axis=[s,0,0]
   if(retro){
     const recess=map(p,.379,.842,.491,.628,.023)
     insert('Cajetín de matriz',black,recess,fore,.037,.986,.045,.969,.032,12,3,.019)
     for(let j=0;j<2;j++)for(let i=0;i<5;i++){
       const x=.074+.176*i,y=.133+.4*j
       diode(recess,s,(u,v)=>[x+.147*u,y+.311*v],i===2&&j===1?1:.347,.041,2)
     }
     const cooler=map(p,.588,.849,.252,.45,-.014)
     well('Enfriador lateral',cooler,fore,.024,frame,8,5)
     for(let j=0;j<3;j++)insert('Aleta de enfriador',ink,cooler,fore,.077,.924,.173+.244*j,.257+.244*j,.032,6,1,.016)
     const skirt=(u,v,d)=>side(mix(-.849,.994,u),.228+.086*v+.037*u**4,d)
     relief('Zócalo de carbono',ink,19,2,skirt,axis,.044,-.016)
     insert('Filete de zócalo',A,skirt,axis,.043,.962,.226,.451,.05,15,1,.027)
     const duct=(u,v,d)=>side(-.883+.358*u+.239*v,.328+.506*v+.017*u,d)
     well('Conducto de hidrógeno',duct,axis,.027,frame,10,6)
     insert('Barra de entrada',paint,duct,axis,.668,.806,.091,.944,.039,3,7,.016)
     const rearLamp=(u,v,d)=>q(.321+.522*u,.622+.147*v,d)
     relief('Panel de piloto',black,14,3,rearLamp,aft,.029,.012)
     for(let j=0;j<2;j++)for(let i=0;i<7;i++){
       const x=.033+.137*i,y=.076+.479*j
       insert(j?'Píxel de posición':'Freno',j?guide:tail,rearLamp,aft,x,x+.112,y,y+.348,.037,2,1,.023)
     }
     stops.push(rearLamp(.493,.247,.041))
     const exit=map(q,.473,.799,.276,.509,.025)
     well('Evacuación de batería',exit,aft,.017,ink,9,5)
     ribs(exit,aft,3,.184,.851,.031)
   }else{
     const light=(u,v,d)=>{
       const t=2*u-1
       return deck(.598+.347*u+.019*v,N-.102-.323*u-.151*v*(1-.493*t*t),d)
     }
     relief('Lente en hoja',frame,16,5,light,up,.019,-.013)
     insert('Caja de luz',black,light,up,.042,.946,.115,.915,.025,15,4,.012)
     diode(light,s,(u,v)=>[.104+.773*u,.214+.157*v+.049*u],.462,.037,14,up)
     diode(light,s,(u,v)=>[.231+.476*u,.57+.204*v],1,.037,11,up)
     const copper=(u,v,d)=>{
       const z=mix(-.826+.163*v,.959-.174*(1-v),u)
       return side(z,.243+.435*v+.102*(1-u)**2,d+.024*(1-v)*sin(PI*u))
     }
     relief('Junta de puerta',frame,18,6,copper,axis,.019,-.012)
     insert('Chapa de cobre',A,copper,axis,.013,.989,.031,.964,.026,18,6,.016)
     insert('Tirador',ink,copper,axis,.146,.231,.812,.857,.031,5,1,.023)
     const sill=(u,v,d)=>side(mix(-.842,.998,u),b+.011+.102*v+.043*(1-u)**4,d)
     relief('Talonera',ink,15,2,sill,axis,.034,-.012,frame)
     const line=(u,v,d)=>deck(.555-.197*u+.005*v,1.193+1.066*u,d)
     patch('Cierre de capó',frame,line,up,.061,1,0,1,.005,29,1)
     const returnDuct=(u,v,d)=>side(-.86+.305*u+.156*v,.256+.388*v-.148*u,d+.023*v)
     well('Canal de cobre',returnDuct,axis,.047,frame,6,5)
     const blade=(u,v,d)=>p(.581+.227*u-.079*v,.213+.214*v+.041*u,d)
     well('Canal de morro',blade,fore,.024,ink,7,5)
     insert('Diente de cobre',A,blade,fore,.507,.736,.071,.917,.048,3,4,.015)
     const petal=(i,u,v,d)=>q(.462+.128*i+.062*u+.081*v,.494+.116*v+.014*i,d)
     for(let i=0;i<3;i++){
       const claw=(u,v,d)=>petal(i,u,v,d)
       relief('Garra trasera',ruby,3,4,claw,aft,.035,.016)
       insert('Freno',tail,claw,aft,.136,.899,.113,.824,.045,2,3,.027)
       insert('Posición',guide,claw,aft,.133,.873,.846,.967,.047,2,1,.029)
     }
     stops.push(petal(1,.5,.51,.048))
     outlet(s*o.outletX,o.outletY,.069,1.47)
     for(let i=0;i<4;i++)insert('Salida térmica',ink,deck,up,.173,.537,B+.305+.091*i,B+.349+.091*i,.011,8,2,-.011)
   }
 }
 highStop(retro?.835:.707)
}
