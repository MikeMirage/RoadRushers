// P16. Millimetre dimensions and axle stations are kept in metres until the
// race scale is applied. Each wing has its own rail outside the bonnet.
export function vintage(model){
 const common={street:'classic',poster:true,doors:2,round:true,spokes:12,bank:[6,1]}
 model('silber-300','Silber 300','Gran turismo de seis cilindros','d4d9df b62037 9e1e29 f0e6cf','SIL300',
  [-2.26,2.26,1.3,.344,.211,.742,.157],[-1.103,1.297],
  [[-2.26,.686,.666,.644],[-2.132,.782,.758,.756],[-1.839,.857,.851,.888],[-1.446,.887,.891,.938],[-1.103,.895,.882,.953],[-.698,.864,.861,.898],[-.242,.853,.849,.864],[.381,.854,.828,.854],[.834,.868,.796,.881],[1.29,.89,.769,.944],[1.654,.879,.739,.92],[1.985,.847,.698,.859],[2.19,.798,.65,.797],[2.26,.768,.611,.749]],
  [-1.406,.497,.717,-.831,.096,.607,.072,.093],
  {...common,description:'Plata con dos trazos rojos, branquias de aleta y puertas cortadas en el techo.',
   arc:.079,post:.345,plateY:.453,outletY:.223,outletX:.443,tip:[.138,.092],bend:[.133,.095,.203,.112]})
 model('sovereign-e','Sovereign E','Cupé británico de perfil bajo','124e38 fce4a0 b5b5b5 b12324','SOV038',
  [-2.225,2.225,1.22,.332,.205,.699,.141],[-1.188,1.252],
  [[-2.225,.624,.623,.619],[-2.114,.702,.705,.716],[-1.922,.778,.775,.813],[-1.616,.815,.822,.895],[-1.204,.83,.836,.916],[-.802,.797,.809,.837],[-.397,.777,.784,.779],[.102,.781,.762,.765],[.57,.796,.744,.818],[1.26,.829,.711,.898],[1.617,.823,.676,.853],[1.908,.776,.609,.743],[2.08,.711,.548,.631],[2.18,.635,.488,.507],[2.225,.614,.437,.43]],
  [-1.997,.107,.681,-.977,-.228,.57,.076,.083],
  {...common,description:'Capó largo de una pieza con rejillas, banda marfil y llantas de radios cruzados.',
   arc:.086,post:.452,spokes:20,plateY:.451,outletY:.206,outletX:.073,tip:[.097,.073],bend:[.127,.092,.294,.147]})
 model('speed56','Speedwell 56','Biplaza abierto con motor bóxer','f4e5c1 b31d28 b2b1af 901d26','SPD356',
  [-1.975,1.975,1.22,.318,.193,.708,.152],[-1.001,1.099],
  [[-1.975,.65,.576,.583],[-1.816,.744,.704,.717],[-1.571,.799,.804,.834],[-1.315,.824,.848,.896],[-1.037,.83,.845,.898],[-.861,.809,.834,.862],[-.501,.787,.811,.814],[.036,.784,.804,.785],[.356,.793,.779,.794],[.752,.808,.744,.849],[1.097,.826,.704,.892],[1.411,.813,.661,.871],[1.647,.789,.605,.813],[1.861,.738,.532,.688],[1.975,.656,.443,.517]],
  [-.859,.338,.652,-.721,.118,.613,.031,.039],
  {...common,open:true,description:'Parabrisas bajo, interior en cuero granate, tapacubos cromados y doble trazo rojo.',
   arc:.045,post:.179,spokes:10,bank:[4,1],plateY:.411,outletY:.234,outletX:.403,tip:[.127,.101],bend:[.129,.082,.093,.076]})
 model('belle-57','Belle 57','Hardtop americano V8','41bfbb f5e8d4 35a9aa d2a24b','BEL057',
  [-2.54,2.54,1.496,.363,.225,.787,.185],[-1.206,1.715],
  [[-2.54,.863,.837,.915],[-2.344,.911,.89,.931],[-1.993,.929,.935,.971],[-1.586,.938,.959,1.005],[-1.203,.939,.968,1.017],[-.729,.914,.956,.982],[-.229,.91,.954,.97],[.652,.91,.94,.966],[1.16,.918,.91,.969],[1.692,.927,.89,1.007],[2.042,.931,.867,.992],[2.324,.915,.824,.97],[2.467,.886,.775,.948],[2.54,.865,.698,.925]],
  [-1.715,.942,.846,-1.075,.582,.745,.042,.058],
  {...common,round:false,square:true,description:'Turquesa con techo crema, aletas en punta, neumáticos de banda blanca y defensas cromadas.',
   arc:.049,post:.482,spokes:12,bank:[8,1],plateY:.519,outletY:.264,outletX:.591,tip:[.045,.06],bend:[.225,.132,.238,.166]})
}

