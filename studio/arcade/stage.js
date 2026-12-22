import * as T from 'three'
import {makeKart} from './lince.js'
import {createStudio,finishCar,schemes} from '../p2/surface.js'
import {mechanics} from '../p2/dynamics.js'
import {defaultState} from '../p2/panel.js'

export function stage(canvas,{detail=true,preserve=true}={}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:preserve})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.setClearColor(0,0)
  const scene=new T.Scene(),studio=createStudio(renderer,scene)
  const car=makeKart({detail}),camera=new T.OrthographicCamera(-3,3,3,-3,.1,60)
  scene.add(car.root);studio.bind(car)
  const state={...defaultState(car),...schemes.white,anime:true,rim:car.opt.rim,cel:true,shadow:57,glow:13,
    beam:'#e5fdff',reflections:32,sky:74,power:86,sun:204,rimPower:83,edge:'#ffdcba',floor:'#706e86'}
  const finish=finishCar(car,studio),rig=mechanics(car)
  let hit=rig.apply(state,true)
  function light(patch={}){
    Object.assign(state,patch)
    if(!scene.background)scene.background=new T.Color()
    studio.apply(state);finish.apply(state,hit)
    scene.background=null
  }
  light()
  let time=0
  function step(dt=1/60,drive=null){
    time+=dt
    rig.step(state,dt,time,drive)
    car.suspension?.update?.()
    car.cockpit.conform()
    car.cockpit.update(time,car.wheels[1].pivot.rotation.y,state.speed/3.6)
  }
  function pose(a=40,e=24,d=2.26,y=.817,z=0,x=0,shift=0){
    a*=Math.PI/180;e*=Math.PI/180
    const aim=new T.Vector3(x,y,z)
    camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)).multiplyScalar(10).add(aim)
    camera.lookAt(aim);camera.zoom=3/d
    camera.left=6*shift-3;camera.right=6*shift+3
    camera.top=3*canvas.height/canvas.width;camera.bottom=-camera.top
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    finish.update(state,camera,time,1)
    renderer.render(scene,camera)
  }
  function size(w,h,ratio=1){renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)}
  function dispose(){finish.dispose?.();studio.dispose();car.releaseKart();renderer.dispose()}
  return {renderer,scene,camera,car,state,step,pose,light,size,dispose}
}
