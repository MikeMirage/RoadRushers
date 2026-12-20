// Homologation cars. Two-door bodies at production wheelbase, +Z forward.
export function stageCars(model){
 const base={street:'stage',poster:true,doors:2,spokes:6,bank:[4,1],arc:.052}
 model('boreal22','Boreal 22','Bóxer turbo de dos puertas','1054cb e3b033 c69841 fdf2d7','BRL022',
  [-2.1825,2.1825,1.39,.319,.238,.758,.159],[-1.243,1.277],
  [[-2.1825,.74,.818,.855],[-2.078,.829,.926,.94],[-1.775,.852,.974,.968],[-1.29,.885,.973,.987],[-.981,.872,.953,.947],[-.658,.84,.93,.923],[.347,.828,.888,.895],[.811,.862,.879,.918],[1.287,.885,.846,.95],[1.619,.874,.81,.902],[2.02,.831,.768,.786],[2.1825,.745,.729,.731]],
  [-1.652,.819,.743,-1.049,.188,.627,.064,.055],
  {...base,spokes:5,post:.401,plateY:.528,outletX:.541,outletY:.237,tip:[.103,.084],bend:[.147,.072,.16,.079],
   description:'Cupé azul de aletas anchas, llantas de oro, toma de aire alta y alerón envolvente regulable.'})
 model('selene4','Sélène GT4','Cupé japonés de tracción integral','f8f4df e02834 e0ded2 21242a','SLN205',
  [-2.21,2.21,1.305,.313,.229,.751,.152],[-1.226,1.309],
  [[-2.21,.687,.729,.716],[-2.071,.807,.837,.814],[-1.843,.855,.893,.895],[-1.228,.875,.909,.973],[-.785,.854,.895,.905],[-.057,.823,.851,.832],[.532,.846,.814,.851],[1.273,.875,.76,.896],[1.666,.857,.683,.829],[1.949,.807,.597,.743],[2.108,.763,.571,.642],[2.21,.648,.521,.55]],
  [-1.884,.818,.731,-.941,.119,.583,.068,.073],
  {...base,round:true,post:.346,plateY:.479,outletX:.482,outletY:.229,tip:[.102,.111],bend:[.207,.127,.202,.142],
   description:'Cuatro faros elípticos, capó perforado y ala alta sobre dos extensiones pintadas.'})
 model('ingol-s','Ingol S','Cinco cilindros de batalla corta','d82e29 21212b f0e7cf d5d2bb','IGS005',
  [-2.08,2.08,1.34,.327,.249,.761,.162],[-1.077,1.147],
  [[-2.08,.747,.844,.831],[-1.931,.857,.919,.92],[-1.593,.882,.951,.972],[-1.096,.9,.963,1.001],[-.766,.879,.948,.966],[-.472,.826,.917,.906],[.345,.832,.906,.897],[.781,.877,.881,.946],[1.174,.9,.856,.98],[1.57,.894,.831,.924],[1.922,.842,.799,.824],[2.08,.78,.767,.774]],
  [-1.774,.8,.774,-.822,.331,.656,.028,.034],
  {...base,square:true,post:.393,spokes:10,bank:[5,1],plateY:.473,outletX:.336,outletY:.22,tip:[.076,.066],bend:[.064,.049,.061,.037],
   description:'Cupé corto con cinco cilindros, aletas en caja, rejillas de capó y doble alerón oscuro.'})
 model('lago37','Lago 37','Berlineta con compresor volumétrico','bf192a f3e6cd c5c2ba 242334','LGO037',
  [-1.9575,1.9575,1.245,.319,.273,.771,.146],[-1.14,1.305],
  [[-1.9575,.837,.728,.75],[-1.846,.906,.793,.834],[-1.55,.925,.806,.921],[-1.148,.925,.823,.952],[-.769,.904,.83,.869],[-.327,.834,.819,.805],[.377,.838,.797,.81],[.829,.883,.758,.828],[1.314,.91,.703,.872],[1.553,.896,.664,.832],[1.819,.871,.614,.724],[1.9575,.811,.601,.694]],
  [-1.714,.842,.727,-.705,.223,.587,.048,.049],
  {...base,mid:true,spokes:9,post:.293,plateY:.407,outletX:.327,outletY:.219,tip:[.083,.076],bend:[.096,.063,.097,.046],
   description:'Motor central bajo cristal, dos extractores negros en el capó, cuatro faros y tomas detrás de las puertas.'})
}
const {sqrt,sin,cos,PI,exp,min,max}=Math
const bell=t=>exp(-t*t)
const ease=t=>{const k=min(1,max(0,t));return k*k*(3-2*k)}
export function stageHeight(o,z,t,y,f){
 const sel=o.id==='selene4',short=o.id==='ingol-s',lago=o.id==='lago37'
 const reach=ease((z-o.cabin.low[1]+.158)/.51),q=t*t
 const ridge=sel?.343:short?.631:lago?.525:.486
 const pad=(f-y)*ease((t-ridge)/(short?.188:sel?.526:lago?.295:.37))
 const roll=(short?.006:.015)*q+(sel?.06:lago?.029:.045)*q**6
 const shoulder=(short?.013:lago?.012:sel?.017:.021)*bell((t-ridge-.028)/.105)
 return y+pad-roll+reach*(shoulder-(sel?.017:.008)*bell((t-ridge+.123)/.067))*(1-q**4)
}
export function stageGlass(o,pane,frame,glass,surface,flank,s){
 const sel=o.id==='selene4',short=o.id==='ingol-s',lago=o.id==='lago37'
 const post=o.post,x=sel?.074:short?.062:lago?.036:.046,y=sel?.426:lago?.252:short?.252:.207
 pane(frame,[[x,y],[x+.132,.888],[.775,.93],[.89,.868],[.978,.119],[.512,.119]],.009)
 pane(glass,[[x+.044,y+.037],[x+.151,.825],[post-.058,.842],[post-.021,.182],[x+.125,y+.004]],.016)
 surface('Ventanilla',glass,19,9,(u,v)=>{
   const a=post+.024-.043*v,b=.941-.062*v-.043*v**6
   const h=.176+.036*u*u
   return flank(a+(b-a)*u,h+(.671-.049*u*u-.017*u**6)*v,.016)
 },[s,0,0])
 if(short||lago)surface('Montante de deflector',frame,1,6,(u,v)=>flank(.81+.012*u-.044*v,.201+.63*v,.022),[s,0,0])
}

