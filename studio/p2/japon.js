// P21. Independent S30 and hardtop pressings plus two open roadsters.
export function jdmCars(model){
 const base={street:'jdm',poster:true,doors:2,spokes:8,bank:[6,1],arc:.055}
 model('kaze240','Kaze 240','Seis en línea de morro largo','f07622 252036 474350 ded3ba','KAZ240',
  [-2.0575,2.0575,1.29,.316,.209,.705,.168],[-1.049,1.256],
  [[-2.0575,.679,.734,.746],[-1.974,.751,.79,.803],[-1.634,.783,.838,.891],[-1.092,.815,.863,.946],[-.65,.802,.857,.879],[-.158,.775,.834,.812],[.34,.764,.814,.813],[.779,.793,.784,.87],[1.245,.815,.75,.906],[1.623,.807,.696,.812],[1.882,.786,.629,.763],[2.0575,.695,.574,.645]],
  [-1.834,.523,.678,-.965,-.081,.562,.045,.071],
  {...base,post:.311,plateY:.498,outletX:.486,outletY:.23,tip:[.109,.091],bend:[.165,.077,.168,.103],
   description:'Fastback naranja, seis en línea, faros redondos encastrados y espejos sobre las aletas delanteras.'})
 model('sakura-na','Sakura NA','Roadster ligero de faros retráctiles','eb3234 ead4a6 b9babb 291f24','SAK016',
  [-1.985,1.985,1.235,.294,.181,.732,.14],[-1.067,1.198],
  [[-1.985,.63,.664,.629],[-1.867,.771,.779,.763],[-1.576,.815,.801,.849],[-1.071,.8375,.816,.898],[-.733,.812,.812,.827],[-.304,.79,.8,.773],[.276,.789,.79,.779],[.824,.806,.751,.815],[1.19,.8375,.719,.85],[1.532,.825,.676,.77],[1.826,.769,.579,.643],[1.985,.636,.494,.503]],
  [-1.133,.501,.69,-.78,.013,.603,.055,.06],
  {...base,open:true,popup:true,dualFilament:true,spokes:7,bank:[4,1],post:.302,plateY:.5,outletX:.411,outletY:.205,tip:[.081,.072],bend:[.142,.08,.126,.062],
   description:'Biplaza rojo de capota plegada con ópticas abatibles, pilotos ovalados y tapicería arena.'})
 model('hako71','Hako 71','Hardtop de seis cilindros','b3b8be 26252a 464348 bc2735','HAK071',
  [-2.165,2.165,1.37,.314,.199,.716,.152],[-1.248,1.322],
  [[-2.165,.72,.809,.858],[-2.058,.805,.866,.916],[-1.689,.824,.894,.935],[-1.242,.8325,.905,.946],[-.838,.813,.895,.912],[-.466,.787,.881,.885],[.357,.779,.87,.878],[.963,.812,.835,.871],[1.328,.828,.813,.904],[1.705,.818,.805,.866],[2.019,.798,.781,.813],[2.165,.746,.76,.786]],
  [-1.693,.723,.709,-1.029,.233,.582,.044,.05],
  {...base,square:true,post:.396,plateY:.495,outletX:.457,outletY:.222,tip:[.062,.07],bend:[.083,.047,.114,.065],
   description:'Cupé plata de dos puertas, paragolpes finos de acero, retrovisores adelantados y pasos ensanchados.'})
 model('sen-2','Sen 2K','Roadster de altas revoluciones','ffbe16 30232b 9b9ea2 f46524','SEN900',
  [-2.0675,2.0675,1.285,.316,.222,.751,.132],[-1.173,1.227],
  [[-2.0675,.713,.675,.706],[-1.928,.807,.781,.829],[-1.627,.851,.826,.909],[-1.163,.875,.84,.929],[-.798,.85,.836,.869],[-.34,.809,.816,.811],[.198,.806,.803,.797],[.788,.843,.752,.871],[1.23,.875,.712,.897],[1.561,.861,.651,.842],[1.809,.827,.594,.73],[1.994,.764,.538,.626],[2.0675,.671,.512,.573]],
  [-1.215,.511,.712,-.837,-.052,.598,.063,.071],
  {...base,open:true,spokes:5,bank:[4,1],post:.272,plateY:.489,outletX:.53,outletY:.206,tip:[.088,.079],bend:[.183,.104,.127,.075],
   description:'Dos arcos independientes, frontal en flecha, faros transparentes y cuatro cilindros a nueve mil vueltas.'})
}
const {cos,sin,sqrt,PI,exp,max,min}=Math
const bell=t=>exp(-t*t)
function ease(t){const s=min(1,max(0,t));return s*s*(3-2*s)}
export function jdmHeight(o,z,t,y,f){
 const kaze=o.id==='kaze240',hako=o.id==='hako71',na=o.id==='sakura-na',q=t*t
 const a=hako?.581:na?.332:kaze?.414:.311
 const upper=y+(f-y)*ease((t-a)/(hako?.28:na?.502:kaze?.433:.551))
 const rib=kaze?.053*(1-ease((t-.068)/.181))-.018*bell((t-.408)/.138):hako?.011*bell(t/.194):na?.019*bell(t/.276):.016*bell((t-.57)/.097)
 return upper-(hako?.009:.018)*q-(hako?.031:.047)*q**6+rib*ease((z-o.cabin.low[1]+.122)/.522)*ease((o.nose-z)/.326)
}
export function jdmGlass(o,pane,frame,glass,surface,flank,s){
 const z=o.id==='kaze240',x=o.post
 pane(frame,[[.047,z?.337:.197],[.14,.811],[.226,.912],[.803,.939],[.904,.848],[.977,.126],[.541,.118]],.009)
 pane(glass,[[.082,z?.37:.243],[.162,.754],[x-.049,.842],[x-.027,.202]],.016)
 pane(glass,[[x+.012,.176],[x-.018,.853],[.811,.873],[.874,.801],[.942,.181]],.016)
 if(!z)surface('Montante de deflector',frame,1,7,(u,v)=>flank(.823-.063*v+.011*u,.197+.66*v,.02),[s,0,0])
}

