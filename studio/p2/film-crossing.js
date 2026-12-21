import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {pollencaSand,pollencaWall,portHouseMetres} from '../../src/mallorca-formentor.js'
import {crossingX} from './film-journey.js'

const {sin,cos,PI}=Math
const {smoothstep,lerp}=T.MathUtils
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=v(0,1,0)
const pavement=x=>.018+smoothstep(Math.abs(x),5.96,6.35)*(x>0?.09:.105)

// Unbake the yellow boat from its inclined berth. Keep the red paddle,
// seat, bow lines and both original grab loops in the moving mesh.
function carryBoat(pair){
  const count=pair.userData.lemonVertexCount,g=new T.BufferGeometry()
  for(const attr of ['position','color']){
    const a=pair.geometry.attributes[attr]
    g.setAttribute(attr,new T.BufferAttribute(a.array.slice(0,count*a.itemSize),a.itemSize))
  }
  const p=g.attributes.position,c=cos(-.114),s=sin(-.114),length=4.54
  const x0=pollencaWall.x+.12,lip=(.12+pollencaWall.width*.5)/(length*c)
  const z0=portHouseMetres-.58-length*s*lip
  const toe=pollencaSand(x0-.8*length*c,z0+.8*length*s)+.027
  for(let i=0;i<count;i++){
    const x=p.getX(i)-x0,z=p.getZ(i)-z0,t=(z*s-x*c)/length
    const h=lerp(pollencaWall.top,toe,(t-lip)/(.8-lip))
    p.setXYZ(i,(.5-t)*length,p.getY(i)-h,x*s+z*c)
  }
  g.computeVertexNormals()
  const boat=new T.Mesh(g,pair.material)
  boat.name='Cine · Caiac groc'
  return boat
}

// Build the fixed details of each joint into a single vertex-coloured mesh.
function sculpture(material,draw){
  const pieces=[]
  function part(geometry,color,x,y,z,rx=0,rz=0){
    geometry.rotateX(rx);geometry.rotateZ(rz);geometry.translate(x,y,z)
    const tint=new T.Color(color),data=new Float32Array(geometry.attributes.position.count*3)
    for(let i=0;i<data.length;i+=3)tint.toArray(data,i)
    geometry.setAttribute('color',new T.BufferAttribute(data,3))
    pieces.push(geometry)
  }
  const oval=(color,x,y,z,w,h,d,rx,rz)=>part(new T.SphereGeometry(1,14,10).scale(w,h,d),color,x,y,z,rx,rz)
  const tube=(color,x,y,z,r,base,h,depth=1,rz=0)=>part(new T.CylinderGeometry(r,base,h,14).scale(1,1,depth),color,x,y,z,0,rz)
  draw(oval,tube)
  const mesh=new T.Mesh(mergeGeometries(pieces),material)
  pieces.forEach(g=>g.dispose())
  return mesh
}

