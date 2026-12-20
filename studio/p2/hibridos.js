import {streetBody} from './calle.js'
import {recordHeight,recordGlass,recordBody} from './records-body.js'
import {noseDetails} from './frentes-p10.js'
// P10. +Z towards the front bumper. Stations are in metres. The light faces,
// their returns and the paint all sample the same compound curvature.
const {PI,sin,cos,sqrt,abs,max,min,pow}=Math
const sat=t=>min(1,max(0,t))
const smooth=t=>sat(t)**2*(3-2*sat(t))
const bell=t=>Math.exp(-t*t)
const splines=new WeakMap()
// Natural cubic through each irregularly spaced rail. The second derivative
// is continuous even at the axle. Never derive the paint from the wheel cut.
function rail(rows,j){
  const x=rows.map(r=>r[0]),y=rows.map(r=>r[j]),n=x.length
  const c=Array(n).fill(0),v=[0]
  for(let i=1;i<n-1;i++){
    const s=x[i]-x[i-1],t=x[i+1]-x[i],b=2*(s+t)-s*c[i-1]
    c[i]=t/b
    v[i]=(6*((y[i+1]-y[i])/t-(y[i]-y[i-1])/s)-s*v[i-1])/b
  }
  for(let i=n-2;i>0;i--)c[i]=v[i]-c[i]*c[i+1]
  return z=>{
    let i=1
    while(i<n-1&&z>x[i])i++
    const h=x[i]-x[i-1],b=sat((z-x[i-1])/h),a=1-b
    return a*y[i-1]+b*y[i]+h*h*((a**3-a)*c[i-1]+(b**3-b)*c[i])/6
  }
}
export function hybridRail(o){
  if(!splines.has(o))splines.set(o,[1,2,3].map(j=>rail(o.hull,j)))
  return splines.get(o)
}
export function hybridHeight(o,z,t){
  const [,centre,fender]=hybridRail(o)
  const y=centre(z),a=t*t
  if(o.record)return recordHeight(o,z,t,y,fender(z))
  const f=o.id==='tridente',p=o.id==='p1',s=o.id==='spyder'
  const shift=f?.28:s?.205:p?.224:.356
  const crown=y+(fender(z)-y)*smooth((t-shift)/(.858-shift))
  const fade=smooth((z-.64)/.67)
  const roll=.031*a+.064*a**5
  if(!fade)return crown-roll
  const q=sat((z-1)/(o.nose-1)),x=t*hybridRail(o)[0](z)
  const rise=(fender(z)-y)
  // Separate the bonnets in section as well as in plan. Anchor the outer
  // return to the wheel arch, and fade into the production scuttle.
  const base=y+rise*smooth((t-(f?.198:s?.218:p?.204:.306))/(f?.596:s?.567:p?.61:.508))
  let form
  if(f){
    // Slim central keel. Each valley sweeps up into the lighting spine.
    const ridge=.493-.373*q
    form=.04*bell(x/(.125+.147*(1-q)))*(.48+.52*q)
      -.043*bell((x-ridge-.07)/.153)*sin(PI*q)
      +.016*bell((x-ridge)/.049)*sin(PI*q)
      +.03*bell((t-.74)/.177)*q
  }else if(p){
    const fin=.464-.212*q
    form=.058*bell(x/.143)*sin(PI*q)**1.35
      -.058*bell((x-.245)/.153)*bell((z-1.72)/.423)
      +.038*bell((x-fin)/.083)*sin(PI*q)
      +.026*bell((t-.761)/.219)*q
  }else if(s){
    // A nearly flat luggage lid between two round, forward-reaching wings.
    form=.039*bell((t-.72)/.224)*(.41+.59*q)
      -.026*bell((x-.431+.064*q)/.13)*sin(PI*q)
      +.018*bell(x/.33)*sin(PI*q)
  }else{
    const fold=.512-.247*q
    form=.038*bell((x-fold)/.092)*sin(PI*q)
      -.02*bell((x-fold-.145)/.114)*sin(PI*q)
      +.012*bell(x/.29)*sin(PI*q)+.034*bell((t-.709)/.267)*q
      -.046*q**6
  }
  return crown-roll+fade*(base-crown+form*(1-t**8))
}
export function hybridSpoke(o,surface,p,m,s,face,R,i){
  const hand=i%2?1:-1,split=o.id==='spyder',hook=o.id==='p1'
  const point=(u,v,back=0)=>{
    const w=o.id==='iska'?.078+.065*v:o.id==='serpe'?.016+.037*v:(o.id==='alsace16'?.056:split?.046:hook?.063:o.id==='zen'?.087:.075)+.032*(1-v)
    const swept=o.id==='iska'?.137*v*v:o.id==='alsace16'?-.014*v:o.id==='serpe'?hand*.04*v:hand*((split?.105:.122)*(v-.15))+(hook?.142*v*v:o.id==='zen'?-.077*v:0)
    return [s*face*(.89+.123*v-.112*sin(PI*v)+.026*sin(PI*u)-.103*back),R*(.17+.773*v),R*(w*(2*u-1)+swept)]
  }
  surface('Radio bifurcado',m,2,4,(u,v)=>point(u,v),[s,0,0],p)
  for(const j of [0,1])surface('Canto forjado',m,4,1,(u,v)=>point(j,u,v),[0,0,j*2-1],p)
}
export function hybridGlass(o,pane,frame,glass,surface,flank,s){
  if(o.record)return recordGlass(o,pane,frame,glass,surface,flank,s)
  const f=o.id==='tridente',p=o.id==='p1',a=f?.167:p?.044:.213
  pane(frame,[[a,.351],[a+.032,.641],[a+.133,.885],[.48,.966],[.769,.961],[.91,.859],[.977,.507],[.992,.086],[.746,.089],[.46,.109],[a+.069,.19]],.009)
  const post=f?.345:p?.284:.366
  // Keep the long highlight on a single patch, including the rolled A-pillar.
  surface('Ventanilla',glass,24,10,(u,v)=>{
    const left=post+.042*v,right=.959-.022*v-.126*v**5
    const lower=.155+.059*(1-u)**2,upper=.904-.077*(1-u)**5-.036*u**6
    return flank(left+(right-left)*u,lower+(upper-lower)*v,.016)
  },[s,0,0])
  pane(glass,[[a+.034,.38],[a+.07,.63],[post+.01,.805],[post-.035,.236],[a+.094,.277]],.017)
}
export function hybridBody(c,{D,hood,frontPt,highStop,ductPanel,popEighties}){
  const {opt:o,body,sides,paint,ink,coal,accent:A,frame,voidM:black,metal,white,amber,rotor,guide,ruby,lamp,tail,glass,seat,visor,repeater,
    box,bar,graphic,surface,relief,detachable,light,stops,group,cabin,back:B,nose:N,top,sidePt,rearPt,mix,width}=c
  const F=o.id==='tridente',P=o.id==='p1',S=o.id==='spyder',J=o.id==='zen'
  // Keep the same outlines in motion. Only undersample the hidden cups and short slats.
  const detail=c.service
  const up=[0,1,0],fore=[0,0,1],aft=[0,0,-1]
  const rear=(x,y,d=0)=>rearPt(x,y,d),front=(x,y,d=0)=>frontPt(x,y,d)
  const start=o.cabin.low[1]
  const patch=(name,m,map,dir,x0,x1,y0,y1,d,n=10,h=2,parent=body)=>
    surface(name,m,n,h,(u,v)=>map(mix(x0,x1,u),mix(y0,y1,v),d),dir,parent)
  const span=(name,m,map,dir,d,n=12,h=3)=>patch(name,m,map,dir,0,1,0,1,d,n,h)
  // Moulded parts have opaque walls down to the bearing panel. Thin paint
  // and glass layers keep their own small offsets to avoid depth fighting.
  function insert(name,m,map,dir,x0,x1,y0,y1,d,n,h,seat=.009){
    return relief(name,m,n,h,(u,v,z)=>map(mix(x0,x1,u),mix(y0,y1,v),z),dir,d,seat,frame)
  }
  function oval(name,m,p,dir,x,y,a,b,d,n=6,bow=.004,parent=body,seat){
    const map=(u,v,z)=>{
      const k=2*u-1,l=2*v-1,dx=k*sqrt(1-.5*l*l),dy=l*sqrt(1-.5*k*k)
      return p(x+a*dx,y+b*dy,z+bow*(1-dx*dx-dy*dy))
    }
    if(seat!==undefined)return relief(name,m,n,n,map,dir,d,seat,frame)
    return surface(name,m,n,n,(u,v)=>map(u,v,d),dir,parent)
  }
  function ring(name,m,p,dir,x,y,a,b,d,t=.2,steps=20){
    return surface(name,m,steps,2,(u,v)=>{
      const k=1-v*t,q=2*PI*u
      return p(x+a*k*cos(q),y+b*k*sin(q),d+.005*sin(PI*v))
    },dir)
  }
  function well(name,p,dir,lift=.016,m=ink,n=12,h=3){
    relief(name,m,n,h,p,dir,lift,-.009,frame)
    patch('Interior de conducto',black,p,dir,.035,.965,.066,.924,lift+.004,n,h)
  }
  function seam(name,m,p,dir,points,d=.009,w=.008){
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[x,y]=points[i],k=w/Math.hypot(x-a,y-b)
      surface(name,m,Math.ceil(Math.hypot(x-a,y-b)*16)+1,1,(u,v)=>
        p(mix(a,x,u)+(y-b)*k*(v-.5),mix(b,y,u)-(x-a)*k*(v-.5),d),dir)
    }
  }
  // A closed aerofoil with matching edge samples, mounted independently
  // so changing the wing and losing it in a crash leave the deck intact.
  function spoiler(w,h,chord,z,mat){
    const y=hood(0,z)[1]+h,g=detachable('Alerón',0,y,z)
    const foil=(u,v,k)=>{
      const t=2*u-1
      return [w*t,.017*sin(PI*v)-.027*v-(P?.079:.033)*t*t-k*(.02+.013*sin(PI*v)),(v-.5)*chord+(F?.115:.087)*t*t]
    }
    for(const j of [0,1]){
      surface('Plano de cola',j?ink:mat,24,4,(u,v)=>foil(u,v,j),[0,1-2*j,0],g)
      surface('Canto de fuga',mat,24,1,(u,v)=>foil(u,j,v),[0,0,2*j-1],g)
      surface('Remate de ala',mat,4,1,(u,v)=>foil(j,u,v),[2*j-1,0,0],g)
      const [x,a,b]=foil(.5+(2*j-1)*(S?.332:.244),.5,1),floor=hood(x,z+b)[1]-y-.029
      if(a>floor)box('Soporte de ala',ink,x,(a+floor)/2,b,.051,a-floor+.018,chord*.414,.005,g)
    }
  }
  if(o.street)return streetBody(c,{D,popEighties,hood,front,rear,up,fore,aft,patch,span,insert,oval,ring,well,seam,spoiler,highStop,ductPanel,outlet,ribs})
  // Side intakes, rocker panels and mirror mounts.
  if(F||P){
    // Visible engine under the long glazed deck. A raised spine between
    // the two banks follows the slope of the rear screen, not the roof.
    const window=(x,v,d)=>cabin.screen(0,x*(P?.64+.31*v:.59+.286*v),v,d)
    const q=[0,1,-1]
    patch('Puente de admisión',frame,window,q,-.132,.132,.12,.704,.022,4,7)
    for(const s of sides){
      patch('Tapa de bancada',F?paint:rotor,window,q,s*.156,s*.424,.201,.587,.031,5,8)
      patch('Filete de bancada',metal,window,q,s*.246,s*.281,.241,.537,.037,1,6)
      for(let i=0;i<(P?4:6);i++){
        const t=.224+i*(P?.082:.058)
        insert('Runner',rotor,window,q,s*.436,s*.624,t,t+.035,.024,detail?4:2,1)
      }
      for(let i=0;i<3;i++){
        const t=.23+i*.122
        insert('Lama de contrafuerte',ink,window,q,s*.772,s*.93,t,t+.053,.027,detail?5:3,1)
      }
      seam('Junta de contrafuerte',ink,window,q,[[s*.963,.101],[s*.977,.502],[s*.966,.923]],.024,.018)
    }
  }
  const base=o.base
  const lip=(u,v,d)=>front((2*u-1)*(width(N)-.007),base+.006+.037*v+(J?.026:.012)*(2*u-1)**4,d)
  relief('Labio delantero',ink,32,1,lip,fore,.045,-.038,frame)
  const pan=(u,v,d)=>{
    const t=u*2-1
    const hem=.041*t**4
    const height=J?.217:F?.231:P?.217:.157
    return rear(t*(.861-.027*v-.061*(1-v)**3),base+.003+hem+v*height*(.97-.35*t*t+.157*t**6),d)
  }
  relief('Difusor de túneles',ink,28,3,pan,aft,.031,-.041,frame)
  patch('Plano bajo',black,pan,aft,.02,.98,.059,.569,.038,23,2)
  for(const i of [-3,-2,-1,1,2,3]){
    const x=i*(J?.135:F?.132:.174)+(J?Math.sign(i)*.183:0)
    const z=rear(x,base+.045,.074)[2]
    for(const f of [-1,1])surface('Aleta de extracción',frame,4,1,(u,v)=>
      [x+f*.011,base-.013+.028*(1-u)+v*(.164-.073*u),z+.388*u+.048*v*v], [f,0,0])
    surface('Canto del difusor',rotor,1,2,(u,v)=>[x+(u-.5)*.022,base+.015+v*.164,z+.048*v*v],aft)
  }
  const deck=(s)=>(x,z,d)=>hood(s*x,z,d)
  function outlet(x,y,r,stretch=1){
    const z=rear(x,y,.076)[2]
    for(const [name,m,radius,z0,z1] of [['Embellecedor',metal,1,.16,0],['Cola de escape',black,.831,.018,-.003]]){
      const pipe=bar(name,m,[x,y,z+z0],[x,y,z+z1],r*radius,body,20)
      if(stretch!==1)pipe.geometry.scale(stretch,1,1)
    }
  }
  // One removable mirror assembly per side. Stalk bases sample the shoulder.
  for(const s of sides){
    const flank=(z,y,d)=>sidePt(z,y,s,d),dir=[s,0,0],cap=deck(s)
    const root=hood(s*(width(start-.209)-.119),start-.209)
    const pivot=detachable('Retrovisor',...root)
    const h=o.id==='zeta-c'?.225:F?.161:S?.124:.107,x=o.id==='zeta-c'?.204:F?.189:.154
    bar('Pie de retrovisor',F?ink:paint,[0,-.035,0],[s*(x-.03),h-.017,-.034],.022,pivot,8,.016)
    const mirror=(u,v,d)=>[s*(x+u),h+v-.012*(u/.097)**2,-.028+d-.23*u]
    oval('Coquilla',paint,mirror,fore,0,0,.097,.046,.002,9,.076,pivot)
    oval('Junta de espejo',ink,mirror,aft,0,0,.097,.046,.002,8,-.01,pivot)
    oval('Espejo',glass,mirror,aft,0,0,.082,.035,-.011,6,-.008,pivot)
    const a=o.rear+o.rearArch+.074,b=o.front-o.arch-.074
    const rocker=(u,v,d)=>flank(mix(a-.031,b+.035,u),base+.12*v+.032*(u*2-1)**6,d+.046*(1-v)**2)
    relief('Faldón de estribo',F||J?ink:paint,18,3,rocker,dir,.018,-.04,paint)
    patch('Filo del estribo',J?A:ink,rocker,dir,0,1,.03,.23,.026,18,1)
    const cut=F?[[a+.274,.826],[a+.492,.421],[a+.678,.233],[b-.216,.206],[b,.354],[b,.772]]:
      P?[[a+.135,.824],[a+.628,.313],[a+.938,.205],[b-.132,.239],[b,.618],[b-.012,.762]]:
      S?[[a+.312,.823],[a+.344,.532],[a+.481,.24],[b-.29,.217],[b-.122,.303],[b,.771]]:
      [[a+.247,.825],[a+.417,.472],[a+.665,.247],[b-.13,.253],[b-.038,.339],[b,.792]]
    seam('Corte de puerta',frame,flank,dir,cut,.011,.008)
    const hx=a+(o.id==='alsace16'?.746:F?.585:P?.601:S?.538:.526)
    oval('Tirador',J?metal:frame,flank,dir,hx,top(hx,1)-.067,.073,.016,.016,5,.004,body,-.005)
    if(F){
      const duct=(u,v,d)=>flank(a+.032+u*(1.082-.157*v)+.186*(1-v)**2,
        .341+.412*v+.135*u-.203*v*u+.083*(1-u)**3,d+.045*(1-v)*sin(PI*u))
      well('Boca lateral triangular',duct,dir,.025,frame,16,6)
      patch('Ala del pontón',paint,duct,dir,.001,.998,-.123,.051,.038,18,2)
      patch('Borde del canal',paint,duct,dir,.014,.98,.817,1.021,.033,18,2)
      patch('Cara de la toma',rotor,duct,dir,.088,.154,.075,.746,.037,3,6)
      ductPanel(s,[[a+.041,.693],[a+.106,.547],[a+.14,.439],[a+.186,.422],[a+.135,.657]],.047,'Nervio del conducto',rotor,4)
      const fin=(u,v,d)=>cap(.739+.093*u+.122*v,-1.789+.265*v+.055*u,d)
      well('Refrigeración de freno',fin,up,.012,frame,7,3)
    }else if(P){
      const arc=(u,v,d)=>flank(mix(a+.044+.21*(1-v)**2,b-.137-.164*v,u),
        .225+.302*(1-u)**2*v+.241*v+.085*u**4+.137*(1-u)**4+.05*sin(u*PI),d+.044*v*sin(PI*u))
      well('Puerta de carbono',arc,dir,.021,ink,21,5)
      patch('Arco de la puerta',ink,arc,dir,.009,.994,.637,1.002,.034,18,2)
      patch('Filo del pontón',rotor,arc,dir,.019,.96,.917,.978,.04,18,1)
      patch('Labio inferior',frame,arc,dir,.047,.946,.033,.104,.031,18,1)
      ductPanel(s,[[.342,.681],[.601,.732],[.218,.729],[-.105,.65]],.019,'Alivio de puerta',ink,6)
    }else if(S){
      const inlet=(u,v,d)=>flank(a+.012+.257*u+.042*v,.287+.493*v+.077*u-.184*v*u,d)
      well('Entrada vertical',inlet,dir,.018,ink,8,6)
      patch('Borde de toma',paint,inlet,dir,.723,1.101,0,1,.03,4,6)
      for(const k of [0,1]){
        const stripe=(u,v,d)=>flank(mix(a+.351,b-.023,u),.35+.216*(1-u)**2+.074*k+.054*v,d)
        span('Pintura lateral',A,stripe,dir,.014,18,2)
      }
    }else if(J){
      const blade=(u,v,d)=>flank(a+.045+.349*u+.38*u*(1-v),.292+.509*v+.036*u-.14*u*v,d+.055*u*sin(PI*v))
      well('Canal del contrafuerte',blade,dir,.023,ink,9,7)
      patch('Cuchilla lateral',paint,blade,dir,.828,1.126,.063,.995,.039,4,8)
      // The two flashes taper against the blade, and turn at different heights.
      // Each colour has a single shared edge at the bend, with no overlay.
      for(const [m,shift,h,reach] of [[D,0,.06,.04],[A,-.089,.036,.257]]){
        const ribbon=(u,v,d)=>{
          const k=2*abs(u-.5),upper=u<=.5
          const z=b-reach-.07*v-k*(upper?b-a-.439-reach:1.5-reach)
          const y=.392+shift+h*v+(upper?.262*k:-.139*sin(1.89*k))
          return flank(z,y,d+.041*(upper?k**5:0))
        }
        span('Pintura lateral',m,ribbon,dir,.029,36,2)
      }
    }
    if(F)for(const k of [-1,1])outlet(s*(o.outletX+.068*k),o.outletY,.058)
    if(J)for(const k of [-1,1])outlet(s*(.132+.065*k),.237,.054)
  }
  if(P)outlet(0,.624,.087,1.76)
  if(S)roadster()
  function roadster(){
    // The screen ends on the actual scuttle. The two pods close the rear
    // bulkhead, leaving an open tub down to the separate cockpit floor.
    const screen=(t,v,d)=>{
      const z=start-.139*t*t,h=top(z,.738*t/width(z))-.021
      return [t*(.738-.108*v),mix(h,o.h-.055*t*t,v)+.024*sin(PI*v)+d*.55,
        mix(z,.246-.091*t*t,v)+.056*sin(PI*v)+d]
    }
    patch('Marco de luna',ink,screen,fore,-1,1,0,1,0,22,7)
    patch('Parabrisas',glass,screen,fore,-.949,.949,.088,.936,.012,22,7)
    if(c.solar)patch('Banda solar',visor,screen,fore,-.945,.945,.732,.939,.018,22,3)
    patch('Perfil de luna',metal,screen,up,-1,1,.942,1,.009,22,1)
    box('Salpicadero',ink,0,.69,.468,1.306,.12,.253,.022)
    box('Consola',frame,0,.689,-.048,.155,.151,.846,.015,body,-.13)
    ring('Volante',ink,(x,y,d)=>[x,y,.175+d],fore,.332,.809,.127,.119,0,.217)
    bar('Eje de volante',ink,[.332,.809,.163],[.332,.68,.418],.041,body,10)
    for(const s of sides){
      const x=s*.319
      box('Banqueta',seat,x,.626,-.204,.419,.119,.496,.024)
      box('Respaldo',seat,x,.786,-.491,.426,.446,.145,.048,body,-.16)
      box('Reposacabezas',ink,x,.995,-.535,.264,.165,.108,.034,body,-.158)
      for(const j of sides)box('Arnés',A,x+.104*j,.826,-.426,.041,.337,.025,.008,body,-.16)
      const cowl=(u,v,d)=>{
        const t=2*u-1,w=.291-.064*v,q=.347+t*w,z=-.718-.828*v
        const y=hood(s*q,min(-.851,z))[1]
        return [s*q,y+.29*(1-v)**1.7*(1-t*t)**.67-.018*v+d,z]
      }
      span('Carenado de arco',paint,cowl,up,0,16,9)
      const stay=(u,v,d)=>{
        const [x,y,z]=cowl(u,0,0)
        return [x,mix(.625,y,v),z+d]
      }
      patch('Arco de protección',ink,stay,fore,0,1,0,1,0,16,4)
      patch('Ribete de arco',A,stay,fore,.067,.933,.879,.922,.009,16,1)
      for(const j of [0,1])surface('Cierre de arco',paint,6,1,(u,v)=>{
        const [x,y,z]=cowl(j,u,0)
        return [x,y-.249*v,z]
      },[s*(2*j-1),0,0])
      bar('Marco de pilar',metal,screen(s,.007,0),screen(s,.98,0),.028,body,8)
      const grille=(u,v,d)=>hood(s*(.066+u*(.518-.098*v)),-1.977+.691*v+.043*u,d)
      well('Cubierta de motor',grille,up,.014,frame,9,5)
      for(let i=0;i<7;i++)patch('Lama de motor',rotor,grille,up,.03,.961,.084+.116*i,.121+.116*i,.021,7,1)
      const foot=[s*.402,.8,-1.292],tip=[s*.402,1.006,-1.395]
      bar('Embellecedor',metal,foot,tip,.118,body,24,.111)
      bar('Embellecedor',frame,[s*.402,.988,-1.386],[s*.402,1.01,-1.397],.099,body,24)
      bar('Cola de escape',black,[s*.402,.992,-1.388],[s*.402,1.015,-1.4],.083,body,24)
    }
  }
  function ribs(p,dir,count,from,to,d=.025){
    for(let i=0;i<count;i++){
      const y=mix(from,to,(i+.5)/count)
      insert('Lama de conducto',frame,p,dir,.074,.926,y-.027,y+.027,d,detail?9:5,1)
    }
  }
  noseDetails(c,{hood})
  function spine(x,rise,length){
    const at=(u,v,d)=>{
      const t=2*u-1,k=.92-.57*v
      const [a,b,z]=cabin.crown(t*x*k/o.cabin.high[2],.766-length*v,.003)
      return [a,b+rise*(1-v*v)*(1-.229*t*t)+d,z]
    }
    span('Espina sobre cabina',F?ink:paint,at,up,0,12,7)
    for(const j of [0,1])surface('Flanco de toma',F?ink:paint,7,1,(u,v)=>{
      const [x,y,z]=at(j,u,0)
      return [x,y-v*(rise*(1-u*u)*.785+.008),z]
    },[2*j-1,0,0])
    const throat=(u,v,d)=>{
      const [x,y,z]=at(u,0,0)
      return [x,mix(cabin.crown(x/o.cabin.high[2],.766,0)[1],y,v),z+d]
    }
    span('Frente de toma',F?ink:paint,throat,fore,0)
    patch('Boca de toma',black,throat,fore,.082,.918,.163,.85,.006,12,2)
  }
  if(o.record)return recordBody(c,{D,hood,highStop,ductPanel,up,fore,aft,front,rear,patch,span,insert,oval,ring,well,seam,outlet,deck,ribs,spine,spoiler})
  if(F){
    spoiler(.765,.059,.162,B+.116,paint)
    // A central painted keel over the forward end of the splitter.
    const keel=(u,v,d)=>{
      const t=2*u-1
      return front((.104-.073*v)*t,.139+.208*v,d+.071*sin(PI*v)*(.93-.315*t*t))
    }
    relief('Quilla central',paint,10,7,keel,fore,.016,-.024,paint)
    patch('Apoyo de quilla',ink,keel,fore,.04,.96,.008,.096,.021,10,1)
    const back=(u,v,d)=>{
      const t=2*u-1
      return rear((.842-.038*(2*v-1)**4)*t,.501+.264*v+.047*t*t-.038*t**8,d)
    }
    well('Máscara posterior',back,aft,.017,ink,32,5)
    // A narrow bridge runs over the radiator outlets. The lens follows the
    // shoulder from the low tip back to a row of separate daytime LEDs.
    for(const s of sides){
      const cap=deck(s)
      const facet=(u,v,d)=>{
        const x=.132+.592*u-.077*v*(1-u)+.087*v*u
        return front(s*x,.164+.024*u**2+.161*v+.053*u*v-.034*u**8,d)
      }
      well('Boca bajo la nariz',facet,fore,.013,ink,17,4)
      patch('Filo de la boca',frame,facet,fore,.026,.858,.101,.174,.021,12,1)
      patch('Puente de paragolpes',paint,facet,fore,.008,.989,.916,1.017,.027,18,2)
      const corner=(u,v,d)=>front(s*(.69+.102*u+.099*v-.056*u*v),.147+.214*v+.007*u,d)
      patch('Canal del splitter',ink,corner,fore,0,1,.019,.38,.028,7,3)
      patch('Tope de la boca',paint,corner,fore,.499,.722,.081,.858,.034,3,6)
      span('Pintura de techo',A,(u,v,d)=>cabin.screen(1,s*(.938+.024*v),.098+.848*u,d),fore,.019,12,1)
      const vent=(u,v,d)=>cap(.346+.175*u-.079*v,-2.106+.278*v+.046*u,d)
      well('Lamas de extracción',vent,up,.011,frame,7,4);ribs(vent,up,3,.01,.98,.02)
      const x=s*.618,y=.645
      oval('Fondo de piloto',black,rear,aft,x,y,.15,.138,.024,detail?10:6,.004,body,.008)
      ring('Corona de carbono',frame,rear,aft,x,y,.148,.135,.031,.11,26)
      oval('Tulipa circular',ruby,rear,aft,x,y,.132,.12,.035,detail?10:8)
      ring('Halo de posición',guide,rear,aft,x,y,.122,.109,.044,.16,26)
      ring('Aro de freno',tail,rear,aft,x,y,.098,.088,.046,.415,24)
      oval('Centro de piloto',white,rear,aft,x,y,.033,.029,.052,6,.004,body,.031)
      stops.push(rear(x,y,.064))
      const port=(u,v,d)=>rear(s*(.339+.45*u-.053*v),.174+.196*v+.089*u,d)
      well('Pozo del escape doble',port,aft,.018,frame,11,3)
      patch('Catadióptrico',ruby,port,aft,.321,.924,.941,1.043,.027,8,1)
      for(let j=0;j<4;j++)patch('Línea de rejilla',frame,back,aft,s>0?.527:.275,s>0?.725:.473,.16+j*.197,.185+j*.197,.027,8,1)
    }
    highStop(.761,B-.032)
  }
  if(P){
    spoiler(.737,.135,.243,B+.154,paint)
    spine(.166,.087,.591)
    // One uninterrupted sweep from the lower splitter to the two lamp tips.
    const grille=(u,v,d)=>{
      const k=2*u-1
      const x=k*(.602+.187*v+.042*sin(PI*v))
      const y=.137+.197*v+(.055+.024*v)*k**4
      return front(x,y,d)
    }
    well('Boca de carbono',grille,fore,.019,ink,36,6)
    patch('Banda inferior',frame,grille,fore,.134,.866,.075,.186,.026,22,1)
    const lattice=(u,v,d)=>{
      const t=2*u-1
      return rear(t*(.836+.039*v-.069*(2*v-1)**4),.212+.566*v+.051*t*t-.044*t**6,d)
    }
    well('Máscara de malla negra',lattice,aft,.019,ink,34,7)
    for(const s of sides){
      const cap=deck(s)
      const fang=(u,v,d)=>grille(.5+s*(.284+.201*u),.055+.583*u+.045*v,d)
      insert('Puente inferior de óptica',frame,fang,fore,0,1,0,1,.029,14,1,.016)
      // Black air bridge across the rear shoulder, above the sill duct.
      const air=(u,v,d)=>cap(.616+.169*u+.049*v,-1.263+.64*v+.213*u,d)
      well('Respiradero de aleta',air,up,.013,ink,8,6)
      for(let j=0;j<3;j++)patch('Branquia',frame,air,up,.031,.924,.1+j*.211,.142+j*.211,.022,8,1)
      // Follow the entire folded tail, then turn the light down each corner.
      const band=(u,v,d)=>{
        const angle=PI*(u-.5)
        return rear(s*(.361+.414*cos(angle)+.046*v*cos(angle)-.017*u),
          .55-.191*sin(angle)-.038*v*sin(angle)+.077*cos(angle),d)
      }
      relief('Arco de piloto',ruby,26,2,band,aft,.028,.012,frame)
      patch('Curva de posición',guide,band,aft,0,1,.51,1,.032,26,1)
      patch('Freno curvo',tail,band,aft,0,.935,.012,.499,.034,26,1)
      stops.push(band(.282,.44,.047))
      for(let j=0;j<5;j++)patch('Nervadura de rejilla',frame,rear,aft,s*.316,s*.684,.502+.031*j,.509+.031*j,.026,9,1)
      insert('Marcha atrás',white,rear,aft,s*.452,s*.544,.487,.498,.036,7,1)
    }
    ring('Bisel térmico central',rotor,rear,aft,0,.624,.186,.125,.027,.206,24)
    highStop(.782,B-.019)
  }
  if(S){
    spoiler(.824,.114,.212,B+.153,paint)
    const inlet=(u,v,d)=>front(.362*(2*u-1)*(1-.154*v),.133+.147*v+.028*(2*u-1)**2,d)
    well('Toma central',inlet,fore,.016,ink,19,3);ribs(inlet,fore,2,.08,.914)
    for(const s of sides){
      const cap=deck(s)
      const port=(u,v,d)=>front(s*(.373+.379*u+.097*v-.055*u*v),.183+.166*v+.047*u+.021*sin(PI*u),d)
      well('Entrada de radiador',port,fore,.017,ink,12,4)
      patch('Borde inferior',frame,port,fore,.045,.969,.048,.197,.025,10,1)
      insert('Luz de posición',white,port,fore,.087,.926,.748,.831,.029,12,1)
      // The lower duct turns under the outer cheek instead of ending at a
      // rectangular patch on the bumper.
      const chin=(u,v,d)=>front(s*(.326+.453*u+.062*v),.135+.034*v+.047*u*u,d)
      span('Cuchilla de freno',frame,chin,fore,.036,12,1)
      const cluster=(u,v,d)=>rear(s*(.301+.493*u-.027*v),.535+.12*v+.102*u-.037*u*u+.031*v*u,d)
      well('Piloto en cuña',cluster,aft,.017,ruby,16,4)
      patch('Línea de posición',guide,cluster,aft,.036,.948,.69,.89,.027,16,1)
      patch('Guía inferior',guide,cluster,aft,.038,.945,.08,.183,.028,16,1)
      patch('Guía exterior',guide,cluster,aft,.892,.95,.183,.69,.03,3,3)
      insert('Reversa',white,cluster,aft,.056,.233,.224,.481,.029,4,2)
      for(let j=0;j<4;j++)insert('Célula roja',tail,cluster,aft,.277+.149*j,.408+.149*j,.255,.59,.029,4,1)
      stops.push(cluster(.598,.506,.049))
      const sink=(u,v,d)=>rear(s*(.328+.395*u+.041*v),.256+.198*v+.044*u,d)
      well('Aireador posterior',sink,aft,.013,ink,12,4);ribs(sink,aft,3,.076,.892)
    }
    patch('Moldura bajo el alerón',ink,rear,aft,-.542,.542,.695,.735,.012,21,2)
    highStop(.731,B-.017)
  }
  if(J){
    spoiler(.771,.053,.143,B+.092,ink)
    const mouth=(u,v,d)=>{
      const k=2*u-1
      return front(k*(.333+.174*v),.158+.23*v+.034*v*k*k,d)
    }
    well('Calandra pentagonal',mouth,fore,.014,ink,25,4)
    ribs(mouth,fore,4,.05,.938,.032)
    // The upper grille continues over the roll at the nose, into both lamps.
    const bridge=(u,v,d)=>{
      const x=(2*u-1)*(.507-.097*v)
      const y=.377+.034*(2*u-1)**2
      return front(x,mix(y,hood(x,N)[1],v),d)
    }
    span('Bajo el ala',black,bridge,fore,.024,32,4)
    const alloy=c.finish('Aluminio de la calandra','#d6e0f0',.21,.42)
    for(const s of sides){
      const wing=(u,v,d)=>{
        const x=s*(.422*u-.03*v*u)
        return front(x,hood(x,N)[1]-(.036-.026*u)*(1-v),d)
      }
      span('Ala de aluminio',alloy,wing,fore,.038,16,2)
      const fold=(u,v,d)=>{
        const x=s*(.392+.017*v)*u
        const [a,b,z]=hood(x,N-v*(.021+.044*u**3),d*v)
        return [a,b,z+.038*(1-v)]
      }
      span('Retorno del ala',alloy,fold,up,.005,16,3)
    }
    const bezel=(u,v,d)=>rear((2*u-1)*.868,.59+.151*v+.044*(2*u-1)**4,d)
    well('Antifaz posterior',bezel,aft,.017,ink,32,4)
    patch('Guía transversal',guide,bezel,aft,.051,.949,.69,.84,.024,32,1)
    for(const s of sides){
      const cap=deck(s)
      const horn=(u,v,d)=>front(s*(.413+.394*u+.111*v-.108*u*v),
        .185+.18*v+.055*u+.028*v*u,d)
      well('Entrada lateral',horn,fore,.019,ink,13,4)
      patch('Nervio lateral',paint,horn,fore,.009,.851,.377,.491,.026,12,1)
      const throat=(u,v,d)=>cap(.627+.086*u+.139*v,-1.669+.688*v+.028*u,d)
      well('Conducto bajo montante',throat,up,.011,ink,6,9)
      const claw=(u,v,d)=>rear(s*(.236+.623*u-.062*v*(1-u)),.578+.046*u+.127*v+.038*v*u,d)
      span('Tulipa de garra',ruby,claw,aft,.026,15,3)
      patch('Posición superior',guide,claw,aft,.01,.971,.699,.874,.032,16,1)
      patch('Posición inferior',guide,claw,aft,.135,.971,.071,.211,.033,16,1)
      patch('Retorno rojo',guide,claw,aft,.88,.971,.211,.699,.036,3,3)
      patch('Cuchilla de freno',tail,claw,aft,.046,.878,.269,.648,.034,14,1)
      insert('Marcha atrás',white,claw,aft,.076,.299,.313,.56,.038,5,1)
      stops.push(claw(.631,.436,.05))
      const vent=(u,v,d)=>rear(s*(.329+.49*u+.044*v-.028*u*v),.295+.177*v+.075*u,d)
      well('Rejilla bajo piloto',vent,aft,.016,ink,14,4);ribs(vent,aft,4,.04,.965)
      patch('Reflector',ruby,vent,aft,.497,.92,-.131,-.039,.019,7,1)
    }
    patch('Puente de pilotos',guide,rear,aft,-.222,.222,.678,.706,.035,14,1)
    highStop(.775,B-.017)
  }
}
