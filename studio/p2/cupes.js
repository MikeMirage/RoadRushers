// P13. Centreline, fender and silhouette stations are in metres. Wheel
// centres and rear overhang are independent from the visual rake of the hood.
export function coupes(model){
 const base={street:'coupe',poster:true,round:true,doors:2}
 model('ingol','Ingol TT','Cupé de cinco cilindros','148edb f8f6de b4afac 252641','ING505',
  [-2.1005,2.1005,1.344,.335,.252,.786,.119],[-1.3075,1.1975],
  [[-2.1005,.771,.837,.825],[-1.949,.841,.925,.929],[-1.706,.883,.96,.978],[-1.311,.916,.968,1.007],[-.952,.892,.943,.959],[-.455,.849,.91,.909],[.116,.857,.891,.89],[.679,.879,.868,.893],[1.029,.909,.836,.922],[1.204,.915,.822,.945],[1.465,.908,.797,.914],[1.77,.884,.763,.836],[1.972,.839,.722,.766],[2.1005,.775,.68,.699]],
  [-1.73,.989,.785,-.897,.304,.599,.084,.056],
  {...base,description:'Bóveda azul, cinco cilindros turbo, franja blanca partida y alerón de dos montantes.',
   arc:.102,post:.367,spokes:6,bank:[5,1],plateY:.434,outletY:.231,outletX:.538,tip:[.145,.16],bend:[.211,.124,.211,.122],crease:.398})
 model('fuji','Fuji 86','Bóxer japonés','ea481c 383643 a49d94 2d2731','FUJ086',
  [-2.12,2.12,1.32,.319,.226,.765,.134],[-1.295,1.275],
  [[-2.12,.742,.87,.874],[-2.022,.807,.939,.922],[-1.832,.845,.952,.941],[-1.538,.878,.948,.945],[-1.302,.8875,.928,.973],[-.87,.858,.912,.913],[-.202,.826,.866,.853],[.458,.828,.819,.831],[.849,.855,.791,.865],[1.293,.883,.749,.913],[1.559,.881,.725,.853],[1.806,.852,.692,.773],[1.977,.807,.65,.69],[2.12,.726,.578,.589]],
  [-1.61,.886,.746,-.772,.173,.594,.055,.054],
  {...base,description:'Dos cuñas de grafito convergen en el morro naranja. Motor bóxer y seis marchas manuales.',
   arc:.068,post:.349,spokes:14,pairs:true,bank:[4,1],plateY:.513,outletY:.231,outletX:.52,tip:[.138,.189],bend:[.214,.117,.204,.121],crease:.232})
 model('azur','Azur 110','Berlineta de motor central','fff2da 2862b5 273b63 db2b41','AZR110',
  [-2.09,2.09,1.261,.324,.22,.78,.117],[-1.242,1.178],
  [[-2.09,.738,.788,.788],[-1.982,.828,.873,.872],[-1.781,.867,.914,.912],[-1.445,.892,.914,.967],[-1.238,.899,.914,.979],[-.855,.879,.886,.905],[-.441,.854,.857,.853],[.225,.845,.811,.818],[.772,.867,.778,.842],[1.147,.893,.747,.891],[1.39,.892,.719,.858],[1.673,.861,.678,.799],[1.848,.819,.633,.733],[2.012,.748,.563,.617],[2.09,.71,.511,.515]],
  [-1.69,1.045,.757,-.761,.301,.581,.069,.059],
  {...base,description:'Ligera berlineta en marfil, cuatro ópticas, techo abombado y filete tricolor desplazado.',
   mid:true,arc:.078,post:.346,spokes:10,pairs:true,bank:[4,1],plateY:.469,outletY:.237,outletX:.048,tip:[.148,.194],bend:[.212,.128,.23,.108],crease:.208})
 model('vantor','Vantor V8','Gran turismo británico','09533e ddb576 c0924d bdde42','VTR508',
  [-2.2325,2.2325,1.273,.354,.273,.821,.119],[-1.3675,1.3365],
  [[-2.2325,.84,.875,.822],[-2.143,.899,.894,.87],[-1.925,.944,.898,.914],[-1.58,.965,.925,.995],[-1.356,.971,.928,1.022],[-.933,.935,.898,.927],[-.404,.894,.864,.853],[.204,.892,.821,.823],[.781,.932,.814,.874],[1.176,.956,.802,.94],[1.398,.963,.78,.947],[1.727,.934,.742,.857],[1.948,.89,.687,.779],[2.106,.833,.601,.671],[2.2325,.76,.523,.537]],
  [-1.868,.719,.781,-.948,.093,.606,.058,.062],
  {...base,description:'Capó largo con lomo central, verde oscuro, molduras doradas y piloto continuo en la cola.',
   arc:.055,post:.332,spokes:10,bank:[8,1],plateY:.493,outletY:.219,outletX:.608,tip:[.161,.204],bend:[.227,.126,.192,.085],crease:.271})
}

