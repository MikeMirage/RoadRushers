// Street Spec-R. Body coordinates in metres, longitudinal axis +Z.
export const silvia={
  id:'s15',name:'Silver S15',type:'Sport R · Calle',paint:'#f0f8ff',
  accent:'#aa713b',rim:'#c28a4b',radius:.373,width:.258,axle:.837,
  front:1.218,rear:-1.181,arch:.433,h:1.375,base:.143
}
// Per-build dimensions. Keep the stock catalog and longitudinal hardpoints
// untouched, with the same physical contact height for every tyre option.
export function silverStance(level){
  const stance=[
    null,
    [.878,.282,.921,.335,.418],
    [.897,.299,.952,.36,.437],
    [.923,.317,1.005,.412,.472]
  ][level]
  if(!stance)return silvia
  const [axle,width,rearAxle,rearWidth,rearRadius]=stance
  return {...silvia,axle,width,rearAxle,rearWidth,rearRadius,rearArch:rearRadius+.054,
    wideKit:level}
}
// The preview has a private id and a copy of the current FR settings.
// It never enters the ordered race grid or the unlock table.
export const silviaTrial=fr=>({...fr,id:silvia.id,model:silvia.id,name:silvia.name,
  color:silvia.paint,handling:{...fr.handling},skin:'',placeholder:false})

export const silviaHull=[
  [-2,.874,.944,.939],[-1.856,.925,.97,.977],[-1.517,.951,.988,.99],
  [-1.181,.96,.981,.981],[-.885,.939,.954,.961],[-.42,.901,.935,.93],
  [.18,.898,.918,.919],[.736,.919,.895,.913],[1.218,.955,.852,.932],
  [1.493,.949,.825,.9],[1.752,.918,.784,.859],[1.915,.894,.744,.825],
  [2.04,.851,.685,.79]
]
export const silviaCabin={
  low:[-1.513,.767,.789],high:[-.854,.146,.637],
  frontBend:[.099,.062],rearBend:[.135,.063],bow:.041,roof:.063
}

