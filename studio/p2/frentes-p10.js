// The perimeter used by the bonnet is also the mouth of the lamp/duct.
// Coordinates are lateral distance and longitudinal station, in body metres.
import {recordOpenings,recordLamps,recordLid} from './records-body.js'
import {Vector2,ShapeUtils,BufferGeometry,Float32BufferAttribute,FrontSide} from 'three'
const {abs,sqrt,cos,sin,PI,exp,max,min}=Math
const mix=(a,b,t)=>a+(b-a)*t
const bell=t=>exp(-t*t)
function outline(n,h){
  const loop=[]
  for(let i=0;i<n;i++)loop.push([i/n,0])
  for(let i=0;i<h;i++)loop.push([1,i/h])
  for(let i=n;i>0;i--)loop.push([i/n,1])
  for(let i=h;i>0;i--)loop.push([0,i/h])
  return loop
}
export function frontOpenings(o,full){
  const ports=[]
  function add(s,housing,n,h,map){
    if(!full){n=max(4,Math.round(n*.59));h=max(4,Math.round(h*.57))}
    const at=(u,v)=>{const [x,z]=map(u,v);return [s*x,z]}
    ports.push({s,housing,n,h,at,loop:outline(n,h)})
  }
  if(o.record){recordOpenings(o,add);return ports}
  if(o.id==='tridente'){
    add(1,false,22,9,(u,v)=>{
      const t=2*u-1,k=2*v-1
      return [(.269-.141*v)*t*(1-.067*k**8),1.38+.419*v-.044*t*t+.012*t*t*k]
    })
  }
  for(const s of [-1,1]){
    if(o.id==='tridente'){
      // A long, raked spine above a wider projector. Fully round the toe.
      add(s,true,10,28,(u,v)=>{
        const t=2*u-1,q=v+.043*t*t*(1-2*v)
        const span=.021+.087*bell((q-.274)/.276)+.018*(1-q)
        return [.562+.239*q+.049*sin(PI*q)+span*t*(1-.27*(2*v-1)**6),
          2.253-.789*q-.018*t*(1-q)]
      })
    }else if(o.id==='p1'){
      // The two rails run out to the edge of the wing, with a short
      // diagonal shut at each end. Neither rail turns back down the nose.
      add(s,true,32,10,(u,v)=>{
        const a=2*u-1,b=2*v-1
        const t=u-.024*a**7*b*b,k=v-.064*b**5*a**8
        const top=2.022+.173*t-.161*t*t-.119*t**4
        const bottom=2.14+.266*t-.233*t*t-.106*t**4
        return [mix(.43+.464*t,.377+.45*t,k),mix(top,bottom,k)]
      })
      add(s,false,8,16,(u,v)=>{
        const t=2*u-1
        return [.258-.102*v+(.084-.061*v)*t-.023*v*(1-v),1.448+.508*v-.046*t+.022*t*t*(1-v)]
      })
    }else if(o.id==='spyder'){
      // A tapered teardrop pointing towards the inside edge of the wing.
      add(s,true,14,16,(u,v)=>{
        const a=2*u-1,b=2*v-1
        const i=a*sqrt(1-b*b*.494),j=b*sqrt(1-a*a*.494)
        return [.665+.163*i*(1+.127*j)+.052*j,
          1.93-.271*j+.018*i+.027*i*i]
      })
    }else{
      // Five jewel modules lie above the grille rather than in the bumper.
      add(s,true,24,6,(u,v)=>{
        const b=2*v-1
        return [.387+.467*u+.028*v-.021*u*v-.014*b*b*u**6,
          2.158-.116*u-.039*u**4+.014*cos(u*PI)+b*(.02+.068*sin(PI*.84*u)+.014*u)]
      })
      add(s,false,7,16,(u,v)=>{
        const t=2*u-1
        return [.631-.159*v+(.093-.055*v)*t,1.328+.456*v+.026*t*(1-v)-.014*t+.021*t*t*(1-v)]
      })
    }
  }
  return ports
}

