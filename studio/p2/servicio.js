// P26. Pocket service vehicles. Proportions are authored to suit the garage
// camera and wheel travel, with their own shells, sign gear and glass.
export function serviceCars(model){
 model('recreo','Recreo 12','Autobús escolar','ffb711 202235 d9d4ce f04929','BUS012',
  [-2.82,2.82,2.215,.417,.304,.912,.258],[-1.594,1.838],
  [[-2.82,.98,1.229,1.235],[-2.655,1.06,1.27,1.27],[-2.185,1.078,1.273,1.278],[-1.595,1.084,1.278,1.282],[-.9,1.067,1.269,1.275],[.263,1.068,1.269,1.274],[1.021,1.064,1.268,1.273],[1.27,1.051,1.242,1.191],[1.592,1.038,1.225,1.079],[1.84,1.051,1.219,1.093],[2.288,1.002,1.149,1.024],[2.611,.952,1.094,.972],[2.82,.819,1.052,.942]],
  [-2.758,1.268,.965,-2.693,1.063,.932,.02,.063],
  {street:'service',poster:true,square:true,doors:2,bank:[8,1],spokes:8,
   description:'Escolar de chasis corto con doble fila de luces de aviso, puertas plegables y señal octogonal.',
   arc:.022,plateY:.642,outletY:.241,outletX:.742,tip:[.049,.074],bend:[.065,.041,.05,.05]})
 model('sorbet','Sorbet Pop','Furgoneta de helados','6cd6cd ffdee9 fff6d1 e85076','POP027',
  [-2.232,2.232,1.973,.341,.236,.827,.169],[-1.332,1.391],
  [[-2.232,.829,.974,.993],[-2.087,.898,1.025,1.027],[-1.775,.923,1.047,1.047],[-1.333,.941,1.058,1.059],[-.874,.923,1.051,1.056],[-.055,.921,1.041,1.044],[.941,.924,1.044,1.04],[1.387,.941,1.035,1.041],[1.761,.921,1.012,1.025],[2.071,.883,.963,.991],[2.232,.752,.861,.908]],
  [-2.157,2.019,.856,-2.05,1.704,.772,.053,.102],
  {street:'service',poster:true,round:true,doors:2,spokes:8,bank:[4,1],
   description:'Heladería rodante de dos tonos con mostrador, toldo festoneado y un cucurucho de tres sabores.',
   arc:.062,plateY:.475,outletY:.207,outletX:.618,tip:[.102,.142],bend:[.169,.114,.049,.051]})
 model('metro-v8','Metro V8','Taxi exprés','f8ab0f 191721 cfc8bd ff642f','CAB808',
  [-2.48,2.48,1.419,.358,.249,.841,.153],[-1.402,1.431],
  [[-2.48,.833,.839,.886],[-2.34,.912,.899,.937],[-1.919,.968,.955,.968],[-1.405,.985,.979,1.024],[-.854,.948,.977,.981],[-.185,.923,.947,.962],[.763,.934,.937,.943],[1.371,.978,.923,.987],[1.805,.951,.884,.951],[2.184,.923,.831,.868],[2.48,.819,.755,.789]],
  [-1.729,1.074,.82,-1.071,.477,.722,.048,.053],
  {street:'service',poster:true,round:true,doors:4,spokes:6,bank:[8,1],
   description:'Taxi V8 de cuatro puertas con damero, defensas de patrulla y un luminoso sobre el techo.',
   arc:.05,plateY:.482,outletY:.226,outletX:.598,tip:[.073,.123],bend:[.117,.061,.127,.057]})
 model('sabai','Sabai 3','Tuk tuk','098079 fdb937 f3df99 e54e38','TUK303',
  [-1.51,1.433,1.659,.238,.137,.563,.164],[-.91,1.073],
  [[-1.51,.563,.914,.918],[-1.38,.668,.947,.954],[-1.174,.702,.864,.897],[-.916,.711,.743,.824],[-.627,.688,.585,.638],[-.313,.64,.364,.412],[.121,.623,.349,.395],[.408,.621,.388,.44],[.588,.603,.518,.552],[.785,.591,.895,.937],[1.01,.566,.951,.974],[1.193,.487,.932,.957],[1.31,.426,.868,.911],[1.433,.348,.902,.949]],
  [-1.406,1.086,.54,-1.288,.788,.532,.055,.092],
  {street:'service',poster:true,tricycle:true,round:true,doors:0,spokes:6,bank:[1,1],
   description:'Triciclo de pasajeros con dirección central, horquilla de doble brazo y capota de lona.',
   arc:.063,plateY:.554,outletY:.236,outletX:.346,tip:[.058,.127],bend:[.095,.072,.056,.071],rearArch:.311,rearAxle:.596,rearRadius:.261,rearWidth:.175})
}
const {PI,sin,cos,min,max}=Math
export function serviceHeight(o,z,t,y,f){
 const k=min(1,max(0,(t-.414)/.279))
 return y+(f-y)*k*k*(3-2*k)-.012*t*t-.052*t**14
}
export function serviceGlass(o,pane,frame,glass,surface,flank,s,A){
 const axis=[s,0,0]
 function windowRow(x0,x1,y0,y1,mat,d){
  surface('Ventanilla',mat,5,3,(u,v)=>flank(x0+(x1-x0)*u,y0+(y1-y0)*v,d),axis)
 }
 if(o.id==='metro-v8'){
   const curve=(u,v,d)=>flank(.055+.884*u+.163*v*(1-u)**3-.114*v*u**3,.117+.752*v-.067*v*(2*u-1)**6,d)
   surface('Cerco de ventanilla',frame,16,6,(u,v)=>curve(1.066*u-.033,v*1.124-.064,.008),axis)
   for(const [a,b] of [[0,.222],[.244,.541],[.575,1]])surface('Ventanilla',glass,8,6,(u,v)=>curve(a+(b-a)*u,v,.017),axis)
   return
 }
 if(o.id==='sorbet'){
   windowRow(.026,.974,.039,.955,A,.006)
   windowRow(.667,.947,.084,.857,frame,.015)
   windowRow(.681,.932,.118,.818,glass,.022)
   windowRow(.874,.883,.117,.823,frame,.028)
   windowRow(.098,.61,.094,.869,frame,.014)
   windowRow(.114,.595,.132,.83,glass,.023)
   if(s<0)for(const x of [.27,.437])windowRow(x,x+.009,.126,.832,frame,.029)
   return
 }
 windowRow(.022,.977,.061,.868,frame,.006)
 for(let i=0;i<5;i++){
   const t=.033+.188*i
   windowRow(t,t+.171,.103,.815,glass,.015)
   if(i<4)windowRow(t,t+.171,.528,.555,frame,.021)
 }
}
function lettering(letters,face,axis,ink,patch,x,y,h,d,sign=1,parent){
 const font={A:[2,5,7,5,5],X:[5,5,2,5,5],I:[7,2,2,2,7],B:[6,5,6,5,6],U:[5,5,5,5,7],S:[7,4,7,1,7],1:[2,6,2,2,7],2:[7,1,7,4,7],T:[7,2,2,2,2],O:[7,5,5,5,7],P:[7,5,7,4,4]}
 const w=h*.2
 for(const [i,ch] of [...letters].entries()){
   if(ch===' ')continue
   const u=x+(4*i-letters.length*2+.5)*w
   for(const [j,bits] of font[ch].entries()){
     for(let q=0;q<3;q++){
       if(!(bits&(4>>q)))continue
       const a=q
       while(q<2&&bits&(4>>(q+1)))q++
       patch('Rotulación',ink,face,axis,sign*(u+a*w),sign*(u+(q+1)*w),y+(4-j)*w,y+(5-j)*w,d,1,1,parent)
     }
   }
 }
}
export function serviceTrim(c,a){
 if(c.opt.tricycle)return tukTrim(c,a)
 if(c.opt.id==='metro-v8')return taxiTrim(c,a)
 if(c.opt.id==='sorbet')return iceCreamTrim(c,a)
 const {opt:o,body,sides,paint,accent:A,metal,ink,frame,glass,voidM:black,white,amber,tail,ruby,guide,red,
        box,bar,cabin,relief,surface,detachable,sidePt,mix,width,stops,back:B,nose:N}=c
 const {front,rear,fore,aft,up,patch,insert,projector,diode,oval,ring,dir,map,hood,outlet,highStop}=a
 const band=(p,axis,w,y,h,d,mat,name)=>insert(name,mat,p,axis,-w,w,y,y+h,d,19,2,-.009)
 band(front,fore,.797,.293,.174,.117,ink,'Paragolpes')
 band(rear,aft,.953,.277,.156,.093,ink,'Paragolpes')
 insert('Marco de calandra',metal,front,fore,-.41,.41,.476,1.022,.035,14,5,-.012)
 insert('Hueco del radiador',black,front,fore,-.379,.379,.509,.989,.043,12,5,.024)
 for(let i=0;i<7;i++)insert('Lama pulida',metal,front,fore,-.366,.366,.54+i*.063,.566+i*.063,.068,11,1,.037)
 insert('Nervio central',metal,front,fore,-.023,.023,.506,.988,.071,1,6,.042)
 for(const e of [0,1]){
   const face=(x,y,d)=>cabin.screen(e,x,y,d),axis=e?fore:aft
   insert('Dintel',paint,face,axis,-.998,.998,.753,1.011,.035,20,3,-.019)
   insert('Panel de aviso',ink,face,axis,-.955,.955,.787,.979,.044,19,2,.026)
   for(const s of sides)for(const [x,m] of [[.82,ruby],[.632,amber]]){
     oval('Aro de gálibo',metal,face,axis,s*x,.881,.084,.088,.053,5,.003,body,.039)
     oval('Aviso escolar',m,face,axis,s*x,.881,.069,.074,.061,6,.021,body,.048)
   }
   insert('Rótulo',paint,face,axis,-.462,.462,.812,.947,.052,10,2,.041)
   lettering('BUS 12',(x,y,d)=>face(x*1.447,y,d),axis,ink,patch,0,.824,.108,.058,e?1:-1)
   insert('Montante',ink,face,axis,-.017,.017,.076,e?.584:.758,.022,1,6,.002)
 }
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),ax=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   insert('Panel de faro',ink,p,fore,.452,.784,.533,.858,.032,7,4,-.009)
   projector(p,s,.617,.701,.106,1,.054)
   insert('Intermitente',amber,p,fore,.489,.741,.452,.51,.039,6,2,-.01)
   for(const [y,z0,z1] of [[.975,-2.768,1.185],[1.126,-2.768,1.18],[.472,-1.07,1.17],[.335,-1.05,1.17]]){
     insert('Banda de protección',ink,side,ax,z0,s===1?.321:z1,y,y+.052,.029,21,1,-.012)
   }
   if(s===1){
     insert('Bastidor de acceso',ink,side,ax,.329,1.161,.307,1.193,.032,8,7,-.019)
     for(const z of [.357,.754]){
       insert('Hoja plegable',paint,side,ax,z,z+.382,.339,1.178,.041,5,6,.017)
       insert('Junta de puerta',frame,side,ax,z+.028,z+.352,.504,1.156,.054,4,6,.036)
       patch('Cristal de acceso',glass,side,ax,z+.047,z+.333,.541,1.129,.059,4,6)
       insert('Travesaño',ink,side,ax,z+.029,z+.351,.815,.861,.064,3,2,.049)
     }
     insert('Escalón',metal,side,ax,.329,1.157,.257,.298,.104,6,1,-.065)
   }else{
     // Folded octagonal stop arm with a real hinge on the belt rail.
     const base=side(.274,1.163,.01)
     const g=detachable('Señal de parada',...base)
     box('Bisagra de señal',ink,0,0,0,.132,.217,.096,.01,g)
     for(const [name,mat,r,x] of [['Cuerpo',ink,.231,.075],['Orla',white,.216,.091],['Señal',red,.19,.106]]){
       const disk=bar(name,mat,[s*(x-.021),0,-.201],[s*x,0,-.201],r,g,8)
       disk.rotateY(PI/8)
     }
     const sign=(x,y,d)=>[s*d,y,-.201+x]
     lettering('STOP',sign,ax,white,patch,0,-.047,.094,.108,1,g)
   }
   insert('Piloto lateral',amber,side,ax,1.811,2.001,.959,1.004,.031,4,2,-.009)
   insert('Piloto lateral',ruby,side,ax,-2.622,-2.433,.623,.685,.019,4,2,-.009)
   const foot=cabin.side(s,.952,.242,.002)
   const g=detachable('Retrovisor',...foot)
   bar('Brazo de espejo',ink,[-s*.034,-.022,0],[s*.176,.076,.059],.022,g,8)
   bar('Tirante de espejo',metal,[-s*.033,.253,0],[s*.176,.132,.059],.017,g,8)
   box('Coquilla',ink,s*.193,.118,.051,.146,.279,.093,.029,g)
   box('Espejo',metal,s*.193,.122,.003,.126,.251,.012,.006,g)
   insert('Zócalo de piloto',ink,q,aft,.591,.889,.55,1.119,.025,7,5,-.012)
   for(const [name,y,m] of [['Intermitente',1.013,amber],['Posición',.831,ruby],['Marcha atrás',.654,white]]){
     oval('Bisel de piloto',metal,q,aft,.737,y,.093,.088,.038,5,.003,body,.018)
     oval(name,m,q,aft,.737,y,.077,.076,.055,5,.013,body,.036)
   }
   oval('Freno',tail,q,aft,.737,.831,.064,.064,.069,5,.013)
   ring('Corona de luz',guide,q,aft,.737,.831,.073,.073,.067,.19,16)
   stops.push(q(.737,.831,.079))
   insert('Jamba',ink,q,aft,.411,.432,.466,1.182,.012,1,6,-.005)
 }
 insert('Maneta de emergencia',metal,rear,aft,.241,.386,.886,.925,.039,4,1,-.014)
 for(const y of [.604,.987])insert('Bisagra',metal,rear,aft,-.492,-.371,y,y+.08,.033,3,1,-.014)
 const roof=cabin.crown
 for(const z of [.191,.689]){
   insert('Trampilla',ink,roof,up,-.308,.308,z,z+.105,.024,9,4,-.012)
   insert('Respiradero',paint,roof,up,-.276,.276,z+.009,z+.096,.051,9,4,.012)
 }
 for(const s of sides)for(let i=0;i<3;i++){
   const x=s*(.482+i*.16)
   insert('Nervio de techo',paint,roof,up,x-.021,x+.021,.044,.937,.022,1,16,-.007)
 }
 highStop(1.178)
 for(const s of sides)outlet(s*o.outletX,o.outletY,.047)
}

