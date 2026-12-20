// P17. Independent aperture, canopy and arch rails per chassis. All four
// use the electric drive profile, including the stock battery undertray.
export function electricCars(model){
 const common={street:'ev',poster:true,doors:2,spokes:10,bank:[0,1],round:true,blackTop:true,electric:true,outletX:.412,outletY:.224}
 model('siete','Suya S7 Ultra','Berlina eléctrica de tres motores','ffcc15 1d1c2b 252430 f7d74c','SU7003',
  [-2.5575,2.5575,1.465,.378,.267,.839,.13],[-1.456,1.544],
  [[-2.5575,.772,.82,.846],[-2.449,.872,.89,.94],[-2.246,.936,.962,1.044],[-1.892,.979,.982,1.061],[-1.455,.985,.953,1.047],[-1.108,.959,.932,1.019],[-.647,.929,.902,.967],[.208,.92,.876,.927],[.962,.94,.831,.945],[1.519,.98,.799,.986],[1.904,.968,.747,.945],[2.157,.937,.695,.871],[2.399,.875,.636,.754],[2.5575,.771,.562,.618]],
  [-2.192,1.245,.816,-1.122,.313,.653,.067,.082],
  {...common,doors:4,spokes:6,description:'Amarillo con dos bandas de grafito, faros de gota y alerón sobre el portón.',
   arc:.079,post:.586,plateY:.507,tip:[.135,.153],bend:[.247,.128,.238,.133]})
 model('yang','Yun U9','Superdeportivo de cuatro motores','fc6313 181720 24232f f8c988','YUN009',
  [-2.483,2.483,1.295,.363,.294,.86,.115],[-1.463,1.437],
  [[-2.483,.822,.723,.82],[-2.343,.936,.812,.932],[-1.977,.996,.858,1.005],[-1.442,1.0145,.853,1.039],[-1.091,.984,.809,.99],[-.617,.901,.782,.859],[-.101,.887,.754,.807],[.56,.932,.723,.846],[1.121,.993,.688,.908],[1.461,1.011,.671,.962],[1.733,1.001,.626,.913],[2.011,.96,.554,.796],[2.268,.909,.497,.704],[2.483,.791,.421,.565]],
  [-2.086,1.374,.831,-.986,.221,.631,.064,.072],
  {...common,spokes:6,mid:true,description:'Naranja con ópticas en C, aleta dorsal y canales de aire por detrás de cada puerta.',
   arc:.071,post:.251,plateY:.474,tip:[.115,.213],bend:[.301,.161,.274,.122],rearWidth:.332,rearAxle:.842,rearRadius:.372,rearArch:.407})
 model('neyo','Neyo E9','Prototipo eléctrico de circuito','1956b9 191c2e a8a6a6 ffead3','NEY009',
  [-2.444,2.444,1.15,.351,.321,.936,.107],[-1.401,1.449],
  [[-2.444,.913,.617,.766],[-2.266,1.025,.696,.886],[-1.947,1.091,.76,.976],[-1.411,1.115,.811,1.026],[-1.046,1.071,.757,.927],[-.618,1.003,.691,.793],[-.043,.987,.641,.745],[.613,1.022,.608,.813],[1.083,1.079,.569,.917],[1.428,1.111,.58,.948],[1.761,1.097,.508,.89],[2.019,1.041,.451,.786],[2.272,.972,.407,.647],[2.444,.86,.361,.497]],
  [-1.952,1.444,.772,-.995,.263,.557,.086,.086],
  {...common,spokes:10,pairs:true,mid:true,blackTop:false,description:'Cúpula central, aletas separadas por canales de aire y trazos blancos sobre azul.',
   arc:.066,post:.221,plateY:.413,tip:[.131,.201],bend:[.381,.179,.291,.168],rearWidth:.362,rearAxle:.909,rearRadius:.366,rearArch:.401})
 model('cyber','Cíber S','Roadster eléctrico de dos motores','a9163b 22202b b4b6bc f7e7c6','CIB002',
  [-2.2675,2.2675,1.329,.36,.267,.819,.132],[-1.305,1.385],
  [[-2.2675,.823,.864,.887],[-2.163,.897,.927,.962],[-1.946,.932,.969,1.009],[-1.585,.954,.961,1.055],[-1.28,.9565,.937,1.041],[-.882,.918,.912,.971],[-.347,.889,.86,.899],[.349,.888,.825,.866],[.813,.913,.795,.888],[1.346,.951,.777,.953],[1.727,.943,.722,.896],[1.958,.91,.637,.813],[2.163,.834,.527,.656],[2.2675,.769,.461,.547]],
  [-.941,.662,.785,-.682,.062,.713,.041,.053],
  {...common,spokes:10,open:true,description:'Carrocería cereza, dos asientos de marfil, arcos negros y pilotos en punta de flecha.',
   arc:.053,post:.188,plateY:.471,tip:[.113,.161],bend:[.208,.118,.133,.075]})
}

