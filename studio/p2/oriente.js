// P23. Four different glasshouses above a twin-motor electric platform.
export function asiaCars(model){
 const common={street:'suv',asia:true,poster:true,doors:4,round:true,spokes:5,bank:[0,1],electric:true,blackTop:true,outletX:.551,outletY:.292}
 model('jade-y','Jade Y7 Max','Crossover eléctrico deportivo','087565 f2ca50 2c3042 d2caac','JY7508',
  [-2.4995,2.4995,1.6,.393,.281,.849,.174],[-1.491,1.509],
  [[-2.4995,.81,.994,.962],[-2.347,.937,1.06,1.071],[-2.069,.982,1.078,1.145],[-1.491,.998,1.083,1.228],[-1.037,.961,1.053,1.132],[-.536,.919,1.01,1.063],[.413,.919,.981,1.037],[.936,.962,.972,1.088],[1.502,.995,.961,1.16],[1.942,.961,.928,1.094],[2.291,.902,.831,.962],[2.4995,.778,.737,.832]],
  [-2.211,1.093,.84,-1.233,.298,.666,.076,.082],
  {...common,description:'Verde jade, capó alargado, faros perforados, aletas envolventes y pilotos en herradura.',
   cladding:.064,arc:.084,post:.579,plateY:.587,tip:[.119,.128],bend:[.243,.159,.268,.148]})
 model('zeta-7x','Zeta 7X','SUV eléctrico de altas prestaciones','db7130 141a23 3f424c d5dcef','ZX7475',
  [-2.3935,2.3935,1.65,.384,.268,.831,.181],[-1.414,1.486],
  [[-2.3935,.809,1.059,1.05],[-2.242,.914,1.123,1.116],[-1.867,.948,1.136,1.155],[-1.414,.965,1.139,1.204],[-.913,.927,1.109,1.136],[-.412,.907,1.065,1.081],[.381,.907,1.042,1.075],[1.048,.946,1.02,1.112],[1.478,.961,1.01,1.16],[1.916,.936,.974,1.092],[2.208,.884,.903,.984],[2.3935,.818,.842,.917]],
  [-2.221,1.245,.846,-1.448,.455,.687,.067,.061],
  {...common,description:'Cobre con techo flotante, visera frontal de cristal negro y dobles módulos ópticos verticales.',
   cladding:.05,arc:.069,post:.593,plateY:.623,spokes:10,tip:[.138,.131],bend:[.217,.122,.213,.092]})
 model('neyo-el','Neyo EL8','Gran SUV de seis plazas','9ba6bb 242433 37333e bccbd9','EL8480',
  [-2.5495,2.5495,1.75,.405,.28,.851,.188],[-1.502,1.568],
  [[-2.5495,.857,1.092,1.093],[-2.386,.937,1.163,1.182],[-1.942,.971,1.191,1.203],[-1.498,.9945,1.194,1.235],[-.978,.969,1.175,1.187],[-.423,.946,1.139,1.153],[.424,.946,1.111,1.129],[1.039,.972,1.097,1.152],[1.572,.994,1.079,1.201],[2.031,.972,1.033,1.122],[2.34,.925,.968,1.035],[2.5495,.844,.902,.967]],
  [-2.462,1.262,.886,-1.938,.497,.759,.057,.064],
  {...common,description:'Perfil largo de tres filas, montantes oscuros, sensores en el techo y luz posterior continua.',
   cladding:.058,arc:.046,post:.607,plateY:.681,tip:[.093,.117],bend:[.176,.103,.126,.063]})
 model('avatar-11','Avara 11','SUV cupé de doble motor','655281 211d26 babac6 eeaf74','AVA425',
  [-2.44,2.44,1.601,.396,.283,.853,.171],[-1.476,1.499],
  [[-2.44,.837,1.01,1.004],[-2.282,.928,1.11,1.102],[-1.986,.962,1.133,1.161],[-1.478,.985,1.141,1.227],[-1.051,.951,1.074,1.132],[-.562,.915,1.039,1.072],[.391,.917,1.008,1.042],[.939,.949,.997,1.075],[1.503,.979,.963,1.124],[1.891,.961,.941,1.067],[2.26,.917,.883,.971],[2.44,.81,.812,.871]],
  [-2.047,1.141,.833,-1.375,.284,.671,.089,.083],
  {...common,description:'Violeta satinado, cejas en arco y faros verticales, luneta recortada y alerón en el portón.',
   arc:.096,post:.561,plateY:.532,spokes:10,tip:[.127,.109],bend:[.232,.137,.239,.128]})
}

