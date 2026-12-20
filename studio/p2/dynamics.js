import * as T from 'three'
import {poseRideOn} from '../../src/vehicle-pose.js'
import {partMaterial} from '../../src/crash-audio.js'

const {clamp,smoothstep,lerp,degToRad}=T.MathUtils
const vec=()=>new T.Vector3()
const {sin,cos,abs,sqrt,PI}=Math

// Displacement is evaluated in a single, undeformed shell coordinate frame.
// This keeps the fitted stripes and trim attached to a crumpled wing. Never
// integrate from the last edit, so undoing a collision restores every vertex.
function cacheShell(car) {
  const shell=[]
  car.root.updateMatrixWorld(true)
  car.body.traverse(object=>{
    if(!object.isMesh)return
    const g=object.geometry, a=g.attributes
    const toShell=car.body.matrixWorld.clone().invert().multiply(object.matrixWorld)
    const original=a.position.clone()
    shell.push({object,g,original,normal:a.normal.clone(),toShell,fromShell:toShell.clone().invert(),dirty:false})
  })
  return shell
}

function dent(shell,point,radius,severity){
  const inward=vec().set(-point.x, (.68-point.y)*.62,-point.z).normalize()
  const p=vec()
  for(const part of shell){
    const {g,toShell,fromShell,original,normal,dirty}=part
    const dest=g.attributes.position
    if(dirty){
      dest.array.set(original.array)
      g.attributes.normal.array.set(normal.array)
      part.dirty=false
    }
    if(severity>0){
      for(let i=0;i<original.count;i++){
        p.fromBufferAttribute(original,i).applyMatrix4(toShell)
        const r=p.distanceTo(point)/radius
        if(r>=1)continue
        part.dirty=true
        const scale=(1-smoothstep(r,0,1))*severity*Math.min(.48,radius*.46)
        const crease=sin(p.z*18+p.x*11+p.y*7)*cos(p.y*16-p.x*5)
        const wave=sin(p.y*10+p.z*13-p.x*7)
        p.addScaledVector(inward,scale*(.84+.22*crease))
        p.y+=scale*(.23*wave+.1+.11*crease)
        p.x+=scale*(.095*wave+.045*crease)
        p.applyMatrix4(fromShell)
        dest.setXYZ(i,p.x,p.y,p.z)
      }
    }
    if(part.dirty||dirty){
      dest.needsUpdate=true
      if(part.dirty)g.computeVertexNormals()
      else g.attributes.normal.needsUpdate=true
      g.computeBoundingSphere()
      if(g.boundingBox)g.computeBoundingBox()
    }
  }
}

class Spring {
  x=0;v=0
  step(dt,k,c,goal){
    const h=dt/Math.max(1,Math.ceil(dt*120))
    for(let t=0;t<dt-1e-7;t+=h){
      this.v+=((goal-this.x)*k-this.v*c)*h
      this.x+=this.v*h
    }
    if(abs(this.x-goal)<.00005&&abs(this.v)<.0002){this.x=goal;this.v=0}
    return this.x
  }
}

// Ballistic motion to a deterministic landing pose with one small bounce.
// A detached light remains on its own parent, never glued to the body.
function throwPart(part,car,instant,i,onSound){
  const {node,home}=part
  car.root.attach(node)
  const side=Math.sign(home.x)||((i%2)?-1:1)
  const aimZ=Math.sign(home.z)||1
  part.from=node.position.clone()
  part.start=node.quaternion.clone()
  const rotation=new T.Euler(.44*side,-.58*side-.24*i,home.x===0?.12:side*.74)
  node.rotation.copy(rotation)
  const box=new T.Box3().setFromObject(node,true)
  part.goal=node.quaternion.clone()
  part.to=new T.Vector3(side*(1.33+.1*i),node.position.y-box.min.y+.005,
    home.z+aimZ*(Math.abs(home.x)>.5?.33:.86))
  if(!home.x){
    part.to.x*=.48
    part.to.z=aimZ*(car.opt.id==='raptor'?3.14:2.68)
  }
  node.quaternion.copy(part.start)
  part.t=instant?1:0;part.flying=true
  part.sound=instant?null:onSound
  part.sound?.({kind:'detach',part:partMaterial(node.name),strength:.74,pan:side*.42})
}

function animatePart(part,dt){
  const {node,from,start,goal,to}=part
  if(!part.flying)return false
  const before=part.t
  part.t=Math.min(1,part.t+dt*1.38)
  const t=part.t, first=Math.min(1,t/.79)
  node.position.lerpVectors(from,to,1-(1-t)**1.55)
  node.position.y=lerp(from.y,to.y,first)+4*(.41+from.y*.27)*first*(1-first)
  if(t>.79)node.position.y+=.09*Math.sin((t-.79)*PI/.21)
  node.quaternion.slerpQuaternions(start,goal,smoothstep(t,0,1))
  if(part.sound){
    const land=(bounce,strength)=>part.sound({kind:'drop',part:partMaterial(node.name),strength,bounce,pan:to.x*.38})
    if(before<.79&&t>=.79)land(0,clamp(.61+from.y*.23,.6,.94))
    if(before<1&&t===1){land(1,.31);part.sound=null}
  }
  part.flying=t<1
  return part.flying
}