// Earcut fixes all boundary edges first. Insert samples in the uncut sheet
// and swap interior diagonals to avoid long thin triangles across the crown.
function perforate(rim,holes,grid){
  const points=rim.concat(...holes)
  const faces=ShapeUtils.triangulateShape([...rim],holes.map(h=>[...h]))
  const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)
  function sample(p){
    for(let i=0;i<faces.length;i++){
      const [a,b,c]=faces[i]
      const A=points[a],B=points[b],C=points[c]
      if(cross(A,B,p)<1e-10||cross(B,C,p)<1e-10||cross(C,A,p)<1e-10)continue
      const k=points.push(p)-1
      faces[i]=[a,b,k]
      faces.push([b,c,k],[c,a,k])
      return
    }
  }
  // An unshared edge belongs to a lamp, an air duct, or the outer perimeter.
  const improve=()=>{
    const edges=new Map(),len=points.length
    let changed=0
    for(let i=0;i<faces.length;i++){
      const abc=faces[i]
      for(let j=0;j<3;j++){
        const a=abc[j],b=abc[(j+1)%3],c=abc[(j+2)%3]
        const pair=edges.get(b*len+a)
        if(!pair){edges.set(a*len+b,[i,c,abc]);continue}
        const [k,d,prior]=pair
        if(faces[k]!==prior)continue
        const A=points[a],B=points[b],C=points[c],D=points[d]
        if(cross(C,D,B)<=1e-10||cross(D,C,A)<=1e-10)continue
        // The opposite angles must add up to more than pi.
        const cot=p=>((A.x-p.x)*(B.x-p.x)+(A.y-p.y)*(B.y-p.y))/abs(cross(A,B,p))
        if(cot(C)+cot(D)>=-1e-6)continue
        faces[i]=[c,d,b];faces[k]=[d,c,a]
        changed++
        break
      }
    }
    return changed
  }
  for(let i=0;i<36&&improve();i++){}
  for(const p of grid)sample(p)
  for(let i=0;i<48&&improve();i++){}
  return {points,faces}
}

const templates=new WeakMap()
export function frontPanel(o,full,deckPt,width,zs,z0,shade){
  if(!templates.has(o))templates.set(o,new Map())
  const cache=templates.get(o)
  if(cache.has(full))return cache.get(full).clone()
  const N=o.nose,holes=frontOpenings(o,full).map(q=>q.loop.map(([u,v])=>{
    const [x,z]=q.at(u,v)
    return new Vector2(x/width(z),z)
  }))
  const rim=[],grid=[],n=34
  for(let i=0;i<n;i++)rim.push(new Vector2(2*i/n-1,z0))
  for(const z of zs)if(z>=z0&&z<N-1e-6)rim.push(new Vector2(1,z))
  for(let i=0;i<42;i++)rim.push(new Vector2(1-2*i/42,N))
  for(let i=zs.length-1;i>=0;i--)if(zs[i]>z0)rim.push(new Vector2(-1,zs[i]))
  const spacing=full?.032:.066
  const nx=Math.ceil(1/spacing),ny=Math.ceil((N-z0)/spacing)
  for(let i=-nx+1;i<nx;i++)for(let j=1;j<ny;j++){
    // A small deterministic offset avoids hits on an existing diagonal.
    const x=i/nx+spacing*.071*sin(19*i+7*j),z=mix(z0,N,j/ny)+spacing*.071*cos(13*i+5*j)
    if(holes.some(h=>h.some(p=>(p.x-x)**2+(p.y-z)**2<(.42*spacing)**2)))continue
    grid.push(new Vector2(x,z))
  }
  const {points,faces}=perforate(rim,holes,grid)
  const p=[],uv=[]
  for(const v of points){
    p.push(...deckPt(v.y,v.x))
    uv.push((v.x+1)/2,(v.y-z0)/(N-z0))
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(faces.flat().reverse());g.computeVertexNormals()
  shade({geometry:g},v=>mix(z0,N,v))
  cache.set(full,g)
  return g.clone()
}

// The smoked cover is a separate, forward-facing optical surface. Keep the
// glint on the cover when the electrical circuit is off, including in Cine.
function clearCover(m){
  Object.assign(m,{transparent:true,depthWrite:false,opacity:.17,side:FrontSide})
  m.customProgramCacheKey=()=> 'prl-hybrid-crystal-2'
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 vCover;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvCover=uv;')
    shader.fragmentShader='varying vec2 vCover;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 V=normalize(vViewPosition);
      vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float grazing=pow(1.-abs(dot(V,normal)),3.);
      float h=R.y+.29*R.z-.15*abs(R.x);
      float card=abs(.87*vCover.x+.32*vCover.y+.37*h+.21*abs(R.x)-.89);
      float line=1.-smoothstep(.006,.034+fwidth(card),abs(card-.113));
      float sheen=1.-smoothstep(.035,.16,card);
      float rim=abs(max(abs(vCover.x-.5),abs(vCover.y-.5))-.466);
      float lip=1.-smoothstep(.002,.019+fwidth(rim),rim);
      vec3 cold=vec3(.31,.55,.84);
      outgoingLight=mix(vec3(.026,.056,.13),cold,.19+.31*smoothstep(-.3,.94,h))
        +vec3(.65,.88,1.)*(.55*sheen+.73*line+.41*lip+.5*grazing)+.09*outgoingLight;
      diffuseColor.a=clamp(.071+.21*grazing+.124*line+.143*sheen+.17*lip,.07,.52);
      #include <opaque_fragment>`)
  }
  return m
}