function iceCreamTrim(c,a){
 const {body,sides,paint,accent:A,metal,ink,frame,glass,white,amber,tail,ruby,guide,
        box,bar,cabin,relief,surface,detachable,sidePt,mix,stops}=c
 const {front,rear,fore,aft,up,patch,insert,projector,oval,ring,dir,hood,outlet,highStop,D}=a
 for(const [p,axis,w] of [[front,fore,.746],[rear,aft,.796]]){
   insert('Paragolpes',metal,p,axis,-w,w,.245,.381,.092,23,4,-.024)
   insert('Filete de goma',ink,p,axis,-w*.983,w*.983,.291,.32,.103,23,1,.082)
 }
 const wave=(u,v,d)=>{
   const t=2*u-1,x=.727*t
   return front(x,.46+.28*(1-(1-t*t)**2)+(.381-.258*t*t)*v,d)
 }
 relief('Babero de fresa',A,27,3,wave,fore,.016,-.01)
 insert('Borde de babero',D,wave,fore,.007,.993,.042,.109,.023,24,1,.01)
 for(let i=0;i<3;i++)insert('Rejilla de morro',ink,front,fore,-.187,.187,.595+.052*i,.622+.052*i,.025,9,1,.004)
 oval('Insignia',metal,front,fore,0,.775,.056,.057,.037,6,.011,body,.012)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),side=(z,y,d)=>sidePt(z,y,s,d),axis=[s,0,0]
   oval('Cerco de faro',metal,p,fore,.531,.599,.151,.152,.029,7,.016,body,-.018)
   projector(p,s,.531,.599,.093,1,.048)
   oval('Indicador',amber,p,fore,.535,.805,.078,.029,.041,6,.024,body,.004)
   oval('Zócalo de piloto',metal,q,aft,.615,.634,.115,.208,.022,8,.014,body,-.013)
   for(const [y,m,name] of [[.724,amber,'Intermitente'],[.561,ruby,'Piloto']]){
     oval(name,m,q,aft,.615,y,.079,.074,.046,6,.017,body,.021)
     ring('Aro de piloto',white,q,aft,.615,y,.085,.081,.054,.106,16)
   }
   oval('Freno',tail,q,aft,.615,.561,.066,.064,.059,6,.018)
   ring('Corona de luz',guide,q,aft,.615,.561,.068,.067,.07,.139,16)
   stops.push(q(.615,.561,.074))
   insert('Junta de portón',frame,q,aft,.419,.429,.444,.943,.012,1,6,-.007)
   for(const [y,h,m] of [[.834,.065,A],[.906,.033,D],[.798,.021,white]]){
     insert('Ribete',m,side,axis,-2.188,2.098,y,y+h,.014,32,1,-.006)
   }
   const ledge=cabin.side(s,.933,.218,.003),mirror=detachable('Retrovisor',...ledge)
   bar('Pie de espejo',metal,[-.014*s,-.011,0],[s*.201,.117,.04],.019,mirror,8)
   box('Coquilla',A,s*.222,.147,.036,.147,.24,.082,.038,mirror)
   box('Espejo',metal,s*.222,.146,-.007,.118,.218,.013,.006,mirror)
   insert('Cierre de cabina',frame,side,axis,.543,.554,.312,.983,.017,1,8,-.011)
   insert('Tirador',metal,side,axis,.656,.851,.71,.746,.041,4,1,-.01)
 }
 insert('Moldura de portón',white,cabin.screen.bind(null,0),aft,-.994,.994,.017,.064,.021,19,2,-.01)
 for(let i=0;i<3;i++)insert('Refrigeración',ink,rear,aft,-.271,.271,.656+.058*i,.678+.058*i,.019,12,1,.002)
 for(const s of sides){
   const p=(x,y,d)=>cabin.screen(0,s*x,y,d)
   insert('Guía de persiana',ink,p,aft,.305,.33,.118,.91,.021,1,9,.003)
   const rail=(u,v,d)=>cabin.crown(s*u,v,d)
   insert('Canalón',A,rail,up,.908,.974,.037,.974,.014,2,16,-.011)
 }
 const edge=(u,v,d)=>cabin.side(1,.074+.557*u,.839-.076*v,d+.321*v)
 const flap=(u,v,d)=>cabin.side(1,.074+.557*u,.763-v*(.055+.054*sin(PI*u*9)**2),d+.32)
 for(let i=0;i<9;i++){
   const m=i%2?white:D
   insert('Lona de toldo',m,edge,[.1,1,0],i/9,(i+1)/9,0,1,.031,4,2,-.009)
   insert('Faldón ondulado',m,flap,[1,0,0],i/9,(i+1)/9,0,1,.031,6,2,-.014)
 }
 for(const u of [.046,.951]){
   bar('Soporte de toldo',metal,cabin.side(1,.074+.557*u,.383,-.007),edge(u,.99,.009),.012,body,8)
 }
 const pane=(u,v,d)=>cabin.side(1,.117+.473*u,.131+.623*v,d)
 insert('Guía de guillotina',metal,pane,[1,0,0],.011,.993,.786,.813,.038,14,1,.013)
 for(const x of [.04,.221,.422]){
   const [x0,y0,z0]=cabin.side(1,.128+x,.131,.066)
   bar('Bote de mostrador',x===.04?A:x===.221?white:D,[x0,y0-.013,z0],[x0,y0+.098,z0],.052,body,12,.045)
   bar('Tapadera',metal,[x0,y0+.091,z0],[x0,y0+.11,z0],.052,body,12,.05)
 }
 const desk=(u,v,d)=>cabin.side(1,.076+.557*u,.082+.053*v,d)
 relief('Mostrador',white,17,1,desk,[1,0,0],.236,-.033,D)
 const origin=cabin.crown(0,.463),g=detachable('Cucurucho',...origin)
 bar('Pie de emblema',metal,[0,-.058,0],[0,.046,0],.185,g,16,.124)
 bar('Barquillo',amber,[0,.039,0],[0,.385,0],.061,g,18,.174)
 bar('Borde de barquillo',white,[0,.319,0],[0,.371,0],.169,g,18,.184)
 for(const [x,y,z,r,m] of [[-.094,.455,.015,.157,white],[.094,.453,.027,.149,D],[0,.618,-.043,.144,A]]){
   // Six joined spherical patches avoid the pinched poles of a lathed scoop.
   for(let k=0;k<3;k++)for(const s of sides){
     const axis=[0,0,0];axis[k]=s
     const orb=surface('Bola de helado',m,5,5,(u,v)=>{
       const n=axis.slice()
       n[(k+1)%3]=2*u-1;n[(k+2)%3]=2*v-1
       const w=r/Math.hypot(...n)
       return [x+w*n[0],y+w*n[1],z+w*n[2]]
     },axis,g)
     const attr=orb.geometry.attributes,{position:p,normal:n}=attr
     for(let j=0;j<p.count;j++)n.setXYZ(j,(p.getX(j)-x)/r,(p.getY(j)-y)/r,(p.getZ(j)-z)/r)
   }
 }
 highStop(.939)
 for(const s of sides)outlet(s*c.opt.outletX,c.opt.outletY,.036)
}

