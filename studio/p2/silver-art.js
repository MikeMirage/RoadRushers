import {closedCockpit} from './cockpit.js'
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

const V=T.Vector3,tau=2*Math.PI
// Shorten the footwell, leaving both wheel openings circular. Stretch the
// greenhouse above the belt only. Apply once, before damage and ink projection.
const shorten=z=>z-.32*T.MathUtils.clamp(z/.61,-1,1)
const lift=y=>y+.65*Math.max(0,y-1)
export function compactArt(car){
  const {root,body,wheels,opt,power,suspension}=car
  root.updateMatrixWorld(true)
  const p=new V()
  body.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,a=g.attributes.position,inv=o.matrixWorld.clone().invert()
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
      p.z=shorten(p.z);p.y=lift(p.y)
      p.applyMatrix4(inv)
      a.setXYZ(i,p.x,p.y,p.z)
    }
    g.computeVertexNormals()
    g.computeBoundingSphere();g.computeBoundingBox()
  })
  for(const w of wheels)w.pivot.position.z=shorten(w.pivot.position.z)
  for(const l of suspension.links)l.mount.z=shorten(l.mount.z)
  for(const p of car.stops){p[2]=shorten(p[2]);p[1]=lift(p[1])}
  if(car.art===1)for(const outlet of power.outlets)outlet.direction.set(0,1,-.05).normalize()
  for(const {position:p} of power.outlets){p.z=shorten(p.z);p.y=lift(p.y)}
  opt.front=shorten(opt.front);opt.rear=shorten(opt.rear);opt.h=lift(opt.h)
  const {windows,rim}=car.cockpit
  for(const p of [...Object.values(windows),...rim]){p[1]=lift(p[1]);p[2]=shorten(p[2])}
  car.cockpit=closedCockpit(windows,opt.h,rim)
  suspension.update();root.updateMatrixWorld(true)
}

