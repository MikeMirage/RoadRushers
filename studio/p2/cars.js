import {cutEnduroLamps} from './enduro.js'
import {kaffaWings,kaffaTrim,kaffaWindows} from './kaffa.js'
import {specialStance} from './special-kits.js'
import {closedCockpit,openCockpit} from './cockpit.js'
import {frontPanel} from './frentes-p10.js'
import {vintageWheel} from './clasicos.js'
import {streetHeight,streetSpoke,streetGlass} from './calle.js'
import {hybridRail,hybridHeight,hybridSpoke,hybridGlass} from './hibridos.js'
import {series,studioSeries} from './series.js'
import {coachwork} from './coachwork.js'
import * as T from 'three'
import {installChassis} from './chassis.js'
import {installOptics} from './optics.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

import {carrera,carreraHull,carreraCabin,carreraShoulder,carreraWidth,carreraFlank,carreraDepth,carreraCap,buildCarrera} from './carrera.js'
import {silvia,silverStance,silviaHull,silviaCabin,buildSilvia} from './silvia.js'
import {stingray,stingrayHull,stingrayCabin,buildStingray} from './stingray.js'

export const catalog=[
  {id:'apex',name:'Evo Rally',type:'Berlina de rally',paint:'#235bc4',accent:'#ffce32',rim:'#dba355',radius:.394,width:.268,axle:.855,front:1.22,rear:-1.23,arch:.448,h:1.51,base:.145},
  {id:'stratos',name:'Orbite HF',type:'Cupé de rally',paint:'#ffe8c9',accent:'#008348',rim:'#ed2334',radius:.373,width:.272,axle:.865,front:1.19,rear:-1.17,arch:.43,h:1.264,base:.14},
  {id:'velo',name:'Kobra 427',type:'Roadster',paint:'#5141a1',accent:'#ffd342',rim:'#827c83',radius:.388,width:.265,axle:.832,front:1.16,rear:-1.12,arch:.445,h:1.187,base:.166},
  {id:'raptor',name:'Badlands R',type:'Rally raid',paint:'#ff7523',accent:'#55c3de',rim:'#ada1a4',radius:.447,width:.34,axle:.96,front:1.42,rear:-1.36,arch:.535,h:1.728,base:.36},
  stingray,silvia,carrera,...series
]
export const studioCatalog=catalog.concat(studioSeries.slice(series.length))
const pi=Math.PI, {sin,cos,sqrt,abs,max,min,pow}=Math,V=T.Vector3
const clamp=x=>min(1,max(0,x)), mix=(a,b,t)=>a+(b-a)*t
function curve(rows,z,i){
  let n=1
  while(n<rows.length-1 && rows[n][0]<z)n++
  const l=rows[n-1],r=rows[n],p=rows[max(0,n-2)],s=rows[min(rows.length-1,n+1)]
  const len=r[0]-l[0],t=clamp((z-l[0])/len),u=1-t
  const slope=(a,b,c)=>(c[i]-b[i])*(b[i]-a[i])>0?(c[i]-a[i])/(c[0]-a[0]):0
  return mix(l[i],r[i],t*t*(3-2*t))+len*t*u*(u*slope(p,l,r)-t*slope(l,r,s))
}

// Stations in metres along +Z, half breadth, deck height, crown of outer wing.
const hulls=[
[[-2,.83,.919,.913],[-1.91,.913,.97,.974],[-1.34,.963,1.02,1.015],[-.75,.924,1.026,.995],[.2,.914,1.019,1],[.91,.942,.978,.977],[1.24,.976,.93,.956],[1.62,.948,.849,.875],[1.96,.901,.778,.77],[2.04,.87,.712,.704]],
[[-2,.915,.965,.977],[-1.86,.954,.972,.98],[-1.18,.989,.94,.958],[-.52,.923,.916,.887],[.05,.895,.9,.85],[.65,.928,.806,.847],[1.18,.974,.731,.92],[1.5,.958,.67,.821],[1.9,.903,.539,.574],[2.05,.872,.413,.451]],
[[-1.895,.724,.624,.685],[-1.76,.897,.756,.833],[-1.39,.978,.803,.954],[-1.12,1,.823,.97],[-.68,.933,.814,.886],[-.35,.868,.791,.812],[.12,.863,.812,.822],[.46,.884,.83,.88],[1.16,.969,.769,.951],[1.56,.945,.715,.871],[1.83,.866,.634,.762],[1.946,.759,.553,.674]],
[[-2.305,.969,1.085,1.05],[-2.22,.996,1.105,1.071],[-1.42,1.027,1.104,1.105],[-.82,.982,1.105,1.093],[-.31,.98,1.126,1.094],[.93,.997,1.133,1.107],[1.41,1.041,1.118,1.137],[1.98,1.021,1.058,1.064],[2.21,.982,1.018,1.002],[2.29,.936,.957,.956]],
  stingrayHull,silviaHull,carreraHull,...studioSeries.map(c=>c.hull)
]

// The high-mounted stop sits on the cabin, separately from the rear clusters.
// Both circuits share intensity, but the position guides stay lit independently.
export function setStopPower(lens,value){
  lens.emissiveIntensity=value
  if(lens.stopRepeater)lens.stopRepeater.emissiveIntensity=value
}

