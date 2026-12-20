// P22. High performance crossovers. The front motor cover, glass section
// and door returns are defined from the wheelbase before adding trim.
export function grandCars(model){
 const common={street:'suv',grand:true,poster:true,doors:4,round:true,spokes:10,bank:[8,1]}
 model('ingol-q','Ingol Q6e','SUV eléctrico de dos motores','398da9 171c27 393b43 c2d2d5','IGQ285',
  [-2.3855,2.3855,1.685,.39,.265,.838,.191],[-1.42,1.479],
  [[-2.3855,.822,1.066,1.079],[-2.239,.899,1.112,1.137],[-1.853,.952,1.145,1.187],[-1.419,.9695,1.141,1.209],[-1.011,.951,1.11,1.154],[-.57,.915,1.083,1.109],[.389,.913,1.053,1.087],[.984,.939,1.022,1.125],[1.488,.965,1,1.146],[1.892,.94,.96,1.078],[2.192,.894,.909,.987],[2.3855,.821,.862,.918]],
  [-2.271,1.139,.857,-1.653,.383,.71,.059,.061],
  {...common,description:'Azul glaciar con matriz de luz segmentada, parrilla cerrada y bajos con batería plana.',
   cladding:.071,arc:.057,post:.59,electric:true,bank:[0,1],spokes:5,plateY:.638,outletX:.531,outletY:.294,tip:[.111,.131],bend:[.184,.118,.147,.081]})
 model('sangue','Puro V12','Gran turismo de cuatro puertas','a51132 231e29 48454c f9c544','PUR725',
  [-2.4865,2.4865,1.589,.406,.297,.859,.171],[-1.499,1.519],
  [[-2.4865,.806,.946,.935],[-2.351,.928,1.027,1.071],[-2.089,.985,1.086,1.174],[-1.718,1.011,1.104,1.214],[-1.477,1.014,1.086,1.227],[-1.037,.976,1.049,1.127],[-.557,.926,1.011,1.028],[.353,.918,.977,1.006],[.85,.958,.968,1.085],[1.531,1.008,.906,1.123],[1.899,.982,.862,1.032],[2.172,.936,.806,.931],[2.384,.87,.749,.856],[2.4865,.787,.704,.773]],
  [-2.226,1.036,.827,-1.236,.226,.653,.075,.075],
  {...common,description:'V12 delantero, perfil bajo, puertas de apertura opuesta, luces en dos niveles y cuatro escapes.',
   cladding:.084,arc:.091,post:.583,blackTop:true,pairs:true,bank:[12,1],plateY:.542,outletX:.592,outletY:.29,tip:[.134,.166],bend:[.23,.148,.223,.123]})
 model('stern-63','Stern GL 63','SUV cupé biturbo','a2acb7 1a202b 212435 ce2832','SGL063',
  [-2.477,2.477,1.72,.409,.308,.854,.191],[-1.426,1.509],
  [[-2.477,.856,1.065,1.048],[-2.319,.943,1.168,1.156],[-2.058,.983,1.192,1.225],[-1.433,1.009,1.166,1.242],[-.937,.97,1.134,1.165],[-.518,.95,1.118,1.133],[.502,.946,1.079,1.126],[1.051,.966,1.078,1.147],[1.51,1.004,1.056,1.193],[1.953,.981,1,1.105],[2.292,.932,.947,1.03],[2.477,.849,.9,.973]],
  [-2.168,1.185,.853,-1.191,.392,.683,.075,.097],
  {...common,description:'Plata satinado con lamas verticales, hombros anchos, capó de doble resalte y salidas cuadradas.',
   arc:.085,post:.558,spokes:10,plateY:.615,outletX:.597,outletY:.321,tip:[.146,.137],bend:[.205,.131,.257,.151]})
 model('levanto','Levanto T','SUV italiano de gran turismo','134281 e52e47 babbc1 20222e','LVT580',
  [-2.51,2.51,1.698,.391,.281,.845,.181],[-1.473,1.531],
  [[-2.51,.812,1.048,1.027],[-2.352,.925,1.115,1.134],[-2.023,.969,1.144,1.189],[-1.472,.9905,1.145,1.208],[-.918,.951,1.104,1.142],[-.572,.932,1.087,1.108],[.598,.927,1.056,1.065],[1.012,.953,1.043,1.107],[1.527,.986,.987,1.139],[1.925,.956,.929,1.047],[2.293,.893,.854,.951],[2.51,.796,.805,.885]],
  [-2.343,1.053,.84,-1.534,.247,.681,.066,.069],
  {...common,description:'Azul profundo, parrilla cóncava, tres branquias de aleta, pilotos en bumerán y doble pareja de escapes.',
   arc:.077,post:.576,spokes:10,pairs:true,plateY:.631,outletX:.566,outletY:.291,tip:[.16,.138],bend:[.217,.131,.208,.104]})
}
const {sin,cos,PI,min,max,exp,abs}=Math
const bell=t=>exp(-t*t)
function smooth(t){const k=max(0,min(1,t));return k*k*(3-2*k)}
export function grandHeight(o,z,t,y,f){
 const q=o.id==='ingol-q',v=o.id==='sangue',gl=o.id==='stern-63'
 const t2=t*t,r=smooth((z-o.cabin.low[1]+.118)/(o.nose-o.cabin.low[1]+.173))
 const base=y+(f-y)*smooth((t-(q?.432:v?.351:.293))/(q?.449:v?.512:.581))-.017*t2-.055*t2**6
 const ridge=q?.498:v?.436:gl?.213:.385
 const k=ridge+(1-r)*(gl?.119:v?.206:.18)
 const sculpt=gl?.031*bell((t-k)/.11)-.013*bell((t-k-.131)/.093)
   :v?.032*bell(t/.31)-.028*bell((t-k)/.138)+.011*bell((t-.79)/.088)
   :q?.021*bell((t-k)/.082)-.013*bell((t-k+.129)/.088)
   :.024*bell((t-k)/.089)+.011*bell(t/.21)-.013*bell((t-k-.133)/.094)
 return base+sculpt*sin(PI*r)**2*(1-t2**3)
}
export function grandGlass(o,pane,frame,glass,surface,flank,s){
 const q=o.id==='ingol-q',v=o.id==='sangue',gl=o.id==='stern-63'
 const post=o.post,start=q?.061:v?.157:gl?.114:.079,h=q?.172:v?.384:gl?.332:.237
 surface('Cerco de las puertas',frame,20,10,(u,t)=>{
   const a=start-.009+.149*t*t,b=.977-.05*t-.056*t**5
   const base=.119+(h-.035)*(1-u)**4
   return flank(a+(b-a)*u,base+(.933-.102*(1-u)**7-.076*u**8-base)*t,.008)
 },[s,0,0])
 const window=(startAt,endAt,bottom,top)=>{
   surface('Ventanilla',glass,15,8,(u,t)=>{
     const a=startAt(t),b=endAt(t)
     return flank(a+(b-a)*u,bottom(u)+(top(u)-bottom(u))*t,.016)
   },[s,0,0])
 }
 window(t=>start+.021+.156*t*t,t=>post-.02+.04*t,
  u=>.177+h*.89*(1-u)**2,u=>.869-.146*(1-u)**5)
 window(t=>post+.013+.034*t,t=>.941-.055*t-.077*t**6,
  u=>.178+.004*u,u=>.87-.045*u*u-.054*u**6)
 const x=start+(v?.175:gl?.192:.184)
 surface('Montante de custodia',frame,1,8,(u,t)=>flank(x+.018*u+.051*t,h-.032+(.885-h)*t,.022),[s,0,0])
}

