// P14. Four saloons with their own door cutlines, cabin sections, running
// lights and deck-mounted trim. Positive Z points towards the front.
export function saloons(model){
 const common={street:'saloon',poster:true,doors:4,bank:[8,1]}
 model('munich','München M5','Berlina alemana de los noventa','283fa2 54c5ea b4b1ad e02c46','MUN539',
  [-2.392,2.392,1.437,.335,.249,.767,.141],[-1.386,1.444],
  [[-2.392,.752,.918,.937],[-2.281,.831,.988,.99],[-2.046,.868,1.009,1.005],[-1.744,.878,.998,1.001],[-1.402,.9,.966,1.001],[-1.106,.873,.957,.984],[-.528,.856,.941,.943],[.199,.85,.91,.914],[.839,.873,.89,.92],[1.287,.895,.859,.945],[1.459,.899,.851,.946],[1.81,.882,.827,.89],[2.115,.852,.806,.83],[2.292,.829,.786,.802],[2.392,.784,.77,.765]],
  [-1.823,.867,.783,-1.143,.223,.649,.051,.048],
  {...common,description:'Ocho cilindros, cuatro coronas de luz y tres franjas que recorren un solo flanco.',
   arc:.041,post:.552,spokes:18,pairs:true,plateY:.61,outletY:.246,outletX:.519,tip:[.104,.132],bend:[.158,.082,.129,.078],crease:.249})
 model('crown','Crowne V','Berlina americana con compresor','542e48 e3b75b d49551 231f2c','CRW668',
  [-2.4885,2.4885,1.437,.345,.267,.804,.136],[-1.4755,1.4715],
  [[-2.4885,.757,.956,.948],[-2.365,.858,1.042,1.026],[-2.152,.91,1.052,1.044],[-1.826,.937,1.019,1.053],[-1.478,.9415,.984,1.054],[-1.042,.915,.981,.997],[-.479,.883,.943,.949],[.312,.881,.916,.93],[.768,.903,.902,.94],[1.251,.936,.888,.97],[1.488,.941,.858,.976],[1.878,.917,.812,.916],[2.186,.893,.769,.846],[2.38,.839,.736,.813],[2.4885,.773,.707,.763]],
  [-2.035,.932,.805,-1.056,.211,.659,.064,.061],
  {...common,description:'Granate oscuro, líneas de latón, faros en cascada y V8 de compresor volumétrico.',
   arc:.068,post:.577,spokes:10,plateY:.569,outletY:.24,outletX:.529,tip:[.158,.18],bend:[.214,.119,.204,.119],crease:.31})
 model('boxer-s','Boxer STI','Berlina japonesa de rally','184eaf fcdc47 cda14f 263760','BXR555',
  [-2.2075,2.2075,1.44,.32,.231,.749,.152],[-1.2625,1.2775],
  [[-2.2075,.719,.95,.91],[-2.102,.789,.998,.988],[-1.906,.833,1.01,1.017],[-1.548,.85,1.005,1.019],[-1.259,.87,.972,1.029],[-.904,.831,.955,.957],[-.21,.814,.914,.934],[.443,.817,.901,.927],[.866,.845,.864,.934],[1.297,.87,.837,.947],[1.54,.865,.827,.916],[1.79,.841,.808,.875],[2.019,.815,.774,.824],[2.2075,.735,.707,.762]],
  [-1.634,.897,.751,-1.027,.198,.638,.054,.041],
  {...common,description:'Bóxer turbo, dos tomas de aire, llantas doradas y un gran alerón en puente.',
   arc:.053,post:.555,spokes:10,bank:[4,1],plateY:.567,outletY:.244,outletX:.514,tip:[.123,.167],bend:[.166,.092,.173,.091],crease:.388})
 model('fiera','Fiera SV','Berlina británica de circuito','f45114 241f2c 1a1d2b 242331','FIR008',
  [-2.3565,2.3565,1.436,.353,.274,.826,.116],[-1.3735,1.4615],
  [[-2.3565,.776,.91,.92],[-2.249,.875,.987,.976],[-2.109,.926,1.007,1.018],[-1.742,.96,.99,1.047],[-1.384,.977,.965,1.079],[-1.058,.93,.947,.984],[-.672,.889,.928,.944],[.194,.891,.886,.902],[.817,.925,.856,.922],[1.283,.96,.834,.958],[1.479,.973,.825,.976],[1.783,.948,.81,.904],[2.073,.903,.762,.823],[2.241,.862,.715,.766],[2.3565,.785,.666,.719]],
  [-1.897,.827,.795,-1.015,.163,.651,.054,.049],
  {...common,description:'Naranja de circuito, aletas ensanchadas, felino de tinta en el costado y plano trasero de carbono.',
   arc:.063,post:.562,spokes:10,pairs:true,plateY:.511,outletY:.233,outletX:.527,tip:[.119,.159],bend:[.193,.103,.178,.096],crease:.251})
}

