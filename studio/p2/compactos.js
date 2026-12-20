// P12. The three-door cars have their own long doors and shorter quarter
// lights. The two five-door designs use independent shut lines and roof rails.
export function compactCars(model){
 const common={street:'compact',poster:true,round:true,doors:4,spokes:10,pairs:true,bank:[4,.96]}
 model('stern-a','Stern A45','Compacto de tracción integral','f3efe9 c5e522 2d2c36 212335','STA045',
  [-2.2225,2.2225,1.414,.338,.243,.788,.139],[-1.4225,1.3065],
  [[-2.2225,.802,.935,.937],[-2.11,.856,.993,.981],[-1.876,.894,1.012,1.019],[-1.48,.925,.995,1.033],[-1.069,.902,.973,.991],[-.463,.878,.954,.958],[.16,.879,.924,.939],[.699,.891,.91,.936],[1.171,.927,.901,.955],[1.463,.933,.869,.94],[1.78,.907,.826,.896],[2.022,.863,.79,.827],[2.2225,.795,.742,.781]],
  [-2.114,.948,.798,-1.527,.293,.664,.066,.066],
  {...common,description:'Cinco puertas en blanco perla, parrilla de lamas verticales y un alerón negro sobre el portón.',arc:.057,spokes:14,
    plateY:.553,outletY:.253,outletX:.575,tip:[.11,.149],bend:[.203,.118,.147,.076],crease:.386})
 model('gulf-gt','Gulf GT','Compacto de tres puertas','df1929 fff5d8 d7d7d2 20202a','GULF07',
  [-2.134,2.134,1.442,.341,.233,.773,.143],[-1.411,1.226],
  [[-2.134,.796,.943,.965],[-2.028,.849,1.006,1.008],[-1.773,.895,1.021,1.029],[-1.426,.902,1.019,1.047],[-1.067,.882,1.002,1.013],[-.325,.863,.97,.975],[.345,.862,.934,.948],[.807,.88,.92,.952],[1.23,.903,.892,.97],[1.544,.895,.877,.935],[1.816,.878,.843,.879],[2.033,.832,.81,.822],[2.134,.789,.79,.801]],
  [-2.029,.906,.805,-1.642,.249,.682,.048,.046],
  {...common,description:'Techo largo, línea roja en la calandra y dos franjas marfil. Llantas pulidas de cinco palas.',
    doors:2,arc:.034,plateY:.471,outletY:.243,outletX:.558,tip:[.086,.114],spokes:5,pairs:false,bend:[.169,.087,.105,.045],crease:.43})
 model('b95','Bambino 95','Urbano italiano','fff1cf d42234 d41b29 2e2c36','BMB095',
  [-1.83,1.83,1.49,.312,.208,.715,.132],[-1.22,1.08],
  [[-1.83,.681,.908,.929],[-1.727,.753,.996,.985],[-1.545,.802,1.021,1.024],[-1.222,.827,1.024,1.043],[-.815,.804,.994,1.001],[-.19,.782,.956,.97],[.426,.788,.921,.936],[.842,.811,.892,.935],[1.146,.83,.851,.925],[1.459,.817,.811,.885],[1.668,.779,.772,.843],[1.83,.693,.729,.792]],
  [-1.721,.983,.737,-.989,.417,.597,.089,.097],
  {...common,description:'Carrocería corta de color vainilla, ópticas circulares superpuestas y cuadros rojos en los bajos.',
   doors:2,arc:.139,plateY:.552,outletY:.236,outletX:.462,tip:[.133,.149],spokes:12,pairs:false,bend:[.217,.141,.191,.119],crease:.284})
 model('suzuka','Suzuka R','Compacto japonés','ffd41b e52b39 282432 181d2a','SZK320',
  [-2.2785,2.2785,1.434,.349,.254,.817,.121],[-1.412,1.287],
  [[-2.2785,.809,.929,.947],[-2.155,.875,1.011,1.006],[-1.897,.922,1.049,1.051],[-1.489,.957,1.028,1.053],[-1.105,.921,1.008,1.013],[-.537,.888,.967,.968],[.005,.882,.939,.94],[.624,.898,.918,.929],[1.073,.947,.881,.961],[1.317,.961,.852,.966],[1.683,.94,.795,.897],[1.989,.902,.757,.806],[2.166,.867,.716,.763],[2.2785,.817,.696,.731]],
  [-2.06,1.162,.816,-1.089,.417,.648,.066,.068],
  {...common,description:'Capó con toma central, portón inclinado, gran ala de doble apoyo y tres salidas de escape.',
   arc:.062,plateY:.523,outletY:.243,outletX:.153,tip:[.135,.146],spokes:10,bend:[.254,.166,.184,.11],crease:.355})
}

