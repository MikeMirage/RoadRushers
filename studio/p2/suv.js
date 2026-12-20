// P15. Road-biased AWD cars. The taller tyre radius and sill are retained
// at both axles, without the extra suspension lift of the raid vehicles.
export function sportUtilities(model){
 const common={street:'suv',poster:true,doors:4,spokes:10,round:true,bank:[8,1]}
 model('stelva','Stelva QV','SUV italiano de seis cilindros','c61936 0d714d 282335 fff3c8','STL510',
  [-2.351,2.351,1.681,.384,.266,.838,.192],[-1.333,1.485],
  [[-2.351,.803,1.027,1.035],[-2.213,.883,1.118,1.136],[-1.908,.946,1.154,1.179],[-1.569,.969,1.116,1.167],[-1.327,.9775,1.107,1.169],[-.94,.94,1.097,1.112],[-.42,.923,1.065,1.078],[.389,.923,1.029,1.055],[.999,.939,1.02,1.093],[1.49,.972,.985,1.118],[1.795,.949,.95,1.064],[2.083,.915,.906,.979],[2.264,.868,.855,.926],[2.351,.805,.815,.914]],
  [-2.207,1.052,.832,-1.448,.317,.681,.066,.079],
  {...common,description:'Rojo de competición, escudo vertical, cinco aros por rueda y dos respiraderos de capó.',
   arc:.073,post:.567,spokes:5,bank:[6,1],plateY:.64,outletY:.313,outletX:.583,tip:[.125,.151],bend:[.217,.126,.196,.104],crease:.294})
 model('ursa-sv','Ursa SV','SUV italiano de ocho cilindros','ffd024 24202b 1b1a29 e47f13','URS666',
  [-2.556,2.556,1.638,.407,.296,.85,.181],[-1.498,1.505],
  [[-2.556,.839,1.027,1.059],[-2.442,.924,1.126,1.138],[-2.186,.981,1.176,1.193],[-1.797,1.003,1.175,1.204],[-1.501,1.009,1.154,1.233],[-1.065,.97,1.126,1.144],[-.509,.935,1.088,1.095],[.421,.937,1.039,1.067],[.96,.966,1.022,1.101],[1.472,1.002,.979,1.122],[1.813,.99,.94,1.072],[2.195,.946,.89,.97],[2.392,.902,.828,.909],[2.556,.823,.769,.862]],
  [-2.209,1.212,.821,-1.258,.365,.672,.052,.056],
  {...common,description:'Techo grafito, luces en horquilla, arcos facetados y dos franjas negras sobre amarillo.',
   arc:.061,post:.581,pairs:true,blackTop:true,plateY:.583,outletY:.309,outletX:.606,tip:[.162,.171],bend:[.208,.119,.199,.117],crease:.316})
 model('cayen','Cayen GT','SUV cupé alemán','f5efdf 325baf ac734c bb805e','CAY640',
  [-2.471,2.471,1.636,.398,.294,.845,.167],[-1.436,1.459],
  [[-2.471,.823,.981,1.018],[-2.362,.909,1.092,1.136],[-2.108,.963,1.149,1.177],[-1.714,.986,1.126,1.169],[-1.442,.9975,1.11,1.181],[-.953,.947,1.095,1.101],[-.451,.919,1.052,1.057],[.391,.922,1.006,1.032],[.934,.948,.979,1.059],[1.445,.985,.935,1.103],[1.793,.971,.904,1.06],[2.081,.941,.84,.982],[2.293,.902,.763,.885],[2.471,.789,.697,.731]],
  [-2.218,1.079,.82,-1.304,.244,.678,.069,.067],
  {...common,description:'Cuatro puntos de luz por óptica, dos salidas centrales de escape y franjas azules y bronce.',
   arc:.081,post:.578,pairs:true,plateY:.594,outletY:.308,outletX:.09,tip:[.146,.179],bend:[.245,.136,.21,.12],crease:.312})
 model('ranger-sv','Ranger SV','SUV británico con compresor','225cbe f9f1d8 c9c9cf 242330','RNG575',
  [-2.4395,2.4395,1.803,.399,.283,.848,.211],[-1.4075,1.5155],
  [[-2.4395,.859,1.129,1.149],[-2.331,.931,1.176,1.205],[-2.08,.97,1.212,1.21],[-1.689,.992,1.214,1.227],[-1.411,1.005,1.206,1.236],[-.931,.973,1.187,1.192],[-.356,.964,1.153,1.158],[.488,.969,1.118,1.139],[1.137,.985,1.099,1.15],[1.532,1.001,1.08,1.157],[1.948,.988,1.054,1.112],[2.282,.952,1.019,1.049],[2.4395,.884,.981,.989]],
  [-2.365,.969,.875,-1.959,.297,.763,.044,.044],
  {...common,description:'Cabina negra, frontal alto con doble toma de aire, carrocería azul y llantas de cinco palas.',
   arc:.037,post:.615,spokes:5,blackTop:true,plateY:.722,outletY:.339,outletX:.607,tip:[.099,.116],bend:[.153,.096,.112,.084],crease:.39})
}
const {PI,sin,cos,exp,abs}=Math
function blend(q){const t=Math.max(0,Math.min(1,q));return t*t*(3-2*t)}
const g=t=>exp(-t*t)
export function suvHeight(o,z,t,y,f){
 const r=o.id==='ranger-sv',u=o.id==='ursa-sv',c=o.id==='cayen'
 const a=t*t,q=blend((z-o.cabin.low[1]+.273)/(o.nose-o.cabin.low[1]+.273))
 const line=o.crease+(1-q)*(u?.291:.172)
 const shape=r?.015*g(t/.45)-.018*g((t-.611)/.128)
   :u?.023*g((t-line)/.054)-.02*g((t-line-.139)/.155)
   :c?.017*g((t-line)/.074)-.016*g((t-line-.141)/.098)
   :.025*g(t/.39)+.025*g((t-.461)/.139)-.011*g((t-.633)/.096)
 return y+(f-y)*blend((t-(r?.56:u?.264:.225))/(r?.36:u?.604:.63))-(r?.01:.027)*a-(r?.044:.065)*a**6+shape*sin(PI*q)**2*(1-a**4)
}
export function suvGlass(o,pane,frame,glass,surface,flank,s){
 const r=o.id==='ranger-sv',u=o.id==='ursa-sv',post=o.post
 const q=r?.052:u?.14:.101,h=r?.196:u?.311:.243
 pane(frame,[[q-.03,h],[q+.019,.594],[q+.095,.823],[q+.22,.944],[.814,.938],[.919,.855],[.982,.128],[.61,o.id==='stelva'?.117:.145],[q+.127,h-.032]],.009)
 pane(glass,[[q+.007,h+.05],[q+.051,.592],[q+.118,.762],[q+.232,.871],[post+.001,.875],[post-.024,.18],[q+.137,h+.021]],.016)
 pane(glass,[[post+.012,.18],[post+.041,.874],[.8,.874],[.894,.791],[.949,.18]],.016)
 surface('Montante de maletero',frame,2,7,(x,v)=>flank(q+(r?.192:.135)+(r?.044:.018)*x+.031*v,h+.009+(.819-h)*v,.021),[s,0,0])
}
export function suvSpoke(o,surface,parent,m,s,face,R){
 // Annular five-hole wheel with finite thickness and an open inner rim.
 const pt=(u,v,b=0)=>{
   const k=2*PI*u,a=.243+.11*v
   return [s*face*(1.012-.16*(1-v)-.092*b),R*(.565+a*cos(k)),R*(a*sin(k)*.988)]
 }
 surface('Aro de llanta',m,18,2,(u,v)=>pt(u,v),[s,0,0],parent)
 for(const k of [0,1])surface('Retorno de aro',m,18,1,(u,v)=>pt(u,k,v),null,parent)
}

