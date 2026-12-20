// P18. The skirted bodies use a narrower, functional rear axle. The
// suspension, service wheel swaps and brake discs stay behind the spats.
export function smallClassics(model){
 const common={street:'europe',poster:true,round:true,doors:4,spokes:8,bank:[4,1]}
 model('paris-2','Parisienne 2','Bicilíndrico francés','e5bd49 681b33 cfc5b3 f4e2b7','PAR602',
  [-1.915,1.915,1.6,.319,.167,.629,.218],[-1.13,1.27],
  [[-1.915,.512,.706,.669],[-1.79,.61,.805,.762],[-1.568,.685,.882,.819],[-1.142,.737,.914,.914],[-.735,.696,.926,.888],[-.411,.658,.931,.897],[.204,.658,.933,.894],[.716,.686,.942,.87],[.958,.71,.917,.906],[1.273,.74,.879,.929],[1.508,.715,.829,.848],[1.757,.631,.738,.69],[1.915,.536,.652,.544]],
  [-1.799,.769,.635,-.871,.438,.552,.086,.099],
  {...common,description:'Bicolor mostaza y burdeos con capota de lona, faros sobre barra y aletas onduladas.',
   arc:.116,post:.49,plateY:.474,outletX:.273,outletY:.281,tip:[.083,.112],bank:[2,1],bend:[.076,.061,.151,.125]})
 model('burbuja','Bubble 57','Microcoche de puerta frontal','87cbd2 f5e6cb 9accd0 fbe1bd','BUB300',
  [-1.1775,1.1775,1.34,.241,.14,.589,.163],[-.697,.803],
  [[-1.1775,.44,.608,.582],[-1.061,.497,.683,.66],[-.798,.533,.753,.742],[-.592,.562,.77,.759],[-.292,.601,.765,.748],[.014,.638,.761,.751],[.388,.663,.758,.766],[.71,.69,.756,.777],[.901,.681,.733,.754],[1.072,.618,.68,.677],[1.1775,.547,.59,.589]],
  [-1.071,.992,.57,-.531,.404,.487,.109,.098],
  {...common,doors:1,spokes:6,description:'Azul pastel y crema, puerta delantera, faros exteriores y dos ruedas traseras muy juntas.',
   arc:.116,post:.469,plateY:.394,outletX:.151,outletY:.206,rearAxle:.261,tip:[.061,.081],bank:[1,1],bend:[.182,.124,.166,.138]})
 model('montane-110','Montane 110','Berlineta francesa de rally','2088e5 f8eedc c5c6c9 d0a532','MON160',
  [-1.925,1.925,1.13,.302,.219,.641,.139],[-.942,1.158],
  [[-1.925,.618,.658,.624],[-1.828,.681,.746,.743],[-1.62,.737,.783,.833],[-1.347,.752,.775,.864],[-.955,.76,.784,.89],[-.553,.72,.746,.798],[-.107,.703,.735,.746],[.443,.716,.71,.755],[.872,.742,.668,.816],[1.153,.76,.635,.859],[1.399,.748,.607,.82],[1.667,.72,.561,.731],[1.828,.681,.519,.62],[1.925,.603,.437,.537]],
  [-1.558,.701,.653,-.69,.149,.542,.065,.076],
  {...common,doors:2,description:'Azul de competición con cuatro faros redondos, nervio central y motor trasero.',
   arc:.073,post:.372,plateY:.472,outletX:.286,outletY:.194,tip:[.113,.111],bend:[.184,.085,.214,.132]})
 model('d21','Déesse 21','Berlina de perfil aerodinámico','abccb6 eae2c7 c9c3b7 f5cd69','DSS021',
  [-2.437,2.437,1.47,.347,.199,.764,.171],[-1.614,1.511],
  [[-2.437,.608,.661,.692],[-2.326,.701,.728,.768],[-2.108,.777,.81,.857],[-1.74,.812,.879,.952],[-1.423,.828,.921,.966],[-.983,.842,.943,.971],[-.396,.854,.969,.982],[.312,.864,.99,.999],[.925,.89,.971,.991],[1.531,.9015,.889,.998],[1.867,.886,.789,.937],[2.18,.842,.694,.846],[2.346,.789,.64,.746],[2.437,.702,.584,.661]],
  [-1.928,.992,.772,-1.194,.351,.647,.071,.064],
  {...common,description:'Verde agua con techo marfil, ópticas bajo cristal y ruedas traseras carenadas.',
   arc:.057,post:.544,plateY:.461,outletX:.387,outletY:.232,rearAxle:.646,tip:[.101,.121],bend:[.245,.153,.167,.097]})
}

