// Porsche AG, ENUS-01-710-0076, p.34 (992 Coupé), side and plan.
// Metres, +Y up, +Z forward. Dimensions and wheels from PAG_911Carrera_EN p.3.
// Front and rear wheel centres are 2450 mm apart. The front overhang is
// estimated from the side elevation. Only the driving adapter scales the car.
export const carrera={
  id:'c992',name:'Karrera 992',type:'GT · Coupé',paint:'#1065df',
  accent:'#1e2843',rim:'#464655',radius:.3353,width:.235,axle:.7955,
  rearRadius:.35725,rearWidth:.295,rearAxle:.7785,front:1.235,rear:-1.215,
  arch:.3693,rearArch:.39125,h:1.298,base:.137
}
export const carreraTrial=base=>({...base,id:carrera.id,model:carrera.id,name:carrera.name,
  color:carrera.paint,handling:{...base.handling},skin:'',placeholder:false})

// z, width at shoulder, centreline and wing crown. Width is measured
// in plan before adding the curved door skin or sweeping back the ends.
export const carreraHull=[
  [-2.146,.797,.793,.816],[-2.033,.806,.864,.85],[-1.851,.817,.918,.871],
  [-1.69,.866,.957,.898],[-1.472,.8946,.933,.929],[-1.212,.893,.914,.946],
  [-.972,.891,.887,.925],[-.665,.853,.873,.891],[-.395,.821,.862,.881],
  [.124,.837,.859,.88],[.527,.848,.853,.887],[.842,.874,.848,.9],
  [1.013,.887,.832,.9],[1.241,.889,.802,.875],[1.495,.885,.768,.846],
  [1.625,.878,.74,.806],[1.799,.862,.708,.714],[1.971,.851,.65,.607],
  [2.105,.832,.589,.536],[2.207,.783,.524,.479]
]
function spline(knots,column=1){
  const n=knots.length
  const x=i=>knots[i][0],y=i=>knots[i][column]
  const second=Array(n).fill(0),sweep=Array(n).fill(0)
  for(let i=1;i<n-1;i++){
    const a=x(i)-x(i-1),b=x(i+1)-x(i)
    const pivot=2*(a+b)-a*sweep[i-1]
    sweep[i]=b/pivot
    second[i]=(6*((y(i+1)-y(i))/b-(y(i)-y(i-1))/a)-a*second[i-1])/pivot
  }
  for(let i=n-2;i>0;i--)second[i]-=sweep[i]*second[i+1]
  return z=>{
    let i=0
    while(i<n-2&&z>x(i+1))i++
    const h=x(i+1)-x(i),b=(z-x(i))/h,a=1-b
    return a*y(i)+b*y(i+1)+((a*a*a-a)*second[i]+(b*b*b-b)*second[i+1])*h*h/6
  }
}
const centre=spline(carreraHull,2),crest=spline(carreraHull,3)
export const carreraWidth=spline(carreraHull)
const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
const blend=(a,b,t)=>a+(b-a)*t
export function carreraShoulder(z,t){
  const mid=centre(z)
  const w=ease((t-.352)/.442)
  const rib=(t*carreraWidth(z)-(.318-.054*(z-.96)))/.036
  const line=.0045*Math.exp(-rib*rib)*ease((z-.96)/.205)*ease((1.98-z)/.31)
  return mid+(crest(z)-mid)*w-.009*t*t-.074*t**17+line
}
export function carreraFlank(z,drop){
  const d=Math.max(0,drop)
  const end=ease(Math.min(2.146+z,2.207-z)/.32)
  return end*(.034*(1-Math.exp(-d/.055))-.063*d*d-.025*ease((d-.418)/.252))
}
export function carreraDepth(z,t){
  const front=z>0
  const u=Math.max(0,1-(front?2.207-z:z+2.146)/(front?.644:.538))
  return z+(front?-.303:.257)*Math.abs(t)**(front?2.46:3.5)*u*u
}
export function carreraCap(z,t,y,top,d){
  const u=Math.min(1,Math.max(0,(top-y)/(top-carrera.base)))
  const side=Math.abs(t)
  // Soft bumper volume below the leading edge of the luggage lid and
  // below the rear light shelf. The return fades into each quarter.
  const bump=z>0?.0384*(1-(1-Math.min(1,3.2*u))**2)-.048*ease((u-.29)/.72):
    .1135*ease(u/.352)-.079*ease((u-.452)/.53)
  return [carreraWidth(z)*t,y,carreraDepth(z,t)+Math.sign(z)*(bump*(1-side**4)+d)]
}