export function suvTrim(c,a){
 const {opt:o,body,sides,paint,ink,accent:A,frame,voidM:black,metal,white,amber,rotor,guide,ruby,lamp,tail,
   box,bar,surface,graphic,relief,light,stops,cabin,back:B,nose:N,top,mix,width,sidePt,sill}=c
 const {D,hood,front,rear,up,fore,aft,patch,span,insert,oval,ring,well,seam,highStop,outlet,ribs,map,dir,projector,diode,roofLip,spoiler}=a
 const it=o.id==='stelva',de=o.id==='cayen',gb=o.id==='ranger-sv',u=o.id==='ursa-sv'
 const b=o.base,start=o.cabin.low[1]
 const chin=(u,v,d)=>front(width(N)*.97*(2*u-1),b+.012+.062*v+.024*(2*u-1)**4,d)
 relief('Patín de proa',it?paint:ink,24,2,chin,fore,.055,-.015)
 if(!it)patch('Remate de patín',gb?metal:paint,chin,fore,.146,.854,.117,.759,.06,16,1)
 if(it){
   // A tapered shield with a closed rounded apex. The vane spacing stays
   // constant in height, independent of the narrower cross-sections.
   const shield=(x,y,d)=>front((2*x-1)*(.041+.281*y**.692),.286+.5*y+.021*(2*x-1)**4,d)
   well('Escudo triangular',shield,fore,.029,metal,18,10)
   for(let i=0;i<6;i++){
     const z=.143+i*.122
     insert('Lama de escudo',frame,shield,fore,.098,.902,z,z+.017,.04,9,1,.028)
   }
   oval('Insignia de proa',metal,front,fore,0,.741,.062,.062,.045,7,.002,body,.017)
   oval('Esfera bicolor',A,front,fore,0,.742,.05,.05,.048,7,.009,body,.04)
   roofLip(.235,.955,.018,paint)
 }else if(u){
   well('Calandra hexagonal',map(front,-.431,.431,.489,.652,.038,-.031),fore,.021)
   well('Difusor de proa',map(front,-.433,.433,.254,.423,-.043,-.018),fore,.026)
   for(let i=-2;i<=2;i++)insert('Deflector de proa',frame,front,fore,i*.173-.018,i*.173+.018,.231,.372,.068,1,4,.009)
   oval('Escudo de proa',D,hood,up,0,N-.136,.05,.046,.011,6,.002,body,-.01)
   roofLip(.192,.959,.027,ink)
   spoiler(.699,.064,.111,B+.091,ink)
 }else if(de){
   const window=map(front,-.402,.402,.271,.635,.027,-.013)
   well('Toma de radiador',window,fore,.024,ink,22,6)
   ribs(window,fore,5,.123,.885,.036)
   patch('Banda azul de capó',A,hood,up,-.102,.102,start-.021,N,.009,7,26)
   patch('Banda azul de techo',A,cabin.crown,up,-.151,.151,.008,.995,.009,6,19)
   patch('Banda azul de portón',A,hood,up,-.102,.102,B,o.cabin.low[0]+.029,.01,6,6)
   roofLip(.213,.983,.045,paint)
 }else{
   const upper=map(front,-.454,.454,.676,.936,.042,.004)
   well('Calandra rectangular',upper,fore,.027,metal,19,6)
   ribs(upper,fore,4,.086,.905,.038)
   const lower=map(front,-.537,.537,.28,.566,-.069,.015)
   well('Rejilla baja',lower,fore,.019)
   ribs(lower,fore,4,.154,.896,.035)
   oval('Placa ovalada',metal,front,fore,.302,.81,.069,.033,.047,6,.002,body,.024)
   oval('Óvalo de esmalte',D,front,fore,.302,.81,.058,.023,.05,6,.004,body,.042)
   roofLip(.197,1,.027,ink)
 }
 const panel=(u,v,d)=>rear((2*u-1)*.746,b+.013+.174*v+.031*(2*u-1)**4,d)
 well('Protección posterior',panel,aft,.023,ink,22,5)
 const z0=o.rear+o.arch+.073,z1=o.front-o.arch-.065
 const y0=o.plateY+.114
 insert('Tirador de portón',gb?metal:ink,rear,aft,-.238,.238,y0-.014,y0+.009,.024,12,2,-.01)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),axis=[s,0,0]
   const side=(z,y,d)=>sidePt(z,y,s,d)
   // Cladding follows both lips. Never use the arch profile to deform
   // the painted surface above it.
   for(const wheel of [o.front,o.rear]){
     const arch=(x,y,d)=>{
       const angle=PI*x,z=wheel+o.arch*cos(angle)
       const y0=sill(z),y1=Math.min(y0+(u?.061:.041),top(z,1)-.009)
       return side(z,mix(y0,y1,y),d+.007*(1-y))
     }
     patch('Arco de protección',de||u?frame:paint,arch,axis,.005,.995,.014,.98,.024,40,2)
   }
   if(it){
     const lens=(x,y,d)=>p(.328+.445*x+.055*x*(y-.5),.698+.074*x+.146*(y-.5)*(1-.367*(2*x-1)**6)-.023*sin(PI*x),d)
     relief('Óptica afilada',frame,18,5,lens,fore,.019,-.015)
     patch('Pantalla oscura',black,lens,fore,.026,.955,.077,.925,.023,16,4)
     projector(p,s,.624,.718,.045,1,.031)
     projector(p,s,.505,.69,.029,.464,.029)
     diode(lens,s,(x,y)=>[.066+.839*x,.764+.109*y-.449*x**8],.387,.04,20)
     diode(lens,s,(x,y)=>[.646+.268*x,.117+.103*y+.251*x**3],.34,.043,9)
     const lower=(x,y,d)=>p(.133+.502*x+.139*y-.13*x*y,.26+.221*y+.018*sin(PI*x),d)
     well('Entrada de esquina',lower,fore,.017,frame,15,4)
     ribs(lower,fore,3,.119,.841,.028)
     const slit=(x,y,d)=>p(.748+.033*x-.076*y,.283+.142*y,d)
     well('Conducto de freno',slit,fore,.013,ink,3,5)
     const vent=(x,y,d)=>deck(.298+.126*x+.061*y,1.437+.464*y+.063*x,d)
     well('Abertura de capó',vent,up,.012,frame,5,9)
     for(let i=0;i<3;i++)insert('Lama de capó',ink,vent,up,.071,.94,.125+.251*i,.233+.251*i,.026,4,2,.009)
     const sash=(x,y,d)=>side(mix(z0,z1,x),.277+.039*x+(.233-.044*x)*y,d)
     patch('Faja de marfil',D,sash,axis,0,1,0,1,.011,18,3)
     patch('Filete italiano',A,sash,axis,.014,.995,.74,.878,.015,18,1)
     const slash=(x,y,d)=>sash(.752+.14*x-.069*y,.711*y,d)
     patch('Corte verde',A,slash,axis,0,1,0,1,.016,5,2)
     graphic('Triángulo de aleta',D,[[.952,.918],[.881,.794],[1.033,.794]],(z,y)=>side(z,y,.012),4,axis)
     for(const [z,y] of [[.952,.872],[.927,.836],[.977,.836]])oval('Hoja',A,side,axis,z,y,.019,.018,.016,3,.001)
   }else if(u){
     const lens=(x,y,d)=>p(.413+.375*x+.077*(y-.5),.715+.053*x+.122*(y-.5)*(1-.153*(2*x-1)**4),d)
     relief('Faro en horquilla',ink,16,4,lens,fore,.021,-.016)
     patch('Recinto de faro',black,lens,fore,.035,.963,.055,.949,.026,15,4)
     projector(p,s,.534,.748,.031,1,.031,.754)
     projector(p,s,.642,.763,.025,.391,.032,.788)
     diode(lens,s,(x,y)=>[.054+.83*x,.139+.126*y+.606*x**6],.411,.042,16)
     diode(lens,s,(x,y)=>[.666+.057*y+.151*x,.338+.506*x],.319,.046,7)
     const vent=(x,y,d)=>p(.464+.312*x+.076*y-.104*x*y,.249+.386*y+.047*x,d)
     well('Conducto hexagonal',vent,fore,.023,frame,13,5)
     for(let i=0;i<3;i++){
       const h=.172+i*.251
       insert('Arista amarilla',paint,vent,fore,.088,.927,h,h+.042,.036,7,1,.018)
     }
     const slash=(x,y,d)=>side(mix(z0,z1,x),.293+.623*y,d)
     for(const t of [.372,.527]){
       const stripe=(x,y,d)=>slash(t+.111*x-.211*y,y,d)
       patch('Doble diagonal',A,stripe,axis,0,1,0,1,.012,4,13)
     }
     graphic('Flecha de aleta',A,[[1.017,.937],[1.041,.724],[.926,.786]],(z,y)=>side(z,y,.01),4,axis)
   }else if(de){
     const lens=(x,y,d)=>{
       const i=x*2-1,j=y*2-1
       return deck(.636+.157*i*Math.sqrt(1-.444*j*j)+.013*j,N-.237-.193*j*Math.sqrt(1-.448*i*i)-.033*i,d)
     }
     relief('Óptica matricial',frame,13,8,lens,up,.01,-.012)
     patch('Fondo de matriz',black,lens,up,.058,.94,.058,.951,.015,11,7)
     for(const i of sides)for(const j of sides){
       const x=.636+.061*i+.006*j,z=N-.237-.072*j-.016*i
       projector(deck,s,x,z,.031,i===-1&&j<0?1:.48,.021,1.316,up)
     }
     const vent=map(p,.446,.736,.316,.591,.017,.013)
     well('Ventana de defensa',vent,fore,.021)
     ribs(vent,fore,3,.108,.64,.029)
     for(const i of [0,1])diode(vent,s,(x,y)=>[.096+.813*x,.7+.116*i+.04*y],.257,.032,11)
     patch('Franja bronce',D,deck,up,.124,.176,start-.019,N,.009,3,25)
     patch('Franja de techo',D,cabin.crown,up,s*.183,s*.26,.005,.993,.009,3,19)
     patch('Franja de portón',D,deck,up,.124,.176,B,o.cabin.low[0]+.026,.009,3,7)
   }else{
     const lens=(x,y,d)=>p(.468+.383*x+.045*(y-.5),.822+.042*x+.185*(y-.5)*(1-.211*(2*x-1)**6),d)
     relief('Máscara de faro',ink,16,5,lens,fore,.023,-.013)
     patch('Revestimiento de óptica',frame,lens,fore,.046,.947,.096,.918,.027,14,4)
     for(const [i,x] of [[0,.561],[1,.713]]){
       projector(p,s,x,.849+.013*i,i?.039:.047,i?.57:1,.033)
       diode(lens,s,(u,v)=>[.066+.356*u+.388*i,.099+.084*v+.436*(2*u-1)**8],.315,.044,13)
     }
     insert('Esquina ámbar',amber,lens,fore,.842,.946,.371,.729,.034,3,3,.023)
     const vent=map(p,.574,.797,.311,.601,.042,-.015)
     well('Canal de esquina',vent,fore,.021,metal,11,4)
     const intake=(x,y,d)=>deck(.628+.126*x,1.086+.437*y+.043*x,d)
     well('Toma de aleta',intake,up,.017,frame,5,9)
     const centre=(x,y,d)=>deck(.047+.315*x,1.56+.455*y,d+.036*y)
     relief('Respiradero central',paint,7,8,centre,up,.008,-.056,paint)
     insert('Ranura frontal',ink,centre,up,.091,.897,.901,.983,.014,6,1,.003)
     const belt=(x,y,d)=>side(mix(z0,z1,x),.332+.478*y,d)
     const flash=(x,y,d)=>belt(.628+.14*x+.12*y,y,d)
     patch('Diagonal de puerta',A,flash,axis,0,1,0,1,.009,5,12)
     patch('Trazo de puerta',A,belt,axis,.047,.638,.001,.191,.014,14,1)
     const fender=map(side,.826,1.059,.752,.902,-.013)
     well('Branquia negra',fender,axis,.021,ink,9,3)
     ribs(fender,axis,2,.142,.855,.032)
   }

