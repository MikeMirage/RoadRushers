import {Box3,Vector3} from 'three'

// Body-local metres, +Z forward. Seat points are hips, head is the helmet
// centre. Keep plain coordinates so a future occupant can follow bodyRig
// without keeping mesh references alive after batching.
export function closedCockpit({front,rear,left,right},height,rim){
  const [,,nose]=front, width=Math.abs(left[0])
  const mid=(left[2]+right[2])/2
  const x=width*.44
  const k=Math.min(1.12,width/.7,(height-.44)/.73,(nose-mid)/.64,(mid-rear[2])/.32)
  // The side window midpoint includes rear seating in long cabins. Move
  // the entire front row together and keep the wheel behind the swept corners.
  const limit=Math.min(...rim.map(p=>p[2]))-.62*k
  const z=Math.min(limit,Math.max(mid,nose-1.22*k))
  const y=Math.min(height-.73*k,front[1]-.135*k), wheel=z+.395*k
  const halfWidth=Math.min(x+.211*k,rim.at(-1)[0])

  return {
    bespoke:false,rim,halfWidth,scale:k,windows:{front,rear,left,right},
    driverSeat:[x,y,z],passengerSeat:[-x,y,z],
    head:[x,y+.53*k,z-.065*k],eyes:[x,y+.55*k,z+.028*k],
    steeringWheel:[x,y+.272*k,wheel],dashboard:[0,y+.254*k,wheel+.16*k],
    shifter:[0,y+.158*k,z+.237*k]
  }
}

// Read the hand-built roadsters and single-seaters before their meshes merge.
export function openCockpit(body){
  body.updateWorldMatrix(true,true)
  const bounds={}
  body.traverse(o=>{
    if(o.isMesh&&/^(Volante( de competición)?|Respaldo|Butaca|Asiento moldeado|Casco integral|Salpicadero|Tablero de instrumentos|Palanca de cambios)$/.test(o.name))
      (bounds[o.name]??=new Box3()).expandByObject(o)
  })
  const centre=name=>bounds[name]?.getCenter(new Vector3()).toArray()
  const steeringWheel=centre('Volante')??centre('Volante de competición')
  const [x,y,z]=steeringWheel,helmet=centre('Casco integral')
  const back=centre('Respaldo')??centre('Butaca')
  const driverSeat=centre('Asiento moldeado')??[x,back[1]-.185,back[2]+.15]
  const head=helmet??[x,driverSeat[1]+.454,driverSeat[2]-.056]
  return {
    bespoke:true,scale:1,windows:null,driverSeat,steeringWheel,head,
    eyes:[head[0],head[1]+.018,head[2]+.094],
    passengerSeat:helmet?null:[-x,driverSeat[1],driverSeat[2]],
    dashboard:centre('Salpicadero')??centre('Tablero de instrumentos')??[0,y-.045,z+.14],
    shifter:helmet?null:centre('Palanca de cambios')??[0,y-.08,z-.14]
  }
}