const {sin,cos,PI,exp,min,max}=Math
const bump=t=>exp(-t*t)
const smooth=t=>{const k=min(1,max(0,t));return k*k*(3-2*k)}
export function europeHeight(o,z,t,y,f){
 const bubble=o.id==='burbuja',rally=o.id==='montane-110',cv=o.id==='paris-2'
 const a=t*t,front=smooth((z-o.cabin.low[1]+.19)/.61)
 if(bubble)return y+(f-y)*a-.062*a**3
 const k=cv?.041:rally?.032:.019
 const arc=y+(f-y)*smooth((t-(rally?.364:.311))/.522)-.019*a-.05*a**5
 const dip=cv?.082*bump((t-.519)/.117):rally?.019*bump((t-.467)/.177):.014*bump((t-.524)/.12)
 return arc+front*(1-a**3)*(k*bump(t/(rally?.068:.409))-dip)
}
export function europeGlass(o,pane,frame,glass,surface,flank,s){
 const bubble=o.id==='burbuja',cv=o.id==='paris-2',rally=o.id==='montane-110'
 const z=o.post,q=bubble?.112:cv?.051:rally?.139:.059
 const h=bubble?.309:cv?.181:rally?.296:.151
 pane(frame,[[q,h],[q+.023,.63],[q+.133,.887],[z,.924],[.825,.926],[.919,.852],[.976,.127],[.648,.103],[q+.113,h-.033]],.009)
 pane(glass,[[q+.031,h+.061],[q+.064,.595],[q+.164,.827],[z-.038,.851],[z-.012,.17],[q+.114,h+.022]],.016)
 pane(glass,[[z+.024,.176],[z+.005,.865],[.814,.865],[.889,.803],[.94,.173]],.016)
 if(cv||bubble)surface('Bisagra de ventanilla',frame,14,1,(x,v)=>flank((bubble?q+.065:z+.004)+x*(bubble?.744:.425),.442+.021*v,.022),[s,0,0])
 if(cv)surface('Junquillo lateral',frame,1,5,(x,v)=>flank(.277+.017*x+.033*v,.187+.708*v,.023),[s,0,0])
}
export function europeTrim(c,a){
 const {opt:o,body,cabin,sides,paint,ink,accent:A,frame,voidM:black,metal,white,glass,amber,lamp,tail,guide,ruby,
        box,bar,pipe,surface,relief,detachable,light,stops,top,width,sidePt,mix,nose:N,back:B}=c
 const {D,hood,front,rear,up,fore,aft,seam,patch,oval,ring,insert,well,dir,map,outlet,highStop}=a
 const cv=o.id==='paris-2',bubble=o.id==='burbuja',rally=o.id==='montane-110',ds=o.id==='d21'
 const [low,start,w]=o.cabin.low
 function head(p,s,x,y,r,d,power=1){
   const n=c.service?9:6
   oval('Cazoleta',frame,p,fore,x,y,r*1.14,r*1.14,d,n,.002,body,d-.047)
   ring('Cerco cromado',metal,p,fore,x,y,r*1.117,r*1.117,d+.003,.143,28)
   oval('Reflector de cruce',metal,p,fore,x,y,r*.946,r*.946,d+.007,n,.016,body,d-.003)
   const bulb=oval('Lupa de cruce',lamp,p,fore,x,y,r*.803,r*.803,d+.018,n,.019,body,d+.003)
   bulb.userData.projector=true
   light(bulb,s,power)
 }
 function brightwork(p,axis,x,y,h,d){
   const path=(u,v,b)=>p((2*u-1)*x,y+v*h+.018*(2*u-1)**4,b+.017*sin(PI*v))
   relief('Defensa de acero',metal,24,3,path,axis,d,-.012,metal)
 }
 if(cv){
   const grill=(x,y,d)=>{
     const t=x*2-1
     return front(t*(.163+.094*y),.382+.251*y+.019*(1-t*t),d)
   }
   relief('Cerco de parrilla',metal,16,5,grill,fore,.021,-.013)
   patch('Malla de calandra',black,grill,fore,.054,.944,.055,.953,.026,14,4)
   for(let i=0;i<6;i++)insert('Barra de rejilla',frame,grill,fore,.042,.958,.143+i*.123,.178+i*.123,.033,11,1,.022)
   insert('Perfil de calandra',metal,grill,fore,.47,.53,.012,.991,.039,2,6,.022)
   patch('Lona de techo',ink,cabin.crown,up,-.885,.885,.031,.979,.007,18,23)
   for(let i=0;i<4;i++)patch('Arco de lona',frame,cabin.crown,up,-.858,.858,.112+.235*i,.121+.235*i,.012,15,1)
   for(let i=0;i<14;i++)patch('Nervadura de capó',paint,hood,up,-.165,.165,.917+i*.054,.941+i*.054,.007,6,1)
   brightwork(front,fore,.53,.293,.082,.097)
   brightwork(rear,aft,.498,.322,.066,.062)
   bar('Barra de faros',metal,[-.508,.815,1.56],[.508,.815,1.56],.019)
 }else if(bubble){
   const lid=(u,v,d)=>{
     const t=2*u-1
     return front(t*(.36+.104*v-.025*t*t),.305+.294*v+.027*(1-t*t),d)
   }
   relief('Puerta frontal',A,21,7,lid,fore,.013,-.018,metal)
   for(let i=0;i<3;i++)insert('Lama de puerta',metal,lid,fore,.306,.692,.217+.094*i,.269+.094*i,.024,11,1,.011)
   for(const y of [.416,.532])bar('Bisagra de puerta',metal,front(-.421,y,.011),front(-.425,y+.047,.023),.016)
   bar('Tirador',metal,front(.309,.518,.024),front(.39,.528,.027),.017)
   brightwork(front,fore,.51,.222,.067,.066)
   brightwork(rear,aft,.405,.251,.048,.062)
   patch('Techo plegable',frame,cabin.crown,up,-.744,.744,.088,.881,.008,17,14)
 }else if(rally){
   patch('Franja central',A,hood,up,-.082,.082,start-.015,N-.061,.006,5,29)
   patch('Franja de techo',A,cabin.crown,up,-.15,.15,.004,.991,.007,4,19)
   const slot=map(front,-.389,.389,.209,.321,.037,.013)
   well('Boca de freno',slot,fore,.023,ink,16,4)
   for(let i=0;i<4;i++)insert('Nervio superior',metal,front,fore,-.193,.193,.342+.023*i,.351+.023*i,.021,11,1,-.008)
   brightwork(rear,aft,.57,.271,.044,.052)
 }else{
   brightwork(front,fore,.673,.354,.075,.081)
   brightwork(rear,aft,.561,.304,.057,.077)
   const scoop=map(front,-.511,.511,.21,.334,.113,-.013)
   well('Boca inferior',scoop,fore,.015,frame,21,5)
   patch('Techo flotante',A,cabin.crown,up,-.997,.997,.004,.997,.005,22,21)
   for(let i=0;i<4;i++)insert('Toma de zócalo',frame,scoop,fore,.077,.925,.101+.205*i,.163+.205*i,.025,16,1,.011)
 }

for(const s of sides){
   const side=(z,y,d)=>sidePt(z,y,s,d),axis=[s,0,0],p=dir(front,s),q=dir(rear,s),deck=dir(hood,s)
   const tip=start-o.cabin.frontBend[0],zone=mix(low+o.cabin.rearBend[0],tip,o.post)
   const arm=detachable('Retrovisor',...hood(s*(w-.014),tip-.159,-.018))
   bar('Pie de espejo',metal,[0,-.014,0],[s*.151,.138,0],.012,arm)
   bar('Copa de espejo',metal,[s*.151,.138,.033],[s*.151,.138,-.018],.023,arm,14,.064)
   bar('Espejo',glass,[s*.151,.138,-.02],[s*.151,.138,-.023],.054,arm,16)
   const belt=z=>top(z,1)-.021,base=o.base+.104
   if(!bubble){
     const z0=rally?zone:o.rear+o.arch+.021,z1=min(tip,o.front-o.arch-.037)
     const joint=[[z0,belt(z0)],[z0+.022,.593],[z0+.084,base+.038],[z0+.133,base],[z1-.091,base],[z1-.036,base+.049],[z1+.014,.592],[z1,belt(z1)]]
     seam('Junta de puerta',frame,side,axis,joint,.009,.007)
     if(!rally)seam('Cierre de puerta',frame,side,axis,[[zone,belt(zone)],[zone-.016,base+.011]],.008,.006)
     for(const z of rally?[zone+.181]:[zone+.154,z0+.171]){
       const y=belt(z)-.093
       oval('Cazoleta de tirador',frame,side,axis,z,y,.082,.018,.012,5,.002,body,-.001)
       bar('Tirador',metal,side(z-.068,y,.019),side(z+.077,y+.012,.021),.013,body,9)
     }
     insert('Travesaño de estribo',cv?A:metal,side,axis,o.rear+o.arch+.043,o.front-o.arch-.032,base-.089,base-.071,.019,17,1,-.012)
     seam('Junta de capó',frame,deck,up,[[0,start-.018],[cv?.264:.49,start-.018],[cv?.314:.535,start+.057],[cv?.31:rally?.373:.438,mix(start,N,.511)],[cv?.247:rally?.174:.28,N-.091],[0,N-.073]],.006,.006)
   }
   if(ds||bubble||cv){
     const r=o.rearArch,z=o.rear
     const cover=(u,v,d)=>{
       const t=u*2-1,y=(cv?.471:ds?.363:.19)+(cv?.243:ds?.422:.394)*v-.049*t*t
       return side(z+t*(bubble?1.209-.083*v:1.14-.17*v)*r,y,d+.036*(1-t*t))
     }
     relief('Carenado trasero',cv?A:paint,23,6,cover,axis,.026,-.085,cv?A:paint)
     if(ds)insert('Vivo de carenado',metal,cover,axis,.035,.966,.043,.114,.033,21,1,.011)
   }
   if(cv){
     const arch=(x,v,d)=>{
       const t=PI*x,z=o.front+.429*cos(t),h=.366+.325*sin(t)
       return side(z,h+(.114+.025*sin(t))*v,d+.031*sin(t))
     }
     relief('Guardabarros delantero',A,26,6,arch,axis,.022,-.068,A)
     insert('Moldura de puerta',A,side,axis,-.713,.782,.415,.529,.016,19,2,-.007)
     const pod=(x,y,d)=>[s*(.451+x),.894+y,1.616+d]
     bar('Cuenco exterior',A,pod(0,0,-.18),pod(0,0,.032),.033,body,22,.115)
     bar('Pie de faro',metal,pod(0,-.168,-.063),pod(0,-.055,-.022),.023)
     head(pod,s,0,0,.096,.044)
     oval('Intermitente',amber,p,fore,.401,.47,.047,.045,.031,7,.012,body,-.017)
     for(let i=0;i<7;i++){
       const z=.881+.061*i
       insert('Ranura de capó',frame,deck,up,.225,.302,z,z+.021,.009,4,1,-.009)
     }
   }else if(bubble){
     const pod=(x,y,d)=>[s*(.568+x),.652+y,.998+d]
     bar('Cuenco lateral',paint,pod(0,0,-.145),pod(0,0,.058),.045,body,22,.104)
     head(pod,s,0,0,.089,.069)
     oval('Luz ámbar',amber,side,axis,.854,.576,.058,.036,.019,6,.007,body,-.01)
     const band=(x,v,d)=>{
       const z=mix(-.945,.811,x),y=.446+.107*x+.054*sin(PI*x)
       return side(z,y+v*.094,d)
     }
     relief('Filete de flanco',A,18,2,band,axis,.026,-.022)
     for(let k=0;k<5;k++)insert('Lama de motor',frame,side,axis,-.936,-.618,.629+.017*k,.638+.017*k,.019,8,1,-.011)
   }else if(rally){
     const lamp=(x,y,d)=>[s*(.536+x),.561+y,1.799-.156*x-.31*y+d]
     const seat=(x,v)=>{
       const l=2*PI*x,k=.121*cos(l),y=.121*sin(l)
       const from=deck(.536+k*1.009,1.687-.178*sin(l),-.031),to=lamp(k*.981,y*.981,.019)
       return from.map((q,j)=>mix(q,to[j],v))
     }
     surface('Copa de aleta',paint,32,4,seat,null)
     head(lamp,s,0,0,.111,.041)
     const pod=(x,y,d)=>[s*(.264+x),.464+y,1.91+d-.123*y]
     bar('Cuenco central',frame,pod(0,0,-.168),pod(0,0,.029),.047,body,19,.084)
     head(pod,s,0,0,.074,.036,.565)
     oval('Indicador de giro',amber,p,fore,.504,.347,.058,.026,.027,6,.007,body,-.016)
     insert('Aplique de defensa',metal,p,fore,.369,.581,.267,.309,.047,9,2,-.01)
     const vent=map(side,-.754,-.371,.593,.689,.055)
     well('Toma lateral',vent,axis,.023,ink,9,4)
     insert('Ventana de motor',frame,deck,up,.174,.469,B+.129,B+.349,.013,7,7,-.01)
     for(let i=0;i<6;i++)insert('Rejilla trasera',metal,deck,up,.181,.456,B+.145+.033*i,B+.156+.033*i,.019,6,1,.01)
   }else{
     // Two individual reflectors in a single swept, chrome-edged fairing.
     const faired=(x,y,d)=>[s*(.579+x),.599+y+.19*x,2.318-.375*x-.347*y+d]
     oval('Nacela de faro',metal,faired,fore,0,0,.217,.113,.032,11,.006,body,-.138)
     oval('Interior de nacela',ink,faired,fore,0,0,.207,.104,.041,10,.003,body,.023)
     head(faired,s,.083,.001,.077,.056)
     head(faired,s,-.089,-.003,.062,.056,.463)
     oval('Posición delantera',amber,p,fore,.574,.498,.084,.031,.028,7,.006,body,-.012)
     const rail=(x,y,d)=>side(mix(-2.163,2.068,x),.769+.073*sin(PI*x)+.014*y,d)
     relief('Perfil de cintura',metal,25,1,rail,axis,.021,-.019,metal)
     const cone=cabin.crown(.95*s,.027)
     bar('Funda de intermitente',metal,[cone[0],cone[1]-.012,cone[2]+.095],[cone[0],cone[1]-.018,cone[2]-.124],.018,body,12,.044)
     bar('Luz de techo',amber,[cone[0],cone[1]-.018,cone[2]-.124],[cone[0],cone[1]-.018,cone[2]-.167],.041,body,12,.031)
   }
   const x=bubble?.343:cv?.392:rally?.442:.459,y=bubble?.412:cv?.524:rally?.497:.495
   const rx=bubble?.047:cv?.069:rally?.123:.127,ry=bubble?.053:cv?.074:rally?.05:.068
   const rearLight=(u,v,d)=>q(x+rx*(u*2-1)*(1-.107*(v*2-1)**4),y+ry*(v*2-1)*(1-.113*(u*2-1)**4),d)
   if(bubble){
     oval('Marco de piloto',metal,q,aft,x,y,rx*1.148,ry*1.148,.022,7,.002,body,-.01)
     oval('Tulipa',ruby,q,aft,x,y,rx,ry,.029,7,.003,body,.017)
     ring('Contorno de piloto',guide,q,aft,x,y,rx*.872,ry*.872,.033,.231,19)
     oval('Freno',tail,q,aft,x,y,rx*.637,ry*.637,.038,6,.009,body,.023)
   }else{
     relief('Marco de piloto',metal,11,5,rearLight,aft,.022,-.011,frame)
     insert('Tulipa',ruby,rearLight,aft,.06,.94,.071,.933,.029,9,4,.014)
     insert('Freno',tail,rearLight,aft,.147,.858,.168,.563,.037,9,2,.024)
     insert('Intermitente posterior',amber,rearLight,aft,.427,.851,.624,.818,.036,5,1,.023)
     insert('Marcha atrás',white,rearLight,aft,.139,.36,.624,.818,.036,3,1,.025)
   }
   stops.push(q(x,y-.011,.044))
   if(!bubble||s>0)outlet(s*o.outletX,o.outletY,bubble?.026:.037)
 }
 highStop(bubble?.561:cv?.636:rally?.612:.607)
}
