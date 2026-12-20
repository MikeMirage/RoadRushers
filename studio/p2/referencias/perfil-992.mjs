// Datos registrados sobre las dos proyecciones de ENUS-01-710-0076, página 34.
// z, altura del contorno superior y semiancho en mm. Se descartan las
// llamadas de seguridad y se interpola la puerta bajo el retrovisor.
// Resolución de lectura aproximada de 4,4 mm por píxel (imagen de 1740 px).
import {Vector3,Box3} from 'three'
export const puntos=[
 [2200,533,438],[2150,559,525],[2100,590,604],[2050,616,679],[2000,642,749],
 [1900,686,845],[1800,725,876],[1700,777,902],[1600,817,915],[1500,834,919],
 [1400,847,919],[1300,856,919],[1200,869,919],[1100,886,919],[1000,895,919],
 [900,891,919],[800,952,893],[700,1004,880],[600,1057,880],[500,1105,876],
 [400,1153,875],[300,1197,873],[200,1245,871],[100,1271,871],[0,1288,867],
 [-100,1297,867],[-200,1301,863],[-300,1301,858],[-400,1297,858],[-500,1288,863],
 [-600,1279,858],[-700,1262,884],[-800,1245,919],[-900,1223,924],[-1000,1201,928],
 [-1100,1175,928],[-1200,1148,928],[-1300,1122,928],[-1400,1092,924],[-1500,1061,924],
 [-1600,1026,919],[-1700,1000,880],[-1800,965,832],[-1900,926,788],[-2000,886,736],
 [-2050,865,696],[-2100,843,648],[-2150,817,578],[-2200,734,468]
]
// Secciona las aristas de la malla real a intervalos constantes, con
// los ejes centrados y apoyados en el suelo. No ajusta la escala al plano.
export function cotas(car){
  const {root,opt}=car
  root.updateMatrixWorld(true)
  const half=2300,step=5
  const arriba=new Float64Array(1+2*half/step),ancho=arriba.slice(),abajo=arriba.map(()=>1e6)
  let z0=Infinity,z1=-Infinity,x1=0
  const a=new Vector3(),b=new Vector3()
  const name={}
  root.traverse(o=>{
    if(!o.isMesh)return
    for(let p=o;p;p=p.parent)if(p.name==='Retrovisor')return
    const {index,attributes:{position:pos}}=o.geometry
    const read=(v,i)=>v.fromBufferAttribute(pos,index?index.getX(i):i).applyMatrix4(o.matrixWorld).multiplyScalar(1000)
    for(let i=0;i<(index?.count??pos.count);i++){
      read(a,i);read(b,i%3===2?i-2:i+1)
      if(a.z<z0){z0=a.z;name.rear=o.name}
      if(a.z>z1){z1=a.z;name.front=o.name}
      if(Math.abs(a.x)>x1){x1=Math.abs(a.x);name.side=o.name}
      const lo=Math.ceil((half-Math.max(a.z,b.z))/step),hi=Math.floor((half-Math.min(a.z,b.z))/step)
      for(let j=lo;j<=hi;j++){
        const t=b.z!==a.z?(half-j*step-a.z)/(b.z-a.z):0
        const y=a.y+(b.y-a.y)*t
        arriba[j]=Math.max(arriba[j],y)
        abajo[j]=Math.min(abajo[j],y)
        ancho[j]=Math.max(ancho[j],Math.abs(a.x+(b.x-a.x)*t))
      }
    }
  })
  const red=n=>+n.toFixed(1)
  const malla=Array.from(arriba,(y,j)=>[half-j*step,red(y),red(ancho[j]),red(abajo[j])]).filter(p=>p[1]>0)
  const datos=puntos.map(([z,h,w])=>{
    const j=(half-z)/step
    return [z,red(arriba[j]-h),red(ancho[j]-w)]
  })
  // Avoid edge cut-off in the older, shorter body. Compare only stations
  // present on both models. Extreme bumper lengths are measured separately.
  const centrales=datos.filter(([z])=>Math.abs(z)<=2000)
  const medio=k=>red(centrales.reduce((t,p)=>t+Math.abs(p[k]),0)/centrales.length)
  const medidas={largo:red(z1-z0),ancho:red(2*x1),alto:red(1000*new Box3().setFromObject(root,true).max.y),
    batalla:red((opt.front-opt.rear)*1000),viaDelantera:red(opt.axle*2000),viaTrasera:red(opt.rearAxle*2000)}
  return {medidas,malla,datos,extremos:[z0,z1,x1,name],desviacionMedia:[medio(1),medio(2)]}
}
