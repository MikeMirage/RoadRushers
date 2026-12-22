import * as T from 'three'
import {World} from '../../src/world.js'
import {createPlayerMarker} from '../../src/race-identifiers.js'
import {applyDirection} from '../tramos/direccion.js'
import {applyCarStyle} from '../p2/anime.js'
import {MotorVoice,engineSignature} from '../../src/engine-voice.js'
import {makeKart} from './lince.js'
import {runSession} from './drive.js'

function fitKart(world){
  const car=makeKart({detail:false})
  const {root,body,wheels,materials,opt}=car
  Object.assign(root.userData,{wheelbase:opt.front-opt.rear,track:opt.axle*2,travel:.058})
  for(const {pivot,spin,s,front,radius,width} of wheels){
    Object.assign(pivot.userData,{side:s,restY:radius,roadField:'wheel'+(front?'F':'R')+(s<0?'L':'R')})
    Object.assign(spin.userData,{radius,treadWidth:width})
  }
  applyCarStyle(car,{weathering:false})
  const model={
    group:root,bodyRig:body,materials,visualScale:1,serviceCar:car,
    wheelRadius:opt.radius,wheels:wheels.map(w=>w.spin),
    frontWheels:wheels.filter(w=>w.front).map(w=>w.pivot),
    brakeRearZ:car.plateMount.z,brakeMaterials:[materials.Pilotos],
    sockets:{'trail-rear-left':{position:new T.Vector3(-opt.rearAxle,0,opt.rear)}},
    power:{update:car.cockpit.conform},dispose:car.releaseKart
  }
  world.underpassMarker=createPlayerMarker();world.scene.add(world.underpassMarker)
  world.vehicleModel=model;world.body=root
  world.wheels=model.wheels;world.frontWheels=model.frontWheels
  world.vehicleId=opt.id;world.car.add(root)
  world.tyreContact.atlas.bind(model)
  world.brakeEffects.bind(model);world.drivingLights.bind(model);world.driftEffects?.bind(model)
  return car
}
export function race(host,route='amalfi'){
  const session=runSession(route)
  const {track,circuit,vehicle}=session
  const world=new World(host,{maximum:Math.min(1.65,devicePixelRatio),
    shadowSize:1536,shadowHz:30,samples:2,effects:true})
  const car=fitKart(world)
  world.build(circuit,'track',track.weather)
  applyDirection(world,route==='amalfi'?'b':'a')
  let lens=0,sound=null
  const look=new T.Vector3(),position=new T.Vector3()
  world.rallyFilm={
    mode:'prototype',
    camera(base,pose,aspect){
      if(lens===2)return base
      const front=lens===1
      const yaw=pose.heading+(front?.606+.25*Math.sin(session.time*.53):Math.PI+.105*pose.steer)
      const forward=front?.065:2.68
      const reach=front?5.884*Math.max(1,.81/aspect):Math.max(7.335,5.08/aspect)
      const pitch=pose.pitch||0
      position.set(pose.x+Math.sin(yaw)*reach,pose.y+(front?2.25:3.845)+(front?1:-1)*pitch*reach,pose.z+Math.cos(yaw)*reach)
      look.set(pose.x+Math.sin(pose.heading)*forward,pose.y+(front?.857:.926)+pitch*forward,pose.z+Math.cos(pose.heading)*forward)
      return {...base,look,position,fov:front?34:43.5}
    }
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=host
    if(!w||!h)return
    world.renderer.setSize(w,h);world.camera.aspect=w/h
    world.camera.updateProjectionMatrix()
  }
  resize()
  function step(delta,input){
    const pose=session.advance(delta,input)
    car.cockpit.update(session.time,pose.steeringAngle??-pose.steer*.35,pose.speed)
    world.update(delta,pose,'chase-high',true,true)
    sound?.voice.update(pose.transmission,pose.braking,pose.reversing)
    return pose
  }
  async function audio(enabled){
    if(!sound&&enabled){
      const ctx=new AudioContext(),gain=ctx.createGain()
      gain.gain.value=.138;gain.connect(ctx.destination)
      const voice=new MotorVoice(ctx,gain,engineSignature(vehicle.powertrain,{exhaust:1}))
      sound={ctx,voice}
    }
    if(sound)await (enabled?sound.ctx.resume():sound.ctx.suspend())
  }
  function reset(){
    session.reset();world.cameraReady=false;world.resetDrivingEffects()
  }
  function paint({paint,accent,rim}){
    const m=car.materials
    m.Esmalte.color.set(paint);m.Franjas.color.set(accent);m.Llantas.color.set(rim)
    for(const mat of [m.Esmalte,m.Franjas]){
      mat.emissive.copy(mat.color);mat.emissiveIntensity=.226
    }
  }
  return {reset,step,resize,audio,paint,session,world,car,
    setLens(i){lens=i;world.cameraReady=false}}
}
