import * as T from 'three'
import {supporterMaterial,roadsideFans} from './rally-fans.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const ink=0x192138,tyre=0x202033,white=0xfff6dc,blue=0x049ad8,red=0xf12037,gold=0xffb51b
const tau=2*Math.PI,up=new T.Vector3(0,1,0)

// Small painted pieces share an indexed buffer per model. The camera head
// has its own pivot, so the tripod never rotates with the lens.
function kit(primitives){
  const positions=[],indices=[],normals=[],colors=[],limbs=[]
  let limb=0
  const p=new T.Vector3(),n=new T.Vector3(),m=new T.Matrix4(),normal=new T.Matrix3()
  const q=new T.Quaternion(),c=new T.Color(),axis=new T.Vector3(),scale=new T.Vector3()
  const origin=new T.Vector3(),rot=new T.Euler()
  function add(shape,tint,x,y,z,w,h,l,rx=0,ry=0,rz=0){
    const g=primitives[shape],start=positions.length/3
    if(rx!==null)q.setFromEuler(rot.set(rx,ry,rz,'YXZ'))
    m.compose(origin.set(x,y,z),q,scale.set(w,h,l));normal.getNormalMatrix(m);c.setHex(tint)
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m)
      n.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(normal)
      positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z)
      colors.push(c.r,c.g,c.b);limbs.push(limb)
    }
    if(g.index)for(const k of g.index.array)indices.push(start+k)
    else for(let i=0;i<g.attributes.position.count;i++)indices.push(start+i)
  }
  function rod(tint,r,x,y,z,a,b,d){
    axis.set(a-x,b-y,d-z)
    const length=axis.length()
    q.setFromUnitVectors(up,axis.normalize())
    add('tube',tint,(x+a)/2,(y+b)/2,(z+d)/2,r,length,r,null)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(limbs.some(Boolean))g.setAttribute('limb',new T.Int8BufferAttribute(limbs,1))
    g.setIndex(indices);g.computeBoundingSphere()
    return g
  }
  return {add,rod,finish,joint(id){limb=id}}
}

// +Z faces the road. Keep the cap, jacket and hands big enough to read
// from the chase camera. An operator wears a high-visibility media vest.
export function rallySpectator({add,rod,joint},{shirt=blue,skin=0xc17d50,cap=white,pose='wave',pants=ink}={}){
  for(const s of [-1,1]){
    joint?.(2*s)
    rod(pants,.106,s*.13,.68,0,s*.19,.11,s*.04)
    add('box',white,s*.19,.079,.035+s*.04,.21,.15,.33)
    const raised=pose==='cheer'||(pose==='wave'&&s===1)
    const filming=pose==='camera'
    const hand=filming?[s*.24,1.34,.4]:raised?[s*.53,1.84,s*.1]:[s*.39,.79,.15]
    const elbow=[s*(filming?.36:.49),filming?1.08:raised?1.41:.91,.06]
    joint?.(filming?0:s)
    rod(shirt,.104,s*.22,1.19,0,...elbow)
    rod(skin,.076,...elbow,...hand)
    add('ball',skin,...hand,.091,.105,.092)
  }
  joint?.(0)
  add('round',shirt,0,.94,0,.598,.689,.4)
  add('box',white,0,.75,0,.596,.073,.405)
  add('box',white,0,1.095,.204,.57,.113,.019,0,0,.23)
  add('ball',skin,0,1.5,.03,.295,.302,.289)
  add('ball',cap,0,1.678,0,.333,.186,.335)
  add('ball',cap,0,1.662,.25,.284,.04,.23)
  add('box',ink,0,1.533,.287,.366,.088,.054)
  if(pose==='camera'){
    add('box',ink,0,1.024,-.202,.425,.171,.02)
    for(const s of [-1,1]){
      add('ball',ink,s*.283,1.518,.012,.084,.14,.117)
      add('box',white,s*.18,1.044,-.2,.055,.42,.012)
    }
  }
}

function camera({add}){
  add('round',ink,0,.02,0,.406,.427,.782)
  add('box',ink,0,.288,-.04,.2,.078,.34)
  add('box',red,0,.34,.083,.081,.053,.082)
  add('box',0x354865,-.268,.11,0,.18,.24,.3)
  add('tube',white,0,.04,.52,.174,.46,.174,Math.PI/2)
  add('tube',tyre,0,.04,.749,.212,.24,.212,Math.PI/2)
  add('tube',0x238ab7,0,.04,.873,.158,.018,.158,Math.PI/2)
}

function tripod({add,rod}){
  for(let i=0;i<3;i++){
    const a=tau*i/3
    rod(ink,.043,0,1.35,0,Math.cos(a)*.56,-.15,Math.sin(a)*.56)
  }
  add('tube',0x788399,0,1.36,0,.096,.27,.096)
}