function carrier(group,paint,front){
  const skin=front?0xf3a16d:0xc9784a,hair=front?0x492924:0x211a22
  const trunks=front?0x04b9bc:0xff4646,stripe=front?0x073f64:0x9c1c41
  const white=0xfff3d1,ink=0x201923,lip=0x943f38
  const build=draw=>sculpture(paint,draw)
  const width=front?.221:.179
  const man=new T.Group()
  man.rotation.y=PI/2
  group.add(man)
  const torso=build((oval,tube)=>{
    tube(skin,0,.228,0,width+.022,width*.88,.41,.71)
    oval(skin,0,.193,.023,width,.224,front?.172:.12)
    oval(skin,0,.401,0,width+.042,.121,.147)
    tube(skin,0,.51,0,.078,.101,.17)
    oval(trunks,0,-.024,0,width,.137,.154)
    tube(trunks,0,.014,0,width,width,.106,.73)
    tube(stripe,0,.046,0,width+.005,width+.005,.052,.73)
    for(const s of [-1,1]){
      oval(skin,s*width,.415,0,.092,.096,.091)
      oval(white,s*.018,.001,width*.739,.008,.052,.01,0,s*.21)
      oval(skin,s*.105,.37,.086,width*.55,.079,.063)
    }
    oval(0x994829,0,.149,front?.192:.144,.011,.009,.005)
  })
  const head=build((oval,tube)=>{
    oval(skin,0,.184,0,.172,.211,.17)
    oval(skin,0,.115,.041,.154,.133,.141)
    for(const sign of [-1,1]){
      oval(skin,sign*.167,.154,0,.039,.058,.028)
      oval(white,sign*.066,.191,.156,.039,.03,.017)
      oval(ink,sign*.065,.191,.17,.017,.023,.01)
      oval(white,sign*.065-.005,.201,.181,.005,.006,.003)
      oval(hair,sign*.067,.238,.151,.049,.014,.013,0,sign*-.16)
      oval(hair,sign*.031,.099,.182,.041,.015,.014,0,sign*-.21)
      if(front)oval(hair,sign*.122,.092,.087,.047,.099,.069,.28,sign*.21)
    }
    oval(skin,0,.144,.179,.031,.037,.034)
    if(front){
      oval(hair,0,.045,.081,.148,.085,.108)
      oval(hair,0,.019,.123,.096,.064,.064)
    }else{
      oval(hair,0,.214,-.061,.181,.167,.142)
      oval(hair,0,.326,.006,.191,.108,.179)
      for(let i=-2;i<=2;i++)oval(hair,i*.056,.376,.067,.068,.091,.111,.51,-.51)
      oval(hair,0,.019,.141,.058,.055,.039)
      oval(hair,0,.047,.159,.044,.025,.031)
    }
    oval(lip,0,.076,.188,.053,.021,.009)
    oval(white,0,.081,.196,.043,.011,.004)
  })
  man.add(torso,head)
  function limb(r,leg=false){
    const mesh=build((oval,tube)=>{
      tube(skin,0,.5,0,r*.79,r,1)
      if(leg){
        tube(trunks,0,.31,0,r*1.12,r*1.18,.66)
        tube(stripe,0,.567,0,r*1.14,r*1.14,.10)
        tube(white,0,.621,0,r*1.145,r*1.145,.035)
      }
    })
    man.add(mesh)
    const delta=v()
    return (a,b)=>{
      delta.subVectors(b,a);mesh.scale.y=delta.length()
      mesh.quaternion.setFromUnitVectors(up,delta.normalize())
      mesh.position.copy(a)
    }
  }
  const legs=[-1,1].map(sign=>{
    const upper=limb(front?.103:.09,true),lower=limb(.067)
    const knee=build(oval=>oval(skin,0,0,0,.072,.074,.073))
    const foot=build(oval=>{
      oval(skin,0,-.026,.045,.065,.046,.127)
      oval(stripe,0,-.065,.049,.072,.018,.144)
      oval(trunks,0,0,.078,.072,.032,.046)
    })
    man.add(knee,foot)
    return {sign,upper,lower,knee,foot}
  })
  const arms=[-1,1].map(sign=>{
    const upper=limb(.071),lower=limb(.058)
    const elbow=build(oval=>oval(skin,0,0,0,.061,.061,.061))
    const hand=build(oval=>{
      oval(skin,0,0,0,.057,.072,.041)
      oval(skin,-.05,.004,.012,.023,.051,.022,0,.65)
      if(sign<0)for(let j=-1.5;j<2;j++)oval(skin,j*.025,.063,0,.014,.055-.006*Math.abs(j),.017,0,-j*.08)
    })
    man.add(elbow,hand)
    return {sign,upper,lower,elbow,hand}
  })
  return (time,x,step,grip,walk)=>{
    const reachGrip=front?-.31:.29
    x-=reachGrip
    const ground=pavement(x),hip=.852-.024*walk*cos(4*PI*step)
    man.position.set(x,ground,.363)
    const wave=smoothstep(time,front?61.9:63,front?62.8:63.85)*(1-smoothstep(time,front?65.5:66.1,front?66.4:67))
    const face=Math.atan2(-5.6,2-x)
    const look=smoothstep(time,59,62)*(1-smoothstep(time,66,68))
    torso.position.y=hip
    torso.rotation.y=-.36*look+.071*sin(2*PI*step)
    head.position.set(0,hip+.526,.008)
    head.rotation.set(.06+.035*sin(time*4),Math.max(-1.92,face)*look,-.06*wave,'YXZ')
    for(const {sign,upper,lower,knee,foot} of legs){
      const phase=(step+(sign>0?.5:0))%1
      const swing=Math.max(0,2*phase-1)
      const reach=walk*.303*(phase<.5?1-4*phase:-cos(swing*PI))
      const lift=.09*walk*sin(PI*swing)**2
      const y=.083+lift+pavement(x+reach)-ground
      const drop=hip-y,d=Math.hypot(drop,reach)
      const bend=Math.sqrt(Math.max(0,.414**2-d*d*.25))
      knee.position.set(sign*.109,(hip+y)*.5+bend*reach/d,reach*.5+bend*drop/d)
      foot.position.set(sign*.109,y,reach);foot.rotation.x=lift*2.2
      upper(v(sign*.109,hip,0),knee.position);lower(knee.position,foot.position)
    }
    for(const {sign,upper,lower,elbow,hand} of arms){
      const shoulder=v(sign*width,.415,0).applyQuaternion(torso.quaternion)
      shoulder.y+=hip
      if(sign>0){
        // One hand stays on its end handle even as the other walker
        // steps onto the kerb. The elbow flexes behind the grip.
        hand.position.set(.363,grip-ground,reachGrip)
        hand.rotation.x=PI/2
        elbow.position.lerpVectors(shoulder,hand.position,.5)
        elbow.position.x+=Math.sqrt(Math.max(.002,.31**2-.25*shoulder.distanceToSquared(hand.position)))
      }else{
        const sway=sin(time*9.5+(front?0:2))
        elbow.position.set(-width-.056-.117*wave,hip+.14+.36*wave,.08+.215*wave)
        hand.position.set(elbow.position.x-.086,elbow.position.y+lerp(-.295,.33,wave),
          elbow.position.z+lerp(.15*sin(2*PI*step)*walk,.265+.115*sway,wave))
        hand.rotation.set(.39*sway*wave,-PI/2,PI*(1-wave),'YXZ')
      }
      upper(shoulder,elbow.position);lower(elbow.position,hand.position)
    }
  }
}