const {PI,sin,cos,abs,exp,sqrt}=Math
function ease(k){const x=Math.max(0,Math.min(1,k));return x*x*(3-2*x)}
const round=x=>exp(-x*x)
export function saloonHeight(o,z,t,y,f){
 const classic=o.id==='munich',st=o.id==='boxer-s',crown=o.id==='crown'
 const q=ease((z-o.cabin.low[1]+.14)/(o.nose-o.cabin.low[1]+.14)),a=t*t
 const ridge=o.crease+(classic?.279:st?.201:crown?.126:.249)*(1-q)
 const base=y+(f-y)*ease((t-(classic?.302:.268))/(st?.581:.552))-(classic?.008:.016)*a-(classic?.037:st?.05:.062)*a**6
 const form=classic?.016*(1-ease((t-ridge+.03)/.142))
   :st?.023*round(t/.41)+.01*round((t-.706)/.097)
   :crown?.025*round((t-ridge)/.071)-.012*round((t-ridge-.137)/.173)+.018*(1-a)
   :.036*round(t/.347)+.013*round((t-.486)/.109)-.017*round((t-.591)/.118)
 return base+form*sin(PI*q)**1.37*(1-a**4)
}
export function saloonGlass(o,pane,frame,glass,surface,flank,s){
 const old=o.id==='munich',ct=o.id==='crown',st=o.id==='boxer-s'
 const b=o.post,q=ct?.108:old?.061:.073,h=ct?.309:old?.164:st?.21:.238
 const slope=ct?.165:.101
 // Fixed rear quarter and leading frame on either side of the two doors.
 pane(frame,[[q-.027,h],[q,.539],[q+slope,.836],[q+.208,.926],[b,.957],[.84,.933],[.924,.791],[.978,.096],[b,.112],[q+.109,h-.012]],.009)
 pane(glass,[[q+.012,h+.061],[q+.039,.506],[q+slope+.014,.767],[q+.223,.857],[b-.003,.881],[b-.031,.174],[q+.122,h+.05]],.016)
 pane(glass,[[b+.007,.172],[b+.034,.882],[.819,.868],[.893,.757],[.954,.157]],.016)
 if(!st)surface('Montante trasero',frame,1,5,(u,v)=>flank(q+.152+.019*u+.04*v,h+.023+(.806-h)*v,.021),[s,0,0])
}
export function saloonTrim(c,a){
 const {opt:o,body,sides,paint,ink,coal,accent:A,frame,voidM:black,metal,white,blue,amber,rotor,guide,ruby,lamp,tail,red,
   box,bar,surface,graphic,relief,detachable,light,stops,cabin,back:B,nose:N,top,mix,width,sidePt}=c
 const {D,hood,front,rear,up,fore,aft,patch,span,insert,oval,ring,well,seam,highStop,outlet,ribs,map,dir,projector,diode,spoiler}=a
 const m=o.id==='munich',ct=o.id==='crown',st=o.id==='boxer-s',j=o.id==='fiera'
 const x0=o.rear+o.rearArch+.082,x1=o.front-o.arch-.082,start=o.cabin.low[1],base=o.base
 const mouth=(u,v,d)=>front((2*u-1)*(.414+.066*sin(PI*v)-.05*v),base+.054+(j?.139:ct?.17:.211)*v+.029*(1-(2*u-1)**2),d)
 well('Entrada de radiador',mouth,fore,.018,frame,18,4)
 ribs(mouth,fore,3,.112,.895,.026)
 const chin=(u,v,d)=>front(width(N)*.974*(2*u-1),base+.045*v+.017*(2*u-1)**4,d)
 relief('Spoiler inferior',m||st?paint:ink,22,1,chin,fore,ct||j?.088:.045,-.016,ink)
 if(ct||j)patch('Borde del spoiler',ct?rotor:paint,chin,fore,.083,.917,.666,.878,.092,22,1)
 if(st){
   const intake=(u,v,d)=>hood((2*u-1)*(.227+.051*v),1.154+.493*v,d+.125*v**1.36)
   relief('Toma de intercooler',paint,17,9,intake,up,.007,-.143,paint)
   const throat=(u,v,d)=>hood(.506*(u-.5),1.648+d,.014+.097*v*(1-.139*(2*u-1)**4))
   relief('Garganta de toma',ink,15,3,throat,fore,.012,-.062,frame)
   patch('Filtro oscuro',black,throat,fore,.029,.968,.091,.898,.016,14,3)
   const roof=(u,v,d)=>cabin.crown((2*u-1)*(.214+.032*v),.538+.302*v,.059*v+d)
   relief('Toma de techo',paint,12,6,roof,up,.007,-.067,paint)
   const slit=(u,v,d)=>{
     const [x,y,z]=cabin.crown((u-.5)*.434,.841,.009+.043*v)
     return [x,y,z+d]
   }
   relief('Respiradero de techo',ink,8,2,slit,fore,.006,-.023)
   const z=B+.169,h=1.273,g=detachable('Alerón',0,h,z)
   const foil=(u,v,k)=>[.732*(u*2-1),.016*sin(PI*v)-.033*(u*2-1)**2-.024*v-k*.029,.248*(v-.5)+.058*(u*2-1)**2]
   for(const t of [0,1]){
     const s=2*t-1
     surface('Puente de ala',paint,20,4,(u,v)=>foil(u,v,t),[0,-s,0],g)
     surface('Canto de ala',paint,20,1,(u,v)=>foil(u,t,v),[0,0,s],g)
     surface('Extremo de ala',paint,4,1,(u,v)=>foil(t,u,v),[s,0,0],g)
     const floor=hood(.69*s,z+.036)[1]-h
     box('Pilar en puente',paint,.708*s,(floor-.051)/2,.059,.076,-floor-.011,.266,.024,g)
   }
   box('Puente de apoyo',paint,0,-.271,.049,1.443,.064,.21,.018,g)
   well('Calandra baja',map(front,-.346,.346,.493,.647,.058,.013),fore,.014,ink,15,4)
   oval('Emblema de proa',D,front,fore,0,.569,.068,.045,.024,6,.004,body,-.009)
 }else if(!m){
   const mask=(u,v,d)=>{
     const t=2*u-1,h=2*v-1
     if(ct)return front(t*(.351+.131*v),.408+.284*v+.066*t*t*(1-v),d)
     return front(t*(.411-.048*h**6),.512+.144*h*(1-.163*t**6)+.015*t*t,d)
   }
   well('Calandra de malla',mask,fore,.021,ct?metal:ink,22,7)
   for(let i=0;i<6;i++){
     const j=.139+.132*i
     const honey=(u,v,d)=>mask(.067+.861*u,j+.022*(1-cos(PI*(24*u+i)))+.017*v,d)
     patch('Rejilla entrelazada',frame,honey,fore,0,1,0,1,.029,48,1)
   }
   if(ct){
     const shield=(u,v,d)=>front((2*u-1)*(.054+.031*v),.531+.097*v+.016*(2*u-1)**2,d)
     relief('Escudo en V',metal,13,4,shield,fore,.038,.017)
     patch('Espejo de escudo',A,shield,fore,.173,.827,.329,.698,.042,9,2)
     spoiler(.707,.061,.113,B+.083,ink)
   }else{
     oval('Bisel de insignia',metal,front,fore,0,.534,.061,.061,.041,6,.003,body,.016)
     oval('Gema de insignia',ruby,front,fore,0,.534,.052,.052,.045,6,.007,body,.036)
     spoiler(.823,.267,.254,B+.245,ink)
   }
 }else{
   oval('Bisel de insignia',metal,hood,up,0,N-.113,.051,.049,.009,7,.002,body,-.009)
   oval('Esmalte de insignia',A,hood,up,0,N-.113,.04,.038,.014,6,.005,body,.005)
 }

for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),side=(z,y,d)=>sidePt(z,y,s,d),axis=[s,0,0]
   if(m){
     // Two separate kidney openings, each with a rolled rim and vertical fins.
     const kidney=(u,v,d)=>{
       const x=2*u-1,y=2*v-1
       return p(.151+.133*x*(1-.163*y**6),.63+.109*y*(1-.136*x**6)-.008*x,d)
     }
     well('Riñón cromado',kidney,fore,.027,metal,10,7)
     for(let i=0;i<7;i++)insert('Varilla',ink,kidney,fore,.109+.12*i,.141+.12*i,.111,.873,.039,1,3,.022)
     const lens=(u,v,d)=>p(.304+.438*u+.024*(v-.5)*(1-u),.629+.013*u+.184*(v-.5)*(1-.249*(2*u-1)**6),d)
     relief('Óptica de doble aro',frame,16,5,lens,fore,.018,-.005)
     patch('Caja de faros',black,lens,fore,.024,.976,.064,.952,.024,14,4)
     for(const [x,power] of [[.399,1],[.556,.49]]){
       projector(p,s,x,.633,.041,power,.033)
       diode(p,s,(u,v)=>[x+(.061+.011*v)*cos(2*PI*u),.633+(.061+.011*v)*sin(2*PI*u)],.377,.042,28)
     }
     insert('Ámbar envolvente',amber,lens,fore,.789,.972,.124,.867,.031,5,4,.021)
     insert('Banda de defensa',ink,p,fore,.313,.768,.424,.487,.037,11,2,-.008)
     const pocket=map(p,.492,.721,.215,.334,-.012,.014)
     well('Nido antiniebla',pocket,fore,.016)
     projector(p,s,.619,.29,.036,.169,.029)
     const mould=(u,v,d)=>side(mix(x0,x1,u),.418+.056*v-.021*u,d)
     relief('Moldura protectora',ink,16,1,mould,axis,.024,-.009,frame)
     oval('Baliza lateral',amber,side,axis,.977,.61,.057,.023,.012,5,.001,body,-.01)
     if(s>0){
       for(const [i,mat] of [[0,A],[1,blue],[2,D]]){
         const stripe=(u,v,d)=>{
           const z=mix(N-.019,start-.068,v)
           return deck(.184+.061*i+.058*u+.117*v+.255*ease((v-.491)/.509),z,d)
         }
         patch('Banda de capó',mat,stripe,up,0,1,0,1,.009,3,24)
         const sweep=(u,v,d)=>side(.795-.452*v-.197*i-.19*u,.197+.645*v,d)
         patch('Diagonal de puerta',mat,sweep,axis,0,1,0,1,.011,4,11)
         const ribbon=(u,v,d)=>{
           const z=mix(.334-.192*i,B+.081,u)
           return side(z,top(z,1)-.045-.039*i+.037*v,d)
         }
         patch('Cintura tricolor',mat,ribbon,axis,0,1,0,1,.015,33,1)
       }
     }
   }else if(st){
     const lens=(u,v,d)=>{
       const t=2*u-1
       return p(.364+.338*u+.061*(v-.5),.59+.046*u+.206*(v-.5)*(1-.386*t**4)-.022*sin(2*PI*u),d)
     }
     relief('Faro lobulado',metal,16,6,lens,fore,.019,-.013)
     patch('Pantalla de óptica',ink,lens,fore,.05,.961,.061,.913,.026,15,4)
     projector(p,s,.455,.59,.048,1,.032,1.057)
     projector(p,s,.602,.645,.043,.42,.031)
     diode(lens,s,(u,v)=>[.103+.791*u,.122+.076*v+.039*sin(PI*u)],.29,.042,15)
     insert('Ámbar de aleta',amber,lens,fore,.862,.956,.376,.729,.036,2,3,.022)
     const pocket=map(p,.489,.693,.208,.416,-.027,.013)
     well('Foso de rally',pocket,fore,.017)
     projector(p,s,.586,.319,.056,.192,.034)
     insert('Aleta inferior',paint,pocket,fore,.049,.946,.083,.191,.042,7,1,.014)
     // A swept comet with six independent four-point glints.
     const comet=(z,y,d)=>side(z,y,d)
     graphic('Cometa',A,[[.763,.281],[.653,.422],[.433,.525],[.048,.606],[-.417,.725],[-.873,.807],[-.622,.717],[-.317,.577],[-.202,.478],[-.207,.396],[-.342,.326],[-.596,.284],[.041,.231],[.581,.218]],(z,y)=>comet(z,y,.012),5,axis)
     for(const [i,j] of [[0,.045],[1,.028]])seam('Estela de cometa',A,side,axis,[[-.41-.172*i,.592-.018*i],[-.932,.743-.069*i]],.012,j)
     for(const [z,y,r] of [[-.067,.407,.098],[-.283,.44,.056],[-.464,.467,.044],[-.493,.381,.042],[-.643,.511,.049],[-.694,.427,.036]]){
       const star=[[0,1],[.194,.17],[1,0],[.197,-.19],[0,-1],[-.19,-.185],[-1,0],[-.193,.167]]
       graphic('Destello',A,star,(x,t)=>side(z+x*r*1.29,y+t*r,.02),2,axis)
     }
   }else if(ct){
     const lens=(u,v,d)=>p(.474+.27*u+.016*(v-.5),.61+.059*u+.124*(v-.5)*(1-.228*(2*u-1)**6),d)
     relief('Óptica en cascada',frame,12,5,lens,fore,.023,-.018)
     insert('Fondo de faro',black,lens,fore,.022,.945,.079,.939,.029,12,4,.019)
     for(const [i,x] of [[0,.546],[1,.655]])projector(p,s,x,.639+.021*i,i?.031:.037,i?.53:1,.035,.861)
     diode(lens,s,(u,v)=>[.049+.86*u,.095+.131*v+.544*u**7],.424,.046,15)
     const cheek=(u,v,d)=>p(.457+.282*u+.043*v,.196+.094*u+.237*v+.031*u*v,d)
     well('Conducto de esquina',cheek,fore,.031,ink,13,5)
     ribs(cheek,fore,3,.128,.885,.046)
     const drop=(u,v,d)=>p(.672+.039*u+.036*v,.246+.372*v-.017*u,d)
     relief('Portaluz lateral',ink,3,9,drop,fore,.049,-.005)
     diode(drop,s,(u,v)=>[.217+.488*v,.049+.885*u],.422,.056,11)
     seam('Filete de capó',A,deck,up,[[.147,N-.049],[.256,1.86],[.36,start-.101]],.009,.018)
     seam('Bifurcación de capó',A,deck,up,[[.267,1.851],[.519,1.564],[.561,start-.123]],.013,.011)
     seam('Filete lateral',A,side,axis,[[x1,.281],[.737,.425],[-.622,.51],[-.853,.777]],.012,.018)
     seam('Derivación lateral',A,side,axis,[[-.204,.493],[-.478,.724],[-.517,.864]],.016,.013)
     seam('Trazo de aleta',A,side,axis,[[-.868,.789],[-1.106,.907],[-1.692,.936],[-2.315,.89]],.011,.019)
     oval('Escudo de aleta',A,side,axis,x1+.067,.756,.066,.035,.014,5,.002,body,-.008)
   }else{
     const lens=(u,v,d)=>p(.431+.322*u+.053*(v-.5),.565+.061*u+.133*(v-.5)*(1-.232*(2*u-1)**4)-.017*sin(PI*u),d)
     relief('Máscara en J',frame,16,5,lens,fore,.019,-.014)
     patch('Pantalla de faro',black,lens,fore,.035,.956,.078,.914,.024,14,4)
     projector(p,s,.532,.578,.035,1,.033,.931)
     projector(p,s,.653,.606,.031,.52,.032)
     diode(lens,s,(u,v)=>[.051+.872*u,.079+.098*v+.662*u**7],.421,.041,17)
     const mouth=(u,v,d)=>p(.476+.251*u+.028*v,.179+.009*u+.221*v-.061*v*(1-u)**6,d)
     well('Foso de freno',mouth,fore,.026,ink,11,5)
     ribs(mouth,fore,3,.188,.939,.035)
     insert('Agalla negra',ink,side,axis,.827,1.087,.761,.81,.019,8,1,-.008)
     surface('Vaciado del capó',ink,21,2,(u,v)=>deck(.529*u-.033*u*v,1.772-.411*u**8-.048*(1-u**3)*v,.009),up)
     const sweep=(u,v,d)=>{
       const z=mix(-.72,-1.976,u)
       return side(z,.796+.082*u+.101*sin(PI*u)+v*(.064-.056*u),d)
     }
     patch('Lomo de felino',A,sweep,axis,.026,.957,.011,.989,.02,22,2)
     const emblem=(z,y)=>side(z,y,.014)
     // Original angular cat, cut entirely in panel coordinates.
     const cut=(pts)=>graphic('Felino de puerta',A,pts,emblem,4,axis)
     cut([[-.032,.462],[-.058,.548],[-.132,.609],[-.157,.698],[-.308,.743],[-.497,.814],[-.748,.861],[-.784,.795],[-.601,.751],[-.683,.674],[-.411,.725],[-.196,.647],[-.111,.548],[-.104,.446]])
     cut([[-.136,.467],[-.231,.545],[-.321,.548],[-.442,.476],[-.493,.408],[-.429,.318],[-.369,.41],[-.278,.477],[-.207,.481],[-.145,.422]])
     cut([[-.208,.592],[-.363,.682],[-.333,.614],[-.492,.547],[-.371,.569],[-.272,.557]])
     cut([[-.506,.372],[-.609,.451],[-.761,.552],[-.661,.544],[-.567,.496],[-.501,.436]])
   }