const {cos,sin,exp,min,max,PI,abs}=Math
const ease=x=>{const s=min(1,max(0,x));return s*s*(3-2*s)}
const bump=x=>exp(-x*x)
export function asiaHeight(o,z,t,y,f){
 const jade=o.id==='jade-y',el=o.id==='neyo-el',av=o.id==='avatar-11'
 const r=ease((z-o.cabin.low[1]+.07)/(o.nose-o.cabin.low[1]+.08))
 const saddle=y+(f-y)*ease((t-(jade?.29:av?.371:.421))/(jade?.583:av?.517:.461))
 const k=(jade?.325:el?.466:av?.342:.511)+(1-r)*(jade?.287:el?.145:av?.239:.163)
 const contour=jade?.033*bump((t-k)/.106)-.021*bump((t-k+.111)/.105)+.019*bump(t/.327)
   :el?.017*bump((t-k)/.062)-.012*bump((t-k-.074)/.079)
   :av?.031*bump((t-k)/.116)-.014*bump((t-k-.114)/.095)
   :.023*bump((t-k)/.071)-.015*bump((t-k+.091)/.082)
 return saddle-.013*t*t-.057*t**12+contour*sin(PI*r)**2*(1-t**6)
}
export function asiaGlass(o,pane,frame,glass,surface,flank,s,metal){
 const jade=o.id==='jade-y',el=o.id==='neyo-el',av=o.id==='avatar-11'
 const start=jade?.115:el?.034:av?.125:.068,h=jade?.323:el?.161:av?.39:.211
 const w=jade?.189:el?.068:av?.174:.139,post=o.post
 const edge=(u,t)=>[start+w*t*t+(1-start-w*t*t)*u,.14+(h-.14)*(1-u)**3*(1-t)+t*(.752-(el?.033:.108)*(1-u)**5-.1*u**6)]
 surface('Marco de cabina',frame,20,10,(u,t)=>{
   const [x,y]=edge(u,t)
   return flank(x-.031*(1-u)-.05*u*t,y+.04*(2*t-1),.007)
 },[s,0,0])
 for(const j of [0,1,2]){
   surface('Ventanilla',glass,j===0?6:11,8,(u,t)=>{
     const x0=start+w*t*t,x1=start+(el?.201:.177)+.044*t,x2=post+.029*t,x3=.935-.078*t-.067*t**6
     const a=[x0,x1+.012,x2+.029][j],b=[x1,x2,x3][j]
     const x=a+(b-a)*u
     const [,y]=edge((x-x0)/(1-x0),t)
     return flank(x,y,.015)
   },[s,0,0])
 }
 if(el||av)surface('Moldura del arco',metal,21,1,(u,v)=>{
   const [x,y]=edge(.034+u*.814,1)
   return flank(x,y+.019+.015*v,.02)
 },[s,0,0])
}
export function asiaSpoke(o,surface,parent,m,s,x,R,i,black){
 const jade=o.id==='jade-y',el=o.id==='neyo-el',av=o.id==='avatar-11',j=i%2?1:-1
 const rail=(a,t,d=0)=>{
   const width=jade?.057+.128*t:el?.116+.223*t:av?.041+.027*t:.045+.048*t
   const shift=jade?.169*t*t:el?-.109*t:av?.057*j*(1-t)+.087*t:.094*j*(1-t)
   return [s*x*(.996+.081*t-.148*sin(PI*t)+.032*sin(PI*a)-.097*d),R*(.17+.798*t),R*((2*a-1)*width+shift)]
 }
 surface('Radio de turbina',m,3,5,rail,[s,0,0],parent)
 for(const j of [0,1])surface('Canto de pala',black,4,1,(u,v)=>rail(j,u,v),[0,0,2*j-1],parent)
 if(!av)surface('Banda de turbina',black,2,4,(u,v)=>rail(.066+(el?.647:.329)*u,.325+.565*v,-.164),[s,0,0],parent)
}