export function mountArt(car,edition){
  const {materials:m,body,loose,silverDeck:deck}=car
  const bull=edition===1
  car.art=edition
  m.Esmalte.color.set(bull?0xcf1026:0x148bff)
  m.Llantas.color.set(bull?0xffab29:0x00ebd6)
  m.Franjas.color.set(bull?0xffb93c:0xff2494)
  m.Cristal.color.set(0x263552)
  m.Llantas.metalness=.54;m.Llantas.roughness=.26
  function metal(name,color,metalness){
    const material=new T.MeshStandardMaterial({name,color,metalness,roughness:.27,side:T.DoubleSide})
    return m[name]=material
  }
  const dark=metal('Obsidiana',bull?0x141321:0x231159,.26)
  const trim=metal(bull?'Oro':'Fucsia',bull?0xffac20:0xff1594,.42)
  const bright=metal(bull?'Titanio':'Marfil marino',bull?0xabb2c4:0xfff9df,bull?.59:.09)
  function add(name,mat,g,x=0,y=0,z=0){
    if(!g.index){const raw=g;g=mergeVertices(raw);raw.dispose()}
    g.clearGroups()
    const o=new T.Mesh(g,mat)
    o.name=name;o.position.set(x,y,z);o.castShadow=o.receiveShadow=true
    body.add(o)
    return o
  }
  function rod(name,mat,a,b,r,end=r,n=20){
    const start=new V(...a),d=new V(...b).sub(start)
    const o=add(name,mat,new T.CylinderGeometry(end,r,d.length(),n),...start.addScaledVector(d,.5).toArray())
    o.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())
    return o
  }
  function sheet(name,mat,n,k,point){
    const pos=[],uv=[],indices=[]
    for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
      pos.push(...point(i/n,j/k));uv.push(i/n,j/k)
      const a=j*(n+1)+i,b=a+n+1
      if(i<n&&j<k)indices.push(a,a+1,b,b,a+1,b+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    add(name,mat,g)
  }
  if(bull){
    for(const o of [...body.children]){
      if(!['Alerón','Embellecedor','Cola de escape'].includes(o.name))continue
      o.traverse(c=>c.geometry?.dispose());o.removeFromParent()
      if(loose.includes(o))loose.splice(loose.indexOf(o),1)
    }
    sheet('Capó de carbono',dark,24,30,(u,v)=>deck(.78+1.24*v,(2*u-1)*(.675-.28*v),.009))
    for(const s of [-1,1]){
      const x=.776*s
      rod('Collar',dark,[x,.83,1.52],[x,.961,1.52],.195,.172)
      rod('Corona',trim,[x,.95,1.52],[x,.99,1.52],.183,.168)
      for(let j=0;j<10;j++){
        const a=tau*j/10
        add('Remache',bright,new T.SphereGeometry(.016,6,4),x+.163*Math.cos(a),.99,1.52+.163*Math.sin(a))
      }
      const curve=new T.CubicBezierCurve3(new V(x,.982,1.52),new V(x,1.17,1.52),new V(s*1.39,1.26,1.6),new V(s*1.13,1.57,1.58))
      sheet('Cuerno',bright,20,22,(u,v)=>{
        const t=curve.getTangent(v),r=.151*(1.006-v)**.88
        return curve.getPoint(v).addScaledVector(new V(t.y,-t.x,0).normalize(),r*Math.cos(tau*u))
          .addScaledVector(new V(0,0,1),r*Math.sin(tau*u)).toArray()
      })
      for(let i=0;i<4;i++)sheet('Lama',m.Discos,6,2,(u,v)=>deck(1.05+i*.111+v*.063,s*(.22+.229*u),.015+.025*v))
      rod('Soporte',trim,[s*.172,.464,2.01],[s*.172,.464,2.105],.045)
      const a=[s*.096,.228,-2.066],b=[s*.096,1.404,-2.158]
      rod('Chimenea',bright,a,b,.084,.084,24)
      rod('Cola de escape',m.Interior,b,[b[0],b[1]+.005,b[2]],.071)
      rod('Anclaje',dark,[a[0],.85,-1.97],[a[0],.85,-2.116],.046)
      rod('Codo',bright,[a[0],.23,-1.94],a,.084)
      for(const h of [.31,.84,1.02])rod('Abrazadera',dark,[a[0],h,-2.066-.078*(h-.228)],[a[0],h+.031,-2.066-.078*(h-.197)],.09)
    }
    add('Argolla',trim,new T.TorusGeometry(.178,.033,10,36,Math.PI*1.44),0,.365,2.108).rotation.z=Math.PI*.78
  }else{
    car.skin={id:'s15-killa33',name:'Killa33',shark:true,paint:'#148bff',accent:'#ff2494'}
    // Swept dorsal fin, with a round leading edge and a sharp trailing edge.
    sheet('Aleta dorsal',m.Esmalte,20,22,(u,v)=>{
      const w=1.006-v,t=tau*u
      return [.102*w*Math.sin(t),1.349+.368*v,-.318-.51*v*v+.46*w*Math.cos(t)]
    })
    for(const s of [-1,1]){
      sheet('Branquia',trim,2,16,(u,v)=>[s*(.101*(1-v)+.002),1.36+.334*v,-.317-.51*v*v+.062*u*(1.01-v)])
    }
    for(const upper of [true,false])sheet('Encía',trim,24,1,(u,v)=>{
      const t=2*u-1
      return [t*(upper?.5:.596),(upper?.515:.15)+.045*t*t+.016*v,2.095-.064*t*t]
    })
    sheet('Mandíbula',dark,24,6,(u,v)=>{
      const t=2*u-1
      return [t*(.594-.096*v),.161+.358*v+.044*t*t,2.086-.064*t*t]
    })
    for(const top of [true,false])for(let i=-3;i<=3;i++){
      const x=i*(top?.131:.148),y=(top?.509:.174)+.12*x*x,z=2.086-.186*x*x
      const length=Math.abs(i)===3?.163:.098
      rod('Colmillo',bright,[x,y,z],[x*.962,y+(top?-1:1)*length,z+.029],.052,.004,8)
    }
  }
}

export function sharkSheet(c,face){
  const side=face==='side'
  c.scale(c.canvas.width/1000,c.canvas.height/500)
  const base=c.createLinearGradient(0,0,side?1000:0,side?200:500)
  base.addColorStop(0,'#00dcff');base.addColorStop(.45,'#156dff');base.addColorStop(1,'#371073')
  c.fillStyle=base;c.fillRect(0,0,1000,500)
  function path(color,d){c.fillStyle=color;c.fill(new Path2D(d))}
  if(side){
    path('#231051','M0 460 Q300 520 520 295 T1000 80 V500 H0Z')
    path('#00f7ed','M0 420 Q310 540 528 280 Q740 4 914 131 Q729 118 746 267 Q708 190 736 155 Q615 210 670 361 Q589 306 620 248 Q378 534 0 461')
    path('#ff2494','M0 482 Q403 490 620 309 Q449 518 0 499')
    for(let i=0;i<3;i++){c.save();c.translate(350+i*21,75+i*19);path('#1e1258','M0 0 L28 0 Q0 81 0 161 Q-20 90 0 0');c.restore()}
  }else for(const s of [-1,1]){
    c.save();c.translate(500,0);c.scale(s,1)
    path('#ff2494','M75 0 L305 161 L328 161 L110 0');c.restore()
  }
  c.save();c.translate(500,side?230:81);c.scale(side?.57:1.32,side?.9:.46)
  c.font='italic 1000 238px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.strokeStyle='#251159';c.lineWidth=20;c.strokeText('33',0,0)
  c.fillStyle='#ffffff';c.fillText('33',0,0);c.restore()
}