function cockpit(c,a){
 const {opt:o,body,mix,paint,ink,frame,metal,sides,glass,seat,visor,surface,accent:A,box,bar,top,width}=c
 const {patch,fore,up,ring,oval,hood}=a
 const na=o.id==='sakura-na',w=o.cabin.low[2],front=o.cabin.low[1]
 const screen=(x,t,d)=>{
   const z=front-(na?.147:.178)*x*x,h=top(z,w*x/width(z))-.024
   return [x*mix(w,o.cabin.high[2],t),mix(h,o.h-.05*x*x,t)+.021*sin(PI*t)+d*.47,
    mix(z,o.cabin.high[1]-.069*x*x,t)+sin(PI*t)*.033+d]
 }
 patch('Marco de luna',na?paint:ink,screen,fore,-1,1,0,1,0,22,8)
 patch('Parabrisas',glass,screen,fore,-.951,.951,.08,.93,.012,22,7)
 patch('Cristal interior',glass,screen,[0,0,-1],-.949,.949,.08,.93,-.009,22,7)
 if(c.solar)patch('Banda solar',visor,screen,fore,-.949,.949,.722,.933,.019,22,3)
 patch('Perfil de luna',ink,screen,up,-1,1,.935,.991,.013,22,1)
 box('Salpicadero',ink,0,.691,.222,1.164,.187,.28,.037)
 box('Consola',frame,0,.622,-.14,.161,.172,.688,.022)
 bar('Palanca de cambios',metal,[0,.689,-.113],[0,.777,-.147],.013,body,10)
 box('Pomo',ink,0,.789,-.15,.054,.05,.056,.019)
 const hub=na?.298:.306
 const wheel=(x,y,d)=>[x,y,.011+.34*(y-.823)+d]
 ring('Volante',ink,wheel,fore,hub,.823,.133,.121,0,.179,26)
 bar('Eje de volante',ink,[hub,.823,-.004],[hub,.705,.228],.028,body,10)
 for(const angle of [0,PI,PI*1.5])bar('Radio del volante',frame,wheel(hub,.823,0),wheel(hub+.119*cos(angle),.823+.107*sin(angle),0),.014,body,7)
 oval('Centro del volante',metal,wheel,fore,hub,.823,.044,.039,-.012,5,-.012)
 for(const s of sides){
   const x=s*.294,cloth=na?A:seat
   box('Banqueta',cloth,x,.582,-.324,.406,.112,.463,.035)
   box('Respaldo',cloth,x,.779,-.528,.395,.451,.122,.047,body,-.162)
   box('Reposacabezas',cloth,x,1.014,-.574,.213,.157,.113,.039,body,-.137)
   for(const j of sides)box('Apoyo lumbar',na?seat:ink,x+j*.172,.762,-.487,.067,.324,.101,.025,body,-.156)
   bar('Montante de luna',na?paint:ink,screen(s,.019,0),screen(s,.97,0),.026,body,9)
   const point=(u,v,d)=>{
     const X=x+.159*cos(PI*u),Y=1.015+.141*sin(PI*u)
     return [X,mix(.68,Y,v),-.725+v*.02+d]
   }
   if(!na){
     surface('Pantalla antiviento',frame,13,3,(u,v)=>point(u,v,0),fore)
     const end=(u,k)=>point(u,1,k)
     for(let i=0;i<10;i++)bar('Arco de seguridad',metal,end(i/10,0),end((i+1)/10,0),.024,body,9)
     for(const i of [0,1])bar('Pie de arco',metal,point(i,0,0),end(i,0),.026,body,9)
   }
 }
 if(na)for(let j=0;j<3;j++)box('Pliegue de capota',ink,0,.826+.025*j,-.942+.065*j,1.21-.037*j,.093,.146,.037)
 else box('Cierre de bañera',ink,0,.748,-.719,1.184,.247,.303,.057)
}