export function asiaTrim(c,a){
 const {opt:o,body,sides,paint,ink,frame,accent:A,voidM:black,metal,guide,ruby,tail,
   relief,surface,stops,cabin,back:B,nose:N,width,sidePt,mix}=c
 const {hood,front,rear,up,fore,aft,patch,insert,oval,well,highStop,ribs,map,dir,projector,diode,roofLip,spoiler}=a
 const jade=o.id==='jade-y',el=o.id==='neyo-el',av=o.id==='avatar-11',zx=o.id==='zeta-7x'
 const b=o.base
 const air=(u,v,d)=>{
   const t=2*u-1,w=el?.52:av?.616:zx?.673:.548
   return front(t*(w-(jade?.155:av?.117:.076)*v),b+.093+v*(el?.213:av?.109:zx?.165:.198)-.014*(1-t*t),d+.025*t*t)
 }
 well('Entrada de batería',air,fore,.023,frame,23,5)
 ribs(air,fore,av?2:3,.177,.837,.036)
 const edge=(u,v,d)=>front((width(N)-.019)*(2*u-1),b+.019+.049*v+.034*(2*u-1)**4,d+.02*(1-v))
 relief('Patín de batería',ink,24,2,edge,fore,.043,-.015,frame)
 if(el||zx)insert('Filo inferior',metal,edge,fore,.051,.949,.058,.439,.052,24,1,.029)
 const tray=(u,v,d)=>{
   const t=2*u-1
   return rear((width(B)-.026)*t,b+.012+v*(av?.221:el?.183:.149)+(av?.132:.085)*t**6,d)
 }
 relief('Protección trasera',frame,26,5,tray,aft,.031,-.017)
 insert('Alerón inferior',ink,tray,aft,.073,.927,.034,.653,.044,20,3,.019)
 if(jade||av)for(const j of [-2,-1,0,1,2]){
   insert('Canal de extracción',black,tray,aft,.484+.111*j,.516+.111*j,.057,.569,.077,1,3,.022)
 }
 const barY=el?.946:av?.878:jade?.824:.889
 const fascia=(x,y,d)=>rear(x,barY+y+(el?.008:av?.041:jade?.07:.017)*(x/.774)**4,d)
 const half=av?.441:jade?.475:.397
 insert('Traviesa de pilotos',ink,fascia,aft,-half,half,-.032,.03,.017,20,3,-.012)
 insert('Luz de posición',guide,fascia,aft,-half,half,-.003,.014,.023,20,1,.012)
 if(jade||av)spoiler(.677,.054,.134,B+.091,ink)
 else roofLip(el?.198:.223,.977,.031,ink)
 insert('Techo panorámico',ink,cabin.crown,up,-.903,.903,.038,.892,.011,15,12,-.007)
 if(el||jade){
   const sensor=(u,v,d)=>{
     const t=2*u-1
     return cabin.crown(t*(.162+.044*v),.817+.181*v,d+.053*(1-t**4)*v**1.5)
   }
   relief('Carenado de sensor',frame,12,6,sensor,up,.013,-.051,ink)
   insert('Cristal de sensor',black,sensor,up,.116,.884,.837,.961,.018,9,1,.009)
 }
 if(zx){
   const brow=(x,y,d)=>front(x,y+.049*(x/.819)**6,d)
   insert('Visera de ancho completo',ink,brow,fore,-.802,.802,.679,.806,.021,29,4,-.015)
   for(let i=-5;i<=5;i++){
     insert('Píxel de visera',frame,brow,fore,i*.061-.021,i*.061+.021,.74,.755,.026,1,1,.017)
   }
 }
 for(const s of sides){
   const p=dir(front,s),q=dir(fascia,s),deck=dir(hood,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   const sill=(u,v,d)=>side(mix(o.rear+o.arch+.065,o.front-o.arch-.064,u),b+.103+v*.079+.101*(1-u)**5,d)
   relief('Protector de zócalo',ink,23,2,sill,axis,.026,-.014)
   if(el||av)insert('Perfil satinado',metal,sill,axis,.037,.958,.15,.408,.033,21,1,.019)
   if(jade){
     const lamp=(u,v,d)=>{
       const t=2*u-1,k=2*v-1
       return deck(.65+.174*t*(1-.252*k*k)-.019*k,N-.211-.114*t-.154*k*(1-.603*t**4),d)
     }
     relief('Óptica esculpida',ink,16,6,lamp,up,.015,-.014)
     insert('Canal pasante',black,lamp,up,.104,.898,.617,.881,.022,12,2,.009)
     projector(deck,s,.632,N-.194,.045,1,.031,1.15,up)
     for(const j of [0,1])diode(lamp,s,(t,v)=>[.054+t*.872,.462+.072*v+(j?1:-1)*(.107+.271*t**.72)],.311,.025,15,up)
     diode(lamp,s,(t,v)=>[.701+.113*t,.253+.409*t+.072*v],.38,.036,7,up)
     const port=map(p,.597,.746,.305,.611,-.091,.022)
     well('Cortina de rueda',port,fore,.021,frame,6,8)
     insert('Álabe de boca',ink,port,fore,.688,.82,.119,.925,.041,2,6,.016)
     const inset=(x,y,d)=>side(.8+.205*x-.183*y,.483+.238*y+.055*x,d)
     well('Ventilación de aleta',inset,axis,.019,ink,7,3)
     insert('Pala de aleta',paint,inset,axis,.038,.989,.435,.639,.036,5,1,.011)
   }else if(zx){
     diode(p,s,(u,v)=>[.412+.341*u,.758+.033*u**5+.017*v],.448,.03,15)
     const bay=(u,v,d)=>p(.524+.264*u-.02*v,.491+.161*v+.027*u,d)
     well('Bandeja de faros',bay,fore,.018,ink,9,4)
     for(const j of [0,1]){
       const x=.548+.121*j
       insert('Módulo vertical',frame,p,fore,x,x+.091,.516+.014*j,.639+.014*j,.029,4,3,.013)
       projector(p,s,x+.043,.574+.016*j,.028,j?.618:1,.04,1.211)
     }
     const slit=(u,v,d)=>p(.707+.042*u+.032*v,.346+.132*v,d)
     well('Respiradero de rueda',slit,fore,.019,frame,3,6)
   }else if(el){
     const upper=(u,v,d)=>p(.403+.399*u+.019*v,.832+.031*u+.042*v-.009*sin(PI*u),d)
     relief('Máscara de ceja fina',ink,15,2,upper,fore,.021,-.01)
     for(const i of [0,1])diode(upper,s,(u,v)=>[.043+.465*i+.412*u,.227+.473*v],.401,.028,9)
     const pod=(u,v,d)=>p(.541+.264*u+.01*v,.334+.413*v+.041*u,d)
     well('Cortina vertical',pod,fore,.021,ink,9,8)
     for(const j of [0,1])projector(p,s,.626+.094*j,.674+.014*j,.039,j?.528:1,.033,.948)
     for(let i=0;i<3;i++)insert('Listón de esquina',frame,pod,fore,.124,.857,.124+i*.161,.173+i*.161,.039,8,1,.019)
     const rail=(u,v,d)=>cabin.crown(s*(.919+.039*v),.061+.826*u,d+.014*sin(PI*u))
     relief('Barra de equipaje',metal,18,1,rail,up,.016,-.031,frame)
   }else{
     const arc=(u,v,d)=>p(.418+.359*u+.017*v,.788+.031*v+.028*sin(PI*u)-.061*u**7,d)
     relief('Óptica de arco',frame,16,2,arc,fore,.02,-.012)
     diode(arc,s,(u,v)=>[.063+.903*u,.218+.556*v],.429,.028,19)
     const hook=(u,v,d)=>{
       const k=1-v
       return p(.729+.055*(u-.5)-.111*k**3,.369+.338*v+.029*u*k*k,d)
     }
     relief('Óptica de gancho',ink,3,14,hook,fore,.021,-.012)
     diode(hook,s,(u,v)=>[.317+.37*v,.053+.911*u],.368,.03,16)
     const bay=map(p,.489,.671,.472,.674,-.185,.023)
     well('Proyector retranqueado',bay,fore,.019,ink,8,5)
     projector(p,s,.588,.589,.045,1,.033,.866)
   }
   const end=(u,v,d)=>{
     const t=u*2-1
     return q((av?.427:.381)+u*(av?.344:.392),(.5-v)*(el?.083:av?.063:.119)*(1-.42*t**4)-(zx?.023:0)*u,d)
   }
   if(jade){
     const loop=(u,v,d)=>{
       const k=PI*(.516-u*.936)
       return q(.447+.301*cos(k)*(.784+.216*v),-.059+.071*sin(k)*(.577+.423*v),d)
     }
     relief('Codo de piloto',ink,24,3,loop,aft,.034,-.009)
     insert('Tulipa de piloto',ruby,loop,aft,.012,.976,.079,.921,.041,24,2,.018)
     insert('Freno',tail,loop,aft,.029,.928,.202,.781,.047,24,1,.024)
     stops.push(loop(.39,.592,.052))
   }else{
     relief('Marco de piloto',frame,16,4,end,aft,.025,-.009)
     insert('Tulipa de piloto',ruby,end,aft,.036,.954,.103,.917,.031,15,3,.018)
     insert('Freno',tail,end,aft,.043,.934,.298,.557,.038,16,1,.017)
     if(zx)for(let i=0;i<6;i++)insert('Segmento de piloto',guide,end,aft,.067+.144*i,.172+.144*i,.597,.779,.039,2,1,.023)
     stops.push(end(.64,.436,.045))
   }
   insert('Catadióptrico',ruby,dir(rear,s),aft,.536,.727,b+.283,b+.306,.028,8,1,-.01)
 }
 highStop(el?1.051:av?.967:jade?.931:.996)
}
