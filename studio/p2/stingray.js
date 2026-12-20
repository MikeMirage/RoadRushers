// Stingrai GT. Stations in body metres, tail to nose (+Z).
export const stingray={
  id:'c7-sport',name:'Stingrai GT',type:'Gran turismo',paint:'#fff01a',
  accent:'#171329',rim:'#514859',radius:.39,width:.282,axle:.873,
  front:1.236,rear:-1.22,arch:.451,h:1.298,base:.14
}
export const stingrayHull=[
  [-2,.914,.904,.925],[-1.82,.961,.949,.965],[-1.54,.997,.958,.992],
  [-1.22,1.007,.951,1.014],[-.85,.968,.911,.965],[-.34,.919,.87,.904],
  [.19,.914,.841,.864],[.58,.94,.826,.893],[.96,.98,.801,.953],
  [1.236,.988,.757,.978],[1.46,.983,.71,.929],[1.67,.962,.66,.814],
  [1.865,.929,.597,.69],[2.04,.88,.53,.615]
]
export const stingrayCabin={
  low:[-1.646,.58,.783],high:[-1.005,-.103,.644],
  frontBend:[.174,.091],rearBend:[.161,.085],bow:.036,roof:.052,
}

export function buildStingray({
  body,sides,paint,ink,coal,accent,frame,voidM,metal,white,amber,rotor,guide,ruby,lamp,tail,
  box,bar,graphic,surface,relief,dorsal,roofPaint,mirror,detachable,light,stops,
  nose,depth,deckPt,sidePt,capAt,rearPt,mix
}){
  const front=[0,0,1],back=[0,0,-1],up=[0,1,0]
  const chin=(t,y,d)=>capAt(nose,t,y,d)

  // A separate, swept foil with a rounded leading edge and two pylons.
  const wing=detachable('Alerón',0,.934,-1.866)
  const foil=(t,v,h)=>[t*.959,.246-.012*t*t-.048*v+.009*Math.sin(v*Math.PI)+h,
    -.144+.281*v+.055*(1-t*t)]
  for(const h of [0,-.041])
    surface('Plano del alerón',ink,26,6,(u,v)=>foil(2*u-1,v,h),[0,h===0?1:-1,0],wing)
  for(const s of sides){
    surface('Borde del alerón',frame,26,1,(u,v)=>foil(2*u-1,s<0?0:1,-.041*v),[0,0,s],wing)
    box('Placa de deriva',ink,s*.96,.207,.001,.032,.185,.348,.013,wing,.114)
    box('Pilar de alerón',ink,s*.458,.083,.037,.061,.238,.142,.017,wing,-.249)
    box('Pie de alerón',frame,s*.458,.011,.057,.092,.027,.185,.012,wing)

    // The four tips of the roof graphic echo the two pairs on the bonnet.
    dorsal(accent,s,[[.468,.067],[.488,.306],[.764,.28],[1.31,.237],[1.548,.154],[1.71,.017],[1.32,.04],[.953,.063]],.009,12)
    dorsal(accent,s,[[.475,.345],[.429,.571],[.682,.503],[.945,.43],[1.196,.333],[.824,.359]],.009,10)
    roofPaint(accent,s,[[1,.103],[1,.61],[.694,.536],[.363,.443],[.081,.306],[.423,.364],[.632,.365],[.452,.314],[.11,.124],[.422,.156],[.755,.15]],.008,10)
    mirror(s,.81,.88,.298)

    // Recess behind the front arch, two overlapping vanes and a sill line.
    const flank=(z,y)=>sidePt(z,y,s,.012)
    const side=[s,0,0]
    graphic('Branquia',ink,[[.692,.692],[.668,.476],[.458,.306],[.577,.58],[.192,.729]],flank,9,side)
    graphic('Aleta de branquia',frame,[[.648,.637],[.593,.51],[.543,.446],[.596,.589],[.287,.711]],(z,y)=>sidePt(z,y,s,.018),6,side)
    graphic('Pliegue de puerta',paint,[[.49,.333],[.268,.248],[-.665,.242],[-.688,.299],[-.382,.27],[.185,.286]],(z,y)=>sidePt(z,y,s,.017),9,side)
    graphic('Entrada de talonera',ink,[[-.686,.24],[-.442,.258],[-.349,.165],[-.686,.158]],flank,5,side)
    box('Talonera',coal,.94*s,.141,.009,.108,.044,1.445,.018)
    graphic('Maneta enrasada',frame,[[-.679,.77],[-.51,.75],[-.522,.726],[-.675,.742]],flank,4,side)

    // Each lens lives on ONE continuous crown. Keep the lens above the
    // bumper seam, with a broad, rounded inner tip and a tapered outer end.
    const eye=(u,v,d)=>{
      const end=(2*u-1)**6
      const f=v+(.088-.135*v)*end
      const left=.474+.344*f**1.15
      const right=.749+.122*Math.sin(2.12*f)+.012*f
      const t=mix(left,right,u)
      const z=nose-.026-.409*f-.041*u*(1-f)
      const p=deckPt(z,s*t,d+.009*Math.sin(Math.PI*u)*Math.sin(Math.PI*v))
      p[2]+=d*.48
      return p
    }
    const normal=[s*.19,1,.58]
    relief('Óptica envolvente',ink,10,14,eye,normal,.012,-.004)
    light(relief('Proyector GT',lamp,10,14,(u,v,d)=>eye(.056+u*.888,.046+v*.89,d),normal,.019,.011,frame),s)
    surface('Testigo lateral',amber,6,1,(u,v)=>eye(.916+.045*v,.426+.326*u,.021),normal)
    graphic('Canal de aire',frame,[[.693,.202],[.874,.377],[.879,.229],[.834,.177]],
      (t,y)=>chin(t*s,y,.011),6,front)

    // A swept black carrier. The two reflectors have different handed
    // outlines. Each ring has its own height, chamfer and optical circuit.
    const rear=(x,y,d)=>rearPt(s*x,y,d)
    const bezel=(u,v,d)=>{
      const x=.295+.585*u+.012*v
      const bottom=.578-.057*Math.sin(Math.PI*u)-.04*u+.061*Math.max(0,1-u*6)
      const roof=.801+.054*u-.031*Math.max(0,1-u*9)
      return rear(x,mix(bottom,roof,v),d)
    }
    relief('Cerco de pilotos',ink,20,4,bezel,back,.022,-.005)
    stops.push(rear(.607,.696,.082))
    for(const outer of [false,true]){
      const outline=outer?
        [[.632,.789],[.825,.819],[.853,.792],[.839,.672],[.798,.605],[.646,.587],[.599,.621],[.609,.738]]:
        [[.348,.758],[.534,.776],[.574,.746],[.563,.623],[.522,.588],[.397,.604],[.346,.657],[.333,.718]]
      const cx=outer?.723:.456,cy=outer?.702:.689
      const edge=(i,k,d)=>{
        const [x,y]=outline[i%outline.length]
        return rear(mix(cx,x,k),mix(cy,y,k),d)
      }
      function ring(name,m,k0,k1,d0,d1){
        surface(name,m,outline.length,1,(u,v)=>edge(Math.round(outline.length*u),
          mix(k0,k1,v),mix(d0,d1,v)),back)
      }
      ring('Cazoleta GT',frame,1.04,.96,.019,.049)
      ring('Bisel satinado',metal,.96,.914,.049,.052)
      ring('Corona GT',ruby,.914,.85,.052,.066)
      ring('Guía de posición GT',guide,.85,.652,.066,.07)
      ring('Bisel interior',ruby,.652,.572,.07,.054)
      ring('Fondo ahumado',voidM,.572,.504,.054,.043)
      graphic('Freno GT',tail,outline,(x,y)=>rear(mix(cx,x,.516),mix(cy,y,.516),.045),3,back)
      // A transverse insert sits behind the raised perimeter guide.
      const insert=(name,m,x0,x1,y0,y1,d)=>surface(name,m,5,1,(u,v)=>
        rear(cx+mix(x0,x1,u)+.004*v,cy+mix(y0,y1,v)+(u-.5)*.009,d),back)
      insert('Puente óptico',ink,-.052,.05,-.02,.008,.052)
      insert(outer?'Intermitente GT':'Marcha atrás',outer?amber:white,-.045,.043,-.014,.003,.056)
      for(const x of [-.025,0,.025])
        insert('Prisma de freno',ruby,x-.002,x+.002,.009,.035,.049)
    }
    // Lateral ducts turn down from the outer lamp instead of ending in
    // a flat stripe. Their fins follow the rake of the rear bumper.
    const vent=(u,v,d)=>rear(.681+.164*u+.064*v-.031*u*v,.352+.212*v+.041*u,d)
    relief('Respiradero trasero',frame,8,3,vent,back,.023,-.002)
    relief('Túnel de aire',voidM,8,2,(u,v,d)=>vent(.1+.81*u,.071+.87*v,d),back,.025,.019)
    for(const h of [.205,.435,.665]){
      relief('Lama de salida',rotor,5,1,(u,v,d)=>vent(.125+.756*u,h+.046*v,d),back,.037,.022,ink)
    }
    surface('Catadióptrico GT',ruby,8,1,(u,v)=>rear(.419+.228*u,.412+.038*u+.023*v,.018),back)
  }

  // Recess and transverse vanes. All are tied to the local crown.
  const intake=(u,v,d)=>deckPt(1.409+.446*v,(2*u-1)*(.191-.097*v),d)
  relief('Extractor central',ink,12,8,intake,up,.014,-.003)
  for(const v of [.1,.304,.509])
    relief('Lama del extractor',frame,12,1,(u,t,d)=>intake(.064+.872*u,v+.063*t,d),up,.03,.012,voidM)
  const mouth=(u,v,d)=>{
    const t=2*u-1
    return chin(t*(.628-.072*v),.224+.166*v+.017*t*t-.045*(1-v)*t**8,d)
  }
  relief('Boca de admisión',ink,28,4,mouth,front,.016,-.002)
  relief('Panal negro',voidM,26,3,(u,v,d)=>mouth(.026+.948*u,.109+.803*v,d),front,.021,.014)
  for(const v of [.32,.56,.8])
    relief('Lama frontal',frame,24,1,(u,t,d)=>mouth(.046+.908*u,v+.049*t,d),front,.029,.018)
  const lip=(t,v,h)=>[t*.929,.127+.023*t**4+h,depth(nose,t)+.093-.218*v-.056*t*t]
  for(const h of [0,-.038])
    surface('Labio delantero',coal,32,3,(u,v)=>lip(u*2-1,v,h),[0,h===0?1:-1,0])
  surface('Canto del splitter',ink,32,1,(u,v)=>lip(u*2-1,0,-.038*v),front)
  for(const s of sides)surface('Canto del splitter',coal,4,1,(u,v)=>lip(s,u,-.038*v),[s,0,0])

  // Recessed twin chevron on the narrow rear deck.
  for(const s of sides){
    graphic('Insignia GT',ink,[[0,.674],[.156,.754],[.112,.756],[0,.719]],
      (x,y)=>rearPt(s*x,y,.012),4,back)
    graphic('Insignia esmaltada',ruby,[[.013,.734],[.122,.771],[.058,.771]],
      (x,y)=>rearPt(s*x,y,.013),4,back)
  }
  // Centre the four outlets beneath a recessed six-character plate.
  relief('Hueco matrícula',ink,12,3,(u,v,d)=>rearPt((u*2-1)*(.311+.039*v),.365+.251*v,d),back,.015,-.001)
  relief('Difusor GT',coal,32,4,(u,v,d)=>{
    const t=u*2-1
    return rearPt(t*(.896-.028*v),.138+v*(.237-.121*t*t)+.076*t**6,d)
  },back,.059,-.012)
  for(const x of [-.682,-.463,.463,.682])
    box('Canal difusor',ink,x,.171,-1.908,.035,.124,.333,.009,body,-.138)
  for(const x of [-.24,-.08,.08,.24]){
    bar('Embellecedor',metal,[x,.234,-1.965],[x,.234,-2.13],.071,body,24)
    bar('Cola de escape',voidM,[x,.234,-2.128],[x,.234,-2.134],.056,body,24)
  }
}