export function buildSilvia({
  body,sides,paint,ink,coal,accent,frame,voidM,metal,white,amber,rotor,guide,ruby,lamp,tail,
  box,bar,graphic,surface,relief,mirror,detachable,light,stops,
  nose,depth,deckPt,sidePt,capAt,rearPt,mix
}){
  const front=[0,0,1],back=[0,0,-1],pi=Math.PI
  const chin=(t,y,d)=>capAt(nose,t,y,d)
  // Body-colour, low arched spoiler with a rolled leading edge. The whole
  // assembly lifts off the deck for a wing swap or a heavy impact.
  const wing=detachable('Alerón',0,.95,-1.879)
  function foil(t,v,h){
    const tip=t**8
    return [t*(.857-.016*(2*v-1)**4),.155-.047*tip-.036*v+.011*Math.sin(pi*v)+h,
      -.125+.205*v+(.14-.074*v)*tip]
  }
  for(const h of [0,-.045])
    surface('Ala de calle',paint,24,5,(u,v)=>foil(2*u-1,v,h),[0,h? -1:1,0],wing)
  for(const s of sides){
    surface('Canto de ala',paint,24,1,(u,v)=>foil(2*u-1,s<0?0:1,-.045*v),[0,0,s],wing)
    surface('Punta de ala',paint,5,1,(u,v)=>foil(s,u,-.045*v),[s,0,0],wing)
    box('Pie de alerón',paint,s*.719,.048,.025,.09,.159,.142,.028,wing,-.3,0,-s*.28)
    mirror(s,.808,.912,.454)
    const normal=[s,0,0]
    const flank=(z,y)=>sidePt(z,y,s,.01)
    const seam=(name,path,d=.006)=>graphic(name,rotor,path,(z,y)=>sidePt(z,y,s,d),6,normal)
    seam('Junta de puerta',[[-.626,.857],[-.576,.341],[-.519,.245],[.545,.241],[.591,.328],[.629,.825],[.621,.825],[.583,.332],[.539,.253],[-.513,.256],[-.568,.347],[-.618,.857]])
    graphic('Cazoleta de maneta',rotor,[[-.54,.796],[-.389,.797],[-.367,.775],[-.395,.746],[-.541,.746],[-.56,.774]],flank,4,normal)
    graphic('Tirador',paint,[[-.541,.788],[-.387,.787],[-.397,.764],[-.537,.764]],(z,y)=>sidePt(z,y,s,.024),4,normal)
    graphic('Repetidor lateral',amber,[[.734,.723],[.834,.717],[.827,.687],[.726,.69]],flank,4,normal)
    box('Talonera',paint,.905*s,.177,.017,.126,.102,1.451,.027)
    box('Perfil inferior',coal,.899*s,.124,.017,.122,.023,1.436,.009)
    // Join the waist and the foot of the side glass over the crown.
    for(const [z,t] of [[-.622,.855],[.625,.869]])
      surface('Remate de puerta',rotor,6,1,(a,b)=>deckPt(z-.008*b+.016*a,s*mix(1,t,a),.005),[0,1,0])
    // Inner corner at the grille, arc above the projectors, tip rising
    // towards the front wing. All layers keep the same samples on the cap.
    const eye=(u,v,d)=>{
      const k=(2*u-1)**8
      const x=.308+.676*u+.051*(1-v)*(1-u)-.06*(1-v)*u
      const y0=.507+.002*u+.119*u**3+.024*k
      const y1=.604+.14*u-.029*u**4-.01*k
      return chin(s*x,mix(y0,y1,v),d+.01*Math.sin(u*pi)*Math.sin(v*pi))
    }
    relief('Junta de faro',ink,20,4,eye,front,.016,-.002)
    relief('Reflector de faro',metal,20,4,(u,v,d)=>eye(.031+.935*u,.066+.863*v,d),front,.021,.014)
    light(relief('Proyectores Spec-R',lamp,20,6,(u,v,d)=>eye(.043+.864*u,.102+.792*v,d),front,.026,.019,frame),s)
    surface('Ámbar de esquina',amber,4,4,(u,v)=>eye(.877+.079*u,.206+.56*v+.025*u,.029),front)
    // Tapered outer intake with a recessed circular fog lamp.
    const duct=(u,v,d)=>{
      const x=.639+.281*u-.053*v+.01*(1-2*u)*(2*v-1)**4
      const y=.232+.161*v+.025*u+.014*(1-2*v)*(2*u-1)**6
      return chin(s*x,y,d)
    }
    relief('Toma lateral',frame,10,3,duct,front,.013,-.003)
    relief('Fondo de toma',ink,10,3,(u,v,d)=>duct(.073+.85*u,.074+.843*v,d),front,.018,.012)
    const fog=(name,mat,r,a,b)=>bar(name,mat,chin(.756*s,.33,a),chin(.756*s,.33,b),r,body,18)
    fog('Cerco antiniebla',metal,.058,.004,.041)
    fog('Cristal antiniebla',white,.041,.041,.047)
    // Short bonnet shut line terminates at the inner corner of the lamps.
    surface('Línea de capó',rotor,18,1,(u,v)=>deckPt(.755+1.284*u,
      s*(.796-.434*u**1.48+.009*v),.006),[0,1,0])

    // Smoked strip. Its inside and outside panels share one straight
    // baseline. Continue around the shoulder towards the rear quarter.
    const rear=(x,y,d)=>rearPt(s*x,y,d)
    const corner=silviaHull[0][1],end=corner+.236
    const lens=(x,v,d)=>{
      const t=Math.min(1,x/corner),a=Math.max(0,(x-corner)/(end-corner))
      const low=.675-.005*t*t
      const high=.859-.02*t**6-.145*(1-Math.sqrt(Math.max(0,1-a*a)))
      const y=mix(low,high,v)
      if(x<=corner){
        const p=rear(x,y,d)
        p[0]+=s*d*.56*t**4
        return p
      }
      const p=sidePt(-2+x-corner,y,s,d*(.56+.44*a))
      p[2]-=d*(1-a)
      return p
    }
    const pane=(name,m,a,b,c,e,d,rake=0,bevel=.002)=>{
      const n=Math.max(4,Math.ceil(43*(b-a)))
      surface(name,m,n,e-c<.09?1:3,(u,v)=>{
        const x=mix(a,b,u)+rake*(v-.5)+bevel*(1-2*u)*(2*v-1)**4
        return lens(x,mix(c,e,v),d)
      },(a+b)*.5>corner?[s,0,-.4]:back)
    }
    for(const [x0,x1,n,hint] of [[0,corner,36,back],[corner,end,16,[s,0,-.4]]]){
      relief('Máscara ahumada',ink,n,3,(u,v,d)=>lens(mix(x0,x1,u),v,d),hint,.019,-.004,frame)
      pane('Fondo de pilotos',voidM,x0,x1,.077,.934,.022,0,0)
      for(const v of [.085,.915])pane('Labio satinado',rotor,x0,x1,v,v+.021,.026,0,0)
    }
    // Clear reversing lights, two brake chambers and a small amber corner.
    // The fine, continuous flutes remain visible with the brakes applied.
    pane('Bisel de reversa',rotor,.197,.316,.124,.881,.027,.015,.005)
    pane('Reversa',metal,.212,.301,.174,.83,.03,.015,.006)
    for(const x of [.221,.24,.259,.278])pane('Prisma de reversa',white,x,x+.011,.208,.778,.033,.013,.001)
    for(const [a,b] of [[.332,.505],[.526,.75]]){
      pane('Tulipa de rubí',ruby,a,b,.108,.891,.028,.015,.007)
      pane('Freno Spec-R',tail,a+.012,b-.012,.172,.826,.032,.015,.009)
      for(const v of [.222,.699])
        pane('Posición Spec-R',guide,a+.019,b-.019,v,v+.066,.034,.004,.004)
    }
    pane('Esquina de piloto',ruby,.752,1.086,.105,.89,.027,0,.01)
    pane('Intermitente trasero',amber,.774,.882,.213,.76,.032,.008,.011)
    pane('Testigo de aleta',ruby,.903,1.043,.265,.808,.032,0,.012)
    pane('Prisma lateral',metal,.912,1.049,.127,.232,.034,0,.004)
    for(const v of [.345,.625]){
      pane('Lama ahumada',frame,0,1.065,v,v+.029,.037,0,0)
      pane('Reflejo de prisma',metal,0,1.06,v+.025,v+.034,.039,0,0)
    }
    pane('Corte del portón',voidM,.505,.523,.036,.967,.04,.018,0)
    surface('Junta del maletero',rotor,8,1,(u,v)=>rear(.519+.04*u+.007*v,.849+.072*u,.008),back)
    stops.push(rear(.565,.764,.054))
  }
  const mouth=(u,v,d)=>{
    const t=2*u-1
    return chin(t*(.56-.071*v-.016*(2*v-1)**6),.217+.213*v+.023*t*t+.03*(1-2*v)*t**10,d)
  }
  relief('Admisión central',ink,24,4,mouth,front,.014,-.002)
  relief('Intercooler',rotor,24,4,(u,v,d)=>mouth(.083+.834*u,.109+.766*v,d),front,.019,.011)
  for(const row of [.19,.338,.486,.634,.782])
    surface('Aleta de radiador',frame,20,1,(u,v)=>mouth(.081+.838*u,row+.066*v,.023),front)
  relief('Calandra fina',ink,14,2,(u,v,d)=>{
    const t=2*u-1
    return chin(t*(.261+.041*v),.532+.056*v+.01*t*t,d)
  },front,.016,-.002)
  graphic('Insignia de capó',accent,[[.019,.641],[-.036,.61],[-.006,.598],[-.024,.558],[.039,.605],[.011,.615]],
    (x,y)=>chin(x,y,.026),3,front)
  const lip=(t,v,h)=>[t*.879,.189+.024*t**4-.025*v+h,depth(nose,t)+.052-.166*v]
  for(const h of [0,-.062])surface('Labio delantero',paint,28,3,(u,v)=>lip(u*2-1,v,h),[0,h? -1:1,0])
  surface('Canto del splitter',paint,28,1,(u,v)=>lip(u*2-1,0,-.062*v),front)
  for(const s of sides)surface('Canto del splitter',paint,4,1,(u,v)=>lip(s,u,-.062*v),[s,0,0])

  relief('Hueco matrícula',frame,16,3,(u,v,d)=>rearPt((u*2-1)*(.294+.05*v),.358+.234*v,d),back,.014,-.002)
  relief('Moldura de maletero',paint,18,2,(u,v,d)=>rearPt((2*u-1)*.315,.587+.034*v,d),back,.028,.001,metal)
  const badge=(name,mat,r,d)=>bar(name,mat,[0,.767,-2.001],[0,.767,-2-d],r,body,18)
  badge('Anillo trasero',rotor,.054,.044);badge('Medallón',ink,.04,.047)
  box('Puente',rotor,0,.767,-2.052,.118,.021,.011,.004)
  relief('Faldón trasero',coal,28,3,(u,v,d)=>{
    const t=u*2-1
    return rearPt(t*.851,.125+.081*t**6+v*(.154-.046*t*t),d)
  },back,.044,-.006)
  bar('Embellecedor',metal,[.536,.216,-1.921],[.536,.216,-2.072],.081,body,24)
  bar('Cola de escape',voidM,[.536,.216,-2.069],[.536,.216,-2.075],.064,body,24)
}
