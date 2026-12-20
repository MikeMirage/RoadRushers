// P19. V8 coupes. Station heights are independent at the centre and wings.
// The split-window car carries two headlamp rotors on a transverse shaft.
export function muscleCars(model){
 const base={street:'american',poster:true,doors:2,spokes:5,bank:[8,1],arc:.052}
 model('rocoso','Rocoso SS','Cupé de Detroit','f95a1b f8efe1 45434b e7dbc3','ROC396',
  [-2.362,2.362,1.298,.339,.243,.807,.174],[-1.288,1.455],
  [[-2.362,.834,.806,.823],[-2.232,.923,.846,.867],[-1.974,.932,.875,.891],[-1.328,.94,.89,.953],[-.934,.925,.883,.919],[-.592,.896,.871,.881],[.326,.892,.863,.873],[.779,.907,.859,.886],[1.426,.94,.842,.903],[1.844,.938,.817,.875],[2.182,.925,.797,.827],[2.362,.854,.776,.789]],
  [-1.707,.765,.798,-1.025,.136,.654,.045,.039],
  {...base,post:.351,plateY:.423,outletX:.563,outletY:.242,tip:[.084,.079],bend:[.142,.076,.127,.063],
   description:'Naranja con dos franjas marfil, parrilla negra profunda, tomas gemelas y pilotos de tres segmentos.'})
 model('fenix77','Fénix 77','Gran turismo de techo partido','161522 e9ac41 b49142 ecd092','FEN660',
  [-2.49,2.49,1.26,.338,.245,.795,.149],[-1.295,1.451],
  [[-2.49,.831,.799,.807],[-2.338,.893,.829,.87],[-1.962,.921,.864,.925],[-1.303,.925,.867,.937],[-.78,.901,.842,.865],[-.099,.872,.826,.848],[.698,.883,.819,.862],[1.437,.925,.811,.925],[1.971,.921,.769,.862],[2.231,.899,.735,.788],[2.49,.816,.687,.691]],
  [-1.86,.714,.778,-.972,.02,.661,.046,.043],
  {...base,spokes:12,post:.303,plateY:.393,outletX:.544,outletY:.216,tip:[.161,.098],bend:[.186,.088,.248,.167],
   description:'Negro y oro con toma central, techo doble de cristal, cuatro faros rectangulares y llantas de malla.'})
 model('stinger63','Stinger 63','Berlineta de luneta partida','1177cc e7e1cd a8aeb5 1a345f','STG327',
  [-2.2265,2.2265,1.265,.328,.213,.765,.158],[-1.124,1.366],
  [[-2.2265,.729,.699,.651],[-2.121,.832,.767,.742],[-1.849,.873,.802,.857],[-1.211,.884,.824,.949],[-.853,.865,.812,.881],[-.516,.84,.809,.831],[.148,.819,.792,.815],[.553,.849,.779,.839],[1.364,.884,.727,.914],[1.706,.872,.657,.82],[1.963,.857,.574,.698],[2.121,.816,.523,.608],[2.2265,.729,.501,.545]],
  [-1.901,.555,.71,-.886,-.046,.572,.063,.079],
  {...base,popup:true,spokes:15,post:.257,plateY:.425,outletX:.559,outletY:.231,tip:[.117,.103],bend:[.216,.113,.238,.156],
   description:'Espina central desde el parabrisas hasta la cola, cuatro ópticas rotativas y extractores dobles sobre las aletas.'})
 model('tempesta','Tempesta 65','Hardtop de cuatro faros','95233e f2e5be b6b4ad 382534','TMP389',
  [-2.616,2.616,1.361,.351,.214,.805,.188],[-1.516,1.405],
  [[-2.616,.838,.831,.86],[-2.489,.914,.892,.937],[-2.154,.925,.928,.971],[-1.488,.9285,.941,.982],[-1.031,.917,.931,.94],[-.537,.902,.916,.925],[.484,.898,.908,.92],[1.396,.9285,.894,.935],[1.977,.924,.881,.934],[2.414,.913,.852,.912],[2.616,.848,.832,.899]],
  [-1.867,.913,.827,-1.174,.286,.674,.047,.041],
  {...base,post:.421,plateY:.402,outletX:.617,outletY:.25,tip:[.092,.061],bend:[.136,.066,.172,.086],
   description:'Hardtop granate de tres volúmenes, doble calandra de malla, faros verticales y una toma de aire baja.'})
}
const {sqrt,sin,cos,PI,exp,min,max}=Math
const bell=t=>exp(-t*t)
const herm=t=>{const k=min(1,max(0,t));return k*k*(3-2*k)}
export function americanHeight(o,z,t,y,f){
 const blue=o.id==='stinger63',gold=o.id==='fenix77',ss=o.id==='rocoso',q=t*t
 const k=herm((z-o.cabin.low[1]+.11)/.476)
 const shoulder=herm((t-(blue?.322:gold?.419:.617))/(blue?.531:gold?.463:.299))
 const base=y+(f-y)*shoulder-(blue?.018:.009)*q-(blue?.041:.036)*q**6
 const crease=blue?.031*bell(t/.067):gold?.026*bell(t/.366):ss?.032*(1-herm((t-.289)/.128)):.012*bell(t/.124)
 return base+k*(crease-.011*bell((t-(blue?.422:gold?.58:.688))/.081))*(1-q**2)
}
export function americanGlass(o,pane,frame,glass,surface,flank,s,metal){
 const x=o.post,split=o.id==='stinger63',g=o.id==='fenix77',q=split?.207:g?.187:.061
 const h=split?.37:g?.262:.155
 pane(frame,[[q,h],[q+.032,.779],[q+.105,.91],[.899,.924],[.983,.125],[.56,.127]],.008)
 if(!split&&!g)pane(glass,[[q+.035,h+.045],[q+.065,.712],[q+.12,.856],[x-.077,.861],[x-.029,.18],[q+.097,h+.034]],.015)
 const a=split||g?q+.032:x+.004
 pane(glass,[[a,split||g?h+.071:.176],[a+(g||split?.063:-.043),.856],[.851,.864],[.896,.817],[.954,.174],[a+.13,.18]],.015)
 if(!g)surface('Marco de deflector',frame,1,5,(u,v)=>flank(.808+.014*u-.044*v,.162+.702*v,.021),[s,0,0])
}

