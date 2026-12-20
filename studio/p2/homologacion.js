// P09 · The road-going cars. All distances are local P2 metres, +Z forward.
// Face, deck and side maps wrap the actual body rather than a tangent plane.
const {sin,cos,sqrt,abs,PI,pow}=Math
const up=[0,1,0],fore=[0,0,1],aft=[0,0,-1]
const oval=(a,b)=>[a*sqrt(1-b*b*.5),b*sqrt(1-a*a*.5)]
export function homologation(c,{D,hood,frontPt,disk,slot,highStop,ductPanel}){
  const {opt:o,sides,body,box,bar,paint,ink,frame,metal,white,voidM:black,amber,glass,
    accent:A,ruby,tail,guide,lamp,light,stops,rotor,visor,group,flaps,detachable,
    rearPt,sidePt,top,depth,width,mix,surface,relief,graphic,cabin,strip}=c
  const {id,nose:N,back:B,base,rear,front}=o
  const mcl=id==='woking',clk=id==='stern',cat=id==='jag',gt1=id==='nord'
  const start=o.cabin.low[1]
  const layer=(n,m,map,dir,x0,x1,y0,y1,d,nx=12,ny=2,parent=body)=>
    surface(n,m,nx,ny,(u,v)=>map(mix(x0,x1,u),mix(y0,y1,v),d),dir,parent)
  // The bezel has a recessed return, a silver face and a compressible black gasket.
  function bezel(map,dir,x,y,rx,ry,z,mat=metal,seg=18){
    return surface('Bisel de parábola',mat,seg,2,(u,v)=>{
      const t=u*2*PI,k=v===0?1.03:v===.5?.99:.835
      return map(x+rx*k*cos(t),y+ry*k*sin(t),z+(v===0?-.009:v===.5?.004:.006))
    },dir)
  }
  function round(name,m,map,dir,x,y,rx,ry,d,n=8,bow=.004,parent=body){
    return surface(name,m,n,n,(u,v)=>{
      const [a,b]=oval(2*u-1,2*v-1)
      return map(x+rx*a,y+ry*b,d+bow*(1-a*a-b*b))
    },dir,parent)
  }
  function optic(p,s,x,y,rx,ry,z,primary=true,dir=up){
    bezel(p,dir,x,y,rx,ry,z,metal)
    round('Goma de óptica',black,p,dir,x,y,rx*.868,ry*.868,z+.006,6)
    const lens=round('Proyector de cristal',lamp,p,dir,x,y,rx*.742,ry*.742,z+.012,8,.01)
    lens.userData.projector=true
    light(lens,s,primary?1:.54)
  }
  function well(name,p,dir,depth=.019,mat=ink,n=12,h=4){
    relief(name,mat,n,h,p,dir,depth,-.009,frame)
    layer('Fondo de conducto',black,p,dir,.035,.965,.083,.917,depth+.004,n,h)
  }
  function groove(name,m,points,map,d,dir,w=.007,n=6){
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[x,y]=points[i]
      const k=w/Math.hypot(x-a,y-b)
      surface(name,m,n,1,(u,v)=>map(mix(a,x,u)+(y-b)*k*(v-.5),mix(b,y,u)-(x-a)*k*(v-.5),d),dir)
    }
  }
  function scoop(w,rise,v0,v1){
    const at=(u,v,d=0)=>{
      const a=2*u-1,t=a*w*(1-.22*v)/o.cabin.high[2]
      const [x,y,z]=cabin.crown(t,mix(v0,v1,v),.002)
      return [x,y+rise*(1-v*v)*(.99-.18*a*a-.17*a**8)+d,z+.038*(1-v)]
    }
    surface('Espina de admisión',paint,12,10,at,up)
    for(const j of [0,1])surface('Flanco de admisión',paint,10,2,(u,v)=>{
      const [x,y,z]=at(j,u)
      return [x,y-v*(rise*(1-u*u)*.68+.012),z]
    },[2*j-1,0,0])
    const p=(u,v,d)=>{
      const [x,y,z]=at(.5+(u-.5)*(1-.05*v),0)
      return [x,mix(cabin.crown(x/o.cabin.high[2],v0,0)[1]-.009,y,v),z+d]
    }
    layer('Labio de admisión',paint,p,fore,0,1,0,1,0,12,3)
    layer('Boca de admisión',black,p,fore,.074,.926,.18,.84,.006)
    layer('Fondo de toma',frame,p,fore,.09,.91,.16,.265,.008)
  }
  // Closed, cambered airfoil. An integrated bridge follows the rear shoulders.
  function aero(w,z,chord,y,fall,integral){
    const g=detachable('Alerón',0,y,z)
    const end=integral?.91:.525
    function foil(t,u,j){
      const f=abs(t),k=integral?f**10:0
      return [w*t,-fall*t*t-.092*k+.019*sin(PI*u)-.024*u-j*(.025+.019*sin(PI*u)+.026*k),
        (u-.5)*chord+.089*t*t+.071*k]
    }
    for(const j of [0,1]){
      surface('Perfil de ala',integral?paint:ink,32,4,(u,v)=>foil(2*u-1,v,j),[0,1-2*j,0],g)
      surface('Canto de ala',integral?paint:frame,32,1,(u,v)=>foil(2*u-1,j,v),[0,0,2*j-1],g)
      if(!integral)surface('Testero',ink,4,1,(u,v)=>foil(2*j-1,u,v),[2*j-1,0,0],g)
    }
    for(const s of sides){
      if(integral){
        const abut=(u,v,j)=>{
          const [x,h,a]=foil(s,u,j)
          const px=x-s*(.133*v*v+.045*j*v),q=z+a+.042*v
          return [px,mix(h,hood(px,q)[1]-y-.021,v),q-z]
        }
        for(const j of [0,1]){
          surface('Estribo del puente',paint,5,7,(u,v)=>abut(u,v,j),[s*(1-j*2),0,0],g)
          surface('Cierre del puente',paint,7,1,(u,v)=>abut(j,u,v),[0,0,2*j-1],g)
        }
      }else{
        const x=s*end,h=hood(x,z)[1]-y-.028
        const stile=(u,v,j)=>[x+s*(.037*j-.019+.047*v),mix(h,-.028,v),
          (u-.5)*chord*(.99-.40*v)+.06*(1-v)]
        for(const j of [0,1]){
          surface('Montante de ala',ink,2,4,(u,v)=>stile(u,v,j),[s*(j*2-1),0,0],g)
          surface('Canto de montante',frame,4,1,(u,v)=>stile(j,u,v),[0,0,2*j-1],g)
        }
        box('Deriva de carbono',ink,s*w,-.046,.087,.026,mcl?.151:.182,chord+.035,.011,g,.09)
      }
    }
  }
  const shoulder=(s)=>(z,y,d)=>sidePt(z,y,s,d)
  const deck=(s)=>(x,z,d)=>hood(s*x,z,d)
  const doorA=rear+o.rearArch+.067,doorB=front-o.arch-.067
  for(const s of sides){
    const side=shoulder(s),hint=[s,0,0]
    const a=doorA,b=doorB
    const joints=mcl?[[a+.47,.789],[a+.415,.658],[a+.914,.19],[b-.054,.583],[b,.759]]:
      clk?[[a+.283,.806],[a+.168,.428],[a+.225,.372],[b-.29,.372],[b-.177,.733],[b-.152,.784]]:
      cat?[[a+.042,.822],[a+.092,.507],[a+.233,.239],[b-.054,.231],[b,.727]]:
      [[a+.297,.843],[a+.326,.45],[a+.392,.25],[a+.476,.218],[b-.141,.219],[b-.089,.772]]
    groove('Junta de puerta',frame,joints,side,.009,hint,.008,10)
    const handle=joints[0][0]+(gt1?.196:.048),hy=top(handle,1)-.078
    round('Hueco del cierre',ink,side,hint,handle,hy,cat?.043:.077,.026,.015,6)
    round('Cierre enrasado',mcl?metal:paint,side,hint,handle,hy+.005,cat?.029:.06,.016,.024,5)
    // The GT1 stalk rises from the wing. The other three mount by the A-pillar.
    const mz=gt1?1.21:start-.151,mx=gt1?.793:width(mz)-.086
    const mirror=detachable('Retrovisor',...hood(s*mx,mz))
    const h=gt1?.196:mcl?.139:.108,x=gt1?.119:mcl?.114:.128
    bar('Soporte',gt1?ink:paint,[-s*.018,-.036,0],[s*(x-.036),h-.018,.004],.024,mirror,10,.017)
    const shell=(a,b,d)=>[s*(x+a),h+b,.004+d-.31*a]
    round('Carcasa',paint,shell,fore,0,0,.089,.052,0,10,.079,mirror)
    round('Junta de espejo',ink,shell,aft,0,0,.089,.052,0,8,-.009,mirror)
    round('Espejo',glass,shell,aft,0,0,.076,.041,-.01,7,-.005,mirror)
    const skirt=(u,v,d)=>side(mix(a-.053,b+.043,u),base+.113*v+.033*(2*u-1)**8,d+.053*(1-v)**2)
    relief('Estribo moldeado',paint,16,3,skirt,hint,.014,-.027,paint)
    layer('Filo de carbono',ink,skirt,hint,0,1,.005,.204,.02,19,1)
    const x0=o.outletX
    for(const dx of mcl?[-.052,.052]:[0]){
      const x=s*(x0+dx),r=mcl?.048:cat?.07:.078,y=o.outletY,z=rearPt(x,y,.074)[2]
      disk('Embellecedor',metal,x,y,z+.172,r,.172,-1)
      disk('Cola de escape',black,x,y,z+.018,r*.785,.02,-1)
    }
  }
  const lip=(u,v,d)=>c.capAt(N,(2*u-1)*.997,base+.006+.034*v,d)
  relief('Splitter',ink,32,1,lip,fore,.039,-.025,frame)
  const tray=(u,v,d)=>rearPt((u*2-1)*.709,base+.012+.098*v+.032*(2*u-1)**4,d)
  relief('Extractor',ink,24,2,tray,aft,.018,-.012,frame)
  for(const i of [-3,-2,-1,1,2,3])box('Canal del difusor',frame,i*.197,base+.046,B+.136,.015,.119,.35,0,body,.139)
  if(mcl){
    aero(.882,B+.218,.248,1.121,.007,false)
    scoop(.148,.082,.822,.13)
    // Five separate bumper apertures, stay bolts and a removable middle nose.
    slot(1,.25,-.214,.214,.112,black,.016,.021)
    slot(1,.17,-.078,.078,.012,frame,.022)
    for(const s of sides){
      const head=(u,v,d)=>hood(s*(.391+.368*u+.079*v-.055*u*v-.016*(1-u)**6),
        1.562+.348*v+.02*(1-u)-.038*u**4+.014*(1-v)*(2*u-1)**2,d)
      well('Faro trapezoidal',head,up,.015,visor,14,8)
      optic(head,s,.691,.434,.201,.32,.029)
      optic(head,s,.306,.431,.175,.281,.029,false)
      layer('Reflejo de cubierta',rotor,head,up,.111,.897,.914,.935,.024)
      const vent=(u,v,d)=>frontPt(s*(.337+.359*u-.021*v),.235+.161*(v-.5)*sqrt(1-.36*(u*2-1)**8),d)
      well('Conducto de freno',vent,fore,.014,paint)
      slot(s,.243,.259,.284,.118,black,.015,.004)
      const ticker=(u,v,d)=>hood(s*(.419+.227*u),2.013+.064*v-.047*u,d)
      well('Marco de intermitente',ticker,up,.011,frame,9,2)
      layer('Intermitente delantero',amber,ticker,up,.063,.67,.183,.89,.023)
      layer('Posición delantera',white,ticker,up,.69,.921,.183,.89,.023)
      for(let j=0;j<3;j++){
        const z=1.251+j*.073
        const port=(u,v,d)=>hood(s*(.598+.188*u),z+.032*v+.011*sin(PI*u),d)
        layer('Lama de aleta',black,port,up,0,1,0,1,.01,8,2)
        layer('Labio extractor',D,port,up,0,1,.061,.214,.014,8,1)
      }
      groove('Junta de maletero',ink,[[.303,1.19],[.26,1.586],[.158,1.931],[0,1.962]],deck(s),.008,up,.006,9)
      const cut=(u,v,d)=>{
        const z=mix(-1.096,.616,u),mid=.415+.185*(1-u)
        return sidePt(z,mid+(v-.54)*(.256-.211*u)+.011*sin(u*PI),s,d)
      }
      const hint=[s,0,0]
      for(const sign of [-1,1]){
        const panel=(u,v,d)=>{
          const l=mix(.017,.991,u)
          return cut(l,.508+sign*(.046+.422*v),d+.01+.047*(1-v)*sin(PI*u))
        }
        layer('Sombra de canal',frame,panel,hint,0,1,.12,.946,.007,14)
        surface('Aleta cóncava',paint,18,4,(u,v)=>{
          const edge=.186+.779*(1-u)**8
          return panel(.016+.98*u,mix(edge,.993,v),.016)
        },hint)
      }
      const blade=(u,v,d)=>cut(u,.473+.098*v,d+.046*sin(PI*u))
      relief('Cuchilla de puerta',paint,12,2,blade,hint,.039,-.039,paint)
      ductPanel(s,[[-1.132,.226],[-1.101,.351],[-.936,.307],[-.907,.209]],.021,'Freno posterior')
      // Glazing either side of the induction spine ends in a finned V12 cover.
      const rearGlass=(u,v,d)=>cabin.screen(0,s*(.105+.791*u),.07+.89*v,d)
      layer('Paño de motor',visor,rearGlass,[0,1,-1],.073,.903,.084,.806,.021,14,6)
      for(let j=0;j<4;j++){
        const x=.204+j*.063
        layer('Rejilla del V12',ink,deck(s),up,x,x+.048,-2.065,-1.758,.011,2,7)
      }
      for(let j=0;j<2;j++){
        const y=.381+.069*j
        for(const [a,b] of [[.036,.373],[.415,.763]])slot(s,y,a,b,.034,black,.016,0,B,'Respiradero trasero')
      }
      const panel=(u,v,d)=>rearPt(s*(.305+.498*u),.605+(v-.5)*.177*sqrt(1-.56*u**8),d)
      well('Paño de pilotos',panel,aft,.014,frame)
      for(let j=0;j<2;j++){
        const x=s*(.503+.188*j),y=.61,r=.078
        bezel(rearPt,aft,x,y,r,r,.028,ink)
        round('Tulipa circular',j?amber:ruby,rearPt,aft,x,y,r*.878,r*.864,.033)
        round(j?'Núcleo de posición':'Freno',j?amber:tail,rearPt,aft,x,y,r*.664,r*.682,.041)
        round('Reflejo de piloto',j?amber:guide,rearPt,aft,x,y+.016,.034,.01,.05,4)
        if(!j)stops.push(rearPt(x,y,.052))
      }
    }
    const bonnet=(u,v,d)=>hood((2*u-1)*(.018+.164*v*v),mix(1.654,1.259,v),d+.021*v**3)
    layer('Pliegue central',paint,bonnet,up,0,1,0,1,.009,8,10)
    layer('Toma NACA',ink,bonnet,up,.053,.947,.607,.96,.015,10,4)
    layer('Labio de toma',frame,bonnet,up,.056,.944,.882,.955,.02)
    const centre=(u,v,d)=>cabin.screen(0,(2*u-1)*.162,v,d)
    layer('Cubierta central',paint,centre,[0,1,-1],0,1,.022,1,.026,6,16)
    for(const s of sides)for(let i=0;i<3;i++)
      layer('Respiradero longitudinal',ink,centre,[0,1,-1],s<0?.103:.795,s<0?.205:.897,.094+.19*i,.241+.19*i,.032,2,4)
    slot(1,.226,-.273,.273,.166,black,.021,.042,B,'Placa térmica')
    slot(1,.603,-.382,.382,.218,black,.011,.004,B,'Rejilla entre pilotos')
    for(let j=0;j<4;j++)slot(1,.526+.045*j,-.374,.374,.011,frame,.018,.001,B,'Lama del radiador')
    highStop(.769,B-.012)
  }
  if(clk){
    aero(.954,B+.221,.247,1.083,.026,true)
    scoop(.191,.137,.934,.035)
    const grille=(u,v,d)=>{
      const t=2*u-1
      const x=t*(.336+.087*v)*sqrt(1-.068*(2*v-1)**6)
      const z=2.404-.315*v+.014*t*t
      return hood(x,z,d+.025*v*(1-v))
    }
    well('Calandra trapezoidal',grille,up,.023,metal,18,8)
    for(let i=0;i<5;i++){
      const y=.13+i*.16
      layer('Lama cromada',metal,grille,up,.043,.957,y,y+.033,.034,16,1)
    }
    layer('Nervio de calandra',metal,grille,up,.489,.511,.036,.962,.036,2,9)
    const centre=(u,v,d)=>frontPt((u*2-1)*(.484+.068*v),.242+(v-.5)*.181*sqrt(1-.485*(2*u-1)**8),d)
    well('Radiador central',centre,fore,.016,paint)
    for(let j=0;j<9;j++){
      const a=.094+j*.1
      layer('Malla de radiador',frame,centre,fore,a,a+.007,.133,.814,.022,1,3)
    }
    for(const s of sides){
      // Large outboard and smaller, lower inboard reflectors are separate ovals.
      for(const j of [0,1]){
        const x=j?.711:.511,z=j?2.209:2.252,rx=j?.108:.076,rz=j?.142:.099
        const lens=(u,v,d)=>hood(s*(x+rx*u-.012*v),z+rz*v,d)
        round('Junta de óptica',ink,lens,up,0,0,1.08,1.073,.016,11)
        bezel(lens,up,0,0,1.012,1.012,.026,metal,24)
        round('Fondo de parábola',rotor,lens,up,0,0,.921,.926,.031)
        optic(lens,s,0,-.027,.808,.827,.036,!!j)
        for(let i=0;i<4;i++){
          const a=(i-1.5)*.255
          layer('Estría de cristal',metal,lens,up,a,a+.022,.61,.764,.045,1,3)
        }
      }
      const air=(u,v,d)=>frontPt(s*(.714+.121*u+.012*v),.246+.168*(v-.5),d)
      well('Conducto exterior',air,fore,.014,paint,6)
      layer('Divisor vertical',metal,air,fore,.462,.515,0,1,.024,1,3)
      optic(frontPt,s,s*.62,.213,.046,.046,.021,false,fore)
      groove('Hombro de capó',paint,[[.407,2.083],[.431,1.76],[.544,1.205]],deck(s),.009,up,.021,16)
      const vent=(u,v,d)=>sidePt(.457+.517*u+.088*v,.215+.24*v,s,d)
      well('Toma baja de puerta',vent,[s,0,0],.018,paint,10)
      layer('Fondo de toma baja',visor,vent,[s,0,0],.066,.14,.146,.87,.025)
      const side=shoulder(s)
      groove('Moldura lateral',paint,[[-.802,.427],[.42,.423],[.563,.428]],side,.023,[s,0,0],.027,10)
      for(let i=0;i<3;i++){
        const z=-.729+i*.158
        ductPanel(s,[[z,.459],[z+.141,.457],[z+.245,.732],[z+.111,.746]],.015,'Pintura lateral',[D,A,frame][i])
      }
      const p=(u,v,d)=>cabin.side(s,u,v,d)
      for(let i=0;i<2;i++)round('Respiradero de custodia',ink,p,[s,0,0],.303,.38+.23*i,.04,.097,.028,7)
      const naca=(u,v,d)=>hood(s*(.638+(.011+.079*v)*u),-1.76-.275*v,d)
      layer('Toma triangular',ink,naca,up,-1,1,0,1,.014,5,6)
      layer('Umbral de toma',frame,naca,up,-1,1,.71,1,.021,6)
      // The lens wraps around the corner, with two red ribs and a clear eyebrow.
      const panel=(u,v,d)=>rearPt(s*(.342+.077*v+.417*u-.078*u*v),
        .578+.189*(v-.5)*sqrt(1-.813*u**4)-.024*u*u,d)
      well('Piloto de tres franjas',panel,aft,.013,ruby,17,5)
      layer('Tulipa roja',tail,panel,aft,.041,.969,.094,.632,.025,15,3)
      layer('Intermitente claro',white,panel,aft,.059,.928,.662,.907,.025)
      for(let i=0;i<2;i++)layer('Prisma de posición',guide,panel,aft,.073,.921,.167+.222*i,.237+.222*i,.03,16,1)
      layer('Límite de maletero',ruby,panel,aft,.322,.339,.013,.943,.032,1,5)
      stops.push(panel(.427,.442,.041))
      slot(s,.309,.072,.823,.185,ink,.009,.004,B)
      for(let j=0;j<5;j++)for(const [a,b] of [[.096,.365],[.55,.792]])
        slot(s,.232+.036*j,a,b,.013,metal,.014,0,B,'Rejilla de escape')
    }
    highStop(.724,B-.018)
  }

  if(cat){
    // The headlamps stay fixed. Only the two painted doors dip below the
    // bonnet. Both the stamped well and its lid use the same oval footprint.
    const mouth=(u,v,d)=>{
      const [x,y]=oval(2*u-1,2*v-1)
      return frontPt(.49*x,.312+.076*y,d)
    }
    well('Calandra oval',mouth,fore,.012,frame,18,6)
    for(let i=-1;i<=1;i++)layer('Lama de calandra',frame,mouth,fore,.066,.934,.466+.217*i,.518+.217*i,.023,16,1)
    for(let i=0;i<5;i++)layer('Pilar de calandra',rotor,mouth,fore,.134+.182*i,.144+.182*i,.113,.865,.026,1,6)
    slot(1,.193,-.496,.496,.064,black,.019,.05)
    const at=(s,u,v,flat,d=0)=>{
      const x=s*(.673+.148*u-.053*v),z=2.024+.256*v,t=x/width(z)
      return [x,top(z,t,flat)+d,depth(z,t)]
    }
    for(const s of sides){
      const p=(u,v,d)=>at(s,u,v,false,d)
      const pivot=group(body,'Párpado descendente',...at(s,0,1.175,true,-.014))
      Object.assign(pivot.userData,{closedX:0,openX:-.849})
      pivot.rotation.x=pivot.userData.openX
      flaps.push(pivot)
      const pos=pivot.position.toArray()
      const lid=(a,b,d)=>at(s,1.09*a,1.09*b,true,d).map((x,i)=>x-pos[i])
      round('Tapa elíptica',paint,lid,up,0,0,1,1,.009,14,0,pivot)
      surface('Junta de tapa',ink,40,2,(u,v)=>{
        const r=v===0?.979:1.031
        return lid(r*cos(PI*u*2),r*sin(PI*u*2),v===1?-.014:.011)
      },up,pivot)
      round('Cazoleta oval',ink,p,up,0,0,1.093,1.093,.01,16,.002)
      round('Interior de óptica',black,p,up,0,0,.968,.961,.015,14)
      optic(p,s,0,-.171,.657,.47,.024)
      layer('Espejo de parábola',rotor,p,up,-.48,.48,.372,.526,.023,10,2)
      const sig=(x,y,d)=>frontPt(s*(.628+.092*x),.309+.029*y,d)
      round('Marco de posición',ink,sig,fore,0,0,1,1,.015,6)
      round('Intermitente de aleta',amber,sig,fore,.398,0,.521,.765,.024,6)
      round('Piloto de posición',white,sig,fore,-.493,0,.355,.729,.025,6)
      groove('Pliegue de capó',frame,[[.388,1.222],[.458,1.526],[.455,2.033],[.368,2.242],[.288,2.279],[0,2.302]],deck(s),.008,up,.008,9)
      const plane=shoulder(s),hint=[s,0,0]
      // Reversed teardrop: a short oval throat blends forward into the rocker.
      const path=(u,v,d)=>{
        const z=mix(-.81,.772,u)
        const r=.144*sqrt(1-(2*u-1)**2*.986)*(1-.81*u)
        return plane(z,.414-.094*u+(2*v-1)*r,d+.055*(1-v)*sin(PI*u))
      }
      layer('Rebaje de refrigeración',D,path,hint,0,1,0,1,.013,26,6)
      layer('Toma de intercooler',black,path,hint,.009,.387,.07,.967,.022,13,5)
      for(let j=0;j<5;j++)layer('Reja de toma',frame,path,hint,.075+j*.056,.084+j*.056,.1,.946,.028,1,5)
      for(const j of [0,1])surface('Labio de toma',paint,21,2,(u,v)=>path(u,j+(1-2*j)*v*.117,.016+.013*sin(v*PI)),hint)
      groove('Filete de cintura',paint,[[-.874,.565],[-.559,.564],[.486,.525],[.903,.542]],plane,.024,hint,.017,13)
      for(let i=0;i<4;i++){
        const z=.139+i*.026
        layer('Ranura de custodia',black,(u,v,d)=>cabin.side(s,u,v,d),hint,z,z+.013,.334,.471+i*.066,.025,1,3)
      }
      const lampMap=(u,v,d)=>rearPt(s*(.357+.395*u+.028*v),.587+.16*(v-.5)*sqrt(1-.54*u**6),d)
      well('Piloto ahumado',lampMap,aft,.017,ink)
      layer('Freno',tail,lampMap,aft,.048,.902,.129,.54,.027,12,2)
      layer('Reflector',ruby,lampMap,aft,.043,.712,.581,.91,.028)
      layer('Reversa',white,lampMap,aft,.05,.285,.596,.864,.032)
      layer('Intermitente trasero',amber,lampMap,aft,.726,.955,.168,.871,.032)
      layer('Guía de posición',guide,lampMap,aft,.084,.671,.182,.257,.035,10,1)
      stops.push(lampMap(.426,.341,.049))
      slot(s,.289,.541,.752,.157,black,.018,.003,B,'Escudo térmico')
      slot(s,.41,.362,.541,.051,ruby,.014,.014,B,'Reflectante')
    }
    for(const s of sides){
      strip(A,1.252,2.456,0,.103*s,0,.131*s)
      strip(A,B,-1.798,0,.115*s,0,.104*s)
    }
    layer('Pintura de techo',A,cabin.crown,up,-.161,.161,0,1,.008,5,21)
    const engine=(u,v,d)=>cabin.screen(0,(u*2-1)*.809,v,d)
    for(let j=0;j<4;j++)layer('Persiana de motor',frame,engine,[0,1,-1],.02,.98,.14+j*.069,.162+j*.069,.019,14,1)
    const grille=(u,v,d)=>rearPt(.829*(2*u-1),.575+(v-.5)*.264,d)
    layer('Banda de zaga',ink,grille,aft,.054,.947,.024,.91,.008,26,4)
    for(let j=0;j<3;j++)slot(1,.586+.029*j,-.347,.347,.013,rotor,.016,0,B)
    highStop(.743,B-.006)
    aero(.886,B+.163,.212,.976,.023,true)
  }

  if(gt1){
    // The 1997 version has the two-lobed light, raised rear shelf and a
    // very short cabin. It retains the high road wing and slatted quarter glass.
    aero(.944,B+.253,.328,1.12,.008,false)
    scoop(.183,.101,.961,.026)
    const intake=(u,v,d)=>frontPt((2*u-1)*(.462+.076*v),.202+.139*(v-.5)*sqrt(1-.6*(2*u-1)**6),d)
    well('Túnel frontal',intake,fore,.013,paint,16)
    layer('Nervio de entrada',rotor,intake,fore,.056,.943,.223,.277,.021,17,1)
    const tailcap=(u,v,d)=>{
      const t=2*u-1
      return rearPt(.818*t,.716+.081*v+.034*t*t,d+.048*v)
    }
    relief('Visera de zaga',paint,24,3,tailcap,aft,.039,-.053,paint)
    for(let i=-1;i<=1;i++)slot(1,.647,.239*i-.098,.239*i+.098,.058,ink,.018,.019,B,'Descarga central')
    slot(1,.323,-.514,.514,.234,ink,.012,.018,B,'Escudo del silencioso')
    for(const s of sides){
      const map=deck(s)
      // Kidney outline: the small inner return runs toward the luggage hatch.
      const head=(u,v,d)=>{
        const [a,b]=oval(u,v)
        const k=.5+.5*b
        const x=.727+.146*a-.184*k*k-.033*k*(1-a)
        return map(x,1.943+.209*b-.047*a+.023*a*b,d)
      }
      const lampAt=(x,z,d)=>map(.712+x-.259*z,1.865+z-.185*x,d)
      layer('Carenado de doble lóbulo',ink,head,up,-1,1,-1,1,.019,16,12)
      layer('Reflector de óptica',rotor,head,up,-.914,.914,-.93,.931,.023,14,9)
      optic(lampAt,s,.012,.006,.094,.117,.031)
      const inner=(a,b,d)=>map(.555+a-.51*b,2.033+b,d)
      optic(inner,s,0,0,.058,.063,.031,false)
      round('Guía de giro',amber,map,up,.511,2.076,.022,.011,.037,6)
      const inlet=(u,v,d)=>frontPt(s*(.565+.133*u+.014*v),.219+.105*(v-.5)*sqrt(1-.34*(2*u-1)**6),d)
      well('Boca de freno',inlet,fore,.014,paint,8,3)
      layer('Barra de ventilación',frame,inlet,fore,.093,.905,.37,.46,.024,8,1)
      // Curves are printed on the original surface and lift with it.
      const banner=(u,v,d)=>{
        const r=v*v*(3-2*v)
        const x=.088+.499*r+(.038+.168*sin(PI*v))*u+.021*v
        return hood(s*x,2.161-1.154*v-.047*u,d)
      }
      layer('Pintura de capó',D,banner,up,0,1,0,1,.01,5,30)
      layer('Pintura de capó',A,banner,up,.16,.951,.027,.413,.015,5,14)
      layer('Pintura de capó',A,banner,up,.1,.943,.532,.926,.015,4,14)
      groove('Junta del cofre',frame,[[.122,2.057],[.379,1.551],[.479,1.134]],map,.017,up,.008,14)
      const vent=(u,v,d)=>map((.178-.053*v)*u,1.453+.008*u*u+.173*v,d)
      layer('Salida de radiador',frame,vent,up,0,1,0,1,.013)
      layer('Lama de extracción',black,vent,up,0,.943,.068,.924,.018)
      layer('Labio de extracción',rotor,vent,up,0,.932,.742,.837,.022)
      const side=shoulder(s),dir=[s,0,0]
      const scoop=(u,v,d)=>{
        const z=-.709+.198*u+.118*v-.027*sin(PI*v)
        return side(z,.293+.451*v-.097*u+.106*sin(PI*u)*v,d)
      }
      well('Toma vertical',scoop,dir,.017,frame,9,7)
      layer('Canto de toma',paint,scoop,dir,.025,.122,.017,.942,.029,3,8)
      const stripe=(u,v,d)=>{
        const z=.757-1.191*v+.052*u
        return side(z,.241+.373*v*v+(.031+.088*sin(v*PI))*u,d)
      }
      layer('Pintura lateral',D,stripe,dir,0,1,0,1,.021,3,26)
      layer('Pintura lateral',A,stripe,dir,.15,.875,.023,.96,.025,4,27)
      const band=(u,v,d)=>map(.864-.185*v+.096*u,-.834-1.298*v,d)
      layer('Pintura de capó',D,band,up,0,1,0,1,.009,3,21)
      layer('Pintura de capó',A,band,up,.22,.99,.021,.86,.014,3,19)
      const tailLamp=(u,v,d)=>rearPt(s*(.269+.526*u+.046*v-.059*u*v),.538+(v-.5)*.121*sqrt(1-.393*u*u)-.008*u,d)
      well('Piloto bajo visera',tailLamp,aft,.013,frame)
      layer('Freno',tail,tailLamp,aft,.054,.936,.088,.578,.023,14,2)
      layer('Guía de posición',guide,tailLamp,aft,.063,.941,.184,.238,.029,14,1)
      layer('Zona de reversa',white,tailLamp,aft,.282,.355,.174,.843,.031,3,2)
      layer('Cristal ahumado',rotor,tailLamp,aft,.043,.945,.63,.902,.027,13,1)
      layer('Intermitencia trasera',amber,tailLamp,aft,.777,.937,.18,.47,.029,4,2)
      stops.push(tailLamp(.571,.35,.047))
      const exit=(u,v,d)=>rearPt(s*(.575+.203*u+.028*v),.302+.226*(v-.5),d)
      well('Descarga del difusor',exit,aft,.021,frame)
      layer('Fondo de difusor',rotor,exit,aft,.082,.73,.076,.954,.026)
      for(let j=0;j<3;j++)slot(s,.232+.063*j,.604,.748,.012,ink,.036,0,B,'Lama de difusor')
      slot(s,.449,.06,.813,.027,paint,.024,0,B,'Traviesa posterior')
    }
    highStop(.703,B-.015)
  }
}
