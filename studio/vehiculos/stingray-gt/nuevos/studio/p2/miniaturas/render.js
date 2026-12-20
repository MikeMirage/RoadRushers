import * as T from 'three'
import {customCar,validateKit,palette,wrapCar} from '../fitment.js'
import {skins} from '../liveries.js'
import {createStudio,finishCar} from '../surface.js'
import {mechanics} from '../dynamics.js'
import {defaultState} from '../panel.js'

// Source render for the two-sized recolour mask. Cameras share identical
// projection and downsampling with their corresponding colour images.
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.setClearColor(0,0)
const scene=new T.Scene(),studio=createStudio(renderer,scene)
const camera=new T.OrthographicCamera(-3,3,3,-3,.1,100)
function sheet(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.imageSmoothingQuality='high'
  return ctx
}
function image(ctx,quality){
  return ctx.canvas.toDataURL('image/webp',quality)
}
export function photos(index){
  const id='c7-sport',kit=validateKit(id,{skin:skins[id][index-1]?.id||''})
  const car=customCar(id,kit)
  scene.add(car.root);studio.bind(car)
  const state={...defaultState(car),...palette(id,kit),anime:false,cel:false,shadow:0,glow:0}
  const finish=finishCar(car,studio),release=wrapCar(car),rig=mechanics(car),fx=car.power.mount()
  const hit=rig.apply(state,true)
  studio.apply(state);finish.apply(state,hit)
  let time=0,up=1
  for(let i=0;i<2;i++){
    const dt=1/60
    time+=dt
    up=rig.step(state,dt,time).up
    fx.update({dt,time,speed:0,rev:0,throttle:0,brake:false})
  }
  const bg=scene.background
  scene.background=null
  function pose(w,h,ratio,[angle,elev,d,y]){
    const a=T.MathUtils.degToRad(angle),e=T.MathUtils.degToRad(elev)
    const target=new T.Vector3(0,y,0)
    camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(10).add(target)
    camera.lookAt(target);camera.zoom=3/d;camera.top=3*h/w;camera.bottom=-camera.top
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(ratio);renderer.setSize(w,h)
    finish.update(state,camera,time,up)
  }
  function take(ctx,x,w,h){
    renderer.render(scene,camera)
    ctx.clearRect(x,0,w,h)
    ctx.drawImage(renderer.domElement,x,0,w,h)
  }
  function photo(w,h,ratio,view,quality){
    const ctx=sheet(w,h)
    pose(w,h,ratio,view)
    take(ctx,0,w,h)
    const data=ctx.getImageData(0,0,w,h).data
    let n=0
    for(let j=3;j<data.length;j+=4)if(data[j]>220){
      const a=(j-3)/4
      if(a%w===0||a%w===w-1||a<w||a>=w*(h-1))throw Error('Recorte '+w+' / '+index)
      n++
    }
    if(n<w*h*.12)throw Error('Miniatura vacía')
    return image(ctx,quality)
  }
  const garage=[47,22,2.4,.60],top=[180,74,1.28,car.opt.h*.5]
  const results={
    garage:photo(416,250,2,garage,.91),top:photo(96,192,3,top,.9),
    meta:photo(1080,810,1.5,[40,30,2.39,.57],.92)
  }
  const ctx=sheet(304,192)
  for(const [x,w,h,ratio,view] of [[0,208,125,4,garage],[208,96,192,3,top]]){
    pose(w,h,ratio,view)
    const pass=color=>{
      car.materials.Esmalte.color.set(color)
      take(ctx,x,w,h)
      return ctx.getImageData(x,0,w,h)
    }
    const white=pass(0xffffff),dark=pass(0),data=white.data
    for(let i=0;i<data.length;i+=4){
      const delta=(data[i]+data[i+1]+data[i+2]-dark.data[i]-dark.data[i+1]-dark.data[i+2])/3
      data[i+3]=Math.round(Math.min(255,Math.max(0,(delta-13)*1.22))/17)*17
      data[i]=data[i+1]=data[i+2]=255
    }
    ctx.putImageData(white,x,0)
  }
  results.mask=image(ctx,.65)
  scene.background=bg
  fx.dispose();finish.dispose();release()
  scene.remove(car.root)
  car.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  return results
}
export function close(){studio.dispose();renderer.dispose()}