export function americanSpoke(o,surface,parent,m,s,x,R,i,ink){
 const lace=o.id==='fenix77',fin=o.id==='stinger63',ss=o.id==='rocoso'
 for(const j of lace?[-1,1]:[1]){
   const point=(u,v,g=0)=>{
     const w=lace?.032:fin?.035+.059*v:ss?.087+.093*v:.049+.14*v*v
     const angle=lace?j*.291*(1-v):fin?.083*(1-v):0
     const y=R*(.143+.828*v),z=R*w*(u*2-1)
     return [x*s*(.958+.079*v-.172*sin(PI*v)+.026*sin(PI*u)-g*.116+(j-1)*.024),
       y*cos(angle)-z*sin(angle),y*sin(angle)+z*cos(angle)]
   }
   surface('Radio forjado',m,2,5,point,[s,0,0],parent)
   for(const t of [0,1])surface('Canto de radio',m,5,1,(u,v)=>point(t,u,v),[0,0,2*t-1],parent)
   if(!fin&&!lace)surface('Vaciado de pala',ink,2,4,(u,v)=>point(.301+.398*u,.296+.571*v,-.133),[s,0,0],parent)
 }
}
export function americanTrim(c,a){
 const {opt:o,body,cabin,sides,paint,ink,accent:A,frame,voidM:black,metal,white,glass,amber,lamp,tail,guide,ruby,
        box,bar,surface,relief,detachable,light,stops,top,width,sidePt,mix,nose:N,back:B,group,flaps}=c
 const {D,hood,front,rear,up,fore,aft,seam,patch,oval,ring,insert,well,dir,map,outlet,highStop}=a
 const ss=o.id==='rocoso',g=o.id==='fenix77',split=o.id==='stinger63',t=o.id==='tempesta'
 // A drum on a transverse shaft, rather than a hinged door. The painted
 // underside is sampled in the closed frame. At 180° it follows the wing.
 function rotor(s){
   const x=.567,z=1.891,y=hood(s*x,z)[1]-.088
   const shaft=group(body,'Faro escamoteable',s*x,y,z)
   flaps.push(shaft)
   Object.assign(shaft.userData,{openX:0,closedX:PI})
   const w=.192,L=.121
   function lid(u,v,d){
     const X=w*(2*u-1)*(1-.043*(2*v-1)**6),Z=L*(2*v-1)
     // Account for the swept nose before converting back to drum space.
     let station=z-Z
     for(let i=0;i<9;i++)station+=z-Z-hood(s*x+X,station)[2]
     const [,Y]=hood(s*x+X,station,d)
     return [X,y-Y,Z]
   }
   surface('Párpado rotativo',paint,14,10,(u,v)=>lid(u,v,.009),[0,-1,0],shaft)
   for(const k of [0,1])for(const along of [false,true])surface('Junta de tapa',frame,14,1,(u,v)=>{
     const q=k?1-.022*v:.022*v
     return along?lid(q,.022+.956*u,.011):lid(u,q,.011)
   },[0,-1,0],shaft)
   const shell=(u,v,t)=>{
     const [X,Y,Z]=lid(u,v,.009)
     return [X*(1-.057*t),mix(Y,.225-.019*(2*u-1)**6-.069*(1-v)**2,t),Z]
   }
   surface('Cubierta de tambor',paint,14,10,(u,v)=>shell(u,v,1),up,shaft)
   for(const k of [0,1]){
     surface(k?'Fondo óptico':'Trasera del tambor',k?frame:paint,14,4,(u,v)=>shell(u,k,v),k?fore:aft,shaft)
     surface('Costado de faro',paint,10,4,(u,v)=>shell(k,u,v),[2*k-1,0,0],shaft)
   }
   for(const j of sides){
     const x=j*.087,y=.14,outer=s===j
     const bearing=(name,mat,r,lo,hi)=>bar(name,mat,[x,y,L+lo],[x,y,L+hi],r,shaft,24)
     bearing('Cazoleta',black,.083,-.026,.006)
     bearing('Bisel de foco',metal,.076,.003,.012)
     bearing('Retén de vidrio',ink,.069,.007,.014)
     bearing('Asiento de cristal',metal,.065,.013,.019)
     const lens=oval('Faro de largo alcance',lamp,(x,y,d)=>[x,y,d],fore,x,y,.066,.066,L+.017,9,.015,shaft)
     lens.userData.circuit=outer?'low':'high'
     light(lens,s,outer?1:.69)
   }
 }
 function bumper(p,axis,x,y,h){
   const part=(u,v,d)=>p((2*u-1)*x,y+v*h+.012*(2*u-1)**4,d+.024*sin(PI*v))
   relief('Defensa cromada',metal,24,4,part,axis,.059,-.01,metal)
   patch('Reflejo de defensa',frame,part,axis,.062,.938,.125,.208,.065,22,1)
 }
 function scoop(x,z,w,l,h,back=false){
   const point=(u,v,d)=>{
     const f=back?1-v:v,k=2*u-1
     return hood(x+k*w*(1-.21*(1-f)),z+v*l,d+h*herm(f*1.19)*(1-.38*k**6))
   }
   relief('Toma de admisión',g?ink:paint,12,8,point,up,.015,-h-.013,g?ink:paint)
   const lip=(u,v,d)=>{
     const [X,Y,Z]=point(.086+.828*u,back?0:1,.001)
     return [X,Y-(.106+.528*v)*h,Z+(back?-d:d)]
   }
   relief('Boca del colector',black,12,2,lip,back?aft:fore,.006,-.014,frame)
   patch('Traviesa de toma',g?A:metal,lip,back?aft:fore,.482,.518,0,1,.009,1,1)
 }
 if(split){
   const spine=(x,v,d)=>cabin.screen(0,x*(.061+.031*v),v,d)
   insert('Puente de luneta',paint,spine,[0,1,-1],-1,1,.019,.988,.033,4,16,-.012)
   patch('Nervio de techo',paint,cabin.crown,up,-.047,.047,.012,.998,.009,3,15)
   bumper(front,fore,.706,.372,.059)
 }else if(g){
   scoop(0,.844,.227,.471,.099,true)
   const z=B+.133,y=hood(0,z)[1]
   const part=detachable('Alerón',0,y,z)
   const blade=(u,v,d)=>{const a=2*u-1;return [.875*a,.113*(1-v)-.031*a**4-d*(.104-.082*v),.037+.153*v+.072*a*a-.053*d]}
   for(const j of [0,1]){
     surface('Plano de cola',paint,23,4,(u,v)=>blade(u,v,j),j?aft:up,part)
     surface('Canto de fuga',paint,23,2,(u,v)=>blade(u,j,v),j?fore:aft,part)
     surface('Remate de ala',paint,4,2,(u,v)=>blade(j,u,v),[2*j-1,0,0],part)
   }
   surface('Filete de ala',A,22,1,(u,v)=>blade(u,.114+.062*v,-.04),up,part)
 }else{
   if(t)scoop(0,1.241,.246,.723,.064)
   bumper(front,fore,t?.837:.84,t?.324:.417,t?.095:.057)
   bumper(rear,aft,t?.828:.806,t?.484:.508,t?.086:.059)
   const duct=map(front,-.497,.497,t?.218:.281,t?.299:.383,.013,.004)
   well('Boca de refrigeración',duct,fore,.012,frame,16,3)
   for(let j=0;j<9;j++)patch('Aleta de radiador',ink,duct,fore,.073+.103*j,.086+.103*j,.093,.91,.022,1,1)
 }
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   function round(x,y,r,amp){
     oval('Cerco óptico',metal,p,fore,x,y,r*1.144,r*1.144,.048,8,.002,body,.013)
     ring('Goma de faro',black,p,fore,x,y,r*1.047,r*1.047,.052,.146,24)
     const lens=oval('Lupa de cruce',lamp,p,fore,x,y,r*.912,r*.912,.053,9,.017,body,.039)
     light(lens,s,amp)
   }
   if(split){
     rotor(s)
     const vent=map(deck,.173,.388,.751,1.471,-.034)
     well('Extractor doble',vent,up,.009,metal,7,12)
     for(let j=0;j<10;j++)patch('Lama de extractor',frame,vent,up,.079,.918,.094+.084*j,.138+.084*j,.018,5,1)
     for(let j=0;j<2;j++)well('Branquia',map(side,.619+j*.139,.718+j*.139,.389,.695,.021),axis,.016,frame,5,6)
     const mouth=map(p,.017,.653,.218,.357,.034)
     well('Rejilla de morro',mouth,fore,.019,metal)
     for(let j=0;j<7;j++)patch('Diente vertical',metal,mouth,fore,.12+.123*j,.146+.123*j,.136,.87,.027,1,2)
     oval('Intermitente',amber,p,fore,.581,.327,.051,.023,.043,6,.005,body,.012)
     const running=oval('Luz baja',lamp,p,fore,.47,.324,.05,.022,.042,6,.005,body,.016)
     Object.assign(running.userData,{circuit:'fixed',dipped:true})
     light(running,s,.74)
     relief('Defensa trasera',metal,11,3,map(q,.308,.703,.293,.366),aft,.077,-.012,metal)
     for(const x of [.414,.617]){
       const y=.513
       oval('Marco de piloto',metal,q,aft,x,y,.088,.088,.029,8,.004,body,-.011)
       oval('Tulipa',ruby,q,aft,x,y,.077,.077,.038,8,.008,body,.019)
       ring('Contorno de piloto',guide,q,aft,x,y,.07,.07,.045,.162,24)
       oval(x>.5?'Freno':'Marcha atrás',x>.5?tail:white,q,aft,x,y,x>.5?.053:.029,x>.5?.053:.029,.049,7,.011,body,.03)
     }
     stops.push(q(.617,.513,.057))
   }else{
     const center=g?.024:t?.033:0,x0=g?.393:t?.574:.81
     const grille=map(p,center,x0,g?.472:t?.467:.486,g?.679:t?.805:.737,g?.042:.008,t?.008:.002)
     well('Cerco de parrilla',grille,fore,.018,g?A:metal,15,5)
     for(let j=0;j<(t?6:4);j++)insert('Travesaño de calandra',t?metal:frame,grille,fore,.04,.961,.144+j*(t?.128:.195),.179+j*(t?.128:.195),.028,14,1,.015)
     for(let j=0;j<8;j++)patch('Malla de radiador',ink,grille,fore,.097+j*.108,.109+j*.108,.136,.899,.026,1,4)
     if(ss){
       round(.652,.61,.098,1)
       scoop(s*.306,1.28,.122,.467,.038)
       for(const [l,r] of [[.063,.363],[.381,.397]]){
         patch('Banda de capó',A,deck,up,l,r,.869,N-.072,.008,6,22)
         patch('Banda de maletero',A,deck,up,l,r,B+.047,-1.754,.008,6,9)
       }
       for(let j=0;j<3;j++)well('Branquia',map(side,-.83+j*.065,-.798+j*.065,.391,.583,.007),axis,.009,frame,3,3)
       oval('Intermitente',amber,p,fore,.647,.329,.081,.033,.022,5,.004,body,-.009)
     }else if(g){
       const wellP=map(p,.434,.805,.473,.661,.019)
       well('Marco de faros',wellP,fore,.027,ink)
       for(const j of [0,1]){
         const base=.046+.479*j
         insert('Cerco óptico',metal,wellP,fore,base,base+.425,.136,.886,.044,5,3,.024)
         const lens=insert('Lupa de cruce',lamp,wellP,fore,base+.028,base+.397,.19,.812,.051,6,4,.037)
         light(lens,s,j?1:.69)
       }
       // Twin glass roof panels and a swept, feathered gold motif on the bonnet.
       insert('Techo de cristal',frame,cabin.crown,up,.065*s,.834*s,.091,.927,.014,9,9,-.004)
       for(let j=0;j<5;j++)surface('Pluma de capó',A,17,2,(u,v)=>{
         const z=1.429+j*.131+.071*v-.539*u+.315*u*u
         return deck(.077+u*(.646-j*.018),z+.019*u*v,.007)
       },up)
       surface('Quilla dorada',A,4,10,(u,v)=>deck(.004+(.014+.044*v)*u,1.392+.652*v-.054*u,.008),up)
       well('Extractor de aleta',map(side,.71,1.002,.512,.744,.031),axis,.021,frame)
       for(let j=0;j<3;j++)patch('Lama de aleta',A,side,axis,.755,.967,.57+.049*j,.58+.049*j,.03,6,1)
       well('Boca inferior',map(p,.106,.718,.211,.38,-.049),fore,.016,ink)
       insert('Intermitente',amber,p,fore,.498,.695,.388,.431,.021,6,1,-.01)
     }else{
       well('Marco de faros',map(p,.579,.805,.423,.826),fore,.025,metal)
       round(.69,.717,.083,1);round(.69,.529,.082,.67)
       oval('Intermitente',amber,p,fore,.672,.257,.082,.029,.017,6,.006,body,-.012)
       patch('Moldura inferior',metal,side,axis,-1.117,.995,.291,.314,.013,22,1)
     }
     const y=g?.634:t?.696:.674
     const lens=map(q,g?.022:t?.075:.301,t?.775:.76,y-(g?.093:t?.091:.067),y+(g?.093:t?.091:.067),.01,.002)
     relief('Marco de piloto',g?ink:metal,16,4,lens,aft,.021,-.01)
     insert('Tulipa',ruby,lens,aft,.031,.968,.091,.903,.028,15,3,.016)
     insert('Freno',tail,lens,aft,g?.503:.098,.912,.21,.77,.038,12,2,.021)
     if(t||g)for(let j=0;j<(g?4:6);j++)patch('Lama de piloto',g?ink:metal,lens,aft,.045,.959,.142+j*(g?.197:.134),.183+j*(g?.197:.134),.042,13,1)
     else for(const j of [1,2])patch('Separador de piloto',metal,lens,aft,j/3-.019,j/3+.019,.083,.921,.044,1,3)
     if(g)insert('Marcha atrás',white,lens,aft,.112,.221,.221,.774,.033,4,2,.021)
     stops.push(q(g?.583:.527,y,.047))
   }
   outlet(s*o.outletX,o.outletY,.049)
 }
 highStop(split?.628:g?.752:t?.814:.752)
}