const {PI,sin,cos,exp,abs}=Math
const bell=x=>exp(-x*x)
const blend=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)}
export function evHeight(o,z,t,y,f){
 const yun=o.id==='yang',track=o.id==='neyo',road=o.id==='cyber'
 const a=t*t,q=blend((z-o.cabin.low[1]+.3)/(o.nose-o.cabin.low[1]+.3))
 const arc=(track?.294:yun?.336:.276)+.073*(1-q),cap=.814
 const crown=y+(f-y)*blend((t-arc)/(cap-arc))-.018*a-(track?.075:yun?.057:.069)*a**6
 const rib=track?-.036*bell((t-.498)/.093)+.017*bell((t-.321)/.051)
   :yun?.023*bell((t-.308-.103*(1-q))/.067)-.026*bell((t-.505)/.098)
   :road?.021*bell((t-.435-.14*(1-q))/.076)-.014*bell((t-.681)/.101)
   :.016*bell((t-.398)/.061)-.015*bell((t-.547)/.098)
 return crown+rib*sin(PI*q)**2*(1-a**5)
}
export function evGlass(o,pane,frame,glass,surface,flank,s){
 const saloon=o.id==='siete',track=o.id==='neyo'
 if(saloon){
   pane(frame,[[.089,.362],[.11,.602],[.226,.827],[.426,.94],[.829,.945],[.918,.83],[.98,.132],[.545,.123],[.213,.19]],.008)
   pane(glass,[[.123,.378],[.144,.595],[.239,.77],[.429,.882],[.592,.876],[.561,.173],[.223,.238]],.015)
   pane(glass,[[.595,.172],[.625,.881],[.802,.866],[.893,.784],[.951,.174]],.015)
   surface('Parteluz de custodia',frame,1,5,(u,v)=>flank(.239+.021*u+.033*v,.217+.607*v,.02),[s,0,0])
 }else{
   pane(frame,[[.122,.411],[.272,.869],[.685,.938],[.913,.789],[.972,.182],[.666,.134],[.305,.191]],.008)
   pane(glass,[[.166,.427],[.287,.811],[.693,.871],[.875,.737],[.928,.236],[.667,.195],[.324,.247]],.016)
   if(!track)surface('Marco de deflector',frame,1,6,(u,v)=>flank(.826+.014*u-.074*v,.176+.657*v,.021),[s,0,0])
 }
}
export function evSpoke(o,surface,parent,m,s,face,R,i,black){
 const road=o.id==='cyber',track=o.id==='neyo'
 if(track||road){
   const sign=(i%2?1:-1),point=(u,v,h=0)=>{
     const curl=road?.155*v*v:sign*.126*(v-.159),w=road?.093+.071*v:.034+.013*v
     return [s*face*(.944+.083*v-.139*sin(PI*v)+.018*sin(PI*u)-.147*h),R*(.167+.805*v),R*(curl+w*(2*u-1))]
   }
   surface(road?'Álabe de turbina':'Radio doble',m,2,6,(x,y)=>point(x,y),[s,0,0],parent)
   for(const k of [0,1])surface('Retorno de radio',m,6,1,(x,y)=>point(k,x,y),[0,0,k*2-1],parent)
   if(road)surface('Pulido de pala',black,2,5,(x,y)=>point(.128+.235*x,.083+.869*y,-.119),[s,0,0],parent)
 }else{
   // Six open spokes. The two sides taper towards the same root.
   for(const sign of [-1,1]){
     const branch=(x,y,d)=>[s*face*(.953+.065*y-.097*sin(PI*y)-d),R*(.161+.806*y),
      R*sign*(.021+.369*blend((y-.12)/.839)+(.069+.04*y)*x)]
     surface('Horquilla de rueda',m,2,7,(x,y)=>branch(x,y,0),[s,0,0],parent)
     for(const j of [0,1])surface('Canto de horquilla',m,7,1,(y,t)=>branch(j,y,.124*t),null,parent)
   }
 }
}