// A single long arc runs from the left edge of the engine grille to the
// cowl, with no separate flat roof or straight ramp over the rear wheel.
const ridge=spline([
  [-1.893,.911],[-1.754,.952],[-1.581,1.016],[-1.306,1.12],
  [-1.04,1.19],[-.804,1.242],[-.525,1.285],[-.264,1.298],[-.084,1.292],
  [.062,1.272],[.202,1.235],[.38,1.159],[.644,1.026],[.92,.883],[1.08,.806]
])
const waist=z=>.806+.082*ease((-z-.12)/1.27)
const span=z=>.774-.051*ease((-z-.685)/1.169)-.036*ease((z-.252)/.837)
const fall=(z,t)=>.037*t*t+Math.max(0,ridge(z)-waist(z)-.037)*t**8
const skinAt=(z,t,d=0)=>{
  const x=t*span(z),c=2*.037*t+8*Math.max(0,ridge(z)-waist(z)-.037)*t**7
  const n=d/Math.hypot(c,span(z))
  return [x+n*c,ridge(z)-fall(z,t)+n*span(z),z]
}
// Side glazing is set by its true profile. Intersect the horizontal
// window line with the transverse roof section, including the C pillar.
function cross(z,y){
  let a=0,b=1
  for(let i=0;i<16;i++){
    const t=(a+b)*.5
    if(ridge(z)-fall(z,t)>y)a=t
    else b=t
  }
  return (a+b)*.5
}
const lightTop=spline([[-1.198,.965],[-1.142,.998],[-.932,1.082],[-.645,1.16],
  [-.394,1.201],[-.159,1.21],[.013,1.19],[.17,1.14],[.37,1.046],[.55,.969],[.704,.902]])
const lightBase=spline([[-1.198,.955],[-1.093,.93],[-.884,.909],[-.464,.887],[.224,.882],[.704,.89]])
// Inverse of the continuous roof and side-frame parameterisations below.
export function carreraWindowUV(x,y,z,side){
  if(side)return [(z+1.198)/1.902,(y-lightBase(z))/Math.max(.012,lightTop(z)-lightBase(z))]
  return [.5+.5*x/span(z),(z+1.893)/2.973]
}
export function carreraCabin({surface,paint,frame,glass,visor}){
  const up=[0,1,0]
  // Keep a nearly uniform spacing along the long section; evaluate the
  // same surface at the gasket, the glazing, and the painted pillars.
  surface('Techo',paint,36,44,(u,v)=>skinAt(blend(-1.893,1.08,v),u*2-1),up)
  for(const i of [0,1]){
    const hint=[0,1,i?1:-1]
    function pane(name,m,edge,v0,v1,d){
      surface(name,m,24,12,(u,v)=>{
        const a=(2*u-1)*edge,t=blend(v0,v1,v)
        const bottom=i?.973-.124*a*a-.186*a**8:-1.636+.042*a*a
        const top=i?.283-.096*a*a:-.793-.028*a*a
        const z=blend(bottom,top,t)
        const reach=i?blend(.929,.725,t):blend(.665,.645,t)
        return skinAt(z,reach*a,d)
      },hint)
    }
    pane('Junta',frame,1,0,1,.006)
    pane(i?'Parabrisas':'Luneta',glass,.97,.038,i?.829:.969,.0105)
    if(i)pane('Banda solar',visor,.97,.829,.972,.0105)
  }
  for(const s of [-1,1]){
    const window=(m,z0,z1,low,high,d)=>{
      surface('Ventanilla',m,30,5,(u,v)=>{
        const z=blend(z0,z1,u)+v*(z1<0?-.092*u:z0>-.5?-.092*(1-u):0)
        const rise=lightTop(z)-lightBase(z)
        const rim=Math.min(.39,.02/Math.max(.012,rise))
        const t=blend(low*rim,1-high*rim,v)
        const y=lightBase(z)+rise*t
        return skinAt(z,s*cross(z,y),d)
      },[s,0,0])
    }
    window(frame,-1.198,.704,0,0,.005)
    window(glass,-1.147,-.493,1,1.55,.012)
    window(glass,-.427,.643,1,1.55,.012)
  }
  const z=-.256,t=cross(z,(lightBase(z)+lightTop(z))/2)
  return {sill:a=>skinAt(.973-.124*a*a-.186*a**8,.929*a),windows:{front:skinAt(.973,0),rear:skinAt(-1.636,0),left:skinAt(z,t),right:skinAt(z,-t)}}
}

