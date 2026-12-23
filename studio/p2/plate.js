import {byId} from './series.js'
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const plateStyles=['Blanca','Clásica','Ámbar','Nipona']
export const plateColors=['#f5f4e9','#282129','#ffbe27','#d3e9cd']
const factory={apex:'PRL007',stratos:'HF1975',velo:'GT0427',raptor:'RAID01','c7-sport':'C7GT07',s15:'S15JPN',c992:'PRL992'}
export const plateInput=s=>typeof s==='string'?s.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6):''
export function registration(id,s){
  const code=plateInput(s)
  return code.length===6?code:factory[id]??byId[id]?.plate
}

// Width, mounting height and the outer face measured on each rear panel.
// The HF must clear both its louvres and the twin exhausts.
const mounts={
  enduro:[.508,.341,-2.105],
  aichi:[.439,.402,-2.273],
  kafer:[.384,.495,-1.963],
  apex:[.592,.507,-2.03],stratos:[.567,.383,-2.018],
  velo:[.522,.444,-1.921],raptor:[.634,.758,-2.344],'c7-sport':[.551,.499,-2.035],s15:[.534,.477,-2.036],c992:[.504,.275,-2.258]
}
export function fitPlate(car){
  const {body,materials:m,opt}=car
  const old=body.getObjectByName('Matrícula')
  if(old){old.removeFromParent();old.geometry.dispose()}
  const [w,y,z]=mounts[opt.id]??[.508,opt.plateY,opt.back-.032],h=w*.302
  const box=new RoundedBoxGeometry(w+.028,h+.026,.074,2,.012)
  const frame=new T.Mesh(mergeVertices(box),m.Grafito)
  box.dispose()
  frame.name='Portamatrícula'
  frame.position.set(0,y,z+.039)
  frame.castShadow=frame.receiveShadow=true
  body.add(frame)
  // Retain a grid across the face so the plate can crumple with the bumper.
  const mat=m.Placa=new T.MeshStandardMaterial({
    name:'Matrícula',roughness:.47,metalness:.11,emissive:0xffffff,emissiveIntensity:.16
  })
  const face=new T.Mesh(new T.PlaneGeometry(w,h,16,5).rotateY(Math.PI),mat)
  face.name='Matrícula trasera'
  face.position.set(0,y,z)
  face.receiveShadow=true
  body.add(face)
  car.plateMount={w,h,y,z,face}
}

// A plate has fixed character advances, not fixed ink widths. Arial's
// capital I is just a stem on some platforms. Give it its own crossbars
// and the same stem weight as the K, including at the small race LOD.
function imprint(ctx,c,offset,step,height){
  if(c!=='I'){ctx.fillText(c,0,offset);return}
  const stem=step*.169,bar=step*.524,thickness=height*.138
  ctx.fillRect(-bar/2,offset-height,bar,thickness)
  ctx.fillRect(-stem/2,offset-height+thickness-1,stem,height-2*thickness+2)
  ctx.fillRect(-bar/2,offset-thickness,bar,thickness)
}

function drawPlate(ctx,text,style){
  const ink=['#101626','#ffd689','#181725','#0c523e'][style]
  ctx.fillStyle=plateColors[style];ctx.fillRect(0,0,768,232)
  ctx.lineWidth=6;ctx.strokeStyle=ink;ctx.strokeRect(10,10,748,212)
  const european=style===0
  if(european){
    ctx.fillStyle='#104fa6';ctx.fillRect(10,10,94,212)
    ctx.fillStyle='#ffda52'
    for(let i=0;i<10;i++){
      const t=i*Math.PI/5
      ctx.beginPath();ctx.arc(57+27*Math.cos(t),78+27*Math.sin(t),4,0,Math.PI*2);ctx.fill()
    }
    ctx.fillStyle='white';ctx.font='900 36px Arial, sans-serif'
    ctx.textAlign='center';ctx.fillText('PRL',57,182)
  }
  const start=european?128:50,step=european?99:111
  const fill=style===3?41:33
  ctx.font='bold 170px Arial, sans-serif'
  ctx.textAlign='center'
  const height=ctx.measureText('H').actualBoundingBoxAscent||123
  for(let k=0;k<6;k++){
    const x=start+step*(k+.5)+(k>=3?11:0)
    const c=text[k]
    if(!c){ctx.fillStyle=ink;ctx.fillRect(x-33,178,66,9);continue}
    ctx.save();ctx.translate(x,232-fill)
    ctx.scale(c==='I'?1:(step*.87)/ctx.measureText(c).width,(232-2*fill)/height)
    ctx.fillStyle=style===1?'#0c0913':'#fffaf0';imprint(ctx,c,2.7,step,height)
    ctx.fillStyle=ink;imprint(ctx,c,0,step,height)
    ctx.restore()
  }
  // Registration seal and recessed screws, painted at texture scale.
  const seal=start+step*3+5
  for(const [x,y] of [[start-21,116],[732,116],[seal,36]]){
    ctx.fillStyle=x===seal&&style===3?'#da3528':ink
    ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill()
    if(x!==seal){ctx.fillStyle='#88888a';ctx.fillRect(x-6,y-3,12,4)}
  }
}
export function mountPlate(car,scale){
  const mat=car.materials.Placa
  if(!mat)return
  const canvas=document.createElement('canvas')
  canvas.width=768*scale;canvas.height=232*scale
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  const map=new T.CanvasTexture(canvas)
  map.name='Matrícula · '+car.opt.name
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  mat.map=mat.emissiveMap=map
  mat.needsUpdate=true
  car.printPlate=(text=car.kit.plate)=>{
    drawPlate(ctx,text,car.kit.plateStyle)
    map.needsUpdate=true
  }
  car.printPlate()
  return ()=>{delete car.printPlate;mat.map=mat.emissiveMap=null;map.dispose()}
}