function restore(part,body){
  body.add(part.node)
  part.node.position.copy(part.home);part.node.quaternion.copy(part.rotation)
  part.flying=false;part.from=null;part.sound=null
}

// A single draw call for short-lived splinters and sparks, emitted in the
// impacted panel's direction and falling under gravity in world coordinates.
function impactSpray(root){
  const count=44,xyz=new T.BufferAttribute(new Float32Array(count*6),3)
  const colors=new T.BufferAttribute(new Float32Array(count*6),3)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',xyz);geometry.setAttribute('color',colors)
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  lines.frustumCulled=false;lines.visible=false;lines.renderOrder=4;root.add(lines)
  const origin=vec()
  const bits=Array.from({length:count},(_,i)=>({
    direction:vec(),speed:1+(i%7)*.39,spread:i*2.39996,life:.17+(i%13)*.023
  }))
  let elapsed=0
  function burst(p,glass){
    origin.copy(p);lines.visible=true;elapsed=0
    const yaw=Math.atan2(p.x,p.z)
    for(const [i,b] of bits.entries()){
      const angle=yaw+sin(b.spread)*1.25
      b.direction.set(sin(angle)*b.speed,cos(b.spread)*1.95+.64,cos(angle)*b.speed)
      const spark=glass||i%4===0
      colors.setXYZ(i*2,spark?.46:1,spark?.84:.58,spark?1:.07)
      colors.setXYZ(i*2+1,.12,.08,.04)
    }
    colors.needsUpdate=true
  }
  function step(dt){
    if(!lines.visible)return false
    elapsed+=dt
    for(const [i,b] of bits.entries()){
      for(let j=0;j<2;j++){
        const t=Math.max(0,elapsed-j*.033),v=b.direction
        if(elapsed>=b.life)xyz.setXYZ(i*2+j,0,-1,0)
        else xyz.setXYZ(i*2+j,origin.x+t*v.x,Math.max(.015,origin.y+t*(v.y-4.9*t)),origin.z+t*v.z)
      }
    }
    xyz.needsUpdate=true
    lines.material.opacity=clamp(1-elapsed/.48,0,1)
    lines.visible=elapsed<.48
    return lines.visible
  }
  return {burst,step,stop:()=>{lines.visible=false}}
}

