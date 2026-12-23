// Wide-hipped endurance coupe. Local metres, front at +Z.
const {PI,sin,cos,sqrt,abs}=Math
const up=[0,1,0],front=[0,0,1],rear=[0,0,-1]
// Shared lip coordinates. Both the hood opening and the lamp shell sample
// this outline, including the nose sweep in Z and the radius of each corner.
function shield(a,b){
  const z=1.715-.25*b*(1-.116*a**4)
  return [.622+.155*a*(1+.074*b)*(1-.19*b**6)+.027*b,z]
}

export function cutEnduroLamps(panel,cuts,deck,width){
  const g=panel.geometry,p=g.attributes.position
  const cols=p.count/cuts.length,mid=(cols-1)/2
  const first=cuts.indexOf(1.465),last=first+20
  const inner=10,outer=16
  for(let j=first;j<=last;j++)for(const s of [-1,1])for(let i=1;i<mid;i++){
    const a=2*(i-inner)/(outer-inner)-1,b=1-(j-first)/10
    const [x,z]=shield(Math.max(-1,Math.min(1,a)),b)
    const w=i<inner?i/inner:1
    const row=cuts[j]+(z-cuts[j])*w
    p.setXYZ(j*cols+mid+s*i,...deck(row,s*x*w/width(row)))
  }
  // Remove only the two buckets. The rest of the hood stays one paint mesh.
  const index=[]
  for(let i=0;i<g.index.count;i+=3){
    const tri=[0,1,2].map(n=>g.index.getX(i+n))
    const col=Math.abs(tri.reduce((n,k)=>n+k%cols,0)/3-mid)
    const row=Math.min(...tri.map(k=>Math.floor(k/cols)))
    if(row<first||row>=last||col<inner||col>outer)index.push(...tri)
  }
  g.setIndex(index)
  g.computeVertexNormals()
}