const cx=.676,cz=1.81,rx=.143,rz=.195,skew=.044

export function buildCarrera({
  body,sides,paint,ink,coal,frame,voidM,metal,white,amber,rotor,guide,ruby,lamp,tail,repeater,
  box,bar,surface,relief,detachable,light,stops,
  nose,depth,deckPt,sidePt,capAt,rearPt,mix,width
}){
  const front=[0,0,1],back=[0,0,-1],up=[0,1,0],tau=2*Math.PI
  const chin=(t,y,d)=>capAt(nose,t,y,d)
  const lid=(x,z,d)=>deckPt(z,x/width(z),d)
  const band=(name,m,z0,z1,w,d,px=0)=>surface(name,m,20,3,(u,v)=>
    lid(px+(2*u-1)*w,mix(z0,z1,v),d),up)
  // The deployable spoiler is in its stowed position. Its surface flows
  // down from the engine grille rather than sitting above a boot lid.
  const wing=detachable('Alerón',0,.809,-2.068)
  const foil=(t,v,h)=>{
    const [x,y,z]=lid(t*(.707-.012*(2*v-1)**4),-2.146+.221*v,0)
    return [x,y-.809+.014*(1-v)**2+.006+h,z+2.061+.008*v]
  }
  for(const h of [0,-.025])surface('Borde retráctil',paint,32,4,
    (u,v)=>foil(2*u-1,v,h),[0,h?-1:1,0],wing)
  for(const s of sides){
    surface('Extremo de borde',paint,4,1,(u,v)=>foil(s,u,-.025*v),[s,0,0],wing)
    surface('Canto de borde',paint,32,1,(u,v)=>foil(2*u-1,s<0?0:1,-.025*v),[0,0,s],wing)
  }
  const vent=(t,v,d)=>{
    const x=.48*t,z=-1.924+.347*v+.043*t*t
    const p=lid(x,z,0)
    const top=skinAt(z,x/span(z))[1]
    p[1]=Math.max(p[1],top)+d
    return p
  }
  surface('Rejilla del motor',voidM,28,9,(u,v)=>vent(u*2-1,v,.012),up)
  for(let i=-10;i<=10;i++){
    if(!i)continue
    surface('Lama de refrigeración',frame,3,7,(u,v)=>
      vent(.094*i+.03*(2*u-1),.014+.978*v,.008+.007*Math.sin(Math.PI*u)),up)
  }
  for(const s of sides){
    const side=[s,0,0]
    const pod=detachable('Retrovisor',s*.726,.89,.373)
    bar('Brazo de espejo',ink,[-s*.034,-.026,0],[s*.154,.081,.024],.028,pod)
    const dome=(a,b,h)=>{
      const t=2*a-1,r=.069*Math.sqrt(Math.max(.025,1-t*t))
      return [s*(.167+.119*t),.108+.94*r*Math.cos(tau*b)+.012*t,.001-.035*t+r*Math.sin(tau*b)*h]
    }
    surface('Carcasa',paint,13,12,(u,v)=>dome(u,v*.5,1),[0,0,1],pod)
    surface('Marco de espejo',ink,13,6,(u,v)=>dome(u,.5+v*.5,.32),back,pod)
    surface('Espejo',metal,12,5,(u,v)=>dome(.068+u*.861,.593+v*.31,.37),back,pod)

    // The back edge of the long door turns forward below the handle.
    const seam=(fn,n)=>surface('Junta de puerta',frame,n,1,(u,v)=>{
      const [z,y]=fn(u,v)
      return sidePt(z,y,s,.008)
    },side)
    seam((u,v)=>[.711+.023*Math.sin(Math.PI*u)+.006*v,.195+.62*u],20)
    seam((u,v)=>[-.468-.042*(1-u)**.84+.007*v,.477+.336*u],12)
    seam((u,v)=>[-.11-(.4-.007*v)*Math.sin(u*tau/4),.477-(.266-.007*v)*Math.cos(u*tau/4)],18)
    seam((u,v)=>[mix(-.11,.715,u),.211-.016*u+.007*v],16)
    for(const [z0,z1] of [[-.465,-.427],[.711,.701]])
      surface('Cierre de puerta',frame,10,1,(u,v)=>deckPt(mix(z0,z1,u)+.006*v,s*mix(1,.844,u),.004),up)
    const handle=(name,m,w,h,d)=>surface(name,m,10,2,(u,v)=>{
      const t=u*2-1
      return sidePt(-.318+w*t,.71+h*(v-.5)*(1-.64*t**8),s,d)
    },side)
    handle('Maneta enrasada',ink,.112,.036,.008)
    handle('Pulsador',paint,.101,.022,.014)
    surface('Faldón de estribo',paint,30,5,(u,v)=>{
      const z=mix(-.8,.843,u)
      return sidePt(z,.131+.08*v,s,.022*(1-v)**2)
    },side)
    surface('Perfil inferior',ink,28,3,(u,v)=>
      sidePt(mix(-.801,.844,u),.105+.032*v,s,.02+.003*v),side)
    surface('Intermitente de aleta',metal,12,2,(u,v)=>
      sidePt(1.536+.205*u,.598-.022*u+v*.017*(1-u**4*.68),s,.008),side)
    // The oval and the seal share the very same cross section as the
    // fender. The lens follows the bulbous crest into its inner corner.
    const normal=[s*.04,.745,.667]
    const eye=(a,b,d)=>lid(s*(cx+rx*a+skew*b),cz-rz*b,d)
    const edge=(u,r,d)=>eye(r*Math.cos(tau*u),r*Math.sin(tau*u),d)
    const ring=(name,m,r0,d0,r1,d1)=>surface(name,m,48,1,(u,v)=>
      edge(u,mix(r0,r1,v),mix(d0,d1,v)),normal)
    ring('Asiento de faro',ink,1.044,-.004,1.044,.005)
    ring('Cerco de faro',ink,1.044,.005,1,.007)
    ring('Bisel elíptico',rotor,1,.007,.966,.008)
    ring('Junta interior',voidM,.966,.008,.931,.007)
    light(surface('Proyector Carrera',lamp,16,16,(u,v)=>{
      const a=2*u-1,b=2*v-1
      return eye(.936*a*Math.sqrt(1-b*b*.5),.936*b*Math.sqrt(1-a*a*.5),.007+.022*(1-a*a)*(1-b*b))
    },normal),s)
    surface('Línea de capó',ink,31,1,(u,v)=>
      lid(s*(.65-.265*u-.022*Math.sin(Math.PI*u)-.012*u**20+.0055*v),.754+1.368*u,.005),up)
    if(s<0)surface('Tapa del depósito',frame,40,1,(u,v)=>{
      const a=u*tau
      return sidePt(.936+(.079+.005*v)*Math.cos(a),.717+(.077+.005*v)*Math.sin(a),s,.006)
    },side)

    // Broad, almost continuous intake and slim indicators of the 992.1.
    const pocket=(u,v,d)=>{
      const x=.505+.484*u-.046*v-.05*u*(2*v-1)**6+.012*(1-u)*(1-v)**4
      return chin(s*x,.175+.23*v-.021*u*u+.009*(1-2*v)*(1-u)**5,d)
    }
    relief('Toma de radiador',ink,16,4,pocket,front,.012,-.005)
    relief('Fondo de toma',voidM,14,3,(u,v,d)=>pocket(.051+.895*u,.093+.668*v,d),front,.016,.01)
    for(const y of [.221,.405,.595])surface('Lama de radiador',frame,12,1,(u,v)=>
      pocket(.038+.902*u,y+.046*v,.021),front)
    surface('Filo de toma',rotor,16,1,(u,v)=>pocket(.02+.927*u,.77+.036*v,.021),front)
    surface('Luz diurna',white,16,1,(u,v)=>pocket(.105+.825*u,.805+.069*v,.022),front)
    // The rear ribbon is tucked under the moving lip. Plane of the lens is
    // common to every vertical sample, so the red guide is horizontal.
    const corner=carreraHull[0][1],extension=.186
    const lens=(x,y,d)=>{
      if(x<=corner){
        const p=rearPt(s*x,y,d*.61)
        p[0]+=s*.35*d*(x/corner)**6
        return p
      }
      const t=(x-corner)/extension
      const p=sidePt(-2.146+x-corner,y,s,d*(.35+.65*t))
      p[2]-=.61*d*(1-t)
      return p
    }
    for(const [lo,hi,n,hint] of [[0,corner,32,back],[corner,corner+extension,10,side]]){
      const pt=(u,v,d)=>{
        const x=mix(lo,hi,u),tip=Math.max(0,(x-corner)/extension)
        return lens(x,mix(.688-.04*ease((x-.432)/.152)+.065*tip**3,.78-.012*tip*tip,v),d)
      }
      relief('Máscara continua',voidM,n,3,pt,hint,.018,-.015,ink)
      surface('Tulipa continua',ruby,n,2,(u,v)=>pt(u,.58+.4*v,.02),hint)
      surface('Arco de posición',guide,n,1,(u,v)=>lens(mix(lo,hi,u),.746+.019*v,.022),hint)
    }
    const cell=(name,m,x0,x1,y,h,d)=>surface(name,m,16,2,(u,v)=>
      lens(mix(x0,x1,u)+.015*(1-u)*(1-v),y+h*v-.006*u*u,d),back)
    cell('Freno Carrera',tail,.481,.773,.697,.038,.023)
    cell('Reversa',metal,.517,.652,.677,.013,.024)
    cell('Intermitente trasero',amber,.667,.763,.677,.013,.024)
    surface('Catadióptrico',ruby,14,2,(u,v)=>rearPt(s*(.453+.315*u),.39+.023*v,.011),back)
    stops.push(lens(.631,.714,.036))
    // Trapezoidal single outlets fitted to the Carrera, with a rolled lip.
    const outlet=(name,m,w,h,d)=>surface(name,m,15,5,(u,v)=>{
      const a=u*2-1,b=v*2-1
      return rearPt(s*(.467+w*a*(1-.064*b)*Math.sqrt(1-.167*b**6)),.274+h*b*Math.sqrt(1-.136*a**6),d)
    },back)
    outlet('Embellecedor',rotor,.117,.066,.027)
    outlet('Embellecedor',metal,.111,.059,.03)
    outlet('Cola de escape',voidM,.102,.051,.034)
    surface('Freno elevado',repeater,3,8,(u,v)=>vent(s*(.031+.022*u),.115+.824*v,.019),up)
  }
  stops.push(vent(0,.524,.025))
  band('Cierre de capó',frame,2.122,2.127,.375,.005)
  surface('Escudo de morro',amber,6,4,(u,v)=>lid((u*2-1)*(.032-.027*v**3),2.019+.072*v,.008),up)
  band('Franja de escudo',ink,2.031,2.045,.031,.012)
  const mouth=(u,v,d)=>{
    const t=2*u-1
    return chin(t*(.491-.045*v),.167+.238*v+.006*(1-2*v)*t**8,d)
  }
  relief('Entrada central',voidM,22,4,mouth,front,.009,-.004)
  for(const h of [.179,.36,.541,.722,.877])surface('Aleta de radiador',frame,20,1,(u,v)=>mouth(u,h+.036*v,.014),front)
  const lip=(t,v,h)=>[t*.788,.156+.005*t**6-.012*v+h,depth(nose,t)+.0525-.148*v]
  for(const h of [0,-.041])surface('Labio delantero',ink,26,3,(u,v)=>lip(u*2-1,v,h),[0,h?-1:1,0])
  surface('Canto del splitter',paint,26,1,(u,v)=>lip(u*2-1,0,-.02*v),front)
  surface('Canto del splitter',ink,26,1,(u,v)=>lip(u*2-1,0,-.02-.021*v),front)
  for(const s of sides)surface('Canto del splitter',coal,4,1,(u,v)=>lip(s,u,-.041*v),[s,0,0])
  for(const [i,segments] of ['abcdfg','abcdfg','abdeg'].entries()){
    for(const k of segments){
      const [x,y,w,h]={
        a:[0,.016,.029,.005],b:[-.014,.008,.005,.018],c:[-.014,-.008,.005,.018],
        d:[0,-.016,.029,.005],e:[.014,-.008,.005,.018],f:[.014,.008,.005,.018],g:[0,0,.029,.005]
      }[k]
      box('Numeral trasero',metal,(1-i)*.052+x+.23*y,.627+y,-2.243,w,h,.006,0,body,.54)
    }
  }
  relief('Difusor',ink,36,6,(u,v,d)=>{
    const t=2*u-1
    return rearPt(t*(.757-.019*v),.169+.021*t**8+v*(.209-.019*t*t),d)
  },back,.014,-.004)
  for(const s of sides)for(const y of [.213,.275,.32])
    surface('Rejilla trasera',frame,8,1,(u,v)=>rearPt(s*(.59+.137*u),y+v*.012,.019),back)
}