export function grandSpoke(o,surface,parent,m,s,x,R,i,ink){
 const q=o.id==='ingol-q',v=o.id==='sangue',gle=o.id==='stern-63',j=i%2?1:-1
 const point=(a,t,d=0)=>{
   const w=q?.123+.178*t:v?.058-.022*t:gle?.034+.027*t:.044+.023*t
   const twist=q?.168*(t-.28):gle?.097*(1-t):j*(v?.094:.067)*(1-t)
   return [s*x*(.961+.084*t-.157*sin(PI*t)+.037*sin(PI*a)-.1*d),R*(.153+.807*t),R*(w*(2*a-1)+twist)]
 }
 surface('Radio forjado',m,3,5,point,[s,0,0],parent)
 for(const k of [0,1])surface('Canto de radio',ink,4,1,(u,t)=>point(k,u,t),[0,0,2*k-1],parent)
 if(q||gle)surface('Canal de pala',ink,2,4,(u,t)=>point(.131+.246*u,.232+.619*t,-.134),[s,0,0],parent)
}
export function grandTrim(c,a){
 const {opt:o,body,sides,paint,ink,frame,accent:A,voidM:black,metal,white,glass,amber,guide,ruby,lamp,tail,rotor,
   surface,relief,box,bar,stops,light,cabin,back:B,nose:N,mix,width,sidePt}=c
 const {D,hood,front,rear,up,fore,aft,patch,insert,oval,ring,well,highStop,outlet,ribs,map,dir,projector,diode,roofLip,spoiler}=a
 const ev=o.id==='ingol-q',v12=o.id==='sangue',gle=o.id==='stern-63',lev=o.id==='levanto'
 const b=o.base
 const chin=(u,v,d)=>{
   const t=2*u-1
   return front(width(N)*.983*t,b+.017+v*.066+.028*t*t,d+.019*t**4)
 }
 relief('Patín de proa',frame,24,3,chin,fore,.048,-.014)
 patch('Canto de patín',gle||ev?metal:paint,chin,fore,.106,.894,.203,.49,.054,20,1)
 const tailPanel=map(rear,-.751,.751,b+.018,b+.222,-.054,-.024)
 well('Protector de zaga',tailPanel,aft,.024,frame,21,4)
 for(let i=-2;i<=2;i++)insert('Aleta de difusor',ink,tailPanel,aft,.488+i*.084,.512+i*.084,.095,.71,.064,1,4,.019)
 if(ev){
   const shield=(u,v,d)=>{
     const t=2*u-1
     return front(t*(.482-.072*(2*v-1)**4),.489+.343*v+.029*t*t,d)
   }
   relief('Máscara octogonal',ink,22,8,shield,fore,.024,-.013,frame)
   insert('Calandra cerrada',paint,shield,fore,.043,.957,.109,.915,.033,21,6,.016)
   for(let j=0;j<3;j++)for(let i=0;i<8;i++){
     const x=.097+i*.105+.022*(j%2)
     patch('Matriz de calandra',A,shield,fore,x,x+.057,.19+j*.211,.244+j*.211,.038,2,1)
   }
   well('Toma de batería',map(front,-.478,.478,.286,.439,.057),fore,.018,frame)
   insert('Panel panorámico',ink,cabin.crown,up,-.823,.823,.165,.948,.012,14,12,-.008)
   insert('Barra de posición',guide,rear,aft,-.349,.349,.891,.911,.036,14,1,-.012)
   roofLip(.229,.981,.033,ink)
 }else if(v12){
   const mouth=map(front,-.603,.603,.309,.584,.142,-.026)
   well('Toma de radiador',mouth,fore,.024,frame,22,6)
   ribs(mouth,fore,4,.148,.813,.037)
   const belt=map(front,-.456,.456,.609,.662,.015,-.021)
   relief('Canal transversal',black,20,3,belt,fore,.017,-.008)
   oval('Medallón',D,hood,up,0,N-.132,.041,.051,.012,6,.002,body,-.006)
   insert('Puente de pilotos',ink,rear,aft,-.429,.429,.791,.851,.017,14,2,-.009)
   roofLip(.163,.997,.026,ink)
   spoiler(.725,.083,.137,B+.093,paint)
 }else{
   // Concave Italian oval with blades folded into the rim versus an
   // upright flared trapezoid with a circular centre and paired strakes.
   const grille=(u,v,d)=>{
     const t=u*2-1,h=v*2-1
     return front(t*(gle?.424-.049*h**4-.033*h:.443-.114*h**4+.028*h),
       (gle?.686:.636)+h*(gle?.201:.169)*(1-.116*t**6)+.021*t*t,d+.017*t*t)
   }
   well(gle?'Parrilla trapezoidal':'Parrilla cóncava',grille,fore,.023,gle?metal:frame,23,9)
   const n=gle?13:15
   for(let i=0;i<n;i++){
     const x=.076+.844*i/(n-1)
     const vane=(u,v,d)=>grille(x+(gle?.014:.011)*(2*u-1)+.043*(x-.5)*sin(PI*v),.081+.834*v,d+(gle?.015:-.006)*sin(PI*v))
     relief('Lama vertical',gle?metal:ink,2,7,vane,fore,.042,.016,frame)
     if(!gle)patch('Reflejo de lama',metal,vane,fore,.114,.486,.111,.898,.045,1,5)
   }
   oval('Placa de parrilla',frame,front,fore,0,gle?.681:.64,gle?.089:.038,gle?.089:.065,.067,8,.003,body,.017)
   if(gle){
     patch('Panel de cristal',ink,cabin.crown,up,-.779,.779,.276,.877,.012,16,11)
     ring('Aro central',metal,front,fore,0,.681,.086,.086,.072,.132,28)
     for(const s of sides)insert('Aguja',metal,dir(front,s),fore,.011,.024,.641,.732,.075,1,3,.059)
     spoiler(.688,.063,.136,B+.116,ink)
   }else{
     oval('Esmalte frontal',A,front,fore,0,.642,.027,.046,.073,7,.004,body,.039)
     roofLip(.226,.964,.029,paint)
   }
   const low=map(front,-.398,.398,b+.099,.421,-.071)
   well('Toma inferior',low,fore,.019,frame)
   ribs(low,fore,3,.167,.851,.031)
 }

  for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   const sill=(u,v,d)=>side(mix(o.rear+o.arch+.061,o.front-o.arch-.084,u),b+.105+v*.058+.063*(1-u)**4,d)
   insert('Estribo de puerta',ink,sill,axis,.029,.957,.083,.964,.027,20,3,-.013)
   if(ev||gle)patch('Trazo de estribo',metal,sill,axis,.058,.921,.48,.797,.032,18,1)
   if(ev){
     const head=map(p,.499,.801,.598,.769,.031,.018)
     well('Óptica baja',head,fore,.02,ink,13,4)
     projector(p,s,.589,.69,.046,1,.031)
     projector(p,s,.71,.703,.035,.513,.032)
     const brow=(u,v,d)=>p(.459+.337*u+.024*v,.822+.029*u+.044*v-.017*sin(PI*u),d)
     relief('Visera de matriz',ink,16,2,brow,fore,.017,-.009)
     for(let i=0;i<6;i++)diode(brow,s,(u,v)=>[.064+i*.147+.121*u+.019*v,.251+.481*v],.364,.029,3)
     const vent=map(p,.526,.796,.298,.563,-.035,.004)
     well('Cortina de aire',vent,fore,.019)
     insert('Deflector de aire',metal,vent,fore,.679,.774,.061,.921,.037,1,4,.016)
     for(let i=0;i<3;i++)patch('Filo de conducto',frame,vent,fore,.093,.564,.157+i*.257,.206+i*.257,.029,6,1)
     const rail=(u,v,d)=>cabin.crown(s*(.872+.044*v),.027+.93*u,d+.022*sin(PI*u))
     relief('Guía de techo',metal,18,1,rail,up,.012,-.044,ink)
   }else if(v12){
     // The fine DRL lives in a blade under the upper intake. Its projector
     // is separate and mounted inside the cooling channel, never on the hood.
     const brow=(u,v,d)=>p(.369+.387*u+.039*v,.6+.084*u+.071*v-.027*sin(PI*u),d)
     relief('Canal de luz superior',frame,18,4,brow,fore,.024,-.009)
     diode(brow,s,(x,y)=>[.051+.894*x,.151+.233*y+.157*x*x],.417,.033,15)
     const lampBay=(u,v,d)=>p(.606+u*.166+.046*v-.039*u*v,.337+.228*v+.026*u,d)
     well('Canal de faro inferior',lampBay,fore,.018,ink,9,5)
     projector(p,s,.705,.494,.041,1,.029,.861)
     insert('Labio óptico',frame,lampBay,fore,.112,.919,.229,.311,.035,8,1,.015)
     const trough=(x,y,d)=>deck(.423+.323*x+.022*y,N-.137-.377*x-(.059+.041*sin(PI*x))*y,d)
     well('Salida de aire de morro',trough,up,.011,ink,15,3)
     patch('Filamento superior',white,trough,up,.054,.882,.12,.251,.018,16,1)
     const gill=(x,y,d)=>side(.824+.199*x-.156*y,.418+.418*y+.063*x,d)
     well('Branquia de aleta',gill,axis,.02,frame)
     insert('Nervio de toma lateral',paint,gill,axis,.097,.772,.562,.647,.042,7,1,.014)
     const fillet=(u,v,d)=>side(-.919+.501*u,.365+.219*u+.035*v,d)
     insert('Cuña de estribo',A,fillet,axis,0,1,0,1,.018,9,2,-.012)
   }else{
     const head=(u,v,d)=>{
       const t=2*u-1
       const z=gle?.424:.391,y=gle?.751:.694
       return p(z+(gle?.373:.361)*u+(gle?.016:.041)*v,y+(gle?.038:.057)*u-.022*sin(PI*u)+v*(gle?.156:.104)*(1-.325*t**6),d)
     }
     well(gle?'Caja de proyector doble':'Caja de proyector afilada',head,fore,.023,ink,17,5)
     for(const i of [0,1]){
       const x=(gle?.527:.521)+.127*i,y=(gle?.789:.741)+i*(gle?.017:.02)
       projector(p,s,x,y,gle?.039:.029,i?.53:1,.035,gle?.892:.775)
     }
     diode(head,s,(x,y)=>[.061+.837*x,.739+.146*y-.409*x**9],.362,.04,18)
     if(gle)for(const i of [0,1])diode(head,s,(x,y)=>[.289+i*.332+.121*x+.044*y,.566+.216*x],.336,.045,5)
     const intake=map(p,.474,gle?.808:.759,.284,gle?.628:.583,gle?-.061:.043,.008)
     well('Toma de esquina',intake,fore,.021,frame,11,4)
     if(gle){
       for(let i=0;i<2;i++)insert('Cuchilla de toma',metal,intake,fore,.066,.936,.298+i*.329,.357+i*.329,.052,11,1,.015)
     }else{
       ribs(intake,fore,4,.141,.875,.03)
       for(let i=0;i<3;i++){
         const z=.989-.158*i,y=.823-.012*i
         oval('Branquia triple',metal,side,axis,z,y,.064,.049,.018,6,.002,body,-.014)
         oval('Fondo de branquia',ink,side,axis,z,y,.047,.034,.023,6,.002,body,.012)
       }
       const louvre=map(deck,.236,.421,1.389,1.845,.023)
       well('Extractor de capó',louvre,up,.01,ink,6,8)
       for(let i=0;i<4;i++)insert('Lama de capó',frame,louvre,up,.087,.906,.163+.2*i,.233+.2*i,.019,4,1,.009)
     }
   }

   const lens=(u,v,d)=>{
     const t=2*u-1,x=ev?.331:v12?.328:gle?.281:.312
     const y=ev?.853:v12?.781:gle?.844:.818
     return q(x+(v12?.421:.458)*u+(gle?.064:.032)*(v-.5),
       y+(gle?.069:lev?.056:.026)*u+(v-.5)*(gle?.124:v12?.103:.14)*(1-(gle?.506:.222)*t**4),d)
   }
   relief('Marco de piloto',frame,16,5,lens,aft,.02,-.012)
   insert('Tulipa de piloto',ruby,lens,aft,.039,.967,.067,.935,.025,14,4,.014)
   if(ev){
     insert('Freno',tail,lens,aft,.081,.93,.637,.857,.032,14,1,.019)
     for(let i=0;i<5;i++)insert('Celda de posición',guide,lens,aft,.087+.176*i,.216+.176*i,.172,.499,.032,3,1,.019)
   }else if(v12){
     for(const j of [0,1]){
       const start=.058+.46*j
       insert('Núcleo de piloto',black,lens,aft,start,start+.41,.151,.853,.029,6,2,.018)
       insert(j?'Freno':'Posición',j?tail:guide,lens,aft,start+.014,start+.397,.604,.826,.036,7,1,.02)
       insert('Canto de posición',guide,lens,aft,start+.031,start+.389,.199,.373,.035,7,1,.023)
     }
   }else{
     insert('Freno',tail,lens,aft,.092,.927,.596,.833,.031,15,1,.022)
     const arc=(u,y,d)=>lens(.093+.803*u,.154+.131*y+(lev?.471:.236)*(1-u)**5,d)
     relief(lev?'Bumerán posterior':'Filo posterior',guide,14,1,arc,aft,.037,.018,ruby)
     if(gle)for(let j=0;j<3;j++)patch('Célula de piloto',white,lens,aft,.424+.149*j,.506+.149*j,.371,.464,.032,2,1)
   }
   stops.push(lens(.622,.711,.039))
   if(!ev)for(const j of sides){
     const x=o.outletX+(gle?.073:.07)*j
     if(gle){
       const shape=map(q,x-.062,x+.062,o.outletY-.044,o.outletY+.044,.011)
       relief('Embellecedor',metal,5,2,shape,aft,.082,.005,metal)
       insert('Cola de escape',black,shape,aft,.065,.934,.114,.866,.088,5,2,.063)
     }else outlet(s*x,o.outletY,.057)
   }
 }
 highStop(ev?.995:v12?.891:gle?.992:.962)
}