export function truck({add},paint){
  add('box',ink,0,.613,0,2.21,.49,6.12)
  add('round',paint,0,1.57,2.04,2.39,2.06,2.09)
  add('round',0x172947,0,2.023,2.076,2.421,.813,2.07)
  add('box',white,0,2.602,2.064,2.44,.143,2.12)
  add('box',ink,0,1.222,3.082,1.57,.47,.084)
  add('box',ink,0,.76,3.091,2.36,.219,.194)
  add('round',white,0,1.831,-1.114,2.55,2.29,4.017)
  add('box',paint,0,2.978,-1.22,2.22,.021,.95)
  add('box',ink,0,2.984,-1.81,2.22,.021,.142)
  add('box',paint,0,1.72,-1.114,2.582,.48,3.88)
  add('box',ink,0,1.381,-1.114,2.59,.1,3.88)
  for(const s of [-1,1]){
    add('box',0xfff9a7,s*.97,1.21,3.09,.35,.27,.115)
    add('box',ink,s*1.27,2,2.7,.21,.42,.344)
    add('box',red,s*.89,.951,-3.132,.45,.24,.085)
    for(const z of [-2.02,-.79,2.02]){
      add('wheel',tyre,s*1.055,.461,z,.53,.44,.53,0,0,Math.PI/2)
      add('wheel',0xbec9d3,s*1.293,.461,z,.273,.068,.273,0,0,Math.PI/2)
      add('tube',ink,s*1.339,.461,z,.137,.047,.137,0,0,Math.PI/2)
    }
  }
}

function tent({add,rod},paint){
  // The two end caps are triangular prisms with a dark open flap.
  add('canvas',paint,0,.61,0,1.32,3.58,2.03,0,0,Math.PI/2)
  add('canvas',ink,0,.451,0,.97,3.63,1.52,0,0,Math.PI/2)
  for(const s of [-1,1]){
    rod(white,.044,s*1.711,-.08,1.79,s*1.711,1.93,0)
    rod(white,.044,s*1.711,-.08,-1.79,s*1.711,1.93,0)
  }
  rod(white,.052,-1.83,1.92,0,1.83,1.92,0)
  add('box',ink,1.47,.257,2.04,.739,.528,.6)
  add('box',0xd3dce2,1.47,.527,2.04,.8,.093,.64)
}

function forms(){
  return {
    box:new T.BoxGeometry(),round:new RoundedBoxGeometry(1,1,1,1,.144),
    tube:new T.CylinderGeometry(1,1,1,7),wheel:new T.CylinderGeometry(1,1,1,13),
    ball:new T.SphereGeometry(1,9,6),canvas:new T.CylinderGeometry(1,1,1,3,1,false,Math.PI/2)
  }
}

// One merged buffer for each reusable, procedurally painted event module.
export function paintModule(draw){
  const primitives=forms(),builder=kit(primitives)
  draw(builder)
  for(const shape of Object.values(primitives))shape.dispose()
  return builder.finish()
}

export function crowdModel(i){
  // Contact-scale models stay detailed in the camps. With hundreds of
  // spectators at the gate, each head spans only a few phone pixels.
  const shapes={box:new T.BoxGeometry(),round:new T.BoxGeometry(),
    ball:new T.SphereGeometry(1,6,4),tube:new T.CylinderGeometry(1,1,1,5,1,true)};
  const b=kit(shapes)
  rallySpectator(b,{shirt:[gold,red,blue,white,ink,gold][i],skin:i%2?0x95513c:0xfbb781,
    cap:[ink,white,red,blue,gold,ink][i],pose:i===5?'camera':i%2?'wave':'cheer'})
  if(i===5){
    b.add('box',ink,0,1.43,.394,.48,.29,.19)
    b.add('tube',ink,0,1.42,.59,.121,.25,.121,Math.PI/2)
    b.add('tube',blue,0,1.42,.73,.092,.03,.092,Math.PI/2)
    b.add('box',white,.1,1.61,.45,.16,.093,.087)
  }
  for(const shape of Object.values(shapes))shape.dispose()
  return b.finish()
}