function cabrio(c,a){
 const {box,pipe,sides,body,ink,frame,glass,visor,surface,bar,mix}=c
 const {hood,D}=a
 const screen=(t,v,d=0)=>{
   const z=.662-.207*t*t,h=hood(.793*t,z)[1]-.028
   return [t*(.793-.117*v),mix(h,1.329-.059*t*t,v)+.034*sin(PI*v),mix(z,.089-.128*t*t,v)+d]
 }
 for(const [key,m,y,v] of [['Parabrisas',glass,.019,.803],['Banda solar',visor,.803,1]]){
   surface(key,m,28,7,(u,l)=>screen(2*u-1,mix(y,v,l)),[0,1,1])
 }
 for(const i of [0,1])pipe('Travesaño de luna',ink,Array.from({length:11},(_,j)=>screen(j*.2-1,i)),.03)
 box('Tablero de instrumentos',ink,0,.741,.339,1.217,.197,.22,.041)
 box('Pantalla central',frame,0,.832,.253,.241,.144,.046,.016,body,-.213)
 box('Mamparo',ink,0,.77,-.783,1.255,.377,.167,.036)
 box('Consola',frame,0,.642,-.216,.165,.21,.911,.04)
 for(const s of sides){
   const x=s*.321
   pipe('Montante de luna',ink,[screen(s,0),screen(s,.4),screen(s,.75),screen(s,1)],.035)
   box('Banqueta',D,x,.604,-.228,.411,.171,.472,.054)
   box('Butaca',D,x,.786,-.451,.431,.498,.173,.068,body,-.211)
   for(const h of [-1,1])box('Pétalo de butaca',D,x+h*.184,.773,-.369,.086,.401,.151,.042,body,-.239)
   bar('Pie de reposacabezas',ink,[x,.957,-.463],[x,1.104,-.504],.043)
   box('Reposacabezas',D,x,1.119,-.507,.261,.221,.133,.051,body,-.201)
   const arc=(u,v,z)=>[x+(.162+.042*v)*cos(PI*u),.891+(.237+.049*v)*sin(PI*u),-.738+.101*z-.039*sin(PI*u)]
   for(const k of [0,1]){
     surface('Arco de seguridad',ink,15,2,(u,v)=>arc(u,v,k),[0,0,2*k-1])
     surface('Retorno del arco',frame,15,2,(u,v)=>arc(u,k,v),null)
   }
   box('Guarnecido de puerta',ink,s*.607,.725,-.237,.086,.344,1.367,.019)
   pipe('Labio de cabina',frame,Array.from({length:10},(_,j)=>hood(.683*s,-.915+.151*j,-.006)),.029)
 }
 const mid=[-.32,.813,.063]
 bar('Columna de dirección',ink,[-.32,.738,.251],mid,.047)
 const p=t=>[mid[0]+.155*cos(t),mid[1]+.129*sin(t),mid[2]+.085*sin(t)]
 pipe('Volante',ink,Array.from({length:17},(_,i)=>p(PI*i/8)),.019)
 for(const t of [0,PI,PI*1.5])bar('Radio de volante',frame,mid,p(t),.017)
}
export function evTrim(c,a){
 const {opt:o,body,cabin,sides,paint,ink,accent:A,frame,voidM:black,metal,white,glass,guide,ruby,tail,lamp,
   surface,relief,box,bar,light,stops,detachable,back:B,nose:N,width,sidePt,mix,top}=c
 const {D,front,rear,hood,fore,up,aft,oval,map,dir,patch,insert,projector,diode,well,seam,highStop,ribs}=a
 const sal=o.id==='siete',yun=o.id==='yang',track=o.id==='neyo',road=o.id==='cyber'
 const [low,start]=o.cabin.low
 if(road)cabrio(c,a)
 if(sal){
   box('Sensor de techo',ink,0,1.416,.192,.227,.108,.194,.035)
   for(const x of [-.107,.019]){
     patch('Trazo de capó',A,hood,up,x,x+.089,start-.011,N-.105,.006,3,31)
     patch('Trazo de maletero',A,hood,up,x,x+.089,B+.018,low+.009,.007,3,13)
   }
   oval('Esfera de capó',D,hood,up,0,N-.143,.041,.048,.012,7,.004,body,.001)
 }else if(yun){
   const fin=(u,v,d)=>{
     const [x,y,z]=cabin.crown(d/.631,.06+.448*u)
     return [x,y-.009+.147*(1.028-u)*v,z]
   }
   for(const s of sides)surface('Aleta de techo',frame,12,2,(u,v)=>fin(u,v,s*.019),[s,0,0])
   surface('Dorso de aleta',ink,12,1,(u,v)=>fin(u,1,(2*v-1)*.019),up)
   surface('Cierre de aleta',ink,2,3,(u,v)=>fin(0,v,(2*u-1)*.019),aft)
   patch('Espina de luneta',ink,(x,y,d)=>cabin.screen(0,x,y,d),aft,-.062,.062,.03,.987,.019,3,15)
 }else if(track){
   patch('Canal de cúpula',A,cabin.crown,up,-.191,.191,.019,.932,.007,8,20)
   const pint=(t,v,d)=>hood((t-.5)*(.633+.428*v),start-.395+.34*v,d)
   patch('Máscara central',A,pint,up,0,1,0,1,.006,16,9)
   oval('Óvalo de proa',white,hood,up,0,N-.226,.058,.043,.011,7,.002,body,-.005)
 }
 if(!road){
   const z=sal?B+.244:B+.292,y=hood(0,z)[1]+(sal?.254:yun?.351:.319)
   const w=sal?.801:yun?.926:1.038,d=sal?.17:yun?.226:.324
   const m=sal?ink:paint,g=detachable('Alerón',0,y,z)
   const wing=(t,u,b)=>[w*t,.022*sin(PI*u)-.038*u-.043*t*t-b*(.026+.007*sin(PI*u)),(u-.5)*d+.087*t*t]
   for(const k of [0,1]){
     surface('Plano de ala',k?ink:m,21,6,(u,v)=>wing(2*u-1,v,k),[0,1-2*k,0],g)
     surface('Canto de ala',m,21,1,(u,v)=>wing(2*u-1,k,v),[0,0,2*k-1],g)
     const s=k*2-1
     box('Deriva lateral',m,s*w,-.032,.081,.023,.142,d+.066,.011,g,.139)
     const x=s*(sal?.476:.423),yy=hood(x,z+.042)[1]-y
     bar('Montante de ala',ink,[x,yy-.029,.067],[x,-.023,-.006],.043,g,6,.033)
   }
 }
 const intake=(u,v,d)=>{
   const t=2*u-1
   const x=sal?.655:track?.681:yun?.408:.662
   return front(t*(x-(sal?.167:track?.081:.134)*(v-.42)),(sal?.181:track?.128:.16)+v*(sal?.211:track?.155:yun?.192:.207)+.067*t*t,d)
 }
 well('Toma de refrigeración',intake,fore,.022,ink,22,5)
 if(sal||road)ribs(intake,fore,3,.199,.816,.033)
 if(road)insert('Divisor de parrilla',paint,intake,fore,.485,.515,-.067,.964,.063,2,5,.019)
 if(track){
   const slot=map(hood,-.182,.182,N-.193,N-.059,.021)
   well('Conducto de proa',slot,up,.017,ink,10,4)
 }
 const lip=(u,v,d)=>front((2*u-1)*(width(N)-.01),o.base+.013+.038*v+.031*(2*u-1)**4,d+.036*(1-v))
 relief('Labio frontal',road?paint:ink,28,2,lip,fore,.053,-.037,ink)
 const waist=road?.727:sal?.718:track?.547:.644
 const barLens=(x,y,d)=>rear(x,waist+y+(track?.073:road?-.033:.012)*(x/.83)**4,d)
 if(!track)insert('Puente trasero',ink,barLens,aft,-.766,.766,-.055,.051,.017,32,3,-.01)
 else insert('Máscara trasera',ink,barLens,aft,-.839,.839,-.054,.053,.018,32,3,-.008)
 if(!track)patch('Hilo de posición',guide,barLens,aft,-.681,.681,-.006,.009,.026,32,1)
 const tray=(u,v,d)=>rear((2*u-1)*(width(B)-.046),o.base+.013+.161*v+.091*(2*u-1)**4,d)
 relief('Difusor trasero',ink,25,5,tray,aft,.024,-.027,frame)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),side=(z,y,d)=>sidePt(z,y,s,d),axis=[s,0,0]
   if(sal){
     const drop=(u,v,d)=>{
       const t=u*2-1,k=2*v-1
       return deck(.667+.164*t*(1-.204*k*k)+.019*k,2.336-.118*t-.133*k*(1-.68*t**4),d)
     }
     relief('Óptica en gota',frame,18,7,drop,up,.014,-.018)
     patch('Cristal ahumado',ink,drop,up,.033,.964,.047,.947,.019,17,5)
     projector(deck,s,.674,2.327,.039,1,.03,1.326,up)
     for(const k of sides)diode(drop,s,(u,v)=>[.067+.835*u,.472+.068*v+k*(.039+.276*u**.92)],.333,.027,18,up)
     diode(drop,s,(u,v)=>[.521+.301*u,.211+.542*u+.081*v],.367,.034,9,up)
     const notch=map(p,.667,.731,.316,.471,.012,-.009)
     well('Branquia frontal',notch,fore,.016,frame,5,6)
     const slash=map(side,.83,1.044,.683,.756,.068)
     well('Aplique lateral',slash,axis,.012,frame,6,3)
     insert('Remate de toma',paint,intake,fore,s===1?.821:.079,s===1?.921:.179,.164,.292,.043,5,2,.017)
   }else if(yun){
     const port=(u,v,d)=>deck(.485+.159*v+(.189-.157*v)*(u-.5),start+.013+.584*v,d)
     relief('Respiradero de capó',ink,8,14,port,up,.012,-.011)
     patch('Suelo de respiradero',black,port,up,.112,.947,.061,.877,.016,5,8)
     // The upper arm sweeps back into the wing. The short black return
     // joins it to the front section at the same transverse rail.
     const hook=(t,v,d)=>{
       const k=v-.5,x=.726+.092*k
       if(t<.425){
         const u=t/.425
         const a=x-.205*(1-u)**2.7,edge=top(N,x/width(N))
         return p(a,.218+(edge-.218)*u**1.74-.068*k*(1-u)**2,d)
       }
       if(t<.475){
         // Bend the rim around the physical edge of the bumper.
         const phi=(t-.425)*10*PI
         const [a,b,c]=p(x,top(N,x/width(N)),0)
         return [a,b+d*sin(phi),c+d*cos(phi)]
       }
       if(t<=.65)return deck(x,N-(.227+.119*k)*(t-.475)/.175,d)
       const u=(1-t)/.35
       return deck(.281+(.445+.092*k)*u,N-.052-.175*u-(.034+.085*u)*k,d)
     }
     relief('Canal de horquilla',frame,40,5,hook,fore,.022,-.007)
     patch('Incrustación de faro',black,hook,fore,0,1,.075,.936,.027,40,5)
     diode(hook,s,(u,v)=>[u,.32+.244*v],.416,.038,60)
     projector(deck,s,.607,2.259,.036,1,.035,1.191,up)
     for(let i=0;i<3;i++)diode(hook,s,(u,v)=>[.826+.037*i+.02*u,.601+.121*v],.267,.041,4,up)
     const run=(u,v,d)=>side(mix(-.99,-.203,u)-.208*v,.26+.061*u+(.395-.367*u)*v,d)
     well('Canal de puerta',run,axis,.021,ink,18,5)
     const rail=(t,v,d)=>side(-1.05+2.055*t,.657+.112*(1-t)+.029*v,d)
     relief('Línea de cintura',A,18,2,rail,axis,.028,-.008)
   }