function taxiTrim(c,a){
 const {body,sides,paint,accent:A,metal,ink,frame,glass,voidM:black,white,amber,tail,ruby,guide,
        box,bar,cabin,detachable,sidePt,mix,stops,top}=c
 const {front,rear,fore,aft,up,patch,insert,projector,diode,dir,hood,outlet,highStop,D,seam,well,map}=a
 box('Base de taxímetro',ink,0,1.437,-.069,.624,.083,.236,.027)
 box('Luminoso',white,0,1.546,-.068,.522,.183,.184,.035)
 for(const e of sides){
   const panel=(x,y,d)=>[e*x,1.456+y,-.068+e*(.092+d)]
   lettering('TAXI',panel,[0,0,e],ink,patch,0,.035,.119,.004)
 }
 const trunk=hood(-.711,-1.907)
 bar('Antena',ink,trunk,[trunk[0]-.05,trunk[1]+.518,trunk[2]-.232],.009,body,7,.004)
 const grill=(u,v,d)=>{
   const t=2*u-1
   return front(t*(.331+.085*v),.438+.269*v+.028*t*t,d+.024*(1-t*t))
 }
 insert('Marco de parrilla',metal,grill,fore,0,1,0,1,.027,15,4,-.03)
 insert('Fondo de parrilla',ink,grill,fore,.028,.972,.067,.927,.036,14,4,.023)
 for(let i=0;i<11;i++)insert('Barrote',metal,grill,fore,.07+i*.083,.091+i*.083,.073,.922,.045,1,4,.03)
 const intake=map(front,-.231,.231,.241,.321,-.041)
 well('Toma de aire',intake,fore,.012,frame,16,4)
 for(const [p,w,normal] of [[front,.816,fore],[rear,.837,aft]])insert('Banda de paragolpes',ink,p,normal,-w,w,.354,.44,.053,23,1,-.011)
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),side=(z,y,d)=>sidePt(z,y,s,d),axis=[s,0,0]
   insert('Portaópticas',metal,p,fore,.427,.797,.474,.706,.037,8,4,-.011)
   insert('Máscara de faro',black,p,fore,.444,.781,.491,.694,.044,8,3,.031)
   projector(p,s,.535,.605,.061,1,.061,.911)
   projector(p,s,.696,.605,.055,.53,.061,.911)
   insert('Indicador frontal',amber,p,fore,.474,.765,.498,.529,.064,6,1,.031)
   insert('Protector de morro',frame,p,fore,.286,.354,.251,.694,.134,2,7,-.02)
   const root=hood(s*.779,.795),g=detachable('Retrovisor',...root)
   bar('Pie de espejo',ink,[-s*.036,-.021,0],[s*.174,.103,-.052],.024,g,8)
   box('Coquilla',A,s*.192,.122,-.05,.207,.114,.146,.041,g)
   box('Espejo',glass,s*.191,.129,-.127,.177,.081,.012,.005,g)
   const band=(x,y,d)=>side(mix(-1.847,1.892,x),.813+.112*y+.044*(x*2-1)**2,d)
   patch('Cinturón',A,band,axis,0,1,0,1,.018,35,2)
   for(let j=0;j<32;j++)for(let k=0;k<2;k++)patch('Damero',white,band,axis,(j+(1-k)*.5)/32,(j+1-k*.5)/32,k*.5,(k+1)*.5,.024,1,1)
   for(const z of [-.919,-.185,.843]){
     seam('Corte de puerta',frame,side,axis,[[z,top(z,1)-.039],[z+.021,.691],[z+.04,.342],[z+.055,.226]],.006,.006)
   }
   for(const z of [-.719,-.051])insert('Tirador',metal,side,axis,z-.086,z+.083,.72,.759,.031,3,2,-.014)
   insert('Estribo',A,side,axis,-.925,.917,.193,.257,.031,13,1,-.016)
   const deck=dir(hood,s)
   const ridge=(u,v,d)=>deck(.411+.166*u+.006*v,1.057+1.388*u,d)
   patch('Arista de capó',frame,ridge,up,.012,1,0,1,.007,23,1)
   insert('Filete cromado',metal,p,fore,.436,.794,.389,.417,.061,8,1,.044)
   insert('Filete cromado',metal,q,aft,.342,.788,.392,.416,.061,8,1,.044)
   insert('Caja de piloto',ink,q,aft,.284,.817,.513,.787,.026,14,5,-.012)
   insert('Tulipa',ruby,q,aft,.309,.802,.538,.766,.037,12,4,.017)
   for(let i=0;i<3;i++){
     const x=.321+i*.159
     insert('Freno',tail,q,aft,x,x+.144,.651,.746,.051,4,2,.031)
     insert('Posición',guide,q,aft,x,x+.144,.608,.637,.052,4,1,.032)
     insert('Retroceso',i===0?white:i===2?amber:ruby,q,aft,x,x+.144,.551,.592,.05,4,1,.034)
   }
   stops.push(q(.55,.701,.064))
   outlet(s*.598,.226,.051)
 }
 highStop(.816)
}