const {sin,cos,PI,abs,sqrt,exp}=Math
const flare=t=>exp(-t*t)
const ease=x=>{const k=Math.max(0,Math.min(1,x));return k*k*(3-2*k)}
export function coupeHeight(o,z,t,y,f){
  const q=(z-o.cabin.low[1]+.25)/(o.nose-o.cabin.low[1]+.25)
  const k=ease(q),a=t*t
  const tt=o.id==='ingol',gt=o.id==='fuji',az=o.id==='azur'
  const blend=ease((t-(tt?.345:gt?.262:az?.233:.22))/(tt?.485:az?.55:.594))
  const roll=(tt?.024:gt?.019:az?.033:.021)*a+(tt?.051:.057)*a**5
  const base=y+(f-y)*blend-roll
  const ridge=o.crease+(1-k)*(tt?.184:gt?.285:az?.238:.245)
  const rise=tt?.016*flare((t-ridge)/.11)+.017*(1-a)
    :gt?.029*flare((t-.725)/.165)-.013*flare((t-ridge)/.126)+.017*flare(t/.256)
    :az?.033*flare(t/.197)-.016*flare((t-ridge)/.095)+.021*flare((t-.692)/.16)
    :.052*ease((ridge+.097-t)/.156)-.012*flare((t-ridge-.111)/.119)+.012*flare((t-.769)/.159)
  return base+rise*sin(PI*k)**1.24*(1-a*a)
}
export function coupeGlass(o,pane,frame,glass,surface,flank,s,metal){
  const tt=o.id==='ingol',gt=o.id==='fuji',az=o.id==='azur',b=o.post
  // The apex of the arch is over the driver. In a two-door, reserve a
  // separate return to the C pillar behind the long door.
  const low=tt?.226:gt?.308:az?.249:.367
  const tip=tt?.06:gt?.146:az?.135:.162
  const p=[[tip,low],[tip+.017,low+.125],[tip+.108,.622],[b-.012,.847],[b+.078,.939],[.692,.95],[.839,.864],[.941,.493],[.982,.099],[.632,.119],[b,.16]]
  pane(frame,p,.009)
  pane(glass,[[b+.009,.217],[b+.038,.801],[b+.107,.871],[.68,.884],[.816,.812],[.911,.478],[.957,.169],[.633,.185]],.016)
  if(!az)pane(glass,[[tip+.044,low+.042],[tip+.068,low+.154],[tip+.132,.624],[b-.003,.78],[b-.028,.225]],.016)
  if(!tt)surface('Pie de cristal',frame,1,5,(u,v)=>flank(.846+.018*u+.003*v,.159+.49*v,.021),[s,0,0])
  if(o.id==='vantor'){
    for(let i=0;i<8;i++){
      const [x,y]=p[i],[to,end]=p[i+1]
      surface('Junquillo de latón',metal,5,1,(u,v)=>flank(x+(to-x)*(.011+.978*u)+(end-y)*.026*v,y+(end-y)*(.011+.978*u)-(to-x)*.149*v,.014+.003*(i%2)),[s,0,0])
    }
  }
}
export function coupeTrim(c,a){
 const {opt:o,body,sides,paint,ink,accent:A,frame,voidM:black,metal,white,amber,rotor,guide,ruby,lamp,tail,red,
   box,bar,surface,relief,detachable,light,stops,cabin,back:B,nose:N,top,mix,width,sidePt}=c
 const {D,hood,front,rear,up,fore,aft,patch,span,insert,oval,ring,well,seam,highStop,outlet,ribs,map,dir,projector,diode,spoiler}=a
 const tt=o.id==='ingol',gt=o.id==='fuji',az=o.id==='azur',v8=o.id==='vantor'
 const start=o.cabin.low[1],base=o.base
 const under=(u,v,d)=>front(width(N)*.981*(2*u-1),base+.054*v+.013*(2*u-1)**2,d)
 relief('Labio inferior',az?paint:ink,26,1,under,fore,.071,-.019,frame)
 patch('Remate frontal',tt?metal:v8?D:gt?paint:frame,under,fore,.203,.797,.142,.495,.075,15,1)
 if(tt){
   const opening=(u,v,d)=>front((2*u-1)*(.38+.049*sin(PI*v)-.037*v**6),.207+.423*v+.022*(2*u-1)**2,d)
   well('Cerco hexagonal',opening,fore,.017,rotor,22,7)
   for(let i=0;i<7;i++){
     const h=.106+.117*i
     const honey=(u,v,d)=>opening(.078+.844*u,h+.026*(1-cos(PI*(24*u+i)))+.013*v,d)
     patch('Celosía hexagonal',frame,honey,fore,0,1,0,1,.025,48,1)
   }
   const flash=(u,v,d)=>hood(.249+.109*v+.146*u,mix(N-.074,start-.023,v),d)
   for(const [i,j] of [[0,.496],[.556,1]])patch('Rayo de capó',A,flash,up,0,1,i,j,.01,4,11)
   spoiler(.739,.163,.244,B+.26,ink)
 }else if(gt){
   const mouth=(u,v,d)=>front((2*u-1)*(.465-.107*v+.044*sin(PI*v)),.209+.278*v+.009*(2*u-1)**2,d)
   well('Admisión en trapecio',mouth,fore,.023,ink,21,5)
   ribs(mouth,fore,4,.126,.907,.029)
   patch('Techo de carbono',ink,cabin.crown,up,-1,1,0,1,.009,24,17)
   for(const s of sides){
     const stripe=(u,v,d)=>hood(s*(.019+.036*v+(.041+.112*v)*u),mix(N-.082,start-.008,v),d)
     patch('Cuña de grafito',A,stripe,up,0,1,0,1,.009,6,27)
     patch('Cuña de techo',A,cabin.crown,up,s*.081,s*.318,.004,.995,.016,6,16)
     patch('Franja de maletero',ink,hood,up,s*.051,s*.185,B,o.cabin.low[0],.007,4,10)
   }
   spoiler(.727,.087,.241,B+.109,paint)
 }else if(az){
   // The stripe follows the changing width of the cream body at both screens.
   for(const [i,m] of [[0,A],[1,white],[2,D]]){
     const t=.143+.054*i
     patch('Cinta tricolor',m,hood,up,t,t+.052,N-.072,start-.014,.009,2,24)
     patch('Cinta de techo',m,cabin.crown,up,t/.581,(t+.052)/.581,0,1,.009,2,18)
     patch('Cinta trasera',m,hood,up,t,t+.052,B+.022,o.cabin.low[0],.008,2,11)
   }
   const intake=(u,v,d)=>front((2*u-1)*(.48-.067*v),.172+.164*v+.028*cos((u-.5)*PI),d)
   well('Boca de refrigeración',intake,fore,.024,ink,24,5)
   ribs(intake,fore,2,.221,.791,.03)
 }else{
   // Raised centre and rolled cheeks, distinct from the lower intake of
   // the Japanese flat four. The splitter and returns follow the same rail.
   const mouth=(u,v,d)=>{
     const t=2*u-1
     return front(t*(.632-.088*v+.043*sin(PI*v)),.162+.277*v+.052*(1-t*t)-.049*t**4*v,d)
   }
   well('Boca de gran turismo',mouth,fore,.023,ink,24,5)
   ribs(mouth,fore,5,.06,.956,.031)
   patch('Vivo de calandra',A,mouth,fore,.079,.921,.867,.911,.035,20,1)
   oval('Escudo de capó',A,hood,up,0,N-.143,.073,.027,.012,6,.003,body,-.007)
 }

for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),side=(z,y,d)=>sidePt(z,y,s,d),axis=[s,0,0]
   const deck=(x,z,d)=>hood(s*x,z,d)
   if(tt){
     const lens=(u,v,d)=>p(.443+.307*u+.033*(v-.5),.566+.061*u+.147*(v-.5)*(1-.204*u-.086*(2*u-1)**6),d)
     relief('Faro de arista',frame,14,4,lens,fore,.018,-.007)
     patch('Cámara oscura',black,lens,fore,.035,.966,.057,.947,.023,13,4)
     for(const [i,x] of [[0,.513],[1,.658]])projector(p,s,x,.592+i*.023,i?.034:.038,i?.41:1,.032)
     diode(lens,s,(u,v)=>[.066+.881*u,.094+.103*v+.562*u**9],.42,.041)
     diode(lens,s,(u,v)=>[.411+.054*v+.073*u,.216+.556*u],.301,.043,6)
     patch('Testigo ámbar',amber,lens,fore,.771,.917,.782,.871,.037,5,1)
     const inlet=(u,v,d)=>p(.472+.251*u+.041*(1-u)*v,.172+.181*v+.052*u*v,d)
     well('Paso de freno',inlet,fore,.018,ink,11,3)
     insert('Canal de esquina',paint,inlet,fore,.819,.925,.06,.962,.053,2,3,.003)
     ribs(inlet,fore,2,.165,.875,.027)
     if(s>0)oval('Tapón de depósito',rotor,side,axis,-1.045,.823,.092,.092,.011,7,.003,body,-.008)
     if(s>0)ring('Aro de depósito',metal,side,axis,-1.045,.823,.086,.086,.015,.139,22)
   }else{
     // Projector centres are specified in metres on the bonnet. Separate
     // the optical axes from the changing planform of the lamp cutline.
     const pt=(u,v,d)=>{
       const t=2*u-1,h=2*v-1
       if(gt)return deck(.617+.153*t*sqrt(1-.396*h*h)+.016*h,N-.252-.077*t-.169*h*sqrt(1-.621*t*t),d)
       if(az)return deck(.595+.132*t*sqrt(1-.481*h*h)+.01*h,N-.265-.175*h*sqrt(1-.477*t*t)-.058*t,d)
       return deck(.626+.174*t*(1-.138*h**4)+.022*h,N-.253-.034*t-.103*h*(1-.32*t**4),d)
     }
     relief('Cubierta del faro',frame,16,7,pt,up,.008,-.015,ink)
     patch('Recinto del faro',black,pt,up,.031,.967,.042,.951,.0115,15,6)
     if(gt){
       projector(deck,s,.668,N-.281,.044,1,.016,1.301,up)
       projector(deck,s,.558,N-.221,.031,.43,.015,1.241,up)
       diode(pt,s,(u,v)=>[.081+.823*u,.096+.099*v+.44*u**10+.025*sin(PI*u)],.36,.029,20,up)
       patch('Punta ámbar',amber,pt,up,.758,.891,.723,.868,.019,4,2)
       const inlet=(u,v,d)=>p(.497+.179*u+.078*v*(1-u),.196+.284*v*(.853+.147*u)+.01*u,d)
       well('Triángulo de freno',inlet,fore,.023,ink,9,6)
       insert('Intermitente de parachoques',white,inlet,fore,.148,.926,.64,.81,.034,7,1,.017)
       projector(p,s,.601,.274,.036,.188,.032)
       const vent=(u,v,d)=>side(.467+.374*u,.759+.067*u-.079*v*(.5+.5*u),d)
       relief('Branquia de aleta',frame,9,3,vent,axis,.014,-.011)
       patch('Ribete lateral',metal,vent,axis,.106,.943,.261,.389,.02,7,1)
     }else if(az){
       projector(deck,s,.594,N-.264,.062,1,.016,1.31,up)
       diode(deck,s,(u,v)=>[.594-(.088+.011*v)*cos(PI*u),N-.264+(.116+.013*v)*sin(PI*u)],.38,.024,24,up)
       // Circular inner driving lights sit lower and face directly down the road.
       oval('Faro de largo alcance',paint,p,fore,.303,.459,.119,.107,.023,8,.006,body,-.015)
       projector(p,s,.303,.459,.071,.48,.037)
       const vent=(u,v,d)=>p(.505+.097*u+.048*v*(1-u),.205+.227*v+.052*u*(1-v),d)
       well('Cortina de aire',vent,fore,.017,frame,6,6)
       const scallop=(u,v,d)=>{
         const z=mix(-.831,.702,u)
         return side(z,.417+.273*u+(.246-.215*u)*v+.057*sin(PI*u),d)
       }
       seam('Nervio bajo',frame,side,axis,[[-.815,.427],[-.627,.503],[.293,.653],[.638,.709]],.015,.006)
       patch('Arista esculpida',paint,scallop,axis,.12,.985,.096,.167,.011,19,1)
     }else{
       for(const [x,z,r,m] of [[.574,.232,.028,.44],[.685,.265,.031,1]]){
         projector(deck,s,x,N-z,r,m,.015,1.354,up)
       }
       diode(pt,s,(u,v)=>[.046+.895*u,.111+.088*v+.584*u**8],.334,.028,19,up)
       const vent=(u,v,d)=>side(.323+.579*u-.148*u*v,.604+.091*u+.154*v+.013*sin(PI*u),d)
       well('Respiradero lateral',vent,axis,.021,ink,13,4)
       patch('Franja de latón',A,vent,axis,.01,.909,.677,.79,.027,15,1)
       seam('Filete de puerta',A,side,axis,[[.402,.732],[-.146,.643],[-.603,.547]],.013,.016)
       seam('Filete lima',D,side,axis,[[.692,.593],[.262,.546],[-.247,.438]],.012,.013)
       seam('Talonera lima',D,side,axis,[[-.857,.263],[-.381,.213],[.819,.194]],.034,.024)
     }
   }
   // Carry the hatch perimeter down to the number-plate recess. The
   // folded edge follows the end cap and darkens the closing line in profile.
   const high=tt?.806:gt?.859:az?.755:.81
   const corner=tt?.314:gt?.367:az?.345:.359
   const shut=(x,y,d)=>q(x,y,d)
   seam('Corte de portón',frame,shut,aft,[[.545,high],[.511,high-.045],[.435,corner+.215],[.396,corner+.068],[.323,corner],[0,corner]],.005,.006)
   const z0=o.cabin.low[0]+o.cabin.rearBend[0]*.629
   seam('Junta de maletero',frame,deck,up,[[o.cabin.low[2]*.815,z0],[.588,B+.184],[.546,B+.011]],.005,.006)
   if(tt||gt){
     const lens=(u,v,d)=>{
       const t=2*u-1
       return tt?q(.31+.423*u+.037*(v-.5),.673+.023*u+.144*(v-.5)*(1-.212*t**4)-.017*sin(PI*u),d)
         :q(.291+.411*u+.017*v,.706+.029*u+.183*(v-.5)*(1-.224*t**4)+.025*sin(PI*u),d)
     }
     relief('Junta de piloto',ink,16,5,lens,aft,.014,-.016)
     insert('Vidrio de piloto',tt?ruby:frame,lens,aft,.036,.974,.076,.926,.023,14,4,.008)
     if(tt){
       for(let i=0;i<3;i++){
         const u=.082+.284*i
         insert('Freno',tail,lens,aft,u,u+.236,.471,.794,.029,5,2,.019)
         patch('Firma de posición',guide,lens,aft,u+.016,u+.214,.264,.392,.028,5,1)
       }
       patch('Luz de retroceso',white,lens,aft,.099,.323,.117,.213,.027,5,1)
       insert('Reflector de aleta',ruby,q,aft,.504,.684,.407,.436,.018,7,1,-.008)
       outlet(s*.538,o.outletY,.069,1.568)
     }else{
       oval('Cámara circular',ruby,q,aft,.57,.747,.095,.078,.031,8,.002,body,.018)
       ring('Corona de posición',guide,q,aft,.57,.747,.086,.07,.037,.207,26)
       oval('Freno',tail,q,aft,.57,.747,.055,.045,.039,6,.003,body,.027)
       insert('Intermitente de cola',amber,lens,aft,.095,.369,.424,.687,.028,6,2,.015)
       patch('Luz blanca',white,lens,aft,.148,.369,.217,.344,.028,5,1)
       outlet(s*.52,o.outletY,.074)
     }
     stops.push(lens(.656,.61,.043))
   }else if(az){
     const lens=(u,v,d)=>q(.233+.476*u+.037*v,.66+.049*u+.104*(v-.5)*(1-.173*(2*u-1)**4),d)
     relief('Piloto de flecha',ink,14,4,lens,aft,.014,-.011)
     insert('Freno',tail,lens,aft,.086,.953,.352,.734,.022,15,2,.011)
     seam('Bumerán',guide,q,aft,[[.334,.716],[.45,.681],[.554,.734],[.711,.727]],.024,.013)
     patch('Retroceso',white,lens,aft,.487,.856,.141,.239,.022,7,1)
     stops.push(lens(.516,.51,.033))
     const inlet=map(q,.337,.703,.269,.427,-.027,.018)
     well('Canal de cola',inlet,aft,.012)
     ribs(inlet,aft,2,.202,.808,.021)
   }else{
     const sweep=(u,v,d)=>q(.811*u,.703+.033*cos(2*PI*u)+.045*v+.019*u**8,d)
     relief('Cinta ahumada',ink,22,2,sweep,aft,.017,-.009)
     insert('Freno',tail,sweep,aft,.333,.979,.224,.798,.024,16,1,.014)
     patch('Guía central',guide,sweep,aft,.002,.33,.256,.72,.023,8,1)
     stops.push(sweep(.682,.532,.035))
     const vent=(u,v,d)=>q(.356+.427*u,.316+.184*v+.078*u-.016*u*v,d)
     well('Canal de salida',vent,aft,.021,frame,15,4)
     insert('Retroceso',white,vent,aft,.067,.392,.701,.812,.032,5,1,.018)
     outlet(s*.608,o.outletY,.073,1.316)
   }
 }
 const diffuser=map(rear,az?-.41:-.674,az?.41:.674,base+.005,az?.292:gt?.34:.309,-.081,.021)
 well('Difusor de cola',diffuser,aft,.02,ink,22,4)
 for(const s of sides)for(const x of az?[.182,.296]:[.169,.311,.429])
   insert('Nervadura de difusor',frame,rear,aft,s*x,s*(x+.019),base+.018,base+.147,.078,1,3,.015)
 if(az)outlet(0,o.outletY,.069,1.599)
 if(gt)oval('Niebla de cola',ruby,rear,aft,0,.237,.112,.064,.036,6,.003,body,.014)
 if(!v8){
   const badge=gt?.744:tt?.674:.663
   oval('Bisel de insignia',metal,rear,aft,0,badge,.06,.045,.021,6,.003,body,-.008)
   oval('Insignia de portón',tt?paint:ink,rear,aft,0,badge,.049,.033,.026,6,.006,body,.019)
 }
 const knee=o.plateY+.113
 insert('Embocadura de matrícula',frame,rear,aft,-.177,.177,knee-.015,knee+.008,.017,13,1,-.01)
 highStop(tt?.788:gt?.849:az?.759:.831,B-.008)
}