export function enduroBody(c,{frontPt,hood,deckLip,slot,tailPair,rearPillars}){
  const {sides,body,paint,accent,metal,white,frame,ink,voidM:black,lamp,
    rotor,visor,repeater,light,stops,bar,detachable,surface,sidePt,rearPt,cabin,mix}=c
  const clear=c.finish('Perspex','#b6d6ef',.11,.16)
  Object.assign(clear,{transparent:true,opacity:.212,depthWrite:false,forceSinglePass:true})
  const field=(name,m,p,axis,d,w=1,h=1,n=18,k=4)=>surface(name,m,n,k,(u,v)=>{
    const a=2*u-1,b=2*v-1
    return p(w*a*(1-.073*b**6),h*b*(1-.229*a**6),d)
  },axis)
  function ring(p,axis,x,y,r,h,segments=20){
    return (name,m,a,b,d,e)=>surface(name,m,segments,1,(u,v)=>{
      const t=2*PI*u,k=mix(a,b,v)
      return p(x+r*k*cos(t),y+h*k*sin(t),mix(d,e,v))
    },axis)
  }
  // All inked panels are eligible for removal by the workshop vinyl pass.
  function roundel(p,axis){
    surface('Pintura de dorsal',white,12,10,(u,v)=>{
      const a=2*u-1,b=2*v-1
      return p(a*sqrt(1-.5*b*b),b*sqrt(1-.5*a*a),.016)
    },axis)
    ring(p,axis,0,-.212,.359,.36,26)('Pintura de número',black,1,.467,.022,.022)
    surface('Pintura de número',black,20,2,(u,v)=>{
      const a=PI*(1-.58*u),r=.526-.19*v
      return p(.167+r*cos(a),1.489*r*sin(a)-.203,.023)
    },axis)
  }
  function stripe(p,n){
    surface('Pintura central',accent,4,n,(u,v)=>p(2*u-1,v,.007),up)
    for(const s of sides)surface('Pintura de filete',ink,1,n,(u,v)=>p(s*(1+.064*u),v,.008),up)
  }
  stripe((x,v,d)=>hood(.15*x,1.001+1.088*v,d),33)
  stripe((x,v,d)=>cabin.crown(.275*x,v,d),16)
  stripe((x,v,d)=>hood(.15*x,-2.089+.655*v,d),18)
  roundel((x,y,d)=>hood(.219*x,1.773-.224*y,d),up)
  // Single central hot-air outlet with a curved inner ramp and rolled edges.
  const chute=(a,b,d)=>hood(a*(.331+.022*b),1.277-.17*b,d)
  field('Bisel de descarga',frame,chute,up,.013,1,1,24,7)
  field('Túnel de aire',black,chute,up,.017,.962,.941,24,7)
  surface('Rampa de radiador',rotor,20,6,(u,v)=>chute(1.796*u-.898,-.861+1.013*v,.02+.023*(1-v)**2),up)
  for(const a of [-1,1])surface('Pared de radiador',paint,10,3,(u,v)=>chute(a*(.986-.123*v),1.79*u-.898,.016+.039*u*v),up)
  for(let i=0;i<3;i++)surface('Aletas del radiador',rotor,18,1,(u,v)=>chute(1.734*u-.867,.326+.141*i+.023*v,.022),up)
  surface('Labio de descarga',paint,20,4,(u,v)=>chute(1.88*u-.94,.847+.17*v,.02*cos(PI*v/2)+.012),up)
  const inlet=(a,b,d)=>frontPt(a*(.458-.047*b),.221+.079*b,d)
  field('Bisel de admisión',frame,inlet,front,.009)
  field('Radiador',black,inlet,front,.013,.955,.858)
  for(const j of [-1,0,1])surface('Lama de radiador',rotor,16,1,(u,v)=>inlet((2*u-1)*.924,.364*j+.055*v,.019),front)
  surface('Babero',ink,34,2,(u,v)=>frontPt((2*u-1)*.738,.117+.024*v,.023),front)
  // Original four-lamp tail and broad ventilated deck.
  slot(1,.565,-.788,.788,.25,ink,.013,.019,c.back)
  slot(1,.341,-.308,.308,.18,frame,.019,.034,c.back)
  for(let j=-4;j<=4;j++)surface('Lama trasera',rotor,1,3,(u,v)=>rearPt(j*.061+.02*(u-.5),.524+.13*v,.025),rear)
  const third=(x,y,d)=>rearPt(.131*x,.706+.009*y,d)
  field('Freno elevado',repeater,third,rear,.011,1,1,10,2)
  deckLip('Alerón',paint,.947,c.back+.017,.084,.188,.061)
  for(let j=0;j<7;j++)surface('Rejilla de motor',ink,18,1,(u,v)=>c.deckPt(-1.9+.093*j+.044*v,(2*u-1)*.538,.012),up)
  for(const s of sides){
    const axis=[s,0,0]
    const flank=(y,z,d)=>sidePt(z,y,s,d)
    // Nose paint climbs the wing as it wraps past the wheel opening.
    surface('Pintura de morro',accent,20,4,(u,v)=>frontPt(s*.762*u,mix(.11,.33-.053*u**6,v),.005),front)
    surface('Pintura de aleta',accent,18,8,(u,v)=>{
      const z=2.089-.509*u
      return flank(mix(.11,.277+.057*u,v),z,.009)
    },axis)
    const pod=(a,b,d)=>frontPt(s*(.611+.112*a+.012*b),.224+.075*b-.01*a,d)
    field('Conducto de freno',ink,pod,front,.014)
    field('Fondo de antiniebla',black,pod,front,.018,.887,.831)
    const aux=ring(pod,front,0,0,.47,.676,16)
    aux('Cerco de antiniebla',metal,1,.757,.021,.027)
    aux('Antiniebla',white,.757,.016,.027,.035)
    const dome=(a,b,d)=>{
      const [x,z]=shield(a,b)
      return hood(s*x,z,d)
    }
    const aim=[0,1,.78]
    const bowl=(a,b,v)=>{
      const [x,y,z]=dome(a,b,0)
      return [x-s*.015*a*v,mix(y,.299+.068*b,v),z-.012*b*v]
    }
    for(const edge of [-1,1]){
      surface('Pared de faro',frame,20,3,(u,v)=>bowl(edge,2*u-1,v),[-s*edge,0,0])
      surface('Cierre de faro',ink,6,3,(u,v)=>bowl(2*u-1,edge,v),[0,0,edge])
      surface('Junta de cúpula',ink,20,2,(u,v)=>dome(edge*(.961+.073*v),2*u-1,.004),aim)
      surface('Junta de cúpula',ink,6,2,(u,v)=>dome(2*u-1,edge*(.968+.053*v),.004),aim)
    }
    surface('Fondo de óptica',black,6,20,(u,v)=>bowl(2*u-1,2*v-1,1),up)
    for(const [b,r,power] of [[-.324,.071,.58],[.449,.09,1]]){
      const [x0,y0,z0]=dome(0,b,0)
      const plane=(x,h,d)=>[x0+s*x,y0-.078+.863*h+.505*d,z0-.505*h+.863*d]
      const reflector=ring(plane,aim,0,0,r,r,24)
      reflector('Cazoleta',ink,.85,1.091,-.105,0)
      reflector('Reflector',metal,1.091,.909,0,.009)
      reflector('Retén',visor,.909,.746,.009,.001)
      light(reflector('Óptica de resistencia',lamp,.746,.008,.001,.019),s,power)
    }
    surface('Cúpula de resistencia',clear,12,20,(u,v)=>{
      const a=2*u-1,b=2*v-1
      return dome(a,b,.006+.027*(1-a*a)*(1-b*b))
    },aim)
    surface('Brillo de mica',clear,16,2,(u,v)=>{
      const b=-.775+1.54*u,a=.61+.068*(v-.5)*(.07+sin(PI*u))+.104*b
      return dome(a,b,.009+.027*(1-a*a)*(1-b*b))
    },aim)
    for(const a of [-.965,.965])for(const b of [-.693,.684]){
      const at=dome(a,b,.005)
      bar('Tornillo de cúpula',metal,at,[at[0],at[1]+.004,at[2]+.003],.006,body,8)
    }
    surface('Cierre de capó',ink,32,1,(u,v)=>hood(s*(.436-.076*u+.006*v),1.015+.947*u,.006),up)
    const filler=ring((x,z,d)=>hood(s*x,z,d),up,.613,.929,.067,.078)
    filler('Anillo del depósito',ink,1,.832,.01,.018)
    filler('Tapón rápido',metal,.831,.008,.018,.027)
    const mirror=detachable('Retrovisor',s*.739,.69,.683)
    bar('Brazo',metal,[-s*.044,-.035,0],[s*.055,.047,0],.014,mirror)
    bar('Carcasa',paint,[s*.058,.049,.069],[s*.058,.049,-.025],.032,mirror,16,.061)
    bar('Espejo',visor,[s*.058,.049,-.025],[s*.058,.049,-.03],.054,mirror,16)
    // Door cuts extend into the roof. The lower sill wraps the fuel cells.
    surface('Cierre de techo',frame,16,1,(u,v)=>cabin.crown(s*(.382+.011*v),u,.004),up)
    surface('Cierre transversal',frame,12,1,(u,v)=>cabin.crown(s*(.382+.616*u),.173+.008*v,.004),up)
    for(const z of [-.395,.747])surface('Junta de puerta',frame,1,16,(u,v)=>{
      const a=z+.005*u+(z<0?.028:-.024)*(1-v)
      return flank(mix(.288,c.top(a,1),v),a,.008)
    },axis)
    surface('Corte de puerta',frame,26,1,(u,v)=>flank(.285+.005*v,mix(-.781,.876,u),.007),axis)
    surface('Pintura de estribo',accent,28,4,(u,v)=>flank(.118+.111*v,mix(-.775,.875,u),.007),axis)
    surface('Pintura de filete',ink,28,1,(u,v)=>flank(.229+.012*v,mix(-.775,.875,u),.008),axis)
    roundel((x,y,d)=>flank(.458+.2*y,.131-s*.203*x,d),axis)
    const handle=(a,b,d)=>flank(.57+.023*b,-.277+.079*a,d)
    field('Tirador',ink,handle,axis,.009,1,1,10,3)
    field('Pulsador',metal,handle,axis,.014,.75,.516,10,2)
    const scoop=(a,b,d)=>flank(.501+.139*b,-.57+.107*a+.011*b,d)
    field('Entrada lateral',ink,scoop,axis,.012,1,1,14,6)
    field('Conducto lateral',black,scoop,axis,.018,.772,.864,12,4)
    surface('Labio de toma',paint,18,8,(u,v)=>{
      const h=2*u-1
      return scoop(-.652-1.003*v+.37*h*h,h,.004+.074*(1-h**4)*(1-v)**2)
    },axis)
    for(const edge of [-1,1])surface('Ribete de toma',paint,12,3,(u,v)=>scoop(mix(-.411,.807,u),edge*(.971-.118*v),.009+.022*v),axis)
    surface('Corte posterior',frame,1,16,(u,v)=>flank(.145+.49*v,-.748+.068*v+.005*u,.006),axis)
    const intake=(a,b,d)=>hood(s*(.71+.082*a),-.929+.169*b,d)
    field('Admisión superior',ink,intake,up,.015)
    for(let i=0;i<5;i++)surface('Branquia de admisión',paint,8,2,(u,v)=>intake(1.91*u-.955,-.74+.331*i+.138*v,.023+.015*v),up)
    rearPillars(s,-1.788,.551,.816,.128,.819)
    tailPair(s,.665,.561,.106)
    tailPair(s,.409,.567,.066,.8)
    stops.pop() // One brake glint per side, on the larger lamp.
    const z=c.back-.063,x=s*c.opt.outletX,y=c.opt.outletY
    bar('Embellecedor',metal,[x,y,z+.245],[x,y,z],.074,body,22)
    bar('Cola de escape',black,[x,y,z],[x,y,z-.004],.062,body,22)
  }
  stops.push(third(0,0,.012))
}