export function addRallyCamps(root,circuit,ground,props){
  const shapes=forms()
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const camp=new T.Group(),models=new Map(),sites=[],cameras=[]
  const fans=roadsideFans(ground.at,ground.isWet)
  const fanPaint=supporterMaterial(fans.clock,false)
  camp.name='sahara-spectators'
  const obstacles=props.flat().map(row=>row[2]).filter(a=>a&&a.radius>.24)
  const half=u=>circuit.widthAt(u)*.5
  const length=circuit.length
  // Probe a range of dry, level spots outside the route. The inner bank
  // offers space for a camera where the opposite side may be a ravine.
  function position(m,side,r,offset){
    if(m<8||m>=length-3)return
    const u=m/length,p=circuit.at(u,side*(half(u)+offset))
    const {height,d}=ground.at(p.x,p.z)
    if(d<r+.75||Math.abs(height-p.y)>1.03||ground.isWet(p.x,p.z))return
    const clear=o=>(o.x-p.x)**2+(o.z-p.z)**2>(o.radius+r+.31)**2
    if(!obstacles.every(clear)||!sites.every(clear))return
    for(const dir of [p.normal,p.tangent])for(const sign of [-1,1]){
      const x=p.x+sign*r*dir.x,z=p.z+sign*r*dir.z
      const point=ground.at(x,z)
      if(point.d<.69||Math.abs(height-point.height)>.18+r*.065||ground.isWet(x,z))return
    }
    return {x:p.x,y:height,z:p.z,yaw:p.heading-side*Math.PI/2,radius:r,m,side}
  }
  function locate(m,side,r,offset){
    for(const shift of [0,-2,2,-4,4,7,-7,10,-10,14,-14]){
      for(const s of [side,-side]){
        const p=position(m+shift,s,r,offset)
        if(p)return p
      }
    }
  }
  function put(p,id,make,yaw=p.yaw,y=0){
    if(!models.has(id)){
      const builder=kit(shapes)
      make(builder)
      models.set(id,builder.finish())
    }
    const mesh=new T.Mesh(models.get(id),mat)
    mesh.name=id
    mesh.position.set(p.x,p.y+y,p.z)
    mesh.rotation.y=yaw
    mesh.castShadow=mesh.receiveShadow=true
    mesh.updateMatrix()
    camp.add(mesh)
    return mesh
  }
  function reserve(p){
    sites.push(p);ground.shade(p.x,p.z,Math.max(.98,p.radius),.5)
  }
  const jackets=[red,gold,0x00caa5,blue,white,0xe55277]
  const skin=[0xfbc389,0xd78b55,0x895134]
  function audience(m,side,i){
    const p=locate(m,side,.49,1.62+.39*(i%3))
    if(!p)return
    reserve(p)
    const fan=put(p,'fan-'+i%6,b=>rallySpectator(b,{shirt:jackets[i%6],skin:skin[i%3],
      cap:i%2?white:jackets[(i+3)%6],pose:['cheer','wave','watch'][i%3]}),p.yaw+.21*Math.sin(i))
    fan.material=fanPaint
    fans.add(fan,p.yaw)
  }
  function crew(m,side,i){
    const p=locate(m,side,.65,1.68)
    if(!p)return
    reserve(p)
    put(p,'film-tripod',tripod)
    cameras.push(put(p,'film-camera',camera,p.yaw,1.59))
    const behind={x:p.x-.73*Math.sin(p.yaw),z:p.z-.73*Math.cos(p.yaw),yaw:p.yaw}
    behind.y=ground.at(behind.x,behind.z).height
    put(behind,'film-operator',b=>rallySpectator(b,{pose:'camera',shirt:gold,cap:ink,skin:skin[1]}))
    const assistant=locate(p.m+1.91,p.side,.51,2.02)
    if(assistant){
      reserve(assistant)
      put(assistant,'film-sound',b=>{
        rallySpectator(b,{pose:'wave',shirt:gold,cap:red,skin:skin[2]})
        b.rod(ink,.03,.4,1.39,-.16,.646,2.2,1.17)
        b.add('ball',0x45505b,.646,2.2,1.17,.115,.11,.32)
      })
    }
    if(i%2===0)audience(p.m-1.83,p.side,i+2)
  }

  const pass=circuit.config.pointToPoint
  const stops=pass?[44,246,560,865,1207,1364,1635,1992,2310,2550,2707,
    2926,3164,3315,3757,4090,4338,4740,5080,5260,length-39]:
    [46,181,366,572,771,986,1280,1524].filter(m=>m<length-39)
  for(const [i,m] of stops.entries()){
    const side=i%2?1:-1
    crew(m,side,i)
    for(let j=0;j<3+i%3;j++)audience(m+7+j*1.46,-side,i*3+j)
  }
  // Service vans and tents need a real clearing, so they stay in the
  // valleys rather than balancing on hairpin cut banks.
  for(const [i,m] of [18,102,223,427,596,746,964,1156,4865,5104,5350,length-72].entries()){
    if(m>=length-26)continue
    const color=i%2?blue:red,side=i%2?1:-1
    for(const ride of [true,false]){
      const p=locate(ride?m:m+8,side,ride?3.45:2.46,ride?4.48:3.84)
      if(!p)continue
      reserve(p)
      if(ride)put(p,'service-truck-'+color,b=>truck(b,color),p.yaw+side*1.43)
      else put(p,'rally-tent-'+color,b=>tent(b,color),p.yaw+side*1.11)
    }
  }
  for(const g of Object.values(shapes))g.dispose()
  root.getObjectByName('rally-terrain').add(camp)
  fans.reserve([...obstacles,...sites])
  root.userData.watchCar=(x,z,drive,dt)=>{
    if(drive)fans.update(drive,dt)
    for(const camera of cameras){
      const dx=x-camera.position.x,dz=z-camera.position.z
      if(dx*dx+dz*dz>55*55)continue
      camera.rotation.y=Math.atan2(dx,dz)
      camera.updateMatrix()
    }
  }
}