const lens=(x,y,d)=>{
     const t=2*x-1
     if(it)return q(.274+.496*x+.034*y,.818+.081*x+.141*(y-.5)*(1-.366*t**4)-.014*sin(PI*x),d)
     if(u)return q(.364+.436*x+.072*(y-.5),.818+.055*x+.133*(y-.5)*(1-.226*t**4),d)
     if(de)return q(.386+.376*x+.029*y,.826+.029*x+.106*(y-.5)*(1-.244*t**4),d)
     return q(.528+.292*x+.041*y,.873+.041*x+.308*(y-.5)*(1-.201*t**6),d)
   }
   relief('Marco de piloto',ink,16,6,lens,aft,.015,-.012)
   insert('Tulipa de piloto',ruby,lens,aft,.035,.973,.051,.95,.023,15,5,.011)
   if(it){
     insert('Freno',tail,lens,aft,.062,.932,.611,.889,.03,14,2,.015)
     const hook=(x,y,d)=>lens(.951-.054*y-.318*x*x,.694-.511*x+.031*y,d)
     relief('Hilo de posición',guide,12,2,hook,aft,.035,.017,ruby)
     patch('Retroceso',white,lens,aft,.174,.713,.289,.411,.027,8,1)
   }else if(u){
     insert('Freno',tail,lens,aft,.084,.909,.41,.637,.028,12,1,.019)
     for(const k of sides){
       const branch=(x,y,d)=>lens(.502+.411*x,.526+.087*(y-.5)+k*(.058+.238*x),d)
       relief('Horquilla de freno',guide,9,1,branch,aft,.033+.003*k,.013,ruby)
     }
   }else if(de){
     insert('Freno',tail,lens,aft,.101,.955,.443,.747,.031,14,2,.016)
     for(let i=0;i<3;i++)patch('Célula de posición',guide,lens,aft,.292+.216*i,.466+.216*i,.194,.361,.029,4,1)
   }else{
     for(const i of [0,1]){
       const y=.823+.124*i
       oval('Freno',tail,q,aft,.711,y,.076,.051,.029,6,.002,body,.018)
       ring('Guía ovalada',guide,q,aft,.711,y,.077,.05,.035,.226,21)
     }
     insert('Marcha atrás',white,lens,aft,.148,.307,.166,.763,.031,3,6,.017)
   }
   stops.push(lens(.617,.519,.038))
   const bottom=o.plateY-.137
   seam('Junta de portón',frame,q,aft,[[gb?.61:.538,top(B,.66)-.015],[.49,.764],[.448,bottom+.048],[.347,bottom],[0,bottom]],.008,.007)
   const marker=map(q,.484,.739,gb?.538:.438,gb?.572:.468,-.021)
   insert('Reflector bajo',ruby,marker,aft,0,1,0,1,.016,8,1,-.01)
   if(de)outlet(s*.09,o.outletY,.077)
   else for(const j of sides)outlet(s*(o.outletX+.071*j),o.outletY,.061)
 }
 if(de||u){
   const ribbon=(x,y,d)=>rear((x*2-1)*(de?.439:.42),de?.826+.043*y:.789+.063*y+.035*(x*2-1)**2,d)
   relief('Puente de ópticas',ink,18,2,ribbon,aft,.018,-.006)
   if(de)insert('Hilo horizontal',guide,ribbon,aft,.01,.99,.342,.658,.028,16,1,.012)
 }
 if(it){
   oval('Insignia trasera',metal,rear,aft,0,.854,.067,.068,.027,6,.003,body,-.007)
   oval('Esmalte trasero',A,rear,aft,0,.854,.059,.061,.033,6,.002,body,.016)
 }
 if(gb)insert('Friso de maletero',ink,rear,aft,-.58,.58,.926,1.004,.027,22,2,.011)
 highStop(gb?1.081:.962,B-.008)
}
