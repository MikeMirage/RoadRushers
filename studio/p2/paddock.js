// P24. Axles, monocoques and diffuser exits in body coordinates (metres).
export function paddockCars(model){
 const formula={street:'paddock',formula:true,open:true,poster:true,mid:true,plateY:.286,outletY:.452,outletX:.127,tip:[.018,.042],arc:0,spokes:8}
 model('flecha88','Flecha 88','Monoplaza turbo','f6eee5 ff4022 27273a fbc43a','FL8806',
  [-2.197,2.197,.94,.329,.306,.912,.109],[-1.637,1.238],
  [[-2.197,.297,.551,.512],[-1.818,.298,.58,.557],[-1.634,.304,.585,.568],[-1.189,.394,.569,.484],[-.983,.391,.581,.501],[-.796,.371,.593,.544],[-.278,.347,.606,.572],[.394,.353,.642,.601],[.607,.342,.651,.599],[.681,.334,.645,.598],[1.035,.282,.596,.538],[1.25,.271,.561,.512],[1.597,.237,.504,.447],[1.92,.199,.412,.369],[2.197,.174,.312,.272]],
  [-.308,.464,.31,-.312,.398,.216,.021,.014],
  {...formula,description:'V6 turbo, morro bajo de una sola pieza, pontones rectos y alerón trasero de doble plano.',
   bank:[6,1],rearAxle:.835,rearWidth:.451,rearRadius:.332,rearArch:.367,spokes:6})
 model('corsa04','Corsa 04','Monoplaza V10','c81525 f4eddf 33313d fcbb39','CR0410',
  [-2.2725,2.2725,.959,.331,.292,.748,.116],[-1.758,1.292],
  [[-2.2725,.289,.541,.501],[-1.918,.281,.593,.559],[-1.742,.285,.601,.568],[-1.369,.315,.619,.492],[-1.146,.314,.637,.467],[-.844,.333,.647,.509],[-.427,.351,.682,.617],[.052,.372,.696,.655],[.441,.359,.71,.646],[.589,.338,.704,.632],[.918,.292,.665,.601],[1.277,.256,.607,.545],[1.667,.218,.564,.505],[2.025,.159,.526,.469],[2.2725,.143,.464,.421]],
  [-.321,.503,.308,-.319,.399,.221,.019,.013],
  {...formula,description:'V10 atmosférico, nariz suspendida, tomas altas y pontones en cintura de avispa.',
   bank:[10,1],rearAxle:.716,rearWidth:.36,rearRadius:.334,rearArch:.369,spokes:10})
 const closed={street:'paddock',poster:true,mid:true,round:true,doors:2,plateY:.306,spokes:8}
 model('kurz17','Kurz 17','Prototipo de cola corta','f3eaca d9172e 282738 c09643','K17120',
  [-2.06,2.06,.94,.307,.292,.782,.112],[-1.12,1.18],
  [[-2.06,.925,.686,.729],[-1.821,.974,.678,.741],[-1.412,.983,.635,.759],[-1.118,.99,.599,.778],[-.678,.966,.581,.705],[-.326,.927,.534,.615],[.276,.928,.478,.621],[.761,.965,.464,.706],[1.164,.978,.457,.787],[1.553,.965,.413,.711],[1.837,.901,.389,.589],[2.06,.762,.294,.392]],
  [-1.43,1.242,.552,-.609,.547,.385,.049,.077],
  {...closed,description:'Doce cilindros opuestos, cúpula adelantada, grandes faros carenados, turbina central y dos aletas de cola.',
   arc:.116,bank:[12,1],rearWidth:.386,rearAxle:.792,rearRadius:.319,rearArch:.354,spokes:5,outletX:.258,outletY:.515,tip:[.048,.131],bend:[.28,.159,.203,.136]})
 // The axle split of the LMH is estimated from the side elevation.
 model('marano49','Marano 49H','Prototipo híbrido de resistencia','c41022 ffc022 252637 ffc641','MH4906',
  [-2.55,2.55,1.055,.337,.319,.838,.12],[-1.53,1.56],
  [[-2.55,.931,.631,.717],[-2.317,.974,.672,.789],[-1.961,.987,.701,.839],[-1.519,1,.663,.881],[-1.03,.963,.621,.796],[-.742,.947,.571,.691],[.443,.941,.482,.626],[.876,.979,.461,.757],[1.561,.997,.532,.893],[1.955,.978,.483,.808],[2.289,.927,.412,.661],[2.55,.836,.281,.493]],
  [-1.572,1.348,.528,-.735,.411,.402,.073,.079],
  {...closed,description:'V6 biturbo híbrido con aleta central, canales sobre las ruedas delanteras y ala trasera suspendida.',
   arc:.152,bank:[6,1],blackTop:true,rearWidth:.331,spokes:10,outletX:.387,outletY:.472,tip:[.087,.096],bend:[.266,.174,.259,.133]})
}

