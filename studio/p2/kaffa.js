// Type 1 saloon, local metres, +Z at the front. The wheel openings belong
// to the bolt-on wings, not to the narrow passenger cell underneath.
const {PI,sin,cos,sqrt,abs}=Math
const mix=(a,b,t)=>a+(b-a)*t
const sides=[-1,1],up=[0,1,0]

export function kaffaWings({deckPt,surface,paint,ink,frame,sidePt,shoulder,front,rear,base,service}){
  for(const s of sides){
    const axis=[s,0,0]
    surface('Costado',paint,78,8,(u,v)=>{
      const z=mix(-1.935,1.935,u)
      return sidePt(z,mix(base,shoulder(z),v),s)
    },axis)
    for(const zc of [front,rear]){
      const f=zc===front,dir=f?1:-1,n=service?48:32
      // The inner bead runs from the running board to the valance. A
      // quarter-ellipse across it turns tangent to the arch at the rolled lip.
      const arch=(u,v)=>{
        const a=mix(-.246,PI+.343,u),c=cos(a),h=sin(a)
        const k=sin(v*PI*.5),q=cos(v*PI*.5)
        const outerZ=zc+dir*.371*c,outerY=.321+.353*h
        const jointZ=zc+dir*((f?.595:.676)*c-(f?.031:.012))
        const jointY=.374+(f?.461:.482)*h
        let [jointX,,seamZ]=sidePt(jointZ,jointY,1)
        if(jointY>shoulder(jointZ)){
          let lo=0,hi=1
          for(let j=0;j<10;j++){
            const mid=(lo+hi)/2
            if(deckPt(jointZ,mid)[1]>jointY)lo=mid
            else hi=mid
          }
          const pt=deckPt(jointZ,lo)
          jointX=pt[0]
          seamZ=pt[2]
        }
        jointX-=.013
        const x=mix(jointX,.758,k)+.012*k*h
        return [s*x,mix(outerY,jointY,q),mix(outerZ,seamZ,q)]
      }
      surface('Aleta envolvente',paint,n,service?13:9,arch,axis)
      surface('Labio de aleta',paint,n,3,(u,v)=>{
        const [x,y,z]=arch(u,1)
        return [x-s*.017*(1-cos(1.57*v)),y-.012*sin(1.57*v)*(y-.321)/.353,z-.012*sin(1.57*v)*(z-zc)/.371]
      },axis)
      surface('Guardabarros interior',ink,n,2,(u,v)=>{
        const [x,y,z]=arch(u,1)
        return [mix(x-s*.015,s*.349,v),y-.01*(y-.321)/.353,z-.01*(z-zc)/.371]
      },[0,-1,0])
      for(const end of [0,1])surface('Retorno de aleta',paint,12,2,(u,v)=>{
        const [x,y,z]=arch(end,u)
        return [x,y-.025*v,z+dir*(end?1:-1)*.016*v]
      },[0,-1,0])
      surface('Junquillo de aleta',frame,n,1,(u,v)=>{
        const [x,y,z]=arch(u,.041+.015*v)
        return [x+s*.001,y+.002,z]
      },axis)
    }
  }
}

export function kaffaWindows({pane,surface,flank,frame,glass,metal,paint,s}){
  const axis=[s,0,0]
  pane(frame,[[.146,.159],[.157,.405],[.201,.677],[.257,.815],[.321,.866],[.419,.869],[.403,.136],[.19,.133]],.009)
  pane(glass,[[.167,.184],[.18,.413],[.219,.666],[.272,.778],[.338,.822],[.397,.825],[.384,.18],[.197,.176]],.016)
  pane(frame,[[.443,.135],[.451,.857],[.797,.882],[.904,.834],[.939,.692],[.958,.157],[.934,.126]],.009)
  pane(glass,[[.462,.18],[.47,.816],[.795,.831],[.882,.787],[.92,.675],[.935,.193],[.92,.171]],.016)
  surface('Deflector',metal,1,8,(u,v)=>flank(.802+.011*u+.019*v,.174+.647*v,.021),axis)
  surface('Vierteaguas',paint,38,3,(u,v)=>flank(.045+.933*u,.951+.033*v-.207*(2*u-1)**6,.014+.01*sin(PI*v)),axis)
}