export function stageSpoke(o,surface,parent,m,s,x,R,i,black){
 const j=o.id==='ingol-s',disc=o.id==='lago37',blue=o.id==='boreal22'
 const pt=(u,v,g=0)=>{
   const w=j?.06+.046*v:disc?.117+.151*v:blue?.083+.021*v:.154-.068*v
   const lead=disc?-.083*v:j?.057*v:.013*v
   return [x*s*(.95+.064*v-(disc?.054:.163)*sin(PI*v)+.024*sin(PI*u)-.101*g),
    R*(.143+.81*v),R*(w*(2*u-1)+lead)]
 }
 surface('Radio forjado',m,3,5,pt,[s,0,0],parent)
 for(const k of [0,1])surface('Canto de radio',m,5,1,(u,v)=>pt(k,u,v),[0,0,2*k-1],parent)
 if(j||disc)surface('Canal de radio',black,2,4,(u,v)=>pt(.323+.354*u,disc?.68+.172*v:.244+.674*v,-.104),[s,0,0],parent)
}
export function stageTrim(c,a){
 const {opt:o,body,cabin,sides,paint,ink,accent:A,frame,voidM:black,metal,white,glass,amber,lamp,tail,guide,ruby,
        box,bar,surface,relief,detachable,light,stops,top,width,sidePt,mix,nose:N,back:B}=c
 const {D,hood,front,rear,up,fore,aft,seam,patch,oval,ring,insert,well,dir,map,outlet,highStop}=a
 const b=o.id==='boreal22',sel=o.id==='selene4',short=o.id==='ingol-s',lago=o.id==='lago37'
 // Spanwise curvature and a swept tip. The blade and its two uprights are
 // one breakaway unit. The bearing saddles sample the actual boot surface.
 function wing(w,h,l,z,mat){
   const y=hood(0,z)[1]+h,g=detachable('Alerón',0,y,z)
   function foil(u,v,k){
     const t=u*2-1
     return [w*t,.018*sin(PI*v)-.023*v-(sel?.027:b?.044:.012)*t*t-k*(.034+.013*sin(PI*v)),l*(v-.5)+.083*t*t]
   }
   if(short){
     const lip=(u,v)=>{const x=.773*(2*u-1),a=z-.099+.134*v;return [x,hood(x,a)[1]-y+.037-.044*v,a-z]}
     surface('Labio de portón',ink,21,4,lip,up,g)
     surface('Canto del labio',ink,21,1,(u,v)=>{const [x,h,b]=lip(u,0);return [x,h-.068*v,b]},aft,g)
   }
   for(const i of [0,1]){
     const s=i?1:-1
     surface('Plano de cola',i?ink:mat,20,4,(u,v)=>foil(u,v,i),[0,-s,0],g)
     surface('Canto de fuga',mat,20,1,(u,v)=>foil(u,i,v),[0,0,s],g)
     surface('Remate de ala',mat,4,1,(u,v)=>foil(i,u,v),[s,0,0],g)
     const leg=(u,v,t)=>{
       const k=(sel?.84:b?.956:.869)-v*(sel?.132:.054)
       const X=s*(k*w+(t-.5)*(sel?.091:.061))
       const Z=(u-.48)*l*(1+.388*v)+.083*k*k+(sel?.058:.029)*v
       const Y=mix(foil((1+s*k)/2,u,0)[1]-.013,hood(X,z+Z)[1]-y-.018,v)
       return [X,Y,Z]
     }
     for(const k of [0,1]){
       surface('Pie de alerón',mat,4,6,(u,v)=>leg(u,v,k),[s*(k*2-1),0,0],g)
       surface('Perfil de pie',mat,2,6,(u,v)=>leg(k,v,u),[0,0,2*k-1],g)
     }
     if(sel)surface('Separador del ala',frame,4,1,(u,v)=>leg(u,.548+.038*v,1.042),[s,0,0],g)
   }
 }
 if(b)wing(.747,.251,.206,B+.162,paint)
 if(sel)wing(.724,.335,.197,B+.174,paint)
 if(short)wing(.776,.151,.239,B+.159,ink)
 if(lago)wing(.868,.112,.205,B+.131,paint)
 // Pressed scoop, with a dark intake recessed behind the upper lip.
 if(b||sel){
   const w=b?.317:.364,z=b?.963:.981,h=b?.099:.079
   const scoop=(u,v,d)=>{
     const t=2*u-1,f=b?v:1-v
     return hood(w*t*(1-.106*(1-f)),z+v*(b?.429:.61),d+h*ease(1.126*f)*(1-.293*t**6))
   }
   relief('Toma del intercooler',paint,14,10,scoop,up,.008,-.125,paint)
   const face=(u,v,d)=>{
     const [X,Y,Z]=scoop(.073+.854*u,b?1:0,.004)
     return [X,Y-h*(.102+.612*v),Z+(b?d:-d)]
   }
   relief('Boca del intercooler',black,13,3,face,b?fore:aft,.007,-.021,frame)
   for(const x of [.228,.487,.747])insert('Divisor de la toma',frame,face,b?fore:aft,x,x+.023,.071,.924,.013,1,2,.003)
   if(sel){
     well('Salida central de capó',map(hood,-.263,.263,1.144,1.407,-.019),up,.091,ink,12,6)
     for(let i=0;i<6;i++)patch('Lama del intercooler',frame,hood,up,-.236,.236,1.169+.041*i,1.183+.041*i,.101,11,1)
   }
 }
 if(short){
   for(let i=0;i<3;i++)well('Toma frontal de capó',map(hood,-.402+i*.278,-.159+i*.278,1.878,1.966),up,.011,frame,6,3)
   patch('Faldón delantero',ink,front,fore,-.728,.728,.178,.233,.021,18,1)
 }
 if(lago){
   const wind=(x,v,d)=>cabin.screen(0,x,v,d)
   insert('Marco de motor',ink,wind,[0,1,-1],-.848,.848,.173,.82,.025,18,11,-.009)
   insert('Cristal de motor',glass,wind,[0,1,-1],-.799,.799,.204,.783,.029,18,9,.022)
   for(let j=0;j<6;j++)patch('Persiana de motor',frame,wind,[0,1,-1],-.751,.751,.262+.091*j,.292+.091*j,.034,17,1)
 }
 const lower=map(front,b?-.416:sel?-.426:-.517,b?.416:sel?.426:.517,short?.285:.243,b?.474:sel?.427:short?.431:.348,sel?.065:.052,.018)
 well('Rejilla de refrigeración',lower,fore,.019,frame,19,4)
 for(let j=0;j<3;j++)insert('Lama de radiador',ink,lower,fore,.036,.964,.187+.255*j,.218+.255*j,.029,16,1,.012)
 if(b||short||lago){
   const x=b?.294:short?.417:.356,bot=b?.571:short?.539:.411
   const mask=map(front,-x,x,bot,b?.714:short?.737:.574,b?.018:.011,b?.008:0)
   well('Marco de parrilla',mask,fore,.021,lago?metal:ink,16,4)
   for(let j=0;j<4;j++)insert('Lama de calandra',frame,mask,fore,.041,.959,.181+.192*j,.213+.192*j,.032,15,1,.019)
   if(lago)insert('Separador de parrilla',metal,mask,fore,.488,.512,.027,.973,.039,1,4,.018)
   else oval('Medallón',b?A:metal,front,fore,0,bot+.079,.044,.021,.038,5,.004,body,.024)
 }

for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   function spot(p,x,y,rx,ry,axis,power,d){
     const rr=c.service?8:6
     oval('Cazoleta',frame,p,axis,x,y,rx,ry,d,rr,.002,body,-.012)
     ring('Bisel de faro',metal,p,axis,x,y,.903*rx,.903*ry,d+.002,.107,24)
     oval('Reflector',metal,p,axis,x,y,rx*.736,ry*.736,d+.007,rr,.009,body,d-.004)
     const lens=oval('Lupa de cruce',lamp,p,axis,x,y,rx*.651,ry*.651,d+.017,rr,.021,body,d+.004)
     lens.userData.projector=true
     light(lens,s,power)
   }
   if(sel){
     // Both ellipses sample the swept skin; the inner pair sits lower
     // on the nose, with the larger dipped pair rising over the wheel.
     for(const outer of [true,false]){
       // The lamp crosses the bumper seam. One continuous gasket hugs the
       // wing above it and turns down the fascia below it.
       const r=outer?.114:.092,x=outer?.515:.271,k=r*1.101
       const target=outer?.86*.601-.51*2.103:.86*.573-.51*2.159
       const mount=(a,v,d)=>{
         const y=deck(a,N)[1],h=target+v
         const height=([,Y,Z])=>.86*Y-.51*Z
         let lo=-.26,hi=.514
         const at=t=>t<0?p(a,y+t):deck(a,N-t)
         for(let i=0;i<15;i++){
           const t=(lo+hi)/2
           if(height(at(t))<h)lo=t
           else hi=t
         }
         const [X,Y,Z]=at((lo+hi)/2)
         return [X,Y+d*.51,Z+d*.86]
       }
       const axis=[0,.51,.86]
       oval('Cazoleta',frame,mount,axis,x,0,r,k,.008,11,.003,body,-.009)
       ring('Bisel de faro',metal,mount,axis,x,0,r*.904,k*.902,.011,.102,32)
       const eye=oval('Lupa de cruce',lamp,mount,axis,x,0,r*.746,k*.753,.014,11,.012,body,.004)
       eye.userData.projector=true
       light(eye,s,outer?1:.69)
     }
     const pod=map(p,.491,.627,.26,.399,.014)
     well('Nicho de antiniebla',pod,fore,.019,frame)
     spot(p,.56,.329,.059,.059,fore,.43,.031)
     oval('Intermitente',amber,p,fore,.536,.447,.082,.021,.021,5,.003,body,-.011)
     well('Salida de aleta',map(deck,.449,.561,1.139,1.457,.021),up,.014,frame,6,7)
     for(let i=0;i<4;i++)patch('Lama de aleta',ink,deck,up,.469,.543,1.182+.063*i,1.213+.063*i,.023,4,1)
     if(s===1)well('Entrada de aire',map(hood,-.124,.124,1.659,1.796,-.057),up,.011,frame,10,4)
   }else if(lago){
     well('Marco de faros',map(p,.363,.8,.371,.62),fore,.021,ink)
     spot(p,.476,.5,.103,.103,fore,.71,.038)
     spot(p,.685,.502,.102,.102,fore,1,.038)
     const extractor=map(deck,.089,.461,.991,1.618,-.087)
     well('Extractor de capó',extractor,up,.014,ink,8,11)
     for(let i=0;i<6;i++)insert('Lama de extractor',frame,extractor,up,.077,.919,.118+.134*i,.18+.134*i,.028,8,1,.011)
     const air=map(side,-.774,-.503,.412,.783,.058,.017)
     well('Entrada de aire lateral',air,axis,.032,ink,9,8)
     for(let j=0;j<4;j++)insert('Lama de admisión',frame,air,axis,.072,.899,.207+j*.17,.252+j*.17,.045,6,1,.026)
     insert('Intermitente',amber,p,fore,.608,.772,.274,.333,.024,5,2,-.009)
     relief('Moldura de defensa',ink,13,2,map(p,.004,.803,.173,.217),fore,.024,-.012)
   }else{
     const lens=map(p,b?.321:.425,b?.721:.746,b?.547:.536,b?.693:.733,b?-.021:.002,b?-.014:.001)
     relief('Caja de faro',ink,14,5,lens,fore,.021,-.01,frame)
     insert('Reflector tallado',metal,lens,fore,.029,.969,.064,.927,.026,13,3,.018)
     for(const j of [0,1]){
       const x0=b?(j?.414:.057):(j?.516:.051),x1=b?(j?.774:.388):(j?.937:.486)
       const lampFace=insert('Lupa de cruce',lamp,lens,fore,x0,x1,.173,.824,.033,7,4,.022)
       light(lampFace,s,j?1:.7)
       for(let i=1;i<5;i++)patch('Estría de lente',metal,lens,fore,x0+i*(x1-x0)/5,x0+.011+i*(x1-x0)/5,.211,.794,.036,1,3)
     }
     if(b){
       insert('Intermitente',amber,lens,fore,.802,.944,.141,.866,.035,4,2,.024)
       spot(p,.58,.364,.108,.111,fore,.49,.029)
       const duct=map(deck,.456,.614,1.351,1.653,-.019)
       well('Extractor de capó',duct,up,.014,frame)
       for(let i=0;i<3;i++)patch('Listón de extractor',ink,duct,up,.085,.916,.183+.247*i,.301+.247*i,.023,5,1)
       patch('Defensa inferior',ink,p,fore,.017,.694,.166,.206,.023,16,1)
     }else{
       relief('Moldura de paragolpes',ink,16,2,map(p,.002,.734,.452,.502),fore,.019,-.009)
       insert('Intermitente',amber,p,fore,.543,.738,.353,.434,.021,6,2,-.01)
       const extractor=map(deck,.455,.676,.913,1.427,-.021)
       well('Extractor de capó',extractor,up,.014,frame,5,8)
       for(let i=0;i<9;i++)patch('Lama de extractor',ink,extractor,up,.073,.924,.111+.094*i,.153+.094*i,.023,6,1)
       relief('Banda de flanco',A,20,2,map(side,-.674,.754,.51,.571),axis,.014,-.017)
       for(let i=0;i<4;i++)surface('Decoración de flanco',D,2,5,(u,v)=>side(-.688+i*.101+.065*u+.119*v,.29+.187*v,.004),axis)
     }
   }
   const x0=b?.326:short?.297:lago?.376:.245,x1=b?.723:short?.721:lago?.775:.669
   const y=b?.747:short?.697:lago?.567:.631,h=lago?.086:b?.093:short?.117:.078
   const back=(u,v,d)=>{
     const t=u*2-1,k=v*2-1
     return q(mix(x0,x1,u)-t*(sel?.043:b?.02:.006)*k**4,y+k*h*(1-(sel?.29:.084)*t**4)+(sel?.023:b?.018:.004)*u,d)
   }
   relief('Caja de piloto',ink,14,6,back,aft,.018,-.013,frame)
   insert('Tulipa',ruby,back,aft,.045,.963,.073,.929,.026,12,5,.014)
   if(sel){
     for(let j=0;j<2;j++){
       const x=.361+.172*j
       oval('Núcleo de piloto',j?tail:guide,q,aft,x,.642+j*.009,.063,.052,.034,6,.007,body,.024).name=j?'Freno':'Posición'
       ring('Aro de piloto',guide,q,aft,x,.642+j*.009,.077,.063,.037,.136,21)
     }
     insert('Intermitente posterior',amber,back,aft,.833,.931,.261,.724,.035,4,2,.021)
   }else{
     insert('Freno',tail,back,aft,b?.11:.334,.918,.145,b?.537:.841,.035,10,2,.022)
     insert('Marcha atrás',white,back,aft,.098,b?.37:.247,b?.604:.176,.828,.035,5,2,.022)
     insert('Intermitente posterior',amber,back,aft,b?.41:.267,b?.903:.432,b?.606:.164,.827,.041,6,2,.022)
     if(short||lago)for(let i=0;i<3;i++)insert('Estría de piloto',frame,back,aft,.063,.929,.267+i*.216,.293+i*.216,.046,12,1,.029)
   }
   stops.push(q(sel?.533:.571,sel?.653:y,.048))
   if(lago)insert('Rejilla posterior',black,q,aft,.008,.311,.518,.679,.016,10,4,-.012)
   if(short)patch('Banda de zaga',ink,q,aft,.004,.731,.269,.322,.02,14,1)
   outlet(s*o.outletX,o.outletY,lago?.049:.054)
 }
 highStop(b?.847:sel?.716:short?.825:.703)
}