const {abs,min,max,cos,sin,PI,exp}=Math
const ease=t=>{const x=max(0,min(t,1));return x*x*(3-2*x)}
const bump=t=>exp(-t*t)
export function paddockHeight(o,z,t,y,f){
 const a=min(1,t)
 if(o.formula){
   const pods=ease((z+1.23)/.41)*ease((.746-z)/.19)
   // The cockpit fairing is narrow even at the widest section of the sidepods.
   const edge=.613-.25*pods
   return y+(f-y)*ease((a-edge)/(.951-edge))-.014*a**6
 }
 const classic=o.id==='kurz17',k=ease((z-.537)/1.442)
 const w=classic?.546:.438
 return y+(f-y)*ease((a-w)/(.864-w))-.046*a**9
   +k*(classic?.026*bump((a-.753)/.136):-.055*bump((a-.526)/.129)+.024*bump((a-.813)/.123))
   +.012*bump(a/.195)
}
export function paddockGlass(o,pane,frame,glass,surface,flank,s){
 const k=o.id==='kurz17'
 const port=(u,v,d)=>{
   const x=(k?.198:.236)+.171*v,right=.938-.195*v*v
   return flank(x+(right-x)*u,.195+v*.677+.091*(1-u)**3*(1-v)-.068*u**6*v,d)
 }
 surface('Junta de cúpula',frame,18,9,(u,v)=>port(u,v,.008),[s,0,0])
 surface('Ventanilla',glass,18,9,(u,v)=>port(.027+.943*u,.058+.872*v,.016),[s,0,0])
 surface('Falleba de ventanilla',frame,1,6,(u,v)=>port(.364+.021*u,.039+.904*v,.022),[s,0,0])
}
export function paddockSpoke(o,surface,parent,m,s,face,R,i,ink){
 const rad=o.id==='kurz17'?.145:o.id==='flecha88'?.092:.057
 const point=(u,v,d=0)=>[s*face*(.992-.218*sin(PI*v)+.044*v-.104*d),R*(.157+.806*v),R*(2*u-1)*(rad+.036*(1-v))]
 surface('Radio de magnesio',m,2,5,point,[s,0,0],parent)
 for(const h of [0,1])surface('Flanco del radio',ink,5,1,(u,v)=>point(h,u,v),[0,0,h?1:-1],parent)
}
// Closed cambered blade, with a rounded leading edge and a thin trailing lip.
function foil(c,parent,mat,half,chord,y,z,rake,sweep=0,drop=0){
 const {surface}=c
 const section=(u,v,h)=>{
   const x=u*2-1,p=x*x
   return [x*half,y+drop*p+rake*(1-v)+h*(.008+.016*sin(PI*v))-.017*sin(PI*v),z+chord*(v-.5)-p*sweep]
 }
 for(const h of [-1,1]){
   surface('Perfil aerodinámico',mat,18,6,(u,v)=>section(u,v,h),[0,h,0],parent)
   surface('Borde del plano',mat,18,1,(u,v)=>section(u,h===1?1:0,2*v-1),[0,0,h],parent)
   surface('Cierre del plano',mat,6,1,(u,v)=>section(h===1?1:0,u,2*v-1),[h,0,0],parent)
 }
}
function helmet(c,y,z){
 const {surface,ink,accent,frame,visor,white,metal,box,bar,body}=c
 const map=(u,v,d)=>{
   const a=2*PI*(u-.5),e=(v-.5)*PI*.971,k=cos(e)
   return [(.15+d)*sin(a)*k,y+(.166+d)*sin(e),z+(.176+d)*cos(a)*k+.012*max(0,-sin(e))]
 }
 const shell=(name,m,start,end,x0,x1,offset)=>surface(name,m,24,7,(u,v)=>map(x0+(x1-x0)*u,start+(end-start)*v,offset),null)
 shell('Casco integral',white,0,1,0,1,0)
 shell('Franja de casco',accent,.604,.723,0,1,.004)
 shell('Junta de visera',ink,.328,.609,.266,.734,.007)
 shell('Visera de casco',visor,.351,.575,.289,.711,.011)
 shell('Reflejo de visera',metal,.528,.549,.371,.634,.016)
 for(const s of [-1,1]){
   bar('Pivote de visera',frame,[s*.133,y-.016,z+.048],[s*.162,y-.016,z+.048],.026,body,10)
   box('Hombrera',ink,s*.176,y-.173,z,.112,.138,.256,.052)
 }
}
function single(c,a){
 const {opt:o,body,paint,ink,frame,accent:A,metal,glass,tail,guide,voidM:black,white,sides,
   box,bar,relief,surface,detachable,stops,top,sidePt,nose:N,back:B,width,mix}=c
 const {hood,front,rear,fore,aft,up,insert,patch,dir,oval,well,highStop,outlet,projector}=a
 const old=o.id==='flecha88',cap=old?.867:.959,rad=old?.719:.624,z=old?.614:.423
 const frontWing=detachable('Ala delantera',0,old?.149:.131,N-.177)
 const rearWing=detachable('Alerón',0,cap-.119,B+.156)
 foil(c,frontWing,old?A:paint,old?.888:.714,old?.292:.359,0,0,.074,.043,old?.002:.071)
 foil(c,frontWing,old?white:A,old?.861:.673,.129,.084,-.128,.052,.043,old?0:.072)
 foil(c,rearWing,ink,old?.51:.496,.248,-.08,0,.124)
 foil(c,rearWing,old?paint:A,old?.51:.496,.142,.051,-.069,.112)
 const height=old?.799:.864
 box('Asiento moldeado',ink,0,.446,.028,.488,.124,.72,.038)
 box('Respaldo de carbono',frame,0,height-.207,-.233,.457,.335,.119,.041,body,-.232)
 helmet(c,height-.038,-.061)
 // Low wind deflector with a separate printable visor along the cockpit lip.
 const screen=(t,v,d)=>{
   const x=t*(.269-.019*v),z=.493-.115*t*t-.062*v
   return [x,hood(x,z)[1]-.021+(.117-.031*t*t)*v,z+d]
 }
 patch('Parabrisas',glass,screen,fore,-1,1,0,1,0,18,5)
 if(c.solar)patch('Banda solar',c.visor,screen,fore,-.949,.949,.53,.948,.008,22,4)
 for(const j of sides){
   const [x,y,z]=screen(j,1,0)
   bar('Borde del deflector',ink,screen(j,0,0),[x,y,z],.009)
 }
 bar('Columna de dirección',frame,[0,.439,.427],[0,.603,.212],.029)
 box('Volante de competición',ink,0,.622,.201,.303,.129,.059,.021,body,.269)
 box('Cuadro de luces',metal,0,.679,.221,.168,.032,.03,.008)
 const trunk=(u,v,d)=>{
   const t=u*2-1,at=-.295-v*(old?1.069:1.423),w=old?.189:.217
   const x=t*w*(1-.598*v),y=top(at,abs(x/width(at)))
   return [x,y-.042+(.047+(old?.176:.326)*(1-v)**1.52)*(1-.9*t**4)+d,at]
 }
 relief('Cofia del motor',paint,16,20,trunk,up,.019,-.051,paint)
 if(old){
   for(const s of sides)bar('Arco de seguridad',ink,[s*.102,.597,-.317],[s*.072,.919,-.398],.021)
   bar('Corona de seguridad',ink,[-.079,.919,-.398],[.079,.919,-.398],.021)
   insert('Banda sobre el capó',A,trunk,up,.279,.721,.112,.959,.025,8,15,.012)
 }else{
   const scoop=(x,y,d)=>[x,.846+y,-.282+d-.094*y]
   oval('Toma de admisión',ink,scoop,fore,0,0,.125,.106,.024,9,.004,body,-.064)
   oval('Boca de admisión',black,scoop,fore,0,.001,.097,.08,.032,7,.003,body,.013)
   box('Cámara superior',frame,0,.977,-.367,.241,.035,.051,.011)
 }
 const low=old?.146:.165
 for(const s of sides){
   const face=[s,0,0],q=dir(rear,s),deck=dir(hood,s),side=(x,y,d)=>sidePt(x,y,s,d)
   const x=old?.874:.705
   box('Deriva delantera',paint,s*x,.091,-.032,.025,.246,.402,.009,frontWing)
   box('Deriva de cola',paint,s*(old?.503:.487),-.033,.006,.033,.443,.369,.011,rearWing)
   box('Filete de deriva',A,s*(old?.521:.505),-.041,.006,.009,.051,.335,.003,rearWing)
   bar('Pilar del ala',ink,[s*.123,.488-cap+.119,.188],[s*.137,-.019,.044],.031,rearWing)
   const upright=(u,v,d)=>[s*(.102+d),mix(low,.358,v),N-.285+.17*u+.066*v]
   relief('Anclaje de bigote',ink,3,1,upright,face,.016,-.014)
   const pod=(u,v,d)=>{
     const sweep=old?.699+.099*v:.391+.301*ease((v-.127)/.616)
     const half=old?sweep-.318:sweep-.284
     const x=.267+(.034+half)*u,top=old?.484-.06*(1-v)**6:.579-.246*(1-v)**2-.031*u**4
     return [s*x,top+d,-1.127+(z+1.157)*v+.014*u*u]
   }
   const skirt=(u,v,d)=>{
     const [x,y,t]=pod(1,u,0)
     return [x+s*(d-(old?.009:.091)*(1-v)**3),mix(.121,y,v),t]
   }
   surface('Cubierta de pontón',paint,7,18,(u,v)=>pod(u,v,0),up)
   surface('Pared de pontón',paint,18,5,(u,v)=>skirt(u,v,0),face)
   for(const h of [0,1])surface('Mamparo de pontón',paint,7,5,(u,v)=>{
     const [x,y,t]=pod(u,h,0)
     return [x-s*(old?.009:.091)*(1-v)**3*u,mix(.121,y,v),t]
   },[0,0,h?1:-1])
   box('Fondo plano',ink,s*(old?.484:.42),.108,-.232,old?.584:.546,.058,old?1.831:1.592,.017)
   const sidebox=(u,v,d)=>[s*(rad-.344+.305*u),.231+.183*v,z+.049*(1-u)+d]
   relief('Conducto de pontón',paint,8,4,sidebox,fore,.056,-.092,paint)
   insert('Boca de radiador',ink,sidebox,fore,.089,.926,.092,.897,.064,6,3,.039)
   for(let i=0;i<4;i++)insert('Rejilla de radiador',frame,sidebox,fore,.154,.856,.149+i*.184,.192+i*.184,.068,6,1,.047)
   const job=(u,v,d)=>skirt(.199+.745*u,.25+.464*v+.058*u,d)
   insert('Librea del pontón',A,job,face,.012,.979,.026,.923,.012,20,3,-.014)
   if(!old){
     const vane=(u,v,d)=>[s*(.411+.164*v+.033*sin(PI*u)+d),.151+.311*v,.504+.332*u-.073*v]
     relief('Deflector lateral',paint,7,4,vane,face,.016,-.014)
     for(let i=0;i<6;i++)insert('Branquia de pontón',ink,pod,up,.23,.76,.483+.076*i,.519+.076*i,.011,6,2,-.014)
   }
   const root=hood(s*.292,.257)
   const mirror=detachable('Retrovisor',...root)
   bar('Varilla de espejo',ink,[0,-.034,0],[s*.158,.071,-.044],.012,mirror)
   box('Coquilla',paint,s*.187,.09,-.047,.161,.084,.077,.026,mirror)
   box('Espejo',glass,s*.187,.09,-.09,.134,.056,.014,.006,mirror)
   // Recessed navigation lights are a PRL addition for the night stages.
   const eye=dir(front,s),pos=old?.104:.085,y=old?.242:.354
   projector(eye,s,pos,y,.03,1,.021,.736)
   const brake=(u,v,d)=>q(.187+.061*u,.409+.056*v,d)
   relief('Piloto de lluvia',ink,3,3,brake,aft,.023,-.015)
   insert('Freno',tail,brake,aft,.141,.859,.151,.853,.031,3,3,.013)
   stops.push(brake(.5,.5,.042))
   outlet(s*.118,.46,.042)
 }
 insert('Dorsal sobre el morro',old?A:white,hood,up,-.082,.082,.757,N-.211,.011,7,18,-.007)
 highStop(.531,B-.016)
}
export function paddockTrim(c,a){
 if(c.opt.formula)return single(c,a)
 return prototypeBody(c,a)
}