export function noseDetails(c,{hood}){
  const {opt:o,surface,light,relief,paint,accent,metal,amber,ink,frame,voidM:black,lamp,finish,service:full}=c
  const F=o.id==='tridente',P=o.id==='p1',S=o.id==='spyder',J=o.id==='zen'
  const up=[0,1,0],N=o.nose
  const satin=finish('Reflector satinado','#a6b8cb',.23,.65)
  const dark=finish('Caja de óptica','#101728',.34,.37)
  const acrylic=clearCover(finish('Policarbonato','#90b6d4',.103,.22))
  function curve(name,m,path,w,steps,d=.004){
    const half=full?steps:Math.ceil(steps*.57)
    return surface(name,m,half,1,(u,v)=>{
      const [x,z]=path(u),[a,b]=path(u+.0001),[e,f]=path(u-.0001)
      const r=(v-.5)*w/Math.hypot(a-e,b-f)
      return hood(x+(b-f)*r,z-(a-e)*r,d)
    },up)
  }
  if(o.record)recordLid(o,curve,ink)
  else for(const s of [-1,1]){
    // Each shut line turns back into the nose. Interrupt the amber stripe
    // at the cowl so it never crosses the glass or the black surround.
    const start=o.cabin.low[1],end=N-(F?.024:P?.105:S?.134:.124)
    const path=u=>{
      const k=u**5
      const x=F?.49-.293*u-.085*u*u-.075*k:
        P?.475-.091*u-.08*u*u-.101*k:
        S?.438-.073*u-.028*u*u-.082*u**12:.497-.152*u-.094*u*u-.037*k
      return [s*x,mix(start-.012,end,u)]
    }
    curve('Junta del capó',ink,path,F?.006:.007,37,.004)
    if(F)curve('Pintura de capó',accent,u=>{
      const [x,z]=path(u)
      return [x-s*(.016+.016*u**6),z+.008*u**8]
    },.016,37,.006)
    if(S)curve('Pintura de capó',accent,u=>[s*(.128-.025*u),mix(.97,N-.021,u)],.11,30,.007)
    if(!F){
      const [x,z]=path(1)
      curve('Junta del capó',ink,t=>[x*(1-t),z+(S?.043:.054)*(1-(1-t)**3)],.007,15,S?.009:.004)
    }
  }
  for(const {s,housing,n,h,at,loop} of frontOpenings(o,full)){
    const map=(u,v,d=0)=>{
      const [x,z]=at(u,v)
      return hood(x,z,d)
    }
    const inset=(u,k)=>.5+(u-.5)*k
    const wall=(name,m,k0,d0,k1,d1)=>{
      const rim=surface(name,m,loop.length,1,(t,v)=>{
        const [i,j]=loop[Math.round(t*loop.length)%loop.length],k=v?k1:k0
        return map(inset(i,k),inset(j,k),v?d1:d0)
      },null)
      return rim
    }
    const layer=(name,m,k,d,w=n,l=h)=>surface(name,m,w,l,
      (u,v)=>map(inset(u,k),inset(v,k),d),up)
    if(!housing){
      // Rolled metal on the leading edge, a dark return and actual depth
      // behind the vanes. Looking through a gap reveals the duct floor.
      wall('Labio del extractor',paint,1,0,.919,-.012)
      wall('Garganta del extractor',dark,.919,-.012,.81,-.072)
      layer('Fondo del extractor',black,.81,-.072,full?10:5,full?8:4)
      const count=J?3:2
      for(let i=0;i<count;i++){
        const y=F?.356+i*.314:P?.219+i*.259:.384+i*.181
        const slat=(u,v,d)=>map(.045+.91*u,y+(F?.127:.103)*v,d-.027*v+.005*sin(PI*u))
        relief('Lama del extractor',F?paint:frame,full?12:6,2,slat,up,-.016,-.053,dark)
        surface('Canto de lama',F?ink:metal,full?12:6,1,(u,v)=>slat(u,.077*v,-.014),up)
      }
      continue
    }

    // A shared exact cut line, rolled lip, gasket, bowl and cover. No bonnet
    // triangles under the reflectors or projected textures on top of them.
    wall('Cerco estampado',paint,1,0,.965,-.005)
    wall('Junta de faro',black,.965,-.005,.909,-.006)
    wall('Pared de faro',dark,.909,-.006,.886,-.052)
    layer('Fondo de faro',black,.886,-.052)
    const cover=surface('Cubierta del faro',acrylic,n,h,(u,v)=>{
      const crown=16*u*(1-u)*v*(1-v)
      return map(inset(u,.97),inset(v,.97),.001+(J?.011:P?.016:.018)*crown)
    },up)
    cover.castShadow=false
    cover.receiveShadow=false
    function line(name,m,f,d,l=full?21:10){
      return surface(name,m,l,1,(u,v)=>map(...f(u,v),d),up)
    }
    function diode(name,f,amplitude=.45,l=full?21:11){
      const part=relief(name,lamp,l,1,(u,v,d)=>map(...f(u,v),d),
        up,-.012,J?-.054:-.021,dark)
      part.userData.runningStrip=true
      light(part,s,amplitude)
    }
    // Projectors use a metric lamp seat on the steep wing; a long, curved
    // bezel must never stretch a round projector into the shape of the bezel.
    function projector(u,v,rx,rz,power=1){
      const [x,z]=at(u,v)
      const seat=(i,j,d)=>J?map(u+i*rx,v+j*rz,d):hood(x+s*i*rx,z-j*rz,d)
      const segments=full?26:12,steps=full?8:4
      // The smaller Japanese modules have chamfered, almost square lenses.
      const disk=(i,j)=>{
        const a=i*2-1,b=j*2-1,k=J?.284:S?.197:.5
        return [a*sqrt(1-k*b*b),b*sqrt(1-k*a*a)]
      }
      const dish=(i,j,d)=>{
        const [a,b]=disk(i,j)
        return seat(1.32*a,1.32*b,d)
      }
      relief('Cazoleta',dark,steps,steps,dish,up,-.028,-.06,black)
      const ring=(name,m,r1,r2,d1,d2,k=1)=>surface(name,m,segments,k,(i,j)=>{
        const angle=PI*2*i,p=cos(angle),q=sin(angle)
        const r=mix(r1,r2,j)*(J||S?1+(J?.103:.19)*sin(2*angle)**2:1)
        return seat(p*r,q*r,mix(d1,d2,j))
      },up)
      ring('Aro exterior',satin,1.29,1.14,-.026,-.009)
      ring('Garganta de proyector',frame,1.14,.92,-.009,-.022)
      if(full){
        ring('Fresado de la lupa',metal,.96,.892,-.018,-.014)
        ring('Filete de la lupa',satin,1.17,1.127,-.008,-.008)
      }
      const optic=(i,j,d)=>{
        const [a,b]=disk(i,j)
        return seat(a*.903,b*.903,d+.012*(1-a*a-b*b))
      }
      const eye=relief('Lupa',lamp,steps,steps,optic,up,-.013,-.033,frame)
      eye.name='Lupa de cruce'
      eye.userData.projector=true
      light(eye,s,power)
    }
    if(o.record)recordLamps(o,{projector,diode,line,amber,satin,dark})
    else if(F){
      projector(.526,.266,.061,.087)
      // A stepped string of individual ceramic LED carriers and a long guide.
      for(let i=0;i<7;i++){
        const y=.477+.064*i
        const u=.239+i*.012,w=.508-i*.021
        const led=(a,b)=>[u+a*w,y+b*.039+.013*a]
        relief('Portadiodo',metal,3,1,(a,b,d)=>map(...led(1.17*a-.077,1.41*b-.21),d),
          up,-.019,-.055,dark)
        diode('Diodo de posición',led,.205,full?4:2)
      }
      diode('Filete de luz',(u,v)=>[.097+.049*v+.021*sin(PI*u),.111+.751*u],.31)
      line('Intermitente',amber,(u,v)=>[.835+.061*v,.145+.226*u],-.014,8)
      line('Cuchilla de óptica',satin,(u,v)=>[.792+.038*v,.319+.495*u],-.018,11)
    }else if(P){
      // Two independent, bevelled projector blocks. Compensate the sweep
      // of the face so the individual shutters stay level inside the lens.
      function projectorBlock(cx,cy,rx,ry,tilt,power){
        const steps=full?8:4,edge=outline(steps,steps)
        function socket(u,v,r,d){
          const a=2*u-1,b=2*v-1
          const i=r*a*(1-.115*b**6),j=r*b*(1-.143*a**6)
          return map(cx+rx*i+.036*j,cy+ry*j+tilt*i,d)
        }
        const collar=(name,m,r0,d0,r1,d1)=>surface(name,m,edge.length,1,(u,v)=>{
          const [i,j]=edge[Math.round(u*edge.length)%edge.length]
          return socket(i,j,v?r1:r0,v?d1:d0)
        },up)
        relief('Cazoleta',frame,steps,steps,(u,v,d)=>socket(u,v,1,d),up,-.035,-.058,black)
        // Turn the ribs into the lower housing so the grazing highlight
        // comes from an actual step in the wall, with a single surface.
        const profile=full?[[1,-.035],[.957,-.027],[.995,-.025],[.932,-.023],
          [.907,-.017],[.948,-.015],[.897,-.013],[.893,-.009]]:[[1,-.035],[.893,-.009]]
        surface('Marco de proyector',dark,edge.length,profile.length-1,(u,v)=>{
          const [i,j]=edge[Math.round(u*edge.length)%edge.length]
          const [r,d]=profile[Math.round(v*(profile.length-1))]
          return socket(i,j,r,d)
        },up)
        collar('Chaflán de proyector',satin,.893,-.009,.817,-.006)
        collar('Obturador',black,.817,-.006,.69,-.027)
        const lens=relief('Lupa',lamp,steps,steps,(u,v,d)=>
          socket(u,v,.699,d+.006*16*u*(1-u)*v*(1-v)),up,-.009,-.032,dark)
        lens.name='Lupa de cruce'
        lens.userData.projector=true
        light(lens,s,power)
      }
      projectorBlock(.391,.517,.125,.206,.025,1)
      projectorBlock(.631,.509,.095,.186,.019,.32)
      const blade=(u,v)=>[.079+.84*u+.018*v,.094+.01*u+v*(.111-.046*u)]
      // One folded channel from the diffuser to the back of the housing.
      // Its lip and its return share an edge instead of nesting two walls.
      const strip=line('Línea diurna',lamp,blade,-.012,n)
      strip.userData.runningStrip=true
      light(strip,s,.215)
      const perimeter=outline(n,1)
      function channel(name,m,t0,t1){
        surface(name,m,perimeter.length,1,(t,k)=>{
          const [u,v]=perimeter[Math.round(t*perimeter.length)%perimeter.length]
          const [w,h,d]=k?t1:t0
          return map(...blade(inset(u,w),inset(v,h)),d)
        },null)
      }
      const rail=[1.018,1.386,-.019]
      channel('Perfil diurno',metal,[1,1,-.012],rail)
      channel('Alojamiento diurno',dark,rail,[1,1.1,-.055])
      const side=(u,v,d)=>map(.804+.05*u+.013*v,.288+.414*v,d)
      relief('Intermitente',amber,4,6,side,up,-.017,-.055,frame)
      if(full)for(let i=1;i<=3;i++){
        line('División ámbar',frame,(u,v)=>[.804+.05*u+.013*i/4,.288+.414*i/4+.01*v],-.014,4)
      }
      for(let i=0;i<3;i++){
        const slat=(u,v,d)=>map(.104+.041*i+.017*u+.041*v,.295+.024*(2-i)+(.284+.047*i)*v,d-.007*u)
        relief('Lama interior',frame,2,4,slat,up,-.016,-.055,dark)
        if(full)surface('Canto de aleta',satin,1,4,(u,v)=>slat(.318*u,v,-.014),up)
      }
    }else if(S){
      for(let j=0;j<2;j++)for(let k=0;k<2;k++)
        projector(.312+.376*k,.337+.33*j,.032,.044,j||k?.53:1)
      line('Nervio de óptica',satin,(u,v)=>[.169+.654*u,.478+.026*v],-.013,12)
      line('Cierre de óptica',frame,(u,v)=>[.424+.152*u,.458+.081*v],-.017,6)
      line('Ranura de óptica',satin,(u,v)=>[.443+.114*u,.49+.022*v],-.011,5)
      line('Intermitente',amber,(u,v)=>[.873+.04*v,.304+.258*u],-.014,8)
      line('Arco de óptica',metal,(u,v)=>[.085+.033*v,.155+.683*u],-.017,13)
    }else{
      for(let j=0;j<5;j++)projector(.153+j*.156,.405,.053,.192,j===1?1:.33)
      diode('Trazo diurno',(u,v)=>[.074+u*.847,.764+.09*v-.233*u**13],.355,n)
      line('Intermitente',amber,(u,v)=>[.875+.044*v,.182+.256*u],-.015,6)
      relief('Ceja de aluminio',satin,n,1,(u,v,d)=>map(.085+.771*u,.088+v*.048,d),
        up,-.013,-.054,dark)
    }
  }
}
