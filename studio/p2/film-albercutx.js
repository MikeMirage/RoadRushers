import * as T from 'three'
import {watchtower} from '../../src/formentor-art.js'
import {tramuntanaKit} from '../../src/tramuntana-kit.js'
import {passPoint} from './film-journey.js'

// A short curved road cut and summit terrace, in metres around the
// tower. Both directions use the same verge, pines and guard stones.
export function albercutx(root,plant,types,asphalt,random){
  root.userData.rallyAt={contactHeight:()=>0}
  const course={length:160,at:(t,x)=>passPoint(t*160,x)}
  const kit=tramuntanaKit(course,root,'formentor')
  Object.assign(kit.types,{pine:types.pine,scrub:types.scrub})
  watchtower(kit,{baixada:Math.PI*32-9},random)
  const b=kit.batch('mirador')
  function strip(profile,material){
    const positions=[],uv=[],colors=[],indices=[]
    const tint=new T.Color()
    for(let m=-130;m<=100;m++){
      for(const [x,y,c] of profile){
        const p=passPoint(m,x),j=positions.length/3,n=profile.length
        const lift=Math.abs(x)>22?3*Math.sin(.17*m+x)+2*Math.cos(.49*m):0
        positions.push(p.x,p.y+y+lift,p.z)
        uv.push(x,m)
        tint.set(c).multiplyScalar(.86+.23*random())
        colors.push(tint.r,tint.g,tint.b)
        if(m>-130&&j%n)indices.push(j-n-1,j-1,j,j-n-1,j,j-n)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices);g.computeVertexNormals()
    root.add(new T.Mesh(g,material))
  }
  strip([[-5.15,-.029,0xffffff],[5.15,-.029,0xffffff]],asphalt)
  const stone=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
  strip([[-73,-108,0x43585a],[-26,-29,0x837e6c],[-14,-12,0xb9a17d],[-7,-.42,0xd5b687],
    [-5,-.065,0xe4cb99],[5,-.065,0xe4cb99],[19,-.065,0xc6ad85],[26,-4,0x968b62],
    [40,-25,0x798349],[62,-37,0x625e42]],stone)
  for(let m=-125;m<96;m+=2){
    const f=b.frame(m)
    f.rock(-8,-2.4,0,4+random()*2,4.7,4,0xa99578,.3,.4,m)
    if(m%4===-1||m%4===3){
      f.box(-5.62,.34,0,.47,.79,.51,0xf1ddba)
      f.glow(-5.62,.55,.268,.29,.1,.04,0xffcc62)
    }
    if(Math.abs(m)>19){
      const h=7+9*Math.cos(m*.052)**2+random()*4
      f.rock(14,h*.24,0,14,h,9,0xb99a77,.27,.15,m)
      if(random()>.59)plant(b,'pine',passPoint(m,6.7+random()*2),Math.abs(m)<37?.64:1.1+random(),0xefe2ac,m,false)
    }
    if(Math.abs(m)>9)plant(b,'scrub',passPoint(m,5.75+random()),.73+random(),0xb7cb77,m,false)
    if(random()>.45)plant(b,'scrub',passPoint(m,-6.34),.65+random(),0xb6b74e,m,false)
  }
  // A folded limestone coast below the overlook. Each ring has a
  // broken ridgeline but a continuous foot at the same sea level.
  const haze=new T.Color(0xe3b6a0)
  for(let ring=0;ring<3;ring++){
    const xyz=[],color=[],index=[],tint=new T.Color()
    for(let j=0;j<=280;j++){
      const a=j*Math.PI/140
      const ridge=Math.sin(a*5+ring)+.57*Math.sin(12*a-ring)+.23*Math.cos(a*31)+.145*Math.sin(a*78)
      const open=T.MathUtils.smoothstep(Math.sin(a),-.86,-.21)
      const top=-85+open*(46+ring*14+ridge*9+random()*1.4)
      for(let k=0;k<5;k++){
        const r=158+ring*92+(k-2)*27+14*Math.cos(a*7+ring)+random()*4
        const h=k===0||k===4?-92:top-Math.abs(k-2)*(13+random()*8)
        xyz.push(Math.sin(a)*r,h,Math.cos(a)*r)
        tint.set(k===1?0x637685:0x747f91).lerp(haze,ring*.19).multiplyScalar(.84+.22*random())
        color.push(tint.r,tint.g,tint.b)
        const i=j*5+k
        if(j&&k)index.push(i-6,i-5,i,i-6,i,i-1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setIndex(index);g.computeVertexNormals()
    root.add(new T.Mesh(g,stone))
  }
  // Lamps and houses on the distant shore below the return road.
  const town=new T.Group()
  root.add(town)
  const lights=kit.batch('badia',{parent:town})
  const shore=lights.frame(0)
  for(let i=0;i<190;i++){
    const a=-3.46+random()*1.12,r=141+random()*11
    const size=.12+random()*.37
    shore.glow(r*Math.sin(a),-24+5*Math.sin(8*a)+random()*3,r*Math.cos(a),
      size,size,size,i%3?0xffb450:0xffe8bf)
  }
  lights.done()
  const f=b.frame(0)
  for(let j=0;j<46;j++){
    const z=-16+random()*32,x=18+random()*6
    f.rock(x,-.42,z,3+random()*4,1.4+random()*2,3,0xad8964,.25,.2,j)
    plant(b,'scrub',f.point(x-1,.42,z),1.1+random(),0xb9b476,j,false)
  }
  b.done()
  return town
}
