import * as T from 'three'
import {poseRideOn} from '../../src/vehicle-pose.js'
import {AutoBox} from './gearbox.js'
import {studioPowertrains as powertrains} from '../../src/powertrain.js'

// A 512 m closed circuit, sampled by distance. Opposite half-laps share
// a curvature profile so position and heading meet exactly at the cut.
export const length=512
const {sin,cos,PI}=Math,tau=2*PI,half=length/2
const wrap=d=>d-length*Math.floor(d/length)
let nodes
function makePath(){
  const points=[{x:0,z:0,yaw:0}]
  let x=0,z=0,yaw=0
  for(let i=0;i<length;i++){
    const a=Math.abs((i+.5)%half-half/2)
    const k=PI/136*T.MathUtils.smoothstep(78-a,0,20)
    x+=sin(yaw+k/2);z+=cos(yaw+k/2)
    yaw+=k
    points.push({x,z,yaw})
  }
  return points
}
export function coursePoint(distance,offset=0){
  nodes??=makePath()
  const d=wrap(distance),j=Math.floor(d),p=nodes[j],next=nodes[j+1],f=d-j
  const yaw=p.yaw+(next.yaw-p.yaw)*f
  return {x:p.x+(next.x-p.x)*f+offset*cos(yaw),
          z:p.z+(next.z-p.z)*f-offset*sin(yaw),yaw}
}
// Turn in across the track, then unwind to the outside under power.
export const gantries=[-12.5,18.8]
export const isLampPost=j=>j%16===0
export const isBoard=j=>j%24===12
export const lineOffset=d=>.71-1.42*cos(d*tau/half)+.83*sin(d*2*tau/half)
function line(d){
  return coursePoint(d,lineOffset(d))
}
const direction=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export function drivingAt(time,period){
  const t=(time/period)%1,phase=2*tau*t-.96
  const distance=length*(t+.28*sin(phase)/(2*tau))
  const v=length/period*(1+.28*cos(phase))
  const acceleration=-length*.28*2*tau*sin(phase)/(period*period)
  const a=line(distance-4),b=line(distance),c=line(distance+4)
  const yaw=direction(a,c)
  const change=direction(b,c)-direction(a,b)
  const curvature=Math.atan2(sin(change),cos(change))/4
  const brake=Math.max(0,Math.min(1,(-acceleration-1.55)/1.85))
  return {x:b.x,z:b.z,yaw,distance,v,acceleration,curvature,brake,
    lateral:T.MathUtils.clamp(v*v*curvature/10,-1.18,1.18)}
}

// Pre-roll an entire lap so shifts are identical after a cut, on a slow
// phone, in the recording and in the exhaust animation. One cache per loop.
const ticks=120
let gearbox,cycle,drive
export function transmissionAt(time,period,spec){
  // Two films can have the same length but a different gearbox and redline.
  if(cycle!==period||drive!==spec){
    const box=new AutoBox(spec),n=Math.round(period*ticks)
    drive=spec;cycle=period;gearbox=[]
    for(let i=-n;i<n;i++){
      const state=drivingAt((i+n)%n*period/n,period)
      const pedal=T.MathUtils.clamp(.46+.23*state.acceleration,0,1)
      box.step(period/n,state.v,pedal,state.brake>.05)
      if(i>=0)gearbox.push({...box})
    }
  }
  return gearbox[Math.floor((time/period-Math.floor(time/period))*gearbox.length+1e-9)%gearbox.length]
}

// The editor's real car is borrowed only during rendering. Restore its pose
// before the next simulation step, also when a video is cancelled mid-turn.
export class FlyingLap {
  origin=new T.Vector3()
  scale=new T.Vector3()
  pose(car,time,period,dt){
    const state=drivingAt(time,period)
    const {body,root,opt:o,wheels}=car
    const {distance:d,yaw,curvature:k,v,acceleration:a,lateral,brake}=state
    const throttle=T.MathUtils.clamp(.46+.23*a,0,1)
    if(this.car!==car){
      this.car=car
      this.rest=wheels.map(()=>({}))
    }
    root.getWorldPosition(this.origin);body.getWorldScale(this.scale)
    this.height=body.position.y;this.roll=body.rotation.z;this.pitch=body.rotation.x
    const wave=.007*sin(d*.88)+.004*sin(d*1.63)+.008*sin(d*.31)
    body.position.y+=wave*body.scale.y
    body.rotation.x+=-.009*a+.003*sin(d*.62)
    body.rotation.z+=lateral*(o.id==='raptor'?.082:.061)+.004*sin(d*.36)
    for(const [i,{spin,pivot,s,front,radius}] of wheels.entries()){
      const base=this.rest[i]
      base.spin=spin.rotation.x;base.yaw=pivot.rotation.y
      const x=front?(o.tricycle?0:s*o.axle):s*(o.rearAxle??o.axle)
      const inner=1-x*k
      pivot.rotation.y=front?Math.atan((o.front-o.rear)*k/inner):0
      // Use each fitted tyre for the arc it travels. Staggered wheels can
      // have different rolling radii as well as different lateral offsets.
      spin.rotation.x=(d-x*(yaw<-.1?yaw+tau:yaw))/radius
    }
    if(car.rider){
      const {distance,speed,yaw,lift}=car.rider
      this.stride={distance,speed,yaw,lift}
      poseRideOn(car.rider,d,v,Math.atan((o.front-o.rear)*k),body.position.y/body.scale.y)
    }
    if(car.orb){
      this.orbAngle=car.orb.rotation.x
      car.orb.rotation.x=d/o.orb
    }
    root.updateWorldMatrix(true,true)
    this.state={...state,origin:this.origin,scale:this.scale.x}
    this.input={time,dt,speed:v*3.6,brake,throttle,transmission:transmissionAt(time,period,powertrains[o.id])}
    return this
  }
  restore(){
    const {body,wheels}=this.car
    body.position.y=this.height;body.rotation.z=this.roll;body.rotation.x=this.pitch
    for(const [i,{spin,pivot}] of wheels.entries()){
      spin.rotation.x=this.rest[i].spin;pivot.rotation.y=this.rest[i].yaw
    }
    if(this.car.rider){
      const {distance,speed,yaw,lift}=this.stride
      poseRideOn(this.car.rider,distance,speed,yaw,lift)
    }
    if(this.car.orb)this.car.orb.rotation.x=this.orbAngle
    this.car.root.updateWorldMatrix(true,true)
  }
}
