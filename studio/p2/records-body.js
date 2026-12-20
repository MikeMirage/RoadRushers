// P11 · All lines use the same local panel coordinates as the underlying mesh.
// Millimetric moulding offsets are along the panel's own insertion direction.
const {sin,cos,PI,sqrt,abs,exp}=Math
const mix=(u,v,k)=>u+(v-u)*k
const bell=x=>exp(-x*x)
const curve=t=>t<=0?0:t>=1?1:t*t*(3-2*t)

export function recordHeight(o,z,t,y,wing){
  const v=o.id==='alsace16',p=o.id==='zeta-c',j=o.id==='iska'
  const q=curve((z-.65)/(o.nose-.65)),a=curve((z-.95)/.53)
  const x=v?.215:p?.201:j?.252:.331
  const roll=v?.037*t*t+.06*t**9:p?.029*t*t+.062*t**8:j?.031*t*t+.061*t**10:.02*t*t+.066*t**13
  const crown=(wing-y)*curve((t-x)/((v?.82:p?.793:j?.828:.871)-x))
  // Preserve a clean central section across the luggage lid and roll only
  // the last strip of the wing into the wheel opening.
  const shoulder=v?.017*bell((t-.53+.135*q)/.126)+.018*bell(t/.26):
    p?.038*bell((t-.705-.046*q)/.194)-.021*bell((t-.421+.081*q)/.13):
    j?.034*bell((t-.735)/.196)-.018*bell((t-.465)/.128):
    .024*bell((t-.57+.19*q)/.062)+.022*bell((t-.766)/.183)
  return y+crown-roll+a*(1-t**8)*shoulder
}
export function recordGlass(o,pane,frame,glass,surface,flank,s){
  const v=o.id==='alsace16',p=o.id==='zeta-c',j=o.id==='iska'
  // Window outline and rear quarter-light placement are independent of the
  // number of stations on a particular body.
  const l=v?.176:p?.204:j?.154:.104,k=v?.297:p?.362:j?.281:.321
  const left=y=>l+(v?.149:p?.169:j?.104:.195)*(y-.49)**2+(v?.087:p?.19:j?.026:.066)*y
  const right=y=>.985-.049*y-(v?.109:p?.081:j?.041:.036)*y**5
  const low=u=>(v?.178:p?.151:j?.146:.137)+(v?.18:p?.224:j?.131:.256)*(1-u)**3
  const at=(u,w,d)=>flank(mix(left(w),right(w),u),mix(low(u),.907-.073*u**6-(v?.174:.084)*(1-u)**4,w),d)
  surface('Ventanilla',frame,24,9,(u,w)=>at(u,w,.008),[s,0,0])
  const paneAt=(a,b)=>surface('Ventanilla',glass,20,7,(u,w)=>at(mix(a,b,u),.047+.899*w,.016),[s,0,0])
  if(v||j)paneAt(.031,.972)
  else{paneAt(.027,k-.042);paneAt(k,.969)}
}
export function recordOpenings(o,add){
  if(o.id==='iska')add(1,false,28,8,(u,v)=>{
    const t=2*u-1
    return [.272*t*(1+.152*v)*(1-.026*(2*v-1)**6),1.819-.301*v-.119*t*t+.029*t*t*v]
  })
  for(const s of [-1,1]){
    if(o.id==='alsace16'){
      add(s,true,22,10,(u,v)=>{
        const a=2*u-1,b=2*v-1,w=u-.039*a**5*b*b,k=v-.062*b**5*a**4
        return [.381+.425*w+.028*k-.008*w*k,2.182-.073*w-.059*w*w-.216*k+.032*k*w]
      })
    }else if(o.id==='zeta-c'){
      add(s,true,16,18,(u,v)=>{
        const a=2*u-1,b=2*v-1
        const x=a*sqrt(1-.435*b*b),z=b*sqrt(1-.476*a*a)
        return [.677+.048*z+.169*x*(1-.073*z),1.829-.238*z+.031*x]
      })
    }else if(o.id==='iska'){
      add(s,true,10,24,(u,v)=>{
        const t=2*u-1,q=v+.047*t*t*(1-2*v)
        return [.615+.174*q+.041*sin(PI*q)+(.047+.046*bell((q-.32)/.348))*(1-.29*(2*v-1)**6)*t,
          2.213-.67*q-.012*t]
      })
    }else{
      add(s,true,17,15,(u,v)=>{
        const a=2*u-1,b=2*v-1,k=v-.029*b*a**6,t=u-.023*a*b**6
        return [.411+.372*t+.154*k-.062*k*t,2.393-.144*t-.364*k-.069*t*k-.043*abs(t-.41)]
      })
      add(s,false,12,4,(u,v)=>[.122+.198*u+.014*v,2.348-.043*u-.054*v])
    }
  }
}
export function recordLamps(o,{projector,diode,line,amber,satin,dark}){
  if(o.id==='alsace16'){
    projector(.282,.523,.049,.06)
    projector(.582,.509,.042,.05,.52)
    for(let i=0;i<3;i++)line('Lama de lámpara',satin,(u,v)=>[.777+.129*u,.29+.143*i+.055*v],-.015,4)
    diode('Posición horizontal',(u,v)=>[.092+.813*u,.115+.076*v+.011*u],.42)
    line('Intermitente',amber,(u,v)=>[.807+.093*u,.718+.067*v],-.017,5)
  }else if(o.id==='zeta-c'){
    projector(.284,.447,.042,.058)
    projector(.706,.393,.037,.051,.53)
    projector(.511,.746,.034,.043,.26)
    line('Bisel triangular',satin,(u,v)=>[.293+.403*u,.133+.037*v-.012*sin(PI*u)],-.015,9)
    line('Intermitente',amber,(u,v)=>[.375+.206*u,.187+.056*v],-.017,6)
  }else if(o.id==='iska'){
    projector(.452,.304,.039,.058)
    projector(.432,.531,.033,.042,.44)
    diode('Guía de boomerang',(u,v)=>[.721+.091*v+.024*sin(PI*u),.147+.728*u],.45)
    diode('Retorno de guía',(u,v)=>[.214+.501*u,.124+.038*v+.04*(1-u)**2],.25)
    for(let i=0;i<3;i++)line('Lámina de control',satin,(u,v)=>[.232+.39*u,.69+.073*i+.026*v-.041*u],-.017,4)
  }else{
    projector(.384,.627,.039,.05)
    diode('Tronco en Y',(u,v)=>[.127+.369*u,.169+.175*u+.09*v],.43)
    diode('Rama corta',(u,v)=>[.503+.08*v+.26*u,.342+.018*v-.189*u],.32)
    diode('Rama larga',(u,v)=>[.501+.104*v+.137*u,.361+.527*u],.37)
    line('Intermitente',amber,(u,v)=>[.838+.068*v,.342+.458*u],-.017,5)
    line('Marco angular',satin,(u,v)=>[.201+.298*u,.789+.047*u+.043*v],-.018,8)
  }
}
export function recordLid(o,curve,ink){
  const v=o.id==='alsace16',p=o.id==='zeta-c',j=o.id==='iska',z0=o.cabin.low[1]
  const end=o.nose-(v?.047:p?.068:j?.172:.257)
  for(const s of [-1,1]){
    const path=u=>[s*(v?.51-.27*u-.044*u**5:p?.456-.14*u-.076*u*u:j?.426+.047*sin(PI*u)-.139*u**6:.495-.148*u-.061*u*u),mix(z0-.009,end,u)]
    curve('Junta del capó',ink,path,.006,36,.005)
    const [x,z]=path(1)
    curve('Junta del capó',ink,u=>[(x-s*.005)*(1-u),z+.026*(1-(1-u)**3)],.006,14,.005)
  }
}