function prototypeBody(c,a){
 const {opt:o,body,sides,paint,accent:A,ink,metal,frame,voidM:black,tail,ruby,guide,glass,white,
   box,bar,detachable,surface,relief,stops,sidePt,back:B,nose:N,top,width,mix}=c
 const {front,rear,hood,fore,aft,up,patch,insert,dir,oval,ring,well,highStop,outlet,ribs,projector,diode}=a
 const k=o.id==='kurz17'
 const main=detachable('Alerón',0,k?.695:1.009,B+.161)
 if(k){
   foil(c,main,paint,.883,.188,.004,0,.037,-.017,.004)
   const fan=(x,z,d)=>hood(x,z,d)
   oval('Cassette de turbina',ink,fan,up,0,-1.717,.264,.262,.021,13,.005,body,-.018)
   ring('Aro de turbina',metal,fan,up,0,-1.717,.254,.251,.029,.072,32)
   for(let i=0;i<12;i++){
     const blade=(u,v,d)=>{
       const angle=PI*(i+.547*v+.35*u)/6,r=.047+.181*v
       return fan(r*cos(angle),-1.717+r*sin(angle),d+.012*u)
     }
     relief('Álabe de turbina',metal,2,5,blade,up,.035,.016,ink)
   }
   oval('Buje de ventilador',frame,fan,up,0,-1.717,.066,.068,.057,6,.012,body,.018)
   const stripe=(u,v,d)=>{
     const z=1.24+.811*v
     return hood((u-.5)*(.307+.262*v),z,d)
   }
   relief('Flecha de morro',A,9,16,stripe,up,.008,-.002,A)
   const mouth=(u,v,d)=>front((2*u-1)*(.389-.088*(v-.5)**2),.153+.099*v,d)
   well('Toma de aceite',mouth,fore,.016,ink,17,4)
   ribs(mouth,fore,2,.221,.832,.029)
   well('Salida de radiador',a.map(hood,-.241,.241,1.454,1.646,-.044),up,.016,frame,11,6)
   for(let i=0;i<4;i++)insert('Lama de capó',ink,hood,up,-.187,.187,1.483+.038*i,1.502+.038*i,.029,11,1,.009)
   well('Celosía posterior',a.map(rear,-.776,.776,.416,.616),aft,.017,frame,26,4)
   for(let i=0;i<3;i++)insert('Listón de cola',ink,rear,aft,-.575,.575,.444+i*.058,.461+i*.058,.028,24,1,.015)
 }else{
   foil(c,main,ink,.896,.278,-.041,.007,.078,.015)
   foil(c,main,A,.899,.074,.073,-.096,.02)
   const blade=(u,v,d)=>{
     const z=B+.237+u*1.644+.306*v
     return [d,mix(hood(0,z)[1]-.031,1.009+.052*u,v),z]
   }
   relief('Aleta estabilizadora',paint,20,8,blade,[1,0,0],.019,-.019,paint)
   const port=(u,v,d)=>[.169*(2*u-1)*(1-.216*(2*v-1)**4),1.031+.106*v,-.271+d-.114*v]
   well('Admisión sobre la cúpula',port,fore,.031,A,13,4)
   box('Cofia de toma',paint,0,1.066,-.64,.329,.135,.625,.054,body,-.166)
   const bay=(u,v,d)=>front((2*u-1)*(.672-.069*v),.143+.098*v+.131*(2*u-1)**4,d)
   well('Canal de efecto suelo',bay,fore,.026,frame,26,4)
   const band=(u,v,d)=>hood((2*u-1)*(.249-.052*v),1.349+v*1.183,d)
   insert('Banda de morro',A,band,up,.34,.66,.014,.991,.009,5,20,-.004)
   const valance=a.map(rear,-.871,.871,.135,.412,.105,-.036)
   well('Boca del difusor',valance,aft,.026,ink,24,5)
   for(const s of sides)for(let i=0;i<3;i++){
     const start=.702+.098*i
     insert('Tabique de difusor',frame,valance,aft,s===1?start:.989-start,s===1?start+.011:1-start,.058,.934,.109,1,4,.017)
   }
   insert('Puente luminoso',guide,rear,aft,-.483,.483,.544,.564,.039,24,1,-.014)
 }
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   const root=hood(s*(k?.608:.646),k?.937:1.058)
   const mirror=detachable('Retrovisor',...root)
   bar('Brazo de espejo',ink,[0,-.021,0],[s*.065,k?.103:.177,-.058],.019,mirror)
   box('Cuerpo de espejo',k?paint:A,s*.069,k?.118:.186,-.066,.178,.084,.118,.034,mirror)
   box('Espejo',glass,s*.069,k?.118:.186,-.124,.139,.063,.01,.004,mirror)
   const floor=(u,v,d)=>side(mix(o.rear+o.arch+.092,o.front-o.arch-.092,u),o.base+.037+v*(k?.074:.13),d)
   relief('Patín de pontón',ink,16,2,floor,axis,.031,-.009)
   insert('Vivo de pontón',A,floor,axis,.044,.945,.573,.804,.039,16,1,.022)
   if(k){
     const nacelle=(u,v,d)=>{
       const t=u*2-1,b=2*v-1
       return deck(.678+.192*t*(1-.19*b*b)+.013*b,1.774-.068*t+.224*b*(1-.366*t**4),d)
     }
     relief('Carenado de faros',frame,18,9,nacelle,up,.019,-.016)
     insert('Cámara óptica',ink,nacelle,up,.051,.952,.042,.947,.026,16,8,.014)
     for(const i of [0,1]){
       const x=.602+.151*i,z=1.812-.052*i
       projector(deck,s,x,z,.052,i?.683:1,.041,1.306,up)
     }
     const vent=a.map(deck,.642,.879,1.029,1.382,.04)
     well('Extractor del paso de rueda',vent,up,.012,ink,7,7)
     for(let i=0;i<4;i++)insert('Lama de guardabarros',paint,vent,up,.081,.937,.144+.19*i,.226+.19*i,.029,6,2,.009)
     const edge=(u,v,d)=>[s*(.837+d),.651+v*(.184-.123*u),B+.011+.799*u]
     relief('Quilla de cola corta',paint,9,3,edge,axis,.014,-.019,paint)
     box('Escuadra del ala',ink,s*.416,-.024,.037,.044,.118,.083,.008,main)
     const inset=a.map(side,-.685,-.322,.266,.515,-.114)
     well('Entrada de aceite',inset,axis,.019,ink,7,5)
     oval('Dorsal de puerta',white,side,axis,.236,.362,.193,.166,.014,10,.002,body,-.005)
     for(const j of [0,1]){
       const x=.657+.137*j
       oval('Marco de piloto',ink,q,aft,x,.521,.071,.071,.035,8,.003,body,.012)
       oval('Tulipa de piloto',ruby,q,aft,x,.521,.061,.061,.043,7,.007,body,.027)
       oval(j?'Posición':'Freno',j?guide:tail,q,aft,x,.521,.049,.049,.055,7,.005,body,.033)
     }
     stops.push(q(.659,.52,.067))
   }else{
     const gate=(u,v,d)=>deck(.412+.261*u+.016*v,1.343+.851*v+.127*u,d)
     well('Canal de rueda',gate,up,.014,ink,8,17)
     insert('Riostra de morro',A,gate,up,.221,.367,.026,.973,.028,2,14,.004)
     const boxlamp=(u,v,d)=>deck(.694+.184*u+.034*v,2.204+.233*v-.117*u,d)
     relief('Cúpula de tres celdas',ink,11,6,boxlamp,up,.02,-.014)
     for(let i=0;i<3;i++){
       const x=.745+.053*i
       projector(deck,s,x,2.335-.042*i,.019,i?.557:1,.037,1.498,up)
     }
     diode(boxlamp,s,(x,y)=>[.08+.848*x,.219+.116*y],.431,.032,13,up)
     const cheek=a.map(p,.543,.796,.216,.351,-.057,.017)
     well('Canal de freno',cheek,fore,.024,ink,8,3)
     for(let i=0;i<2;i++)insert('Aleta de morro',frame,cheek,fore,.141,.923,.252+i*.333,.326+i*.333,.061,8,1,.011)
     const intake=(u,v,d)=>side(-.877+.774*u+.217*v,.314+.281*v-.076*u,d)
     well('Toma de pontón',intake,axis,.021,ink,14,6)
     insert('Divisor de toma',paint,intake,axis,.131,.966,.17,.39,.046,12,2,.007)
     box('Deriva lateral',paint,s*.891,-.088,.022,.032,.312,.345,.011,main)
     bar('Pilar de alerón',ink,[s*.407,-.431,.35],[s*.407,.014,-.059],.032,main)
     const lobe=(u,v,d)=>q(.423+.476*u,.481+.135*u+.126*v-.05*sin(PI*u),d)
     relief('Máscara posterior',ink,18,4,lobe,aft,.022,-.017)
     insert('Tulipa de piloto',ruby,lobe,aft,.041,.962,.191,.882,.031,18,3,.017)
     insert('Freno',tail,lobe,aft,.067,.934,.483,.695,.041,17,1,.019)
     stops.push(lobe(.627,.613,.042))
   }
   outlet(s*o.outletX,o.outletY,k?.053:.056)
 }
 highStop(k?.64:.618)
}