const {PI,sin,cos,exp,abs,min,max}=Math
function ease(t){const k=max(0,min(1,t));return k*k*(3-2*k)}
const bell=t=>exp(-t*t)
export function classicHeight(o,z,t,y,f){
 const sl=o.id==='silber-300',j=o.id==='sovereign-e',a=o.id==='belle-57'
 const x=t*t, q=ease((z-o.cabin.low[1]+.173)/(o.nose-o.cabin.low[1]+.153))
 // Rolled shoulders, with no depression on the headlamp mounting line.
 const roll=(a?.016:.023)*x+(a?.02:.059)*x**5
 const rib=a?.038*bell((t-.439)/.079)
   :sl?.034*bell((t-.261)/.083)
   :j?.057*bell(t/.299)-.01*bell((t-.454)/.159)
   :.018*bell(t/.441)-.01*bell((t-.568)/.158)
 return y+(f-y)*ease((t-(a?.627:j?.36:.406))/(a?.206:.42))-roll+rib*sin(PI*q)**2
}
export function classicGlass(o,pane,frame,glass,surface,flank,s){
 const a=o.id==='belle-57',sl=o.id==='silber-300'
 const r=a?.061:sl?.108:.165,z=o.post
 pane(frame,[[r,.177],[r+.016,.586],[r+.104,.866],[z,.938],[.875,.942],[.951,.841],[.98,.093],[.348,.115]],.008)
 pane(glass,[[r+.032,.223],[r+.054,.566],[r+.131,.797],[z-.021,.851],[z-.036,.178]],.016)
 pane(glass,[[z+.001,.169],[z+.013,.864],[.862,.857],[.914,.776],[.946,.153]],.016)
 if(a||sl)surface('Marco de deflector',frame,1,8,(t,v)=>flank(.788+.013*t+.032*v,.141+.747*v,.021),[s,0,0])
}
// The centre dish and period whitewall are spun with the tyre. Wire spokes
// alternate inside/outside at the hub instead of being printed on the rim.
export function vintageWheel(o,turned,bar,spin,s,face,R,r,metal,white,rim){
 if(o.id==='kafer'){
   turned('Plato de acero',rim,[[.001,face*.8],[R*.67,face*.98],[R*.738,face*.92],[R*.825,face*.754],[R*.964,face*.92]])
   turned('Plato de acero',metal,[[R*.903,face*.922],[R*.959,face*.99],[R*.989,face*.91]])
   turned('Tapacubos',metal,[[.001,face*1.52],[R*.242,face*1.49],[R*.441,face*1.389],[R*.542,face*1.25],[R*.579,face*1.075],[R*.602,face*1.035],[R*.606,face*.967]])
   return
 }
 if(o.id==='sovereign-e'){
   for(let i=0;i<20;i++)for(const sign of [-1,1]){
     const a=i*PI/10,b=a+sign*.59
     bar('Radio cruzado',rim,[s*face*(.871+.134*sign),R*.179*cos(a),R*.179*sin(a)],
       [s*face*(.79-.085*sign),R*.932*cos(b),R*.932*sin(b)],.0047,spin,5)
   }
   for(const k of [-1,1])bar('Palomilla',metal,[s*face*1.115,0,0],[s*face*1.063,R*.286*k,R*.152*k],.018,spin,7,.012)
   turned('Copa de buje',metal,[[.001,face*1.143],[R*.192,face*1.13],[R*.255,face*.989]],20)
   return
 }
 const a=o.id==='belle-57',sl=o.id==='silber-300',k=o.id==='burbuja'?.57:sl?.554:a?.604:.734
 turned('Plato de acero',rim,[[R*.212,face*.776],[R*.564,face*.986],[R*.722,face*.945],[R*.826,face*.827],[R*.931,face*.782]])
 turned('Tapacubos',metal,[[.001,face*1.244],[R*k*.438,face*1.23],[R*k*.839,face*1.135],[R*k,face*1.035],[R*k,face*.879]])
 if(o.id==='burbuja'){
   turned('Tapacubos',metal,[[R*.31,face*1.204],[R*.255,face*1.27],[R*.15,face*1.28],[R*.129,face*1.24]],24)
   turned('Plato de acero',metal,[[R*.687,face*.943],[R*.721,face*.97],[R*.754,face*.913]],28)
 }
 if(a)turned('Banda blanca',white,[[r*.674,face*1.012],[r*.795,face*1.039],[r*.872,face*1.008]],36)
}