export function kaffaTrim(c){
  const {body,cabin,paint,frame,ink,voidM,metal,white,glass,amber,tail,guide,ruby,lamp,box,bar,surface,detachable,light,stops,sidePt,deckPt,width,service}=c
  const deck=(x,z,d)=>deckPt(z,x/width(z),d)
  const strip=(name,m,a,b,w,f,n=26)=>surface(name,m,n,1,(u,v)=>f(mix(a,b,u),w*(v-.5)),up)
  strip('Nervio de capó',metal,.665,1.878,.012,(z,x)=>deck(x,z,.009))
  // Edges and handles sit on the same curved stamping as the paint.
  strip('Junta superior de tapa',frame,-.809,.809,.007,(t,d)=>deckPt(-1.494+d,t,.008))
  strip('Junta inferior de tapa',frame,-.698,.698,.007,(t,d)=>deckPt(-1.9+d,t,.008))
  strip('Remate de capó',frame,-.655,.655,.008,(t,d)=>deckPt(1.894+d,t,.009))
  bar('Asa de maletero',metal,deck(0,1.779,.029),deck(0,1.883,.036),.014,body,12,.009)
  for(const z of [1.779,1.883])bar('Anclaje de asa',metal,deck(0,z,.006),deck(0,z,.036),.012)
  for(const dir of sides){
    const face=[0,0,dir]
    const path=(t,v,d)=>[t*.738,.325+v,dir*(2.024-.154*t**4+d)]
    surface('Paragolpes cromado',metal,42,7,(u,v)=>path(2*u-1,.045*cos(PI*v),.011*sin(PI*v)),face)
    surface('Retorno de paragolpes',metal,42,2,(u,v)=>path(2*u-1,.045*(2*v-1),-.009),face)
    for(const s of sides){
      const x=.374*s,z=1.997*dir
      box('Tope de paragolpes',metal,x,.347,z,.051,.192,.076,.023,body,.054*dir)
      if(dir===1){
        // Raised bumper rails curve around the front guards.
        surface('Defensa tubular',metal,24,8,(u,v)=>{
          const a=v*2*PI,t=s*(.476+.501*u)
          return path(t,.139*(1-u**6)+.012*cos(a),-.021+.012*sin(a))
        },face)
      }
      bar('Soporte de paragolpes',ink,[x,.317,z],[x,.317,dir*1.704],.016)
    }
  }
  for(const s of sides){
    const axis=[s,0,0],front=[0,.47,.883],aft=[0,.34,-.94]
    // Optical axes and seat use the same local datum. Rolled aluminium
    // returns surround the convex glass and the gasket is behind the rim.
    function lampUnit(at,normal,r){
      const ring=(name,m,r0,r1,h0,h1,curve=0)=>surface(name,m,service?32:20,curve?4:1,(u,v)=>{
        const a=2*PI*u,k=r*mix(r0,r1,v)
        return at(k*cos(a),k*sin(a),mix(h0,h1,v)+curve*sin(PI*v))
      },normal)
      return ring
    }
    const pod=(x,y,d)=>[s*(.558+x),.595+.883*y+.47*d,1.748-.47*y+.883*d]
    const head=lampUnit(pod,front,.129)
    head('Cuenco de aleta',paint,1.32,1.015,-.25,-.004,.016)
    head('Burlete de faro',ink,1.04,.986,-.008,.002)
    head('Bisel de faro',metal,.992,.857,.002,.013,.006)
    head('Cerco interior',frame,.857,.813,.013,.009)
    const lens=head('Lente de cruce',lamp,.813,.006,.009,.031,.004)
    lens.userData.projector=true
    light(lens,s)
    for(let i=-3;i<=3;i++){
      const x=i*.021,h=sqrt(.099**2-x*x)
      surface('Estría de vidrio',white,1,7,(u,v)=>{
        const y=h*(2*v-1),k=Math.hypot(x,y)/.105
        return pod(x+.0015*u,y,.032-.022*k+.004*sin(PI*k))
      },front)
    }
    const foot=(x,y,d)=>[s*(.567+x),.518+.94*y+.34*d,-1.726+.34*y-.94*d]
    const back=lampUnit((x,y,d)=>foot(x,y*1.32,d),aft,.067)
    back('Zócalo de piloto',paint,1.66,1.017,-.136,0,.013)
    back('Junta de piloto',ink,1.03,.96,0,.005)
    back('Cerco de piloto',metal,.963,.851,.005,.009)
    back('Tulipa',ruby,.854,.727,.009,.016)
    back('Posición',guide,.728,.618,.016,.018)
    back('Óptica de freno',tail,.62,.01,.018,.028,.002)
    stops.push(foot(0,0,.029))
    bar('Embellecedor',metal,[s*.22,.244,-1.71],[s*.22,.244,-2.015],.023,body,16)
    bar('Cola de escape',voidM,[s*.22,.244,-2.014],[s*.22,.244,-2.018],.018)
    box('Indicador de aleta',metal,s*.591,.808,1.262,.073,.043,.159,.02,body,.091)
    box('Intermitente',amber,s*.591,.804,1.33,.059,.034,.044,.014,body,.091)
    box('Estribo',ink,s*.668,.21,.057,.184,.047,1.52,.019)
    box('Perfil de estribo',metal,s*.76,.21,.057,.009,.021,1.506,.004)
    const side=(z,y,d)=>sidePt(z,y,s,d)
    surface('Moldura de cintura',metal,54,2,(u,v)=>{
      const z=mix(-1.229,.73,u)
      return side(z,.91+.018*v+.02*sin(u*PI),.009+.004*sin(v*PI))
    },axis)
    for(const z of [-.373,.602]){
      surface('Junta de puerta',frame,1,18,(u,v)=>side(z+.006*u,.245+.71*v,.004),axis)
    }
    const [x,y,z]=side(-.262,.875,.019)
    bar('Tirador',metal,[x,y,z-.067],[x,y,z+.058],.011)
    for(const a of [-.058,.053])bar('Pie de tirador',metal,[x,y,z+a],[x-s*.033,y,z+a],.012)
    const mirror=detachable('Retrovisor',...side(.567,.956,0))
    bar('Brazo de retrovisor',metal,[0,0,0],[s*.131,.089,-.018],.009,mirror)
    bar('Cazoleta de espejo',metal,[s*.129,.094,-.001],[s*.129,.094,-.031],.031,mirror,20,.059)
    bar('Espejo',glass,[s*.129,.094,-.031],[s*.129,.094,-.034],.051,mirror,20)
    strip('Junta de capó',frame,.691,1.894,.007,(z,t)=>deck(s*width(z)*(.792-.114*(z-.691))+t,z,.006))
    strip('Cierre del motor',frame,-1.9,-1.494,.008,(z,t)=>deck(s*width(z)*(.809+.271*(z+1.49))+t,z,.008))
  }
  for(let i=-15;i<=15;i++){
    surface('Rejilla de luneta',ink,1,4,(u,v)=>cabin.screen(0,i*.044+.018*u,.147+.106*v,.007),[0,1,-1])
  }
  box('Plinto de matrícula',paint,0,.487,-1.906,.397,.157,.058,.024,body,.15)
  box('Luz de matrícula',paint,0,.591,-1.898,.15,.058,.132,.029,body,.29)
}
