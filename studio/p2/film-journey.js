// Edit points in seconds. The road, lenses, monitor and encoder all seek
// from this clock, including when the driver jumps directly to a shot.
export const journeyCuts=[0,4.2,6.8,9.65,13.15,18,23,28,37,42,47,52,56,61,63,67,71.6,76]
export const journeySeconds=journeyCuts.at(-1)
export function journeyFade(time){
  const v=Math.max(0,1-time/.45,1-(journeySeconds-time)/.85)
  return v*v*(3-2*v)
}
export function journeyAt(time){
  const t=time<0?(time%journeySeconds+journeySeconds)%journeySeconds:time%journeySeconds
  const shot=journeyCuts.findIndex(end=>end>t)-1
  return {shot,progress:(t-journeyCuts[shot])/(journeyCuts[shot+1]-journeyCuts[shot]),chill:true}
}

// Arc length along the outside lane. The last ten metres level out
// into the parking terrace at the foot of the tower.
export const radius=63
export function passPoint(m,offset=0){
  const heading=m/radius
  return {x:radius-(radius-offset)*Math.cos(heading),z:(radius-offset)*Math.sin(heading),
    y:Math.min(0,m+10)*.145,heading}
}
// Integrate an eased speed ramp analytically so a paused frame and a
// recording have the same wheel angle and stopping distance at any fps.
export const stopAt=59.9,leaveAt=70.45
export function crossingX(time){
  const t=Math.max(0,time-57.1)
  return -8+1.42*(t<.7?t*t/1.4:t-.35)
}
const clamp=x=>Math.max(0,Math.min(1,x))
function ramp(t,duration){
  const u=clamp(t/duration)
  return {v:u*u*(3-2*u),d:duration*u**3*(1-.5*u)+Math.max(0,t-duration),
    a:6*u*(1-u)/duration}
}
export function journeyPose(time){
  time=time%journeySeconds
  if(time<0)time+=journeySeconds
  const {shot,progress}=journeyAt(time)
  const peak=shot===6||shot===7,back=shot>=10
  const pass=shot===4||shot===5||shot===10
  const speed=5.1
  const distance=speed*(time-Math.max(0,Math.min(time-23,14)))
  const x=back?2:-2
  const state={x,turn:0,z:75.78+(time-2.1)*speed,yaw:back?Math.PI:0,distance,v:peak?0:speed,
    acceleration:0,curvature:0,brake:0,lateral:0,chill:true,peak,pass,progress,shot}
  if(pass){
    const m=back?-24-(time-47)*speed*radius/(radius-x):-71+(time-13.15)*speed*radius/(radius-x)
    const p=passPoint(m,x)
    Object.assign(state,{x:p.x,z:p.z,height:p.y,yaw:p.heading+state.yaw,
      turn:(back?-1:1)*speed*(time-(back?47:13.15))/(radius-x),
      curvature:(back?-1:1)/(radius-x),slope:Math.atan(.145*radius/(radius-x))*(back?-1:1)})
  }else if(peak)Object.assign(state,{x:6.4,z:0})
  else if(shot===8||shot===9)state.z=266+(time-37)*speed
  else if(back){
    const slow=ramp(time-stopAt+3.2,3.2),start=ramp(time-leaveAt,2.45)
    const lost=speed*(slow.d-start.d)
    state.z=75.78+(54-time)*speed+lost
    state.distance-=lost
    state.v=speed*(1-slow.v+start.v)
    state.acceleration=speed*(start.a-slow.a)
    state.brake=time<leaveAt?clamp(slow.v*8):0
  }
  return state
}
