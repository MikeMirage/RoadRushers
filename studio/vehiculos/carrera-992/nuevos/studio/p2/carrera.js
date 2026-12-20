// Carrera 992, local preview. Metres, +Z forward. The rear haunches
// are wider than the front arches and the bonnet drops between the lamps.
export const carrera={
  id:'c992',name:'Carrera 992',type:'911 · Carrera',paint:'#1065df',
  accent:'#1e2843',rim:'#464655',radius:.4,width:.29,axle:.865,rearAxle:.907,
  front:1.144,rear:-1.16,arch:.431,h:1.335,base:.142
}
export const carreraTrial=base=>({...base,id:carrera.id,model:carrera.id,name:carrera.name,
  color:carrera.paint,handling:{...base.handling},skin:'',placeholder:false})

// Section stations are shared by the body, lights, windows and shut lines.
// The three natural cubic splines carry slope and curvature across every
// station, including the peaks above the two axles.
export const carreraHull=[
  [-2,.902,.858,.894],[-1.82,.967,.912,.951],[-1.515,1.009,.94,.993],
  [-1.16,1.019,.951,1.005],[-.61,.963,.936,.942],[-.03,.926,.902,.912],
  [.58,.947,.857,.943],[1.144,.975,.792,.971],[1.442,.976,.729,.946],
  [1.651,.962,.684,.888],[1.83,.934,.613,.754],[2.04,.851,.521,.574]
]
function spline(column){
  const knots=carreraHull,n=knots.length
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
const centre=spline(2),crest=spline(3)
export const carreraWidth=spline(1)
export const carreraCabin={
  low:[-1.645,.805,.762],high:[-.547,.152,.624],
  frontBend:[.162,.094],rearBend:[.202,.109],bow:.082,roof:.055
}
const cx=.675,cz=1.799,rx=.168,rz=.18,skew=.015
const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
export function carreraShoulder(z,t){
  const mid=centre(z)
  const w=ease((t-.223)/.563)
  // Rounded outer crown continues tangent to the doors. Keep the arch cut
  // independent of the section, even where the tyre is close to the shoulder.
  return mid+(crest(z)-mid)*w-.006*t*t-.073*t**16
}
export function carreraFlank(z,drop){
  const d=Math.max(0,drop)
  const end=ease(Math.min(2+z,2.04-z)/.278)
  return end*(.042*(1-Math.exp(-d/.052))-.088*d*d)
}

export function buildCarrera({
  body,sides,paint,ink,coal,frame,voidM,metal,white,amber,rotor,guide,ruby,lamp,tail,repeater,
  box,bar,graphic,surface,relief,detachable,light,stops,
  nose,depth,deckPt,sidePt,capAt,rearPt,mix,width
}){
  const front=[0,0,1],back=[0,0,-1],up=[0,1,0],tau=2*Math.PI
  const chin=(t,y,d)=>capAt(nose,t,y,d)
  const lid=(x,z,d)=>deckPt(z,x/width(z),d)
  const band=(name,m,z0,z1,w,d,px=0)=>surface(name,m,20,4,(u,v)=>
    lid(px+(2*u-1)*w,mix(z0,z1,v),d),up)
  // Moving panel in its closed position. Only the colour-keyed lip can
  // come off. The grille and centre brake stay wired to the engine lid.
  const wing=detachable('Alerón',0,.872,-1.93)
  const foil=(t,v,h)=>{
    const [x,y,z]=lid(t*(.808-.014*(2*v-1)**4),-1.999+.126*v,0)
    return [x,y-.872+.023*(1-v*v)+.011+h,z+1.922+.013*v]
  }
  for(const h of [0,-.034])surface('Borde retráctil',paint,32,3,
    (u,v)=>foil(2*u-1,v,h),[0,h?-1:1,0],wing)
  for(const s of sides){
    surface('Extremo de borde',paint,3,1,(u,v)=>foil(s,u,-.034*v),[s,0,0],wing)
    surface('Canto de borde',paint,32,1,(u,v)=>foil(2*u-1,s<0?0:1,-.034*v),[0,0,s],wing)
  }
  band('Rejilla del motor',voidM,-1.871,-1.553,.574,.01)
  for(let i=-10;i<=10;i++){
    if(!i)continue
    const x=i*.054
    surface('Lama de refrigeración',frame,3,6,(u,v)=>
      lid(x+.016*(2*u-1),-1.864+.302*v,.014+.016*Math.sin(Math.PI*u)),up)
  }
  for(const s of sides){
    const side=[s,0,0]
    const pod=detachable('Retrovisor',s*.785,.887,.427)
    bar('Brazo de espejo',ink,[-s*.034,.007,0],[s*.148,.104,.021],.027,pod)
    const dome=(a,b,h)=>{
      const t=2*a-1,r=.074*Math.sqrt(Math.max(.025,1-t*t))
      return [s*(.169+.119*t),.126+.88*r*Math.cos(tau*b)+.008*t,.006-.027*t+r*Math.sin(tau*b)*h]
    }
    surface('Carcasa',paint,13,12,(u,v)=>dome(u,v*.5,1),[0,0,1],pod)
    surface('Marco de espejo',ink,13,6,(u,v)=>dome(u,.5+v*.5,.34),back,pod)
    surface('Espejo',metal,12,5,(u,v)=>dome(.068+u*.861,.593+v*.31,.388),back,pod)
    graphic('Junta de puerta',frame,[[-.641,.869],[-.574,.34],[-.52,.266],[.509,.251],[.596,.322],[.657,.853],[.648,.853],[.586,.33],[.503,.263],[-.516,.277],[-.565,.351],[-.632,.869]],
      (z,y)=>sidePt(z,y,s,.006),6,side)
    for(const [a,b] of [[-.634,.855],[.652,.842]])
      surface('Cierre de puerta',frame,6,1,(u,v)=>deckPt(a+.009*v,s*mix(1,b,u),.005),up)
    const handle=(name,m,w,h,d)=>surface(name,m,10,2,(u,v)=>{
      const t=u*2-1
      return sidePt(-.452+w*t,.766+h*(v-.5)*(1-.57*t**8),s,d)
    },side)
    handle('Maneta enrasada',ink,.116,.043,.01)
    handle('Pulsador',paint,.104,.027,.016)
    box('Faldón de estribo',paint,s*.927,.183,.005,.114,.096,1.414,.033)
    box('Perfil inferior',ink,s*.929,.13,.005,.115,.027,1.404,.012)
    graphic('Intermitente de aleta',amber,[[1.632,.599],[1.85,.553],[1.821,.517],[1.637,.552]],
      (z,y)=>sidePt(z,y,s,.013),4,side)
    // All layers sample the fender itself. The contact ring sits flush.
    // The lens is slightly crowned, with its retainer tucked under the glass.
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
      return eye(.936*a*Math.sqrt(1-b*b*.5),.936*b*Math.sqrt(1-a*a*.5),.007+.013*(1-a*a)*(1-b*b))
    },normal),s)
    surface('Línea de capó',ink,24,1,(u,v)=>
      lid(s*(.552-.132*u-.025*Math.sin(Math.PI*u)-.016*u**20+.006*v),.694+1.243*u,.006),up)
    // Outboard radiator pockets with recessed vanes and a daylight blade.
    const pocket=(u,v,d)=>{
      const x=.528+.461*u-.021*v-.043*u*(2*v-1)**6+.025*(1-u)*(1-v)**4
      return chin(s*x,.179+.27*v+.017*u+.027*(1-2*v)*(1-u)**5,d)
    }
    relief('Toma de radiador',ink,16,4,pocket,front,.017,-.002)
    relief('Fondo de toma',voidM,12,3,(u,v,d)=>pocket(.051+.881*u,.122+.593*v,d),front,.021,.014)
    for(const y of [.217,.388,.55])surface('Lama de radiador',frame,12,1,(u,v)=>
      pocket(.042+.886*u,y+.048*v,.03),front)
    surface('Filo de toma',rotor,16,1,(u,v)=>pocket(.054+.89*u,.65+.042*v,.028),front)
    surface('Luz diurna',white,16,1,(u,v)=>pocket(.097+.814*u,.692+.076*v,.03),front)
    surface('Testigo de toma',metal,8,1,(u,v)=>pocket(.393+.206*u,.836+.061*v,.024),front)
    // One level for the entire light ribbon, including the radiused corner.
    const corner=carreraHull[0][1]
    const lens=(x,y,d)=>{
      if(x<=corner){
        const p=rearPt(s*x,y,d)
        p[0]+=s*.56*d*(x/corner)**6
        return p
      }
      const t=(x-corner)/.211
      const p=sidePt(-2+x-corner,y,s,d*(.56+.44*t))
      p[2]-=d*(1-t)
      return p
    }
    for(const [lo,hi,n,hint] of [[0,corner,36,back],[corner,1.114,10,side]]){
      const pt=(u,v,d)=>{
        const x=mix(lo,hi,u),tip=Math.max(0,(x-corner)/.211)
        return lens(x,mix(.65-.045*x**4+.094*tip**3,.781-.018*tip*tip,v),d)
      }
      relief('Máscara continua',voidM,n,3,pt,hint,.019,-.002,ink)
      surface('Tulipa continua',ruby,n,2,(u,v)=>pt(u,.467+.479*v,.022),hint)
      surface('Arco de posición',guide,n,1,(u,v)=>lens(mix(lo,hi,u),.734+.028*v,.026),hint)
    }
    const cell=(name,m,x0,x1,y,h,d)=>surface(name,m,17,2,(u,v)=>
      lens(mix(x0,x1,u)+.029*(1-u)*(1-v),y+h*v-.013*u*u,d),back)
    cell('Freno Carrera',tail,.481,.884,.681,.048,.027)
    cell('Reversa',metal,.507,.679,.654,.016,.028)
    cell('Intermitente trasero',amber,.708,.868,.654,.016,.028)
    cell('Catadióptrico',ruby,.516,.806,.36,.028,.019)
    stops.push(lens(.688,.706,.043))
    const outlet=(name,m,z,r,end)=>bar(name,m,[s*.529,.231,z],[s*.529,.231,end],r,body,24)
    outlet('Embellecedor',rotor,-1.902,.101,-2.057)
    outlet('Bisel de salida',metal,-2.056,.089,-2.063)
    outlet('Cola de escape',voidM,-2.059,.078,-2.068)
  }
  for(const s of sides)band('Freno elevado',repeater,-1.861,-1.571,.012,.036,s*.023)
  stops.push(lid(0,-1.708,.055))
  band('Cierre de capó',frame,1.93,1.939,.409,.006)
  graphic('Escudo de morro',amber,[[-.042,1.8],[0,1.789],[.042,1.8],[.037,1.863],[0,1.894],[-.037,1.863]],(x,z)=>lid(x,z,.009),4,up)
  band('Franja de escudo',ink,1.811,1.83,.034,.013)
  const mouth=(u,v,d)=>{
    const t=2*u-1
    return chin(t*(.503-.034*v),.178+.203*v+.016*(1-2*v)*t**8,d)
  }
  relief('Entrada central',voidM,22,3,mouth,front,.018,-.002)
  for(const h of [.22,.47,.72])surface('Aleta de radiador',frame,20,1,(u,v)=>mouth(u,h+.071*v,.028),front)
  const lip=(t,v,h)=>[t*.884,.178+.017*t**6-.019*v+h,depth(nose,t)+.059-.154*v]
  for(const h of [0,-.057])surface('Labio delantero',ink,26,3,(u,v)=>lip(u*2-1,v,h),[0,h?-1:1,0])
  surface('Canto del splitter',paint,26,1,(u,v)=>lip(u*2-1,0,-.032*v),front)
  surface('Canto del splitter',ink,26,1,(u,v)=>lip(u*2-1,0,-.032-.025*v),front)
  for(const s of sides)surface('Canto del splitter',coal,4,1,(u,v)=>lip(s,u,-.057*v),[s,0,0])
  // Small, widely spaced metal numerals beneath the position ribbon.
  for(const [i,segments] of ['abcdfg','abcdfg','abdeg'].entries()){
    for(const k of segments){
      const [x,y,w,h]={
        a:[0,.016,.029,.005],b:[-.014,.008,.005,.018],c:[-.014,-.008,.005,.018],
        d:[0,-.016,.029,.005],e:[.014,-.008,.005,.018],f:[.014,.008,.005,.018],g:[0,0,.029,.005]
      }[k]
      box('Numeral trasero',metal,(1-i)*.056+x+.23*y,.608+y,-2.011,w,h,.009,0)
    }
  }
  relief('Alojamiento matrícula',frame,18,3,(u,v,d)=>rearPt((2*u-1)*(.288+.048*v),.352+.213*v,d),back,.012,-.001)
  relief('Difusor',ink,36,4,(u,v,d)=>{
    const t=2*u-1
    return rearPt(.884*t,.119+.074*t**8+v*(.181+.031*t*t),d)
  },back,.04,-.001)
  for(const x of [-.32,-.15,.15,.32])
    box('Nervio difusor',coal,x,.167,-2.011,.024,.101,.101,.009)
}
