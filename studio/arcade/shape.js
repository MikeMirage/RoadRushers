// Local coordinates in metres. The pilot, brake ducts and graphics share
// the panels' parametric frame so a change in crown never leaves floating trim.
import * as T from 'three'
const {PI,sin,cos,pow,abs,min,max,sign}=Math
export const mix=(a,b,t)=>a+(b-a)*t
const spow=(v,p)=>sign(v)*pow(abs(v),p)
export const sat=t=>max(0,min(t,1))
export const ease=t=>sat(t)**2*(3-2*sat(t))
const up=[0,1,0]
export function tools(c){
  const {body,mesh,surface}=c
  function ball(name,m,x,y,z,a,b,d,p=body,N=24){
    const g=new T.SphereGeometry(1,N,Math.max(8,Math.round(N*.59)))
    g.scale(a,b,d)
    const o=mesh(name,g,m,p);o.position.set(x,y,z)
    return o
  }
  function ring(name,m,x,y,z,r,t,p=body,n=32,radial=8){
    const o=mesh(name,new T.TorusGeometry(r,t,radial,n),m,p)
    o.position.set(x,y,z)
    return o
  }
  // Sweep a smooth, tapered lock or hose along a 3D spine.
  function sweep(name,m,points,r,p=body,n=12,h=9){
    const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
    const g=new T.TubeGeometry(curve,n,1,h)
    const pos=g.attributes.position
    for(let i=0;i<=n;i++){
      const t=i/n,centre=curve.getPointAt(t)
      const a=typeof r==='function'?r(t):r
      for(let j=0;j<=h;j++){
        const k=i*(h+1)+j
        pos.setXYZ(k,centre.x+a*(pos.getX(k)-centre.x),centre.y+a*(pos.getY(k)-centre.y),centre.z+a*(pos.getZ(k)-centre.z))
      }
    }
    g.computeVertexNormals()
    return mesh(name,g,m,p)
  }
  // Closed loft with a continuous shoulder and a planar cap at either end.
  function loft(name,m,fn,p=body,U=40,V=18){
    const o=surface(name,m,U,V,(u,v)=>fn(-2*PI*u,v),null,p)
    const a=o.geometry.attributes.normal
    for(let i=0;i<=V;i++){
      const l=i*(U+1),r=l+U,n=new T.Vector3().fromBufferAttribute(a,l)
      n.add(new T.Vector3().fromBufferAttribute(a,r)).normalize()
      for(const j of [l,r])a.setXYZ(j,n.x,n.y,n.z)
    }
    for(const v of [0,1]){
      const ends=[fn(0,v),fn(PI,v)]
      surface(name+' · cierre',m,U,1,(u,j)=>{
        const t=fn((v?-u:u)*2*PI,v)
        return t.map((x,i)=>mix(x,(ends[0][i]+ends[1][i])*.5,j))
      },null,p)
    }
    return o
  }
  // The cross-section travels from tail to nose. Positive angles move to port.
  function panel(name,m,rail,p=body,k=.67,U=40,V=22){
    const point=(angle,t,rise=0)=>{
      const [x,y,z,w,h,rake=0]=rail(t)
      const lat=spow(sin(angle),k),height=spow(cos(angle),k)
      return [x+(w+rise)*lat,y+(h+rise)*height,z+rake*height]
    }
    loft(name,m,point,p,U,V)
    return point
  }
  function stripe(name,m,panel,t0,t1,ab,cd=ab,d=.004,p=body,n=16){
    return surface(name,m,5,n,(u,v)=>{
      const a=mix(ab[0],ab[1],u),b=mix(cd[0],cd[1],u)
      return panel(mix(a,b,v),mix(t0,t1,v),d)
    },up,p)
  }
  // Vector number stencils projected piece by piece on the actual panel.
  function bib(m,fn,p=body){
    const strokes=[
      [[.02,.04],[.36,.04],[.04,.22],[.33,.22]],
      [[.32,.04],[.45,.14],[.30,.38],[.45,.45]],
      [[.30,.36],[.45,.44],[.02,.64],[.19,.70]],
      [[.02,.63],[.185,.69],[.02,.94],[.17,.94]],
      [[.02,.78],[.455,.78],[.02,.96],[.455,.96]],
      [[.53,.04],[.975,.04],[.53,.225],[.94,.225]],
      [[.805,.18],[.975,.125],[.576,.96],[.756,.96]]
    ]
    for(const [a,b,c,d] of strokes)surface('Dorsal 27',m,4,4,(u,v)=>{
      const [x,y]=a.map((x,i)=>mix(mix(x,b[i],u),mix(c[i],d[i],u),v))
      return fn(x+(.5-y)*.11,y)
    },null,p)
  }
  return {ball,ring,sweep,loft,panel,stripe,bib}
}