export function jdmSpoke(o,surface,parent,m,s,x,R,i,ink){
 const kaze=o.id==='kaze240',hako=o.id==='hako71',na=o.id==='sakura-na'
 const point=(u,v,g=0)=>{
   const w=hako?.072+.029*v:kaze?.043+.044*v:na?.109+.048*v:.071+.134*v*v
   const sweep=na?.076*(1-v):hako?.097*v:kaze?.018*v:-.083*v
   return [x*s*(.914+.091*v-.184*sin(PI*v)+.039*sin(PI*u)-.147*g),R*(.133+.833*v),R*(w*(2*u-1)+sweep)]
 }
 surface('Radio forjado',m,3,6,point,[s,0,0],parent)
 for(const k of [0,1])surface('Canto de radio',m,5,1,(u,v)=>point(k,u,v),[0,0,2*k-1],parent)
 if(na)surface('Canal de radio',ink,2,4,(u,v)=>point(.341+.318*u,.274+.477*v,-.116),[s,0,0],parent)
}
export function jdmTrim(c,a){
 const {opt:o,body,sides,paint,ink,accent:A,frame,voidM:black,metal,white,glass,amber,lamp,tail,guide,ruby,
        box,bar,surface,relief,detachable,light,stops,top,width,sidePt,mix,nose:N,back:B}=c
 const {D,hood,front,rear,up,fore,aft,seam,patch,oval,ring,insert,well,dir,map,outlet,highStop,popEighties}=a
 const kaze=o.id==='kaze240',hako=o.id==='hako71',na=o.id==='sakura-na',sen=o.id==='sen-2'
 if(o.open)cockpit(c,a)
 function bumper(p,axis,y,w){
   const rail=(u,v,d)=>p((2*u-1)*w,y+.062*v+.017*(2*u-1)**4,d+.023*sin(PI*v))
   relief('Paragolpes cromado',metal,22,4,rail,axis,.054,-.014,metal)
   patch('Burlete de goma',frame,rail,axis,.029,.971,.19,.382,.058,22,1)
 }
 if(kaze||hako){
   bumper(front,fore,kaze?.359:.435,kaze?.685:.739)
   bumper(rear,aft,kaze?.306:.362,kaze?.674:.706)
   const w=kaze?.461:.354
   const grill=map(front,-w,w,kaze?.421:.528,kaze?.553:.724,kaze?.063:.012,.004)
   well('Marco de parrilla',grill,fore,.022,hako?metal:frame,14,5)
   for(let i=0;i<4;i++)insert('Travesaño de parrilla',frame,grill,fore,.04,.96,.183+.182*i,.224+.182*i,.031,14,1,.016)
   oval('Emblema',hako?D:metal,front,fore,hako?-.223:0,kaze?.492:.635,.041,.025,.039,6,.003,body,.018)
   const low=map(front,-.471,.471,.22,kaze?.314:.368,-.034)
   well('Rejilla inferior',low,fore,.021,ink)
   for(let i=0;i<5;i++)insert('Divisor inferior',frame,low,fore,.173+.158*i,.195+.158*i,.087,.927,.028,2,2,.014)
   if(hako){
     const z=B+.092,y=hood(0,z)[1],lip=detachable('Cola de pato',0,y,z)
     const pt=(u,v,d)=>{
       const x=.681*(2*u-1)
       return [x,hood(x,z)[1]-y-.023+.123*v,.072-.127*v-.047*d+.035*(2*u-1)**2]
     }
     for(const j of [0,1]){
       surface('Deflector de cola',j?ink:A,20,4,(u,v)=>pt(u,v,j),[0,0,1-j*2],lip)
       surface('Costado del deflector',A,4,1,(u,v)=>pt(j,u,v),[j*2-1,0,0],lip)
     }
     surface('Remate de cola',A,20,1,(u,v)=>pt(u,1,v),up,lip)
   }
 }else if(na){
   oval('Boca ovalada',ink,front,fore,0,.319,.422,.101,.018,13,.003,body,-.012)
   oval('Radiador',black,front,fore,0,.322,.383,.081,.024,12,.004)
   for(let j=0;j<3;j++)patch('Lama de radiador',frame,front,fore,-.297,.297,.287+.033*j,.294+.033*j,.031,12,1)
 }else{
   const mouth=map(front,-.464,.464,.208,.432,-.112,.012)
   well('Boca del paragolpes',mouth,fore,.021,ink,18,5)
   for(let i=0;i<4;i++)insert('Lama de radiador',frame,mouth,fore,.054,.941,.153+.192*i,.204+.192*i,.034,16,1,.027)
   for(let j=0;j<9;j++)patch('Soporte de rejilla',ink,mouth,fore,.095+.102*j,.112+.102*j,.102,.912,.029,1,3)
 }
 if(o.open)oval('Medallón',metal,hood,up,0,N-.087,.037,.025,.009,5,.002,body,-.006)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   function round(f,x,y,r,d,power){
     oval('Cazoleta',ink,f,fore,x,y,r,r,d,8,.002,body,-.023)
     ring('Bisel de faro',metal,f,fore,x,y,r*.943,r*.943,d+.002,.163,24)
     const eye=oval('Lupa de cruce',lamp,f,fore,x,y,r*.739,r*.739,d+.009,9,.026,body,d-.009)
     eye.userData.projector=true
     light(eye,s,power)
   }
   if(kaze){
     // Sculpted well that rises to the ridge of each long front wing.
     const axisX=.568,y=.635
     const seat=(x,Y,d)=>{
       const a=(x-axisX)/.119,b=(Y-y)/.108
       const t=ease((b+.109)/1.111)
       const [X,,Z]=p(x,Y)
       return [X,Y,Z-.029*t+.038+.032*a*a+.028*b*b+d]
     }
     const bowl=(u,v,d)=>{
       const angle=2*PI*u,r=.124+.017*v
       const x=axisX+r*cos(angle),Y=y+(.117+.006*v)*sin(angle)
       const [X,py,pz]=seat(x,Y,.007)
       const [,,Z]=p(x,Y)
       const [,,end]=deck(x,N-.213)
       const h=deck(x,N-.213)[1]
       const sweep=ease((sin(angle)+.318)/.716)
       return [X,mix(py,mix(Y,h-.016,sweep),v)+d,mix(pz,mix(Z-.016,end,sweep),v)]
     }
     surface('Túnel de faro',paint,36,8,(u,v)=>bowl(u,v,.002),up)
     round(seat,axisX,y,.127,.012,1)
     oval('Intermitente',amber,p,fore,.556,.298,.083,.032,.033,6,.005,body,-.007)
     patch('Banda de estribo',A,side,axis,-.679,.895,.281,.332,.005,24,1)
     for(let j=0;j<3;j++)insert('Lama de aireación',ink,deck,up,.137,.313,.605+.046*j,.626+.046*j,.009,7,1,-.008)
     patch('Canal de techo',metal,c.cabin.crown,up,s*.923,s*.946,.095,.918,.009,1,16)
   }else if(hako){
     well('Portafaros',map(p,.36,.734,.527,.737),fore,.022,metal)
     round(p,.462,.635,.086,.034,.67)
     round(p,.633,.637,.085,.034,1)
     insert('Intermitente',amber,p,fore,.539,.701,.317,.382,.024,6,2,-.008)
     for(const a of [o.front,o.rear]){
       const arch=(u,v,d)=>{
         const t=(2*u-1)*1.38,R=o.arch+.028+.045*v
         return side(a+sin(t)*R,o.radius+cos(t)*R,d)
       }
       relief('Aletín remachado',A,25,3,arch,axis,.022,-.012,ink)
       for(let i=0;i<5;i++){
         const [x,y,z]=arch(.095+.201*i,.5,.024)
         bar('Remache',metal,[x-.009*s,y,z],[x+.004*s,y,z],.007,body,6)
       }
     }
     patch('Moldura de talonera',metal,side,axis,-.876,.937,.262,.286,.008,21,1)
     insert('Placa lateral',D,side,axis,.736,.827,.636,.664,.012,4,1,-.005)
   }else if(na){
     popEighties(s,.522,1.471,.307)
     const turn=map(p,.321,.579,.386,.461,-.026,.015)
     relief('Marco de posición',ink,8,3,turn,fore,.02,-.011)
     insert('Intermitente',amber,turn,fore,.713,.946,.131,.883,.028,5,2,.013)
     const fixed=insert('Luz baja',lamp,turn,fore,.061,.676,.157,.843,.029,7,2,.014)
     Object.assign(fixed.userData,{circuit:'fixed',dipped:true})
     light(fixed,s,.69)
     oval('Repetidor de aleta',amber,side,axis,.721,.528,.041,.019,.016,5,.006,body,-.009)
   }else{
     const pocket=(u,v,d)=>{
       const t=2*v-1
       return deck(.317+.457*u-.036*u*t,1.996-.243*u*u+t*(.046+.085*sin(PI*u)**.72),d)
     }
     relief('Caja de faro',ink,17,5,pocket,up,.012,-.009)
     insert('Reflector de cruce',metal,pocket,up,.044,.953,.093,.911,.019,15,5,.008)
     for(let j=0;j<2;j++){
       const x=.193+.337*j
       oval('Cazoleta',frame,pocket,up,x,.497,.144,.336,.024,7,.004,body,.013)
       const lens=oval('Lupa de cruce',lamp,pocket,up,x,.497,.112,.259,.03,7,.014,body,.017)
       lens.userData.projector=true
       light(lens,s,j?1:.67)
     }
     insert('Intermitente',amber,pocket,up,.749,.91,.166,.739,.024,6,3,.013)
     well('Canal de defensa',map(p,.547,.633,.256,.406,-.017),fore,.018,frame)
     patch('Perfil de faldón',ink,side,axis,-.817,.885,.243,.26,.009,16,1)
   }
   const y=na?.562:hako?.664:kaze?.596:.593
   if(na){
     oval('Caja de piloto',ink,q,aft,.452,y,.164,.079,.018,8,.002,body,-.012)
     oval('Tulipa',ruby,q,aft,.452,y,.152,.071,.024,8,.007,body,.011)
     oval('Freno',tail,q,aft,.505,y,.066,.059,.033,7,.01,body,.021)
     oval('Marcha atrás',white,q,aft,.374,y,.052,.039,.033,7,.007,body,.021)
     ring('Cerco de piloto',guide,q,aft,.505,y,.071,.063,.036,.177,23)
   }else{
     const at=map(q,sen?.286:hako?.289:.266,sen?.673:hako?.676:.66,y-(sen?.079:.083),y+(sen?.079:.083),sen?-.043:.005,sen?-.017:.002)
     relief('Marco de piloto',hako?metal:frame,12,4,at,aft,.018,-.013,ink)
     insert('Tulipa',ruby,at,aft,.033,.967,.083,.923,.025,12,4,.012)
     if(sen){
       for(let j=0;j<2;j++){
         const x=.288+.412*j
         oval(j?'Freno':'Posición',j?tail:guide,at,aft,x,.502,.158,.303,.034,6,.011,body,.014)
         ring('Aro de piloto',guide,at,aft,x,.502,.179,.364,.037,.151,19)
       }
     }else{
       insert('Freno',tail,at,aft,.257,.906,.166,.536,.033,9,2,.021)
       insert('Marcha atrás',white,at,aft,.089,.219,.157,.811,.033,4,3,.021)
       insert('Intermitente posterior',amber,at,aft,.274,.894,.604,.827,.034,9,1,.021)
       if(hako)patch('Separador de piloto',metal,at,aft,.55,.604,.071,.924,.041,2,3)
     }
   }
   stops.push(q(.513,y-.012,.044))
   outlet(s*o.outletX,o.outletY,.046)
 }
 highStop(na?.639:hako?.759:kaze?.699:.681)
}
