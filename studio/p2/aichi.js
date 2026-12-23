// A80, 1993 RZ proportions. The glass, sockets and bezels are sampled in
// the panel's own coordinates so that none of the optics float off its skin.
const {sin,cos,PI,sqrt}=Math
const forward=[0,0,1],back=[0,0,-1],up=[0,1,0]

export function aichiBody(c,{frontPt,hood}){
  const {body,sides,repeater,paint,ink,frame,voidM:black,metal,white,amber,rotor,guide,ruby,visor,lamp,tail,
    box,bar,surface,mirror,detachable,light,stops,sidePt,deckPt,rearPt,mix}=c
  const cover=c.finish('Policarbonato','#bddafa',.135,.24)
  cover.transparent=true
  cover.opacity=.16
  cover.depthWrite=false
  cover.forceSinglePass=true
  // A rounded rectangular field with a controlled radius at its corners.
  const panel=(name,m,fn,axis,d,w=1,h=1,k=.9,n=22,l=5)=>surface(name,m,n,l,(u,v)=>{
    const a=2*u-1,b=2*v-1
    return fn(w*a*(1-.107*b**4),h*b*sqrt(1-.72*k*a**4),d)
  },axis)
  function round(fn,axis,x,y,r,h,segments=20){
    return (name,m,a,b,d,e)=>surface(name,m,segments,1,(u,v)=>{
      const t=2*PI*u,k=mix(a,b,v)
      return fn(x+r*k*cos(t),y+h*k*sin(t),mix(d,e,v))
    },axis)
  }

  // A closed aerofoil sweeps from the middle into the two broad roots.
  // The leading edge advances towards the glass as the legs flare out.
  const wing=detachable('Alerón',0,.921,-2.059)
  for(const s of sides){
    const path=(u,v)=>{
      const h=u**7,x=.776*(1-(1-u)**1.48)-.051*h
      const y=.274-.042*u*u-.317*h
      const dx=1.14848*(1-u)**.48-.357*u**6,dy=-.10*u-2.219*u**6
      const a=2*PI*v,k=cos(a),length=Math.hypot(dx,dy)
      const normal=(.021+.019*u**5+.033*h)*sin(a)*(1+.29*k)+.009*(1-k*k)
      return [s*x-s*dy*normal/length,y+dx*normal/length,-.059+.05*u*u+.159*h+k*(.115+.014*u+.049*h)]
    }
    for(const j of [0,1])surface('Arco moldeado',paint,32,8,(u,v)=>path(u,(v+j)/2),[s*(j?-1:1),j?-1:1,0],wing)

  }

  const mouth=(a,b,d)=>frontPt(a*(.444+.021*b),.301+.1*b-.006*a*a,d)
  panel('Bisel de admisión',frame,mouth,forward,.01)
  panel('Entrada central',black,mouth,forward,.015,.972,.903)
  for(let i=-2;i<=2;i++)surface('Lama de radiador',rotor,18,1,(u,v)=>mouth((u*2-1)*.92,.264*i+.044*v,.018),forward)
  surface('Labio inferior',ink,36,3,(u,v)=>frontPt(1.516*(u-.5),.145+.034*v,.024-.013*v),forward)
  const badge=round(hood,up,0,2.171,.049,.043)
  badge('Emblema frontal',metal,1,.71,.005,.012)
  badge('Fondo de emblema',ink,.71,.009,.012,.009)
  const plate=(a,b,d)=>rearPt(.271*a,.402+.107*b,d)
  panel('Marco de matrícula',paint,plate,back,.011)
  panel('Rebaje de matrícula',frame,plate,back,.013,.946,.889)
  const crest=round(rearPt,back,0,.717,.053,.034)
  crest('Insignia',metal,1,.76,.006,.014)
  crest('Interior de insignia',ink,.76,.008,.014,.011)
  for(const s of sides){
    const side=[s,0,0]
    mirror(s,.748,.78,.598)
    // Swept outer corner and a nearly flat lower edge on the bonnet.
    const lens=(a,b,d)=>{
      const x=.52+.238*a-.005*b
      const z=2.095-.022*a-.016*a*a-.133*b*(1+.103*a)
      return hood(s*x,z,d+.005*(1-a*a)*(1-b*b))
    }
    const aim=[0,1,.62]
    panel('Burlete de faro',ink,lens,aim,.009,1,1,.99,26,8)
    panel('Bisel de faro',metal,lens,aim,.013,.968,.929,.99,26,8)
    panel('Caja de proyectores',frame,lens,aim,.016,.931,.862,.99,26,8)
    for(const [x,r,power] of [[-.578,.252,.55],[-.038,.274,1],[.521,.261,.44]]){
      const ring=round(lens,aim,x,-.064,r,2.18*r)
      ring('Cazoleta',black,1.055,.929,.019,.023)
      ring('Reflector',metal,.929,.742,.023,.031)
      ring('Diafragma',visor,.742,.59,.031,.028)
      const projector=ring('Proyector',lamp,.59,.012,.029,.041)
      // Polar mesh coordinates are not a planar aperture. Unroll each
      // emitter into the optics shader's own circular coordinate system.
      const uv=projector.geometry.attributes.uv
      for(let j=0;j<uv.count;j++){
        const a=2*PI*uv.getX(j),k=mix(.5,.01,uv.getY(j))
        uv.setXY(j,.5+k*cos(a),.5+k*sin(a)+(power===1?0:2))
      }
      projector.userData.roundAperture=true
      light(projector,s,power)
    }
    panel('Cubierta de faro',cover,(a,b,d)=>lens(a,b,d+.022*(1-b*b)),aim,.034,.956,.904,.982,24,7)
    surface('Cierre de capó',frame,28,1,(u,v)=>hood(s*(.55-.25*u*u+.005*v),.871+1.241*u,.004),up)
    const vent=(a,b,d)=>frontPt(s*(.613+.111*a+.014*b-.029*b*b),.318+.112*b+.012*a,d)
    panel('Conducto de freno',paint,vent,forward,.009,1,1,.97)
    panel('Toma frontal',black,vent,forward,.014,.779,.781,.96)
    const turn=(a,b,d)=>frontPt(s*(.613+.071*a),.394+.036*b,d)
    panel('Junta de intermitente',frame,turn,forward,.021)
    panel('Intermitente',amber,turn,forward,.026,.909,.786)
    surface('Labio de conducto',paint,18,3,(u,v)=>vent(2*u-1,-.896+.124*u*u+.093*v,.022*sin(PI*u)+.016),forward)
    surface('Unión de paragolpes',frame,26,1,(u,v)=>frontPt(s*.766*u,.455-.053*u**6+.005*v,.007),forward)
    const markers=(a,b,d)=>sidePt(1.861+.079*a,.463+.024*b,s,d)
    panel('Repetidor',amber,markers,side,.009,1,1,.97,10,3)

    // One clear reversing lens, two red combination lamps and amber turn.
    const tray=(a,b,d)=>rearPt(s*(.49+.323*a),.686+.108*b+.012*a,d)
    const oval=(name,m,w,h,d)=>surface(name,m,32,8,(u,v)=>{
      const a=2*u-1,b=sin((v-.5)*PI)
      return tray(a*(w-.304*(1-sqrt(1-.998*b*b))),h*b,d)
    },back)
    oval('Burlete de pilotos',frame,1,1,.009)
    oval('Caja de pilotos',black,.972,.918,.015)
    oval('Cubierta de pilotos',cover,.968,.927,.049)
    for(let i=0;i<4;i++){
      const x=.268+.147*i,y=.686+.012*(x-.49)/.323
      const lens=round((x,y,d)=>rearPt(s*x,y,d),back,x,y,.073,.076)
      const m=i===0?white:i===3?amber:ruby
      lens('Aro de piloto',ink,1.02,.918,.018,.024)
      lens('Borde de tulipa',m,.918,.804,.024,.035)
      lens('Anillo óptico',i===1||i===2?guide:metal,.804,.718,.035,.038)
      lens(i===1||i===2?'Óptica de freno':'Tulipa',i===1||i===2?tail:m,.718,.012,.038,.047)
      surface('Reflejo de tulipa',i===0?metal:m,9,1,(u,v)=>{
        const a=.38+1.79*u,r=.058+.005*v
        return rearPt(s*(x+r*cos(a)),y+r*sin(a),.043)
      },back)
      if(i===2)stops.push(rearPt(s*x,y,.048))
    }
    surface('Canto de paragolpes',paint,32,5,(u,v)=>rearPt(s*.831*u,.545-.082*v,.007+.021*sin(PI*v)*(1-u**6)),back)
    surface('Junta trasera',frame,32,1,(u,v)=>rearPt(s*.829*u,.556+.005*v,.006),back)
    surface('Junta de portón',frame,18,1,(u,v)=>deckPt(-2.217+.505*u,s*(.649+.072*u+.006*v),.006),up)
    const scoop=(a,b,d)=>sidePt(-.731+.107*a-.049*b,.352+.118*b*(1-.62*a),s,d)
    panel('Labio de toma lateral',paint,scoop,side,.024,1,1,.99)
    panel('Toma lateral',ink,scoop,side,.028,.79,.78,.994)
    surface('Reborde lateral',paint,14,4,(u,v)=>scoop(-.805+.175*u*u+.18*v,1.46*u-.74,.028+.021*sin(PI*v)),side)
    surface('Estribo',paint,25,4,(u,v)=>sidePt(-.848+1.681*u,.147+.106*v,s,.011+.028*sin(PI*v)),side)
    for(const z of [-.654,.747])surface('Junta de puerta',frame,1,19,(u,v)=>{
      const t=z<0?z+.23*(1-v)**3:z-.038*(1-v)
      return sidePt(t+.006*u,mix(.252,c.top(t,1),v),s,.005)
    },side)
    const [x,y,z]=sidePt(-.498,.738,s,.003)
    box('Hueco del tirador',ink,x,y,z,.021,.043,.155,.014)
    box('Tirador',paint,x+s*.009,y+.009,z,.022,.031,.146,.011)
  }
  // Narrow upper hatch lighting strip between the two rear wing feet.
  const third=(x,y,d)=>rearPt(.164*x,.817+.016*y,d)
  panel('Luz de portón',ruby,third,back,.009,1,1,.91,12,2)
  panel('Freno elevado',repeater,third,back,.014,.931,.684,.91,12,2)
  stops.push(third(0,0,.015))
  surface('Junta de portón',frame,30,1,(u,v)=>deckPt(-2.217+.006*v,.649*(2*u-1),.006),up)
  const end=rearPt(.473,.248,.096)[2]
  bar('Embellecedor',metal,[.473,.248,end+.218],[.473,.248,end],.072,body,24)
  bar('Cola de escape',black,[.473,.248,end],[.473,.248,end-.004],.062,body,24)
}