// Tail lamps. Keep the stop surface distinct from the position light
   // and the central repeater so braking works in both renderer paths.
   if(ct){
     const blade=(u,v,d)=>q(.622+.13*u+.031*v,.44+.439*v+.027*u-.043*(1-u)*(1-v),d)
     relief('Marco de hoja vertical',ink,7,16,blade,aft,.016,-.011)
     insert('Rubí vertical',ruby,blade,aft,.113,.904,.042,.95,.023,5,13,.013)
     insert('Freno',tail,blade,aft,.214,.525,.146,.762,.031,3,11,.019)
     patch('Línea vertical',guide,blade,aft,.618,.783,.196,.89,.029,2,12)
     insert('Brazo de luz',ruby,q,aft,.454,.708,.789,.869,.036,7,2,.009)
     patch('Posición de cola',guide,q,aft,.488,.702,.83,.848,.041,7,1)
     insert('Luz de reversa',white,q,aft,.492,.626,.76,.782,.017,6,1,-.008)
     stops.push(blade(.45,.66,.038))
   }else if(st){
     const lens=(u,v,d)=>q(.39+.304*u+.033*v,.688+.048*u+.281*(v-.5)*(1-.31*(2*u-1)**6),d)
     relief('Marco de racimo',ink,13,8,lens,aft,.014,-.008)
     insert('Fondo de racimo',ruby,lens,aft,.041,.959,.054,.937,.022,11,7,.012)
     oval('Freno',tail,q,aft,.576,.761,.087,.075,.029,8,.006,body,.017)
     ring('Posición circular',guide,q,aft,.576,.761,.086,.074,.034,.152,22)
     insert('Reversa',white,lens,aft,.148,.449,.16,.341,.029,5,2,.016)
     insert('Intermitente',amber,lens,aft,.496,.883,.174,.367,.03,5,2,.017)
     stops.push(q(.576,.761,.036))
   }else{
     const lens=(u,v,d)=>m?q(.325+.393*u+.026*v,.695+.026*u+.215*(v-.5)*(1-.108*(2*u-1)**6),d)
       :q(.284+.459*u-.023*(1-v),.679+.079*u+.106*(v-.5)*(1-.216*(2*u-1)**4)+.033*sin(PI*u),d)
     relief('Marco de tulipa',ink,16,5,lens,aft,.014,-.008)
     insert('Cristal rojo',ruby,lens,aft,.021,.967,.046,.938,.022,14,4,.01)
     if(m){
       insert('Freno',tail,lens,aft,.075,.932,.145,.563,.028,13,3,.018)
       for(let k=0;k<3;k++){
         const y=.177+.14*k
         patch('Fibra de posición',guide,lens,aft,.105,.9,y,y+.039,.034,13,1)
       }
       insert('Piloto blanco',white,lens,aft,.058,.688,.641,.883,.027,9,2,.016)
       insert('Intermitente de cola',amber,lens,aft,.709,.925,.649,.881,.028,5,2,.018)
       insert('Banda posterior',ink,q,aft,.359,.741,.421,.483,.028,11,1,-.009)
     }else{
       insert('Freno',tail,lens,aft,.069,.941,.379,.753,.028,14,2,.019)
       const curl=(u,v,d)=>q(.541+(.078+.021*v)*cos(PI*u),.762-(.056+.019*v)*sin(PI*u),d)
       oval('Tulipa de gancho',ruby,q,aft,.541,.748,.116,.073,.018,7,.002,body,-.012)
       relief('Gancho de posición',guide,17,1,curl,aft,.033,-.006,ruby)
       patch('Marcha atrás',white,lens,aft,.139,.323,.155,.266,.029,5,1)
       insert('Reflector lateral',ruby,q,aft,.499,.673,.394,.418,.016,7,1,-.011)
     }
     stops.push(lens(.603,.474,.036))
   }
   const edge=ct?.62:m?.53:st?.489:.555,low=o.plateY-.149
   seam('Junta de la tapa',frame,q,aft,[[edge,ct?.898:.85],[.377,.728],[.343,low+.087],[.28,low],[0,low]],.006,.007)
   const reach=o.cabin.low[0]+o.cabin.rearBend[0]*.673
   seam('Borde de maletero',frame,deck,up,[[.631,reach],[edge+.037,B+.184],[edge,B+.015]],.006,.006)
   if(st){if(s>0)outlet(s*o.outletX,o.outletY,.08)}
   else for(const i of [-1,1])outlet(s*(o.outletX+.066*i),o.outletY,.056)
 }
 const lower=map(rear,-.705,.705,base+.014,st?.308:.321,-.067,.013)
 well('Valencia trasera',lower,aft,.017,st?paint:ink,24,4)
 if(ct||j)for(const s of sides)for(const x of [.142,.289])
   insert('Aleta trasera',frame,rear,aft,s*x,s*(x+.018),base+.009,base+.148,.062,1,3,.012)
 const lip=o.plateY+.108
 insert('Tirador de tapa',m||st?paint:frame,rear,aft,-.219,.219,lip-.011,lip+.021,.022,12,2,-.01)
 const badge=m?.799:st?.753:ct?.771:.705
 oval('Insignia de maletero',metal,rear,aft,0,badge,.052,.044,.024,7,.005,body,-.011)
 oval('Centro de insignia',m?A:ct?paint:st?D:ruby,rear,aft,0,badge,.041,.035,.03,6,.005,body,.022)
 highStop(m?.884:ct?.906:st?.867:.831,B-.008)
}