export function buildCar(id,{batch=true,prepare,solar=false,service=true,bodykit=0,accessory=0}={}){
  const sides=[-1,1]
  const k=typeof id==='string'?studioCatalog.findIndex(o=>o.id===id):id
  if(!studioCatalog[k])throw new RangeError('Unknown car '+id)
  const opt=studioCatalog[k].id==='s15'?silverStance(bodykit):specialStance(studioCatalog[k],bodykit)
  const {radius:r,arch,front,rear,base}=opt
  const beetle=opt.id==='kafer',enduro=opt.id==='enduro'
  const roadSilver=opt.wideKit&&!service
  const evo=k===0,hf=k===1,road=k===2,truck=k===3,gt=opt.id==='c7-sport',sil=opt.id==='s15',rs=opt.id==='c992'
  const root=new T.Group();root.name=opt.name
  const group=(parent,name,x=0,y=0,z=0)=>{const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o}
  const body=group(root,'Carroceria')
  const materials={}
  function finish(name,color,roughness=.64,metalness=0,emit='black'){
    let m=new T.MeshStandardMaterial({color,roughness,metalness,emissive:emit,side:T.DoubleSide})
    m.name=name;materials[name]=m;return m
  }
  const paint=finish('Esmalte',opt.paint,.51,.065),ink=finish('Grafito','#141730',.63),coal=finish('Caucho','#1c1a2b',.85),
    voidM=finish('Interior','#0b0b20',.96),white=finish('Marfil','#fff4d9',.56),accent=finish('Franjas',opt.accent,.51,.04),
    red=finish('Bermellon','#f42e3c',.61),blue=finish('Contraste','#143671',.56),frame=finish('Cerco','#29253e'),
    rim=finish('Llantas',opt.rim,.45,.19),metal=finish('Aluminio','#a29aa1',.46,.41),rotor=finish('Discos','#514855',.71,.24),
    glass=finish('Cristal','#91a0b7',.4,.055),visor=finish('Visera','#22243e',.35),seat=finish('Asientos','#28223c',.86),
    lamp=finish('Faros','#fff7ba',.42,0,'#ffe974'),tail=finish('Pilotos','#a80723',.23,.16,'#ff674b'),amber=finish('Intermitente','#ff8f39',.52,0,'#b3490c')
  if(sil||rs||opt.shell){
    paint.roughness=.36;paint.metalness=.115
    rim.metalness=.37;rim.roughness=.38
    amber.color.set('#de6225')
    lamp.color.set('#e1f0ff');lamp.emissive.set('#daefff')
  }
  lamp.emissiveIntensity=1.01;tail.emissiveIntensity=.14
  const repeater=materials.FrenoAlto=tail.clone()
  repeater.name='FrenoAlto'
  tail.stopRepeater=repeater
  const wheels=[],lights=[],flaps=[],loose=[],stops=[]
  function mesh(name,g,m,p=body){
    const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;p.add(o);return o
  }
  function box(name,m,x,y,z,w,h,d,b=.019,p=body,rx=0,ry=0,rz=0){
    let g=b>0?new RoundedBoxGeometry(w,h,d,1,min(b,w*.48,h*.48,d*.48)):new T.BoxGeometry(w,h,d)
    if(!g.index)g=mergeVertices(g)
    const o=mesh(name,g,m,p);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o
  }
  function bar(name,m,a,b,d,p=body,n=12,d2=d){
    const v=new V(...a),w=new V(...b),g=new T.CylinderGeometry(d2,d,v.distanceTo(w),roadSilver?min(n,d<.05?6:14):n)
    const o=mesh(name,g,m,p)
    o.position.lerpVectors(v,w,.5);o.quaternion.setFromUnitVectors(new V(0,1,0),w.sub(v).normalize());return o
  }
  function pipe(name,m,path,d,p=body){
    const line=new T.CatmullRomCurve3(path.map(v=>new V(...v)))
    return mesh(name,new T.TubeGeometry(line,max(12,path.length*4),d,10,false),m,p)
  }
  function surface(name,m,U,W,fn,hint,p=body){
    const a=[],uv=[],ix=[]
    for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
      a.push(...fn(i/U,j/W));uv.push(i/U,j/W)
      if(!i||!j)continue
      let q=j*(U+1)+i
      ix.push(q-U-2,q-U-1,q, q-U-2,q,q-1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
    g.computeVertexNormals()
    if(hint){
      const norm=g.getAttribute('normal')
      let sign=0
      for(let i=0;i<norm.count;i++)sign+=norm.getX(i)*hint[0]+norm.getY(i)*hint[1]+norm.getZ(i)*hint[2]
      if(sign<0){g.setIndex(ix.reverse());g.computeVertexNormals()}
    }
    return mesh(name,g,m,p)
  }
  function panel(name,m,coords,p=body,side=1){
    const g=new T.BufferGeometry()
    const contour=coords.map(a=>new T.Vector2(a[0],a[1]))
    g.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3))
    const ix=T.ShapeUtils.triangulateShape(contour,[]).flat()
    g.setIndex(side<0?ix.reverse():ix);g.computeVertexNormals();return mesh(name,g,m,p)
  }
  function detachable(name,x,y,z){
    const g=group(body,name,x,y,z);loose.push(g);g.userData.breakable=true;return g
  }
  const rows=hulls[k],back=rows[0][0],nose=rows.at(-1)[0]
  const archAt=z=>opt.wideKit&&z<0?opt.rearArch:arch
  const bulge=z=>{
    const distance=abs(z-(z<0?rear:front))/archAt(z)
    const blend=clamp((1.46-distance)/.99)
    const reach=z<0?opt.rearAxle+opt.rearWidth/2:opt.axle+opt.width/2
    return (reach-.966)*blend*blend*(3-2*blend)
  }
  const width=opt.wideKit?z=>curve(rows,z,1)+bulge(z)*.43:rs?carreraWidth:opt.sculpted||opt.street?hybridRail(opt)[0]:z=>curve(rows,z,1)
  function top(z,t,unbroken=false){
    t=abs(t)
    if(beetle){
      const centre=curve(rows,z,2),edge=curve(rows,z,3)
      return centre+(edge-centre)*(.61*t*t+.39*t**6)
    }
    if(opt.id==='aichi'){
      const y=curve(rows,z,2),edge=curve(rows,z,3)
      const q=clamp((t-.36)/.47)
      return mix(y,edge,q*q*(3-2*q))-.022*t*t-.069*t**12
    }
    if(enduro){
      const centre=curve(rows,z,2),peak=curve(rows,z,3)
      const q=clamp((t-.302)/.481)
      const height=mix(centre,peak,q*q*(3-2*q))-.018*t*t-.069*t**11
      if(z<1.292)return height
      // Convex fender crown follows the transparent shield.
      const dz=z-1.715,dx=t*width(z)-.62+.13*dz
      const k=clamp((abs(dx)-.093)/.195),l=clamp((abs(dz)-.182)/.174)
      return mix(height,.625-.789*dz-.627*dz*dz-.61*dx*dx,(1-k*k*(3-2*k))*(1-l*l*(3-2*l)))
    }
    if(rs)return carreraShoulder(z,t)
    if(opt.street){const [,a,b]=hybridRail(opt);return streetHeight(opt,z,t,a(z),b(z))}
    if(opt.sculpted)return hybridHeight(opt,z,t)
    // A stamped landing for each retractable pair. Roll the crown into a
    // flatter shoulder under the complete pod, then blend out into the arch.
    // Both the hinged lid and the surrounding paint sample this same profile.
    if(opt.poster&&opt.popup&&!opt.covers){
      const wedge=opt.id==='cuneo'
      const start=wedge?1.011:1.30
      if(z>start){
        const smooth=k=>{const v=clamp(k);return v*v*(3-2*v)}
        const reach=smooth((z-start)/.37)*smooth((nose-z)/.22)
        const field=smooth((t-.21)/.244)*smooth((1-t)/.14)
        t=mix(t,(wedge?.59:.617)/width(z),reach*field*(wedge?.91:.79))
      }
    }
    const crown=mix(curve(rows,z,2),curve(rows,z,3),clamp((t-(road?.28:.4))/(road?.56:.46))**2*(3-2*clamp((t-(road?.28:.4))/(road?.56:.46))))
    const shape=u=>crown-(road?.047:.03)*u*u-(road?.095:truck?.052:.061)*pow(u,truck?15:10)
    // Raise the wing smoothly above the tyre opening, leaving the bonnet
    // centre low. In particular a roadster section must never fold backwards.
    const outer=curve(rows,z,3)-(road?.142:truck?.082:.091)
    const delta=sill(z)+(opt.wideKit?.092:road?.051:.038)-outer
    const weight=clamp((t-(road?.44:.48))/.51)
    const bed=truck?.126*clamp((-z-.43)/.42):0
    let height=shape(t)+bed+.5*(delta+sqrt(delta*delta+.0006))*weight*weight*(3-2*weight)
    if(opt.id==='miura'&&z>1.35){
      // A shallow socket rolls the crown of the wing into the seated lens.
      const dx=width(z)*t-.641,dz=z-1.744
      const edge=clamp((Math.hypot(dx/.139,dz/.196)-.76)/.94)
      const bowl=.653-.536*dz-.034*dx-.24*dx*dx
      return mix(bowl,height,edge*edge*(3-2*edge))
    }
    if(opt.homologation&&z>1.08){
      // Blend the fender into a raked headlamp seat. Control in metres so
      // a change of track or a tapered nose cannot shear the two projectors.
      const x=t*width(z)
      const ease=v=>{const k=clamp(v);return k*k*(3-2*k)}
      const [zc,xc,rake,cant,y0,a,b]=opt.seat
      const weight=ease((z-a)/.32)*ease((nose-z)/b)*ease((x-.12)/.35)*ease((1-t)/.138)
      const face=y0-rake*(z-zc)+cant*(x-xc)-.102*(x-xc)**2
      height=mix(height,face,weight)
    }
    if(opt.covers&&!unbroken&&z>1.61){
      const b=(z-2.024)/.256,a=(t*width(z)-.673+.053*b)/.148
      const q=clamp((1.16-Math.hypot(a,b))/.66)
      return height-.091*q*q*(3-2*q)
    }
    return height
  }
  function depth(z,t){
    if(rs)return carreraDepth(z,t)
    if(opt.tip){
      const l=clamp(1-(z<0?z-back:nose-z)/.78)
      // Round the plan taper back to zero derivative at the bumper.
      // On a narrow coupé this keeps the wing rail in front of the next row.
      if((opt.street==='ev'||opt.street==='coupe'||opt.street==='suv'||opt.id==='burbuja')&&z>0){const k=clamp((z-front-arch+.036)/(nose-front-arch+.036));return z-opt.tip[1]*t*t*k*k*(3-2*k)}
      return z+(z<0?1:-1)*opt.tip[z<0?0:1]*pow(abs(t),3.28)*l*l
    }
    const inset=opt.id==='miura'?.153:opt.square?.075:opt.round?.239:road?.193:truck?.107:.167
    const u=clamp(1-(abs(z<0?back:nose)-abs(z))/.55)
    return z+(z<0?1:-1)*inset*pow(abs(t),3.6)*u*u
  }
  const wheelDist=z=>min(abs(z-front),abs(z-rear))
  function sill(z){
    if(opt.formula)return base
    const cut=z<0?opt.rearArch??arch:arch,hub=z<0?opt.rearRadius??r:r
    let t=wheelDist(z)/cut
    let round=opt.id==='cuneo'?2.45:truck?4:rs||opt.shell&&!opt.raid?2.04:2.25
    let rise=clamp((1.047-t)/.052)
    return t>1.047?base:mix(base,hub+cut*pow(max(0,1-pow(t,round)),1/round),rise)
  }
  const shoulder=z=>top(z,1)
  function sidePt(z,y,s,d=0){
    if(beetle){
      const t=clamp((y-base)/(shoulder(z)-base))
      return [s*(width(z)+d+.018*sin(pi*t)-.026*(1-t)**2),y,depth(z,1)]
    }
    if(rs)return [s*(width(z)+carreraFlank(z,shoulder(z)-y)+d),y,depth(z,1)]
    const y0=sill(z),y1=shoulder(z),t=clamp((y-y0)/(y1-y0))
    const flare=clamp((archAt(z)+.17-wheelDist(z))/.22)
    const fender=(enduro?.004:opt.id==='aichi'?.009:truck?.117:opt.shell&&!opt.raid?.026:road?.05:.069)*flare*pow(1-t,1.6)
    const fade=clamp(min(nose-z,z-back)/.263)
    if(opt.street){
      const k=clamp(1-min(z-back,nose-z)/.381)**2,low=1-t
      const edge=width(z)+fade*(.038*sin(t*pi)-.022*low+fender)
      const roll=(opt.id==='b95'?.076:.055)*low**2-.015*sin(pi*low)
      return [s*(edge+d-roll*k),y,depth(z,1)-Math.sign(z)*k*.081*low**2]
    }
    if(opt.homologation||opt.sculpted){
      // The actual intake trough fades into the beltline and both wheel arches.
      const station=clamp((z-rear-(opt.rearArch+.059))/(front-rear-arch-opt.rearArch-.119))
      const drop=opt.channel??(opt.id==='jag'?.107:opt.id==='woking'?.064:opt.id==='stern'?.039:.052)
      const hollow=drop*pow(sin(pi*station),1.4)*Math.exp(-((t-(opt.id==='jag'?.382:.436))**2)/.045)
      const edge=width(z)+fade*(.027*sin(pi*t)-.015*(1-t)+fender-hollow)
      if(opt.sculpted){
        const end=z<0?back:nose
        const k=clamp(1-abs(z-end)/.39)**2,low=1-t
        return [s*(edge+d-k*(.06*low**2-.016*sin(pi*low))),y,depth(z,1)-Math.sign(z)*k*.067*low**2]
      }
      return [s*(edge+d),y,depth(z,1)]
    }
    if(enduro){
      const low=1-t,k=clamp(1-min(z-back,nose-z)/.41)**2
      const channel=clamp((z+.846)/.344)*clamp((.88-z)/.39)
      const recess=.053*channel*sin(pi*t)**2
      return [s*(width(z)+d+fade*(.012*sin(pi*t)+fender)-recess-(.031+.041*k)*low**3),y,depth(z,1)-Math.sign(z)*k*(z<0?.038*low**3:.092*low**2+.081*low**4)]
    }
    if(opt.id==='aichi'){
      const low=1-t,k=clamp(1-min(z-back,nose-z)/.543)**2
      return [s*(width(z)+d+fade*(.016*sin(pi*t)+fender)-.026*low**2-.035*k*low**3),y,depth(z,1)-Math.sign(z)*k*.071*low**2]
    }
    const edge=width(z)+fade*((.038+.035*road)*sin(t*pi)-.021*(1-t)+fender)
    return [s*(edge+d),y,depth(z,1)]
  }
  const lipHeight=opt.cladding??(truck?.103:road?.115:.111)
  const lipDepth=(z,t)=>{
    if(rs)return 0
    if(opt.wideKit){
      const d=wheelDist(z)/archAt(z)
      const reach=z<0?opt.rearAxle+opt.rearWidth/2:opt.axle+opt.width/2
      const envelope=clamp((1.16-d)/.117)
      const outer=reach+.026-.018*d*d
      const x=sidePt(z,sill(z),1)[0]
      return .001+envelope*max(.025,outer-x)*(1-t*t)*(.997+.10*sin(pi*t))
    }
    const amount=truck?.079:opt.shell?(opt.raid?.057:.021):road?.025:hf?.052:.043
    return (opt.sculpted||(opt.street&&opt.street!=='compact')?.0035:.001)+clamp((1.16-wheelDist(z)/archAt(z))/.119)*amount*(1-t*t)*(.7+.38*sin(pi*t))
  }
  const outside=(z,y,s,lift)=>{
    const v=clamp((y-sill(z))/max(.01,min(shoulder(z)-sill(z)-.01,lipHeight)))
    return sidePt(z,y,s,lift+lipDepth(z,v))
  }
  const stations=enduro?68:opt.id==='aichi'?72:beetle?76:roadSilver?53:98
  const zs=Array.from({length:stations+1},(_,i)=>mix(back,nose,i/stations))
  if(!beetle)for(const a of [front,rear])for(const s of [-1,1])for(const t of [.8,.88,.93,.96,.98,.99,.995,1,1.023,1.047,1.07,1.15])zs.push(a+s*t*(a===rear?opt.rearArch??arch:arch))
  zs.sort((a,b)=>a-b)
  if(opt.shell)for(let i=zs.length-1;i>0;i--)if(zs[i]-zs[i-1]<.00001)zs.splice(i,1)
  const at=(t)=>zs[Math.round(t*(zs.length-1))]
  const deckPt=(z,t,offset=0)=>[width(z)*t,top(z,t)+offset,depth(z,t)]
  function capAt(z,t,y,d=0){
    if(beetle){
      const low=clamp((top(z,t)-y)/(top(z,t)-base))
      return [(width(z)-.026*low**2+.018*sin(pi*low))*t,y,depth(z,t)+Math.sign(z)*(d-.027*low**2*(1-t*t))]
    }
    if(rs)return carreraCap(z,t,y,top(z,t),d)
    if(opt.id==='julia'){
      const dz=z<0?-.014*sin(pi*clamp((y-.25)/.392))+.044*sin(pi*clamp((y-.566)/(top(z,t)-.566))):
        -.021*clamp((.37-y)/.16)-.012*sin(pi*clamp((y-.53)/(top(z,t)-.53)))
      return [width(z)*t,y,depth(z,t)+Math.sign(z)*d+dz*(1-t*t)]
    }
    const low=clamp((top(z,t)-y)/(top(z,t)-base))
    if(opt.id==='nord'&&z<0){
      const rebate=.064*sin(pi*clamp((y-.441)/.345))*(1-t**6)
      return [width(z)*t,y,depth(z,t)-d+rebate+.038*low**3*(1-t*t)]
    }
    if(enduro){
      const inset=z<0?.038*low**3:(.092*low**2+.081*low**4)*(.27+.73*t**4)
      return [(width(z)-.072*low**3*t**4)*t,y,depth(z,t)+Math.sign(z)*(d-inset)]
    }
    if(opt.id==='aichi'){
      const roll=.026*low**2+.035*low**3
      const inset=.071*low**2+.046*low**4*(1-t*t)-.022*sin(pi*low)**2*(1-t**4)
      return [(width(z)-roll*t**4)*t,y,depth(z,t)+Math.sign(z)*(d-inset)]
    }
    if(opt.street){
      const round=opt.id==='b95',rear=z<0
      const roll=(round?.076:.055)*low**2-.015*sin(pi*low)
      const dip=rear?.022*sin(pi*low*1.432):.029*sin(pi*low)**2
      const depthLoss=.081*low**2*(.47+.53*t**2)+dip*(1-t*t)
      return [(width(z)-roll*t**4)*t,y,depth(z,t)+Math.sign(z)*(d-depthLoss)]
    }
    if(opt.sculpted){
      // A recessed middle section rolls into the painted edge without
      // disturbing the fender seam. Both the trim and the panel follow it.
      const edge=(1-t*t)**2
      const waist=(z<0?.051:opt.id==='tridente'?.063:.047)*sin(pi*low)**2
      const roll=.06*low**2-.016*sin(pi*low)
      const setback=edge*(waist+.021*low**3)+(1-edge)*.067*low**2
      return [(width(z)-roll*t**4)*t,y,depth(z,t)+Math.sign(z)*(d-setback)]
    }
    const cut=road?.106:.038
    return [width(z)*t,y,depth(z,t)+Math.sign(z)*(d-cut*low**3*(1-t*t))]
  }
  // Sample the undivided panel to keep reflections smooth across doors,
  // arches and the shoulder seam, independent of wheel-cut triangulation.
  function carreraNormals(mesh,zAt,side=0){
    const {uv,normal,position}=mesh.geometry.attributes
    const d=.0002
    const diff=(a,b)=>new V(a[0]-b[0],a[1]-b[1],a[2]-b[2])
    const roof=(z,t)=>diff(deckPt(z+d,t),deckPt(z-d,t))
      .cross(diff(deckPt(z,t+d),deckPt(z,t-d))).normalize()
    for(let i=0;i<normal.count;i++){
      const z=zAt(side?uv.getX(i):uv.getY(i))
      let n
      if(side){
        const y=position.getY(i),depth=shoulder(z)-y
        const down=diff(sidePt(z,y-d,side),sidePt(z,y-2*d,side))
        const along=diff(sidePt(z+d,y,side),sidePt(z-d,y,side))
        n=down.cross(along).normalize().multiplyScalar(side)
        if(depth<.05)n.lerp(roof(z,side),clamp(1-depth/.05)**2).normalize()
      }else n=roof(z,opt.sculpted?position.getX(i)/width(z):2*uv.getX(i)-1)
      normal.setXYZ(i,n.x,n.y,n.z)
    }
    return mesh
  }
  const capPt=(z,t,v,offset=0)=>capAt(z,t,mix(base,top(z,t),v),offset)
  const duotone=opt.id==='alsace16',division=zs.find(z=>z>-.83)
  const slice=(z0,z1,t0,t1,name='Cubierta')=>{
    if(duotone&&z0<division&&z1>division){slice(z0,division,t0,t1);return slice(division,z1,t0,t1)}
    if(opt.sculpted&&z1===nose){
      const seam=zs.find(z=>z>1.074)
      slice(z0,seam,t0,t1)
      return mesh(name,frontPanel(opt,service,deckPt,width,zs,seam,carreraNormals),paint)
    }
    let cuts=[z0,...zs.filter(z=>z>z0+.0001&&z<z1-.0001),z1]
    if(enduro)cuts=[...cuts.filter(z=>z<1.46),...Array.from({length:21},(_,i)=>1.465+.025*i),...cuts.filter(z=>z>1.977)]
    const start=typeof t0==='function'?t0:()=>t0,end=typeof t1==='function'?t1:()=>t1
    const panel=surface(name,duotone&&z1<=division?accent:paint,max(6,Math.ceil((rs?23:roadSilver?12:17)*(end(z0)-start(z0)))),cuts.length-1,(u,v)=>{
      const z=cuts[Math.round(v*(cuts.length-1))]
      return deckPt(z,mix(start(z),end(z),u))
    },[0,1,0])
    if(enduro)cutEnduroLamps(panel,cuts,deckPt,width)
    return rs||opt.poster?carreraNormals(panel,v=>cuts[Math.round(v*(cuts.length-1))]):panel
  }
  // Open cockpit / bed cut directly into the deck.
  const hole=opt.formula?[-.31,.444,.713]:opt.id==='cyber'?[-.939,.416,.723]:opt.id==='spyder'?[-.847,.449,.712]:opt.open?(opt.raid?[-.805,.51,.725]:[-.859,.221,.71]):opt.bed?[back+.128,-.682,.83]:road?[-.747,.369,.718]:truck?[back+.11,-.681,.876]:null
  const wellFloor=opt.formula?.371:opt.bed?.76:opt.open&&opt.raid?.637:truck?.884:.527
  if(hole){
    const [a,b,l]=hole
    const interior=z=>road?l-.201*(1-clamp((z-a)/.319))**2-.063*(1-clamp((b-z)/.147))**2:l
    slice(back,a,-1,1);slice(b,nose,-1,1)
    for(const s of sides){
      const inner=z=>s*interior(z)
      slice(a,b,s<0?-1:inner,s<0?inner:1)
      surface('Pared interior',road||opt.sculpted?voidM:paint,44,3,(u,v)=>{
        const z=mix(a,b,u),[x,y,zp]=deckPt(z,inner(z))
        return [x,mix(wellFloor+.008,y,v),zp]
      },[-s,0,0])
      if(road){
        const path=Array.from({length:14},(_,i)=>{
          const z=mix(a,b,i/13)
          return deckPt(z,inner(z),-.002)
        })
        pipe('Ribete de cabina',seat,path,.012)
      }
    }
    for(const z of [a,b])surface('Tabique',road||opt.sculpted?voidM:paint,28,3,(u,v)=>{
      const [x,y,d]=deckPt(z,(u*2-1)*interior(z))
      return [x,mix(wellFloor+.008,y,v),d]
    },[0,0,z<-.7?1:-1])
    box('Fondo',voidM,0,wellFloor,(a+b)/2,opt.formula?.539:opt.open?1.264:opt.bed?1.59:road?1.315:1.739,.05,b-a+.027,.01)
  }else slice(back,nose,-1,1)
  if(beetle)kaffaWings({deckPt,surface,paint,ink,frame,sidePt,shoulder,front,rear,base,service})
  else for(const s of [-1,1]){
    // Split the enamel on a shared rail so the second colour follows even
    // the tight vertical cuts of the arch without a floating painted sheet.
    const pieces=duotone?[[zs.slice(0,zs.indexOf(division)+1),accent],[zs.slice(zs.indexOf(division)),paint]]:[[zs,paint]]
    for(const [row,m] of pieces){
      const station=u=>row[Math.round(u*(row.length-1))]
      const flank=surface('Aleta envolvente',m,row.length-1,rs?13:roadSilver?7:10,(u,v)=>{
        const z=station(u)
        return sidePt(z,mix(sill(z),shoulder(z),rs?1-pow(1-v,1.57):v),s)
      },[s,0,0])
      if(rs||opt.poster)carreraNormals(flank,station,s)
    }
    if(opt.formula){
      // Exposed wheels. Close the narrow tub instead of enclosing the axles.
      surface('Quilla inferior',ink,zs.length-1,1,(u,v)=>{
        const z=at(u),[x,y,d]=sidePt(z,base,s)
        return [x*(1-v),y-.023*v,d]
      },[0,-1,0])
      continue
    }
    // Extend the wheel well all the way to the lower edge of the flare.
    // The lining and flare share one seam without a second overlapping lip.
    surface('Guardabarros interior',ink,zs.length-1,1,(u,v)=>{
      const z=at(u),reach=wheelDist(z)<1.169*archAt(z)?lipDepth(z,0):0
      const [x,y,d]=sidePt(z,sill(z),s,reach)
      return [mix(x,s*(opt.tubX??.604),v),y-(opt.street?.01:.022)*v,d]
    },[0,-1,0])
    if(rs||opt.poster){
      // The 992 has an inset inner tub. The tyre must never reveal the
      // opposite sill through the back of the wheel opening.
      for(const a of [front,rear]){
        const arc=a===front?arch:opt.rearArch
        surface('Paso interior',ink,24,1,(u,v)=>{
          const z=a+arc*1.05*(2*u-1)
          return [s*(opt.tubX??.59),mix(.126,sill(z)+.003,v),z]
        },[s,0,0])
      }
    }
    if(!road&&!rs){
      for(const a of [front,rear]){
        surface('Labio de aleta',duotone&&a<0?accent:paint,roadSilver?24:enduro?36:56,roadSilver?1:enduro?2:3,(u,v)=>{
          const ang=pi*u, z=a+(a===rear?opt.rearArch??arch:arch)*1.045*cos(ang),low=sill(z)
          return sidePt(z,mix(low,min(low+.032,shoulder(z)),v),s,.003+.006*(1-v))
        },[s,0,0])
      }
    }
  }
  for(const z of [back,nose])surface(z>0?'Morro':'Cola',duotone&&z<0?accent:paint,roadSilver?28:42,roadSilver?8:12,(u,v)=>capPt(z,u*2-1,v),[0,0,z])

  // Sculpted bolt-on arches share an exact lower seam with the wheel tub.
  // More overhang on the pickup, a soft flare on the roadster.
  if(!beetle&&!enduro&&opt.id!=='aichi'&&!rs&&!opt.formula)for(const s of sides)for(const a of [front,rear]){
    const arc=zs.filter(z=>abs(z-a)<1.169*(a===rear?opt.rearArch??arch:arch))
    const band=(u,v)=>{
      const z=arc[Math.round(u*(arc.length-1))],bottom=sill(z)
      const y=mix(bottom,min(shoulder(z)-.01,bottom+lipHeight),v)
      return sidePt(z,y,s,lipDepth(z,v))
    }
    surface('Ensanche',opt.cladding?frame:duotone&&a<0?accent:paint,arc.length-1,6,band,[s,0,0])
  }
  // Decals are fitted to the curved panels, including bonnet crown and fender flare.
  function strip(m,a,b,x0,x1,x2=x0,x3=x1,method=deckPt,lift=.006,hint=[0,1,0]){
    return surface('Librea',m,4,max(3,Math.ceil(abs(b-a)*23)),(u,v)=>method(mix(a,b,v),mix(mix(x0,x2,v),mix(x1,x3,v),u),lift),hint)
  }

  function face(name,m,x0,x1,bot,top0,z=nose,slant=.018,lift=.009,p=body){
    let surf=surface(name,m,16,4,(u,v)=>{
      const t=mix(x0,x1,u)+(1-u*2)*slant*v
      return capAt(z,t,mix(bot,top0,v)+.013*(1-abs(2*u-1)**6),lift)
    },[0,0,z],p)
    return surf
  }
  // All offsets are in metres along the local rear cap. The lenses follow
  // the same crown as the body so they stay seated through a three-quarter
  // turn. Position guides remain lit when the braking circuits go dark.
  const guide=finish('Posición','#f91636',.22,.15,'#ff153a')
  guide.emissiveIntensity=sil?.45:1.07
  const ruby=finish('Reflector','#650927',.24,.24)
  const rearward=[0,0,-1]
  const rearPt=(x,y,d)=>capAt(back,x/width(back),y,d)
  // Extrude the perimeter back into its carrier. Use the exact same edge
  // samples as the face so the narrow ends close even on the corner seam.
  function relief(name,m,n,h,point,hint,depth,seat,edge=frame){
    const face=surface(name,m,n,h,(u,v)=>point(u,v,depth),hint)
    const contour=[]
    for(let i=0;i<n;i++)contour.push([i/n,0])
    for(let i=0;i<h;i++)contour.push([1,i/h])
    for(let i=n;i>0;i--)contour.push([i/n,1])
    for(let i=h;i>0;i--)contour.push([0,i/h])
    surface('Canto óptico · '+name,edge,contour.length,1,(t,k)=>{
      const [u,v]=contour[Math.round(t*contour.length)%contour.length]
      return k?point(u,v,depth):point(.008+.984*u,.012+.976*v,seat)
    },null)
    return face
  }
  function rearBand(name,m,x0,x1,y,h,d,bend=0,n=12){
    const point=(u,v,lift)=>rearPt(mix(x0,x1,u),y+h*v+bend*sin(u*pi),lift)
    if(h>=.028&&d<.05)return relief(name,m,n,1,point,rearward,d,-.001)
    return surface(name,m,n,1,(u,v)=>point(u,v,d),rearward)
  }
  // Profile of a turned lens. The chrome surround, rubber lip, concentric
  // guides and stop lens are separate rings on one continuous section.
  function jewel(s,x,y,size,profile){
    const segments=size<.06?12:26
    for(let i=1;i<profile.length;i++){
      const [r0,d0]=profile[i-1],[r1,d1,m,name]=profile[i]
      const ring=surface(name,m,segments,1,(u,v)=>{
        const a=2*pi*u,r=mix(r0,r1,v)*size
        return rearPt(s*(x+cos(a)*r),y+sin(a)*r,mix(d0,d1,v))
      },rearward)
      // Keep only the valid triangle of each fan sector at the apex.
      if(r1===0){
        const g=ring.geometry,ix=g.index.array,tri=[]
        for(let j=0;j<ix.length;j+=3){
          if([ix[j],ix[j+1],ix[j+2]].filter(i=>i>segments).length===1)tri.push(ix[j],ix[j+1],ix[j+2])
        }
        g.setIndex(tri)
      }
    }
  }
  function classicLamp(s){
    const x=hf?.698:.582,y=hf?.677:.511,r=hf?.151:.119
    stops.push(rearPt(s*x,y,.088))
    jewel(s,x,y,r,[
      [1.09,.002],[1.027,.034,ink,'Junta estanca'],[.982,.052,hf?frame:metal,'Aro exterior'],
      [.896,.058,metal,'Bisel pulido'],[.823,.051,voidM,'Casquillo'],[.786,.068,ruby,'Tulipa'],
      [.593,.076,guide,'Corona de posición'],[.548,.066,ruby,'Canal'],
      [.486,.076,tail,'Freno circular'],[.388,.081,tail,'Óptica interior'],
      [.336,.081,ruby,'Estría del reflector'],[0,.09,tail,'Lente de freno']
    ])
    // A curved glint along the upper part of the glass, leaving the centre
    // clear for the much brighter brake filament.
    relief('Brillo de tulipa',white,10,1,(u,v,d)=>{
      const a=.73+1.64*u,radius=r*(.725+v*(.023+.033*sin(u*pi)))
      return rearPt(s*(x+cos(a)*radius),y+sin(a)*radius,d)
    },rearward,.074,.066,guide)
    if(hf){
      rearBand('Cerco de marcha atrás',ink,s*.569,s*.804,.439,.063,.022,.008)
      rearBand('Marcha atrás',white,s*.581,s*.668,.454,.03,.029,.004)
      rearBand('Indicador',amber,s*.682,s*.798,.454,.03,.029,.004)
    }else{
      jewel(s,.57,.308,.057,[[1.13,.002],[1.045,.038,metal,'Bisel inferior'],
        [.81,.049,metal,'Aro'],[.69,.05,ink,'Anillo'],[0,.063,amber,'Indicador']])
    }
  }
  // The corner column is shared by the rear and side sections. Each band
  // includes that column, even if its UV interval is asymmetric.
  function rearLamp(s){
    const inner=truck?.73:.483,lower=.594,upper=truck?1.102:.826
    const run=truck?.164:.235
    const corner=.66
    const glass=(u,v,d)=>{
      const inset=(truck?.022:.032)*clamp(1-min(u,1-u)*12)
      const y=mix(lower+inset,upper-inset,v)+(truck?.004:.036)*sin(pi*u*.915)
      if(u<=corner){
        const q=u/corner
        const point=capAt(back,s*mix(inner,1,q),y,d)
        point[0]+=s*d*q*q
        return point
      }
      const q=(u-corner)/(1-corner)
      const point=sidePt(back+run*q,y,s,d)
      point[2]-=d*(1-q)*(1-q)
      return point
    }
    const detail=(name,m,u0,u1,v0,v1,z,drift=0)=>{
      const splits=[u0,...[.083,corner,.917].filter(x=>x>u0&&x<u1),u1]
      const steps=[u0]
      for(let j=1;j<splits.length;j++){
        const a=splits[j-1],b=splits[j],count=Math.ceil((b-a)*16)
        for(let k=1;k<=count;k++)steps.push(mix(a,b,k/count))
      }
      const sample=(u,v,d)=>{
        const q=u*(steps.length-1),i=min(Math.floor(q),steps.length-2)
        const t=mix(steps[i],steps[i+1],q-i)
        return glass(t,mix(v0,v1,v)+drift*(t-u0)/(u1-u0),d)
      }
      if(z>.013&&v1-v0>.025){
        relief(name,m,steps.length-1,1,sample,[s,0,-1],z,z<=.02?.009:.016,m===tail||m===guide?ruby:ink)
      }else surface(name,m,steps.length-1,1,(u,v)=>sample(u,v,z),[s,0,-1])
    }
    stops.push(glass(.39,truck?.54:.5,.035))
    detail('Marco óptico',ink,0,1,0,1,.012)
    detail('Cristal ahumado',ruby,.021,.976,.054,.949,.019)
    for(const end of [0,1]){
      surface('Bisel envolvente',frame,18,1,(u,v)=>glass(u,end,mix(-.002,.013,v)),[0,end?1:-1,0])
      surface('Retorno del bisel',frame,1,3,(u,v)=>glass(end,v,mix(-.004,.013,u)),[s,0,-1])
    }
    if(truck){
      // Tall split stacks. The outside rail wraps towards the rear wheel.
      detail('Carril exterior',guide,.51,.687,.096,.91,.03)
      for(const v of [.096,.805])detail('Gancho de posición',guide,.079,.51,v,v+.105,.03)
      detail('Ventana',ink,.043,.478,.374,.612,.027)
      detail('Marcha atrás',white,.087,.423,.409,.489,.032)
      detail('Intermitente',amber,.087,.423,.507,.577,.032)
      for(const v of [.23,.641]){
        detail('Freno de caja',tail,.089,.461,v,v+.129,.032)
        detail('Freno lateral',tail,.716,.923,v-.034,v+.155,.026)
      }
      detail('Canto exterior',guide,.687,.931,.805,.91,.03)
      detail('Canto exterior',guide,.687,.931,.096,.201,.03)
    }else{
      // Two swept blades and three stop segments, with a dark centre.
      detail('Guía superior',guide,.043,.937,.774,.895,.029,-.053)
      detail('Guía inferior',guide,.058,.91,.123,.236,.029,.032)
      detail('Codo',guide,.548,.635,.257,.739,.029)
      detail('Nido',ink,.04,.291,.259,.712,.025)
      detail('Marcha atrás',white,.069,.269,.529,.636,.031)
      detail('Indicador',amber,.068,.207,.348,.419,.031)
      for(const x of [.308,.388,.468])detail('Freno de tres celdas',tail,x,x+.061,.287,.693,.03)
      detail('Freno lateral',tail,.668,.911,.332,.647,.026)
      detail('Filete del cristal',white,.163,.478,.835,.855,.032,-.017)
    }
  }
  // Rear window stop lamp is high enough to read over the wing from the
  // gameplay camera. Follow the glass instead of adding a floating box.
  function windowStop(){
    const w=beetle?.197:truck?.372:hf?.264:.355
    const strip=(name,m,x0,x1,y0,y1,d)=>relief(name,m,10,2,
      (u,v,lift)=>cabin.screen(0,mix(x0,x1,u),beetle?.852+.45*(mix(y0,y1,v)-.796):mix(y0,y1,v),lift),[0,1,-1],d,d<=.017?-.001:d-.007)
    stops.push(cabin.screen(0,0,.875,.03))
    strip('Carcasa de freno',ink,-w,w,.796,.963,.017)
    strip('Tercera luz',ruby,-w*.91,w*.91,.822,.935,.022)
    strip('Freno elevado',repeater,-w*.86,w*.86,.831,.921,.027)
    if(truck){
      for(const s of sides){
        strip('Luz de carga',white,s*w*.68,s*w*.85,.844,.91,.031)
        strip('Guía de ventanilla',frame,s*.31,s*.337,.14,.795,.016)
      }
    }
  }
  // Rolled panel edges, door gaps and trim use the section of the shell,
  // so all four rears still accept a personalised plate and tuned pipes.
  function seam(name,m,points,w=.012,d=.014){
    surface(name,m,points.length-1,1,(u,v)=>{
      const i=Math.round(u*(points.length-1))
      const [x,y]=points[i],[a,b]=points[max(0,i-1)],[c,e]=points[min(points.length-1,i+1)]
      const f=(v-.5)*w/Math.hypot(c-a,e-b)
      return rearPt(x+f*(e-b),y-f*(c-a),d)
    },rearward)
  }
  function badge(y){
    const z=back-.036
    box('Placa de equipo',ink,0,y,z+.004,.211,.079,.041,.012)
    for(let i=-1;i<=1;i++)box('Insignia',i===1?red:metal,.047*i,y,z-.022,.031,.057,.013,0,body,0,0,-.385)
  }
  function aeroBumper(){
    const high=hf?.304:.345
    const height=t=>high+.038*t*t+.058*clamp((abs(t)-.77)*5)-(hf?.096*(1-T.MathUtils.smoothstep(abs(t),.36,.63)):0)
    for(const [from,to,m,name] of [[.002,.041,frame,'Canto del paragolpes'],[.041,.049,paint,'Defensa moldeada'],[.049,.003,paint,'Hombro de defensa']]){
      surface(name,m,32,3,(u,v)=>{
        const t=u*2-1
        const dy=m===frame?-.044+.022*v:from===.041?-.022+.057*v:.035+.033*v
        return capAt(back,t,height(t)+dy,mix(from,to,v))
      },rearward)
    }
    for(const s of sides){
      const x=s*(hf?.735:.668)
      if(!hf){
        rearBand('Alojamiento de reflector',ink,x-s*.098,x+s*.098,high+.106,.047,.016,.008)
        rearBand('Reflector',red,x-s*.079,x+s*.079,high+.12,.018,.021,.007)
      }
      // Central diffuser fins stop short of the largest twin exhaust option.
      for(const x of [.096,.279]){
        const end=rearPt(x,.202,.014)[2]
        box('Aleta de difusor',frame,s*x,.213,end-.023,.029,.135,.151,.007,body,.173)
      }
    }
    rearBand('Borde del difusor',ink,-.354,.354,.152,.037,.047,0)
    if(!hf){
      badge(.754)
      rearBand('Corte de maletero',frame,-.402,.402,.627,.011,.018)
      rearBand('Tirador',ink,-.214,.214,.639,.031,.027,.01)
      rearBand('Labio de maletero',metal,-.199,.199,.653,.009,.031,.01)
      for(const s of sides){
        seam('Junta del portón',frame,[[.4*s,.631],[.388*s,.767],[.441*s,.862],[.492*s,.905]],.011)
        rearBand('Inserto inferior',ink,s*.365,s*.548,.462,.07,.014,.005)
        rearBand('Nervio',frame,s*.391,s*.532,.488,.012,.02,.005)
      }
    }else{
      rearBand('Labio de rejilla',metal,-.497,.497,.821,.012,.022,.009)
      for(const s of sides){
        rearBand('Marco trasero',ink,s*.486,s*.884,.496,.333,.008,.005)
        rearBand('Canto del marco',frame,s*.489,s*.878,.818,.012,.016,.004)
      }
      badge(.672)
    }
  }
  function boot(){
    // Sweeping lid seam and two real bumper overriders for the roadster.
    for(const s of sides){
      const edge=(u,v)=>deckPt(mix(back,-.916,u),s*(.557-.103*u+.041*sin(pi*u)+v*.012),.016)
      surface('Junta de capó',frame,28,1,edge,[0,1,0])
      seam('Junta de maletero',frame,[[.407*s,.66],[.399*s,.454],[.348*s,.307],[.279*s,.276],[0,.276]],.009,.024)
      const x=.424*s
      bar('Soporte de tope',ink,[x,.356,-1.794],[x,.356,-1.909],.046,body,12)
      box('Tope cromado',metal,x,.336,-1.911,.076,.285,.106,.03,body,.092)
      box('Goma de tope',ink,x,.342,-1.960,.044,.225,.027,.01,body,.092)
      const p=deckPt(-1.105,s*.38,.008)
      box('Bisagra',metal,...p,.045,.024,.158,.01,body,-.025)
    }
    const deckTrim=(name,m,w,z0,z1,h)=>relief(name,m,14,3,(u,v,d)=>
      deckPt(mix(z0,z1,v),mix(-w,w,u),d),[0,1,-1],h,h>.02?.016:-.001)
    stops.push(deckPt(-1.849,0,.027))
    deckTrim('Luz de carrera',ink,.185,-1.875,-1.813,.019)
    deckTrim('Freno de carrera',repeater,.161,-1.864,-1.824,.024)
    box('Cierre cromado',metal,0,.574,-1.915,.161,.032,.06,.014)
    rearBand('Línea de zaga',ink,-.329,.329,.197,.036,.017)
  }
  function tailgate(){
    for(const s of sides){
      seam('Junta de caja',ink,[[s*.693,1.166],[s*.693,.62],[s*.647,.565],[s*.358,.565],[0,.565]],.014,.024)
      rearBand('Embocadura',frame,s*.343,s*.632,.948,.044,.022,.003)
      rearBand('Canto',metal,s*.356,s*.61,.975,.01,.027,.003)
      box('Bisagra de portón',frame,s*.506,.572,back-.012,.171,.055,.054,.011)
      bar('Pasador',metal,[s*.448,.572,back-.044],[s*.562,.572,back-.044],.015)
      box('Zócalo de pisadera',frame,s*.64,.45,back-.126,.458,.095,.052,.018)
      for(const dx of [-1,0,1])box('Ranura de pisadera',ink,s*.64+dx*.116,.454,back-.153,.086,.034,.017,.005)
      box('Tapa de anclaje',ink,s*.321,.413,back-.121,.118,.129,.037,.009)
      pipe('Grillete',red,[[s*.287,.432,back-.149],[s*.287,.341,back-.188],[s*.357,.341,back-.188],[s*.357,.432,back-.149]],.018)
    }
    rearBand('Reborde del portón',frame,-.683,.683,1.138,.019,.022,.01)
    rearBand('Escalón de carga',metal,-.233,.233,.422,.034,.143)
  }
  function rearValance(){
    // A shallow recessed lower lip and rolled exhaust. Keep the silhouette,
    // wheelbase and external mounting points intact.
    const hem=hf?accent:ink
    surface('Faldón trasero',hem,32,5,(u,v)=>{
      const t=(u*2-1)*.959
      const topEdge=(hf?.252:.267)+.068*t**4
      return capAt(back,t,mix(base+.006,topEdge,v),.012+.012*sin(pi*v))
    },[0,0,-1])
    for(const side of hf?sides:[1]){
      const x=side*(hf?.478:.529),y=base+.074
      const outlet=capAt(back,x/width(back),y,.043)[2]
      bar('Embellecedor',rotor,[x,y,outlet+.09],[x,y,outlet-.069],.084,body,22,.079)
      bar('Embellecedor',metal,[x,y,outlet-.058],[x,y,outlet-.086],.081,body,22,.078)
      bar('Cola de escape',voidM,[x,y,outlet-.082],[x,y,outlet-.09],.063,body,22)
    }
  }

  function light(o,s,amplitude=1){
    o.userData.beam=amplitude;lights.push({o,s,amplitude});return o
  }
  function roundLight(p,x,y,z,rad,s=Math.sign(x),amplitude=1){
    bar('Cazoleta',metal,[x,y,z-.104],[x,y,z-.008],rad*1.16,p,28,rad*1.09)
    bar('Junta de goma',ink,[x,y,z-.014],[x,y,z+.002],rad*1.077,p,32)
    bar('Aro cromado',metal,[x,y,z+.001],[x,y,z+.009],rad*1.057,p,32)
    light(bar('Faro circular',lamp,[x,y,z-.009],[x,y,z+.012],rad,p,32),s,amplitude)
  }
  function scoop(m,z,y,w,d,h){
    const shape=(u,v,lift=0)=>{
      const t=2*u-1,point=z+(v-.5)*d
      const x=t*w*.5*(.886+v*.114)
      const surfaceY=y-(point-z)*.095
      return [x,surfaceY+h*(.051+.88*v**.72)-h*(.251+.378*v)*pow(abs(t),8)+lift,point]
    }
    surface('Toma de aire',m,20,7,shape,[0,1,0])
    for(const side of sides)surface('Base de toma',m,8,1,(u,v)=>{
      const p=shape(side>0?1:0,u);return [p[0],p[1]-.066*v,p[2]]
    },[side,0,0])
    const opening=(u,v,margin,dz)=>{
      const x=(2*u-1)*(1-.13*v)*margin
      const a=shape((x+1)/2,1)
      return [a[0],mix(y-d*.046-.007,a[1],v*margin),a[2]+dz]
    }
    surface('Labio',m,16,4,(u,v)=>opening(u,v,1,0),[0,0,1])
    surface('Boca',ink,16,4,(u,v)=>opening(u,v,.884,.003),[0,0,1])
    return shape
  }
  function mirror(s,x,y,z){
    const part=detachable('Retrovisor',s*x,y,z)
    bar('Soporte',paint,[-s*.088,-.041,-.023],[s*.094,.074,.034],.029,part)
    box('Carcasa',paint,s*.139,.089,.031,.192,.119,.099,.028,part,0,s*.42)
    box('Espejo',glass,s*.136,.089,-.016,.144,.078,.013,.006,part,0,s*.42)
  }


  // Triangulate vector liveries in panel coordinates, then conform the
  // triangles to the sheet metal. This also works for rear-facing arrows.
  function graphic(name,m,outline,fn,n=7,hint=[0,1,0],p=body){
    const pts=outline.map(([a,b])=>new T.Vector2(a,b))
    const xi=T.ShapeUtils.triangulateShape(pts,[])
    const vertices=[],uv=[],indices=[]
    for(const tri of xi){
      const [a,b,c]=tri.map(i=>outline[i])
      const row=[]
      for(let v=0;v<=n;v++){
        row[v]=vertices.length/3
        for(let u=0;u+v<=n;u++){
          const t=u/n,f=v/n,w=1-t-f
          const x=w*a[0]+t*b[0]+f*c[0],y=w*a[1]+t*b[1]+f*c[1]
          vertices.push(...fn(x,y));uv.push(x,y)
          if(v&&u){
            const i=row[v]+u,j=row[v-1]+u
            indices.push(j-1,j,i-1,i-1,j,i)
          }
        }
        if(v)indices.push(row[v-1]+n-v,row[v-1]+n-v+1,row[v]+n-v)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
    const normals=g.attributes.normal
    let sign=0
    for(let i=0;i<normals.count;i++)sign+=normals.getX(i)*hint[0]+normals.getY(i)*hint[1]+normals.getZ(i)*hint[2]
    if(sign<0){g.setIndex(indices.reverse());g.computeVertexNormals()}
    return mesh(name,g,m,p)
  }
  const dorsal=(m,s,list,d=.006,n=9)=>graphic('Pintura de capó',m,list,(z,t)=>deckPt(z,t*s,d),n)
  const lateral=(m,s,list,d=.012,n=8)=>graphic('Pintura lateral',m,list,(z,y)=>sidePt(z,y,s,d),n,[s,0,0])
  // Follow every longitudinal body station along the fender lip. A graphic
  // crossing the wheel arch must stop where the metal ends.
  function ribbon(m,s,a,b,lower,upper,offset=.012){
    const points=[a,...zs.filter(z=>z>a+.0001&&z<b-.0001),b]
    surface('Filete',m,points.length-1,5,(u,v)=>{
      const z=points[Math.round(u*(points.length-1))],t=(z-a)/(b-a)
      const floor=max(sill(z)+(truck?.092:.001),lower(t))
      const high=max(floor+.002,min(shoulder(z)-.002,upper(t)))
      return outside(z,mix(floor,high,v),s,offset)
    },[s,0,0])
  }
  function skin(name,m,fn,a,b,c,d,U=12,V=6,hint=[0,1,0],offset=.006,p=body){
    return surface(name,m,U,V,(u,v)=>fn(mix(a,b,u),mix(c,d,v),offset),hint,p)
  }

  // Lathed tyres and inset rims share the roll pivot. Steering is independent
  // of spin; the raised sidewall does not change contact height.
  function wheel(s,isFront){
    const r=isFront?opt.radius:opt.rearRadius??opt.radius
    const w=isFront?opt.width:opt.rearWidth??opt.width
    const pivot=group(root,(isFront?'Dirección ':'Mangueta ')+(s>0?'D':'I'),s*(isFront?opt.axle:opt.rearAxle??opt.axle),r,isFront?front:rear)
    const spin=group(pivot,'Rodadura')
    wheels.push({pivot,spin,s,front:isFront,radius:r,width:w})
    const knobby=truck||opt.raid
    const face=w*(rs&&!isFront?.472:.5),R=r*(opt.formula?.55:knobby?.546:enduro?.603:beetle?.611:opt.street==='classic'||opt.street==='europe'||opt.street==='american'?.628:opt.street==='ev'?.744:opt.street==='suv'?.728:road?.654:.692)
    const profile=knobby?[[.46,-.445],[.74,-.49],[.88,-.46],[.942,-.35],[.942,.35],[.88,.46],[.75,.49],[.54,.467]]:
      [[.52,-.43],[.77,-.49],[.904,-.48],[.984,-.354],[1,-.24],[1,.24],[.984,.354],[.9,.484],[.795,rs?.5:.505],[R/r,rs&&!isFront?.46:.486]]
    if(opt.street||enduro)wheels.at(-1).rimRadius=R
    function turned(label,m,points,n=32){
      const geo=new T.LatheGeometry(points.map(([rad,x])=>new T.Vector2(rad,x*s)),roadSilver?min(20,n):n)
      geo.rotateZ(-pi*.5)
      return mesh(label,geo,m,spin)
    }
    turned('Neumático',coal,profile.map(([rad,x])=>[rad*r,x*w]),knobby?28:32)
    const shaft=(label,m,x0,x1,rad,n=24,r2=rad)=>bar(label,m,[s*x0,0,0],[s*x1,0,0],rad,spin,n,r2)
    shaft('Campana',voidM,-face*.88,face*.39,R*1.033)
    shaft('Freno',rotor,face*.38,face*.444,R*.762)
    turned('Garganta',rim,[[R*.87,face*.38],[R*.887,face*.9],[R*.925,face*1.022],[R*1.028,face*1.025],[R*1.046,face*.89],[R*.994,face*.56]])
    if(knobby){
      shaft('Acero prensado',rim,face*.54,face*.82,R*.9,20,R*.784)
      for(let i=0;i<6;i++){
        const t=i*pi/3,dy=R*.656*cos(t),dz=R*.656*sin(t)
        bar('Aligerado',ink,[s*face*.793,dy,dz],[s*face*.837,dy,dz],R*.128,spin,10)
      }
      for(let i=0;i<22;i++){
        const t=2*pi*i/22
        const tread=r*.9375-(opt.id==='dune'?.0025:0)
        const o=box('Taco',coal,0,tread*cos(t),tread*sin(t),w*.932,.048,.083,0,spin,t)
        o.rotateY(.24*(i%2?1:-1))
      }
    }else{
      const count=opt.street==='classic'||opt.street==='europe'?0:opt.spokes??(evo||rs?10:hf?5:sil?6:8),mat=road?ink:rim
      for(let i=0;i<count;i++){
        const t=2*pi*i/count+.12+(rs||opt.pairs?(i%2?-.096:.096):0)
        const p=group(spin,'Radio');p.rotation.x=t
        if(enduro){
          surface('Radio fundido',mat,3,5,(u,v)=>{
            const a=2*u-1
            return [s*face*(.841-.181*sin(pi*v)+.086*v-.047*a*a),R*(.213+.699*v),R*a*(.187-.093*sin(pi*v))]
          },[s,0,0],p)
          continue
        }
        if(opt.street){streetSpoke(opt,surface,p,mat,s,face,R,i,ink);continue}
        if(opt.sculpted){hybridSpoke(opt,surface,p,mat,s,face,R,i);continue}
        if(opt.homologation){
          if(opt.id==='jag'){
            // Shallow dished aero disc with six real, open cooling slots.
            const angle=pi/count
            const sector=(u,v)=>{
              const a=(2*u-1)*angle
              const rr=(.695+.173*abs(2*u-1)**4)*v+.234*(1-v)
              return [s*face*(.954+.046*sin(pi*v)-.052*v*v),R*rr*cos(a),R*rr*sin(a)]
            }
            surface('Disco aerodinámico',mat,8,3,sector,[s,0,0],p)
            surface('Puente de ventilación',mat,3,1,(u,v)=>{
              const a=angle*(.786+.428*u),r=R*(.733+.197*v)
              return [s*face*(.913+.076*v),r*cos(a),r*sin(a)]
            },[s,0,0],p)
            surface('Borde de ventilación',metal,8,1,(u,v)=>{
              const [x,y,z]=sector(u,1);return [x-.014*v*s,y,z]
            },[s,1,0],p)
          }else{
            const five=opt.id==='woking',multi=opt.id==='stern'
            const point=(u,v,low=0)=>{
              const x=.922-.167*sin(pi*v)+.101*v-.087*low
              const wide=five?.234-.119*v+.033*cos(2*pi*v):multi?.055+.026*v:.059+.027*(1-v)
              const z=wide*(2*u-1)+(opt.id==='nord'?(i%2?1:-1)*.035*(1-v):0)
              return [s*(face*x+.009*(1-(2*u-1)**2)),R*mix(.184,.938,v),z*R]
            }
            surface('Radio cóncavo',mat,five?4:2,3,(u,v)=>point(u,v),[s,0,0],p)
            for(const j of [0,1])surface('Canto forjado',mat,3,1,(u,v)=>point(j,u,v),[0,0,j*2-1],p)
            if(five)surface('Bisel de radio',metal,1,3,(u,v)=>point(.04+.058*u,v,-.013),[s,0,0],p)
          }
          continue
        }
        if(opt.poster){
          if(opt.id==='cuneo'||opt.id==='miura'){
            // One perforated alloy sector around each real opening. The
            // inner returns show brake discs through the wheel, even in motion.
            const hole=opt.id==='cuneo'?.225:.153
            const ring=(u,v,h)=>{
              const a=u*pi*2,b=cos(a),c=sin(a)
              const nearY=.588+hole*b,nearZ=hole*c
              const rOut=Math.min(Math.abs(.34/(b||.00001)),Math.abs((pi/count)*.588/(c||.00001)))
              const radial=.588+b*rOut,phi=c*rOut/.588
              const y=mix(nearY,radial*cos(phi),v),z=mix(nearZ,radial*sin(phi),v)
              return [s*face*(.864+.096*v-.145*h-.056*b),R*y,R*z]
            }
            const span=pi/count,edge=span*.588,corner=Math.atan2(edge,.34)
            const stops=[0,corner,pi-corner,pi+corner,2*pi-corner,2*pi]
            const n=4
            const t=u=>{
              const j=Math.min(4,Math.floor(u*5))
              return mix(stops[j],stops[j+1],u*5-j)/(2*pi)
            }
            surface('Abertura de llanta',mat,5*n,2,(u,v)=>ring(t(u),v,0),[s,0,0],p)
            surface('Retorno de abertura',mat,5*n,1,(u,v)=>ring(t(u),0,v),[s,0,0],p)
          }else if(opt.id==='testa'){
            surface('Estrella fundida',rim,4,5,(u,v)=>{
              const a=2*u-1
              return [s*face*(.967-.126*v+.045*(1-abs(a))),R*(.155+.795*v),a*R*(.227-.145*v+.036*v**5)]
            },[s,0,0],p)
            box('Alma de radio',rim,s*face*.742,R*.55,0,.032,.727*R,.182*R,0,p)
          }else{
            surface('Álabe de turbina',rim,3,5,(u,v)=>{
              const angle=(u-.5)*.269+s*(v-.2)*.391,rad=R*(.188+.751*v)
              return [s*face*(.766+.192*u),rad*cos(angle),rad*sin(angle)]
            },[s,0,0],p)
          }
          continue
        }
        if(opt.id==='julia'){
          // Five concave teardrops sharing the barrel and centre hub.
          for(const hand of sides)surface('Lóbulo forjado',mat,10,3,(u,v)=>{
            const a=hand*(.077+u*.553),r=R*(.534+.263*cos(pi*u)+v*.102)
            const arc=.132*sin(pi*u)
            return [s*face*(.883+.13*v-.13*sin(pi*u)),r*cos(a),r*sin(a)+hand*R*arc]
          },[s,0,0],p)
          surface('Cuello de radio',mat,2,6,(u,v)=>[s*face*(.91-.067*v),R*(.187+.707*v),R*(2*u-1)*(.149-.095*sin(pi*v))],[s,0,0],p)
          continue
        }
        // Tapered spokes set back from the outside lip.
        const reach=R*.945,wide=R*(opt.id==='aichi'?.211:opt.shell?(.81/count):hf?.181:rs?.09:evo?.109:gt?.116:sil?.157:.163)
        surface('Radio fundido',mat,2,3,(u,v)=>{
          const x=sil||rs?face*(.794+.107*v*v):mix(face*.954,face*.8,v)+.009*(1-abs(u*2-1))
          return [s*x,mix(R*.154,reach,v),wide*(u*2-1)*mix(1.04,.74,v)]
        },[s,0,0],p)
        if(opt.shell&&count>=5&&count<=10){
          surface('Arista',metal,1,6,(u,v)=>[s*(mix(face*.954,face*.8,v)+.0085),mix(R*.257,reach,v),wide*(u*.19-.91)*mix(1.04,.74,v)],[s,0,0],p)
        }
        if(!evo)box('Nervio',mat,s*face*.713,R*.554,0,.032,R*.735,wide*1.36,0,p)
      }
    }
    if(beetle||opt.street==='classic'||opt.street==='europe')vintageWheel(opt,turned,bar,spin,s,face,R,r,metal,white,rim)
    shaft('Buje',road?metal:rim,face*.72,face*(road?1.13:1.028),R*(truck?.409:evo?.25:.288),16)
    if(rs||opt.shell){
      box('Pinza de serie',red,s*face*(opt.id==='burbuja'?.639:.537),.037,(isFront?-1:1)*R*.63,.022,.155,.059,.011,pivot,-.19*(isFront?-1:1))
      if(opt.id==='zeta-c'||opt.id==='suzuka')turned('Labio diamantado',red,[[R*.95,face*1.036],[R*1.014,face*1.036]])
      else if(opt.street)turned('Labio diamantado',metal,[[R*.955,face*1.043],[R*.979,face*1.043]])
      else turned('Labio diamantado',metal,[[R*.955,face*1.032],[R*.979,face*1.032]])
      if(!beetle&&opt.id!=='burbuja'){
        shaft('Tapón',ink,face*1.01,face*1.043,R*.113,16)
        shaft('Centro de llanta',amber,face*1.04,face*1.055,R*.064,12)
      }
    }
    if(sil){
      if(opt.wideKit&&!isFront){
        turned('Aro pulido',metal,[[R*.841,face*.604],[R*.856,face*.912],[R*.91,face*1.029],[R*.98,face*1.034],[R*.995,face*1.018]])
      }
      shaft('Tapón',ink,face*1.01,face*1.043,R*.113,16)
      shaft('Centro de bronce',rim,face*1.04,face*1.055,R*.072,12)
    }
    if(road)for(let i=0;i<3;i++){
      const t=i*2*pi/3-.19
      bar('Mariposa',metal,[s*face*1.04,0,0],[s*face*1.06,R*.588*cos(t),R*.588*sin(t)],R*.099,spin,6,R*.118)
    }
    if(enduro){
      for(let j=0;j<3;j++){
        const a=j*2*pi/3
        bar('Palomilla',metal,[s*face*1.056,0,0],[s*face*1.095,R*.392*cos(a),R*.392*sin(a)],.015,spin,7,.009)
      }
    }else if(evo||hf||gt||sil||rs||opt.shell)for(let i=0;i<5;i++){
      const t=i*2*pi/5,dy=R*.178*cos(t),dz=R*.178*sin(t)
      bar('Tuerca',gt||sil||rs?metal:evo?rotor:ink,[s*face,dy,dz],[s*face*1.052,dy,dz],R*(sil?.044:.036),spin,6)
    }
    // Deep rear dish. Move the entire spoke and fastener set together,
    // leaving the brake disc and tyre bead in their original seats.
    if(opt.wideKit&&!isFront){
      for(const o of spin.children){
        if(['Radio','Buje','Tuerca','Tapón','Centro de bronce'].includes(o.name))o.position.x-=s*face*.241
      }
    }
  }
  for(const s of sides)for(const isFront of [false,true])wheel(s,isFront)


  // The four roof corners are common to screen, side glass and roof. A
  // continuous shoulder hides all seams, including the HF wraparound visor.
  function greenhouse(){
    const cfg=opt.cabin?opt.cabin:sil?silviaCabin:gt?stingrayCabin:evo?{
      low:[-1.444,.923,.788],high:[-.996,.346,.686],
      frontBend:[.073,.064],rearBend:[.117,.07],bow:.036,roof:.071,
    }:hf?{
      low:[-1.171,.793,.792],high:[-.482,.306,.629],
      frontBend:[.412,.223],rearBend:[.082,.03],bow:.029,roof:.04,
    }:{
      low:[-.642,1.02,.858],high:[-.572,.552,.765],
      frontBend:[.083,.068],rearBend:[.018,.024],bow:.019,roof:.046,
    }
    const {low,high,frontBend,rearBend,bow,roof}=cfg
    const span=(t,upper)=>{
      const e=upper?1:0,q=upper?high:low
      return [q[0]+t*t*rearBend[e],q[1]-t*t*frontBend[e]]
    }
    const roofY=(t,v)=>opt.h-roof*pow(abs(t),opt.round?3:5)-
      (opt.homologation||opt.sculpted||opt.street?opt.arc*(2*v-1)**2:opt.id==='julia'?.064*(2*v-1)**2+.014*(1-v)**3:(opt.id==='miura'?.059:enduro?.046:opt.round?.095:opt.square?.025:.044)*pow(2*v-1,opt.round?2:4))
    const crown=(t,v,d=0)=>{
      const [a,b]=span(t,true)
      return [high[2]*t,roofY(t,v)+d,mix(a,b,v)]
    }
    const screen=(i,t,v,d=0)=>{
      const a=span(t,false)[i],b=span(t,true)[i]
      const h=top(a,low[2]*t/width(a))-.027
      return [
        (mix(low[2],high[2],v)+.018*sin(pi*v))*t,
        mix(h,roofY(t,i),v)+bow*.61*sin(pi*v)+d*.45,
        mix(a,b,v)+(i?1:-1)*(bow*sin(pi*v)+d),
      ]
    }
    const side=(s,u,v,d=0)=>{
      const a=screen(0,s,v),b=screen(1,s,v)
      const [z0,z1]=span(1,false),z=mix(z0,z1,u)
      const y0=top(z,low[2]/width(z))-.029
      const y=mix(y0,roofY(1,u),v)+bow*.61*sin(pi*v)
      return [a[0]+s*(sin(pi*u)*.027+d),y,mix(a[2],b[2],u)]
    }
    const wf=(u,v,d)=>screen(1,u,v,d),wr=(u,v,d)=>screen(0,u,v,d)
    skin('Techo',opt.id==='belle-57'?accent:opt.blackTop?ink:hf?red:paint,crown,-1,1,0,1,28,18,[0,1,0],0)
    for(const [i,fn] of [[1,wf],[0,wr]]){
      const hint=[0,1,i?1:-1]
      skin('Marco frontal',opt.sculpted&&opt.id!=='zen'&&i?ink:i&&hf?accent:paint,fn,-1,1,0,1,28,12,hint,0)
      if(!i&&opt.sculpted&&opt.id!=='zen'){
        const p1=opt.id==='p1'
        const rearWindow=(t,v,d)=>fn(t*(p1?.64+.31*v:.59+.286*v),v,d)
        skin('Junta de la cubierta',ink,rearWindow,-1,1,.046,.988,22,10,hint,.007)
        skin('Cristal del motor',visor,rearWindow,-.95,.95,.093,.94,22,11,hint,.014)
        skin('Luneta',glass,rearWindow,-.93,.93,p1?.708:.749,.943,20,3,hint,.022)
        continue
      }
      if(enduro&&!i){
        skin('Junta',frame,fn,-.673,.673,.069,.962,24,9,hint,.007)
        skin('Luneta',glass,fn,-.637,.637,.115,.914,24,9,hint,.014)
        continue
      }
      if(beetle){
        const inset=(u,v,d)=>{
          const edge=abs(u)**10*(2*v-1)**6
          return fn(u*(i?.911:.735)*(1-.041*edge),(i?.099+.789*v:.289+.577*v)-.054*(2*v-1)*edge,d)
        }
        skin('Junta',frame,inset,-1,1,0,1,26,10,hint,.007)
        skin(i?'Parabrisas':'Luneta',glass,inset,-.965,.965,.042,i?.816:.958,26,10,hint,.014)
        if(i)skin('Banda solar',visor,inset,-.965,.965,.816,.958,26,3,hint,.014)
        continue
      }
      const edge=i?(hf?.981:.973):.917
      skin('Junta',frame,fn,-edge,edge,.082,.975,26,10,hint,opt.id==='neyo'?.006:.004)
      const inset=edge-.038
      skin(i?'Parabrisas':'Luneta',glass,fn,-inset,inset,.132,i?.676:.917,26,10,hint,opt.id==='neyo'?.012:.009)
      if(i)skin('Banda solar',visor,fn,-inset,inset,.676,.975,26,5,hint,opt.id==='neyo'?.012:.009)
    }
    for(const s of sides){
      const flank=(u,v,d)=>side(s,u,v,d)
      skin('Montantes',opt.id==='p1'?ink:hf?accent:paint,flank,0,1,0,1,22,12,[s,0,0],0)
      // Coordinates are fractions of the panel, not Cartesian points: curved
      // quarter-light corners remain tucked under the rolled gutter.
      function pane(m,shape,d){
        graphic('Ventanilla',m,shape,(u,v)=>flank(u,v,d),7,[s,0,0])
      }
      if(enduro){
        pane(frame,[[.217,.139],[.275,.834],[.339,.946],[.786,.937],[.958,.254],[.961,.104],[.635,.086]],.009)
        pane(glass,[[.245,.179],[.297,.796],[.346,.884],[.779,.876],[.924,.267],[.932,.155],[.614,.144]],.017)
        for(const v of [.244,.678])surface('Marco de corredera',frame,12,1,(u,t)=>flank(.367+.324*u,v+.019*t,.021),[s,0,0])
        for(const u of [.367,.678])surface('Cierre de corredera',frame,1,7,(t,v)=>flank(u+.012*t,.245+.45*v,.021),[s,0,0])
      }else if(beetle)kaffaWindows({pane,surface,flank,frame,glass,metal,paint,s})
      else if(opt.street)streetGlass(opt,pane,frame,glass,surface,flank,s,accent)
      else if(opt.id==='julia'){
        // The quarter-light sweeps up to meet the descending C pillar.
        pane(frame,[[.077,.268],[.117,.548],[.197,.796],[.299,.939],[.82,.944],[.925,.841],[.988,.097],[.344,.139],[.138,.209]],.008)
        pane(glass,[[.109,.304],[.139,.528],[.205,.732],[.229,.751],[.208,.279]],.016)
        pane(glass,[[.224,.273],[.246,.779],[.317,.877],[.46,.876],[.445,.198],[.307,.234]],.016)
        pane(glass,[[.478,.19],[.491,.873],[.818,.866],[.892,.786],[.948,.165]],.017)
      }else if(opt.id==='vier'){
        pane(frame,[[0.063,0.211],[0.113,0.416],[0.224,0.815],[0.325,0.937],[0.862,0.933],[0.965,0.157],[0.118,0.167]],.008)
        pane(glass,[[0.104,0.232],[0.176,0.427],[0.161,0.461],[0.238,0.722],[0.302,0.834],[0.412,0.855],[0.386,0.238]],.16e-1)
        pane(glass,[[0.418,0.216],[0.447,0.858],[0.839,0.844],[0.904,0.663],[0.933,0.208]],.17e-1)
      }else if(opt.id==='hakone'){
        pane(frame,[[0.121,0.179],[0.123,0.617],[0.204,0.929],[0.906,0.94],[0.978,0.121]],.008)
        pane(glass,[[0.164,0.237],[0.168,0.522],[0.232,0.861],[0.396,0.868],[0.386,0.224]],.16e-1)
        pane(glass,[[0.417,0.22],[0.429,0.866],[0.872,0.867],[0.943,0.192]],.17e-1)
      }else if(opt.id==='aichi'){
        pane(frame,[[.094,.254],[.139,.463],[.251,.805],[.332,.902],[.51,.946],[.806,.918],[.892,.735],[.963,.107],[.474,.136],[.126,.196]],.008)
        pane(glass,[[.129,.264],[.174,.482],[.265,.742],[.323,.83],[.322,.208],[.153,.234]],.016)
        pane(glass,[[.357,.204],[.361,.85],[.506,.889],[.789,.867],[.861,.729],[.927,.169],[.566,.185]],.017)
      }else if(opt.id==='rotor'){
        pane(frame,[[0.091,0.313],[0.226,0.775],[0.301,0.924],[0.846,0.924],[0.971,0.123],[0.314,0.16]],.008)
        pane(glass,[[0.181,0.371],[0.245,0.717],[0.282,0.785],[0.273,0.262]],.16e-1)
        pane(glass,[[0.319,0.238],[0.336,0.845],[0.809,0.856],[0.928,0.211]],.17e-1)
      }else if(opt.id==='mustang'){
        pane(frame,[[0.312,0.201],[0.317,0.928],[0.894,0.924],[0.969,0.161]],.008)
        pane(glass,[[0.345,0.25],[0.358,0.868],[0.804,0.858],[0.829,0.222]],.16e-1)
        pane(glass,[[0.855,0.229],[0.835,0.832],[0.877,0.78],[0.94,0.213]],.17e-1)
      }else if(opt.id==='dune'){
        pane(frame,[[0.103,0.257],[0.136,0.471],[0.252,0.844],[0.346,0.942],[0.891,0.907],[0.964,0.123]],.008)
        pane(glass,[[0.155,0.309],[0.194,0.502],[0.297,0.812],[0.415,0.863],[0.376,0.248]],.16e-1)
        pane(glass,[[0.406,0.239],[0.446,0.856],[0.84,0.846],[0.919,0.207]],.17e-1)
      }else if(opt.id==='trailmaster'){
        pane(frame,[[0.042,0.119],[0.044,0.897],[0.946,0.892],[0.945,0.106]],.008)
        pane(glass,[[0.067,0.177],[0.068,0.846],[0.413,0.843],[0.415,0.163]],.16e-1)
        pane(glass,[[0.481,0.16],[0.484,0.839],[0.91,0.836],[0.914,0.157]],.17e-1)
      }else if(opt.id==='borough'){
        pane(frame,[[0.046,0.11],[0.053,0.866],[0.101,0.914],[0.884,0.911],[0.957,0.126]],.008)
        pane(glass,[[0.081,0.169],[0.079,0.748],[0.12,0.859],[0.449,0.854],[0.444,0.171]],.16e-1)
        pane(glass,[[0.488,0.169],[0.489,0.853],[0.819,0.854],[0.817,0.168]],.17e-1)
        pane(glass,[[0.837,0.164],[0.845,0.845],[0.889,0.719],[0.922,0.172]],.18e-1)
      }else if(opt.id==='hachiro'){
        pane(frame,[[0.057,0.162],[0.269,0.918],[0.887,0.937],[0.964,0.106]],.008)
        pane(glass,[[0.104,0.219],[0.286,0.848],[0.411,0.862],[0.383,0.216]],.16e-1)
        pane(glass,[[0.42,0.212],[0.44,0.87],[0.847,0.873],[0.911,0.184]],.17e-1)
      }else if(opt.id==='volt'){
        pane(frame,[[0.059,0.241],[0.107,0.524],[0.286,0.91],[0.807,0.953],[0.948,0.212],[0.422,0.138]],.008)
        pane(glass,[[0.128,0.29],[0.196,0.543],[0.288,0.745],[0.298,0.226]],.16e-1)
        pane(glass,[[0.324,0.216],[0.332,0.86],[0.782,0.863],[0.907,0.256],[0.465,0.194]],.17e-1)
      }else if(opt.sculpted){
        hybridGlass(opt,pane,frame,glass,surface,flank,s)
      }else if(opt.homologation){
        const orange=opt.id==='woking',long=opt.id==='jag',et=opt.id==='stern'
        const post=orange?.32:et?.386:long?.274:.292
        const a=long?.087:orange?.143:et?.161:.206
        const lower=long?.159:.103
        pane(frame,[[a,lower+.099],[a+.006,.409],[a+.054,.711],[a+.147,.899],[.67,.967],[.872,.909],[.953,.677],[.984,.096],[.59,.107],[.368,.123]],.009)
        pane(glass,[[post+.02,.174],[post+.031,.876],[.66,.909],[.852,.864],[.926,.644],[.949,.155],[.621,.164]],.016)
        if(!long)pane(glass,[[a+.022,lower+.15],[a+.033,.46],[a+.077,.679],[post+.002,.822],[post-.016,.185]],.017)
        else pane(glass,[[.117,.292],[.132,.514],[.182,.699],[.26,.827],[.257,.203]],.016)
        if(orange){
          pane(ink,[[.424,.191],[.447,.211],[.413,.586],[.938,.528],[.936,.557],[.396,.625]],.02)
          for(let j=0;j<4;j++){
            const u=.197+j*.025
            pane(ink,[[u,.539],[u+.013,.532],[u+.017,.611],[u+.004,.62]],.021)
          }
        }
        if(opt.id==='nord')for(let i=0;i<5;i++){
          const u=.124+i*.031
          pane(ink,[[u,.235],[u+.021,.234],[u+.059,.42+i*.091],[u+.034,.439+i*.091]],.021)
        }
      }else if(opt.poster){
        if(opt.id==='miura'){
          pane(frame,[[.195,.129],[.185,.43],[.241,.79],[.308,.915],[.842,.925],[.944,.74],[.973,.153],[.53,.105]],.009)
          pane(glass,[[.219,.17],[.222,.413],[.267,.731],[.325,.86],[.833,.87],[.91,.708],[.944,.197],[.556,.151]],.017)
          for(let i=0;i<6;i++){
            const v=.156+i*.117,a=.17+.063*v*v
            pane(ink,[[a-.081,v+.021],[a,v],[a+.002,v+.094]],.019)
          }
        }else if(opt.id==='cuneo'){
          pane(frame,[[.023,.13],[.05,.914],[.926,.963],[.989,.134]],.008)
          pane(glass,[[.05,.174],[.08,.845],[.788,.876],[.711,.531],[.161,.512]],.015)
          pane(glass,[[.167,.184],[.157,.465],[.712,.489],[.689,.174]],.016)
          pane(glass,[[.727,.181],[.828,.893],[.886,.895],[.942,.18]],.016)
        }else if(opt.id==='testa'){
          pane(frame,[[.01,.165],[.063,.901],[.896,.93],[.944,.857],[.99,.104]],.008)
          pane(glass,[[.044,.203],[.092,.84],[.219,.836],[.266,.193]],.015)
          pane(glass,[[.302,.197],[.26,.845],[.876,.876],[.907,.807],[.959,.162]],.016)
        }else{
          pane(frame,[[.172,.145],[.106,.937],[.904,.949],[.986,.106]],.008)
          pane(glass,[[.208,.449],[.172,.855],[.849,.876],[.943,.426]],.016)
          pane(visor,[[.222,.19],[.211,.395],[.92,.372],[.948,.167]],.016)
          pane(glass,[[.424,.206],[.401,.364],[.843,.349],[.85,.194]],.021)
        }
      }else if(opt.shell){
        const left=opt.square?.047:opt.round?.127:.081
        const a=opt.square?.072:opt.round?.248:.183
        pane(frame,[[left,.143],[left,.53],[a,.942],[.921,.942],[.983,.116]],.007)
        if(opt.round){
          const col=opt.doors?.49:.336
          pane(glass,[[.163,.27],[.197,.493],[.263,.754],[.308,.846],[col,.851],[col-.016,.228]],.016)
          pane(glass,[[col+.023,.222],[col+.04,.847],[.859,.851],[.907,.754],[.941,.167]],.017)
        }else if(opt.id==='titan'||opt.bed){
          pane(glass,[[left+.027,.199],[a+.023,.883],[.893,.883],[.941,.161]],.016)
        }else{
          const q=opt.doors?.505:opt.square?.36:.337
          pane(glass,[[left+.029,.201],[left+.029,.498],[a+.013,.87],[q,.87],[q-.023,.19]],.015)
          pane(glass,[[q+.021,.187],[q+.05,.87],[.894,.87],[.94,.167]],.015)
        }
      }else if(sil){
        pane(frame,[[.104,.25],[.161,.566],[.237,.807],[.329,.933],[.901,.933],[.989,.129],[.438,.146]],.009)
        pane(glass,[[.154,.285],[.203,.542],[.27,.766],[.348,.858],[.371,.86],[.384,.216]],.017)
        pane(glass,[[.419,.208],[.428,.869],[.871,.861],[.952,.191]],.017)
      }else if(gt){
        pane(frame,[[.22,.21],[.247,.51],[.31,.79],[.424,.934],[.933,.935],[.984,.114],[.418,.144]],.009)
        pane(visor,[[.25,.241],[.276,.496],[.34,.754],[.413,.825],[.418,.214]],.016)
        pane(glass,[[.455,.211],[.454,.863],[.903,.872],[.951,.18]],.016)
      }else if(hf){
        pane(frame,[[.263,.159],[.213,.266],[.23,.561],[.292,.898],[.401,.955],[.98,.959],[.973,.123],[.403,.112]],.008)
        pane(glass,[[.29,.205],[.25,.302],[.267,.538],[.322,.845],[.408,.9],[.949,.904],[.942,.183],[.416,.168]],.016)
      }else if(evo){
        pane(frame,[[.007,.136],[.024,.443],[.065,.747],[.132,.875],[.241,.936],[.903,.946],[.973,.857],[.991,.09]],.009)
        pane(glass,[[.064,.19],[.08,.464],[.115,.696],[.185,.827],[.25,.866],[.513,.874],[.489,.176]],.016)
        pane(glass,[[.555,.176],[.583,.877],[.893,.877],[.935,.817],[.942,.148]],.016)
      }else{
        pane(glass,[[.071,.19],[.085,.883],[.292,.889],[.314,.177]],.012)
        pane(frame,[[.368,.11],[.359,.95],[.925,.955],[.972,.875],[.963,.112]],.009)
        pane(glass,[[.412,.175],[.401,.894],[.898,.899],[.927,.848],[.917,.175]],.017)
      }
    }
    return {crown,screen,side,sill:t=>screen(1,t,0),windows:{
      front:screen(1,0,0),rear:screen(0,0,0),
      left:side(1,.5,.5),right:side(-1,.5,.5)
    }}
  }

  const cabin=road||opt.open?null:rs?carreraCabin({surface,paint,frame,glass,visor}):greenhouse()
  function roofPaint(m,s,outline,offset=.008,segments=8){
    return graphic('Pintura de techo',m,outline,(v,t)=>cabin.crown(t*s,v,offset),segments)
  }

  function evoRally(){
    // Two-piece lightning strikes. The fine cream edge remains a continuous
    // line between the side sill, shoulder and rear quarter.
    for(const s of sides){
      dorsal(white,s,[[1.975,.426],[1.347,.568],[1.365,.472],[.884,.628],[.877,.382],[1.436,.29],[1.416,.406]])
      roofPaint(white,s,[[1,.535],[1,.766],[.627,.742],[.645,.62],[.109,.772],[.68,.298],[.556,.506]])
      roofPaint(accent,s,[[.614,.775],[.094,.789],[.334,.879],[.195,.992],[.566,.892],[.402,.812]],.012)
      lateral(white,s,[[.732,.373],[.734,.629],[.657,.72],[.441,.777],[-.601,.931],[.381,.506]],.015,12)
      // The trailing flash turns up over the rear wheel rather than
      // running across the hollow arch.
      ribbon(white,s,-1.697,-.461,t=>.918-.286*t,t=>.92-.079*t,.012)
      lateral(white,s,[[-.586,.813],[-.19,.535],[-.553,.627],[-.494,.48],[-.689,.704]],.02)
      lateral(accent,s,[[.732,.382],[.667,.474],[-.675,.921],[-.153,.559],[-.534,.607],[.393,.166],[.72,.18],[.724,.222],[.346,.401]],.028,15)
      lateral(white,s,[[.347,.157],[-.086,.155],[-.534,.558],[.059,.3]],.018,11)
      // Downturned sill and a painted return under the lower tip.
      const rocker=(z,y,d)=>sidePt(z,y,s,d+.049*(1-clamp((y-.152)/.111)))
      skin('Faldón',paint,rocker,-.727,.726,.143,.267,30,4,[s,0,0],.001)
      skin('Retorno',accent,rocker,.413,.717,.151,.224,5,3,[s,0,0],.006)
      skin('Retorno',white,rocker,-.087,.239,.151,.237,5,3,[s,0,0],.007)
      // Lower front light wraps back onto the corner.
      // The lens is inset under the shoulder, with a rising outside edge.
      graphic('Junta óptica',frame,[[.446,.518],[.462,.677],[.765,.721],[.929,.711],[.967,.636],[.941,.505],[.874,.45],[.536,.473]],
        (x,y)=>capAt(nose,s*x,y,.008),3,[0,0,1])
      const optic=graphic('Óptica',lamp,[[.462,.521],[.475,.668],[.765,.707],[.924,.698],[.954,.634],[.928,.508],[.871,.465],[.542,.485]],
        (x,y)=>capAt(nose,s*x,y,.014),6,[0,0,1])
      light(optic,s)
      face('Toma de freno',ink,s*.643,s*.876,.231,.375,nose,.025*s)
      mirror(s,.837,1.049,.688)
      rearLamp(s)
    }
    scoop(paint,1.236,.936,.568,.339,.107)
    if(!accessory)scoop(paint,.133,1.508,.341,.339,.085)
    face('Parrilla',ink,-.402,.402,.494,.666,nose,.036)
    face('Boca inferior',ink,-.446,.446,.191,.398,nose,.021)
    face('Matrícula',frame,-.267,.267,.442,.574,back,.005)
    rearValance()
    // Splitter moulded in plan, following the swept bumper.
    surface('Labio delantero',ink,28,4,(u,v)=>{
      const t=u*2-1
      return [t*.936,.129+.007*v,depth(nose,t)+mix(-.16,.052,v)]
    },[0,1,0])
    surface('Canto del splitter',coal,28,1,(u,v)=>{
      const t=u*2-1;return [t*.936,.089+v*.047,depth(nose,t)+.052]
    },[0,0,1])
    const wing=detachable('Alerón',0,1.018,-1.775)
    for(const s of sides){
      const coords=[[-.154,.018],[-.149,.326],[-.087,.357],[.209,.323],[.265,.082],[.222,.017]]
      const outer=(z,y)=>[s*.738,y,z]
      graphic('Deriva',ink,coords,outer,1,[s,0,0],wing)
      box('Anclaje',ink,s*.653,.014,0,.177,.107,.295,.019,wing)
      box('Perfil lateral',ink,s*.732,.188,.042,.046,.353,.344,.02,wing,.127)
    }
    for(const y of [.099,.313]){
      surface('Perfil alar',ink,22,8,(u,v)=>[(u*2-1)*.739,y+.029*sin(pi*u)+.014*sin(pi*v)-.027*v,mix(-.128,.139,v)],[0,1,0],wing)
      box('Borde de salida',ink,0,y+.007,-.117,1.475,.036,.037,.012,wing)
    }
  }


  function orbite(){
    for(const s of sides){
      // Concentric chevrons narrow into the wedge of the nose.
      dorsal(accent,s,[[1.923,.018],[1.923,.239],[.581,.708],[.743,.019]],.008,15)
      dorsal(paint,s,[[1.652,.137],[.66,.495],[.764,.214]],.014,14)
      dorsal(red,s,[[1.476,.208],[.691,.422],[.762,.261]],.02,13)
      dorsal(accent,s,[[-1.01,.029],[-1.872,.196],[-1.913,.716],[-1.034,.561]],.007,11)
      dorsal(paint,s,[[-1.291,.221],[-1.773,.311],[-1.795,.563]],.015)
      dorsal(red,s,[[-1.413,.278],[-1.698,.338],[-1.729,.469]],.022)
      roofPaint(paint,s,[[0,0],[1,0],[1,.405],[0,.412]],.007)
      roofPaint(accent,s,[[0,.036],[1,.032],[1,.317],[0,.321]],.014)
      // Green belt and white-framed kick ending just before the rear wheel.
      lateral(accent,s,[[.692,.176],[.711,.289],[-.154,.329],[-.379,.183]],.009)
      ribbon(accent,s,1.671,nose,t=>.176,t=>.303+.007*t,.012)
      surface('Retorno de banda',accent,1,3,(u,v)=>{
        const a=capAt(nose,s,mix(.164,.329,v),.013)
        const b=outside(nose,mix(.176,.31,v),s,.012)
        return [mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
      },[s,0,1])
      lateral(accent,s,[[-.058,.177],[-.292,.359],[-.475,.772],[-.665,.766],[-.738,.169],[-.547,.198],[-.566,.528],[-.336,.233]],.016,10)
      lateral(red,s,[[-.229,.189],[-.462,.402],[-.536,.534],[-.505,.224]],.024)
      lateral(frame,s,[[-.133,.631],[-.101,.715],[-.237,.729],[-.263,.645]],.014)
      classicLamp(s)
      face('Intermitente',amber,s*.785,s*.912,.243,.269,nose,.004,.022)
      // Lamp buckets rotate around a transverse hinge. In the closed pose the
      // wedge folds down inside the nose and the lamp disappears behind it.
      const z=1.472,x=.676,y=top(z,x/width(z))-.016
      const pivot=group(body,'Faro escamoteable',s*x,y,z)
      flaps.push(pivot);pivot.userData.openX=0;pivot.userData.closedX=.78
      const length=.294
      for(const side of sides)graphic('Triángulo',paint,[[0,-.016],[length,-.123],[length,.137]],(a,b)=>[side*.137,b,a],1,[side,0,0],pivot)
      box('Tapa',paint,0,.062,length*.505,.283,.021,.33,.008,pivot,-.443)
      box('Cazoleta',ink,0,.002,length-.01,.253,.244,.031,.013,pivot)
      bar('Cerco',frame,[0,.003,length+.003],[0,.003,length+.019],.113,pivot,24)
      bar('Aro del proyector',metal,[0,.003,length+.019],[0,.003,length+.026],.107,pivot,28)
      light(bar('Luz retráctil',lamp,[0,.003,length+.015],[0,.003,length+.032],.101,pivot,28),s)
    }
    face('Perfil frontal',accent,-1,1,.164,.329,nose,0,.013)
    face('Rejilla',ink,-.617,.617,.179,.285,nose,.042,.025)
    rearValance()
    face('Rejilla posterior',ink,-.568,.568,.492,.821,back,.015)
    // Each louvre grows out of the grille at its lower edge.
    for(let i=0;i<5;i++)surface('Lama',rotor,16,2,(u,v)=>{
      const t=(2*u-1)*(.517-.012*v)
      const y=.526+.058*i+.032*v+.012*(1-abs(2*u-1)**6)
      return capAt(back,t,y,.013+.019*v)
    },[0,0,-1])
    // Integrated flying buttress. The crossbar carries the same paint as the
    // roof and remains separate from the rear ducktail.
    const part=detachable('Puente',0,opt.h+.047,-.543)
    const arch=(t,v,d=0)=>[t*.731,.029+d-.053*t*t,.144*(v-.5)]
    surface('Canto',frame,26,1,(u,v)=>arch(u*2-1,1,-.037*v),[0,0,1],part)
    surface('Canto',frame,26,1,(u,v)=>arch(u*2-1,0,-.037*v),[0,0,-1],part)
    skin('Arco',red,arch,-1,1,0,1,16,3,[0,1,0],0,part)
    for(const s of sides){
      skin('Filete',paint,arch,0,.363*s,0,1,6,3,[0,1,0],.004,part)
      skin('Franja',accent,arch,.026*s,.305*s,0,1,6,3,[0,1,0],.009,part)
      const side=(u,v,d=0)=>[s*mix(.718,.831,v),mix(-.018,-.416,v),.147*(u-.5)-.162*v]
      skin('Puntal',accent,side,0,1,0,1,3,3,[s,0,0],0,part)
      bar('Nervio',accent,[s*.719,-.046,0],[s*.798,-.351,-.141],.048,part,5,.058)
    }
    const wing=detachable('Cola de pato',0,.898,-1.963)
    const foil=(t,v,h=0)=>[t*.921,.055+.173*v-.056*t*t+h*.064,-.038-.052*v+.112*t*t+h]
    surface('Deflector',paint,24,4,(u,v)=>foil(2*u-1,v),[0,0,-1],wing)
    surface('Interior del deflector',paint,24,4,(u,v)=>foil(2*u-1,v,.034),[0,0,1],wing)
    surface('Canto de cola',paint,24,1,(u,v)=>foil(2*u-1,1,.034*v),[0,1,0],wing)
    for(const s of sides){
      const section=(v,h)=>{const [,y,z]=foil(s,v,h);return [z,y]}
      const outline=[section(1,0),section(0,0),[.273,-.071],section(1,.034)]
      graphic('Remate',paint,outline,(z,y)=>[s*.921,y,z],1,[s,0,0],wing)
    }
  }

  function roadster(){
    const z0=.361
    // Laminated windscreen with an exposed silver frame and a true open tub.
    const screen=(t,v,d=0)=>[
      t*mix(.731,.687,v),.8+.387*v-.048*t*t+.013*sin(v*pi),
      z0+.057-.197*v-.086*t*t+d]
    skin('Marco del parabrisas',metal,screen,-1,1,0,1,20,6,[0,0,1],0)
    skin('Junta',ink,screen,-.97,.97,.05,.971,20,6,[0,0,1],.005)
    skin('Parabrisas',glass,screen,-.943,.943,.077,.947,20,7,[0,0,1],.011)
    if(solar)skin('Banda solar',visor,screen,-.943,.943,.717,.947,20,3,[0,0,1],.015)
    skin('Parabrisas interior',glass,screen,-.943,.943,.077,.947,20,7,[0,0,-1],-.006)
    for(const s of sides){
      strip(accent,z0+.005,nose,s*.026,s*.248)
      strip(accent,back,-.747,s*.031,s*.25)
      face('Raya posterior',accent,s*.033,s*.253,.211,.622,back,0,.011)
      const bucket=group(body,'Asiento',s*.304,.646,-.408)
      box('Cojín',seat,0,-.064,.12,.429,.116,.453,.052,bucket)
      box('Respaldo',seat,0,.126,-.103,.403,.451,.153,.072,bucket,-.143)
      box('Piel',ink,0,.117,-.046,.336,.39,.075,.031,bucket,-.143)
      box('Costado',seat,s*.179,.032,.039,.072,.159,.311,.027,bucket)
      const lx=s*.645
      const optic=detachable('Óptica delantera',lx,.574,1.843)
      bar('Alojamiento',paint,[0,.014,-.242],[0,-.009,0],.196,optic,24,.142)
      roundLight(optic,0,0,.046,.117,s)
      bar('Luz de posición',amber,[lx,.351,1.799],[lx,.347,1.865],.044,body,18)
      classicLamp(s)
      lateral(ink,s,[[.401,.516],[.421,.356],[.651,.351],[.616,.517]],.013)
      // Chrome side pipes: end caps and a dark exhaust bore.
      const path=[[s*.798,.283,.639],[s*.929,.237,.578],[s*.996,.207,.471],[s*.993,.212,-.463],[s*1.045,.209,-.631]]
      const exhaust=detachable('Escape lateral',s*.987,.213,0)
      const local=point=>new V(...point).sub(exhaust.position).toArray()
      pipe('Escape',metal,path.map(local),.057,exhaust)
      bar('Silenciador',metal,local([s*.992,.21,.398]),local([s*.992,.21,-.478]),.068,exhaust,16)
      bar('Salida',ink,local([s*1.037,.209,-.62]),local([s*1.052,.209,-.644]),.048,exhaust,16)
    }
    bar('Columna',rotor,[.267,.602,.307],[.267,.779,.067],.027)
    const steering=mesh('Volante',new T.TorusGeometry(.148,.015,6,24),coal)
    steering.position.set(.267,.779,.067);steering.rotation.x=.408
    for(const angle of [.125,pi-.125,1.5*pi]){
      const end=new V(.148*cos(angle),.148*sin(angle),0).applyEuler(steering.rotation).add(steering.position)
      bar('Radio de volante',rotor,steering.position.toArray(),end.toArray(),.017,body,6,.011)
    }
    pipe('Arco antivuelco',metal,[[.157,.738,-.789],[.159,.993,-.817],[.235,1.106,-.84],[.339,1.13,-.84],[.44,1.082,-.833],[.484,.974,-.809],[.484,.733,-.79]],.038)
    bar('Refuerzo',metal,[.439,1.047,-.825],[.44,.806,-1.117],.031)
    // Classic oval inlet and matching stripe return below the opening.
    surface('Boca oval',voidM,24,7,(u,v)=>{
      const x=(2*u-1)*.416,y=(v*2-1)*.107*sqrt(max(.003,1-((u*2-1)**2)))+.437
      return capAt(nose,x/width(nose),y,.016)
    },[0,0,1])
    for(const s of sides){
      face('Raya',accent,s*.025,s*.247,.539,.55,nose,0,.011)

    }

    const inlet=scoop(accent,1.108,.779,.362,.416,.058)
    skin('Filete',paint,inlet,.44,.56,.02,1,3,7,[0,1,0],.004)
    const jaw=(t,v,d=0)=>{
      const x=t*mix(.257,.315,v)
      return [x,mix(.174,.333,v),1.906+.042*v-.018*t*t+d]
    }
    skin('Barbilla',paint,jaw,-1,1,0,1,14,4,[0,0,1],0)
    for(const s of sides)skin('Retorno',accent,jaw,s*.078,s*.761,0,1,8,4,[0,0,1],.004)
    skin('Abertura',ink,jaw,-.623,.623,.186,.457,10,2,[0,0,1],.009)
    for(const s of sides)surface('Costado de barbilla',paint,6,3,(u,v)=>{
      const [x,y,z]=jaw(s,v)
      return [x+.018*u*s,y,mix(z,1.814,u)]
    },[s,0,0])
  }

  function badlands(){
    strip(accent,.98,nose,-.234,.234)
    strip(accent,.01,1,-.277,.277,-.269,.269,(v,t,d)=>cabin.crown(t,v,d))
    strip(accent,back,back+.104,-.239,.239)
    for(const s of sides){
      lateral(accent,s,[[.857,.362],[.115,.912],[.088,1.013],[-.347,1.024],[-.273,.885],[.494,.362]],.014,11)
      // Keep the upper edge below the cab and bed in panel space so the
      // thin diagonal triangles cannot fold over when projected.
      lateral(blue,s,[[.494,.365],[-.269,.88],[-.349,.986],[-.726,1.084],[-.726,.953],[-.031,.368]],.009,14)
      ribbon(blue,s,back+.165,-.719,t=>.972-.016*t,t=>1.127+.013*t,.006)
      // Amber turn signal and the broad headlight share a swept corner.
      face('Junta del faro',ink,s*.495,s*.979,.563,.88,nose,.033*s,.01)
      light(face('Faro',lamp,s*.513,s*.969,.577,.869,nose,.031*s,.017),s)
      face('Piloto lateral',amber,s*.916,s*.978,.584,.849,nose,.006*s,.026)
      rearLamp(s)
      mirror(s,.9,1.118,.772)
      bar('Tirante',ink,[s*.718,1.672,-.537],[s*.817,1.088,-1.677],.024)
      bar('Apoyo de caja',ink,[s*.819,1.089,-1.675],[s*.892,1.108,-1.675],.029)
      // A dark liner inside the bed leaves the orange rolled rim in view.
      box('Protección',frame,s*.843,.794,-1.426,.038,.497,1.496,.01)
      box('Estribo',ink,s*.901,.387,-.004,.156,.079,1.541,.022)
    }
    face('Rejilla',ink,-.458,.458,.538,.862,nose,.036)
    face('Raya',accent,-.231,.231,.854,.947,nose,0,.011)
    face('Raya',accent,-.231,.231,.401,.543,nose,0,.011)
    face('Raya del portón',accent,-.24,.24,.548,1.188,back,0,.013)
    box('Tirador del portón',frame,0,1.071,back-.011,.33,.069,.042,.012)
    box('Pestaña',rotor,0,1.083,back-.032,.231,.023,.021,.006)
    for(const z of [nose,back]){
      const m=Math.sign(z)
      surface('Defensa',ink,24,6,(u,v)=>{
        const t=2*u-1
        return [t*1.019,.352+.169*v,z+m*(.112+.022*sin(v*pi)-.168*t**6)]
      },[0,0,m])
      box('Defensa central',ink,0,.432,z-m*.034,1.899,.167,.186,.034)
      for(const side of sides){
        const end=(u,v,off=0)=>{
          const t=sin(pi*.5*u)
          return [side*(1.019+.027*t+.016*sin(v*pi)+off),.352+.169*v,z-m*(.056+.168*u)]
        }
        skin('Remate de defensa',ink,end,0,1,0,1,8,5,[side,0,0],0)
        box('Retorno de defensa',ink,side*.983,.437,z-m*.142,.125,.165,.219,.019)
      }
      box('Protector',metal,0,.348,z-m*.048,.968,.112,.22,.023)
    }
    if(!accessory){
    const pod=detachable('Ópticas de techo',0,opt.h+.035,.323)
    box('Barra',frame,0,.067,0,1.082,.198,.113,.017,pod)
    for(const s of sides)box('Patas',ink,s*.503,-.04,0,.054,.14,.094,.012,pod)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.248
      light(box('Largo alcance',lamp,x,.064,.056,.196,.108,.028,.008,pod),Math.sign(x),.48)
    }
    }
    const spare=detachable('Repuesto',0,1.055,-1.627)
    // Recessed spare, resting on a raised carrier instead of floating.
    bar('Soporte de repuesto',ink,[0,wellFloor,-1.627],[0,.934,-1.627],.18,body,12)
    bar('Rueda auxiliar',coal,[0,-.17,0],[0,.17,0],r,spare,28)
    mesh('Flanco',new T.TorusGeometry(r*.806,.071,6,28),coal,spare).rotateX(pi*.5).position.y=.136
    bar('Aro',metal,[0,.152,0],[0,.177,0],r*.555,spare,24)
    bar('Cubo',rotor,[0,.172,0],[0,.182,0],r*.414,spare,24)
    bar('Anclaje',metal,[0,.18,0],[0,.207,0],r*.174,spare)
    for(let i=0;i<6;i++){
      const a=i*pi/3,x=r*.347*cos(a),z=r*.347*sin(a)
      bar('Taladro',ink,[x,.176,z],[x,.188,z],.032,spare,10)
    }
  }

  if(beetle)kaffaTrim({body,cabin,paint,frame,ink,voidM,metal,white,glass,amber,tail,guide,ruby,lamp,box,bar,surface,detachable,light,stops,sidePt,deckPt,width,service})
  else if(opt.shell)coachwork({opt,solar,service,body,cabin,finish,sides,paint,ink,coal,accent,frame,voidM,metal,white,amber,rotor,guide,ruby,lamp,tail,red,blue,glass,seat,visor,repeater,
    box,bar,pipe,graphic,surface,relief,roofPaint,mirror,detachable,light,roundLight,stops,group,flaps,
    nose,back,top,sill,depth,deckPt,sidePt,capAt,rearPt,mix,width,strip,face})
  else if(gt||sil||rs)(rs?buildCarrera:sil?buildSilvia:buildStingray)({
    body,sides,paint,ink,coal,accent,frame,voidM,metal,white,amber,rotor,guide,ruby,lamp,tail,
    box,bar,graphic,surface,relief,dorsal,roofPaint,mirror,detachable,light,stops,
    nose,depth,deckPt,sidePt,capAt,rearPt,mix,repeater,width
  })
  else [evoRally,orbite,roadster,badlands][k]()
  if(!road&&!rs&&!opt.open&&opt.id!=='titan'&&opt.id!=='aichi'&&!enduro&&!opt.poster)windowStop()
  if(road)boot()
  else if(truck)tailgate()
  else if(!gt&&!sil&&!rs&&!opt.shell)aeroBumper()

  // Before batching, accessories can replace individual factory parts.
  const car={root,body,wheels,lights,stops,flaps,loose,materials,opt}
  if(sil)car.silverDeck=deckPt
  if(rs||opt.shell)car.panels={nose,back,capAt,sidePt,deckPt,width,rearPt}
  car.cockpit=cabin?closedCockpit(cabin.windows,opt.h,Array.from({length:7},(_,i)=>cabin.sill(i*.14))):openCockpit(body)
  car.roofPoint=cabin?.crown
  const anchors=prepare?.(car)||[]
  delete car.roofPoint
  if(sil)delete car.silverDeck
  installOptics(car)

  // Portable studio bounce, baked into glass vertices. Side panes catch the
  // pale booth wall while a darker gradient falls over the windscreen.
  glass.vertexColors=true
  body.traverse(o=>{
    if(o.material!==glass)return
    const p=o.geometry.attributes.position,uv=o.geometry.attributes.uv
    const colors=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++){
      const u=uv?.getX(i)??.5,v=uv?.getY(i)??.5
      const side=o.name==='Ventanilla'||o.name==='Espejo'
      const gleam=pow(max(0,1-abs(u-.73-v*.093)*2),2)
      const value=side?.78+.14*v+.074*gleam:.29+.183*u+.04*v+gleam*.051
      colors[3*i]=value*(side?1:.8);colors[3*i+1]=value*(side?.944:1)
      colors[3*i+2]=min(1,value*(side?.947:1.219))
    }
    o.geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  })
  // Batch within each rigid coordinate frame only. Leave headlamp nodes and
  // glass panels intact: the viewer drives light blooms and individual cracks.
  const moving=new Set([body,...loose,...anchors,...flaps,...wheels.map(w=>w.spin)])
  const individual=new Set([lamp,glass])
  root.updateMatrixWorld(true)
  if(batch)for(const anchor of moving){
    const groups=new Map(),wrappers=[]
    const collect=node=>{
      for(const child of node.children){
        if(moving.has(child))continue
        if(child.isGroup){collect(child);wrappers.push(child);continue}
        if(!child.isMesh||individual.has(child.material))continue
        if(!groups.has(child.material))groups.set(child.material,[])
        groups.get(child.material).push(child)
      }
    }
    collect(anchor)
    const toLocal=anchor.matrixWorld.clone().invert()
    for(const [material,parts] of groups){
      if(parts.length===1&&parts[0].parent===anchor)continue
      const geometries=parts.map(o=>{
        const matrix=new T.Matrix4().multiplyMatrices(toLocal,o.matrixWorld)
        return o.geometry.applyMatrix4(matrix)
      })
      const combined=mergeGeometries(geometries,false)
      if(!combined)throw new Error('No se pudo combinar '+anchor.name+' / '+material.name)
      for(const o of parts){o.removeFromParent();o.geometry.dispose()}
      mesh(anchor.name+' · '+material.name,combined,material,anchor)
    }
    for(const group of wrappers)if(group.children.length===0)group.removeFromParent()
  }
  installChassis(car,back,nose,batch,(x,z)=>{
    if(hole&&z>=hole[0]-.015&&z<=hole[1]+.015&&abs(x)<=hole[2])return wellFloor-.025
    // An exposed hub has no fender above it. Only the safety cell bounds the inboard links.
    if(opt.formula&&abs(x)>width(z)+.04)return Infinity
    const t=beetle||opt.formula?clamp(abs(x)/width(z)):x/width(z)
    return top(z+z-depth(z,t),t)
  })
  root.updateMatrixWorld(true)
  return car
}