export function recordBody(c,k){
  const {opt:o,body,back:B,nose:N,cabin,sides,paint,ink,accent:A,frame,voidM:black,white,metal,ruby,rotor,guide,tail,amber,
    box,bar,surface,relief,detachable,sidePt,top,width,stops}=c
  const {D,hood,highStop,ductPanel,up,fore,aft,front,rear,patch,span,insert,oval,ring,well,seam,outlet,deck,ribs,spine,spoiler}=k
  const v=o.id==='alsace16',p=o.id==='zeta-c',j=o.id==='iska'
  const q=c.service?1:0
  const cover=(x,y,d)=>cabin.screen(0,x,y,d)
  function wing(span,rise,chord,z,m){
    const y=hood(0,z)[1]+rise,g=detachable('Alerón',0,y,z)
    const foil=(u,v,bottom=0)=>{
      const t=2*u-1
      const w=j?.098:p?.012:.044
      return [span*t,.017*sin(PI*v)-.033*v-w*t*t+.029*t**8-bottom*(.023+.023*sin(PI*v)),
        (v-.5)*chord+(j?.213:p?.011:.178)*t*t]
    }
    for(const i of [0,1]){
      const s=i*2-1
      surface('Plano del ala',i?ink:m,28,5,(u,v)=>foil(u,v,i),[0,1-i*2,0],g)
      surface('Labio de carbono',ink,28,1,(u,v)=>foil(u,i,v),[0,0,s],g)
      surface('Canto de ala',ink,5,1,(u,v)=>foil(i,u,v),[s,0,0],g)
      const [x,a,b]=foil(i,.5)
      box('Deriva',ink,x,a-.039,b,.028,p?.138:.121,chord+.028,.009,g,.087)
      if(j){
        const u=.5+s*.132
        const [r,h,t]=foil(u,.54)
        const anchor=cover(r/.677,.318,.019)
        const foot=[anchor[0],anchor[1]-y-.013,anchor[2]-z]
        // Two S-shaped pylons pick up the top of the foil and clear its lower face.
        const path=[[r,h-.013,t],[r,h+.079,t-.061],[r,h+.078,t+.049],[r,h+.031,t+.168],foot]
        for(let l=1;l<path.length;l++)bar('Cuello de cisne',ink,path[l-1],path[l],l<3?.035:.038,g,8)
      }else{
        const r=p?.412:.562
        const tip=foil(.5+s*r/(2*span),.475,1)
        const floor=[s*r,hood(s*r,z+tip[2]+.047)[1]-y-.027,tip[2]+.047]
        for(const face of [-1,1]){
          surface('Pilar de ala',ink,4,1,(u,v)=>[s*r+face*.026,mix(floor[1],tip[1]+.014,u),
            mix(floor[2],tip[2],u)+(v-.5)*(.125-.053*u)], [face,0,0],g)
          surface('Retorno del pilar',ink,3,1,(u,v)=>[s*r+.052*(v-.5),mix(floor[1],tip[1]+.014,u),
            mix(floor[2],tip[2],u)+face*(.0625-.0265*u)], [0,0,face],g)
        }
      }
    }
  }
  const led=(name,mat,map,dir,u0,v0,u1,v1,w,d)=>{
    const dx=u1-u0,dy=v1-v0,r=w/Math.hypot(dx,dy)
    return surface(name,mat,7,1,(u,v)=>map(mix(u0,u1,u)+r*dy*(v-.5),mix(v0,v1,u)-r*dx*(v-.5),d),dir)
  }
  function circle(name,x,y,r){
    // A single revolved profile with shared rims. The rear jewel is seated
    // all the way down to the backing, including the transparent centre.
    const n=q?26:14
    const rim=(label,m,u0,d0,u1,d1)=>surface(label,m,n,1,(u,w)=>{
      const a=u*2*PI,t=r*mix(u0,u1,w)
      return rear(x+t*cos(a),y+t*sin(a),mix(d0,d1,w))
    },aft)
    rim('Alojamiento de piloto',black,.98,-.002,1,.024)
    rim('Bisel trasero',frame,1,.024,.866,.03)
    rim('Tulipa circular',ruby,.866,.03,.789,.034)
    rim('Posición de anillo',guide,.789,.034,.682,.038)
    rim('Rebaje de piloto',ruby,.682,.038,.61,.036)
    rim(name,tail,.61,.036,.298,.04)
    rim('Fondo de piloto',ruby,.298,.04,.189,.034)
    oval('Centro de piloto',white,rear,aft,x,y,r*.196,r*.196,.041,4,.004,body,.026)
  }
  const trim=(s,poly,d,m,name='Pintura lateral')=>ductPanel(s,poly,d,name,m,7)
  if(v){
    // Continuous two-tone centre section. The grill follows the rounded
    // front cap. The rim and grille both have a solid back.
    const centre=(u,w,d)=>hood((2*u-1)*(.522-.265*w-.078*w*w),mix(.941,N,w),d)
    span('Pintura de capó',A,centre,up,.009,q?18:10,q?29:16)
    const nose=(u,w,d)=>front((2*u-1)*(.179+.009*w),.12+.354*w,d)
    span('Color de proa',A,nose,fore,.008)
    const portal=(u,w,d)=>{
      const t=2*u-1
      return front(t*(.156+.03*sin(PI*w)-.016*w*w),.118+.341*w-.083*t**4*w+.002*t*t,d+.037*sin(PI*w))
    }
    relief('Herradura',metal,q?21:14,q?10:6,portal,fore,.057,-.046,frame)
    patch('Rejilla central',black,portal,fore,.065,.935,.076,.929,.061,17,9)
    for(let i=1;i<=7;i++){
      patch('Lamas verticales',frame,portal,fore,.119+.104*i-.072,.135+.104*i-.072,.084,.904,.063,1,7)
      patch('Malla de rejilla',frame,portal,fore,.072,.928,.089+.103*i,.103+.103*i,.065,14,1)
    }
    oval('Insignia',D,portal,fore,.5,.835,.098,.058,.072,7,.004,body,.052)
    const coal=(u,w,d)=>rear((2*u-1)*(.673+.041*w),.515+.203*w+.01*(2*u-1)**2,d)
    span('Banda de pilotos',A,coal,aft,.012,28,5)
    patch('Tapa del motor',A,cover,[0,1,-1],-.949,.949,.068,.598,.028,20,9)
    for(const s of sides){
      const dir=[s,0,0],flank=(z,y,d)=>sidePt(z,y,s,d)
      const scoop=(u,w,d)=>front(s*(.206+.492*u+.023*w-.067*w*u),.156+.16*w+.019*u+.048*w*(1-u),d)
      well('Toma ovalada',scoop,fore,.022,A,14,5);ribs(scoop,fore,2,.091,.873,.032)
      const arc=w=>-.825+.343*w+.093*sin(PI*w)
      const side=(u,w,d)=>{
        const z=mix(-.833,arc(w),u)
        return flank(z,mix(.14,top(z,1)+.002,w),d)
      }
      span('Segunda pintura',A,side,dir,.009,6,13)
      const saddle=(u,w,d)=>{
        const z=mix(-.824,arc(1),u)
        return hood(s*mix(.636,width(z)+.004,w),z,d)
      }
      span('Pintura sobre hombro',A,saddle,up,.008,7,9)
      oval('Tapa de llenado',metal,flank,dir,-.941,.796,.051,.052,.012,6,.004,body,-.004)
      const edge=(u,w,d)=>{
        const a=arc(w)
        return flank(a+u*(.046+.082*sin(PI*w)),.152+.645*w,d+.014*sin(PI*u))
      }
      well('Arco de admisión',edge,dir,.023,A,7,15)
      patch('Perfil cóncavo',A,edge,dir,.086,.253,.007,1,.033,2,14)
      const port=(u,w,d)=>cover(s*(.425+.357*u-.042*w),.137+.474*w,d+.087*(1-(2*u-1)**4)*(1-.48*w))
      relief('Toma de aluminio',metal,12,9,port,[0,1,-1],.038,-.104,frame)
      const air=(u,w,d)=>{
        const [x,y,z]=port(u,.987,0)
        return [x,y+.039-.087*(1-w),z+d]
      }
      patch('Boca de toma',black,air,fore,.089,.911,.227,.939,.01,10,4)
      for(let i=0;i<4;i++)insert('Aletas de motor',rotor,cover,up,s*.034,s*.299,.155+.086*i,.19+.086*i,.049,6,1,.024)
      for(const x of [.411,.61])circle('Corona de freno',s*x,.613,.094)
      stops.push(rear(s*.503,.613,.057))
      const grille=(u,w,d)=>rear(s*(.282+.421*u-.035*w),.214+.236*w+.034*u,d)
      well('Parrilla trasera',grille,aft,.014,frame,9,3);ribs(grille,aft,4,0,1,.024)
    }
    highStop(.748,B-.019)
    outlet(0,.248,.081,1.68)
    spoiler(.669,.058,.139,B+.157,A)
    return
  }

if(p){
    const stripe=(u,w,d)=>hood((2*u-1)*(.44-.212*w),mix(1.046,N,w),d)
    span('Pintura de capó',A,stripe,up,.008,20,25)
    const red=(u,w,d)=>hood(.03*(2*u-1),mix(1.05,N,w),d)
    span('Pintura de capó',D,red,up,.013,3,23)
    patch('Quilla negra',A,front,fore,-.229,.229,.109,.343,.009,9,4)
    patch('Franja',D,front,fore,-.029,.029,.115,.342,.013,2,4)
    const scoop=(u,w,d)=>{
      const t=u*2-1,x=t*(.123-.037*w)
      const [a,b,z]=cabin.crown(x/o.cabin.high[2],.845-.843*w)
      return [a,b+.102*(1-w*w)*(1-.378*t*t)+d,z]
    }
    relief('Entrada dorsal',A,13,12,scoop,up,.008,-.104,ink)
    patch('Pintura de techo',D,scoop,up,.417,.583,0,1,.014,4,14)
    const face=(u,w,d)=>{
      const [x,y,z]=scoop(u,0,0)
      return [x,y-.081*(1-w),z+d]
    }
    patch('Marco de admisión',D,face,fore,.038,.962,.087,1,.008,9,2)
    patch('Boca central',black,face,fore,.092,.908,.218,.861,.014,9,2)
    const tailCap=(u,w,d)=>rear((2*u-1)*(.777-.014*w),.44+.234*w+.025*(2*u-1)**2,d)
    well('Malla de cola',tailCap,aft,.013,frame,25,6)
    oval('Escudo térmico',rotor,rear,aft,0,.563,.158,.123,.028,9)
    for(const s of sides){
      const flank=(z,y,d)=>sidePt(z,y,s,d),dir=[s,0,0]
      const port=(u,w,d)=>front(s*(.04+.667*u+.166*w*(1-u)),.142+.154*w-.037*u*w+.027*u,d)
      well('Boca de fibra',port,fore,.022,A,11,5);ribs(port,fore,2,0,1,.031)
      patch('Ribete de carbono',D,front,fore,0,s*.726,.103,.128,.052,16,1)
      const splitter=(u,w,d)=>front(s*(.49+.226*u),.218+.069*w+.072*u,d+.046*w)
      insert('Aleta de morro',ink,splitter,fore,0,1,0,.17,.035,6,2,-.018)
      const sill=(u,w,d)=>flank(-.934+1.763*u+.053*w,.104+w*(.38-.218*u)+.117*u*u,d+.075*(1-w)**2)
      relief('Canal de carbono',A,19,5,sill,dir,.014,-.092,ink)
      patch('Perfil rojo',D,sill,dir,.009,.975,.004,.076,.024,19,1)
      trim(s,[[-.927,.519],[-.392,.462],[-.876,.214]],.032,black,'Toma de freno')
      const skirt=deck(s)
      const fin=(u,w,d)=>skirt(.673+.175*u,-1.875+.788*w+.026*u,d+.071*sin(PI*w)*(1-(2*u-1)**2))
      relief('Túnel de aleta',A,8,12,fin,up,.015,-.103,ink)
      const y=.553
      for(const [x,dy] of [[.548,.035],[.707,.041],[.622,-.094]])circle('Freno de racimo',s*x,y+dy,.07)
      stops.push(rear(s*.598,y,.051))
      for(const sign of [-1,1])outlet(s*.058,.564+.056*sign,.051)
      const latch=(u,w,d)=>rear(s*(.329+.419*u),.153+.198*w+.072*u,d)
      well('Salida de aire',latch,aft,.011,frame,11,3)
      patch('Filete trasero',D,latch,aft,0,.996,.052,.136,.022,9,1)
      for(let n=0;n<4;n++){
        const k=.242+.104*n
        insert('Aleta de cubierta',ink,cover,[0,1,-1],s*.247,s*.625,k,k+.041,.037,7,2,.006)
      }
    }
    wing(.924,.301,.215,B+.214,ink)
    highStop(.708,B-.014)
    return
  }

if(j){
    wing(.976,.392,.247,B+.271,paint)
    const splitter=(u,w,d)=>{
      const x=2*u-1
      return front(x*(.728-.097*w),.126+.176*w-.067*x*x*w+.021*x**4,d+.011*x*x)
    }
    well('Canal bajo el morro',splitter,fore,.02,ink,23,5)
    // A raised paint edge along the actual intake opening.
    const rim=(u,w,d)=>hood((2*u-1)*.272,1.83-.117*(2*u-1)**2+.025*w,d)
    span('Ribete del extractor',D,rim,up,.007,24,1)
    const divider=(u,w,d)=>front(.03*(2*u-1),.098+.233*w,d+.123*(1-w)**2)
    relief('Tabique del splitter',paint,4,7,divider,fore,.044,-.167,frame)
    const topDuct=(u,w,d)=>{
      const t=2*u-1,r=.135+.034*bell((w-.32)/.35)
      const [x,y,z]=cabin.crown(r*t/o.cabin.high[2],.917-.913*w)
      return [x,y+.039*sin(PI*w)*(1-.352*t*t)+d,z]
    }
    relief('Canal de techo',ink,9,14,topDuct,up,.009,-.046,ink)
    patch('Vidrio de techo',frame,topDuct,up,.111,.882,.078,.733,.014,6,10)
    const gap=(u,w,d)=>rear((2*u-1)*(.794-.046*w),.371+.226*w+.027*(2*u-1)**2,d)
    well('Salida del intercambiador',gap,aft,.011,ink,26,5)
    const diffuser=(u,w,d)=>rear(.226*(2*u-1)*(1-.23*w),.145+.204*w,d)
    well('Túnel de escape',diffuser,aft,.024,frame,12,4)
    outlet(0,.25,.079,1.715)
    for(const s of sides){
      const dir=[s,0,0],flank=(z,y,d)=>sidePt(z,y,s,d)
      patch('Filo del splitter',A,splitter,fore,s>0?.55:.02,s>0?.98:.45,.094,.186,.047,10,1)
      const corner=(u,w,d)=>front(s*(.521+.184*u+.026*w),.165+.109*w+.031*u,d+.058*u)
      insert('Aleta de ataque',A,corner,fore,0,1,.24,.419,.028,7,2,-.061)
      const side=(u,w,d)=>flank(-.917+.646*u+.261*(1-w)*(1-u)-.09*w*u,.26+.379*w+.114*u+.025*w*u,d+.046*(1-u)*w)
      well('Conducto del intercooler',side,dir,.017,ink,12,5)
      patch('Canto de toma',paint,side,dir,.044,.195,.068,.975,.025,3,9)
      for(let i=0;i<4;i++)insert('Paleta de admisión',frame,side,dir,.213,.896,.202+i*.157,.241+i*.157,.03,7,1,.016)
      const blade=(u,w,d)=>flank(-.822+1.594*u,.221+.163*u+.209*(1-u)**3+.067*w,d+.061*(1-u)*sin(PI*w))
      relief('Cuchilla de puerta',paint,20,4,blade,dir,.032,-.079,frame)
      trim(s,[[-.901,.117],[.773,.191],[.482,.205],[-.723,.158]],.067,D)
      for(const t of [0,1]){
        const vent=(u,w,d)=>hood(s*(.473+.125*u+.035*w),1.409+.308*w-.053*u+.022*t,d)
        if(!t)well('Toma de aleta',vent,up,.009,A,5,9)
        else patch('Canto de toma',rotor,vent,up,.072,.127,.014,.833,.021,2,7)
      }
      const strip=(u,w,d)=>rear(s*(.259+.491*u+.024*w),.548+.082*w+.058*u-.061*u**5,d)
      relief('Cinta trasera',black,16,3,strip,aft,.031,-.018,frame)
      patch('Línea de posición',guide,strip,aft,.044,.918,.606,.762,.044,17,1)
      patch('Freno de espátula',tail,strip,aft,.105,.968,.232,.465,.043,16,1)
      patch('Intermitente de cola',amber,strip,aft,.795,.944,.14,.228,.046,4,1)
      stops.push(strip(.623,.45,.055))
      for(let i=0;i<5;i++)patch('Rejilla de cola',frame,gap,aft,s>0?.671:.066,s>0?.934:.329,.097+i*.134,.125+i*.134,.021,7,1)
      const spine=(u,w,d)=>cover(s*(.25+.18*u+.134*(1-w)),w*.81+.109,d+.034*sin(PI*w))
      relief('Puente de motor',paint,4,11,spine,[0,1,-1],.029,-.078,ink)
    }
    highStop(.675,B-.019)
    return
  }

// Serpe · The front splitter wraps around two separate brake ducts.
  wing(.897,.209,.193,B+.34,ink)
  const centre=(u,w,d)=>front((2*u-1)*(.338-.054*w),.148+.123*w+.014*(2*u-1)**2,d)
  well('Entrada central',centre,fore,.016,A,14,3)
  const engine=(u,w,d)=>cover((2*u-1)*(.507+.264*w),.058+.878*w,d)
  patch('Marco de lamas',A,engine,[0,1,-1],0,1,0,1,.026,17,9)
  for(let i=0;i<4;i++){
    const slat=(u,w,d)=>engine(.028+.944*u,.043+.208*i+.149*w+.055*abs(2*u-1),d+.047*w)
    relief('Lama de cristal',frame,16,3,slat,[0,1,-1],.033,-.046,ink)
    patch('Canto de lama',rotor,slat,[0,1,-1],.003,.996,.917,.989,.036,16,1)
  }
  const grille=(u,w,d)=>{
    const t=2*u-1
    return rear(t*(.815-.034*w),.411+.219*w+.032*t*t+.055*abs(t)*(1-w),d)
  }
  well('Celosía trasera',grille,aft,.014,ink,24,6)
  for(const s of sides){
    const flank=(z,y,d)=>sidePt(z,y,s,d),dir=[s,0,0]
    const intake=(u,w,d)=>{
      const x=.331+.411*u+.08*w-.113*u*w+.036*abs(w-.4)
      return front(s*x,.144+.152*w+.023*u+.024*w*u,d+.031*u*(1-w))
    }
    well('Toma hexagonal',intake,fore,.029,A,13,5)
    patch('Ceja de paragolpes',paint,intake,fore,.028,.945,.141,.265,.047,13,1)
    const lip=(u,w,d)=>front(s*(.164+.536*u+.054*w),.112+.044*u+.046*w+.033*u**3,d+.071*u)
    relief('Plano de ataque',A,12,2,lip,fore,.051,-.106,frame)
    const mouth=(u,w,d)=>flank(-.901+.485*u+.152*w,.254+.421*w+.086*u-.062*u*w,d+.024*(1-u))
    well('Toma de hombro',mouth,dir,.025,A,10,6)
    patch('Filo de hombro',paint,mouth,dir,.786,.992,.057,.876,.039,3,7)
    patch('Filete de admisión',D,mouth,dir,-.119,.004,.057,.998,.029,2,9)
    const fin=(u,w,d)=>flank(mix(-.826,.802,u),.192+.105*(1-u)+(.015+.122*(1-u)**2)*w,d)
    relief('Pintura lateral',D,22,4,fin,dir,.019,-.006,D)
    const upper=(u,w,d)=>flank(mix(-.957,-.27,u),.68+.042*u+(.005+.068*(1-u))*w,d)
    relief('Pintura lateral',D,13,3,upper,dir,.027,-.008,D)
    trim(s,[[-.978,.13],[-.851,.239],[.744,.193],[.865,.115]],.056,A,'Talonera de carbono')
    const port=(u,w,d)=>hood(s*(.54+.284*u+.06*w),-1.713+.7*w+.119*u,d+.026*w)
    well('Boca de bancada',port,up,.027,A,9,9)
    patch('Cuchilla dorada',D,port,up,.022,.989,.68,.871,.047,10,3)
    const lens=(u,w,d)=>rear(s*(.371+.42*u-.041*w),.492+.137*w+.007*u+.036*u*w,d)
    relief('Fondo de piloto',black,12,5,lens,aft,.032,.004,frame)
    patch('Tulipa',ruby,lens,aft,.018,.975,.111,.897,.039,17,3)
    for(let i=0;i<3;i++){
      const x=.053+i*.289
      led('Freno en Y',tail,lens,aft,x,.49,x+.128,.49,.145,.046)
      led('Freno en Y',tail,lens,aft,x+.104,.48,x+.278,.792,.093,.051)
      led('Freno en Y',tail,lens,aft,x+.104,.496,x+.257,.209,.103,.054)
    }
    patch('Perfil de posición',guide,lens,aft,.04,.932,.822,.891,.045,13,1)
    stops.push(lens(.493,.492,.056))
    const bore=s*.252
    ring('Escudo del escape',rotor,rear,aft,bore,.557,.098,.097,.033,.244,12)
    outlet(bore,.557,.079)
    const fins=(u,w,d)=>rear(s*(.271+.494*u+.073*w),.146+.215*w+.036*u,d)
    well('Túnel del difusor',fins,aft,.023,ink,10,4)
    insert('Reflectante',ruby,fins,aft,.321,.893,.798,.918,.039,8,1,.019)
  }
  highStop(.679,B-.017)
}