else if(track){
     const ramp=(u,v,d)=>{
       const i=2*u-1
       return deck(.565+.091*i*(1-.854*v**3)+.031*v,start+.063+v*.503,d)
     }
     relief('Canal de aleta',frame,8,13,ramp,up,.015,-.015)
     patch('Interior de aleta',black,ramp,up,.058,.951,.067,.905,.019,6,9)
     insert('Dardo de capó',D,ramp,up,.082,.94,-.111,.054,.019,8,4,.009)
     const brow=(x,y,d)=>deck(.488+.388*x+.012*y,2.224+.146*x-.048*x**5-y*(.018+.099*sin(PI*x*.91)),d)
     relief('Visera de faro',ink,19,6,brow,up,.011,-.013)
     patch('Pantalla de visera',black,brow,up,.071,.948,.05,.868,.016,16,4)
     projector(deck,s,.714,2.246,.031,1,.027,1.27,up)
     diode(brow,s,(u,v)=>[.038+.941*u,.061+.166*v+.508*u**6],.449,.024,21,up)
     const slot=(u,v,d)=>p(.601+.223*u-.092*v,.176+.088*u+.139*v,d)
     relief('Conducto de rueda',black,12,5,slot,fore,.036,-.011)
     const flank=(u,v,d)=>side(mix(-1.051,.945,u)-.098*v,.227+.118*u+.394*v+.094*(2*u-1)**2,d)
     relief('Panel de pontón',ink,19,6,flank,axis,.013,-.011)
     const dart=(u,v,d)=>flank(.041+.938*u,.863-.664*(1-u)**9-.114*u**9+.048*v,d)
     relief('Trazo de pontón',D,24,1,dart,axis,.023,.009)
     insert('Aleta baja',paint,flank,axis,.118,.917,.05,.489,.021,17,3,.011)
   }else{
     const cat=(u,v,d)=>{
       const x=2*u-1,y=2*v-1
       return deck(.655+.174*x*(1-.194*y*y)+.019*y,2.047-.124*x-.109*y*(1-.842*x**4),d)
     }
     relief('Óptica almendrada',frame,16,6,cat,up,.015,-.016)
     patch('Cavidad almendrada',ink,cat,up,.038,.961,.083,.94,.021,15,4)
     projector(deck,s,.632,2.059,.042,1,.026,1.207,up)
     projector(deck,s,.722,1.99,.026,.459,.026,1.244,up)
     diode(cat,s,(x,y)=>[.046+.913*x,.123+.071*y+.368*x**4],.407,.038,21,up)
     diode(cat,s,(x,y)=>[.172+.713*x,.842+.061*y-.09*x**5],.314,.043,19,up)
     const rim=(u,v,d)=>side(mix(-.859,.917,u),.19+.029*u+.167*(1-u)**5+.059*v,d)
     relief('Cuchilla de estribo',metal,18,3,rim,axis,.039,-.012)
     insert('Aplique de aleta',metal,side,axis,.713,.994,.621,.671,.013,7,2,-.007)
     patch('Corte de aleta',ink,side,axis,.731,.957,.636,.648,.018,6,1)
   }
   const end=(u,v,d)=>{
     const x=sal?.285+.511*u:road?.336+.464*u:track?.136+.734*u:.249+.579*u
     return barLens(s*x,(v-.5)*(road?.159:track?.131:.124)*(1-.526*(2*u-1)**6)+(sal?.047:yun?.059:.018)*u**4,d)
   }
   relief('Bisel de piloto',ink,22,5,end,aft,.033,.009)
   insert('Tulipa de piloto',ruby,end,aft,.032,.963,.085,.916,.039,19,4,.022)
   if(road){
     insert('Freno',tail,end,aft,.097,.818,.412,.569,.049,13,1,.027)
     for(const k of sides){
       const arrow=(x,y,d)=>end(.897-.371*x,.486+k*(.017+.301*x+.113*(y-.5)),d)
       relief('Flecha de posición',guide,12,1,arrow,aft,.057+.003*k,.038,ruby)
     }
   }else if(yun){
     insert('Freno',tail,end,aft,.087,.923,.556,.768,.047,17,2,.026)
     for(let i=0;i<8;i++){
       const tick=(x,y,d)=>end(.07+.098*i+.055*x+.034*y,.193+.233*y,d)
       relief('Segmento de posición',guide,3,2,tick,aft,.048,.029,ruby)
     }
   }else if(track){
     const line=(u,v,d)=>end(.055+.905*u,.716-.47*u**4+.114*v,d)
     relief('Freno',tail,19,1,line,aft,.052,.027,ruby)
     insert('Posición trasera',guide,end,aft,.46,.79,.184,.295,.047,7,1,.034)
   }else{
     const loop=(u,v,d)=>{
       const k=PI*2*u
       return end(.5+.411*cos(k)*(1-.125*v),.512+.311*sin(k)*(1-.476*v),d)
     }
     relief('Freno',tail,36,2,loop,aft,.051,.032,ruby)
   }
   stops.push(end(.63,.591,.052))
   insert('Reflector bajo',ruby,q,aft,.512,.706,o.base+.248,o.base+.265,.018,7,1,-.01)
   for(let i=0;i<3;i++){
     const x=.167+i*.165
     bar('Guía vertical de difusor',frame,q(x,o.base+.019,.093),q(x,o.base+.166,.015),.014,body,5,.009)
   }
 }
 highStop(road?.828:sal?.793:track?.596:.714)
}