export function crossing(coast){
  const pair=coast.getObjectByName('pollenca-caiacs'),boat=carryBoat(pair)
  const scene=new T.Group()
  scene.name='Cine · Pas de vianants'
  coast.add(scene)
  scene.add(boat)
  const paint=new T.MeshLambertMaterial({vertexColors:true})
  boat.material=paint.clone()
  boat.material.side=T.DoubleSide
  const walkers=[carrier(scene,paint,true),carrier(scene,paint,false)]
  const shade=new T.MeshBasicMaterial({color:0x120b23,transparent:true,opacity:.42,depthWrite:false})
  const shadows=[0,1,2].map(i=>{
    const o=new T.Mesh(new T.CircleGeometry(1,24).rotateX(-PI/2),shade)
    o.scale.set(i===2?2.22:.49,1,i===2?.3:.22)
    scene.add(o)
    return o
  })
  const start=pair.userData.lemonVertexCount
  return time=>{
    scene.visible=time>=52
    pair.geometry.setDrawRange(scene.visible?start:0,Infinity)
    pair.userData.lemonContact(!scene.visible)
    if(!scene.visible)return
    paint.color.setScalar(time>=63&&time<67?.045:1)
    boat.material.color.copy(paint.color)
    const x=crossingX(time),walk=smoothstep(time,57.1,57.8)
    const step=(x+8)/1.212
    const h1=pavement(x+2.03),h2=pavement(x-2.1)
    const bob=.022*cos(4*PI*step)*walk
    scene.position.z=48-1.47*smoothstep(x,4.6,9.1)
    boat.position.set(x,.66+bob+(h1+h2)/2,0)
    boat.rotation.z=Math.atan2(h1-h2,4.13)
    for(const [j,dx] of [2.03,-2.1].entries()){
      const grip=boat.position.y+dx*sin(boat.rotation.z)+(j?.405:.303)
      walkers[j](time,x+dx,step+j*.43,grip,walk)
      shadows[j].position.set(x+dx+(j?-.29:.31),pavement(x+dx)+.005,.36)
    }
    shadows[2].position.set(x,pavement(x)+.004,0)
  }
}