function tukTrim(c,a){
 const {opt:o,body,sides,paint,seat,accent:A,metal,ink,frame,glass,white,amber,tail,ruby,guide,
        box,bar,cabin,relief,surface,detachable,sidePt,mix,stops,top}=c
 const {front,rear,fore,aft,up,patch,insert,projector,diode,dir,ring,oval,hood,outlet,highStop,D,seam}=a
 for(const s of sides){
   const p=dir(front,s),q=dir(rear,s),axis=[s,0,0],side=(z,y,d)=>sidePt(z,y,s,d)
   const pillar=(u,v,d)=>cabin.side(s,u,v,d)
   const cover=(u,v,d)=>pillar(u,.857+v*.143,d)
   relief('Faldón de capota',A,19,3,cover,axis,.036,-.023)
   patch('Ribete de capota',ink,cover,axis,.004,.993,.036,.122,.041,19,1)
   for(const x of [.012,.556,.993]){
     const [a,b,z]=pillar(x,0,.003)
     const [xx,h,zz]=pillar(x,.963,.008)
     bar('Arco de techo',ink,[a,b-.019,z],[xx,h,zz],.031,body,10)
     bar('Abrazadera cromada',metal,[a,b-.023,z],[mix(a,xx,.18),mix(b,h,.18),mix(z,zz,.18)],.036,body,10)
   }
   insert('Lateral de lona',A,pillar,axis,0,.113,.083,.851,.022,5,5,-.019)
   insert('Pasamanos',metal,pillar,axis,.015,.119,.416,.464,.027,3,2,.02)
   bar('Protección lateral',metal,[s*.575,.788,-1.188],[s*.562,.691,-.138],.028)
   bar('Apoyo',ink,[s*.562,.691,-.138],[s*.563,.34,-.103],.023)
   insert('Estribo',ink,side,axis,-.539,.52,.175,.234,.063,13,2,-.075)
   insert('Borde cromado',metal,side,axis,-.511,.489,.19,.203,.067,12,1,.054)
   const root=hood(s*.509,.976),g=detachable('Retrovisor',...root)
   bar('Pie de espejo',metal,[0,-.033,0],[s*.218,.225,.073],.015,g,8)
   box('Coquilla',paint,s*.226,.242,.074,.153,.128,.051,.023,g)
   box('Espejo',metal,s*.226,.245,.047,.136,.102,.014,.005,g)
   oval('Cerco de faro',metal,p,fore,.222,.732,.108,.104,.033,8,.017,body,-.012)
   projector(p,s,.222,.732,.069,1,.057)
   insert('Intermitente',amber,p,fore,.179,.281,.845,.866,.024,5,2,.003)
   insert('Alojamiento de piloto',ink,q,aft,.324,.511,.414,.763,.037,5,6,-.014)
   oval('Intermitente',amber,q,aft,.419,.673,.075,.059,.053,6,.012,body,.025)
   oval('Cuerpo de piloto',ruby,q,aft,.419,.529,.081,.086,.05,5,.008,body,.035)
   oval('Freno',tail,q,aft,.419,.529,.058,.065,.062,5,.018)
   ring('Posición',guide,q,aft,.419,.529,.076,.079,.064,.164,16)
   stops.push(q(.419,.529,.078))
   outlet(s*o.outletX,o.outletY,.037)
   for(let k=0;k<3;k++)insert('Entrada lateral',ink,side,axis,-1.315,-1.028,.719+k*.038,.737+k*.038,.018,9,1,-.008)
 }
 insert('Junquillo frontal',A,front,fore,-.317,.317,.871,.887,.016,15,2,-.011)
 const wf=(t,y,d)=>cabin.screen(1,t,y,d)
 bar('Limpia',ink,wf(-.31,.062,.027),wf(.066,.298,.029),.009)
 bar('Escobilla',ink,wf(-.221,.238,.041),wf(.458,.373,.036),.014)
 insert('Paragolpes',metal,rear,aft,-.524,.524,.294,.354,.063,17,2,-.011)
 insert('Franja',A,rear,aft,-.516,.516,.797,.847,.014,17,1,-.012)
 for(let i=0;i<4;i++)insert('Lama de motor',ink,rear,aft,-.257,.257,.651+.032*i,.668+.032*i,.024,11,1,-.004)
 for(const [name,w,h,z] of [['Conductor',.493,.576,.223],['Banqueta',1.019,.751,-.812]]){
   box(name+' · pedestal',ink,0,h-.162,z,w-.09,.284,.367,.039)
   box(name+' · asiento',seat,0,h,z,w,.124,.438,.051)
   box(name+' · respaldo',seat,0,h+.202,z-.19,w,.417,.128,.053,body,-.147)
   box(name+' · ribete',A,0,h-.021,z,w+.007,.024,.444,.011)
 }
 bar('Manillar',metal,[0,.448,.565],[0,.973,.642],.032)
 bar('Manillar',metal,[-.262,.974,.642],[.262,.974,.642],.019)
 for(const s of sides)bar('Puño',ink,[s*.217,.974,.642],[s*.342,.974,.642],.031)
 box('Piso',ink,0,.364,.039,1.08,.044,.678,.019)
 for(const y of [.765,.834])insert('Moldura frontal',metal,front,fore,-.098,.098,y-.011,y+.011,.031,6,1,-.014)
 highStop(.884)
}