const {sin,cos,PI,sqrt}=Math
export function compactTrim(c,a){
  const {opt:o,body,sides,paint,ink,accent:A,frame,voidM:black,metal,white,amber,rotor,guide,ruby,lamp,tail,red,
    box,bar,surface,relief,detachable,light,stops,cabin,back:B,nose:N,top,mix,width}=c
  const {hood,front,rear,up,fore,aft,patch,span,insert,oval,ring,well,seam,highStop,outlet,ribs,map,dir,projector,diode,roofLip}=a
  const stern=o.id==='stern-a',gulf=o.id==='gulf-gt',baby=o.id==='b95',sport=o.id==='suzuka'
  const base=o.base
  const lip=(u,v,d)=>front(width(N)*.965*(2*u-1),base+.049*v+.012*(2*u-1)**4,d)
  relief('Labio delantero',ink,28,2,lip,fore,.079,-.012,ink)
  if(!gulf)patch('Filo delantero',A,lip,fore,.004,.996,.08,.468,.083,28,1)
  // Upper grilles match the inner tip of each headlight. All vanes have
  // their returns seated inside the grille rather than standing in free space.
  if(stern){
    const p=(u,v,d)=>front((2*u-1)*(.335+.098*v+.028*sin(PI*v)),.429+.274*v+.037*(2*u-1)**2*(1-v),d)
    well('Calandra de lamas',p,fore,.017,ink,22,7)
    for(let i=-7;i<=7;i++)insert('Aleta de calandra',metal,p,fore,.49+.058*i,.506+.058*i,.092,.914,.031,1,5,.018)
    oval('Medallón',black,front,fore,0,.562,.088,.088,.037,8,.005,body,.017)
    ring('Bisel de insignia',metal,front,fore,0,.562,.083,.083,.044,.101,24)
    for(const s of sides)seam('Compás',metal,front,fore,[[s*.004,.608],[s*.045,.545]],.051,.012)
    patch('Traviesa de escudo',metal,front,fore,-.035,.035,.536,.548,.052,4,1)
    well('Entrada inferior',map(front,-.393,.393,.201,.371,-.072,.014),fore,.027)
  }else if(gulf){
    well('Calandra delgada',map(front,-.355,.355,.592,.772,.035,-.012),fore)
    patch('Línea GT',red,front,fore,-.405,.405,.688,.703,.029,16,1)
    const inlet=map(front,-.487,.487,.214,.494,-.076,.016)
    well('Toma central',inlet,fore,.016,frame,18,4)
    ribs(inlet,fore,4,.09,.91,.026)
    oval('Escudo',metal,front,fore,0,.677,.069,.069,.032,7,.011,body,.009)
    oval('Fondo de escudo',ink,front,fore,0,.678,.056,.056,.04,6,.006)
    seam('Insignia',metal,front,fore,[[-.028,.703],[-.006,.651]],.049,.011)
    seam('Insignia',metal,front,fore,[[.006,.651],[.029,.703]],.049,.011)
  }else if(baby){
    well('Boca inferior',map(front,-.418,.418,.231,.442,.066,.034),fore,.019,ink,20,5)
    const brow=(u,v,d)=>front(.648*(u-.5),.596+.046*v+.034*(2*u-1)**2,d)
    well('Bigote de proa',brow,fore,.017,metal,16,2)
    patch('Listón de proa',metal,brow,fore,.032,.968,.409,.649,.024,16,1)
    oval('Cerco del escudo',metal,front,fore,0,.627,.064,.066,.03,8,.004,body,.014)
    oval('Escudo de esmalte',A,front,fore,0,.627,.055,.057,.035,7,.012)
  }else{
    well('Parrilla superior',map(front,-.467,.467,.449,.668,.083,.009),fore,.017,ink,18,4)
    insert('Antifaz',ink,front,fore,-.415,.415,.588,.686,.027,18,3,.014)
    well('Intercooler',map(front,-.417,.417,.201,.418,-.054,.008),fore,.021)
    patch('Línea de parrilla',A,front,fore,-.44,.44,.587,.599,.04,22,1)
    oval('Emblema lacado',A,front,fore,0,.611,.062,.05,.041,6,.007,body,.03)
    seam('Inicial',white,front,fore,[[-.024,.59],[.024,.631]],.052,.012)
    // Recess and body-coloured lip share the curvature of the bonnet.
    const scoop=(u,v,d)=>hood((2*u-1)*(.201+.058*v),1.319+.281*v,d+.052*v)
    relief('Toma sobre el capó',paint,18,5,scoop,up,.009,-.064,paint)
    const mouth=(u,v,d)=>{
      const x=.467*(u-.5),z=1.602+d
      return hood(x,z,.006+.042*v*(1-.17*(2*u-1)**2))
    }
    relief('Boca de admisión',black,14,2,mouth,fore,.007,-.029,frame)
  }
  for(const s of sides){
    const p=dir(front,s),q=dir(rear,s)
    if(gulf){
      for(const [x0,x1] of [[.038,.223],[.243,.257]]){
        // Physical width held constant from the bonnet to the narrower roof.
        patch('Franja de capó',A,hood,up,s*x0,s*x1,o.cabin.low[1]-.01,N,.008,3,20)
        patch('Franja de techo',A,cabin.crown,up,s*x0/.682,s*x1/.682,0,1,.007,3,16)
        patch('Franja de portón',A,hood,up,s*x0,s*x1,B,o.cabin.low[0],.008,3,5)
        for(const [fn,hint,y0,y1] of [[p,fore,.508,.58],[p,fore,.774,.791],[q,aft,.557,.941]]){
          patch('Franja de defensa',A,fn,hint,x0,x1,y0,y1,.005,3,7)
        }
      }
    }
    if(baby){
      // Tall two-storey lights with an independent DRL below the main cup.
      const main=(x,y,d)=>p(x,y,d-.271*(y-.647))
      oval('Carcasa ovoide',ink,main,fore,.526,.647,.133,.116,.035,10,.005,body,-.046)
      ring('Aro de faro',metal,main,fore,.526,.647,.127,.11,.043,.109,32)
      projector(main,s,.532,.655,.067,1,.048,1.036)
      oval('Luz auxiliar',ink,p,fore,.505,.455,.078,.064,.021,8,.005,body,-.012)
      diode(p,s,(u,v)=>[.505+(.053+.011*v)*cos(2*PI*u),.455+(.043+.011*v)*sin(2*PI*u)],.36,.029,24)
      oval('Testigo ámbar',amber,p,fore,.505,.455,.024,.018,.031,5,.005)
      oval('Hueco antiniebla',ink,p,fore,.557,.305,.103,.081,.02,7,.004,body,-.012)
      const brake=(u,v,d)=>p(.436+.216*u-.013*v,.224+.16*v-.018*u,d)
      for(const j of [0,1])patch('Aleta de freno',ink,brake,fore,.044,.21,.36*j+.19,.36*j+.32,.031,4,1)
      projector(p,s,.557,.305,.033,.182,.028)
      patch('Remate de toma',A,p,fore,.406,.636,.208,.228,.036,7,1)
    }else{
      const lens=(u,v,d)=>{
        const t=2*u-1
        if(stern)return p(.419+.345*u+.027*(v-.5)-.034*u**5*(1-v),.617+.052*u+.159*(v-.5)*(1-.436*u-.236*t**6)-.021*sin(PI*u),d)
        if(gulf)return p(.363+.393*u+.024*(v-.5),.676+.033*u+.163*(v-.5)*(1-.261*u-.217*t**6)-.007*sin(PI*u),d)
        return p(.401+.382*u+.068*(v-.5),.597+.042*u+.127*(v-.5)*(1-.34*u-.136*t**6)-.012*sin(PI*u),d)
      }
      relief('Carcasa de óptica',frame,17,5,lens,fore,.019,-.012,ink)
      patch('Pantalla de óptica',black,lens,fore,.017,.979,.05,.95,.024,16,4)
      if(stern){
        projector(p,s,.552,.602,.044,1,.031)
        projector(p,s,.461,.605,.026,.43,.029)
        diode(lens,s,(u,v)=>[.067+.852*u,.783+.089*v-.493*u**9+.082*sin(PI*u)],.41,.042,22)
        patch('Intermitente',amber,lens,fore,.856,.954,.21,.312,.032,4,1)
        const scoop=map(p,.449,.747,.217,.492,.016,-.016)
        well('Toma de esquina',scoop,fore,.023,ink,11,4)
        ribs(scoop,fore,3,.206,.871,.041)
        insert('Deriva frontal',ink,scoop,fore,.728,.804,.016,.986,.055,2,4,.018)
      }else if(gulf){
        for(const [x,r,power] of [[.465,.039,1],[.631,.034,.437]]){
          const y=.668+.076*(x-.463)
          projector(p,s,x,y,r,power,.031)
          diode(p,s,(u,v)=>[x-(.057+.011*v)*cos(PI*u),y+.018-(.076+.012*v)*sin(PI*u)**.54],.31,.041,18)
        }
        insert('Ceja de óptica',red,lens,fore,.024,.908,.796,.884,.039,14,1,.022)
        patch('Indicador',amber,lens,fore,.871,.953,.264,.425,.034,4,1)
        const air=map(p,.528,.736,.227,.48,-.013,-.009)
        well('Foso lateral',air,fore,.017)
        for(let j=0;j<3;j++)insert('Aleta de esquina',ink,air,fore,-.074,.912-.122*j,.154+.293*j,.246+.293*j,.046,7,2,.009)
        patch('Luz antiniebla',white,air,fore,.816,.896,.185,.719,.037,2,5)
      }else{
        // Seven discrete jewel cells in a slim, swept black mask.
        for(let j=0;j<7;j++){
          const x=.065+.12*j
          insert('Celdilla LED',rotor,lens,fore,x,x+.105,.337,.816,.031,2,2,.023)
          const led=insert('Lupa de cruce',lamp,lens,fore,x+.017,x+.089,.438,.724,.036,2,2,.029)
          led.userData.projector=true
          light(led,s,j===2?1:.42)
        }
        diode(lens,s,(u,v)=>[.035+.917*u,.096+.132*v+.497*u**10],.39,.038,18)
        const cheek=(u,v,d)=>p(.476+.292*u+.018*v,.194+.281*v+.038*u*(1-v)-.073*v*(1-u)**4,d)
        well('Toma de aire lateral',cheek,fore,.031,ink,13,5)
        projector(p,s,.659,.322,.049,.196,.043)
        insert('Nervio de parachoques',paint,cheek,fore,.03,.339,.456,.531,.049,4,1,.023)
        seam('Vivo de esquina',A,p,fore,[[.495,.194],[.69,.219],[.772,.276]],.051,.015)
      }
    }
    // Tail lamps run to the painted quarter, safely outside the plate mount.
    if(baby){
      const lens=(u,v,d)=>q(.546+.185*(u-.5)*(1-.22*(2*v-1)**6),.713+.302*(v-.5)*(1-.158*(2*u-1)**6)+.012*u,d)
      relief('Junta de piloto',frame,10,14,lens,aft,.013,-.014)
      insert('Tulipa rectangular',ruby,lens,aft,.039,.96,.033,.968,.022,9,10,.01)
      insert('Freno',tail,lens,aft,.082,.92,.76,.928,.028,8,2,.018)
      for(const v of [.105,.815])patch('Posición vertical',guide,lens,aft,v,v+.082,.186,.742,.029,2,5)
      insert('Isla de esmalte',paint,lens,aft,.226,.78,.222,.687,.03,5,5,.016)
      patch('Marcha atrás',white,lens,aft,.152,.845,.071,.141,.027,8,1)
      stops.push(q(.54,.816,.031))
      oval('Catadióptrico',ruby,q,aft,.548,.371,.093,.032,.022,5,.004,body,-.012)
    }else{
      const lens=(u,v,d)=>{
        const t=2*u-1
        if(stern)return q(.265+.506*u+.018*(v-.5),.755+.046*u+.129*(v-.5)*(.55+.576*u-.274*t**6)-.027*sin(PI*u),d)
        if(gulf)return q(.283+.471*u+.038*(v-.5),.75+.027*u+.167*(v-.5)*(1-.157*t**6),d)
        return q(.379+.404*u-.032*(v-.5),.757+.049*u+.132*(v-.5)*(1-.29*t**6),d)
      }
      relief('Bisel de piloto',ink,16,4,lens,aft,.014,-.011)
      insert('Tulipa ahumada',ruby,lens,aft,.022,.976,.064,.934,.023,15,4,.012)
      if(stern){
        for(const x of [.194,.485,.747])insert('Freno',tail,lens,aft,x,x+.162,.465,.704,.029,4,2,.017)
        patch('Hilo de posición',guide,lens,aft,.084,.934,.752,.842,.03,14,1)
        patch('Marcha atrás',white,lens,aft,.424,.897,.193,.321,.028,8,1)
      }else if(gulf){
        for(const x of [.068,.506]){
          insert('Freno',tail,lens,aft,x,x+.401,.631,.864,.029,7,2,.017)
          patch('Perfil de luz',guide,lens,aft,x+.014,x+.365,.182,.297,.03,7,1)
          patch('Retorno de luz',guide,lens,aft,x+.294,x+.361,.32,.616,.03,2,3)
          patch('Reversa',white,lens,aft,x+.046,x+.242,.364,.509,.028,4,1)
        }
      }else{
        insert('Freno',tail,lens,aft,.058,.931,.54,.832,.029,14,2,.017)
        patch('Reversa',white,lens,aft,.472,.876,.243,.408,.028,6,2)
        const turn=(u,v,d)=>q(.696+.064*v+.032*sin(PI*u)-.162*u*u-.029*u*v,.791-.176*sin(u*PI*.548)-.041*u-.038*v*u,d)
        relief('Cola en C',ruby,12,3,turn,aft,.025,-.009)
        patch('Retorno de posición',guide,turn,aft,.053,.903,.263,.723,.031,12,1)
      }
      stops.push(lens(.607,.714,.034))
      const vent=map(q,.489,.742,.253,sport?.515:.378,-.039,.008)
      well('Extractor posterior',vent,aft,.014,ink,10,4)
      insert('Catadióptrico',ruby,vent,aft,.135,.856,.709,.858,.024,8,2,.012)
    }
    if(!sport){
      const x=o.outletX
      if(stern)for(const j of [-1,1])outlet(s*(x+.063*j),o.outletY,.054)
      else outlet(s*x,o.outletY,baby?.065:.061)
    }else outlet(s*.149,.25,.066)
  }
  // Pressed tailgate, split reflector panel and trim just above the
  // registration recess. Keep every profile outside the plate footprint.
  const line=baby?.403:gulf?.34:sport?.392:.411
  const end=baby?.397:gulf?.47:sport?.433:.527
  for(const s of sides){
    const q=dir(rear,s)
    const gate=(x,y,d)=>q(x,y,d)
    const path=baby?[[.405,.863],[.376,.73],[.381,.504],[.349,.419],[.304,line],[0,line]]:
      gulf?[[.51,.907],[.474,.844],[.438,.644],[.459,.445],[.406,line],[0,line]]:
      sport?[[.601,.906],[.537,.844],[.46,.676],[.425,.464],[.359,line],[0,line]]:
      [[.586,.916],[.551,.851],[.488,.675],[.471,.505],[.414,line],[0,line]]
    seam('Contorno de portón',frame,gate,aft,path,.007,.006)
    const face=(u,v,d)=>q(mix(end-.077,width(B)-.028,u),line-.039+.031*v+.018*u*u,d)
    patch('Pliegue de defensa',frame,face,aft,.022,.974,.041,.274,.008,11,1)
    const cheek=(u,v,d)=>q(.271+.051*u+.042*v,.035+.129*v+o.plateY-.103,d)
    insert('Embocadura de matrícula',rotor,cheek,aft,.125,.214,0,1,.005,1,4,-.004)
  }
  const handle=o.plateY+.106
  insert('Tirador de portón',baby?metal:frame,rear,aft,-.218,.218,handle-.014,handle+.013,.025,13,2,-.004)
  const badge=baby?.784:gulf?.739:sport?.738:.754
  oval('Escudo trasero',metal,rear,aft,0,badge,.056,.052,.022,7,.004,body,-.003)
  oval('Centro de escudo',sport||baby?A:ink,rear,aft,0,badge,.044,.04,.026,6,.007)
  const diffuser=map(rear,-.692,.692,base+.008,sport?.34:.309,-.071,.011)
  well('Difusor',diffuser,aft,.021,ink,24,4)
  for(const s of sides)for(const x of sport?[.296,.407]:[.161,.328])insert('Aleta de difusor',frame,rear,aft,s*x,s*(x+.019),base+.009,base+.145,.072,1,4,.012)
  if(sport){
    outlet(0,.249,.053)
    // Uprights sit on the actual raised lip below the split rear screen.
    const z=B+.143,h=1.254,g=detachable('Alerón',0,h,z)
    const pt=(u,v,k)=>{
      const t=2*u-1
      return [.779*t,.026*sin(PI*v)-.037*t*t-.018*v-k*.025,.227*(v-.5)+.079*t*t]
    }
    for(const j of [0,1]){
      surface('Ala de portón',ink,24,4,(u,v)=>pt(u,v,j),[0,1-2*j,0],g)
      surface('Canto de ala',ink,24,1,(u,v)=>pt(u,j,v),[0,0,2*j-1],g)
      surface('Tapa de ala',ink,4,1,(u,v)=>pt(j,u,v),[2*j-1,0,0],g)
      const s=j*2-1,x=.718*s
      const floor=hood(x,z+.039)[1]-h
      bar('Montante lateral',paint,[x,floor-.012,.028],[x,-.037,.049],.037,g,8,.048)
      box('Deriva amarilla',paint,s*.775,-.058,.071,.039,.132,.275,.012,g)
    }
    patch('Banda de luneta',ink,(t,v,d)=>cabin.screen(0,t,v,d),[0,1,-1],-.915,.915,.216,.344,.021,24,3)
    roofLip(.127,.952,.012,ink)
  }else roofLip(stern?.271:baby?.186:.154,stern?1:.974,stern?.085:.016,stern?ink:paint)
  highStop(baby?.888:.903,B-.009)
}