export function mechanics(car){
  const shell=cacheShell(car),{opt,wheels,flaps,root,body}=car
  const parts=car.loose.map(node=>({node,home:node.position.clone(),rotation:node.quaternion.clone()}))
  const pitch=new Spring(),roll=new Spring(),heave=new Spring(),open=new Spring()
  const rotation=new Float64Array(4)
  let phase=0,rearPhase=0,lastImpact='',steer=0,speed=0
  const center=vec(),spray=impactSpray(root)
  let glassHit=false,skipSpray=false
  const chassisZ=opt.tricycle||opt.orb||opt.rideOn?opt.nose:opt.id==='raptor'?2.29:opt.id==='velo'?1.93:2.02
  function apply(s,instant=false,onSound){
    glassHit=s.zone==='point'&&s.hitPane>=0
    skipSpray=instant
    if(!s.damage)spray.stop()
    if(s.zone==='point')center.set(s.hitX,s.hitY,s.hitZ)
    else if(s.zone==='side')center.set(opt.axle+.13,opt.h*.44,.09)
    else if(s.zone==='back')center.set(.47,opt.h*.48,-chassisZ+.07)
    else center.set(.51,opt.h*.4,chassisZ)
    const key=[...center.toArray(),s.area,s.damage].join(',')
    if(key!==lastImpact){
      dent(shell,center,s.area*.01,s.damage*.01)
      lastImpact=key
    }
    const order=[...parts].sort((a,b)=>a.home.distanceToSquared(center)-b.home.distanceToSquared(center))
    const total=Math.round(parts.length*s.detach/100)
    order.forEach((part,i)=>{
      if(i<total&&!part.from)throwPart(part,car,instant,i,onSound)
      if(i>=total&&part.from)restore(part,body)
    })
    if(instant){
      steer=s.steer;speed=s.speed;phase=rearPhase=0;rotation.fill(0)
      if(car.rider)poseRideOn(car.rider,0,0,0)
      if(car.orb){car.orb.rotation.x=0;car.orb.position.y=opt.orb}
      for(const spring of [pitch,roll,heave]){spring.x=0;spring.v=0}
      open.x=s.popup?1:0;open.v=0
    }
    return center
  }
  function step(s,dt,t,drive=null){
    const stiffness=70+s.spring*4.3
    const damping=2*sqrt(stiffness)*(.11+s.damping*.008)
    const wave=!drive&&s.bumps?sin(2*PI*t*1.7)*.027+sin(2*PI*t*3.3)*.014:0
    const idle=s.idle?.0025*sin(t*32):0
    const yaw=drive?drive.steer:degToRad(steer)
    const wheelbase=opt.front-opt.rear
    const [fl,fr,rl,rr]=drive?.road||[0,0,0,0]
    const bank=opt.tricycle?(rl-rr)/(2*opt.rearAxle):(fl+rl-fr-rr)/(4*opt.axle)
    const tilt=(rl+rr-fl-fr)/(2*wheelbase)
    const sag=(fl+fr+rl+rr)*.25
    const flex=clamp(245/stiffness,.56,1.6)*(opt.id==='raptor'?1.26:opt.id==='velo'?.81:1)
    const rollGoal=drive?bank+drive.lateral*.078*flex:yaw*clamp(speed/80,0,1)*.093-wave*.26
    const pitchGoal=drive?tilt-drive.accel*.062*flex:(s.brakes?.036:0)+wave*.34
    body.position.y=s.height*.01+idle+clamp(heave.step(dt,stiffness,damping,wave+sag),-.065,.18)
    body.rotation.x=clamp(pitch.step(dt,stiffness,damping,pitchGoal),-.102,.105)+idle*.5
    body.rotation.z=clamp(roll.step(dt,stiffness,damping,rollGoal),-.114,.114)
    const target=s.brakes?0:s.speed
    speed=lerp(speed,target,1-Math.exp(-dt*(s.brakes?11:4)))
    if(abs(speed-target)<.01)speed=target
    steer=lerp(steer,s.steer,1-Math.exp(-dt*12))
    if(abs(steer-s.steer)<.01)steer=s.steer
    phase=(phase+speed*dt/(3.6*opt.radius))%(2*PI)
    rearPhase=opt.rearRadius?(rearPhase+speed*dt/(3.6*opt.rearRadius))%(2*PI):phase
    if(car.orb){
      car.orb.position.y=opt.orb+sag
      const distance=drive?drive.advance:speed*dt/3.6
      car.orb.rotation.x=(car.orb.rotation.x+distance/opt.orb)%(2*PI)
    }
    if(car.rider){
      const step=drive?drive.advance:speed*dt/3.6
      poseRideOn(car.rider,car.rider.distance+step,dt>0?step/dt:speed/3.6,yaw,body.position.y-sag)
    }
    const curve=Math.tan(yaw)/wheelbase
    for(const {pivot,spin,s:side,front} of wheels){
      const i=(front?0:2)+(side>0?0:1)
      const track=front?(opt.tricycle?0:opt.axle):opt.rearAxle??opt.axle
      const radius=front?opt.radius:opt.rearRadius??opt.radius
      const offset=1-side*track*curve
      pivot.rotation.y=front?Math.atan(wheelbase*curve/offset):0
      pivot.position.y=radius+(front&&opt.tricycle?(fl+fr)*.5:drive?.road[i]||0)
      if(drive){
        // Front and outer wheels travel longer arcs for the same steering input.
        const relative=front?Math.hypot(offset,curve*wheelbase):offset
        rotation[i]=(rotation[i]+drive.advance*relative/radius)%(2*PI)
        drive.travel[i]=(front&&opt.tricycle?(fl+fr)*.5:drive.road[i])-(body.position.y-s.height*.01)-
          side*track*sin(body.rotation.z)+(front?opt.front:opt.rear)*sin(body.rotation.x)
        if(front&&opt.tricycle)drive.travel[1]=drive.travel[0]
      }
      spin.rotation.x=drive?rotation[i]:front?phase:rearPhase
    }
    const up=clamp(open.step(dt,123,20,s.popup?1:0),0,1)
    for(const pivot of flaps){
      const {closedX=.78,openX=0}=pivot.userData
      pivot.rotation.x=closedX*(1-up)+openX*up
    }
    let active=spray.step(dt)
    for(const q of parts)if(animatePart(q,dt))active=true
    root.updateMatrixWorld(true)
    const moving=active||s.bumps||s.idle||s.blink||s.sweep||speed>0||steer!==s.steer||
      [pitch,roll,heave,open].some(({v})=>v!==0)
    return {moving,up:flaps.length?up:1}
  }
  function impulse(type){
    if(type==='bump'){heave.v=1.64;pitch.v=-.76;roll.v=.38}
    else if(type==='brake'){pitch.v=.81;heave.v=-.2}
    else{
      if(!skipSpray)spray.burst(body.localToWorld(center.clone()),glassHit)
      pitch.v=.54*Math.sign(center.z);roll.v=-.75*Math.sign(center.x);heave.v=.55
    }
  }
  function pick(camera,x,y){
    const ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2(x,y),camera)
    const hit=ray.intersectObject(body,true).find(e=>e.object.isMesh)
    return hit?{point:body.worldToLocal(hit.point),pane:hit.object.userData.pane??-1,uv:hit.uv}:null
  }
  return {apply,step,impulse,pick}
}