function speedster(c,a){
 const {opt:o,box,bar,body,pipe,sides,glass,visor,metal,frame,surface,ink}=c
 const {hood,D:leather}=a
 const wind=(u,v,d=0)=>{
   const t=2*u-1,z=.37-.107*t*t
   const base=hood(.637*t,z)
   return [(.637-.051*v)*t,base[1]-.029+v*(o.h-.029*t*t-base[1]+.029),z-.223*v+.008*sin(PI*v)+d]
 }
 for(const [label,mat,y,h] of [['Parabrisas',glass,0,.844],['Banda solar',visor,.844,.994]])
   surface(label,mat,24,7,(u,v)=>wind(u,y+(h-y)*v),[0,1,1])
 const rail=(label,mat,at,d,n=12)=>pipe(label,mat,Array.from({length:n+1},(_,i)=>at(i/n)),d)
 for(const i of [0,1]){
   rail('Marco de parabrisas',metal,u=>wind(u,i,i?0:.011),i?.013:.022)
   rail('Pilar pulido',metal,v=>wind(i,v),.018,5)
 }
 box('Tablero de instrumentos',ink,0,.729,.141,1.147,.166,.202,.033)
 box('Cubre capota',leather,0,.85,-.811,1.201,.176,.33,.083)
 box('Respaldo de bañera',leather,0,.689,-.794,1.1,.317,.155,.056)
 for(const s of sides){
   const x=s*.288
   box('Banqueta',leather,x,.597,-.377,.485,.163,.457,.073)
   box('Respaldo',leather,x,.775,-.559,.438,.472,.158,.073,body,-.183)
   for(const k of sides)box('Acolchado',leather,x+k*.185,.772,-.506,.081,.418,.148,.039,body,-.21)
   box('Costado de cuero',leather,s*.547,.68,-.304,.083,.257,.923,.031)
   box('Funda lateral',leather,s*.544,.836,-.621,.147,.115,.316,.052)
   rail('Ribete de cuero',leather,v=>hood(s*.583,-.851+1.08*v,.002),.017)
   for(let i=0;i<5;i++)bar('Costura de asiento',leather,[x-.135+.068*i,.659,-.45],[x-.135+.068*i,.951,-.51],.012,body,7)
 }
 const centre=[-.288,.782,-.119]
 bar('Caña de dirección',ink,[-.288,.704,.105],centre,.031)
 const wheel=(t,r)=>[centre[0]+r*cos(2*PI*t),centre[1]+.811*r*sin(2*PI*t),centre[2]+.582*r*sin(2*PI*t)]
 rail('Volante',frame,t=>wheel(t,.158),.013,18)
 for(const t of [0,.5,.75])bar('Brazo de volante',metal,centre,wheel(t,.158),.009)
 bar('Claxon',metal,centre,[-.288,.803,-.159],.039)
}
export function classicTrim(c,a){
 const {opt:o,sides,body,paint,accent:A,ink,frame,voidM:black,white,metal,amber,glass,ruby,lamp,guide,tail,
   surface,box,bar,pipe,relief,light,stops,back:B,nose:N,sidePt,top,mix,cabin,detachable}=c
 const {D,hood,front,rear,fore,aft,up,patch,insert,oval,ring,seam,outlet,highStop,dir,map}=a
 const sl=o.id==='silber-300',j=o.id==='sovereign-e',sp=o.id==='speed56',us=o.id==='belle-57'
 const [low,start,w]=o.cabin.low,detail=c.service
 if(sp)speedster(c,a)
 if(!us){
   for(const [left,right] of j?[[-.133,.133]]:[[-.171,-.023],[.023,.171]]){
     patch('Franja de capó',A,hood,up,left,right,start-.007,N-.017,.006,4,29)
     patch('Franja de maletero',A,hood,up,left,right,B+.031,low+.012,.006,4,21)
     if(cabin)patch('Franja de techo',A,cabin.crown,up,left/o.cabin.high[2],right/o.cabin.high[2],.002,.998,.005,4,21)
   }
 }
 // Light buckets are opaque all the way to the fender. The concentric
 // silver bezel is fixed to the reflector, independently of the bulb.
 function sealed(p,s,axis,x,y,r,k=1,base=.023){
   const n=detail?9:6
   oval('Carcasa de faro',frame,p,axis,x,y,r*1.08,r*k*1.08,base,n,.006,body,-.015)
   ring('Cerco cromado',metal,p,axis,x,y,r*1.029,r*k*1.029,base+.006,.169,detail?32:20)
   oval('Cazoleta',black,p,axis,x,y,r*.89,r*k*.89,base+.011,n,.002,body,base-.004)
   const bulb=oval('Lupa de cruce',lamp,p,axis,x,y,r*.816,r*k*.81,base+.016,n,.023,body,base+.005)
   bulb.userData.projector=true
   light(bulb,s,1)
   if(detail)for(const i of [-2,-1,0,1,2]){
     const groove=(t,v,d)=>{
       const l=.189*i+.024*(v-.5),q=(2*t-1)*Math.sqrt(.714**2-l*l)
       return p(x+r*l,y+r*k*q,d+.023*(1-(q*q+l*l)/.66))
     }
     patch('Prisma de cristal',white,groove,axis,0,1,0,1,base+.021,8,1)
   }
 }
 // Aim each reflector down the road, regardless of how steeply the
 // mounting panel curves. The skirt samples the actual rail all around.
 function bucket(deck,s,x,z,r,slope){
   const [cx,cy,cz]=deck(x,z),f=Math.sqrt(1-slope*slope)
   const face=(u,v,d)=>[cx+s*u,cy+(sp?.007:.016)+v*f+d*slope,cz+(sp?.018:.026)-v*slope+d*f-.147*u]
   const envelope=(t,h)=>{
     const a=t*2*PI,i=cos(a),l=sin(a)
     const from=deck(x+r*1.129*i,z-r*1.321*l,-.021)
     const to=face(r*1.027*i,r*1.027*l,.009)
     return from.map((val,k)=>mix(val,to[k],h))
   }
   surface('Collarín de aleta',sp?paint:frame,32,3,envelope,null)
   sealed(face,s,fore,0,0,r,1,.021)
 }
 function pilot(p,x,y,rx,ry,bow=.008){
   oval('Cerquillo de piloto',metal,p,aft,x,y,rx,ry,.021,8,.004,body,-.008)
   oval('Tulipa granate',ruby,p,aft,x,y,rx*.899,ry*.857,.029,7,.004,body,.017)
   ring('Aro de posición',guide,p,aft,x,y,rx*.809,ry*.741,.034,.243,24)
   oval('Freno',tail,p,aft,x,y,rx*.58,ry*.553,.037,7,bow,body,.026)
   stops.push(p(x,y,.04+bow))
 }
 const position=(p,s,x,y,r,k=1,base=.029)=>{
   oval('Marco de posición',metal,p,fore,x,y,r*1.27,r*k*1.26,base,5,.003,body,-.01)
   const bulb=oval('Posición delantera',lamp,p,fore,x,y,r,r*k,base+.004,5,.012,body,base-.002)
   light(bulb,s,.34)
 }
 function blade(p,axis,x1,x2,y,h,depth=.051,curve=.019){
   const path=(u,v,d)=>p(mix(x1,x2,u),y+(v-.5)*h+curve*(2*u-1)**2,d+.013*sin(PI*v))
   relief('Defensa cromada',metal,22,5,path,axis,depth,-.013,metal)
 }
 if(sl){
   const inlet=(u,v,d)=>{
     const l=2*u-1,k=2*v-1
     return front(.477*l*(1-.131*k*k),.402+.145*k*(1-.217*l**6)+.027*l*l,d)
   }
   relief('Boca de calandra',metal,24,7,inlet,fore,.027,-.012)
   patch('Rejilla oval',black,inlet,fore,.018,.982,.058,.945,.033,22,6)
   insert('Puente de calandra',metal,inlet,fore,.03,.97,.47,.567,.048,17,2,.024)
   oval('Medallón',frame,front,fore,0,.408,.107,.106,.057,9,.008,body,.031)
   ring('Bisel de medallón',metal,front,fore,0,.408,.098,.097,.062,.12,24)
   for(const side of [-1,1])for(const k of [-1,1])
     bar('Faceta de medallón',metal,[0,.408+k*.081,N+.067],[side*.055,.408,N+.067],.009,body,5,.007)
 }else if(j){
   oval('Toma elíptica',frame,front,fore,0,.308,.374,.106,.025,12,.002,body,-.016)
   oval('Malla elíptica',black,front,fore,0,.308,.353,.089,.029,10,.004,body,.017)
   insert('Traversa de rejilla',metal,front,fore,-.37,.37,.303,.317,.042,18,1,.021)
   oval('Botón de rejilla',D,front,fore,0,.311,.041,.039,.053,6,.009,body,.036)
 }else if(sp){
   blade(front,fore,-.61,.61,.265,.078,.082)
   blade(rear,aft,-.575,.575,.265,.079,.069)
   relief('Nervio de maletero',metal,2,12,(u,v,d)=>hood((u-.5)*.023,.947+.845*v,d),up,.023,-.005,metal)
   insert('Toma de refrigeración',frame,hood,up,-.197,.197,-1.464,-1.108,.016,8,11,-.005)
   for(let k=0;k<11;k++)patch('Rejilla de motor',metal,hood,up,-.181,.181,-1.45+.03*k,-1.44+.03*k,.02,9,1)
 }else{
   const mouth=(u,v,d)=>front((2*u-1)*(.798-.067*(v-.47)**2),.311+.343*v+.025*(2*u-1)**2,d)
   relief('Calandra americana',metal,20,5,mouth,fore,.043,-.017,metal)
   patch('Panal oscuro',black,mouth,fore,.036,.964,.145,.835,.048,18,5)
   for(let i=0;i<5;i++)patch('Acero de calandra',frame,mouth,fore,.038,.962,.173+.136*i,.19+.136*i,.053,16,1)
   blade(front,fore,-.839,.839,.315,.105,.115)
   blade(front,fore,-.701,.701,.46,.048,.087)
   blade(rear,aft,-.843,.843,.332,.104,.113)
   oval('Insignia delantera',D,front,fore,0,.467,.137,.049,.102,6,.004,body,.052)
 }

for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),deck=dir(hood,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   const cut0=sp?-.503:mix(low+o.cabin.rearBend[0],start-o.cabin.frontBend[0],o.post-.011)
   const cut1=start-o.cabin.frontBend[0],lo=o.base+(sl?.291:.091)
   const belt=z=>top(z,1)-.015
   const joint=sl?[ [cut0,belt(cut0)],[cut0-.056,.598],[cut0+.012,lo+.04],[cut0+.091,lo],[cut1-.084,lo],[cut1-.029,lo+.032],[cut1,.612],[cut1,belt(cut1)] ]
    :[[cut0,belt(cut0)],[cut0+.015,.563],[cut0+.104,lo+.038],[cut0+.175,lo],[cut1-.095,lo],[cut1-.036,lo+.029],[cut1+.014,.63],[cut1,belt(cut1)]]
   seam('Junta de puerta',frame,side,axis,joint,.007,.006)
   const z=cut0+.147,h=sl?.498:belt(z)-.103
   oval('Base de manilla',frame,side,axis,z,h,.089,.017,.011,5,.002,body,-.006)
   bar('Tirador',metal,side(z-.073,h,.015),side(z+.071,h+.017,.011),.013,body,8,.016)
   const mirror=detachable('Retrovisor',...hood(s*(w+.01),cut1-.092,-.011))
   bar('Vástago de espejo',metal,[0,-.01,0],[s*.114,.117,.022],.015,mirror,9,.012)
   bar('Copa de espejo',metal,[s*.118,.119,.04],[s*.127,.122,-.02],.027,mirror,18,.069)
   bar('Espejo',glass,[s*.127,.122,-.02],[s*.127,.122,-.025],.061,mirror,18)
   const startLine=j?.181:sp?.281:sl?.397:.483
   const endLine=sl?.37:j?.29:sp?.252:.563
   seam('Cierre de capó',frame,deck,up,[[0,start-.012],[startLine-.048,start-.012],[startLine,start+.043],[us?.545:j?.445:.449,mix(start,N,.49)],[endLine,N-.178],[endLine-.053,N-.117],[0,N-.117]],.007,.005)
   const sill=(x,y,d)=>side(mix(o.rear+o.arch+.026,o.front-o.arch-.026,x),o.base+.034+.018*y,d)
   if(!j)relief('Moldura de talonera',metal,18,1,sill,axis,.017,-.009,metal)
   if(sl){
     sealed(p,s,fore,.632,.572,.121,1.023,.034)
     position(p,s,.637,.347,.041)
     const vent=map(side,.543,.872,.348,.577,.068,.019)
     relief('Branquia de ala',frame,10,5,vent,axis,.013,-.007)
     patch('Receso de branquia',black,vent,axis,.041,.956,.054,.958,.017,7,4)
     for(const i of [1,2]){
       insert('Lama de branquia',metal,vent,axis,-.061,1.036,i*.31,i*.31+.074,.042,9,1,.012)
       insert('Parteluz de branquia',frame,vent,axis,.31*i,.31*i+.054,.027,.965,.022,2,6,.013)
     }
     for(const hub of [o.front,o.rear]){
       const brow=(t,v,d)=>side(hub+(t-.5)*1.115,.768+.051*sin(PI*t)+.035*sin(PI*t)*v,d*sin(PI*t))
       surface('Ceja de aleta',paint,18,5,(t,v)=>brow(.007+.986*t,v,.002+.04*sin(PI*v)),axis)
     }
     const edge=(t,v,d)=>cabin.crown(s*t,v,d)
     seam('Ala de gaviota',frame,edge,up,[[.998,.35],[.489,.35],[.398,.42],[.401,.834],[.456,.908],[.997,.926]],.006,.006)
     const pillar=(t,v,d)=>cabin.side(s,t,v,d)
     seam('Junta de montante',frame,pillar,axis,[[.337,.008],[.346,.99]],.019,.006)
     pilot(q,.518,.496,.113,.058)
     blade(q,aft,.271,.635,.322,.066,.048)
   }else if(j){
     // Long recessed nacelle, with a smaller tilted sealed beam at its rear.
     const nacelle=(x,z,d)=>deck(x+.289*(1.966-z),z,d)
     oval('Faro carenado',metal,nacelle,up,.555,1.985,.121,.205,.016,12,.008,body,-.009)
     oval('Cavidad de faro',frame,nacelle,up,.555,1.985,.108,.188,.022,10,.011,body,.011)
     bucket(nacelle,s,.555,1.973,.086,.57)
     position(p,s,.491,.363,.031,.87)
     blade(p,fore,.343,.537,.267,.051,.076)
     bar('Tope de defensa',metal,p(.369,.194,.051),p(.369,.389,.052),.032,body,9)
     for(let i=0;i<13;i++){
       const z=.31+i*.039
       insert('Rejilla de capó',frame,deck,up,.258,.425,z,z+.018,.012,5,1,-.004)
       insert('Lámina de capó',paint,deck,up,.246,.433,z+.014,z+.031,.018,5,1,.005)
     }
     pilot(q,.445,.449,.116,.049)
     blade(q,aft,.254,.57,.343,.048)
     seam('Junta de portón',frame,deck,up,[[.138,B+.038],[.372,B+.047],[.492,low+.12]],.008,.006)
   }else if(sp){
     bucket(deck,s,.57,1.807,.113,.493)
     oval('Carcasa de intermitente',frame,p,fore,.479,.404,.089,.049,.016,6,.004,body,-.008)
     position(p,s,.509,.405,.023,.94,.033)
     for(const [at,k] of [[p,.364],[q,.327]])bar('Tope pulido',metal,at(k,.201,.066),at(k,.372,.059),.024,body,10,.021)
     pilot(q,.471,.43,.101,.043)
     const trim=(t,v,d)=>{const z=mix(-1.665,1.533,t);return side(z,.746+.015*v-.051*(2*t-1)**4,d)}
     relief('Listón de costado',metal,32,1,trim,axis,.022,-.002,metal)
   }else{
     const arch=(x,y,d)=>p(.735+.129*(2*x-1)*(1-.105*(2*y-1)**4),.774+.133*(2*y-1),d+.043*y)
     relief('Visera americana',metal,8,6,arch,fore,.029,-.073,metal)
     sealed(p,s,fore,.736,.765,.106,1,.092)
     position(p,s,.45,.459,.041,1,.116)
     bar('Obús de defensa',metal,p(.667,.408,.021),p(.667,.401,.175),.104,body,16,.061)
     bar('Tope de goma',ink,p(.667,.401,.172),p(.667,.401,.209),.062,body,16,.042)
     const spear=(t,v,d)=>deck(.412+.021*(2*v-1),2.327-.343*t,d+.078*(1-t)**2*sin(PI*v))
     relief('Cohete de capó',metal,9,6,spear,up,.013,-.089,metal)
     const fin=(t,v,d)=>{
       const z=B+1.517*t,[x,y,b]=hood(s*(c.width(z)-.026),z)
       return [x+s*d,y-.066+(.066+.277*(1-t)**1.53)*v,b-.042*v]
     }
     for(const k of [-1,1])surface('Deriva trasera',paint,22,4,(t,v)=>fin(t,v,.024*k),[k*s,0,0])
     surface('Cresta de aleta',metal,20,3,(t,v)=>fin(t,1+.021*sin(PI*v),.024*(2*v-1)),up)
     surface('Cierre de aleta',paint,3,5,(t,v)=>fin(0,v,.024*(2*t-1)),aft)
     const trim=(t,v,d)=>{
       const z=mix(B+.062,-.387,t)
       return side(z,.673+.082*t+.028*t*t+(.174*(1-t**4)+.014)*v,d)
     }
     relief('Inserto bicolor',A,26,4,trim,axis,.019,-.01,metal)
     for(const i of [0,.919])patch('Moldura de cola',metal,trim,axis,0,1,i,i+.081,.024,22,1)
     seam('Moldura de costado',metal,side,axis,[[-.393,.788],[.389,.79],[2.114,.807],[2.463,.834]],.016,.021)
     pilot(q,.774,.661,.073,.126,.028)
     oval('Catadióptrico',white,q,aft,.772,.478,.052,.041,.022,5,.009,body,.003)
     insert('Listón de maletero',metal,q,aft,.313,.67,.581,.612,.026,10,2,-.01)
     seam('Emblema de maletero',D,q,aft,[[.008,.655],[.202,.731]],.019,.037)
   }
   outlet(s*o.outletX,o.outletY,j?.044:.041)
 }
 highStop(sl?.609:j?.562:sp?.532:.779)
}
